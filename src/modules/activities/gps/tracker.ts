// GPS real (Android/iOS). Com permissão "o tempo todo", usa uma tarefa em segundo plano com
// notificação fixa (continua com a tela bloqueada); sem ela, acompanha só com o app aberto.
// Importado no _layout para a tarefa ficar registrada desde a abertura do app.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import type { ActivityType } from '@/types';
import { useGps, type GpsPermission } from './store';
import type { GpsPoint } from './track';

export type { GpsPermission };
export const gpsAvailable = true;

const TASK = 'ffg-atividade-gps';
let foregroundSub: Location.LocationSubscription | null = null;

function toPoints(locations: Location.LocationObject[]): GpsPoint[] {
  return locations.map((l) => ({
    lat: l.coords.latitude,
    lon: l.coords.longitude,
    t: l.timestamp,
    acc: l.coords.accuracy ?? Number.POSITIVE_INFINITY,
    spd: l.coords.speed,
  }));
}

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
  if (error || !data) return;
  useGps.getState().push(toPoints(data.locations));
});

const OPCOES = {
  accuracy: Location.Accuracy.BestForNavigation,
  timeInterval: 2000,
  distanceInterval: 0,
};

async function startUpdates(permission: GpsPermission) {
  if (permission === 'completa') {
    await Location.startLocationUpdatesAsync(TASK, {
      ...OPCOES,
      activityType: Location.ActivityType.Fitness,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'Atividade em andamento',
        notificationBody: 'Medindo sua distância pelo GPS.',
        notificationColor: '#7A5AE0',
      },
    });
  } else {
    foregroundSub = await Location.watchPositionAsync(OPCOES, (l) => useGps.getState().push(toPoints([l])));
  }
}

async function stopUpdates() {
  foregroundSub?.remove();
  foregroundSub = null;
  if (await TaskManager.isTaskRegisteredAsync(TASK)) await Location.stopLocationUpdatesAsync(TASK);
}

/** Permissão atual, sem perguntar ao usuário. */
async function permissaoAtual(): Promise<GpsPermission> {
  if (!(await Location.hasServicesEnabledAsync())) return 'desligado';
  const fg = await Location.getForegroundPermissionsAsync();
  if (fg.status !== 'granted') return 'negada';
  const bg = await Location.getBackgroundPermissionsAsync();
  return bg.status === 'granted' ? 'completa' : 'so-com-app-aberto';
}

// Ao abrir o app: se havia atividade em andamento (o app foi fechado no meio), restaura e
// religa o GPS; senão, desliga um rastreamento que tenha ficado ligado sem dono.
void (async () => {
  try {
    const salvo = await useGps.getState().hydrate();
    if (!salvo) {
      if (await TaskManager.isTaskRegisteredAsync(TASK)) await Location.stopLocationUpdatesAsync(TASK);
      return;
    }
    // Pausada: o GPS só volta quando o usuário retomar.
    if (salvo.status !== 'rastreando') {
      await stopUpdates();
      return;
    }
    const perm = await permissaoAtual();
    if (perm === 'negada' || perm === 'desligado') {
      useGps.getState().pause();
      return;
    }
    const desejada = salvo.permission === 'completa' && perm === 'completa' ? 'completa' : 'so-com-app-aberto';
    const jaAtiva = await TaskManager.isTaskRegisteredAsync(TASK);
    if (desejada === 'completa' && jaAtiva) return; // a tarefa sobreviveu: continua entregando leituras
    await stopUpdates();
    await startUpdates(desejada);
  } catch {
    useGps.getState().pause();
  }
})();

export async function requestGpsPermission(): Promise<GpsPermission> {
  if (!(await Location.hasServicesEnabledAsync())) return 'desligado';
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') return 'negada';
  const bg = await Location.requestBackgroundPermissionsAsync();
  return bg.status === 'granted' ? 'completa' : 'so-com-app-aberto';
}

export async function startGps(type: ActivityType, permission: GpsPermission, clientId: string): Promise<void> {
  await stopUpdates();
  useGps.getState().begin(type, clientId, permission);
  await startUpdates(permission);
}

export function pauseGps() {
  useGps.getState().pause();
}

export async function resumeGps() {
  const s = useGps.getState();
  s.resume();
  // Depois de uma restauração com o GPS desligado (permissão/serviço), religa ao retomar.
  if (!foregroundSub && !(await TaskManager.isTaskRegisteredAsync(TASK))) {
    const perm = await permissaoAtual();
    if (perm === 'completa' || perm === 'so-com-app-aberto') {
      await startUpdates(s.permission === 'completa' && perm === 'completa' ? 'completa' : 'so-com-app-aberto');
    }
  }
}

/** Registro bruto da última atividade: fica só no aparelho, para calibrar os filtros. */
export const ULTIMO_REGISTRO_KEY = 'ffg:gps:ultima';

export async function stopGps() {
  await stopUpdates();
  const type = useGps.getState().type;
  const r = useGps.getState().end();
  await AsyncStorage.setItem(
    ULTIMO_REGISTRO_KEY,
    JSON.stringify({ type, startedAt: r.startedAt, durationS: r.durationS, distanceM: r.track.distanceM, raw: r.raw }),
  ).catch(() => undefined);
  return r;
}
