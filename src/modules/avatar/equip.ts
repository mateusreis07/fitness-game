// Regras de equipamento: só peças do inventário, do slot certo e compatíveis com o modelo-base.
import { itemById } from '@/modules/catalog/data';
import type { AvatarAppearance, GameDb, Item, ItemForma, Slot } from '@/types';

export type EquipError = 'nao_possui' | 'slot_errado' | 'incompativel' | 'nao_encontrado';

export function checkEquip(db: GameDb, baseId: string, slot: Slot, itemId: string): EquipError | null {
  const item = itemById(itemId);
  if (!item) return 'nao_encontrado';
  if (item.slot !== slot) return 'slot_errado';
  if (!db.inventory.some((u) => u.itemId === itemId)) return 'nao_possui';
  if (!item.compatibleBases.includes(baseId)) return 'incompativel';
  return null;
}

export function validateAppearance(db: GameDb, a: AvatarAppearance): EquipError | null {
  for (const slot of Object.keys(a.equipped) as Slot[]) {
    const err = checkEquip(db, a.baseId, slot, a.equipped[slot]);
    if (err) return err;
  }
  return null;
}

/** Cores usadas pelo desenho do personagem a partir do que está equipado. */
export interface LookColors {
  jacket: string;
  pants: string;
  shoe: string;
  accent: string;
  accessory: NonNullable<Item['accessory']>;
  cap: string;
  topForma: ItemForma;
  bottomForma: ItemForma;
  shoeForma: ItemForma;
  /** cor de detalhe do calçado (listras, solado translúcido) */
  shoeAccent: string;
}

export function lookFromAppearance(a: AvatarAppearance): LookColors {
  const top = itemById(a.equipped.superior);
  const bottom = itemById(a.equipped.inferior);
  const shoe = itemById(a.equipped.calcado);
  const acc = itemById(a.equipped.acessorio);
  return {
    jacket: top?.color ?? '#8FE3CF',
    pants: bottom?.color ?? '#C9B8F5',
    shoe: shoe?.color ?? '#FF8A7A',
    accent: top?.accent ?? '#7A5AE0',
    accessory: acc?.accessory ?? 'nenhum',
    cap: acc?.color ?? '#FFB38A',
    topForma: top?.forma ?? 'corta-vento',
    bottomForma: bottom?.forma ?? 'cargo',
    shoeForma: shoe?.forma ?? 'runner',
    shoeAccent: shoe?.accent ?? '#7A5AE0',
  };
}
