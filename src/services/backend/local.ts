// Backend local: guarda o estado do jogador no aparelho (AsyncStorage; localStorage na web)
// e aplica as mesmas regras que o servidor aplicará.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { validateAppearance, lookFromAppearance } from '@/modules/avatar/equip';
import { levelFromXp } from '@/modules/progression/levels';
import { balance } from '@/modules/economy/ledger';
import { claimDailyGift, processActivity, purchaseItem } from '@/modules/economy/rewards';
import { ITEMS } from '@/modules/catalog/data';
import { isValidGoal } from '@/modules/habits/habits';
import { displayNameError, normalizeUsername, usernameError } from '@/modules/profile/validation';
import type { GameDb } from '@/types';
import { uid } from '@/utils/id';
import { createInitialDb } from './seed';
import type { Backend, ProfileInput } from './types';

function checkProfile(p: ProfileInput): { profile?: ProfileInput; error?: string } {
  const error = usernameError(p.username) ?? displayNameError(p.displayName) ?? (p.bio.length > 120 ? 'Bio com no máximo 120 caracteres.' : null);
  if (error) return { error };
  return { profile: { ...p, username: normalizeUsername(p.username), displayName: p.displayName.trim(), bio: p.bio.trim() } };
}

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

export const localBackend: Backend = {
  load: read,

  async completeOnboarding(input, avatar) {
    let db = await read();
    const { profile, error } = checkProfile(input);
    if (!profile) return { db, error };
    // Garante as peças iniciais (estados antigos podem não ter todas).
    const at = new Date().toISOString();
    const missing = ITEMS.filter((i) => i.unlock.type === 'inicial' && !db.inventory.some((u) => u.itemId === i.id));
    db = { ...db, inventory: [...db.inventory, ...missing.map((i) => ({ itemId: i.id, acquisition: 'inicial' as const, acquiredAt: at }))] };
    const avatarError = validateAppearance(db, avatar);
    if (avatarError) return { db, error: 'Há uma peça que não serve neste modelo-base.' };
    const next: GameDb = { ...db, avatar, profile: { ...db.profile, ...profile, onboardedAt: db.profile.onboardedAt ?? at } };
    await write(next);
    return { db: next };
  },

  async updateProfile(input) {
    const db = await read();
    const { profile, error } = checkProfile(input);
    if (!profile) return { db, error };
    const next: GameDb = { ...db, profile: { ...db.profile, ...profile } };
    await write(next);
    return { db: next };
  },

  async saveAvatar(a) {
    const db = await read();
    const error = validateAppearance(db, a);
    if (error) return { db, error };
    const next = { ...db, avatar: a };
    await write(next);
    return { db: next };
  },

  async submitActivity(input) {
    const out = processActivity(await read(), input);
    await write(out.db);
    return out;
  },

  async buyItem(itemId) {
    const out = purchaseItem(await read(), itemId);
    if (!out.error) await write(out.db);
    return out;
  },

  async claimDailyGift() {
    const out = claimDailyGift(await read());
    if (!out.error) await write(out.db);
    return out;
  },

  async toggleLike(postId) {
    const db = await read();
    const liked = db.likedPostIds.includes(postId);
    const next: GameDb = {
      ...db,
      likedPostIds: liked ? db.likedPostIds.filter((id) => id !== postId) : [...db.likedPostIds, postId],
      posts: db.posts.map((p) => (p.id === postId ? { ...p, likes: p.likes + (liked ? -1 : 1) } : p)),
    };
    await write(next);
    return next;
  },

  async publishLook(text) {
    const db = await read();
    const look = lookFromAppearance(db.avatar);
    const next: GameDb = {
      ...db,
      posts: [
        {
          id: uid(), author: db.profile.username, authorLevel: levelFromXp(balance(db.ledger, 'xp')).level,
          createdAt: new Date().toISOString(), text, tag: 'Look do dia',
          look: { base: db.avatar.baseId, jacket: look.jacket, pants: look.pants, shoe: look.shoe, accent: look.accent, hair: db.avatar.hair, accessory: look.accessory },
          likes: 0, comments: 0,
        },
        ...db.posts,
      ],
    };
    await write(next);
    return next;
  },

  async setWeeklyGoal(goal) {
    const db = await read();
    if (!isValidGoal(goal)) return { db, error: 'Meta inválida.' };
    const next: GameDb = { ...db, weeklyGoal: goal };
    await write(next);
    return { db: next };
  },

  async reset() {
    const db = createInitialDb();
    await write(db);
    return db;
  },
};
