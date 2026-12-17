// Conjuntos: reunir todas as peças rende um bônus único (pago uma vez, pelo razão com chave de
// idempotência) e libera "vestir o conjunto" de uma vez.
import { itemById, SETS } from '@/modules/catalog/data';
import { post } from '@/modules/economy/ledger';
import type { AvatarAppearance, GameDb, Item, ItemSet, Mission, RewardClaim, UserItem } from '@/types';

export const claimIdConjunto = (setId: string) => `conjunto-${setId}`;
const PERIODO = 'sempre';

export interface ConjuntoView {
  set: ItemSet;
  itens: { item: Item; tem: boolean }[];
  tem: number;
  completo: boolean;
  recebido: boolean;
}

export function conjuntos(inventory: UserItem[], claims: RewardClaim[]): ConjuntoView[] {
  const owned = new Set(inventory.map((u) => u.itemId));
  return SETS.map((set) => {
    const itens = set.itemIds.map((id) => itemById(id)).filter((i): i is Item => !!i).map((item) => ({ item, tem: owned.has(item.id) }));
    const tem = itens.filter((i) => i.tem).length;
    return {
      set,
      itens,
      tem,
      completo: tem === itens.length,
      recebido: claims.some((c) => c.missionId === claimIdConjunto(set.id)),
    };
  });
}

/** Paga os conjuntos recém-completados. Devolve-os como "missões" para as telas de resultado. */
export function settleSets(db: GameDb, now: Date, completed: Mission[]): GameDb {
  for (const v of conjuntos(db.inventory, db.claims)) {
    if (!v.completo || v.recebido) continue;
    const id = claimIdConjunto(v.set.id);
    const key = `${id}:${PERIODO}`;
    let ledger = db.ledger;
    if (v.set.reward.xp) ledger = post(ledger, { kind: 'xp', amount: v.set.reward.xp, source: 'missao', sourceId: id, idempotencyKey: `${key}:xp` }, now);
    if (v.set.reward.coins) ledger = post(ledger, { kind: 'moedas', amount: v.set.reward.coins, source: 'missao', sourceId: id, idempotencyKey: `${key}:moedas` }, now);
    db = { ...db, ledger, claims: [...db.claims, { missionId: id, periodKey: PERIODO, idempotencyKey: key, claimedAt: now.toISOString() }] };
    completed.push({ id, name: `Conjunto ${v.set.name} completo`, type: 'colecao', metric: 'itens_colecao', target: v.itens.length, collectionId: v.set.collectionId, reward: v.set.reward });
  }
  return db;
}

/** Aparência com todas as peças do conjunto vestidas (cada peça no seu espaço). */
export function vestirConjunto(avatar: AvatarAppearance, set: ItemSet): AvatarAppearance {
  const equipped = { ...avatar.equipped };
  for (const id of set.itemIds) {
    const it = itemById(id);
    if (it) equipped[it.slot] = it.id;
  }
  return { ...avatar, equipped };
}

/** Conjunto vestido por inteiro agora, se houver. */
export function conjuntoVestido(avatar: AvatarAppearance): ItemSet | null {
  const vestidos = new Set(Object.values(avatar.equipped));
  return SETS.find((s) => s.itemIds.every((id) => vestidos.has(id))) ?? null;
}
