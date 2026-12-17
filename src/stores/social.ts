// Estado do Social na tela: feed (seguindo/descobrir), stories e atualizações otimistas de curtida e
// "seguir". Um post curtido em qualquer lista é atualizado em todas.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import * as social from '@/services/social';
import type { Novidades, PostSocial } from '@/services/social';

type Modo = 'seguindo' | 'descobrir';
const CHAVE_VISTOS = 'ffg:social:vistos';

interface SocialState {
  modo: Modo;
  feed: Record<Modo, PostSocial[]>;
  novidades: Novidades[];
  /** Ids de posts já vistos nos stories (o anel fica cinza quando todos foram vistos). */
  vistos: string[];
  /** Ids de quem eu sigo. */
  sigo: string[];
  sigoCarregado: boolean;
  /** Posts abertos fora das listas (detalhe, perfil): recebem as mesmas atualizações. */
  avulsos: Record<string, PostSocial>;
  carregando: boolean;
  erro: string | null;
  setModo(m: Modo): void;
  /** Carrega quem eu sigo se ainda não carregou (telas abertas direto por link). */
  garantirSigo(): Promise<void>;
  guardar(posts: PostSocial[]): void;
  carregar(): Promise<void>;
  /** Aplica uma mudança num post em todas as listas. */
  mudarPost(id: string, fn: (p: PostSocial) => PostSocial | null): void;
  curtir(p: PostSocial): Promise<void>;
  seguir(username: string, userId: string, on: boolean): Promise<void>;
  marcarVistos(ids: string[]): void;
}

export const useSocial = create<SocialState>((set, get) => ({
  modo: 'seguindo',
  feed: { seguindo: [], descobrir: [] },
  novidades: [],
  vistos: [],
  sigo: [],
  sigoCarregado: false,
  avulsos: {},
  carregando: false,
  erro: null,

  setModo(modo) {
    set({ modo });
    if (!get().feed[modo].length) void get().carregar();
  },

  async garantirSigo() {
    if (get().sigoCarregado) return;
    try {
      set({ sigo: await social.seguindoIds(), sigoCarregado: true });
    } catch {
      /* tenta de novo na próxima tela */
    }
  },

  guardar(posts) {
    set((s) => ({ avulsos: { ...s.avulsos, ...Object.fromEntries(posts.map((p) => [p.id, p])) } }));
  },

  async carregar() {
    set({ carregando: true, erro: null });
    try {
      const [vistosRaw, sigo, lista, novidades] = await Promise.all([
        AsyncStorage.getItem(CHAVE_VISTOS),
        social.seguindoIds(),
        social.feed(get().modo),
        social.novidades(),
      ]);
      set((s) => ({ sigo, sigoCarregado: true, novidades, feed: { ...s.feed, [s.modo]: lista }, vistos: vistosRaw ? (JSON.parse(vistosRaw) as string[]) : s.vistos, carregando: false }));
    } catch (e) {
      set({ carregando: false, erro: e instanceof Error ? e.message : 'Não foi possível carregar.' });
    }
  },

  mudarPost(id, fn) {
    const mapa = (l: PostSocial[]) => l.flatMap((p) => (p.id === id ? (fn(p) ?? []) : [p]));
    set((s) => ({
      avulsos: Object.fromEntries(mapa(Object.values(s.avulsos)).map((p) => [p.id, p])),
      feed: { seguindo: mapa(s.feed.seguindo), descobrir: mapa(s.feed.descobrir) },
      novidades: s.novidades.map((n) => ({ ...n, posts: mapa(n.posts) })).filter((n) => n.posts.length),
    }));
  },

  async curtir(p) {
    const on = !p.curtido;
    const aplicar = (v: boolean) => get().mudarPost(p.id, (x) => ({ ...x, curtido: v, likes: Math.max(0, x.likes + (v === x.curtido ? 0 : v ? 1 : -1)) }));
    aplicar(on);
    try {
      await social.curtir(p.id, on);
    } catch (e) {
      aplicar(!on);
      throw e;
    }
  },

  async seguir(username, userId, on) {
    const antes = get().sigo;
    set({ sigo: on ? [...new Set([...antes, userId])] : antes.filter((id) => id !== userId) });
    try {
      await social.seguir(username, on);
    } catch (e) {
      set({ sigo: antes });
      throw e;
    }
    // o feed "seguindo" e os stories mudam
    set((s) => ({ feed: { ...s.feed, seguindo: [] } }));
    void get().carregar();
  },

  marcarVistos(ids) {
    const vistos = [...new Set([...get().vistos, ...ids])].slice(-500);
    set({ vistos });
    void AsyncStorage.setItem(CHAVE_VISTOS, JSON.stringify(vistos)).catch(() => undefined);
  },
}));

/** A versão mais nova de um post (com curtidas/comentários atualizados), onde quer que esteja. */
export function usePostVivo<T extends PostSocial | null | undefined>(post: T): T | PostSocial {
  return useSocial((s) => {
    if (!post) return post;
    return s.avulsos[post.id] ?? s.feed.seguindo.find((p) => p.id === post.id) ?? s.feed.descobrir.find((p) => p.id === post.id) ?? post;
  });
}
