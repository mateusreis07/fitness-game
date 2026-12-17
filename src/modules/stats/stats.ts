// Estatísticas e recordes pessoais, derivados das atividades aprovadas (nada guardado à parte).
// Caminhada e corrida têm recordes separados: o ritmo de uma não se compara com o da outra.
import type { Activity, ActivityType } from '@/types';
import { dayKey, weekKey } from '@/utils/dates';

export type Periodo = 'semana' | 'mes';
export type FiltroTipo = 'todas' | ActivityType;

/** Ritmo só vira recorde a partir desta distância (evita "recorde" em 200 m). */
export const MIN_KM_RITMO = 1;

const aprovadas = (activities: Activity[], tipo: FiltroTipo = 'todas') =>
  activities.filter((a) => a.status === 'aprovada' && (tipo === 'todas' || a.type === tipo));

export interface Totais {
  metros: number;
  segundos: number;
  atividades: number;
  /** Segundos por km; null sem distância suficiente. */
  ritmo: number | null;
}

export function totais(lista: Activity[]): Totais {
  const metros = lista.reduce((s, a) => s + a.distanceM, 0);
  const segundos = lista.reduce((s, a) => s + a.durationS, 0);
  return { metros, segundos, atividades: lista.length, ritmo: metros >= 10 ? segundos / (metros / 1000) : null };
}

export interface Barra {
  key: string;
  label: string;
  metros: number;
  hoje: boolean;
  futuro: boolean;
}

