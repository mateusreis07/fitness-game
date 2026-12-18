// Social na nuvem. Leituras direto do banco (o RLS e as views decidem o que cada um vê: privacidade e
// bloqueio); escritas pela Edge Function "social", que confere as regras.
import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js';
import { levelFromXp } from '@/modules/progression/levels';
import { supabase } from '@/services/supabase';
import type { AvatarAppearance, Post } from '@/types';

export type TipoPost = 'look' | 'conquista' | 'atividade' | 'texto';

export interface PerfilPublico {
  userId: string;
  username: string;
  displayName: string;
  bio: string;
  visibility: 'publico' | 'privado';
  avatar: AvatarAppearance;
  exemplo: boolean;
  nivel: number;
  seguidores: number;
  seguindo: number;
}

export interface PostSocial extends Post {
  userId: string;
  kind: TipoPost;
  curtido: boolean;
  /** Aparência atual de quem postou (para a foto redonda). */
  avatar?: AvatarAppearance;
}

export interface Comentario {
  id: string;
  postId: string;
  userId: string;
  username: string;
  avatar: AvatarAppearance;
  text: string;
  createdAt: string;
}

export interface Novidades {
  perfil: PerfilPublico;
  posts: PostSocial[];
}

export type MotivoDenuncia = 'spam' | 'ofensivo' | 'impostor' | 'outro';

const iso = (s: string) => new Date(s).toISOString();
const LIMITE_FEED = 40;
const CAMPOS_FEED = 'id, user_id, author, author_level, text, tag, look, kind, created_at, likes, comments';
const CAMPOS_PERFIL = 'user_id, username, display_name, bio, visibility, avatar, exemplo, xp, seguidores, seguindo';

const paraPerfil = (r: any): PerfilPublico => ({
  userId: r.user_id, username: r.username, displayName: r.display_name || r.username, bio: r.bio ?? '', visibility: r.visibility,
  avatar: r.avatar, exemplo: r.exemplo, nivel: levelFromXp(r.xp ?? 0).level, seguidores: r.seguidores ?? 0, seguindo: r.seguindo ?? 0,
});

const paraPost = (r: any, curtidos: Set<string>): PostSocial => ({
  id: r.id, userId: r.user_id, author: r.author, authorLevel: r.author_level, text: r.text, tag: r.tag ?? undefined,
  look: r.look ?? undefined, kind: r.kind ?? 'look', createdAt: iso(r.created_at), likes: r.likes ?? 0, comments: r.comments ?? 0,
  curtido: curtidos.has(r.id),
});

const paraComentario = (r: any): Comentario => ({
  id: r.id, postId: r.post_id, userId: r.user_id, username: r.username, avatar: r.avatar, text: r.text, createdAt: iso(r.created_at),
});

function db() {
  if (!supabase) throw new Error('O Social precisa da conta na nuvem.');
  return supabase;
}

function checar<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message.includes('fetch') ? 'Sem conexão com o servidor.' : r.error.message);
  return r.data as T;
}

export async function meuId(): Promise<string> {
  const { data } = await db().auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('Sem login.');
  return id;
}

/** Ids de quem eu sigo. */
export async function seguindoIds(): Promise<string[]> {
  const eu = await meuId();
  const r = checar(await db().from('follows').select('followee').eq('follower', eu));
  return (r as { followee: string }[]).map((f) => f.followee);
}

async function curtidosEntre(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const eu = await meuId();
  const r = checar(await db().from('post_likes').select('post_id').eq('user_id', eu).in('post_id', ids));
  return new Set((r as { post_id: string }[]).map((l) => l.post_id));
}

async function avataresDe(userIds: string[]): Promise<Map<string, AvatarAppearance>> {
  if (!userIds.length) return new Map();
  const r = checar(await db().from('perfis').select('user_id, avatar').in('user_id', userIds)) as { user_id: string; avatar: AvatarAppearance }[];
  return new Map((r ?? []).map((p) => [p.user_id, p.avatar]));
}

async function comCurtidas(linhas: unknown[]): Promise<PostSocial[]> {
  const ls = linhas as { id: string; user_id: string }[];
  const [curtidos, avatares] = await Promise.all([curtidosEntre(ls.map((l) => l.id)), avataresDe([...new Set(ls.map((l) => l.user_id))])]);
  return linhas.map((l) => {
    const p = paraPost(l, curtidos);
    return { ...p, avatar: avatares.get(p.userId) };
  });
}

/** "seguindo": eu + quem eu sigo. "descobrir": tudo que posso ver (perfis públicos e quem sigo). */
export async function feed(modo: 'seguindo' | 'descobrir'): Promise<PostSocial[]> {
  let q = db().from('feed').select(CAMPOS_FEED).order('created_at', { ascending: false }).limit(LIMITE_FEED);
  if (modo === 'seguindo') q = q.in('user_id', [await meuId(), ...(await seguindoIds())]);
  return comCurtidas(checar(await q) ?? []);
}

/** Stories: posts das últimas 24 h de quem eu sigo (e os meus), agrupados por pessoa. */
export async function novidades(): Promise<Novidades[]> {
  const eu = await meuId();
  const ids = [eu, ...(await seguindoIds())];
  const desde = new Date(Date.now() - 24 * 3600_000).toISOString();
  const linhas = checar(await db().from('feed').select(CAMPOS_FEED).in('user_id', ids).gte('created_at', desde).order('created_at', { ascending: true })) ?? [];
  const posts = await comCurtidas(linhas);
  const autores = [...new Set(posts.map((p) => p.userId))];
  if (!autores.length) return [];
  const perfis = (checar(await db().from('perfis').select(CAMPOS_PERFIL).in('user_id', autores)) ?? []).map(paraPerfil);
  return perfis
    .map((perfil) => ({ perfil, posts: posts.filter((p) => p.userId === perfil.userId) }))
    // os meus primeiro; depois quem postou por último
    .sort((a, b) => (a.perfil.userId === eu ? -1 : b.perfil.userId === eu ? 1 : b.posts[b.posts.length - 1].createdAt.localeCompare(a.posts[a.posts.length - 1].createdAt)));
}

