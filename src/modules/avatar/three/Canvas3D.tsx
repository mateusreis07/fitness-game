// Canvas 3D no celular (expo-gl). A versão web fica em Canvas3D.web.tsx.
import { Canvas } from '@react-three/fiber/native';
import type { ReactNode } from 'react';
import * as THREE from 'three';

export function Canvas3D({ children, fov = 30, cameraY = 1.9, cameraZ = 9 }: { children: ReactNode; fov?: number; cameraY?: number; cameraZ?: number }) {
  return (
    <Canvas
      style={{ flex: 1 }}
      camera={{ fov, position: [0, cameraY, cameraZ], near: 0.1, far: 50 }}
      gl={{ toneMapping: THREE.NeutralToneMapping }}>
      {children}
    </Canvas>
  );
}
