// Geometrias reaproveitadas (criadas uma vez e compartilhadas entre personagens).
import * as THREE from 'three';

const cache = new Map<string, THREE.BufferGeometry>();

function cached(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) {
    g = make();
    cache.set(key, g);
  }
  return g;
}

/** Caixa de cantos arredondados, centrada na origem (mesma técnica do RoundedBox do drei). */
export function roundedBox(w: number, h: number, d: number, r: number, seg = 4): THREE.BufferGeometry {
  return cached(`rb:${w}:${h}:${d}:${r}:${seg}`, () => {
    const radius = Math.min(r, w / 2, h / 2, d / 2);
    const eps = 0.00001;
    const shape = new THREE.Shape();
    const rr = radius - eps;
    shape.absarc(eps, eps, eps, -Math.PI / 2, -Math.PI, true);
    shape.absarc(eps, h - rr * 2, eps, Math.PI, Math.PI / 2, true);
    shape.absarc(w - rr * 2, h - rr * 2, eps, Math.PI / 2, 0, true);
    shape.absarc(w - rr * 2, eps, eps, 0, -Math.PI / 2, true);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(eps, d - radius * 2),
      bevelEnabled: true,
      bevelSegments: seg * 2,
      steps: 1,
      bevelSize: rr,
      bevelThickness: radius,
      curveSegments: seg,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  });
}

export const sphere = (r: number, seg = 32) => cached(`s:${r}:${seg}`, () => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)));

/** Calota/segmento de esfera: theta mede a partir do topo; phi exclui a frente (+z) quando openFront > 0. */
export function shell(r: number, thetaEnd: number, openFront = 0, thetaStart = 0) {
  return cached(`sh:${r}:${thetaEnd}:${openFront}:${thetaStart}`, () => {
    // Em three.js, phi = PI/2 aponta para +z (frente do rosto).
    const phiStart = Math.PI / 2 + openFront;
    const phiLength = Math.PI * 2 - openFront * 2;
    return new THREE.SphereGeometry(r, 40, 24, phiStart, phiLength, thetaStart, thetaEnd - thetaStart);
  });
}

export const capsule = (r: number, len: number) => cached(`c:${r}:${len}`, () => new THREE.CapsuleGeometry(r, len, 8, 20));
export const cylinder = (rt: number, rb: number, h: number, seg = 40) => cached(`cy:${rt}:${rb}:${h}:${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
export const torus = (r: number, tube: number, arc = Math.PI * 2) => cached(`t:${r}:${tube}:${arc}`, () => new THREE.TorusGeometry(r, tube, 16, 40, arc));
export const circle = (r: number) => cached(`ci:${r}`, () => new THREE.CircleGeometry(r, 48));

/** Clareia ou escurece uma cor hex (amount entre -1 e 1). */
export function shade(hex: string, amount: number): string {
  const c = new THREE.Color(hex);
  const target = amount >= 0 ? new THREE.Color('#ffffff') : new THREE.Color('#000000');
  return '#' + c.lerp(target, Math.abs(amount)).getHexString();
}
