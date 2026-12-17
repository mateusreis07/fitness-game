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
  minuto: number;
}

interface LembreteState extends Preferencia {
  carregado: boolean;
  /** Permissão negada pelo sistema na última tentativa de ativar. */
  negado: boolean;
}

export const useLembrete = create<LembreteState>(() => ({ ativo: false, hora: HORA_PADRAO, minuto: 0, carregado: false, negado: false }));

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

async function salvar(p: Partial<Preferencia>) {
  useLembrete.setState(p);
  const { ativo, hora, minuto } = useLembrete.getState();
  await AsyncStorage.setItem(KEY, JSON.stringify({ ativo, hora, minuto }));
}

export async function carregarLembrete(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const p = raw ? (JSON.parse(raw) as Partial<Preferencia>) : null;
    useLembrete.setState({ ...(p ?? {}), minuto: p?.minuto ?? 0, carregado: true });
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
async function permitir(): Promise<boolean> {
  await garantirCanal();
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
  useLembrete.setState({ negado: !perm.granted });
  return perm.granted;
}

/** Liga o lembrete no horário já escolhido. Devolve false se a permissão foi negada. */
export async function ativarLembrete(activities: Activity[]): Promise<boolean> {
  if (!(await permitir())) return false;
  await salvar({ ativo: true });
  await reagendarLembretes(activities);
  return true;
}

export async function desativarLembrete(): Promise<void> {
  await salvar({ ativo: false });
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/** Muda o horário (vale mesmo com o lembrete desligado; reagenda se estiver ligado). */
export async function definirHorario(hora: number, minuto: number, activities: Activity[]): Promise<void> {
  await salvar({ hora, minuto });
  await reagendarLembretes(activities);
}

/** Aviso de teste daqui a alguns segundos, para conferir se as notificações chegam. */
export async function testarLembrete(segundos = 10): Promise<boolean> {
  if (!(await permitir())) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Teste do lembrete', body: 'Se você está vendo isto, o lembrete da ofensiva vai chegar no horário.', data: { url: '/atividades' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: segundos, channelId: CANAL },
  });
  return true;
}

export async function reagendarLembretes(activities: Activity[]): Promise<void> {
  const { ativo, hora, minuto } = useLembrete.getState();
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!ativo) return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  await garantirCanal();
  for (const l of planejarLembretes(activities, hora, minuto)) {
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
