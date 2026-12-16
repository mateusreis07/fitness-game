// Peças do personagem 3D feito em código, cada uma com formato próprio (campo `forma` do catálogo):
// superior (moletom, camiseta, puffer, corta-vento), inferior (cargo, jogger) e calçado
// (runner, cloud, sugar, neon). Quando os modelos GLB da esteira chegarem, eles substituem isto.
import * as THREE from 'three';
import type { ItemForma } from '@/types';
import { capsule, cylinder, roundedBox, shade, sphere, torus } from './geometry';

export const INK = '#2A2140';

// alturas principais (o personagem tem ~3,7 de altura, pés em y = 0)
export const WAIST_Y = 1.95;
export const SHOULDER_Y = 2.92;
const LEG_BOTTOM = 0.56;

export interface Build {
  /** largura dos ombros (tronco da jaqueta) */
  shoulderW: number;
  torsoD: number;
  hipW: number;
  legW: number;
  legX: number;
  sleeveR: number;
  headR: number;
  hair: 'curto' | 'medio' | 'longo';
}

export function Mat({
  color,
  rough = 0.55,
  double = false,
  opacity,
  emissive,
}: {
  color: string;
  rough?: number;
  double?: boolean;
  opacity?: number;
  emissive?: string;
}) {
  return (
    <meshStandardMaterial
      color={color}
      roughness={rough}
      metalness={0}
      side={double ? THREE.DoubleSide : THREE.FrontSide}
      transparent={opacity !== undefined}
      opacity={opacity ?? 1}
      emissive={emissive ?? '#000000'}
      emissiveIntensity={emissive ? 0.6 : 0}
    />
  );
}

/* ------------------------------------------------------------------ calçados */

function Logo({ s, x, y, z, ring, inner }: { s: number; x: number; y: number; z: number; ring: string; inner: string }) {
  return (
    <group position={[s * x, y, z]} rotation={[0, 0, Math.PI / 2]}>
      <mesh geometry={cylinder(0.15, 0.15, 0.03)}>
        <Mat color={ring} rough={0.5} />
      </mesh>
      <mesh geometry={cylinder(0.09, 0.09, 0.04)}>
        <Mat color="#FFFFFF" rough={0.5} />
      </mesh>
      <mesh geometry={cylinder(0.045, 0.045, 0.05)}>
        <Mat color={inner} rough={0.5} />
      </mesh>
    </group>
  );
}

function Laces({ y = 0.6 }: { y?: number }) {
  return (
    <>
      {[0.25, 0.11, -0.01].map((z, i) => (
        <mesh key={z} geometry={capsule(0.025, 0.3)} position={[0, y + i * 0.05, z]} rotation={[0, 0, Math.PI / 2]}>
          <Mat color="#FFFFFF" rough={0.5} />
        </mesh>
      ))}
    </>
  );
}

