// Backend local: guarda o estado do jogador no aparelho (AsyncStorage; localStorage na web)
// e aplica as mesmas regras que o servidor aplica (as operações puras de ops.ts).
// Usado quando o Supabase não está configurado (sem .env) e nos testes.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GameDb } from '@/types';
import { ops } from './ops';
import { createInitialDb } from './seed';
import type { Backend } from './types';

const KEY = 'ffg:db:v1';

async function read(): Promise<GameDb> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw) {
    try {
      const db = JSON.parse(raw) as GameDb;
      // Estados salvos antes de existir a bio continuam válidos.
      if (db.version === 1) return { ...db, profile: { ...db.profile, bio: db.profile.bio ?? '' } };
    } catch {
      // estado corrompido: recomeça
    }
  }
  const db = createInitialDb();
  await write(db);
  return db;
}

async function write(db: GameDb): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(db));
}

/** Lê, aplica a operação e grava só se não houve erro. */
async function run<R extends { db: GameDb; error?: unknown }>(fn: (db: GameDb) => R): Promise<R> {
  const out = fn(await read());
  if (!out.error) await write(out.db);
  return out;
}

export const localBackend: Backend = {
  load: read,
  completeOnboarding: (input, avatar) => run((db) => ops.completeOnboarding(db, input, avatar)),
  updateProfile: (input) => run((db) => ops.updateProfile(db, input)),
  saveAvatar: (a) => run((db) => ops.saveAvatar(db, a)),
  submitActivity: (input) => run((db) => ops.submitActivity(db, input)),
  buyItem: (itemId) => run((db) => ops.buyItem(db, itemId)),
  claimDailyGift: () => run((db) => ops.claimDailyGift(db)),
  toggleLike: async (postId) => (await run((db) => ops.toggleLike(db, postId))).db,
  publishLook: async (text) => (await run((db) => ops.publishLook(db, text))).db,
  setWeeklyGoal: (goal) => run((db) => ops.setWeeklyGoal(db, goal)),
  async reset() {
    const db = createInitialDb();
    await write(db);
    return db;
  },
};
