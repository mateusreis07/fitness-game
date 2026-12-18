// Validação de atividades (item 5.4). Regras configuráveis; na versão com Supabase isto
// roda numa Edge Function, nunca no aparelho.
import type { Activity, ActivityInput, ActivityType } from '@/types';
import { dayKey } from '@/utils/dates';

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
  /** O app lê o GPS a cada 2 s; menos de 1 leitura boa por minuto não confirma o trajeto. */
  gpsMinPointsPerMin: 1,
  /** O app só aceita leituras com precisão até 25 m; média pior que isso indica dados forjados. */
  gpsMaxAvgAccuracyM: 30,
  /** A duração em movimento não pode passar do tempo entre início e fim (folga de 1 min). */
  elapsedToleranceS: 60,
  /** Limites por conta e por dia (soma das atividades aprovadas). */
  maxKmPerDay: 80,
  maxActivitiesPerDay: 15,
};

/**
 * Apps de relógio aceitos na importação pelo Health Connect (pacote → nome mostrado).
 * Outros apps podem escrever treinos digitados ou inventados no Health Connect; por isso só estes contam.
 */
export const ORIGENS_RELOGIO: Record<string, string> = {
  'com.garmin.android.apps.connectmobile': 'Garmin Connect',
  'com.sec.android.app.shealth': 'Samsung Health',
  'com.google.android.apps.fitness': 'Google Fit',
  'com.fitbit.FitbitMobile': 'Fitbit',
  'com.strava': 'Strava',
  'com.yf.smart.coros.dist': 'COROS',
  'fi.polar.polarflow': 'Polar Flow',
  'com.huami.watch.hmwatchmanager': 'Zepp (Amazfit)',
  'com.xiaomi.wearable': 'Mi Fitness',
  'com.mi.health': 'Mi Fitness',
  'com.huawei.health': 'Huawei Saúde',
  'com.stt.android.suunto': 'Suunto',
  'com.withings.wiscale2': 'Withings',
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
  const start = new Date(input.startedAt).getTime();
  const end = new Date(input.finishedAt).getTime();
  if (!(end >= start) || input.durationS > (end - start) / 1000 + r.elapsedToleranceS) {
    return { ok: false, reason: 'Duração maior que o tempo entre o início e o fim.' };
  }
  if (input.source === 'gps') {
    const g = input.gps;
    if (!g || g.points < r.gpsMinPoints) {
      return { ok: false, reason: 'Sinal de GPS insuficiente para confirmar o trajeto.' };
    }
    if (g.jumps / g.points > r.gpsMaxJumpRatio) {
      return { ok: false, reason: 'Trajeto com saltos de GPS demais.' };
    }
    if (g.points < (input.durationS / 60) * r.gpsMinPointsPerMin) {
      return { ok: false, reason: 'Poucas leituras de GPS para a duração da atividade.' };
    }
    if (!(g.avgAccuracyM >= 0) || g.avgAccuracyM > r.gpsMaxAvgAccuracyM) {
      return { ok: false, reason: 'Precisão do GPS incompatível com o trajeto.' };
    }
    if (g.origem != null && !Object.hasOwn(ORIGENS_RELOGIO, g.origem)) {
      return { ok: false, reason: 'Treino importado de um app de relógio não aceito.' };
    }
  }
  const kmh = input.distanceM / 1000 / (input.durationS / 3600);
  const lim = r.speedKmh[input.type];
  if (kmh > lim.max * (1 + r.tolerance)) {
    return { ok: false, reason: `Velocidade média de ${kmh.toFixed(1).replace(".", ",")} km/h incompatível com ${input.type}.` };
  }
  if (kmh < lim.min * (1 - r.tolerance)) {
    return { ok: false, reason: `Velocidade média de ${kmh.toFixed(1).replace(".", ",")} km/h baixa demais para ${input.type}.` };
  }
  const aprovadas = history.filter((a) => a.status === 'aprovada');
  const overlap = aprovadas.some((a) => {
    const s = new Date(a.startedAt).getTime();
    const e = new Date(a.finishedAt).getTime();
    return start < e && s < end;
  });
  if (overlap) return { ok: false, reason: 'Sobrepõe outra atividade já registrada.' };
  const dia = dayKey(new Date(input.finishedAt));
  const doDia = aprovadas.filter((a) => dayKey(new Date(a.finishedAt)) === dia);
  if (doDia.length >= r.maxActivitiesPerDay) {
    return { ok: false, reason: `Limite de ${r.maxActivitiesPerDay} atividades por dia atingido.` };
  }
  const kmDia = doDia.reduce((t, a) => t + a.distanceM, input.distanceM) / 1000;
  if (kmDia > r.maxKmPerDay) {
    return { ok: false, reason: `Limite de ${r.maxKmPerDay} km por dia ultrapassado.` };
  }
  return { ok: true };
}

/** O que fazer para a próxima atividade ser aprovada, a partir do motivo da recusa. */
export function dicaDaRecusa(reason: string | undefined): string | null {
  const r = reason ?? '';
  if (/Distância mínima/.test(r)) return `Caminhe ou corra pelo menos ${VALIDATION_RULES.minDistanceM} m antes de finalizar.`;
  if (/GPS|leituras/.test(r)) {
    return 'Faça a atividade ao ar livre, longe de prédios altos, e espere o selo do GPS no mapa mostrar boa precisão (±15 m ou menos) antes de iniciar. Com a permissão de localização "o tempo todo", o GPS continua com a tela bloqueada.';
  }
  if (/incompatível/.test(r)) return 'Confira se escolheu o tipo certo (Caminhada ou Corrida). Trajetos de carro, ônibus ou bicicleta não contam.';
  if (/baixa demais/.test(r)) return 'Se precisar parar no meio, use Pausar: o tempo parado entra no ritmo e pode derrubar a média.';
  if (/Sobrepõe/.test(r)) return 'Já existe uma atividade aprovada nesse horário.';
  if (/por dia/.test(r)) return 'Volte amanhã: o limite diário recomeça à meia-noite.';
  if (/início e o fim/.test(r)) return 'O relógio do celular pode estar errado. Ative "data e hora automáticas" nas configurações.';
  if (/relógio não aceito/.test(r)) return 'Por enquanto só contam treinos gravados nos apps de relógio da lista (Garmin, Samsung Health, Fitbit, Strava e outros).';
  if (/6 horas/.test(r)) return 'Atividades com mais de 6 horas não contam. Divida em partes menores.';
  return null;
}
