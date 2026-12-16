// Curva de níveis: cada nível pede 100 XP a mais que o anterior (200, 300, 400...).
// O nível é só marco de evolução: não dá vantagem que incentive exercício excessivo.

export const XP_BASE = 200;
export const XP_STEP = 100;

export const xpToNext = (level: number): number => XP_BASE + (level - 1) * XP_STEP;

export interface LevelInfo {
  level: number;
  /** XP dentro do nível atual. */
  current: number;
  /** XP necessário para passar do nível atual. */
  needed: number;
  total: number;
}

export function levelFromXp(totalXp: number): LevelInfo {
  let level = 1;
  let rest = Math.max(0, Math.floor(totalXp));
  while (rest >= xpToNext(level)) {
    rest -= xpToNext(level);
    level += 1;
  }
  return { level, current: rest, needed: xpToNext(level), total: Math.max(0, Math.floor(totalXp)) };
}
