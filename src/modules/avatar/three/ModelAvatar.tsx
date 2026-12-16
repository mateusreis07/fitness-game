// Personagem montado com os modelos GLB preparados pela esteira de arte (npm run arte).
// Corpo + uma peça por slot; as peças já vêm encaixadas no corpo da base.
import { useMemo } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { itemById } from '@/modules/catalog/data';
import type { ModelosDaBase } from '../modelos/registro';
import { fonteDoModelo } from './carregar';
import { useLoader } from './fiber';

interface Props {
  modelos: ModelosDaBase;
  itens: string[];
  skin?: string;
  hair?: string;
}

/** Materiais com estes nomes no Blender recebem a cor escolhida pelo jogador. */
function tingir(raiz: THREE.Object3D, cores: { pele?: string; cabelo?: string }) {
  raiz.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const lista = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const novos = lista.map((m) => {
      const nome = (m.name || '').toLowerCase();
      const cor = nome.includes('pele') ? cores.pele : nome.includes('cabelo') ? cores.cabelo : undefined;
      if (!cor || !(m as THREE.MeshStandardMaterial).color) return m;
      const c = (m as THREE.MeshStandardMaterial).clone();
      c.color = new THREE.Color(cor);
      return c;
    });
    mesh.material = Array.isArray(mesh.material) ? novos : novos[0];
  });
}

/** O corpo vem dividido em corpo_cabeca, corpo_superior, corpo_inferior e corpo_calcado. */
function esconderRegioes(raiz: THREE.Object3D, slots: string[]) {
  raiz.traverse((o) => {
    const m = /^corpo_(\w+?)(_\d+)?$/.exec(o.name);
    if (m) o.visible = !slots.includes(m[1]);
  });
}

function Peca({ modulo, skin, hair, ocultar }: { modulo: number; skin?: string; hair?: string; ocultar?: string }) {
  const gltf = useLoader(GLTFLoader, fonteDoModelo(modulo) as string);
  // cada canvas precisa da sua cópia (um objeto 3D só pode estar numa cena)
  const cena = useMemo(() => {
    const c = gltf.scene.clone(true);
    tingir(c, { pele: skin, cabelo: hair });
    if (ocultar !== undefined) esconderRegioes(c, ocultar.split(','));
    return c;
  }, [gltf, skin, hair, ocultar]);
  return <primitive object={cena} />;
}

export function ModelAvatar({ modelos, itens, skin, hair }: Props) {
  const pecas = itens.filter((id) => modelos.itens[id] !== undefined);
  // regiões do corpo cobertas por peças com modelo ficam escondidas (evita o corpo atravessar a roupa)
  const cobertos = pecas.map((id) => itemById(id)?.slot).filter((s): s is NonNullable<typeof s> => !!s);
  // texto estável (ex.: "calcado,superior") para não recriar o corpo a cada renderização
  const ocultar = cobertos.sort().join(',');
  return (
    <group>
      <Peca modulo={modelos.corpo} skin={skin} hair={hair} ocultar={ocultar} />
      {pecas.map((id) => (
        <Peca key={id} modulo={modelos.itens[id]} />
      ))}
    </group>
  );
}
