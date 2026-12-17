// Fluxo de processamento das recompensas (item 15 do documento mestre).
// Funções puras: recebem o estado do jogador e devolvem o novo estado. O backend local
// usa direto; na versão Supabase a mesma lógica vai para uma Edge Function transacional.
import { ITEMS, itemById, missionById, MISSIONS } from '@/modules/catalog/data';
import { validateActivity } from '@/modules/activities/validation';
import { settleHabits } from '@/modules/habits/habits';
import { missionProgress, periodKey } from '@/modules/missions/progress';
import { levelFromXp } from '@/modules/progression/levels';
import { settleSets } from '@/modules/sets/sets';
import { chavePresente, precoHoje, presenteDisponivel, valorPresente } from '@/modules/shop/shop';
import type { Activity, ActivityInput, GameDb, Item, Mission } from '@/types';
import { dayKey } from '@/utils/dates';
import { uid } from '@/utils/id';
import { balance, post } from './ledger';

export const REWARD_RULES = {
  xpPerKm: 100,
  coinsPerKm: 30,
  completionXp: 20,
  /** Acima disso no mesmo dia a atividade conta para missões, mas não rende XP/moedas. */
  dailyRewardedKmCap: 15,
};

export interface ActivityResult {
  activity: Activity;
  duplicate: boolean;
  xpGained: number;
  coinsGained: number;
  levelBefore: number;
  levelAfter: number;
  completedMissions: Mission[];
  unlockedItems: Item[];
  cappedKm: number;
}

const owns = (db: GameDb, itemId: string) => db.inventory.some((u) => u.itemId === itemId);

function grantItem(db: GameDb, itemId: string, acquisition: 'missao' | 'nivel' | 'loja', now: Date, out: Item[]): GameDb {
  const item = itemById(itemId);
  if (!item || owns(db, itemId)) return db;
  out.push(item);
  return { ...db, inventory: [...db.inventory, { itemId, acquisition, acquiredAt: now.toISOString() }] };
}

/** Resgata missões concluídas e itens por nível até não haver mais nada novo. */
export function settleProgress(db: GameDb, now: Date, completed: Mission[], unlocked: Item[]): GameDb {
  let changed = true;
  while (changed) {
    changed = false;
    for (const m of MISSIONS) {
      const pk = periodKey(m, now);
      if (db.claims.some((c) => c.missionId === m.id && c.periodKey === pk)) continue;
      if (missionProgress(m, db.activities, db.inventory, now) < m.target) continue;
      const key = `missao:${m.id}:${pk}`;
      let ledger = db.ledger;
      if (m.reward.xp) ledger = post(ledger, { kind: 'xp', amount: m.reward.xp, source: 'missao', sourceId: m.id, idempotencyKey: `${key}:xp` }, now);
      if (m.reward.coins) ledger = post(ledger, { kind: 'moedas', amount: m.reward.coins, source: 'missao', sourceId: m.id, idempotencyKey: `${key}:moedas` }, now);
      db = { ...db, ledger, claims: [...db.claims, { missionId: m.id, periodKey: pk, idempotencyKey: key, claimedAt: now.toISOString() }] };
      if (m.reward.itemId) db = grantItem(db, m.reward.itemId, 'missao', now, unlocked);
      completed.push(m);
      changed = true;
    }
    const antes = completed.length;
    db = settleHabits(db, now, completed);
    db = settleSets(db, now, completed);
    if (completed.length > antes) changed = true;
    const level = levelFromXp(balance(db.ledger, 'xp')).level;
    for (const it of ITEMS) {
      if (it.unlock.type === 'nivel' && it.unlock.level <= level && !owns(db, it.id)) {
        db = grantItem(db, it.id, 'nivel', now, unlocked);
        changed = true;
      }
    }
  }
  return db;
}

