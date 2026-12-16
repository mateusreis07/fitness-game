// O progresso das missões é derivado das atividades aprovadas e do inventário, em vez de
// guardado à parte: não há contador que possa sair de sincronia.
import { ITEMS, MISSIONS } from '@/modules/catalog/data';
import type { Activity, Mission, RewardClaim, UserItem } from '@/types';
import { dayKey, weekKey } from '@/utils/dates';

export function periodKey(m: Mission, now: Date): string {
  if (m.type === 'diaria') return dayKey(now);
  if (m.type === 'semanal') return weekKey(now);
  return 'sempre';
}

function inPeriod(m: Mission, iso: string, now: Date): boolean {
  const d = new Date(iso);
  if (m.type === 'diaria') return dayKey(d) === dayKey(now);
  if (m.type === 'semanal') return weekKey(d) === weekKey(now);
  return true;
}

export function missionProgress(m: Mission, activities: Activity[], inventory: UserItem[], now: Date): number {
  if (m.metric === 'itens_colecao') {
    const ids = new Set(inventory.map((u) => u.itemId));
    return ITEMS.filter((i) => i.collectionId === m.collectionId && ids.has(i.id)).length;
  }
  const valid = activities.filter((a) => a.status === 'aprovada' && inPeriod(m, a.finishedAt, now));
  if (m.metric === 'atividades') return valid.length;
  return valid.reduce((s, a) => s + a.distanceM, 0);
}

export interface MissionView {
  mission: Mission;
  progress: number;
  ratio: number;
  claimed: boolean;
}

export function missionViews(activities: Activity[], inventory: UserItem[], claims: RewardClaim[], now: Date): MissionView[] {
  return MISSIONS.map((mission) => {
    const progress = missionProgress(mission, activities, inventory, now);
    const pk = periodKey(mission, now);
    const claimed = claims.some((c) => c.missionId === mission.id && c.periodKey === pk);
    return { mission, progress, ratio: Math.min(1, progress / mission.target), claimed };
  });
}
