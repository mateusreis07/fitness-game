// Miniatura de uma peça do catálogo. Na versão 3D vira uma imagem pré-renderizada do modelo.
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import type { Item } from '@/types';

const INK = '#2A2140';

export function Peca({ item, size = 64, locked = false }: { item: Item; size?: number; locked?: boolean }) {
  const color = item.color;
  const accent = item.accent ?? '#7A5AE0';
  const kind = item.slot === 'acessorio' ? item.accessory ?? 'nenhum' : item.slot;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" opacity={locked ? 0.45 : 1}>
      {kind === 'superior' && (
        <G>
          <Rect x={12} y={30} width={20} height={48} rx={10} fill={color} />
          <Rect x={68} y={30} width={20} height={48} rx={10} fill={color} />
          <Rect x={24} y={22} width={52} height={60} rx={16} fill={color} />
          <Path d="M38 24 Q50 36 62 24" fill="none" stroke={accent} strokeWidth={5} strokeLinecap="round" />
          <Rect x={12} y={70} width={20} height={8} rx={4} fill={accent} />
          <Rect x={68} y={70} width={20} height={8} rx={4} fill={accent} />
        </G>
      )}
      {kind === 'inferior' && (
        <G>
          <Rect x={28} y={14} width={21} height={74} rx={8} fill={color} />
          <Rect x={51} y={14} width={21} height={74} rx={8} fill={color} />
          <Rect x={28} y={14} width={44} height={10} rx={5} fill={accent} />
          <Rect x={31} y={44} width={10} height={12} rx={3} fill="#FFFFFF" opacity={0.55} />
          <Rect x={59} y={44} width={10} height={12} rx={3} fill="#FFFFFF" opacity={0.55} />
        </G>
      )}
      {kind === 'calcado' && (
        <G>
          <Rect x={14} y={36} width={66} height={32} rx={16} fill={color} />
          <Rect x={10} y={60} width={80} height={16} rx={8} fill="#FFF6E6" stroke={INK} strokeOpacity={0.15} strokeWidth={2} />
          <Path d="M28 48 h36" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.85} />
          <Circle cx={70} cy={44} r={5} fill={accent} />
        </G>
      )}
      {kind === 'bone' && (
        <G>
          <Path d="M20 64 Q20 24 52 24 Q84 24 84 64 Z" fill={color} />
          <Rect x={50} y={58} width={42} height={11} rx={5.5} fill={color} />
          <Circle cx={52} cy={26} r={5} fill={accent} />
        </G>
      )}
      {kind === 'oculos' && (
        <G>
          <Rect x={12} y={38} width={76} height={24} rx={12} fill={INK} />
          <Rect x={18} y={43} width={28} height={14} rx={7} fill="#8FE3CF" />
          <Rect x={54} y={43} width={28} height={14} rx={7} fill="#8FE3CF" />
        </G>
      )}
      {kind === 'nenhum' && (
        <G>
          <Circle cx={50} cy={50} r={26} fill="none" stroke="#6B6080" strokeWidth={4} strokeDasharray="6 6" />
          <Path d="M33 67 L67 33" stroke="#6B6080" strokeWidth={4} strokeLinecap="round" />
        </G>
      )}
    </Svg>
  );
}
