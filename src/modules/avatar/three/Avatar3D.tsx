// Visualizador 3D do personagem: luzes, pedestal, rotação por arraste e animação de "respiração".
import { useFrame } from './fiber';
import { Suspense, useMemo, useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import type * as THREE from 'three';
import { Canvas3D } from './Canvas3D';
import { MODELOS } from '../modelos/registro';
import { ModelAvatar } from './ModelAvatar';
import { Pedestal, Toy, type ToyProps } from './Toy';

export interface Avatar3DProps extends ToyProps {
  /** Sem width/height, ocupa o espaço do pai. */
  width?: number;
  height?: number;
  /** Permite girar o personagem arrastando o dedo. */
  interactive?: boolean;
  pedestal?: string | null;
  /** Ângulo inicial (radianos); um leve 3/4 valoriza volumes. */
  angle?: number;
  /** Ids das peças equipadas: usados quando a base tem modelos GLB prontos. */
  itens?: string[];
}

function Scene({ spin, toy, itens, pedestal, angle }: { spin: Spin; toy: ToyProps; itens: string[]; pedestal: string | null; angle: number }) {
  const modelos = MODELOS[toy.base ?? 'base-02'];
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const g = group.current;
    const s = spin;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const idle = s.dragging ? 0 : Math.sin(t * 0.6) * 0.12;
    const goal = angle + s.target + idle;
    g.rotation.y += (goal - g.rotation.y) * Math.min(1, delta * 6);
    if (body.current) {
      body.current.position.y = Math.sin(t * 2) * 0.015;
      body.current.scale.y = 1 + Math.sin(t * 2) * 0.006;
    }
  });

  return (
    <>
      <hemisphereLight args={['#ffffff', '#d9ccf2', 1.4]} />
      <directionalLight position={[3, 5, 5]} intensity={2.1} />
      <directionalLight position={[-4, 3, -3]} intensity={1.1} color="#ffd9c2" />
      <directionalLight position={[0, 2, 6]} intensity={0.45} />
      {/* o r3f aponta a câmera para a origem: descemos o personagem para centralizá-lo */}
      <group ref={group} position={[0, -1.85, 0]}>
        {pedestal && <Pedestal color={pedestal} />}
        <group ref={body}>
          {modelos ? (
            <Suspense fallback={null}>
              <ModelAvatar modelos={modelos} itens={itens} skin={toy.skin} hair={toy.hair} />
            </Suspense>
          ) : (
            <Toy {...toy} />
          )}
        </group>
      </group>
    </>
  );
}

/** Estado do giro por arraste: lido a cada quadro, sem re-renderizar a tela. */
class Spin {
  target = 0;
  dragging = false;
  private start = 0;
  grant() {
    this.dragging = true;
    this.start = this.target;
  }
  move(dx: number) {
    this.target = this.start + dx * 0.012;
  }
  release() {
    this.dragging = false;
  }
}

export function Avatar3D({ width, height, interactive = true, pedestal = '#CDBBF5', angle = -0.35, itens = [], ...toy }: Avatar3DProps) {
  const [spin] = useState(() => new Spin());

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => interactive,
        onMoveShouldSetPanResponder: (_e, g) => interactive && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => spin.grant(),
        onPanResponderMove: (_e, g) => spin.move(g.dx),
        onPanResponderRelease: () => spin.release(),
        onPanResponderTerminate: () => spin.release(),
      }),
    [interactive, spin],
  );

  // Enquadramento: a câmera mira o centro do personagem; telas mais baixas afastam a câmera.
  const cameraZ = 9.2;

  return (
    <View
      style={width && height ? { width, height } : { width: '100%', height: '100%' }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={interactive ? 'Personagem 3D. Arraste para os lados para girar.' : 'Personagem 3D'}
      {...(interactive ? responder.panHandlers : {})}>
      <Canvas3D cameraY={0.9} cameraZ={cameraZ}>
        <Scene spin={spin} toy={toy} itens={itens} pedestal={pedestal} angle={angle} />
      </Canvas3D>
    </View>
  );
}
