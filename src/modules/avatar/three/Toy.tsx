// Personagem 3D colecionável montado com formas arredondadas, em proporção de figura fashion
// (cabeça ~1/7 da altura, corpo alongado, roupas oversized e tênis grandes, como nas referências).
// Serve para validar a renderização e a troca de peças; os modelos GLB da esteira de arte
// entram no lugar destas formas mantendo as mesmas props.
import type { AccessoryKind, ItemForma } from '@/types';
import { capsule, circle, cylinder, roundedBox, shade, shell, sphere, torus } from './geometry';
import { Bottom, INK, Mat, SHOULDER_Y, Shoes, Top, type Build } from './pecas3d';

export interface ToyProps {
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
  topForma?: ItemForma;
  bottomForma?: ItemForma;
  shoeForma?: ItemForma;
  shoeAccent?: string;
}

const BUILDS: Record<string, Build> = {
  'base-01': { shoulderW: 1.0, torsoD: 0.54, hipW: 0.94, legW: 0.48, legX: 0.24, sleeveR: 0.28, headR: 0.285, hair: 'curto' },
  'base-02': { shoulderW: 0.92, torsoD: 0.5, hipW: 0.88, legW: 0.44, legX: 0.22, sleeveR: 0.26, headR: 0.28, hair: 'medio' },
  'base-03': { shoulderW: 0.8, torsoD: 0.46, hipW: 0.8, legW: 0.39, legX: 0.2, sleeveR: 0.23, headR: 0.27, hair: 'longo' },
};

const HEAD_Y = 3.36;
/** a cabeça é um ovo levemente mais alto que largo */
const HEAD_SCALE: [number, number, number] = [1, 1.13, 1];

