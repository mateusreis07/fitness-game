// Tokens visuais do protótipo (pastel com acentos vivos, estética de colecionável).
import type { Rarity } from '@/types';

export const colors = {
  ground: '#F7F0F8',
  card: '#FFFFFF',
  ink: '#2A2140',
  muted: '#6B6080',
  line: '#ECE3F0',
  track: '#EFE7F5',
  primary: '#7A5AE0',
  primaryInk: '#5B3FC4',
  mint: '#8FE3CF',
  mintDeep: '#3FBF9F',
  lilac: '#B79CF2',
  lilacSoft: '#E6DAFB',
  peach: '#FFB38A',
  peachSoft: '#FFE6D6',
  pink: '#FFC9D4',
  butter: '#FFE08A',
  coin: '#FFD25E',
  coral: '#FF8A5C',
  heart: '#FF5F7E',
  success: '#1D7A62',
  successSoft: '#DDF5EE',
  warn: '#8A5300',
  warnSoft: '#FFF1D6',
  danger: '#A3243B',
  dangerSoft: '#FFE3E9',
};

export const fonts = {
  display: 'BricolageGrotesque_800ExtraBold',
  displaySemi: 'BricolageGrotesque_600SemiBold',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const radius = { sm: 14, md: 20, lg: 28, pill: 999 };

export const rarityStyle: Record<Rarity, { label: string; fg: string; bg: string }> = {
  comum: { label: 'Comum', fg: '#5F586E', bg: '#ECE8F1' },
  raro: { label: 'Raro', fg: '#1F5BAF', bg: '#E1EDFC' },
  epico: { label: 'Épico', fg: '#6A38CF', bg: '#EEE6FD' },
  lendario: { label: 'Lendário', fg: '#A35400', bg: '#FFEEDB' },
};
