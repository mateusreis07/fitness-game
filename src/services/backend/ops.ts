// Operações do jogo como funções puras (estado antes → estado depois). As mesmas funções rodam no
// backend local (celular) e na Edge Function do Supabase (servidor), então as regras são uma só.
import { lookFromAppearance, validateAppearance, type EquipError } from '@/modules/avatar/equip';
import { ITEMS } from '@/modules/catalog/data';
import { balance } from '@/modules/economy/ledger';
import { claimDailyGift, processActivity, purchaseItem, type ActivityResult, type PurchaseResult } from '@/modules/economy/rewards';
import { isValidGoal } from '@/modules/habits/habits';
import { displayNameError, normalizeUsername, usernameError } from '@/modules/profile/validation';
import { levelFromXp } from '@/modules/progression/levels';
import type { ActivityInput, AvatarAppearance, GameDb, WeeklyGoal } from '@/types';
import { uid } from '@/utils/id';
import type { ProfileInput } from './types';

export function checkProfile(p: ProfileInput): { profile?: ProfileInput; error?: string } {
  const error = usernameError(p.username) ?? displayNameError(p.displayName) ?? (p.bio.length > 120 ? 'Bio com no máximo 120 caracteres.' : null);
  if (error) return { error };
  return { profile: { ...p, username: normalizeUsername(p.username), displayName: p.displayName.trim(), bio: p.bio.trim() } };
}

export const ops = {
  completeOnboarding(db: GameDb, input: ProfileInput, avatar: AvatarAppearance, now = new Date()): { db: GameDb; error?: string } {
    const { profile, error } = checkProfile(input);
    if (!profile) return { db, error };
    // Garante as peças iniciais (estados antigos podem não ter todas).
    const at = now.toISOString();
    const missing = ITEMS.filter((i) => i.unlock.type === 'inicial' && !db.inventory.some((u) => u.itemId === i.id));
    db = { ...db, inventory: [...db.inventory, ...missing.map((i) => ({ itemId: i.id, acquisition: 'inicial' as const, acquiredAt: at }))] };
    if (validateAppearance(db, avatar)) return { db, error: 'Há uma peça que não serve neste modelo-base.' };
    return { db: { ...db, avatar, profile: { ...db.profile, ...profile, onboardedAt: db.profile.onboardedAt ?? at } } };
  },

  updateProfile(db: GameDb, input: ProfileInput): { db: GameDb; error?: string } {
    const { profile, error } = checkProfile(input);
    if (!profile) return { db, error };
    return { db: { ...db, profile: { ...db.profile, ...profile } } };
  },

  saveAvatar(db: GameDb, a: AvatarAppearance): { db: GameDb; error?: EquipError } {
    const error = validateAppearance(db, a);
    if (error) return { db, error };
    return { db: { ...db, avatar: a } };
  },

  submitActivity(db: GameDb, input: ActivityInput, now = new Date()): { db: GameDb; result: ActivityResult } {
    return processActivity(db, input, now);
  },

  buyItem(db: GameDb, itemId: string, now = new Date()): PurchaseResult {
    return purchaseItem(db, itemId, now);
  },

  claimDailyGift(db: GameDb, now = new Date()) {
    return claimDailyGift(db, now);
  },

  toggleLike(db: GameDb, postId: string): { db: GameDb } {
    const liked = db.likedPostIds.includes(postId);
    return {
      db: {
        ...db,
        likedPostIds: liked ? db.likedPostIds.filter((id) => id !== postId) : [...db.likedPostIds, postId],
        posts: db.posts.map((p) => (p.id === postId ? { ...p, likes: p.likes + (liked ? -1 : 1) } : p)),
      },
    };
  },

  publishLook(db: GameDb, text: string, now = new Date()): { db: GameDb; error?: string } {
    const t = text.trim().slice(0, 280);
    if (!t) return { db, error: 'Escreva algo para publicar.' };
    const look = lookFromAppearance(db.avatar);
    return {
      db: {
        ...db,
        posts: [
          {
            id: uid(), author: db.profile.username, authorLevel: levelFromXp(balance(db.ledger, 'xp')).level,
            createdAt: now.toISOString(), text: t, tag: 'Look do dia',
            look: { base: db.avatar.baseId, jacket: look.jacket, pants: look.pants, shoe: look.shoe, accent: look.accent, hair: db.avatar.hair, accessory: look.accessory },
            likes: 0, comments: 0,
          },
          ...db.posts,
        ],
      },
    };
  },

  setWeeklyGoal(db: GameDb, goal: WeeklyGoal): { db: GameDb; error?: string } {
    if (!isValidGoal(goal)) return { db, error: 'Meta inválida.' };
    return { db: { ...db, weeklyGoal: goal } };
  },
};
