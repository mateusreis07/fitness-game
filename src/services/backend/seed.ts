import { ITEMS, STARTER_EQUIPMENT } from '@/modules/catalog/data';
import { SAMPLE_POSTS } from '@/modules/social/feed';
import type { GameDb } from '@/types';

export function createInitialDb(now = new Date()): GameDb {
  const at = now.toISOString();
  return {
    version: 1,
    profile: { username: 'voce', displayName: 'Você', bio: '', visibility: 'publico' },
    avatar: { baseId: 'base-02', skin: '#F2C7A5', hair: '#3B2E5A', equipped: { ...STARTER_EQUIPMENT } },
    inventory: ITEMS.filter((i) => i.unlock.type === 'inicial').map((i) => ({ itemId: i.id, acquisition: 'inicial', acquiredAt: at })),
    ledger: [
      { id: 'boas-vindas', kind: 'moedas', amount: 150, source: 'inicial', sourceId: 'boas-vindas', idempotencyKey: 'inicial:moedas', createdAt: at },
    ],
    activities: [],
    claims: [],
    posts: SAMPLE_POSTS(),
    likedPostIds: [],
  };
}
