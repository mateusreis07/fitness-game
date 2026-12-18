// Edge Function "game": único caminho de escrita do jogo na nuvem.
// 1. confere quem chamou (token do login);
// 2. lê o estado do jogador;
// 3. aplica a ação com as MESMAS regras do app (logica.js, gerado de src/ por `npm run servidor:build`);
// 4. grava só o que mudou, de uma vez, com trava de versão (aplicar_mudancas). Se outra operação
//    gravou no meio, recarrega e tenta de novo.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { executar, montarDb, mudancas, semMudancas, type Linhas } from './logica.js';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const FEED_LIMITE = 50;

async function carregar(admin: SupabaseClient, userId: string): Promise<Linhas> {
  const um = <T>(r: { data: T | null; error: { message: string } | null }) => {
    if (r.error) throw new Error(r.error.message);
    return r.data as T;
  };
  const [profile, inventory, ledger, activities, claims, feed, likes] = await Promise.all([
    admin.from('profiles').select('username, display_name, bio, visibility, onboarded_at, avatar, weekly_goal, state_version').eq('user_id', userId).maybeSingle(),
    admin.from('inventory').select('item_id, acquisition, acquired_at').eq('user_id', userId),
    admin.from('ledger').select('id, kind, amount, source, source_id, idempotency_key, created_at').eq('user_id', userId),
    admin.from('activities').select('id, client_id, type, status, reason, distance_m, duration_s, started_at, finished_at, source, gps, xp, coins, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(5000),
    admin.from('reward_claims').select('mission_id, period_key, idempotency_key, claimed_at').eq('user_id', userId),
    // Só os posts do próprio jogador (galeria do perfil); o feed do Social é lido direto pelo app.
    admin.from('feed').select('id, author, author_level, text, tag, look, kind, likes, comments, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(FEED_LIMITE),
    admin.from('post_likes').select('post_id').eq('user_id', userId),
  ]);
  return {
    profile: um(profile),
    inventory: um(inventory) ?? [],
    ledger: um(ledger) ?? [],
    activities: um(activities) ?? [],
    claims: um(claims) ?? [],
    feed: um(feed) ?? [],
    myLikes: (um<{ post_id: string }[]>(likes) ?? []).map((l) => l.post_id),
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: auth } = await admin.auth.getUser(token);
  const user = auth?.user;
  if (!user) return json({ error: 'Sessão inválida. Entre de novo.' }, 401);

  let body: { action?: string; args?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Pedido inválido.' }, 400);
  }
  const acao = String(body.action ?? '');
  const args = body.args && typeof body.args === 'object' ? body.args : {};

  // Ferramentas de teste (atividade simulada e "Zerar dados de teste") só valem para contas de teste:
  // segredo TESTADORES das funções, com ids de usuário separados por vírgula (`supabase secrets set TESTADORES=...`).
  const testador = (Deno.env.get('TESTADORES') ?? '').split(',').map((id) => id.trim()).includes(user.id);
  const simulada = acao === 'submitActivity' && (args.input as { source?: unknown } | undefined)?.source !== 'gps';
  if ((simulada || acao === 'reset') && !testador) {
    return json({ error: simulada ? 'Só atividades com GPS contam. O modo simulado é só para testes.' : 'Essa opção é só para testes.' }, 403);
  }

  try {
    for (let tentativa = 0; tentativa < 3; tentativa++) {
      const { db: antes, version } = montarDb(await carregar(admin, user.id));
      const novo = version === 0;
      // Jogador novo: as ações partem do estado inicial (peças iniciais + 150 moedas).
      const base = novo ? executar('reset', antes, {}).db : antes;
      const out = acao === 'load' ? { db: base } : executar(acao, base, args, Date.now());
      if (out.error) return json({ ...out, db: base });

      const m = mudancas(antes, out.db, { novo, reset: acao === 'reset' });
      if (semMudancas(m)) return json(out);

      const { data: v, error } = await admin.rpc('aplicar_mudancas', { p_user: user.id, p_base_version: version, p_changes: m });
      if (error) {
        if (error.code === '23505' && /username/i.test(error.message)) return json({ db: base, error: 'Esse nome de usuário já está em uso.' });
        throw new Error(error.message);
      }
      if (v === -1) continue; // outra operação gravou antes: recalcula com o estado novo
      return json(out);
    }
    return json({ error: 'Muitas operações ao mesmo tempo. Tente de novo.' }, 409);
  } catch (e) {
    console.error('game', acao, e);
    return json({ error: 'Erro no servidor. Tente de novo em instantes.' }, 500);
  }
});
