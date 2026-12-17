// Trajetos das atividades com GPS, guardados SÓ no aparelho (chave própria, fora do estado do jogo,
// que um dia vai para o servidor). Servem para mostrar o mapa no detalhe da atividade.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GpsPoint } from '@/modules/activities/gps/track';

export const TRAJETOS_KEY = 'ffg:trajetos:v1';
/** Pontos por trajeto (o desenho não precisa de mais). */
const MAX_PONTOS = 400;
/** Trajetos guardados; os mais antigos saem. */
const MAX_TRAJETOS = 100;

/** [lat, lon] com 5 casas (~1 m). */
type Ponto = [number, number];
type Guardados = Record<string, { em: string; p: Ponto[] }>;

async function ler(): Promise<Guardados> {
  try {
    const raw = await AsyncStorage.getItem(TRAJETOS_KEY);
    return raw ? (JSON.parse(raw) as Guardados) : {};
  } catch {
    return {};
  }
}

/** Reduz o trajeto mantendo o primeiro e o último ponto. */
export function reduzir(route: Pick<GpsPoint, 'lat' | 'lon'>[], max = MAX_PONTOS): Ponto[] {
  const r5 = (n: number) => Math.round(n * 1e5) / 1e5;
  if (route.length <= max) return route.map((q) => [r5(q.lat), r5(q.lon)]);
  const passo = (route.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => {
    const q = route[Math.round(i * passo)];
    return [r5(q.lat), r5(q.lon)];
  });
}

export async function salvarTrajeto(clientId: string, route: GpsPoint[]): Promise<void> {
  if (route.length < 2) return;
  const todos = await ler();
  todos[clientId] = { em: new Date().toISOString(), p: reduzir(route) };
  const chaves = Object.keys(todos).sort((a, b) => todos[b].em.localeCompare(todos[a].em));
  for (const k of chaves.slice(MAX_TRAJETOS)) delete todos[k];
  await AsyncStorage.setItem(TRAJETOS_KEY, JSON.stringify(todos));
}

/** Pontos no formato do mapa (sem horário/precisão, que não são guardados). */
export async function lerTrajeto(clientId: string): Promise<GpsPoint[] | null> {
  const t = (await ler())[clientId];
  return t ? t.p.map(([lat, lon]) => ({ lat, lon, t: 0, acc: 0 })) : null;
}

export async function apagarTrajetos(): Promise<void> {
  await AsyncStorage.removeItem(TRAJETOS_KEY);
}