/** Tênis de cano alto (runner, sugar e neon compartilham a silhueta). */
function HighTop({ s, forma, shoe, sole, detail }: { s: number; forma: ItemForma; shoe: string; sole: string; detail: string }) {
  const neon = forma === 'neon';
  const sugar = forma === 'sugar';
  const soleColor = sugar ? shade(detail, 0.55) : neon ? detail : sole;
  return (
    <group position={[s * 0.27, 0, 0.08]}>
      {neon ? (
        <mesh geometry={roundedBox(0.58, 0.24, 1.08, 0.1)} position={[0, 0.12, 0]}>
          <Mat color={soleColor} rough={0.15} opacity={0.6} emissive={detail} />
        </mesh>
      ) : (
        <mesh geometry={roundedBox(0.58, 0.22, 1.08, 0.1)} position={[0, 0.11, 0]}>
          <Mat color={soleColor} rough={0.75} />
        </mesh>
      )}
      <mesh geometry={roundedBox(0.6, 0.05, 1.1, 0.025)} position={[0, 0.15, 0]}>
        <Mat color={neon ? '#FFFFFF' : '#FFD25E'} rough={0.6} emissive={neon ? '#FFFFFF' : undefined} />
      </mesh>
      <mesh geometry={roundedBox(0.54, 0.42, 0.98, 0.2)} position={[0, 0.4, 0.02]}>
        <Mat color={shoe} rough={0.45} />
      </mesh>
      {sugar &&
        [0.3, 0.46].map((y) => (
          <mesh key={y} geometry={roundedBox(0.56, 0.05, 0.9, 0.025)} position={[0, y, 0.0]}>
            <Mat color={detail} rough={0.5} />
          </mesh>
        ))}
      <mesh geometry={roundedBox(0.48, 0.34, 0.56, 0.18)} position={[0, 0.66, -0.16]}>
        <Mat color={sugar ? '#FFFFFF' : shade(shoe, 0.35)} rough={0.5} />
      </mesh>
      <mesh geometry={roundedBox(0.5, 0.08, 0.58, 0.04)} position={[0, 0.8, -0.16]}>
        <Mat color={neon ? detail : INK} rough={0.5} emissive={neon ? detail : undefined} />
      </mesh>
      <mesh geometry={roundedBox(0.46, 0.2, 0.34, 0.1)} position={[0, 0.32, 0.36]}>
        <Mat color="#FFFFFF" rough={0.55} />
      </mesh>
      <mesh geometry={roundedBox(0.26, 0.34, 0.12, 0.06)} position={[0, 0.72, 0.1]} rotation={[-0.25, 0, 0]}>
        <Mat color="#FFFFFF" rough={0.6} />
      </mesh>
      <Laces />
      <Logo s={s} x={0.275} y={0.38} z={-0.08} ring={detail} inner={shoe} />
    </group>
  );
}

