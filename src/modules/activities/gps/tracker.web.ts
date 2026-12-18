// No navegador não há GPS de atividade: a tela usa só o modo simulado.
import type { ActivityType } from '@/types';
import { useGps, type GpsPermission } from './store';
import type { GpsPoint } from './track';

export type { GpsPermission };
export const gpsAvailable = false;

void useGps.getState().hydrate();

export async function ligarLocalizacao(): Promise<'ligada' | 'recusada' | 'sem-janela'> {
  return 'sem-janela';
}

export async function abrirConfiguracoes(_oQue: 'localizacao' | 'permissao'): Promise<void> {}

export async function posicaoAtual(_modo?: 'rapida' | 'precisa'): Promise<GpsPoint | null> {
  return null;
}

export async function permissaoSemServico(): Promise<GpsPermission> {
  return 'negada';
}

export async function requestGpsPermission(): Promise<GpsPermission> {
  return 'negada';
}

export async function startGps(type: ActivityType, permission: GpsPermission, clientId: string): Promise<void> {
  useGps.getState().begin(type, clientId, permission);
}

export function pauseGps() {
  useGps.getState().pause();
}

export async function resumeGps() {
  useGps.getState().resume();
}

export async function stopGps() {
  return useGps.getState().end();
}
