// Validação de atividades (item 5.4). Regras configuráveis; na versão com Supabase isto
// roda numa Edge Function, nunca no aparelho.
import type { Activity, ActivityInput, ActivityType } from '@/types';

export const VALIDATION_RULES = {
  speedKmh: {
    caminhada: { min: 1.5, max: 9 },
    corrida: { min: 4.5, max: 22 },
  } satisfies Record<ActivityType, { min: number; max: number }>,
  minDistanceM: 100,
  maxDurationS: 6 * 3600,
  /** Folga para pequenas imprecisões de GPS antes de rejeitar por velocidade. */
  tolerance: 0.1,
  /** Atividades com GPS: mínimo de leituras boas e proporção máxima de saltos impossíveis. */
  gpsMinPoints: 10,
  gpsMaxJumpRatio: 0.15,
};

export interface ValidationResult {
  ok: boolean;
  reason?: string;
}

export function validateActivity(input: ActivityInput, history: Activity[]): ValidationResult {
  const r = VALIDATION_RULES;
  if (!Number.isFinite(input.distanceM) || !Number.isFinite(input.durationS) || input.durationS <= 0) {
    return { ok: false, reason: 'Dados da atividade inválidos.' };
  }
  if (input.distanceM < r.minDistanceM) {
    return { ok: false, reason: `Distância mínima de ${r.minDistanceM} m não atingida.` };
  }
  if (input.durationS > r.maxDurationS) {
    return { ok: false, reason: 'Duração acima do limite de 6 horas.' };
  }
  if (input.source === 'gps') {
    const g = input.gps;
    if (!g || g.points < r.gpsMinPoints) {
      return { ok: false, reason: 'Sinal de GPS insuficiente para confirmar o trajeto.' };
    }
    if (g.jumps / g.points > r.gpsMaxJumpRatio) {
      return { ok: false, reason: 'Trajeto com saltos de GPS demais.' };
    }
  }
  const kmh = input.distanceM / 1000 / (input.durationS / 3600);
  const lim = r.speedKmh[input.type];
  if (kmh > lim.max * (1 + r.tolerance)) {
    return { ok: false, reason: `Velocidade média de ${kmh.toFixed(1)} km/h incompatível com ${input.type}.` };
  }
  if (kmh < lim.min * (1 - r.tolerance)) {
    return { ok: false, reason: `Velocidade média de ${kmh.toFixed(1)} km/h baixa demais para ${input.type}.` };
  }
  const start = new Date(input.startedAt).getTime();
  const end = new Date(input.finishedAt).getTime();
  const overlap = history.some((a) => {
    if (a.status !== 'aprovada') return false;
    const s = new Date(a.startedAt).getTime();
    const e = new Date(a.finishedAt).getTime();
    return start < e && s < end;
  });
  if (overlap) return { ok: false, reason: 'Sobrepõe outra atividade já registrada.' };
  return { ok: true };
}
