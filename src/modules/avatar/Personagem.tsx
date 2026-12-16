// Desenho 2D provisório do personagem, em camadas (corpo, superior, inferior, calçado,
// acessório). É o único ponto a trocar pelo visualizador 3D na Fase 0: todas as telas
// usam este componente com as mesmas props.
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { AccessoryKind } from '@/types';

export interface PersonagemProps {
  size?: number;
  /** Modelo-base: muda proporções do corpo, formato da cabeça e cabelo. */
  base?: string;
  jacket?: string;
  pants?: string;
  shoe?: string;
  sole?: string;
  accent?: string;
  skin?: string;
  hair?: string;
  cap?: string;
  accessory?: AccessoryKind;
}

const INK = '#2A2140';

interface BodyShape {
  shoulder: number;
  hip: number;
  legW: number;
  sleeveW: number;
  headRx: number;
  hair: 'curto' | 'medio' | 'longo';
  lashes: boolean;
}

/**
 * Proporção de figura fashion (cabeça ~1/7 da altura, pernas longas, tênis grandes), igual ao 3D.
 * Usado onde aparecem muitos personagens ao mesmo tempo (feed, galeria).
 */
const BODIES: Record<string, BodyShape> = {
  // Ombros largos, cabelo curto, orelhas à mostra.
  'base-01': { shoulder: 80, hip: 68, legW: 32, sleeveW: 32, headRx: 20, hair: 'curto', lashes: false },
  // Proporção intermediária, chanel.
  'base-02': { shoulder: 72, hip: 64, legW: 30, sleeveW: 30, headRx: 19, hair: 'medio', lashes: false },
  // Mais esguia, cabelo longo com rabo de cavalo.
  'base-03': { shoulder: 62, hip: 58, legW: 27, sleeveW: 26, headRx: 18, hair: 'longo', lashes: true },
};

const HEAD_CY = 38;

