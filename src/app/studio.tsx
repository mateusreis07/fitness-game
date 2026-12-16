// Studio de compartilhamento (item 10). Nesta fase mostra o card e compartilha um texto;
// exportar a imagem do card exige react-native-view-shot (development build).
import { router } from 'expo-router';
import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { Body, Button, H1, Row, Screen, Segmented } from '@/components/ui';
import { useDb, usePlayer } from '@/hooks/useDerived';
import { Peca } from '@/modules/avatar/Peca';
import { PlayerAvatar3D } from '@/modules/avatar/PlayerAvatar3D';
import { itemById } from '@/modules/catalog/data';
import { colors, fonts } from '@/theme';
import { formatKm } from '@/utils/dates';

type Format = '9:16' | '4:5' | '1:1';
const RATIO: Record<Format, number> = { '9:16': 16 / 9, '4:5': 5 / 4, '1:1': 1 };
const BGS = [colors.butter, colors.lilacSoft, colors.successSoft, colors.pink];

export default function Studio() {
  const db = useDb();
  const { level } = usePlayer();
  const [format, setFormat] = useState<Format>('9:16');
  const [bg, setBg] = useState(BGS[0]);

  const totalM = db.activities.filter((a) => a.status === 'aprovada').reduce((s, a) => s + a.distanceM, 0);
  const latest = [...db.inventory].sort((a, b) => b.acquiredAt.localeCompare(a.acquiredAt)).find((u) => u.acquisition !== 'inicial');
  const item = latest ? itemById(latest.itemId) : itemById(db.avatar.equipped.calcado);
  const width = 300;
  const height = Math.round(width * RATIO[format]);
  const avatarSize = Math.min(height - 190, 330);

  async function share() {
    try {
      await Share.share({ message: `Já são ${formatKm(totalM)} km e nível ${level.level} no [NOME DO APP]. Olha meu look!` });
    } catch {
      // compartilhamento indisponível (ex.: navegador sem suporte)
    }
  }

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Studio</H1>
        <Button small variant="light" label="Fechar" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </Row>
      <Segmented options={[{ value: '9:16', label: 'Story 9:16' }, { value: '4:5', label: 'Feed 4:5' }, { value: '1:1', label: '1:1' }]} value={format} onChange={setFormat} />

      <View style={[st.card, { width, height, backgroundColor: bg }]}>
        <View style={st.ring} />
        <View style={st.ball} />
        <Text style={st.kicker}>Já percorri</Text>
        <Text style={st.big} numberOfLines={1} adjustsFontSizeToFit>
          {formatKm(totalM)} KM
        </Text>
        <View style={{ position: 'absolute', bottom: 80, alignSelf: 'center', width: Math.min(width, avatarSize), height: avatarSize }}>
          <PlayerAvatar3D pedestal={null} angle={-0.3} />
        </View>
        <View style={st.footer}>
          {item && (
            <View style={st.thumb}>
              <Peca item={item} size={40} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: '#FFFFFF' }}>@{db.profile.username} · Nv {level.level}</Text>
            {item && <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: '#FFFFFF', opacity: 0.85 }}>{latest ? 'Desbloqueou' : 'Usando'} {item.name}</Text>}
          </View>
          <Text style={st.brand}>[NOME{'\n'}DO APP]</Text>
        </View>
      </View>

      <Row style={{ justifyContent: 'center' }}>
        {BGS.map((c) => (
          <Button key={c} small variant="light" label=" " onPress={() => setBg(c)} style={{ width: 44, backgroundColor: c, borderWidth: bg === c ? 3 : 0, borderColor: colors.primary }} />
        ))}
      </Row>
      <Button label="Compartilhar" onPress={share} />
      <Body muted style={{ fontSize: 12, textAlign: 'center' }}>O card não mostra seu trajeto nem sua localização.</Body>
    </Screen>
  );
}

const st = StyleSheet.create({
  card: { alignSelf: 'center', borderRadius: 24, overflow: 'hidden', padding: 20 },
  ring: { position: 'absolute', right: -80, top: '30%', width: 260, height: 260, borderRadius: 130, borderWidth: 42, borderColor: colors.peach },
  ball: { position: 'absolute', left: 24, top: '55%', width: 46, height: 46, borderRadius: 23, backgroundColor: colors.mint },
  kicker: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: colors.ink },
  big: { fontFamily: fonts.display, fontSize: 64, lineHeight: 70, letterSpacing: -2, color: colors.ink },
  footer: { position: 'absolute', left: 14, right: 14, bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 18, backgroundColor: colors.ink },
  thumb: { width: 46, height: 46, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  brand: { fontFamily: fonts.display, fontSize: 11, lineHeight: 12, color: '#FFFFFF', textAlign: 'right' },
});
