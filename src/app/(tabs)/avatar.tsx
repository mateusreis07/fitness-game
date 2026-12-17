import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Body, Button, H1, RarityBadge, Row, Screen } from '@/components/ui';
import { useDb } from '@/hooks/useDerived';
import { checkEquip } from '@/modules/avatar/equip';
import { Peca } from '@/modules/avatar/Peca';
import { PlayerAvatar3D } from '@/modules/avatar/PlayerAvatar3D';
import { conjuntoVestido } from '@/modules/sets/sets';
import { BASE_MODELS, HAIR_COLORS, ITEMS, SKIN_TONES, STARTER_EQUIPMENT } from '@/modules/catalog/data';
import { useGame } from '@/stores/game';
import { colors, fonts, radius } from '@/theme';
import type { AvatarAppearance, Slot } from '@/types';

type Cat = Slot | 'corpo';
const CATS: { value: Cat; label: string }[] = [
  { value: 'superior', label: 'Superior' },
  { value: 'inferior', label: 'Inferior' },
  { value: 'calcado', label: 'Calçados' },
  { value: 'acessorio', label: 'Acessórios' },
  { value: 'corpo', label: 'Corpo' },
];

export default function AvatarScreen() {
  const db = useDb();
  const saveAvatar = useGame((s) => s.saveAvatar);
  const [draft, setDraft] = useState<AvatarAppearance>(db.avatar);
  const [cat, setCat] = useState<Cat>('superior');
  const [msg, setMsg] = useState<string | null>(null);

  // Se o avatar salvo mudar (salvar, reset), recomeça o rascunho a partir dele.
  const [savedRef, setSavedRef] = useState(db.avatar);
  if (savedRef !== db.avatar) {
    setSavedRef(db.avatar);
    setDraft(db.avatar);
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(db.avatar);
  const owned = useMemo(() => new Set(db.inventory.map((u) => u.itemId)), [db.inventory]);
  const items = cat === 'corpo' ? [] : ITEMS.filter((i) => i.slot === cat && owned.has(i.id));
  const lockedCount = cat === 'corpo' ? 0 : ITEMS.filter((i) => i.slot === cat && !owned.has(i.id)).length;

  function pickBase(baseId: string) {
    // Troca as peças que não servem no novo modelo-base pelas iniciais.
    const equipped = { ...draft.equipped };
    (Object.keys(equipped) as Slot[]).forEach((slot) => {
      if (checkEquip(db, baseId, slot, equipped[slot])) equipped[slot] = STARTER_EQUIPMENT[slot];
    });
    setDraft({ ...draft, baseId, equipped });
    setMsg(null);
  }

  async function save() {
    const err = await saveAvatar(draft);
    setMsg(err ? 'Não foi possível salvar: há uma peça incompatível ou fora do inventário.' : 'Look salvo.');
  }

  const conjunto = conjuntoVestido(draft);

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Meu avatar</H1>
        <Button small label={dirty ? 'Salvar look' : 'Salvo'} disabled={!dirty} onPress={save} />
      </Row>

      <View style={st.stage}>
        <View style={st.ring} />
        <View style={st.ball} />
        <View style={StyleSheet.absoluteFill}>
          <PlayerAvatar3D appearance={draft} pedestal="#B8E8DA" />
        </View>
        <View style={st.stageChip}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 11, color: colors.ink }}>
            {BASE_MODELS.find((b) => b.id === draft.baseId)?.name}
          </Text>
        </View>
        {conjunto && (
          <View style={st.setChip}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 11, color: colors.ink }}>Conjunto {conjunto.name}</Text>
          </View>
        )}
      </View>
      {msg && <Body muted style={{ marginTop: -6 }}>{msg}</Body>}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} accessibilityRole="tablist">
        {CATS.map((c) => {
          const on = c.value === cat;
          return (
            <Pressable
              key={c.value}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setCat(c.value)}
              style={[st.chip, on && { backgroundColor: colors.ink }]}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: on ? '#FFFFFF' : colors.ink }}>{c.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {cat === 'corpo' ? (
        <View style={{ gap: 14 }}>
          <Text style={st.label}>Modelo-base</Text>
          <Row>
            {BASE_MODELS.map((b) => {
              const on = b.id === draft.baseId;
              return (
                <Pressable key={b.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => pickBase(b.id)} style={[st.chip, on && { backgroundColor: colors.ink }]}>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: on ? '#FFFFFF' : colors.ink }}>{b.name}</Text>
                </Pressable>
              );
            })}
          </Row>
          <Text style={st.label}>Tom de pele</Text>
          <Row style={{ flexWrap: 'wrap' }}>
            {SKIN_TONES.map((c) => (
              <Swatch key={c} color={c} on={draft.skin === c} onPress={() => setDraft({ ...draft, skin: c })} label={`Tom de pele ${c}`} />
            ))}
          </Row>
          <Text style={st.label}>Cabelo</Text>
          <Row style={{ flexWrap: 'wrap' }}>
            {HAIR_COLORS.map((c) => (
              <Swatch key={c} color={c} on={draft.hair === c} onPress={() => setDraft({ ...draft, hair: c })} label={`Cor de cabelo ${c}`} />
            ))}
          </Row>
        </View>
      ) : (
        <>
          <View style={st.grid}>
            {items.map((it) => {
              const slot = cat as Slot;
              const on = draft.equipped[slot] === it.id;
              const incompatible = !it.compatibleBases.includes(draft.baseId);
              return (
                <Pressable
                  key={it.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on, disabled: incompatible }}
                  accessibilityLabel={`${it.name}${incompatible ? ', incompatível com este modelo-base' : ''}`}
                  onPress={incompatible ? undefined : () => { setDraft({ ...draft, equipped: { ...draft.equipped, [slot]: it.id } }); setMsg(null); }}
                  style={[st.item, on && { borderColor: colors.primary }]}>
                  <View style={st.thumb}>
                    <Peca item={it} size={60} locked={incompatible} />
                  </View>
                  <Text style={st.itemName} numberOfLines={2}>{it.name}</Text>
                  {incompatible ? <Body muted style={{ fontSize: 11 }}>Incompatível</Body> : <RarityBadge rarity={it.rarity} />}
                </Pressable>
              );
            })}
          </View>
          <Body muted style={{ fontSize: 12 }}>
            {lockedCount > 0
              ? `Mais ${lockedCount} peça${lockedCount > 1 ? 's' : ''} desta categoria para desbloquear em Coleções.`
              : 'Você tem todas as peças desta categoria.'}
          </Body>
        </>
      )}
    </Screen>
  );
}

