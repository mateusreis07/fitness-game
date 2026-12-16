import { useMemo } from 'react';
import { balance } from '@/modules/economy/ledger';
import { levelFromXp } from '@/modules/progression/levels';
import { metaSemanal, ofensiva, semana } from '@/modules/habits/habits';
import { missionViews } from '@/modules/missions/progress';
import { useGame } from '@/stores/game';
import type { GameDb } from '@/types';

/** Estado carregado; as telas só renderizam depois do init no layout raiz. */
export function useDb(): GameDb {
  const db = useGame((s) => s.db);
  if (!db) throw new Error('Estado do jogo ainda não carregado');
  return db;
}

export function usePlayer() {
  const db = useDb();
  return useMemo(() => {
    const xp = balance(db.ledger, 'xp');
    return { coins: balance(db.ledger, 'moedas'), level: levelFromXp(xp) };
  }, [db.ledger]);
}

export function useMissions() {
  const db = useDb();
  return useMemo(() => missionViews(db.activities, db.inventory, db.claims, new Date()), [db.activities, db.inventory, db.claims]);
}

/** Ofensiva, dias da semana e meta semanal do jogador. */
export function useHabits() {
  const db = useDb();
  return useMemo(() => {
    const now = new Date();
    return { ofensiva: ofensiva(db.activities, now), semana: semana(db.activities, now), meta: metaSemanal(db, now) };
  }, [db]);
}
