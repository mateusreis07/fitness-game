// Na web não há notificações agendadas: o lembrete só existe no celular.
import { create } from 'zustand';
import type { Activity } from '@/types';
import { HORA_PADRAO } from './lembreteTexto';

export const lembreteDisponivel = false;

export const useLembrete = create(() => ({ ativo: false, hora: HORA_PADRAO, minuto: 0, carregado: true, negado: false }));

export async function carregarLembrete(): Promise<void> {}
export async function ativarLembrete(_activities: Activity[]): Promise<boolean> {
  return false;
}
export async function definirHorario(_hora: number, _minuto: number, _activities: Activity[]): Promise<void> {}
export async function testarLembrete(_segundos?: number): Promise<boolean> {
  return false;
}
export async function desativarLembrete(): Promise<void> {}
export async function reagendarLembretes(_activities: Activity[]): Promise<void> {}
export function aoTocarLembrete(_abrir: (url: string) => void): () => void {
  return () => {};
}
