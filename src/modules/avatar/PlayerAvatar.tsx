import { useDb } from '@/hooks/useDerived';
import type { AvatarAppearance } from '@/types';
import { lookFromAppearance } from './equip';
import { Personagem } from './Personagem';

/** Personagem do jogador; aceita uma aparência de rascunho (tela de personalização). */
export function PlayerAvatar({ size, appearance }: { size: number; appearance?: AvatarAppearance }) {
  const db = useDb();
  const a = appearance ?? db.avatar;
  const look = lookFromAppearance(a);
  return (
    <Personagem
      size={size}
      base={a.baseId}
      jacket={look.jacket}
      pants={look.pants}
      shoe={look.shoe}
      accent={look.accent}
      accessory={look.accessory}
      cap={look.cap}
      skin={a.skin}
      hair={a.hair}
    />
  );
}
