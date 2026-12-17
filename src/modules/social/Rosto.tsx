// Foto de perfil redonda: recorte da cabeça do personagem 2D (sem foto real no app).
import { View } from 'react-native';
import { lookFromAppearance } from '@/modules/avatar/equip';
import { Personagem, type PersonagemProps } from '@/modules/avatar/Personagem';
import type { AvatarAppearance, Post } from '@/types';

/** Área do desenho (unidades do SVG 200×340) mostrada no círculo, centrada na cabeça. */
const JANELA = 72;
const CENTRO_X = 100;
const CENTRO_Y = 44;

export function propsDoAvatar(a: AvatarAppearance): PersonagemProps {
  const l = lookFromAppearance(a);
  return { base: a.baseId, skin: a.skin, hair: a.hair, jacket: l.jacket, pants: l.pants, shoe: l.shoe, accent: l.accent, accessory: l.accessory, cap: l.cap };
}

export function propsDoLook(look: NonNullable<Post['look']>): PersonagemProps {
  return { base: look.base, jacket: look.jacket, pants: look.pants, shoe: look.shoe, accent: look.accent, hair: look.hair, accessory: look.accessory };
}

export function Rosto({ avatar, look, tamanho = 40, fundo = '#E6DAFB' }: { avatar?: AvatarAppearance; look?: PersonagemProps; tamanho?: number; fundo?: string }) {
  const props = avatar ? propsDoAvatar(avatar) : (look ?? {});
  const escala = tamanho / JANELA;
  const altura = 340 * escala;
  return (
    <View style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2, overflow: 'hidden', backgroundColor: fundo }} accessible={false}>
      <View style={{ position: 'absolute', left: tamanho / 2 - CENTRO_X * escala, top: tamanho / 2 - CENTRO_Y * escala }} pointerEvents="none">
        <Personagem {...props} size={altura} />
      </View>
    </View>
  );
}
