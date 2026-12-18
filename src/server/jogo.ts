// Lógica da Edge Function "game", independente do Supabase (testável no Node):
// montar o GameDb a partir das linhas do banco, executar uma ação com as regras do jogo e
// calcular só o que mudou para gravar de uma vez (função aplicar_mudancas).
import { ITEMS, STARTER_EQUIPMENT } from '@/modules/catalog/data';
import { ops } from '@/services/backend/ops';
import type { ProfileInput } from '@/services/backend/types';
import type { Activity, ActivityInput, AvatarAppearance, GameDb, LedgerEntry, Post, RewardClaim, UserItem, WeeklyGoal } from '@/types';

// ---- Linhas do banco (snake_case, como o PostgREST devolve) ----
export interface ProfileRow {
  username: string | null; display_name: string; bio: string; visibility: 'publico' | 'privado';
  onboarded_at: string | null; avatar: AvatarAppearance; weekly_goal: WeeklyGoal | null; state_version: number;
}
export interface InventoryRow { item_id: string; acquisition: UserItem['acquisition']; acquired_at: string }
export interface LedgerRow { id: string; kind: LedgerEntry['kind']; amount: number; source: LedgerEntry['source']; source_id: string; idempotency_key: string; created_at: string }
export interface ActivityRow {
  id: string; client_id: string; type: Activity['type']; status: Activity['status']; reason: string | null; distance_m: number; duration_s: number;
  started_at: string; finished_at: string; source: Activity['source'] | null; gps: Activity['gps'] | null; xp: number; coins: number; created_at: string;
}
export interface ClaimRow { mission_id: string; period_key: string; idempotency_key: string; claimed_at: string }
export interface FeedRow { id: string; author: string; author_level: number; text: string; tag: string | null; look: Post['look'] | null; kind?: Post['kind'] | null; likes: number; comments: number; created_at: string }

export interface Linhas {
  profile: ProfileRow | null;
  inventory: InventoryRow[];
  ledger: LedgerRow[];
  activities: ActivityRow[];
  claims: ClaimRow[];
  feed: FeedRow[];
  myLikes: string[];
}

/** O Postgres devolve "…+00:00"; as regras comparam datas como texto ISO, então tudo vira "…Z". */
const iso = (s: string) => new Date(s).toISOString();

export function estadoInicial(): GameDb {
  const at = new Date().toISOString();
  return {
    version: 1,
    profile: { username: '', displayName: '', bio: '', visibility: 'publico' },
    avatar: { baseId: 'base-02', skin: '#F2C7A5', hair: '#3B2E5A', equipped: { ...STARTER_EQUIPMENT } },
    inventory: ITEMS.filter((i) => i.unlock.type === 'inicial').map((i) => ({ itemId: i.id, acquisition: 'inicial', acquiredAt: at })),
    ledger: [{ id: 'boas-vindas', kind: 'moedas', amount: 150, source: 'inicial', sourceId: 'boas-vindas', idempotencyKey: 'inicial:moedas', createdAt: at }],
    activities: [],
    claims: [],
    posts: [],
    likedPostIds: [],
  };
}

const vazio = (): GameDb => ({ ...estadoInicial(), inventory: [], ledger: [] });

