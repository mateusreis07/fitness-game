// GPS real (Android/iOS). Com permissão "o tempo todo", usa uma tarefa em segundo plano com
// notificação fixa (continua com a tela bloqueada); sem ela, acompanha só com o app aberto.
// Importado no _layout para a tarefa ficar registrada desde a abertura do app.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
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

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Localização do celular desligada: no Android mostra a janela do próprio sistema ("Ativar"), que liga com
 * um toque sem sair do app.
 * - 'ligada': a pessoa tocou em Ativar (o sistema leva um instante para ligar; espera até 5 s).
 * - 'recusada': tocou em "Agora não" na janela: não insiste com outro aviso.
 * - 'sem-janela': o aparelho não tem essa janela (ou iOS): o app oferece abrir as configurações.
 */
export async function ligarLocalizacao(): Promise<'ligada' | 'recusada' | 'sem-janela'> {
  if (Platform.OS !== 'android') return 'sem-janela';
  try {
    await Location.enableNetworkProviderAsync();
  } catch (e) {
    const recusou = /unsatisfied/i.test(String((e as { code?: string })?.code ?? '') + String((e as Error)?.message ?? ''));
    return recusou ? 'recusada' : 'sem-janela';
  }
  for (let i = 0; i < 10; i++) {
    if (await Location.hasServicesEnabledAsync()) return 'ligada';
    await esperar(500);
  }
  return 'ligada';
}

/** Abre a tela do sistema: localização do aparelho (Android) ou ajustes do app (iOS / permissão negada). */
export async function abrirConfiguracoes(oQue: 'localizacao' | 'permissao'): Promise<void> {
  if (Platform.OS === 'android' && oQue === 'localizacao') {
    try {
      await Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS');
      return;
    } catch {
      // Sem essa tela: cai nos ajustes do app.
    }
  }
  await Linking.openSettings();
}

/**
 * Onde o celular está agora, sem pedir nada ao usuário (null sem permissão, com o GPS desligado ou sem sinal).
 * - 'rapida': a última posição guardada pelo sistema (pode ser aproximada, pela rede).
 * - 'precisa': uma leitura nova do GPS (leva alguns segundos); é ela que diz a qualidade real do sinal.
 */
export async function posicaoAtual(modo: 'rapida' | 'precisa' = 'rapida'): Promise<GpsPoint | null> {
  try {
    if (!(await Location.hasServicesEnabledAsync())) return null;
    if ((await Location.getForegroundPermissionsAsync()).status !== 'granted') return null;
    const l =
      modo === 'precisa'
        ? await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
        : ((await Location.getLastKnownPositionAsync({ maxAge: 2 * 60_000 })) ??
          (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })));
    return l ? toPoints([l])[0] : null;
  } catch {
    return null;
  }
}

/** Pede a permissão do app sem conferir se a localização do aparelho está ligada (usado logo depois de ligá-la). */
export async function permissaoSemServico(): Promise<GpsPermission> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') return 'negada';
  const bg = await Location.requestBackgroundPermissionsAsync();
  return bg.status === 'granted' ? 'completa' : 'so-com-app-aberto';
}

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
