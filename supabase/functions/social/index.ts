// Edge Function "social": único caminho de escrita do Social (seguir, curtir, comentar, apagar,
// denunciar, bloquear). O app lê direto do banco (RLS); aqui ficam as regras:
// - só age sobre posts/perfis que o usuário pode ver (privacidade e bloqueio);
// - bloquear desfaz o "seguir" dos dois lados;
// - limite de comentários para evitar spam.
// Publicar look continua na função "game" (usa o personagem e o nível do jogador).
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const COMENTARIO_MAX = 280;
const COMENTARIOS_POR_JANELA = 20;
const JANELA_MIN = 10;
const MOTIVOS = ['spam', 'ofensivo', 'impostor', 'outro'];

class Recusa extends Error {}

function um<T>(r: { data: T | null; error: { message: string } | null }): T | null {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

async function podeVer(admin: SupabaseClient, quem: string, autor: string): Promise<boolean> {
  const { data, error } = await admin.rpc('pode_ver_de', { quem, autor });
  if (error) throw new Error(error.message);
  return data === true;
}

async function perfilPorNome(admin: SupabaseClient, username: unknown): Promise<{ user_id: string; username: string }> {
  const nome = String(username ?? '').trim().toLowerCase();
  const p = um(await admin.from('profiles').select('user_id, username').eq('username', nome).maybeSingle());
  if (!p) throw new Recusa('Pessoa não encontrada.');
  return p as { user_id: string; username: string };
}

async function postVisivel(admin: SupabaseClient, eu: string, postId: unknown): Promise<{ id: string; user_id: string }> {
  const id = String(postId ?? '');
  const p = um(await admin.from('posts').select('id, user_id').eq('id', id).maybeSingle()) as { id: string; user_id: string } | null;
  if (!p || !(await podeVer(admin, eu, p.user_id))) throw new Recusa('Esse post não está mais disponível.');
  return p;
}

async function bloqueados(admin: SupabaseClient, a: string, b: string): Promise<boolean> {
  const r = um(await admin.from('blocks').select('user_id').or(`and(user_id.eq.${a},blocked.eq.${b}),and(user_id.eq.${b},blocked.eq.${a})`).limit(1));
  return (r ?? []).length > 0;
}

type Args = Record<string, unknown>;

const ACOES: Record<string, (admin: SupabaseClient, eu: string, a: Args) => Promise<Record<string, unknown>>> = {
  async seguir(admin, eu, a) {
    const alvo = await perfilPorNome(admin, a.username);
    if (alvo.user_id === eu) throw new Recusa('Você não pode seguir a si mesmo.');
    if (await bloqueados(admin, eu, alvo.user_id)) throw new Recusa('Não é possível seguir essa pessoa.');
    um(await admin.from('follows').upsert({ follower: eu, followee: alvo.user_id }, { ignoreDuplicates: true }));
    return { ok: true };
  },

  async deixarDeSeguir(admin, eu, a) {
    const alvo = await perfilPorNome(admin, a.username);
    um(await admin.from('follows').delete().eq('follower', eu).eq('followee', alvo.user_id));
    return { ok: true };
  },

  async curtir(admin, eu, a) {
    const post = await postVisivel(admin, eu, a.postId);
    if (a.curtir === false) um(await admin.from('post_likes').delete().eq('post_id', post.id).eq('user_id', eu));
    else um(await admin.from('post_likes').upsert({ post_id: post.id, user_id: eu }, { ignoreDuplicates: true }));
    return { ok: true };
  },

  async comentar(admin, eu, a) {
    const post = await postVisivel(admin, eu, a.postId);
    const texto = String(a.texto ?? '').replace(/\s+/g, ' ').trim().slice(0, COMENTARIO_MAX);
    if (!texto) throw new Recusa('Escreva um comentário.');
    const desde = new Date(Date.now() - JANELA_MIN * 60_000).toISOString();
    const { count, error } = await admin.from('comments').select('id', { count: 'exact', head: true }).eq('user_id', eu).gte('created_at', desde);
    if (error) throw new Error(error.message);
    if ((count ?? 0) >= COMENTARIOS_POR_JANELA) throw new Recusa('Muitos comentários seguidos. Espere alguns minutos.');
    const id = crypto.randomUUID();
    um(await admin.from('comments').insert({ id, post_id: post.id, user_id: eu, text: texto }));
    return { ok: true, id };
  },

  async apagarComentario(admin, eu, a) {
    const c = um(await admin.from('comments').select('id, user_id, post_id').eq('id', String(a.id ?? '')).maybeSingle()) as
      | { id: string; user_id: string; post_id: string }
      | null;
    if (!c) return { ok: true };
    const post = um(await admin.from('posts').select('user_id').eq('id', c.post_id).maybeSingle()) as { user_id: string } | null;
    // Apaga quem escreveu ou o dono do post.
    if (c.user_id !== eu && post?.user_id !== eu) throw new Recusa('Você só pode apagar seus comentários ou os do seu post.');
    um(await admin.from('comments').delete().eq('id', c.id));
    return { ok: true };
  },

  async apagarPost(admin, eu, a) {
    const id = String(a.postId ?? '');
    const p = um(await admin.from('posts').select('user_id').eq('id', id).maybeSingle()) as { user_id: string } | null;
    if (!p) return { ok: true };
    if (p.user_id !== eu) throw new Recusa('Você só pode apagar seus posts.');
    um(await admin.from('posts').delete().eq('id', id));
    return { ok: true };
  },

  async denunciar(admin, eu, a) {
    const motivo = String(a.motivo ?? '');
    if (!MOTIVOS.includes(motivo)) throw new Recusa('Escolha um motivo.');
    if (a.postId) {
      const post = await postVisivel(admin, eu, a.postId);
      if (post.user_id === eu) throw new Recusa('Esse post é seu.');
      um(await admin.from('reports').upsert({ reporter: eu, post_id: post.id, target: post.user_id, reason: motivo }, { onConflict: 'reporter,post_id', ignoreDuplicates: true }));
    } else {
      const alvo = await perfilPorNome(admin, a.username);
      if (alvo.user_id === eu) throw new Recusa('Esse perfil é seu.');
      um(await admin.from('reports').insert({ reporter: eu, target: alvo.user_id, reason: motivo }));
    }
    return { ok: true };
  },

  async bloquear(admin, eu, a) {
    const alvo = await perfilPorNome(admin, a.username);
    if (alvo.user_id === eu) throw new Recusa('Você não pode bloquear a si mesmo.');
    um(await admin.from('blocks').upsert({ user_id: eu, blocked: alvo.user_id }, { ignoreDuplicates: true }));
    um(await admin.from('follows').delete().or(`and(follower.eq.${eu},followee.eq.${alvo.user_id}),and(follower.eq.${alvo.user_id},followee.eq.${eu})`));
    return { ok: true };
  },

  // Quem eu bloqueei (a view "perfis" esconde essas pessoas; aqui o servidor devolve só o básico).
  async bloqueados(admin, eu) {
    const ids = ((um(await admin.from('blocks').select('blocked').eq('user_id', eu)) ?? []) as { blocked: string }[]).map((b) => b.blocked);
    if (!ids.length) return { lista: [] };
    const perfis = (um(await admin.from('profiles').select('username, display_name, avatar').in('user_id', ids)) ?? []) as {
      username: string;
      display_name: string | null;
      avatar: unknown;
    }[];
    return { lista: perfis.map((p) => ({ username: p.username, displayName: p.display_name || p.username, avatar: p.avatar })) };
  },

  async desbloquear(admin, eu, a) {
    const alvo = await perfilPorNome(admin, a.username);
    um(await admin.from('blocks').delete().eq('user_id', eu).eq('blocked', alvo.user_id));
    return { ok: true };
  },
};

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

  let body: { action?: string; args?: Args };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Pedido inválido.' }, 400);
  }
  const acao = ACOES[String(body.action ?? '')];
  if (!acao) return json({ error: 'Ação desconhecida.' }, 400);

  // Precisa ter perfil completo para interagir.
  const eu = um(await admin.from('profiles').select('user_id').eq('user_id', user.id).not('onboarded_at', 'is', null).maybeSingle());
  if (!eu) return json({ error: 'Termine de criar seu personagem antes.' });

  try {
    return json(await acao(admin, user.id, body.args && typeof body.args === 'object' ? body.args : {}));
  } catch (e) {
    if (e instanceof Recusa) return json({ error: e.message });
    console.error('social', body.action, e);
    return json({ error: 'Erro no servidor. Tente de novo em instantes.' }, 500);
  }
});