export function Personagem({
  size = 340,
  base = 'base-02',
  jacket = '#8FE3CF',
  pants = '#C9B8F5',
  shoe = '#FF8A7A',
  sole = '#FFF6E6',
  accent = '#7A5AE0',
  skin = '#F2C7A5',
  hair = '#3B2E5A',
  cap = '#FFB38A',
  accessory = 'nenhum',
}: PersonagemProps) {
  const w = Math.round((size * 200) / 340);
  const b = BODIES[base] ?? BODIES['base-02'];
  const torsoX = 100 - b.shoulder / 2;
  const sleeveL = torsoX - b.sleeveW + 8;
  const sleeveR = torsoX + b.shoulder - 8;
  const rx = b.headRx;
  const ry = rx * 1.2;
  const L = 100 - rx;
  const R = 100 + rx;
  const T = HEAD_CY - ry - 4;
  const legL = 100 - b.legW - 2;
  const legR = 102;

  return (
    <Svg width={w} height={size} viewBox="0 0 200 340" accessibilityLabel="Personagem do jogador com o look equipado">
      <Ellipse cx={100} cy={326} rx={70} ry={8} fill={INK} opacity={0.14} />

      {/* cabelo longo: parte de trás, atrás do corpo */}
      {b.hair === 'longo' && (
        <G>
          <Path d={`M${L - 3} 36 Q${L - 3} ${T} 100 ${T} Q${R + 3} ${T} ${R + 3} 36 V82 Q${R + 3} 90 ${R - 5} 90 H${L + 5} Q${L - 3} 90 ${L - 3} 82 Z`} fill={hair} />
          <Path d={`M${R - 2} 22 Q${R + 22} 34 ${R + 14} 70 Q${R + 10} 78 ${R + 6} 72 Q${R + 12} 46 ${R - 4} 30 Z`} fill={hair} />
        </G>
      )}

      {/* calçados grandes de cano alto */}
      {[-1, 1].map((k) => {
        const cx = 100 + k * 28;
        return (
          <G key={k}>
            <Rect x={cx - 16} y={262} width={32} height={26} rx={9} fill={shoe} />
            <Rect x={cx - 16} y={262} width={32} height={26} rx={9} fill="#FFFFFF" opacity={0.3} />
            <Rect x={cx - 28} y={276} width={56} height={34} rx={14} fill={shoe} />
            <Rect x={cx - 30} y={304} width={60} height={16} rx={7} fill={sole} />
            <Rect x={cx - 30} y={308} width={60} height={3} fill="#FFD25E" />
            <Path d={`M${cx - 8} 284 h16 M${cx - 7} 291 h14`} stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
            <Circle cx={cx + k * 13} cy={295} r={6} fill={accent} />
            <Circle cx={cx + k * 13} cy={295} r={2.8} fill="#FFFFFF" />
          </G>
        );
      })}

      {/* calça larga com barra dobrada e joelheiras */}
      <Rect x={100 - b.hip / 2} y={158} width={b.hip} height={30} rx={10} fill={pants} />
      {[legL, legR].map((x) => (
        <G key={x}>
          <Rect x={x} y={176} width={b.legW} height={102} rx={10} fill={pants} />
          <Rect x={x - 3} y={262} width={b.legW + 6} height={16} rx={6} fill={pants} />
          <Rect x={x - 3} y={262} width={b.legW + 6} height={16} rx={6} fill="#FFFFFF" opacity={0.3} />
          <Rect x={x + b.legW * 0.2} y={210} width={b.legW * 0.6} height={26} rx={7} fill="#FFFFFF" opacity={0.45} />
          <Circle cx={x + b.legW / 2} cy={223} r={4} fill="#FFD25E" />
        </G>
      ))}
      <Rect x={100 - b.hip / 2 - 1} y={156} width={b.hip + 2} height={6} rx={3} fill={INK} />

      {/* mangas bufantes, punhos e mãos */}
      <Rect x={sleeveL} y={78} width={b.sleeveW} height={98} rx={b.sleeveW / 2} fill={jacket} />
      <Rect x={sleeveR} y={78} width={b.sleeveW} height={98} rx={b.sleeveW / 2} fill={jacket} />
      <Rect x={sleeveL + 5} y={170} width={b.sleeveW - 10} height={12} rx={5} fill={INK} />
      <Rect x={sleeveR + 5} y={170} width={b.sleeveW - 10} height={12} rx={5} fill={INK} />
      <Ellipse cx={sleeveL + b.sleeveW / 2} cy={190} rx={7} ry={9} fill={skin} />
      <Ellipse cx={sleeveR + b.sleeveW / 2} cy={190} rx={7} ry={9} fill={skin} />

      {/* pescoço e jaqueta */}
      <Rect x={95} y={58} width={10} height={20} rx={4} fill={skin} />
      <Rect x={torsoX} y={72} width={b.shoulder} height={90} rx={18} fill={jacket} />
      <Rect x={94} y={78} width={12} height={78} rx={4} fill={accent} />
      <Path d="M92 78 V156 M108 78 V156" stroke="#FFFFFF" strokeWidth={2} opacity={0.8} />
      <Rect x={torsoX + 6} y={118} width={16} height={14} rx={4} fill={INK} opacity={0.12} />
      <Rect x={torsoX + b.shoulder - 22} y={118} width={16} height={14} rx={4} fill={INK} opacity={0.12} />
      <Circle cx={torsoX + 14} cy={92} r={5} fill="#FFFFFF" />
      <Circle cx={torsoX + 14} cy={92} r={2.5} fill={accent} />
      <Rect x={torsoX} y={154} width={b.shoulder} height={8} rx={4} fill={INK} opacity={0.12} />
      <Path d="M88 74 Q100 82 112 74" fill="none" stroke={accent} strokeWidth={7} strokeLinecap="round" />

      {/* cabeça pequena */}
      {b.hair === 'curto' && (
        <G>
          <Ellipse cx={L + 1} cy={HEAD_CY + 2} rx={4} ry={6} fill={skin} />
          <Ellipse cx={R - 1} cy={HEAD_CY + 2} rx={4} ry={6} fill={skin} />
        </G>
      )}
      <Ellipse cx={100} cy={HEAD_CY} rx={rx} ry={ry} fill={skin} />
      {b.hair === 'curto' && (
        <Path d={`M${L} 34 Q${L} ${T} 100 ${T - 2} Q${R} ${T} ${R} 34 Q${R - 6} 22 100 24 Q${L + 6} 22 ${L} 34 Z`} fill={hair} />
      )}
      {b.hair === 'medio' && (
        <Path
          d={`M${L - 3} 50 Q${L - 5} ${T} 100 ${T} Q${R + 5} ${T} ${R + 3} 50 Q${R} 54 ${R - 3} 50 L${R - 3} 32 Q100 22 ${L + 3} 32 L${L + 3} 50 Q${L} 54 ${L - 3} 50 Z`}
          fill={hair}
        />
      )}
      {b.hair === 'longo' && <Path d={`M${L} 40 Q${L - 2} ${T + 2} 100 ${T + 1} Q${R + 2} ${T + 2} ${R} 40 Q${R - 4} 28 100 30 Q${L + 4} 28 ${L} 40 Z`} fill={hair} />}

      {/* rosto */}
      <Ellipse cx={93} cy={41} rx={2.4} ry={3} fill={INK} />
      <Ellipse cx={107} cy={41} rx={2.4} ry={3} fill={INK} />
      {b.lashes && <Path d="M89 38 L87 36 M111 38 L113 36" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />}
      {base === 'base-01' && <Path d="M89 35 h7 M104 35 h7" stroke={INK} strokeWidth={2} strokeLinecap="round" opacity={0.8} />}
      <Ellipse cx={88} cy={48} rx={3.5} ry={2} fill="#FF8FA3" opacity={0.45} />
      <Ellipse cx={112} cy={48} rx={3.5} ry={2} fill="#FF8FA3" opacity={0.45} />
      <Path d="M97 50 Q100 52.5 103 50" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />

      {accessory === 'oculos' && (
        <G>
          <Rect x={L - 2} y={36} width={rx * 2 + 4} height={10} rx={5} fill={INK} />
          <Rect x={L + 2} y={38} width={rx - 4} height={6} rx={3} fill="#8FE3CF" />
          <Rect x={102} y={38} width={rx - 4} height={6} rx={3} fill="#8FE3CF" />
        </G>
      )}
      {accessory === 'bone' && (
        <G>
          <Path d={`M${L - 1} 34 Q${L - 1} ${T - 1} 100 ${T - 1} Q${R + 1} ${T - 1} ${R + 1} 34 Z`} fill={cap} />
          <Rect x={98} y={30} width={rx + 18} height={6} rx={3} fill={cap} />
          <Circle cx={100} cy={T} r={3} fill={accent} />
        </G>
      )}
    </Svg>
  );
}
