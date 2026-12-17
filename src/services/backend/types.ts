// Contrato do backend. Hoje existe só a implementação local (AsyncStorage); a versão
// Supabase implementa a mesma interface e a troca acontece em services/backend/index.ts.
import type { ActivityResult, PurchaseResult } from '@/modules/economy/rewards';
import type { EquipError } from '@/modules/avatar/equip';
import type { ActivityInput, AvatarAppearance, GameDb, Profile, WeeklyGoal } from '@/types';

export type ProfileInput = Pick<Profile, 'username' | 'displayName' | 'bio' | 'visibility'>;

export interface Backend {
  load(): Promise<GameDb>;
  completeOnboarding(profile: ProfileInput, avatar: AvatarAppearance): Promise<{ db: GameDb; error?: string }>;
  updateProfile(profile: ProfileInput): Promise<{ db: GameDb; error?: string }>;
  saveAvatar(a: AvatarAppearance): Promise<{ db: GameDb; error?: EquipError }>;
  submitActivity(input: ActivityInput): Promise<{ db: GameDb; result: ActivityResult }>;
  buyItem(itemId: string): Promise<PurchaseResult>;
  claimDailyGift(): Promise<{ db: GameDb; amount: number; error?: 'ja_recebido' }>;
  toggleLike(postId: string): Promise<GameDb>;
  publishLook(text: string): Promise<GameDb>;
  setWeeklyGoal(goal: WeeklyGoal): Promise<{ db: GameDb; error?: string }>;
  reset(): Promise<GameDb>;
}