/** Tênis de corrida baixo com solado de "nuvens". */
function Cloud({ s, shoe, detail }: { s: number; shoe: string; detail: string }) {
  return (
    <group position={[s * 0.27, 0, 0.08]}>
      {[-0.4, -0.2, 0, 0.2, 0.4].map((z) =>
        [-1, 1].map((k) => (
          <mesh key={`${z}${k}`} geometry={sphere(0.15, 18)} position={[k * 0.14, 0.14, z]} scale={[1, 0.95, 1.1]}>
            <Mat color="#FFFFFF" rough={0.8} />
          </mesh>
        )),
      )}
      <mesh geometry={roundedBox(0.56, 0.1, 1.0, 0.05)} position={[0, 0.26, 0]}>
        <Mat color={shade(shoe, 0.5)} rough={0.7} />
      </mesh>
      <mesh geometry={roundedBox(0.52, 0.32, 0.92, 0.16)} position={[0, 0.44, 0.0]}>
        <Mat color={shoe} rough={0.5} />
      </mesh>
      <mesh geometry={roundedBox(0.42, 0.16, 0.3, 0.08)} position={[0, 0.4, 0.34]}>
        <Mat color={shade(shoe, 0.35)} rough={0.5} />
      </mesh>
      <mesh geometry={roundedBox(0.2, 0.18, 0.1, 0.05)} position={[0, 0.62, -0.4]}>
        <Mat color={detail} rough={0.5} />
      </mesh>
      <Laces y={0.56} />
      <mesh geometry={capsule(0.03, 0.42)} position={[s * 0.265, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <Mat color={detail} rough={0.5} />
      </mesh>
    </group>
  );
}

export function Shoes({ forma, shoe, sole, detail }: { forma: ItemForma; shoe: string; sole: string; detail: string }) {
  return (
    <>
      {[-1, 1].map((s) =>
        forma === 'cloud' ? (
          <Cloud key={s} s={s} shoe={shoe} detail={detail} />
        ) : (
          <HighTop key={s} s={s} forma={forma} shoe={shoe} sole={sole} detail={detail} />
        ),
      )}
    </>
  );
}

/* ------------------------------------------------------------------ inferior */

export function Bottom({ forma, b, pants }: { forma: ItemForma; b: Build; pants: string }) {
  const legTop = WAIST_Y - 0.08;
  const legH = legTop - LEG_BOTTOM;
  const jogger = forma === 'jogger';
  return (
    <>
      <mesh geometry={roundedBox(b.hipW, 0.36, b.torsoD * 0.96, 0.14)} position={[0, WAIST_Y - 0.1, 0]}>
        <Mat color={pants} rough={0.7} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={`leg${s}`} position={[s * b.legX, LEG_BOTTOM + legH / 2, 0]}>
          {jogger ? (
            <>
              <mesh geometry={cylinder(b.legW * 0.55, b.legW * 0.36, legH, 28)}>
                <Mat color={pants} rough={0.75} />
              </mesh>
              {/* punho elástico justo no tornozelo */}
              <mesh geometry={cylinder(b.legW * 0.37, b.legW * 0.37, 0.16, 28)} position={[0, -legH / 2 + 0.06, 0]}>
                <Mat color={shade(pants, -0.3)} rough={0.8} />
              </mesh>
              {/* faixa lateral */}
              <mesh geometry={roundedBox(0.03, legH * 0.9, 0.06, 0.012)} position={[s * b.legW * 0.47, 0.03, 0]} rotation={[0, 0, s * -0.06]}>
                <Mat color="#FFFFFF" rough={0.5} />
              </mesh>
            </>
          ) : (
            <>
              <mesh geometry={roundedBox(b.legW, legH, b.legW * 1.08, 0.15)}>
                <Mat color={pants} rough={0.7} />
              </mesh>
              <mesh geometry={roundedBox(b.legW + 0.1, 0.2, b.legW * 1.08 + 0.1, 0.09)} position={[0, -legH / 2 + 0.08, 0]}>
                <Mat color={shade(pants, 0.3)} rough={0.7} />
              </mesh>
              <group position={[0, -0.12, (b.legW * 1.08) / 2 + 0.005]}>
                <mesh geometry={roundedBox(b.legW * 0.62, 0.42, 0.04, 0.1)}>
                  <Mat color={shade(pants, 0.45)} rough={0.65} />
                </mesh>
                <mesh geometry={cylinder(0.07, 0.07, 0.03)} position={[0, 0.02, 0.025]} rotation={[Math.PI / 2, 0, 0]}>
                  <Mat color="#FFD25E" />
                </mesh>
              </group>
              {/* bolso lateral do cargo */}
              <mesh geometry={roundedBox(0.06, 0.3, 0.3, 0.04)} position={[s * (b.legW / 2 + 0.02), 0.25, 0]}>
                <Mat color={shade(pants, -0.08)} rough={0.7} />
              </mesh>
            </>
          )}
        </group>
      ))}
      {jogger ? (
        // cordão na cintura
        [-1, 1].map((s) => (
          <mesh key={`cord${s}`} geometry={capsule(0.015, 0.16)} position={[s * 0.05, WAIST_Y - 0.06, (b.torsoD * 0.96) / 2 + 0.02]}>
            <Mat color="#FFFFFF" rough={0.5} />
          </mesh>
        ))
      ) : (
        <>
          <mesh geometry={roundedBox(b.hipW + 0.03, 0.08, b.torsoD * 0.96 + 0.03, 0.04)} position={[0, WAIST_Y + 0.04, 0]}>
            <Mat color={INK} rough={0.5} />
          </mesh>
          <mesh geometry={roundedBox(0.16, 0.1, 0.03, 0.02)} position={[0, WAIST_Y + 0.04, (b.torsoD * 0.96) / 2 + 0.02]}>
            <Mat color="#FFFFFF" rough={0.4} />
          </mesh>
        </>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ superior */

function Arm({ s, b, forma, jacket, accent, skin, ombroX }: { s: number; b: Build; forma: ItemForma; jacket: string; accent: string; skin: string; ombroX: number }) {
  const hand = (
    <mesh geometry={sphere(0.1, 20)} position={[0, -1.32, 0.01]} scale={[1, 1.25, 0.8]}>
      <Mat color={skin} rough={0.6} />
    </mesh>
  );
  if (forma === 'camiseta') {
    return (
      <group position={[s * ombroX, SHOULDER_Y - 0.12, 0]} rotation={[0, 0, s * 0.1]}>
        <mesh geometry={capsule(b.sleeveR * 0.95, 0.16)} position={[0, -0.2, 0]} scale={[1.05, 1, 1]}>
          <Mat color={jacket} rough={0.7} />
        </mesh>
        <mesh geometry={torus(b.sleeveR * 0.85, 0.03)} position={[0, -0.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <Mat color={accent} rough={0.6} />
        </mesh>
        <mesh geometry={capsule(0.075, 0.82)} position={[0, -0.8, 0]}>
          <Mat color={skin} rough={0.6} />
        </mesh>
        {hand}
      </group>
    );
  }
  if (forma === 'puffer') {
    return (
      <group position={[s * ombroX, SHOULDER_Y - 0.12, 0]} rotation={[0, 0, s * 0.12]}>
        {[-0.2, -0.52, -0.84].map((y, i) => (
          <mesh key={y} geometry={sphere(b.sleeveR * (1.32 - i * 0.06), 24)} position={[0, y, 0]} scale={[1, 0.82, 1]}>
            <Mat color={jacket} rough={0.45} />
          </mesh>
        ))}
        <mesh geometry={cylinder(0.12, 0.11, 0.2)} position={[0, -1.15, 0]}>
          <Mat color={INK} rough={0.6} />
        </mesh>
        {hand}
      </group>
    );
  }
  const cuff = forma === 'moletom' ? accent : INK;
  return (
    <group position={[s * ombroX, SHOULDER_Y - 0.12, 0]} rotation={[0, 0, s * 0.1]}>
      <mesh geometry={capsule(b.sleeveR, 0.72)} position={[0, -0.52, 0]} scale={[1.12, 1, 1.05]}>
        <Mat color={jacket} rough={forma === 'corta-vento' ? 0.35 : 0.62} />
      </mesh>
      {forma === 'corta-vento' && (
        <mesh geometry={roundedBox(b.sleeveR * 2.3, 0.06, b.sleeveR * 2.2, 0.03)} position={[0, -0.36, 0]}>
          <Mat color="#EEF1F7" rough={0.2} emissive="#FFFFFF" />
        </mesh>
      )}
      {forma !== 'moletom' && forma !== 'corta-vento' && (
        <mesh geometry={roundedBox(0.04, 0.16, 0.12, 0.02)} position={[s * b.sleeveR * 1.1, -0.36, 0]}>
          <Mat color="#FF8FA3" rough={0.6} />
        </mesh>
      )}
      <mesh geometry={cylinder(0.12, 0.11, 0.2)} position={[0, -1.15, 0]}>
        <Mat color={cuff} rough={0.6} />
      </mesh>
      {hand}
    </group>
  );
}

export function Top({ forma, b, jacket, accent, skin }: { forma: ItemForma; b: Build; jacket: string; accent: string; skin: string }) {
  const torsoH = SHOULDER_Y - WAIST_Y + 0.05;
  const cy = WAIST_Y + torsoH / 2 + 0.02;
  const front = b.torsoD / 2;
  const puffer = forma === 'puffer';
  const ombroX = b.shoulderW / 2 + (puffer ? 0.08 : 0.02);

  return (
    <>
      <group position={[0, cy, 0]}>
        {puffer ? (
          // gomos acolchoados
          [0, 1, 2, 3].map((i) => {
            const h = torsoH / 4;
            return (
              <mesh key={i} geometry={roundedBox(b.shoulderW + 0.14, h + 0.06, b.torsoD + 0.16, 0.13)} position={[0, -torsoH / 2 + h / 2 + i * h, 0]}>
                <Mat color={jacket} rough={0.42} />
              </mesh>
            );
          })
        ) : (
          <mesh geometry={roundedBox(forma === 'camiseta' ? b.shoulderW * 0.94 : b.shoulderW, torsoH, b.torsoD * (forma === 'camiseta' ? 0.94 : 1), 0.22)}>
            <Mat color={jacket} rough={forma === 'corta-vento' ? 0.35 : 0.65} />
          </mesh>
        )}

        {forma === 'corta-vento' && (
          <>
            <mesh geometry={roundedBox(0.26, torsoH * 0.8, 0.03, 0.06)} position={[0, 0.04, front + 0.002]}>
              <Mat color={accent} rough={0.6} />
            </mesh>
            {[-1, 1].map((s) => (
              <group key={`front${s}`}>
                <mesh geometry={roundedBox(0.035, torsoH * 0.86, 0.03, 0.012)} position={[s * 0.14, 0.02, front + 0.012]}>
                  <Mat color="#FFFFFF" opacity={0.85} />
                </mesh>
                <mesh geometry={roundedBox(0.2, 0.2, 0.05, 0.05)} position={[s * (b.shoulderW / 2 - 0.2), -0.18, front + 0.01]}>
                  <Mat color={shade(jacket, -0.08)} rough={0.5} />
                </mesh>
              </group>
            ))}
            {/* faixa refletiva */}
            <mesh geometry={roundedBox(b.shoulderW + 0.02, 0.07, b.torsoD + 0.02, 0.03)} position={[0, 0.12, 0]}>
              <Mat color="#EEF1F7" rough={0.2} emissive="#FFFFFF" />
            </mesh>
            <mesh geometry={cylinder(0.065, 0.065, 0.03)} position={[-b.shoulderW * 0.24, 0.28, front + 0.02]} rotation={[Math.PI / 2, 0, 0]}>
              <Mat color="#FFFFFF" />
            </mesh>
            <mesh geometry={cylinder(0.035, 0.035, 0.035)} position={[-b.shoulderW * 0.24, 0.28, front + 0.03]} rotation={[Math.PI / 2, 0, 0]}>
              <Mat color={accent} />
            </mesh>
          </>
        )}

        {forma === 'moletom' && (
          <>
            {/* bolso canguru */}
            <mesh geometry={roundedBox(b.shoulderW * 0.56, 0.26, 0.05, 0.08)} position={[0, -0.18, front + 0.01]}>
              <Mat color={shade(jacket, -0.07)} rough={0.7} />
            </mesh>
            {/* cordões do capuz */}
            {[-1, 1].map((s) => (
              <mesh key={`cord${s}`} geometry={capsule(0.015, 0.22)} position={[s * 0.08, 0.26, front + 0.02]}>
                <Mat color="#FFFFFF" rough={0.5} />
              </mesh>
            ))}
            <mesh geometry={cylinder(0.065, 0.065, 0.03)} position={[b.shoulderW * 0.25, 0.3, front + 0.02]} rotation={[Math.PI / 2, 0, 0]}>
              <Mat color={accent} />
            </mesh>
          </>
        )}

        {forma === 'camiseta' && (
          // estampa redonda no peito
          <group position={[0, 0.12, front * 0.94 + 0.01]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh geometry={cylinder(0.17, 0.17, 0.02)}>
              <Mat color={accent} rough={0.6} />
            </mesh>
            <mesh geometry={cylinder(0.1, 0.1, 0.03)}>
              <Mat color="#FFFFFF" rough={0.6} />
            </mesh>
            <mesh geometry={cylinder(0.045, 0.045, 0.04)}>
              <Mat color={accent} rough={0.6} />
            </mesh>
          </group>
        )}

        {forma !== 'puffer' && forma !== 'camiseta' && (
          <mesh geometry={roundedBox(b.shoulderW + 0.04, 0.12, b.torsoD + 0.04, 0.06)} position={[0, -torsoH / 2 + 0.06, 0]}>
            <Mat color={forma === 'moletom' ? accent : shade(jacket, -0.1)} rough={0.7} />
          </mesh>
        )}
      </group>

      {/* gola */}
      {forma === 'puffer' ? (
        <mesh geometry={torus(0.19, 0.1)} position={[0, SHOULDER_Y + 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <Mat color={shade(jacket, -0.05)} rough={0.45} />
        </mesh>
      ) : forma === 'camiseta' ? (
        <mesh geometry={torus(0.13, 0.035)} position={[0, SHOULDER_Y - 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <Mat color={accent} rough={0.6} />
        </mesh>
      ) : (
        <mesh geometry={torus(0.15, 0.065)} position={[0, SHOULDER_Y + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <Mat color={forma === 'moletom' ? jacket : accent} rough={0.6} />
        </mesh>
      )}
      {forma === 'moletom' && (
        // capuz caído nas costas
        <mesh geometry={roundedBox(0.56, 0.32, 0.26, 0.13)} position={[0, SHOULDER_Y + 0.02, -b.torsoD / 2 + 0.02]} rotation={[0.35, 0, 0]}>
          <Mat color={shade(jacket, -0.05)} rough={0.7} />
        </mesh>
      )}

      {[-1, 1].map((s) => (
        <Arm key={`arm${s}`} s={s} b={b} forma={forma} jacket={jacket} accent={accent} skin={skin} ombroX={ombroX} />
      ))}
    </>
  );
}
