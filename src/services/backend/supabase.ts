// Backend na nuvem: toda operação vai para a Edge Function "game", que confere o usuário, aplica as
// regras do jogo e grava. O app guarda uma cópia do último estado (por conta) para abrir sem internet,
// e atividades enviadas sem conexão ficam numa fila e seguem quando a internet voltar.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js';
import { supabase } from '@/services/supabase';
import type { ActivityInput, GameDb } from '@/types';
import type { Backend } from './types';

/** Erro de rede: a operação não chegou ao servidor. */
export class SemConexao extends Error {
  constructor() {
    super('Sem conexão com o servidor.');
  }
}

/** A atividade não foi enviada agora, mas ficou guardada para enviar depois. */
export class AtividadeNaFila extends Error {
  constructor() {
    super('Sem internet: a atividade foi guardada e será enviada quando a conexão voltar.');
  }
}

async function usuarioId(): Promise<string> {
  const { data } = await supabase!.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('Sem login.');
  return id;
}

const chaveCache = (uid: string) => `ffg:nuvem:${uid}:db`;
const chaveFila = (uid: string) => `ffg:nuvem:${uid}:fila`;

async function guardarCache(db: GameDb) {
  await AsyncStorage.setItem(chaveCache(await usuarioId()), JSON.stringify(db)).catch(() => undefined);
}

async function lerCache(): Promise<GameDb | null> {
  const raw = await AsyncStorage.getItem(chaveCache(await usuarioId()));
  return raw ? (JSON.parse(raw) as GameDb) : null;
}

async function chamar<T extends { db: GameDb }>(action: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase!.functions.invoke('game', { body: { action, args } });
  if (error) {
    if (error instanceof FunctionsFetchError || error instanceof FunctionsRelayError) throw new SemConexao();
    if (error instanceof FunctionsHttpError) {
      const corpo = (await error.context.json().catch(() => null)) as { error?: string } | null;
      throw new Error(corpo?.error ?? 'Erro no servidor.');
    }
    throw error;
  }
  const out = data as T;
  if (out?.db) await guardarCache(out.db);
  return out;
}

async function lerFila(): Promise<ActivityInput[]> {
  const raw = await AsyncStorage.getItem(chaveFila(await usuarioId()));
  return raw ? (JSON.parse(raw) as ActivityInput[]) : [];
}

async function gravarFila(fila: ActivityInput[]) {
  const uid = await usuarioId();
  if (fila.length) await AsyncStorage.setItem(chaveFila(uid), JSON.stringify(fila));
  else await AsyncStorage.removeItem(chaveFila(uid));
}

/** Envia as atividades guardadas sem internet. Para na primeira falha de rede. */
async function enviarFila(): Promise<void> {
  const fila = await lerFila();
  while (fila.length) {
    try {
      await chamar('submitActivity', { input: fila[0] });
    } catch (e) {
      if (e instanceof SemConexao) break;
      // Recusada pelo servidor (ex.: antiga demais): não adianta tentar de novo.
    }
    fila.shift();
    await gravarFila(fila);
  }
}

export async function atividadesNaFila(): Promise<number> {
  return (await lerFila().catch(() => [])).length;
}

export const supabaseBackend: Backend = {
  async load() {
    try {
      await enviarFila();
      return (await chamar('load')).db;
    } catch (e) {
      // Sem internet: abre com a última cópia guardada desta conta.
      const cache = e instanceof SemConexao ? await lerCache() : null;
      if (cache) return cache;
      throw e;
    }
  },
  completeOnboarding: (profile, avatar) => chamar('completeOnboarding', { profile, avatar }),
  updateProfile: (profile) => chamar('updateProfile', { profile }),
  saveAvatar: (avatar) => chamar('saveAvatar', { avatar }),
  async submitActivity(input) {
    try {
      return await chamar('submitActivity', { input });
    } catch (e) {
      if (e instanceof SemConexao) {
        const fila = await lerFila();
        if (!fila.some((a) => a.clientId === input.clientId)) await gravarFila([...fila, input]);
        throw new AtividadeNaFila();
      }
      throw e;
    }
  },
  buyItem: (itemId) => chamar('buyItem', { itemId }),
  claimDailyGift: () => chamar('claimDailyGift'),
  toggleLike: async (postId) => (await chamar('toggleLike', { postId })).db,
  publishLook: async (text) => (await chamar('publishLook', { text })).db,
  setWeeklyGoal: (goal) => chamar('setWeeklyGoal', { goal }),
  reset: async () => (await chamar('reset')).db,
};