export function Toy({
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
  topForma = 'corta-vento',
  bottomForma = 'cargo',
  shoeForma = 'runner',
  shoeAccent = '#7A5AE0',
}: ToyProps) {
  const b = BUILDS[base] ?? BUILDS['base-02'];
  const r = b.headR;
  const hasCap = accessory === 'bone';
  const faceZ = r * 0.93;
  return (
    <group>
      <Shoes forma={shoeForma} shoe={shoe} sole={sole} detail={shoeAccent} />
      <Bottom forma={bottomForma} b={b} pants={pants} />
      <Top forma={topForma} b={b} jacket={jacket} accent={accent} skin={skin} />

      {/* pescoço */}
      <mesh geometry={cylinder(0.075, 0.085, 0.26)} position={[0, SHOULDER_Y + 0.12, 0]}>
        <Mat color={skin} rough={0.6} />
      </mesh>

      {/* cabeça pequena e rosto */}
      <group position={[0, HEAD_Y, 0]}>
        <mesh geometry={sphere(r, 40)} scale={HEAD_SCALE}>
          <Mat color={skin} rough={0.55} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={`eye${s}`} position={[s * 0.1, -0.01, faceZ]}>
            <mesh geometry={sphere(0.036, 16)} scale={[1, 1.15, 0.5]}>
              <Mat color={INK} rough={0.25} />
            </mesh>
            <mesh geometry={sphere(0.012, 8)} position={[0.01, 0.015, 0.016]}>
              <meshBasicMaterial color="#FFFFFF" />
            </mesh>
            <mesh geometry={sphere(0.035, 12)} position={[s * 0.05, -0.07, -0.02]} scale={[1.3, 0.6, 0.4]}>
              <Mat color="#FF8FA3" opacity={0.5} />
            </mesh>
          </group>
        ))}
        <mesh geometry={torus(0.03, 0.009, Math.PI)} position={[0, -0.1, faceZ - 0.005]} rotation={[0, 0, Math.PI]}>
          <Mat color={INK} rough={0.4} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={`ear${s}`} geometry={sphere(0.06, 14)} position={[s * r, -0.02, 0]} scale={[0.55, 1, 0.8]}>
            <Mat color={skin} rough={0.6} />
          </mesh>
        ))}
        {base === 'base-01' &&
          [-1, 1].map((s) => (
            <mesh key={`brow${s}`} geometry={capsule(0.012, 0.05)} position={[s * 0.1, 0.07, faceZ - 0.015]} rotation={[0, 0, Math.PI / 2 + s * 0.12]}>
              <Mat color={hair} rough={0.6} />
            </mesh>
          ))}
        {base === 'base-03' &&
          [-1, 1].map((s) => (
            <mesh key={`lash${s}`} geometry={capsule(0.007, 0.025)} position={[s * 0.135, 0.035, faceZ - 0.015]} rotation={[0, 0, s * 1.0]}>
              <Mat color={INK} />
            </mesh>
          ))}

        {/* cabelo por modelo-base */}
        {b.hair === 'curto' && !hasCap && (
          <group>
            <mesh geometry={shell(r + 0.015, Math.PI * 0.36)} scale={HEAD_SCALE}>
              <Mat color={hair} rough={0.7} double />
            </mesh>
            {[
              [0, 0.3, 0.12, 0.1],
              [-0.08, 0.29, 0.08, 0.08],
              [0.09, 0.29, 0.07, 0.085],
            ].map(([x, y, z, rr], i) => (
              <mesh key={i} geometry={sphere(rr, 16)} position={[x, y, z]}>
                <Mat color={hair} rough={0.7} />
              </mesh>
            ))}
          </group>
        )}
        {b.hair === 'medio' && (
          <group>
            {!hasCap && (
              <mesh geometry={shell(r + 0.02, Math.PI * 0.42)} scale={HEAD_SCALE}>
                <Mat color={hair} rough={0.65} double />
              </mesh>
            )}
            <mesh geometry={shell(r + 0.025, Math.PI * 0.68, 0.95, Math.PI * 0.25)} scale={HEAD_SCALE}>
              <Mat color={hair} rough={0.65} double />
            </mesh>
          </group>
        )}
        {b.hair === 'longo' && (
          <group>
            {!hasCap && (
              <mesh geometry={shell(r + 0.02, Math.PI * 0.4)} scale={HEAD_SCALE}>
                <Mat color={hair} rough={0.6} double />
              </mesh>
            )}
            <mesh geometry={shell(r + 0.025, Math.PI * 0.72, 1.25, Math.PI * 0.2)} scale={HEAD_SCALE}>
              <Mat color={hair} rough={0.6} double />
            </mesh>
            <mesh geometry={capsule(0.17, 0.32)} position={[0, -0.28, -0.15]} scale={[1.35, 1, 0.65]}>
              <Mat color={hair} rough={0.6} />
            </mesh>
            <group position={[0.18, 0.14, -0.24]} rotation={[0.5, 0, -0.7]}>
              <mesh geometry={torus(0.045, 0.017)} rotation={[Math.PI / 2, 0, 0]}>
                <Mat color={accent} />
              </mesh>
              <mesh geometry={capsule(0.06, 0.24)} position={[0, -0.16, 0]}>
                <Mat color={hair} rough={0.6} />
              </mesh>
            </group>
          </group>
        )}

        {accessory === 'oculos' && (
          <group position={[0, 0.0, faceZ + 0.035]}>
            <mesh geometry={roundedBox(0.5, 0.12, 0.05, 0.04)}>
              <Mat color={INK} rough={0.3} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} geometry={roundedBox(0.19, 0.08, 0.03, 0.03)} position={[s * 0.11, 0, 0.025]}>
                <meshStandardMaterial color="#8FE3CF" roughness={0.1} metalness={0.2} emissive="#3FBF9F" emissiveIntensity={0.35} />
              </mesh>
            ))}
          </group>
        )}
        {hasCap && (
          <group>
            <mesh geometry={shell(r + 0.035, Math.PI * 0.47)} scale={HEAD_SCALE}>
              <Mat color={cap} rough={0.6} double />
            </mesh>
            <mesh geometry={roundedBox(0.32, 0.025, 0.26, 0.012)} position={[0.08, 0.06, r + 0.06]} rotation={[0.1, 0.45, 0]}>
              <Mat color={shade(cap, -0.06)} rough={0.6} />
            </mesh>
            <mesh geometry={sphere(0.035, 12)} position={[0, (r + 0.035) * HEAD_SCALE[1], 0]}>
              <Mat color={accent} />
            </mesh>
            <mesh geometry={torus(r + 0.025, 0.016)} position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <Mat color={shade(cap, 0.3)} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

/** Pedestal colecionável com sombra suave (sem mapa de sombra, para ser leve no celular). */
export function Pedestal({ color = '#CDBBF5' }: { color?: string }) {
  return (
    <group>
      <mesh geometry={cylinder(1.35, 1.42, 0.26, 64)} position={[0, -0.13, 0]}>
        <Mat color={color} rough={0.5} />
      </mesh>
      <mesh geometry={cylinder(1.43, 1.43, 0.04, 64)} position={[0, -0.25, 0]}>
        <Mat color={shade(color, -0.12)} rough={0.6} />
      </mesh>
      {[1.0, 0.8, 0.6].map((rr, i) => (
        <mesh key={rr} geometry={circle(rr)} position={[0, 0.002 + i * 0.001, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
          <meshBasicMaterial color={INK} transparent opacity={0.07} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
