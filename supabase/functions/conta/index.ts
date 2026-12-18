// Edge Function "conta": excluir a própria conta (exigência das lojas para apps com cadastro).
// Apaga o usuário no Supabase Auth; o banco apaga em cascata perfil, inventário, saldo, atividades,
// posts, curtidas, comentários, seguidores, bloqueios e denúncias feitas. Não tem volta.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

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

  let body: { action?: string; args?: { confirmacao?: unknown } };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Pedido inválido.' }, 400);
  }
  if (body.action !== 'excluir') return json({ error: 'Ação desconhecida.' }, 400);
  // Trava contra chamada acidental: o app manda a palavra que a pessoa digitou.
  if (String(body.args?.confirmacao ?? '').trim().toUpperCase() !== 'EXCLUIR') return json({ error: 'Digite EXCLUIR para confirmar.' });

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error('conta excluir', error.message);
    return json({ error: 'Não foi possível excluir agora. Tente de novo em instantes.' }, 500);
  }
  return json({ ok: true });
});
