import { create } from 'zustand';
import { backend } from '@/services/backend';
import { usePreferencias } from '@/stores/preferencias';
import type { ActivityResult, PurchaseError } from '@/modules/economy/rewards';
import type { EquipError } from '@/modules/avatar/equip';
import type { ProfileInput } from '@/services/backend/types';
import type { ActivityInput, AvatarAppearance, GameDb, Item, Mission, WeeklyGoal } from '@/types';

interface GameState {
  db: GameDb | null;
  lastResult: ActivityResult | null;
  /** Falha ao carregar (ex.: primeira abertura sem internet). */
  erroCarga: string | null;
  init(): Promise<void>;
  /** Esquece o estado carregado (ao sair da conta). */
  limpar(): void;
  completeOnboarding(profile: ProfileInput, avatar: AvatarAppearance): Promise<string | undefined>;
  updateProfile(profile: ProfileInput): Promise<string | undefined>;
  saveAvatar(a: AvatarAppearance): Promise<EquipError | undefined>;
  submitActivity(input: ActivityInput): Promise<ActivityResult>;
  buyItem(itemId: string): Promise<{ error?: PurchaseError; unlocked: Item[]; completed: Mission[] }>;
  claimDailyGift(): Promise<number>;
  toggleLike(postId: string): Promise<void>;
  publishLook(text: string): Promise<void>;
  setWeeklyGoal(goal: WeeklyGoal): Promise<string | undefined>;
  clearResult(): void;
  reset(): Promise<void>;
}

export const useGame = create<GameState>((set) => ({
  db: null,
  lastResult: null,
  erroCarga: null,
  async init() {
    set({ erroCarga: null });
    try {
      set({ db: await backend.load() });
    } catch (e) {
      set({ erroCarga: e instanceof Error ? e.message : 'Não foi possível carregar.' });
    }
  },
  limpar() {
    set({ db: null, lastResult: null, erroCarga: null });
  },
  async completeOnboarding(profile, avatar) {
    const { db, error } = await backend.completeOnboarding(profile, avatar);
    set({ db });
    return error;
  },
  async updateProfile(profile) {
    const { db, error } = await backend.updateProfile(profile);
    set({ db });
    return error;
  },
  async saveAvatar(a) {
    const { db, error } = await backend.saveAvatar(a);
    set({ db });
    return error;
  },
  async submitActivity(input) {
    const { db, result } = await backend.submitActivity({ ...input, compartilhar: usePreferencias.getState().compartilharAtividades });
    set({ db, lastResult: result });
    return result;
  },
  async buyItem(itemId) {
    const { db, error, unlocked, completed } = await backend.buyItem(itemId);
    set({ db });
    return { error, unlocked, completed };
  },
  async claimDailyGift() {
    const { db, amount } = await backend.claimDailyGift();
    set({ db });
    return amount;
  },
  async toggleLike(postId) {
    set({ db: await backend.toggleLike(postId) });
  },
  async publishLook(text) {
    set({ db: await backend.publishLook(text) });
  },
  async setWeeklyGoal(goal) {
    const { db, error } = await backend.setWeeklyGoal(goal);
    set({ db });
    return error;
  },
  clearResult() {
    set({ lastResult: null });
  },
  async reset() {
    set({ db: await backend.reset(), lastResult: null });
  },
}));