export function processActivity(db: GameDb, input: ActivityInput, now = new Date()): { db: GameDb; result: ActivityResult } {
  const levelBefore = levelFromXp(balance(db.ledger, 'xp')).level;

  // Mesma atividade enviada de novo (ex.: reenvio após queda de conexão): não recompensa.
  const existing = db.activities.find((a) => a.clientId === input.clientId);
  if (existing) {
    return {
      db,
      result: { activity: existing, duplicate: true, xpGained: 0, coinsGained: 0, levelBefore, levelAfter: levelBefore, completedMissions: [], unlockedItems: [], cappedKm: 0 },
    };
  }

  const check = validateActivity(input, db.activities);
  const base: Activity = { ...input, id: uid(), status: check.ok ? 'aprovada' : 'rejeitada', reason: check.reason, xp: 0, coins: 0, createdAt: now.toISOString() };

  if (!check.ok) {
    return {
      db: { ...db, activities: [base, ...db.activities] },
      result: { activity: base, duplicate: false, xpGained: 0, coinsGained: 0, levelBefore, levelAfter: levelBefore, completedMissions: [], unlockedItems: [], cappedKm: 0 },
    };
  }

  const today = dayKey(new Date(input.finishedAt));
  const rewardedToday = db.activities
    .filter((a) => a.status === 'aprovada' && dayKey(new Date(a.finishedAt)) === today && a.xp > 0)
    .reduce((s, a) => s + a.distanceM / 1000, 0);
  const km = input.distanceM / 1000;
  const rewardableKm = Math.max(0, Math.min(km, REWARD_RULES.dailyRewardedKmCap - rewardedToday));
  const xp = rewardableKm > 0 ? Math.round(rewardableKm * REWARD_RULES.xpPerKm) + REWARD_RULES.completionXp : 0;
  const coins = Math.round(rewardableKm * REWARD_RULES.coinsPerKm);
  const activity: Activity = { ...base, xp, coins };

  const key = `atividade:${activity.clientId}`;
  let ledger = post(db.ledger, { kind: 'xp', amount: xp, source: 'atividade', sourceId: activity.id, idempotencyKey: `${key}:xp` }, now);
  ledger = post(ledger, { kind: 'moedas', amount: coins, source: 'atividade', sourceId: activity.id, idempotencyKey: `${key}:moedas` }, now);
  let next: GameDb = { ...db, ledger, activities: [activity, ...db.activities] };

  const completed: Mission[] = [];
  const unlocked: Item[] = [];
  next = settleProgress(next, now, completed, unlocked);

  const xpGained = balance(next.ledger, 'xp') - balance(db.ledger, 'xp');
  const coinsGained = balance(next.ledger, 'moedas') - balance(db.ledger, 'moedas');
  return {
    db: next,
    result: {
      activity,
      duplicate: false,
      xpGained,
      coinsGained,
      levelBefore,
      levelAfter: levelFromXp(balance(next.ledger, 'xp')).level,
      completedMissions: completed,
      unlockedItems: unlocked,
      cappedKm: Math.max(0, km - rewardableKm),
    },
  };
}

export type PurchaseError = 'nao_encontrado' | 'nao_vendido' | 'fora_da_loja' | 'ja_possui' | 'saldo_insuficiente';

export interface PurchaseResult {
  db: GameDb;
  error?: PurchaseError;
  unlocked: Item[];
  /** Conjuntos/missões completados pela compra. */
  completed: Mission[];
}

export function purchaseItem(db: GameDb, itemId: string, now = new Date()): PurchaseResult {
  const fail = (error: PurchaseError): PurchaseResult => ({ db, error, unlocked: [], completed: [] });
  const item = itemById(itemId);
  if (!item) return fail('nao_encontrado');
  if (item.unlock.type !== 'loja' && item.unlock.type !== 'rotativa') return fail('nao_vendido');
  if (owns(db, itemId)) return fail('ja_possui');
  // Peça da loja do dia só se compra no dia em que está na vitrine, pelo preço daquele dia.
  const price = precoHoje(itemId, now);
  if (price == null) return fail('fora_da_loja');
  if (balance(db.ledger, 'moedas') < price) return fail('saldo_insuficiente');
  const unlocked: Item[] = [];
  let next: GameDb = {
    ...db,
    ledger: post(db.ledger, { kind: 'moedas', amount: -price, source: 'compra', sourceId: itemId, idempotencyKey: `compra:${itemId}` }, now),
  };
  next = grantItem(next, itemId, 'loja', now, unlocked);
  // Comprar pode completar uma missão de coleção ou um conjunto.
  const completed: Mission[] = [];
  next = settleProgress(next, now, completed, unlocked);
  return { db: next, unlocked, completed };
}

/** Presente do dia: algumas moedas, uma vez por dia. */
export function claimDailyGift(db: GameDb, now = new Date()): { db: GameDb; amount: number; error?: 'ja_recebido' } {
  if (!presenteDisponivel(db, now)) return { db, amount: 0, error: 'ja_recebido' };
  const dia = dayKey(now);
  const amount = valorPresente(dia);
  const ledger = post(db.ledger, { kind: 'moedas', amount, source: 'presente', sourceId: dia, idempotencyKey: chavePresente(dia) }, now);
  return { db: { ...db, ledger }, amount };
}

export const missionName = (id: string) => missionById(id)?.name ?? id;