function Swatch({ color, on, onPress, label }: { color: string; on: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress} style={[st.swatchWrap, on && { borderColor: colors.primary }]}>
      <View style={[st.swatch, { backgroundColor: color }]} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  stage: { height: 340, borderRadius: 32, backgroundColor: colors.successSoft, overflow: 'hidden' },
  ring: { position: 'absolute', right: -50, top: -50, width: 180, height: 180, borderRadius: 90, borderWidth: 30, borderColor: colors.lilac },
  ball: { position: 'absolute', left: 22, top: 70, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.coin },
  pedestal: { position: 'absolute', alignSelf: 'center', bottom: 14, width: 200, height: 36, borderRadius: 100, backgroundColor: '#B8E8DA' },
  stageAvatar: { position: 'absolute', bottom: 22, alignSelf: 'center' },
  setChip: { position: 'absolute', right: 14, bottom: 14, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.butter, borderRadius: radius.pill },
  stageChip: { position: 'absolute', left: 14, bottom: 14, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.card, borderRadius: radius.pill },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.card, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  item: { width: '31%', flexGrow: 1, maxWidth: '32%', gap: 6, padding: 8, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 3, borderColor: 'transparent' },
  thumb: { height: 70, borderRadius: radius.sm, backgroundColor: colors.ground, alignItems: 'center', justifyContent: 'center' },
  itemName: { fontFamily: fonts.semibold, fontSize: 12, color: colors.ink, lineHeight: 15 },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted },
  swatchWrap: { padding: 3, borderRadius: 26, borderWidth: 3, borderColor: 'transparent' },
  swatch: { width: 40, height: 40, borderRadius: 20 },
});
