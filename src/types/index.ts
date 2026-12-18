// Tipos de domínio compartilhados entre os módulos.
// Os nomes seguem a modelagem do documento mestre (item 14), para facilitar a troca
// do backend local pelo Supabase depois.

export type Rarity = 'comum' | 'raro' | 'epico' | 'lendario';
export type Slot = 'superior' | 'inferior' | 'calcado' | 'acessorio';
export type AccessoryKind = 'nenhum' | 'bone' | 'oculos';

export type UnlockRule =
  | { type: 'inicial' }
  | { type: 'loja'; price: number }
  | { type: 'missao'; missionId: string }
  | { type: 'nivel'; level: number }
  /** Só pode ser comprada nos dias em que aparece na loja do dia (preço pela raridade). */
  | { type: 'rotativa' };

export type ItemForma =
  | 'moletom'
  | 'camiseta'
  | 'puffer'
  | 'corta-vento'
  | 'cargo'
  | 'jogger'
  | 'runner'
  | 'cloud'
  | 'sugar'
  | 'neon';

export interface Item {
  id: string;
  name: string;
  description: string;
  slot: Slot;
  rarity: Rarity;
  collectionId: string;
  color: string;
  accent?: string;
  accessory?: AccessoryKind;
  /** Formato da peça no personagem (ex.: moletom, puffer, jogger, cloud). Ausente = formato padrão do slot. */
  forma?: ItemForma;
  unlock: UnlockRule;
  /** Modelos-base com os quais a peça é compatível. */
  compatibleBases: string[];
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  color: string;
  ink: string;
  /** ISO; ausente = coleção permanente. */
  endsAt?: string;
}

/** Conjunto: peças que, reunidas, rendem um bônus único e podem ser vestidas de uma vez. */
export interface ItemSet {
  id: string;
  name: string;
  description: string;
  collectionId: string;
  itemIds: string[];
  reward: { xp?: number; coins?: number };
}

export interface BaseModel {
  id: string;
  name: string;
}

export interface AvatarAppearance {
  baseId: string;
  skin: string;
  hair: string;
  equipped: Record<Slot, string>;
}

export type ActivityType = 'caminhada' | 'corrida';
export type ActivityStatus = 'aprovada' | 'rejeitada';

export interface ActivityInput {
  /** Gerado no aparelho; impede que a mesma atividade seja enviada duas vezes. */
  clientId: string;
  type: ActivityType;
  distanceM: number;
  durationS: number;
  startedAt: string;
  finishedAt: string;
  /** De onde veio a distância (atividades antigas não têm: eram simuladas). */
  source?: 'gps' | 'simulado';
  /** Resumo da qualidade do GPS. As coordenadas ficam só no aparelho (trajeto privado). */
  gps?: {
    points: number;
    jumps: number;
    avgAccuracyM: number;
    /** Treino importado do relógio (Health Connect): pacote do app que gravou. Sem isso, foi o GPS do celular. */
    origem?: string;
  };
  /** Publicar um story com distância e tempo se for aprovada (não é gravado na atividade). */
  compartilhar?: boolean;
}

export interface Activity extends ActivityInput {
  id: string;
  status: ActivityStatus;
  reason?: string;
  xp: number;
  coins: number;
  createdAt: string;
}

export type CurrencyKind = 'xp' | 'moedas';

export interface LedgerEntry {
  id: string;
  kind: CurrencyKind;
  amount: number;
  source: 'atividade' | 'missao' | 'compra' | 'inicial' | 'presente';
  sourceId: string;
  idempotencyKey: string;
  createdAt: string;
}

export interface UserItem {
  itemId: string;
  acquisition: 'inicial' | 'loja' | 'missao' | 'nivel';
  acquiredAt: string;
}

export type MissionType = 'diaria' | 'semanal' | 'permanente' | 'colecao';
export type MissionMetric = 'distancia' | 'atividades' | 'itens_colecao';

export interface Mission {
  id: string;
  name: string;
  type: MissionType;
  metric: MissionMetric;
  target: number;
  collectionId?: string;
  reward: { xp?: number; coins?: number; itemId?: string };
}

export interface RewardClaim {
  missionId: string;
  periodKey: string;
  idempotencyKey: string;
  claimedAt: string;
}

export interface Post {
  id: string;
  author: string;
  authorLevel: number;
  createdAt: string;
  text: string;
  tag?: string;
  look?: { base?: string; jacket: string; pants: string; shoe: string; accent?: string; hair?: string; accessory: AccessoryKind };
  /** look (padrão), conquista, atividade (story automático) ou texto. */
  kind?: 'look' | 'conquista' | 'atividade' | 'texto';
  likes: number;
  comments: number;
}

export interface Profile {
  username: string;
  displayName: string;
  bio: string;
  visibility: 'publico' | 'privado';
  /** Preenchido ao concluir a jornada inicial (item 4.1). */
  onboardedAt?: string;
}

/** Meta semanal escolhida pelo jogador. */
export interface WeeklyGoal {
  metric: 'dias' | 'km';
  target: number;
}

/** Estado completo do jogador guardado pelo backend local. */
export interface GameDb {
  version: 1;
  profile: Profile;
  avatar: AvatarAppearance;
  inventory: UserItem[];
  ledger: LedgerEntry[];
  activities: Activity[];
  claims: RewardClaim[];
  posts: Post[];
  likedPostIds: string[];
  /** Ausente em estados antigos: vale a meta padrão. */
  weeklyGoal?: WeeklyGoal;
}
