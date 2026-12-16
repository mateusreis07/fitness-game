// Estado da atividade com GPS, compartilhado entre a tela e a tarefa em segundo plano.
// O andamento é salvo no aparelho (AsyncStorage): se o Android fechar o app no meio da
// atividade, ela é restaurada ao abrir de novo (ver tracker.ts).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import type { ActivityType } from '@/types';
import { addPoint, emptyTrack, type GpsPoint, type TrackState } from './track';

export type GpsStatus = 'parado' | 'rastreando' | 'pausado';
export type GpsPermission = 'completa' | 'so-com-app-aberto' | 'negada' | 'desligado';

/** Chave do andamento salvo. Fica só no aparelho (o trajeto é privado). */
export const ANDAMENTO_KEY = 'ffg:gps:atual';
/** Intervalo mínimo entre salvamentos durante o rastreamento. */
const SALVAR_A_CADA_MS = 5000;

interface Andamento {
  status: GpsStatus;
  type: ActivityType;
  clientId: string | null;
  permission: GpsPermission | null;
  track: TrackState;
  raw: GpsPoint[];
  startedAt: number | null;
  pausedMs: number;
  pausedSince: number | null;
}

interface GpsState extends Andamento {
  /** true depois de ler o andamento salvo; antes disso as leituras ficam na fila. */
  hydrated: boolean;
  fila: GpsPoint[];
  /** A atividade atual foi recuperada depois de o app ser fechado. */
  restaurada: boolean;
  begin(type: ActivityType, clientId: string, permission: GpsPermission): void;
  push(points: GpsPoint[]): void;
  pause(): void;
  resume(): void;
  end(): { track: TrackState; raw: GpsPoint[]; durationS: number; startedAt: number; clientId: string | null };
  hydrate(): Promise<Andamento | null>;
}

const PARADO: Andamento = {
  status: 'parado',
  type: 'caminhada',
  clientId: null,
  permission: null,
  track: emptyTrack(),
  raw: [],
  startedAt: null,
  pausedMs: 0,
  pausedSince: null,
};

let ultimoSalvamento = 0;

function salvar(s: Andamento, agora = false) {
  const now = Date.now();
  if (!agora && now - ultimoSalvamento < SALVAR_A_CADA_MS) return;
  ultimoSalvamento = now;
  const { status, type, clientId, permission, track, raw, startedAt, pausedMs, pausedSince } = s;
  const job =
    status === 'parado'
      ? AsyncStorage.removeItem(ANDAMENTO_KEY)
      : AsyncStorage.setItem(ANDAMENTO_KEY, JSON.stringify({ status, type, clientId, permission, track, raw, startedAt, pausedMs, pausedSince }));
  job.catch(() => undefined);
}

export const useGps = create<GpsState>((set, get) => ({
  ...PARADO,
  hydrated: false,
  fila: [],
  restaurada: false,
  begin(type, clientId, permission) {
    set({ ...PARADO, status: 'rastreando', type, clientId, permission, startedAt: Date.now(), restaurada: false });
    salvar(get(), true);
  },
  push(points) {
    const s = get();
    if (!s.hydrated) {
      set({ fila: [...s.fila, ...points] });
      return;
    }
    if (s.status !== 'rastreando') return;
    let track = s.track;
    for (const p of points) track = addPoint(track, p, s.type);
    set({ track, raw: [...s.raw, ...points] });
    salvar(get());
  },
  pause() {
    if (get().status !== 'rastreando') return;
    set({ status: 'pausado', pausedSince: Date.now() });
    salvar(get(), true);
  },
  resume() {
    const s = get();
    if (s.status !== 'pausado') return;
    // Sem ponto de referência: o trecho andado durante a pausa não conta.
    set({ status: 'rastreando', pausedMs: s.pausedMs + (Date.now() - (s.pausedSince ?? Date.now())), pausedSince: null, track: { ...s.track, last: null, window: [] } });
    salvar(get(), true);
  },
  end() {
    const s = get();
    const now = Date.now();
    const startedAt = s.startedAt ?? now;
    const paused = s.pausedMs + (s.pausedSince ? now - s.pausedSince : 0);
    const durationS = Math.max(1, Math.round((now - startedAt - paused) / 1000));
    const { track, raw, clientId } = s;
    set({ ...PARADO, restaurada: false });
    salvar(get(), true);
    return { track, raw, durationS, startedAt, clientId };
  },
  async hydrate() {
    let salvo: Andamento | null = null;
    try {
      const txt = await AsyncStorage.getItem(ANDAMENTO_KEY);
      salvo = txt ? (JSON.parse(txt) as Andamento) : null;
    } catch {
      salvo = null;
    }
    const fila = get().fila;
    if (salvo && salvo.status !== 'parado') {
      set({ ...PARADO, ...salvo, hydrated: true, fila: [], restaurada: true });
    } else {
      set({ hydrated: true, fila: [] });
      salvo = null;
    }
    if (fila.length) get().push(fila);
    return salvo;
  },
}));

/** Tempo de atividade (sem pausas), em segundos. */
export function elapsedS(s: Pick<GpsState, 'startedAt' | 'pausedMs' | 'pausedSince'>, now = Date.now()): number {
  if (!s.startedAt) return 0;
  const paused = s.pausedMs + (s.pausedSince ? now - s.pausedSince : 0);
  return Math.max(0, Math.round((now - s.startedAt - paused) / 1000));
}
