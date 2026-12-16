import { useDb } from '@/hooks/useDerived';
import type { AvatarAppearance } from '@/types';
import { lookFromAppearance } from './equip';
import { Avatar3D, type Avatar3DProps } from './three/Avatar3D';

type Extra = Pick<Avatar3DProps, 'width' | 'height' | 'interactive' | 'pedestal' | 'angle'>;

/** Personagem 3D do jogador; aceita uma aparência de rascunho (personalização, onboarding). */
export function PlayerAvatar3D({ appearance, ...rest }: Extra & { appearance?: AvatarAppearance }) {
  const db = useDb();
  const a = appearance ?? db.avatar;
  const look = lookFromAppearance(a);
  return (
    <Avatar3D
      {...rest}
      base={a.baseId}
      itens={Object.values(a.equipped).filter((id): id is string => !!id)}
      jacket={look.jacket}
      pants={look.pants}
      shoe={look.shoe}
      accent={look.accent}
      accessory={look.accessory}
      cap={look.cap}
      skin={a.skin}
      hair={a.hair}
      topForma={look.topForma}
      bottomForma={look.bottomForma}
      shoeForma={look.shoeForma}
      shoeAccent={look.shoeAccent}
    />
  );
}
