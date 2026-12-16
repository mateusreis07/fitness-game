// Feed de exemplo enquanto não há backend social.
import type { Post } from '@/types';

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export const SAMPLE_POSTS = (): Post[] => [
  {
    id: 'post-bia', author: 'bia.walks', authorLevel: 12, createdAt: hoursAgo(2),
    text: 'Fechei a Candy Pop em 3 semanas de caminhada. O Sugar Rush ficou perfeito com o cargo céu.',
    tag: 'Coleção completa · Candy Pop',
    look: { base: 'base-03', jacket: '#FFC9D4', pants: '#9CC9FF', shoe: '#FFD25E', accent: '#FF5F7E', hair: '#7A4A2E', accessory: 'oculos' },
    likes: 128, comments: 14,
  },
  { id: 'post-kai', author: 'kai.run', authorLevel: 9, createdAt: hoursAgo(5), text: 'Conquistou Primeiros 10 km', tag: '10K', likes: 56, comments: 3 },
  {
    id: 'post-theo', author: 'theo', authorLevel: 4, createdAt: hoursAgo(26),
    text: 'Primeira semana completa, 3 de 3 atividades.', tag: 'Look do dia',
    look: { base: 'base-01', jacket: '#B79CF2', pants: '#4A4160', shoe: '#9CC9FF', accent: '#FFD25E', hair: '#1F1A24', accessory: 'bone' },
    likes: 31, comments: 2,
  },
];