/** GameDb do jogador e a versão lida (0 = ainda não existe perfil). */
export function montarDb(l: Linhas): { db: GameDb; version: number } {
  const posts: Post[] = l.feed.map((p) => ({
    id: p.id, author: p.author, authorLevel: p.author_level, createdAt: iso(p.created_at), text: p.text,
    tag: p.tag ?? undefined, look: p.look ?? undefined, kind: p.kind ?? 'look', likes: p.likes, comments: p.comments,
  }));
  if (!l.profile) return { db: { ...vazio(), posts, likedPostIds: l.myLikes }, version: 0 };
  const p = l.profile;
  const db: GameDb = {
    version: 1,
    profile: { username: p.username ?? '', displayName: p.display_name, bio: p.bio, visibility: p.visibility, onboardedAt: p.onboarded_at ? iso(p.onboarded_at) : undefined },
    avatar: p.avatar,
    weeklyGoal: p.weekly_goal ?? undefined,
    inventory: l.inventory.map((r) => ({ itemId: r.item_id, acquisition: r.acquisition, acquiredAt: iso(r.acquired_at) })),
    ledger: l.ledger.map((r) => ({ id: r.id, kind: r.kind, amount: r.amount, source: r.source, sourceId: r.source_id, idempotencyKey: r.idempotency_key, createdAt: iso(r.created_at) })),
    activities: l.activities
      .map((r): Activity => ({
        id: r.id, clientId: r.client_id, type: r.type, status: r.status, reason: r.reason ?? undefined, distanceM: r.distance_m, durationS: r.duration_s,
        startedAt: iso(r.started_at), finishedAt: iso(r.finished_at), source: r.source ?? undefined, gps: r.gps ?? undefined, xp: r.xp, coins: r.coins, createdAt: iso(r.created_at),
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    claims: l.claims.map((r) => ({ missionId: r.mission_id, periodKey: r.period_key, idempotencyKey: r.idempotency_key, claimedAt: iso(r.claimed_at) })),
    posts,
    likedPostIds: l.myLikes,
  };
  return { db, version: p.state_version };
}

export interface Mudancas {
  reset?: boolean;
  profile?: { username: string; displayName: string; bio: string; visibility: string; onboardedAt: string | null; avatar: AvatarAppearance; weeklyGoal: WeeklyGoal | null };
  inventory: UserItem[];
  ledger: LedgerEntry[];
  activities: Activity[];
  claims: RewardClaim[];
  posts: Post[];
  likes_add: string[];
  likes_remove: string[];
}

const novos = <T>(antes: T[], depois: T[], chave: (x: T) => string) => {
  const ja = new Set(antes.map(chave));
  return depois.filter((x) => !ja.has(chave(x)));
};

export function mudancas(antes: GameDb, depois: GameDb, opts: { novo?: boolean; reset?: boolean } = {}): Mudancas {
  const perfilAntes = JSON.stringify([antes.profile, antes.avatar, antes.weeklyGoal ?? null]);
  const perfilDepois = JSON.stringify([depois.profile, depois.avatar, depois.weeklyGoal ?? null]);
  const base = opts.reset ? vazio() : antes;
  const m: Mudancas = {
    inventory: novos(base.inventory, depois.inventory, (x) => x.itemId),
    ledger: novos(base.ledger, depois.ledger, (x) => x.idempotencyKey),
    activities: novos(base.activities, depois.activities, (x) => x.id),
    claims: novos(base.claims, depois.claims, (x) => `${x.missionId}|${x.periodKey}`),
    posts: novos(antes.posts, depois.posts, (x) => x.id),
    likes_add: depois.likedPostIds.filter((id) => !antes.likedPostIds.includes(id)),
    likes_remove: antes.likedPostIds.filter((id) => !depois.likedPostIds.includes(id)),
  };
  if (opts.reset) m.reset = true;
  if (opts.novo || opts.reset || perfilAntes !== perfilDepois) {
    const p = depois.profile;
    m.profile = { username: p.username, displayName: p.displayName, bio: p.bio, visibility: p.visibility, onboardedAt: p.onboardedAt ?? null, avatar: depois.avatar, weeklyGoal: depois.weeklyGoal ?? null };
  }
  return m;
}

export const semMudancas = (m: Mudancas) =>
  !m.reset && !m.profile && !m.inventory.length && !m.ledger.length && !m.activities.length && !m.claims.length && !m.posts.length && !m.likes_add.length && !m.likes_remove.length;

// ---- Entrada vinda do app: nunca confiar no formato ----
const texto = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');
const numero = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);

/** Atividade enviada pelo app, conferida antes de entrar nas regras. */
export function lerAtividade(v: unknown, agora: Date): ActivityInput | string {
  if (!v || typeof v !== 'object') return 'Atividade inválida.';
  const a = v as Record<string, unknown>;
  const type = a.type === 'corrida' ? 'corrida' : a.type === 'caminhada' ? 'caminhada' : null;
  const distanceM = Math.round(numero(a.distanceM));
  const durationS = Math.round(numero(a.durationS));
  const inicio = Date.parse(texto(a.startedAt, 40));
  const fim = Date.parse(texto(a.finishedAt, 40));
  if (!type || !texto(a.clientId, 64) || !(distanceM >= 0) || !(durationS > 0) || Number.isNaN(inicio) || Number.isNaN(fim)) return 'Atividade inválida.';
  // Não aceita atividade no futuro nem mais antiga que 7 dias (ex.: enviada depois, sem internet).
  if (fim > agora.getTime() + 5 * 60_000 || fim < agora.getTime() - 7 * 86_400_000 || inicio > fim) return 'Data da atividade fora do permitido.';
  const gps = a.gps && typeof a.gps === 'object' ? (a.gps as Record<string, unknown>) : null;
  return {
    clientId: texto(a.clientId, 64), type, distanceM, durationS,
    startedAt: new Date(inicio).toISOString(), finishedAt: new Date(fim).toISOString(),
    source: a.source === 'gps' ? 'gps' : a.source === 'simulado' ? 'simulado' : undefined,
    gps: gps
      ? {
          points: Math.round(numero(gps.points)) || 0, jumps: Math.round(numero(gps.jumps)) || 0, avgAccuracyM: numero(gps.avgAccuracyM) || 0,
          ...(typeof gps.origem === 'string' ? { origem: texto(gps.origem, 80) } : {}),
        }
      : undefined,
    compartilhar: a.compartilhar === true,
  };
}

const lerPerfil = (v: unknown): ProfileInput => {
  const p = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return { username: texto(p.username, 40), displayName: texto(p.displayName, 60), bio: texto(p.bio, 200), visibility: p.visibility === 'privado' ? 'privado' : 'publico' };
};

const lerAvatar = (v: unknown): AvatarAppearance => {
  const a = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const e = (a.equipped && typeof a.equipped === 'object' ? a.equipped : {}) as Record<string, unknown>;
  return {
    baseId: texto(a.baseId, 40), skin: texto(a.skin, 16), hair: texto(a.hair, 16),
    equipped: { superior: texto(e.superior, 60), inferior: texto(e.inferior, 60), calcado: texto(e.calcado, 60), acessorio: texto(e.acessorio, 60) },
  };
};

export type Resultado = { db: GameDb; error?: string } & Record<string, unknown>;

/** Executa uma ação do app com as regras do jogo. Nada aqui grava; só calcula. */
export function executar(acao: string, db: GameDb, args: Record<string, unknown>, instante: Date | number = Date.now()): Resultado {
  // Recria a data aqui dentro: no pacote do servidor isto vira o relógio de Brasília (DataBR),
  // mesmo que quem chamou tenha passado um Date comum (UTC).
  const agora = new Date(typeof instante === 'number' ? instante : instante.getTime());
  switch (acao) {
    case 'completeOnboarding':
      return ops.completeOnboarding(db, lerPerfil(args.profile), lerAvatar(args.avatar), agora);
    case 'updateProfile':
      return ops.updateProfile(db, lerPerfil(args.profile));
    case 'saveAvatar':
      return ops.saveAvatar(db, lerAvatar(args.avatar));
    case 'submitActivity': {
      const input = lerAtividade(args.input, agora);
      if (typeof input === 'string') return { db, error: input };
      const out = ops.submitActivity(db, input, agora);
      return { db: out.db, result: out.result };
    }
    case 'buyItem':
      return { ...ops.buyItem(db, texto(args.itemId, 60), agora) };
    case 'claimDailyGift':
      return ops.claimDailyGift(db, agora);
    case 'toggleLike':
      return ops.toggleLike(db, texto(args.postId, 64));
    case 'publishLook':
      return ops.publishLook(db, texto(args.text, 280), agora);
    case 'setWeeklyGoal': {
      const g = (args.goal && typeof args.goal === 'object' ? args.goal : {}) as Record<string, unknown>;
      return ops.setWeeklyGoal(db, { metric: g.metric === 'km' ? 'km' : 'dias', target: numero(g.target) });
    }
    case 'reset': {
      const ini = estadoInicial();
      return { db: { ...ini, profile: db.profile, posts: db.posts, likedPostIds: db.likedPostIds, weeklyGoal: db.weeklyGoal } };
    }
    default:
      return { db, error: 'Ação desconhecida.' };
  }
}
