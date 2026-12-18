// Transforma um treino do relógio (Health Connect) em atividade, com as mesmas regras do GPS do celular.
// A distância é recalculada aqui a partir do trajeto (não se confia no número do outro app) e os saltos
// impossíveis para a modalidade são descartados e contados, como no GPS do celular.
import { GPS_RULES, haversine, type GpsPoint } from '@/modules/activities/gps/track';
import { ORIGENS_RELOGIO, VALIDATION_RULES } from '@/modules/activities/validation';
import type { ActivityInput, ActivityType } from '@/types';

/** Relógios nem sempre informam a precisão de cada ponto; GPS de relógio fica em torno disso. */
const PRECISAO_PADRAO_M = 10;

export interface TreinoParaConverter {
  id: string;
  tipo: ActivityType | null;
  esteira: boolean;
  inicio: string;
  fim: string;
  origem: string;
  digitado: boolean;
}

export interface PontoDoRelogio {
  time: string;
  latitude: number;
  longitude: number;
  horizontalAccuracy?: { inMeters: number };
}

/** Por que o treino nem pode ser enviado (null: pode tentar). */
export function motivoParaNaoImportar(t: TreinoParaConverter, temTrajeto: boolean): string | null {
  if (!t.tipo) return 'Só caminhadas e corridas contam.';
  if (t.esteira) return 'Corrida na esteira não tem trajeto GPS.';
  if (t.digitado) return 'Treino digitado à mão não conta.';
  if (!Object.hasOwn(ORIGENS_RELOGIO, t.origem)) return 'Gravado por um app que ainda não é aceito.';
  if (!temTrajeto) return 'O app do relógio não enviou o trajeto GPS.';
  return null;
}

export const nomeDaOrigem = (pkg: string) => ORIGENS_RELOGIO[pkg] ?? pkg;

export const idDaImportacao = (id: string) => `hc:${id}`.slice(0, 64);

export function converterTreino(t: TreinoParaConverter, pontos: PontoDoRelogio[]): { input: ActivityInput; rota: GpsPoint[] } {
  const tipo = t.tipo ?? 'caminhada';
  const lidos: GpsPoint[] = pontos
    .map((p) => ({
      lat: p.latitude,
      lon: p.longitude,
      t: Date.parse(p.time),
      acc: p.horizontalAccuracy && p.horizontalAccuracy.inMeters > 0 ? p.horizontalAccuracy.inMeters : PRECISAO_PADRAO_M,
    }))
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon) && Number.isFinite(p.t))
    .sort((a, b) => a.t - b.t);

  const maxMs = (VALIDATION_RULES.speedKmh[tipo].max * GPS_RULES.jumpFactor) / 3.6;
  const rota: GpsPoint[] = [];
  let distanciaM = 0;
  let saltos = 0;
  let somaPrecisao = 0;
  for (const p of lidos) {
    const ant = rota[rota.length - 1];
    if (ant) {
      const dt = (p.t - ant.t) / 1000;
      if (dt <= 0) continue;
      const d = haversine(ant, p);
      if (d > maxMs * dt + ant.acc + p.acc) {
        saltos++;
        continue;
      }
      distanciaM += d;
    }
    rota.push(p);
    somaPrecisao += p.acc;
  }

  const inicio = Date.parse(t.inicio);
  const fim = Date.parse(t.fim);
  const input: ActivityInput = {
    clientId: idDaImportacao(t.id),
    type: tipo,
    distanceM: Math.round(distanciaM),
    durationS: Math.max(1, Math.round((fim - inicio) / 1000)),
    startedAt: new Date(inicio).toISOString(),
    finishedAt: new Date(fim).toISOString(),
    source: 'gps',
    gps: {
      points: rota.length,
      jumps: saltos,
      avgAccuracyM: rota.length ? Math.round(somaPrecisao / rota.length) : 0,
      origem: t.origem,
    },
  };
  return { input, rota };
}
