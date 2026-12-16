// Cálculo do trajeto a partir dos pontos do GPS (puro, sem dependência de plataforma).
// O GPS "treme" alguns metros mesmo parado; somar esses pulos infla a distância e entorta o
// desenho (primeiro teste: 57 m de ida e volta viraram 298 m). Por isso:
//  1. leituras imprecisas são descartadas;
//  2. a posição usada é a média das últimas leituras, pesada pela precisão;
//  3. se o próprio GPS diz que a velocidade é quase zero, não se conta deslocamento;
//  4. só conta distância quando a posição suavizada se afasta o bastante da última referência,
//     e nunca mais do que a velocidade medida pelo GPS permite no período (velocidade × tempo);
//  5. saltos impossíveis para a modalidade são ignorados e contados.
import { VALIDATION_RULES } from '@/modules/activities/validation';
import type { ActivityType } from '@/types';

export interface GpsPoint {
  lat: number;
  lon: number;
  /** Momento da leitura, em ms. */
  t: number;
  /** Precisão informada pelo aparelho, em metros. */
  acc: number;
  /** Velocidade medida pelo GPS (m/s), quando o aparelho informa. */
  spd?: number | null;
}

export interface TrackState {
  distanceM: number;
  /** Pontos suavizados aceitos (usados só para desenhar o trajeto no aparelho; não vão para o servidor). */
  route: GpsPoint[];
  /** Última referência usada para somar distância; null logo após iniciar ou retomar. */
  last: GpsPoint | null;
  /** Últimas leituras boas, para a média móvel. */
  window: GpsPoint[];
  /** Distância permitida pela velocidade do GPS desde a última referência (null: aparelho não informa). */
  spdBudgetM: number | null;
  accepted: number;
  rejectedAccuracy: number;
  jumps: number;
  accSum: number;
  lastAcc: number | null;
}

export const GPS_RULES = {
  /** Leituras com precisão pior que isso são descartadas. */
  maxAccuracyM: 25,
  /** Quantas leituras entram na média móvel. */
  window: 5,
  /** Deslocamento mínimo da posição suavizada para contar distância. */
  minStepM: 8,
  /** Deslocamento mínimo quando o aparelho não informa a velocidade (sem o limite por velocidade). */
  minStepSemVelocidadeM: 20,
  /** Fração da precisão usada como deslocamento mínimo, quando maior que minStepM. */
  stepAccFactor: 0.8,
  /** Abaixo dessa velocidade medida pelo GPS (m/s) o aparelho é considerado parado. */
  stillSpeedMs: 0.5,
  /** Folga do deslocamento da posição sobre o que a velocidade do GPS indica (fração e metros). */
  speedBudgetFactor: 1.5,
  speedBudgetExtraM: 5,
  /** Máximo de orçamento de velocidade não usado que passa para o trecho seguinte. */
  speedBudgetCarryM: 30,
  /** Velocidade entre dois pontos acima de (máximo da modalidade × fator) é considerada salto. */
  jumpFactor: 1.6,
};

export function emptyTrack(): TrackState {
  return { distanceM: 0, route: [], last: null, window: [], spdBudgetM: 0, accepted: 0, rejectedAccuracy: 0, jumps: 0, accSum: 0, lastAcc: null };
}

const R = 6371000;
const rad = (d: number) => (d * Math.PI) / 180;

/** Distância em metros entre dois pontos (fórmula de haversine). */
export function haversine(a: GpsPoint, b: GpsPoint): number {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Média das leituras pesada por 1/precisão². A precisão resultante melhora com mais leituras. */
export function smooth(win: GpsPoint[]): GpsPoint {
  let w = 0, lat = 0, lon = 0;
  for (const p of win) {
    const k = 1 / Math.max(1, p.acc) ** 2;
    w += k;
    lat += p.lat * k;
    lon += p.lon * k;
  }
  const lastP = win[win.length - 1];
  return { lat: lat / w, lon: lon / w, t: lastP.t, acc: Math.sqrt(1 / w), spd: lastP.spd };
}

export function addPoint(s: TrackState, p: GpsPoint, type: ActivityType): TrackState {
  const base = { ...s, lastAcc: p.acc };
  if (!Number.isFinite(p.acc) || p.acc > GPS_RULES.maxAccuracyM) {
    return { ...base, rejectedAccuracy: s.rejectedAccuracy + 1 };
  }
  // Salto impossível em relação à leitura anterior (descontada a imprecisão das duas): descarta.
  const prev = s.window[s.window.length - 1];
  if (prev) {
    const dt = (p.t - prev.t) / 1000;
    if (dt <= 0) return s;
    const maxMs = (VALIDATION_RULES.speedKmh[type].max * GPS_RULES.jumpFactor) / 3.6;
    if (haversine(prev, p) > maxMs * dt + prev.acc + p.acc) {
      return { ...base, jumps: s.jumps + 1, window: [p] };
    }
  }
  const window = [...s.window, p].slice(-GPS_RULES.window);
  const temVelocidade = p.spd != null && p.spd >= 0;
  const parado = temVelocidade && p.spd! < GPS_RULES.stillSpeedMs;
  // Orçamento de distância pela velocidade medida (efeito Doppler, bem menos sujeita ao tremor).
  let spdBudgetM: number | null = null;
  if (temVelocidade && s.spdBudgetM != null) {
    const dt = prev ? (p.t - prev.t) / 1000 : 0;
    spdBudgetM = s.spdBudgetM + (parado ? 0 : p.spd! * dt);
  }
  const counted = { ...base, window, spdBudgetM, accepted: s.accepted + 1, accSum: s.accSum + p.acc };
  const pos = smooth(window);
  if (!s.last) return { ...counted, last: pos, route: [...s.route, pos], spdBudgetM: temVelocidade ? 0 : null };

  if (parado) return counted;
  const d = haversine(s.last, pos);
  const passo = Math.max(
    spdBudgetM == null ? GPS_RULES.minStepSemVelocidadeM : GPS_RULES.minStepM,
    GPS_RULES.stepAccFactor * pos.acc,
  );
  if (d < passo) return counted;
  // Com velocidade: a distância vem da velocidade × tempo, limitada pelo deslocamento da posição
  // (com folga). Sem velocidade: vale o deslocamento da posição.
  const soma = spdBudgetM == null
    ? d
    : Math.min(spdBudgetM, d * GPS_RULES.speedBudgetFactor + GPS_RULES.speedBudgetExtraM);
  return {
    ...counted,
    distanceM: s.distanceM + soma,
    last: pos,
    route: [...s.route, pos],
    // O que a velocidade indicou e a posição ainda não confirmou passa para o próximo trecho.
    spdBudgetM: spdBudgetM == null ? null : Math.min(GPS_RULES.speedBudgetCarryM, spdBudgetM - soma),
  };
}

export function trackSummary(s: TrackState) {
  return {
    points: s.accepted,
    jumps: s.jumps,
    avgAccuracyM: s.accepted ? Math.round(s.accSum / s.accepted) : 0,
  };
}
