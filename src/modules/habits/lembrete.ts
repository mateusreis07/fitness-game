// Lembrete diário da ofensiva com notificações locais (sem servidor). A preferência fica no
// aparelho; a cada mudança nas atividades os avisos são reagendados (lembreteTexto.ts decide o texto).
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { create } from 'zustand';
import type { Activity } from '@/types';
import { HORA_PADRAO, planejarLembretes } from './lembreteTexto';

export const lembreteDisponivel = true;

const KEY = 'ffg:lembrete';
const CANAL = 'lembretes';

interface Preferencia {
  ativo: boolean;
  hora: number;
}

interface LembreteState extends Preferencia {
  carregado: boolean;
  /** Permissão negada pelo sistema na última tentativa de ativar. */
  negado: boolean;
}

export const useLembrete = create<LembreteState>(() => ({ ativo: false, hora: HORA_PADRAO, carregado: false, negado: false }));

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

async function salvar(p: Preferencia) {
  useLembrete.setState(p);
  await AsyncStorage.setItem(KEY, JSON.stringify(p));
}

export async function carregarLembrete(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const p = raw ? (JSON.parse(raw) as Preferencia) : null;
    useLembrete.setState({ ...(p ?? {}), carregado: true });
  } catch {
    useLembrete.setState({ carregado: true });
  }
}

async function garantirCanal() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CANAL, {
    name: 'Lembretes da ofensiva',
    importance: AndroidImportance.DEFAULT,
  });
}

/** Pede a permissão (Android 13+ pergunta ao usuário). Devolve false se negada. */
export async function ativarLembrete(hora: number, activities: Activity[]): Promise<boolean> {
  await garantirCanal();
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) {
    useLembrete.setState({ negado: true });
    return false;
  }
  useLembrete.setState({ negado: false });
  await salvar({ ativo: true, hora });
  await reagendarLembretes(activities);
  return true;
}

export async function desativarLembrete(): Promise<void> {
  await salvar({ ativo: false, hora: useLembrete.getState().hora });
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function reagendarLembretes(activities: Activity[]): Promise<void> {
  const { ativo, hora } = useLembrete.getState();
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!ativo) return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  await garantirCanal();
  for (const l of planejarLembretes(activities, hora)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: l.titulo, body: l.corpo, data: { url: '/atividades' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: l.quando, channelId: CANAL },
    });
  }
}

/** Ao tocar no aviso, abre a tela de atividades. */
export function aoTocarLembrete(abrir: (url: string) => void): () => void {
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const url = r.notification.request.content.data?.url;
    if (typeof url === 'string') abrir(url);
  });
  return () => sub.remove();
}
