import { Canvas } from '@react-three/fiber';
import type { ReactNode } from 'react';
import * as THREE from 'three';

export function Canvas3D({ children, fov = 30, cameraY = 1.9, cameraZ = 9 }: { children: ReactNode; fov?: number; cameraY?: number; cameraZ?: number }) {
  return (
    <Canvas
      style={{ width: '100%', height: '100%', touchAction: 'none' }}
      dpr={[1, 2]}
      camera={{ fov, position: [0, cameraY, cameraZ], near: 0.1, far: 50 }}
      gl={{ toneMapping: THREE.NeutralToneMapping, antialias: true, alpha: true, preserveDrawingBuffer: true }}>
      {children}
    </Canvas>
  );
}
