// Ofensiva (dias seguidos com atividade) e meta semanal pessoal. Como as missões, tudo é
// derivado das atividades aprovadas, sem contador guardado à parte; as recompensas passam
// pelo mesmo livro-caixa com chave de idempotência (uma vez por sequência / por semana).
import { post } from '@/modules/economy/ledger';
import type { Activity, GameDb, Mission, WeeklyGoal } from '@/types';
import { dayKey, weekKey } from '@/utils/dates';

export const DEFAULT_GOAL: WeeklyGoal = { metric: 'dias', target: 3 };

export const GOAL_OPTIONS: Record<WeeklyGoal['metric'], number[]> = {
  dias: [2, 3, 4, 5, 6],
  km: [5, 10, 15, 20, 30],
};

/** Prêmios ao atingir cada tamanho de ofensiva (uma vez por sequência). */
export const MARCOS_OFENSIVA = [
  { dias: 3, coins: 30, xp: 20 },
  { dias: 7, coins: 80, xp: 50 },
  { dias: 14, coins: 150, xp: 100 },
  { dias: 30, coins: 300, xp: 200 },
];

/** Bônus proporcional à meta: escolher uma meta fácil rende pouco. */
export function goalReward(g: WeeklyGoal): { coins: number; xp: number } {
  return g.metric === 'dias' ? { coins: 20 * g.target, xp: 15 * g.target } : { coins: 8 * g.target, xp: 6 * g.target };
}

export function isValidGoal(g: WeeklyGoal): boolean {
  return GOAL_OPTIONS[g.metric]?.includes(g.target) ?? false;
}

const aprovadas = (activities: Activity[]) => activities.filter((a) => a.status === 'aprovada');

function diaAnterior(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
}

export interface Ofensiva {
  atual: number;
  recorde: number;
  /** Já há atividade aprovada hoje. */
  hojeFeito: boolean;
  /** Ofensiva ativa que acaba se não houver atividade hoje. */
  emRisco: boolean;
  /** Primeiro dia da sequência atual (identifica a sequência para os prêmios). */
  inicio: string | null;
  proximoMarco: number | null;
}

export function ofensiva(activities: Activity[], now = new Date()): Ofensiva {
  const dias = new Set(aprovadas(activities).map((a) => dayKey(new Date(a.finishedAt))));
  const hojeFeito = dias.has(dayKey(now));
  let cursor = hojeFeito ? now : diaAnterior(now);
  let atual = 0;
  let inicio: string | null = null;
  while (dias.has(dayKey(cursor))) {
    atual += 1;
    inicio = dayKey(cursor);
    cursor = diaAnterior(cursor);
  }
  // Recorde: maior sequência de dias consecutivos no histórico.
  let recorde = 0;
  for (const k of dias) {
    const [y, m, d] = k.split('-').map(Number);
    if (dias.has(dayKey(new Date(y, m - 1, d - 1)))) continue; // não é início de sequência
    let n = 0;
    let c = new Date(y, m - 1, d);
    while (dias.has(dayKey(c))) {
      n += 1;
      c = new Date(c.getFullYear(), c.getMonth(), c.getDate() + 1);
    }
    recorde = Math.max(recorde, n);
  }
  const proximoMarco = MARCOS_OFENSIVA.find((mk) => mk.dias > atual)?.dias ?? null;
  return { atual, recorde, hojeFeito, emRisco: !hojeFeito && atual > 0, inicio, proximoMarco };
}

export interface DiaDaSemana {
  key: string;
  label: string;
  ativo: boolean;
  hoje: boolean;
  futuro: boolean;
}

const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

/** Os 7 dias da semana atual (segunda a domingo). */
export function semana(activities: Activity[], now = new Date()): DiaDaSemana[] {
  const dias = new Set(aprovadas(activities).map((a) => dayKey(new Date(a.finishedAt))));
  const dow = (now.getDay() + 6) % 7;
  const hoje = dayKey(now);
  return LETRAS.map((label, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow + i);
    const key = dayKey(d);
    return { key, label, ativo: dias.has(key), hoje: key === hoje, futuro: i > dow };
  });
}

export interface MetaSemanal {
  goal: WeeklyGoal;
  progress: number;
  ratio: number;
  done: boolean;
  claimed: boolean;
  reward: { coins: number; xp: number };
}

export function metaSemanal(db: Pick<GameDb, 'activities' | 'claims' | 'weeklyGoal'>, now = new Date()): MetaSemanal {
  const goal = db.weeklyGoal ?? DEFAULT_GOAL;
  const wk = weekKey(now);
  const daSemana = aprovadas(db.activities).filter((a) => weekKey(new Date(a.finishedAt)) === wk);
  const progress =
    goal.metric === 'dias'
      ? new Set(daSemana.map((a) => dayKey(new Date(a.finishedAt)))).size
      : daSemana.reduce((s, a) => s + a.distanceM, 0) / 1000;
  const claimed = db.claims.some((c) => c.missionId === 'meta-semanal' && c.periodKey === wk);
  return { goal, progress, ratio: Math.min(1, progress / goal.target), done: progress >= goal.target, claimed, reward: goalReward(goal) };
}

export function descreverMeta(g: WeeklyGoal): string {
  return g.metric === 'dias' ? `${g.target} dias ativos na semana` : `${g.target} km na semana`;
}

function premiar(db: GameDb, id: string, periodKey: string, reward: { coins: number; xp: number }, now: Date): GameDb {
  const key = `${id}:${periodKey}`;
  let ledger = post(db.ledger, { kind: 'xp', amount: reward.xp, source: 'missao', sourceId: id, idempotencyKey: `${key}:xp` }, now);
  ledger = post(ledger, { kind: 'moedas', amount: reward.coins, source: 'missao', sourceId: id, idempotencyKey: `${key}:moedas` }, now);
  return { ...db, ledger, claims: [...db.claims, { missionId: id, periodKey, idempotencyKey: key, claimedAt: now.toISOString() }] };
}

/** Concede prêmios de ofensiva e da meta semanal ainda não resgatados. Devolve-os como "missões" para a tela de resultado. */
export function settleHabits(db: GameDb, now: Date, completed: Mission[]): GameDb {
  const of = ofensiva(db.activities, now);
  if (of.inicio) {
    for (const mk of MARCOS_OFENSIVA) {
      if (mk.dias > of.atual) break;
      const id = `ofensiva-${mk.dias}`;
      if (db.claims.some((c) => c.missionId === id && c.periodKey === of.inicio)) continue;
      db = premiar(db, id, of.inicio, mk, now);
      completed.push({ id, name: `Ofensiva de ${mk.dias} dias`, type: 'permanente', metric: 'atividades', target: mk.dias, reward: mk });
    }
  }
  const meta = metaSemanal(db, now);
  if (meta.done && !meta.claimed) {
    db = premiar(db, 'meta-semanal', weekKey(now), meta.reward, now);
    completed.push({ id: 'meta-semanal', name: `Meta da semana: ${descreverMeta(meta.goal)}`, type: 'semanal', metric: 'atividades', target: meta.goal.target, reward: meta.reward });
  }
  return db;
}