export async function post(id: string): Promise<PostSocial | null> {
  const r = checar(await db().from('feed').select(CAMPOS_FEED).eq('id', id).maybeSingle());
  return r ? (await comCurtidas([r]))[0] : null;
}

export async function perfil(username: string): Promise<{ perfil: PerfilPublico; voceSegue: boolean; segueVoce: boolean; souEu: boolean } | null> {
  const r = checar(await db().from('perfis').select(CAMPOS_PERFIL).eq('username', username).maybeSingle());
  if (!r) return null;
  const p = paraPerfil(r);
  const eu = await meuId();
  const rel = checar(
    await db().from('follows').select('follower, followee').or(`and(follower.eq.${eu},followee.eq.${p.userId}),and(follower.eq.${p.userId},followee.eq.${eu})`),
  ) as { follower: string; followee: string }[];
  return { perfil: p, souEu: p.userId === eu, voceSegue: rel.some((f) => f.follower === eu), segueVoce: rel.some((f) => f.follower === p.userId) };
}

export async function meuPerfil(): Promise<PerfilPublico | null> {
  const r = checar(await db().from('perfis').select(CAMPOS_PERFIL).eq('user_id', await meuId()).maybeSingle());
  return r ? paraPerfil(r) : null;
}

export async function postsDe(userId: string): Promise<PostSocial[]> {
  return comCurtidas(checar(await db().from('feed').select(CAMPOS_FEED).eq('user_id', userId).order('created_at', { ascending: false }).limit(LIMITE_FEED)) ?? []);
}

export async function comentarios(postId: string): Promise<Comentario[]> {
  const r = checar(await db().from('comentarios').select('id, post_id, user_id, username, avatar, text, created_at').eq('post_id', postId).order('created_at', { ascending: true }));
  return (r ?? []).map(paraComentario);
}

/** Busca por nome de usuário ou nome; sem texto, sugere perfis públicos que eu ainda não sigo. */
export async function pessoas(texto: string): Promise<PerfilPublico[]> {
  const eu = await meuId();
  const t = texto.trim().toLowerCase().replace(/[^a-z0-9._ ]/g, '');
  let q = db().from('perfis').select(CAMPOS_PERFIL).neq('user_id', eu).limit(20);
  if (t) q = q.or(`username.ilike.%${t}%,display_name.ilike.%${t}%`);
  else {
    const sigo = await seguindoIds();
    q = q.eq('visibility', 'publico').order('seguidores', { ascending: false });
    if (sigo.length) q = q.not('user_id', 'in', `(${sigo.join(',')})`);
  }
  return (checar(await q) ?? []).map(paraPerfil);
}

/** Seguidores de alguém, ou quem essa pessoa segue (perfis bloqueados não aparecem). */
export async function conexoes(userId: string, tipo: 'seguidores' | 'seguindo'): Promise<PerfilPublico[]> {
  const seguidores = tipo === 'seguidores';
  const r = (checar(
    await db().from('follows').select('follower, followee').eq(seguidores ? 'followee' : 'follower', userId).order('created_at', { ascending: false }).limit(200),
  ) ?? []) as { follower: string; followee: string }[];
  const ids = r.map((f) => (seguidores ? f.follower : f.followee));
  if (!ids.length) return [];
  const perfis = (checar(await db().from('perfis').select(CAMPOS_PERFIL).in('user_id', ids)) ?? []).map(paraPerfil);
  const ordem = new Map(ids.map((id, k) => [id, k]));
  return perfis.sort((a, b) => (ordem.get(a.userId) ?? 0) - (ordem.get(b.userId) ?? 0));
}

export interface Bloqueado {
  username: string;
  displayName: string;
  avatar: AvatarAppearance;
}

/** Escrita: Edge Function "social". */
async function acao(action: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { data, error } = await db().functions.invoke('social', { body: { action, args } });
  if (error) {
    if (error instanceof FunctionsFetchError || error instanceof FunctionsRelayError) throw new Error('Sem conexão com o servidor.');
    if (error instanceof FunctionsHttpError) {
      const corpo = (await error.context.json().catch(() => null)) as { error?: string } | null;
      throw new Error(corpo?.error ?? 'Erro no servidor.');
    }
    throw error;
  }
  const out = data as { error?: string };
  if (out?.error) throw new Error(out.error);
  return out as Record<string, unknown>;
}

export const seguir = (username: string, on: boolean) => acao(on ? 'seguir' : 'deixarDeSeguir', { username });
export const curtir = (postId: string, on: boolean) => acao('curtir', { postId, curtir: on });
export const comentar = (postId: string, texto: string) => acao('comentar', { postId, texto });
export const apagarComentario = (id: string) => acao('apagarComentario', { id });
export const apagarPost = (postId: string) => acao('apagarPost', { postId });
export const denunciarPost = (postId: string, motivo: MotivoDenuncia) => acao('denunciar', { postId, motivo });
export const denunciarPerfil = (username: string, motivo: MotivoDenuncia) => acao('denunciar', { username, motivo });
export const bloquear = (username: string, on: boolean) => acao(on ? 'bloquear' : 'desbloquear', { username });
export const bloqueados = async (): Promise<Bloqueado[]> => ((await acao('bloqueados', {})).lista ?? []) as Bloqueado[];