export interface Resumo {
  atual: Totais;
  anterior: Totais;
  barras: Barra[];
  /** Ex.: "14 a 20 de dez." ou "dezembro de 2026". */
  titulo: string;
  nomeAnterior: string;
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

const dia = (y: number, m: number, d: number) => new Date(y, m, d);
const entre = (a: Activity, ini: Date, fim: Date) => {
  const t = new Date(a.finishedAt).getTime();
  return t >= ini.getTime() && t < fim.getTime();
};

/** Totais do período atual, do anterior (para comparar) e as barras por dia. */
export function resumo(activities: Activity[], periodo: Periodo, tipo: FiltroTipo = 'todas', now = new Date()): Resumo {
  const lista = aprovadas(activities, tipo);
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  let ini: Date, fim: Date, iniAnt: Date, dias: Date[], titulo: string, nomeAnterior: string;
  if (periodo === 'semana') {
    const dow = (now.getDay() + 6) % 7;
    ini = dia(y, m, d - dow);
    fim = dia(y, m, d - dow + 7);
    iniAnt = dia(y, m, d - dow - 7);
    dias = Array.from({ length: 7 }, (_, i) => dia(y, m, d - dow + i));
    const ult = dias[6];
    titulo = ini.getMonth() === ult.getMonth()
      ? `${ini.getDate()} a ${ult.getDate()} de ${MESES[ult.getMonth()].slice(0, 3)}.`
      : `${ini.getDate()} de ${MESES[ini.getMonth()].slice(0, 3)}. a ${ult.getDate()} de ${MESES[ult.getMonth()].slice(0, 3)}.`;
    nomeAnterior = 'semana passada';
  } else {
    ini = dia(y, m, 1);
    fim = dia(y, m + 1, 1);
    iniAnt = dia(y, m - 1, 1);
    const n = new Date(y, m + 1, 0).getDate();
    dias = Array.from({ length: n }, (_, i) => dia(y, m, i + 1));
    titulo = `${MESES[m]} de ${y}`;
    nomeAnterior = 'mês passado';
  }
  const doPeriodo = lista.filter((a) => entre(a, ini, fim));
  // Compara com o mesmo trecho do período anterior (até o mesmo dia), para não punir o período em andamento.
  // (semana: até o mesmo dia da semana passada, inclusive; mês: até o mesmo dia do mês passado, inclusive.)
  const corte = periodo === 'semana' ? dia(y, m, d - 6) : dia(y, m - 1, Math.min(d, new Date(y, m, 0).getDate()) + 1);
  const anterior = lista.filter((a) => entre(a, iniAnt, corte));

  const porDia = new Map<string, number>();
  for (const a of doPeriodo) {
    const k = dayKey(new Date(a.finishedAt));
    porDia.set(k, (porDia.get(k) ?? 0) + a.distanceM);
  }
  const hoje = dayKey(now);
  const barras = dias.map((dt, i) => {
    const key = dayKey(dt);
    const label = periodo === 'semana' ? LETRAS[i] : [1, 10, 20].includes(dt.getDate()) || i === dias.length - 1 ? String(dt.getDate()) : '';
    return { key, label, metros: porDia.get(key) ?? 0, hoje: key === hoje, futuro: dt.getTime() > now.getTime() && key !== hoje };
  });
  return { atual: totais(doPeriodo), anterior: totais(anterior), barras, titulo, nomeAnterior };
}

export type TipoRecorde = 'distancia' | 'duracao' | 'ritmo';

export interface Recorde {
  tipo: TipoRecorde;
  activityId: string;
  /** Metros, segundos ou segundos por km. */
  valor: number;
  em: string;
}

export const NOME_RECORDE: Record<TipoRecorde, string> = {
  distancia: 'Maior distância',
  duracao: 'Mais tempo em movimento',
  ritmo: 'Melhor ritmo',
};

const ritmoDe = (a: Activity) => a.durationS / (a.distanceM / 1000);

/** Melhor marca de cada tipo entre as atividades dadas (já filtradas por modalidade). */
function melhores(lista: Activity[]): Recorde[] {
  const out: Recorde[] = [];
  let dist: Activity | null = null, dur: Activity | null = null, rit: Activity | null = null;
  // Em empate vale a mais antiga: quem chegou primeiro mantém o recorde.
  const ordem = [...lista].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  for (const a of ordem) {
    if (!dist || a.distanceM > dist.distanceM) dist = a;
    if (!dur || a.durationS > dur.durationS) dur = a;
    if (a.distanceM >= MIN_KM_RITMO * 1000 && (!rit || ritmoDe(a) < ritmoDe(rit))) rit = a;
  }
  if (dist && dist.distanceM > 0) out.push({ tipo: 'distancia', activityId: dist.id, valor: dist.distanceM, em: dist.finishedAt });
  if (dur) out.push({ tipo: 'duracao', activityId: dur.id, valor: dur.durationS, em: dur.finishedAt });
  if (rit) out.push({ tipo: 'ritmo', activityId: rit.id, valor: ritmoDe(rit), em: rit.finishedAt });
  return out;
}

export interface Recordes {
  porTipo: Record<ActivityType, Recorde[]>;
  /** Semana (segunda a domingo) com mais km, todas as modalidades. */
  melhorSemana: { key: string; metros: number } | null;
  total: Totais;
  /** Primeiro dia com atividade aprovada. */
  desde: string | null;
}

export function recordes(activities: Activity[]): Recordes {
  const lista = aprovadas(activities);
  const semanas = new Map<string, number>();
  for (const a of lista) {
    const k = weekKey(new Date(a.finishedAt));
    semanas.set(k, (semanas.get(k) ?? 0) + a.distanceM);
  }
  let melhorSemana: Recordes['melhorSemana'] = null;
  for (const [key, metros] of [...semanas].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (!melhorSemana || metros > melhorSemana.metros) melhorSemana = { key, metros };
  }
  const desde = lista.length ? lista.reduce((min, a) => (a.finishedAt < min ? a.finishedAt : min), lista[0].finishedAt) : null;
  return {
    porTipo: { caminhada: melhores(lista.filter((a) => a.type === 'caminhada')), corrida: melhores(lista.filter((a) => a.type === 'corrida')) },
    melhorSemana,
    total: totais(lista),
    desde,
  };
}

/** Recordes que esta atividade detém hoje (para os selos no detalhe). */
export function recordesDa(activity: Activity, activities: Activity[]): TipoRecorde[] {
  if (activity.status !== 'aprovada') return [];
  return recordes(activities).porTipo[activity.type].filter((r) => r.activityId === activity.id).map((r) => r.tipo);
}

/**
 * Recordes que a atividade acabou de bater, comparando com as anteriores da mesma modalidade.
 * A primeira atividade de uma modalidade não conta como recorde (não havia o que bater).
 */
export function novosRecordes(activity: Activity, activities: Activity[]): { tipo: TipoRecorde; anterior: number; valor: number }[] {
  if (activity.status !== 'aprovada') return [];
  const antes = aprovadas(activities, activity.type).filter((a) => a.id !== activity.id && a.finishedAt <= activity.finishedAt);
  if (antes.length === 0) return [];
  const velhos = melhores(antes);
  const atuais = melhores([...antes, activity]).filter((r) => r.activityId === activity.id);
  return atuais.flatMap((r) => {
    const v = velhos.find((x) => x.tipo === r.tipo);
    return v ? [{ tipo: r.tipo, anterior: v.valor, valor: r.valor }] : [];
  });
}

/** Rótulo da semana a partir do weekKey ("S2026-12-14" → "semana de 14/12/2026"). */
export function nomeSemana(key: string): string {
  const [yy, mm, dd] = key.slice(1).split('-');
  return `semana de ${dd}/${mm}/${yy}`;
}
