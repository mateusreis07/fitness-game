// Publicar o look atual no Social, com uma legenda. Aparece no feed e nos stories por 24 h.
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Body, Button, Card, Chip, H1, Row, Screen } from '@/components/ui';
import { useDb } from '@/hooks/useDerived';
import { Personagem } from '@/modules/avatar/Personagem';
import { propsDoAvatar } from '@/modules/social/Rosto';
import { useGame } from '@/stores/game';
import { useSocial } from '@/stores/social';
import { colors, fonts, radius } from '@/theme';
import { avisar } from '@/utils/avisar';

const MAX = 280;
const SUGESTOES = ['Look do treino de hoje.', 'Estreando peça nova!', 'Bora caminhar?'];

export default function Publicar() {
  const db = useDb();
  const publishLook = useGame((s) => s.publishLook);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const fechar = () => (router.canGoBack() ? router.back() : router.replace('/social'));

  async function publicar() {
    const t = texto.trim();
    if (!t || enviando) return;
    setEnviando(true);
    try {
      await publishLook(t);
      void useSocial.getState().carregar();
      fechar();
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'Não foi possível publicar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Publicar look</H1>
        <Button small variant="light" label="Cancelar" onPress={fechar} />
      </Row>
      <Card style={{ alignItems: 'center', paddingTop: 0, overflow: 'hidden' }}>
        <View style={st.palco}>
          <Personagem size={230} {...propsDoAvatar(db.avatar)} />
        </View>
        <Body muted style={{ fontSize: 12, marginTop: 8 }}>Seu look atual. Para trocar, vá em Avatar antes de publicar.</Body>
      </Card>
      <Card style={{ gap: 8 }}>
        <TextInput
          value={texto}
          onChangeText={(t) => setTexto(t.slice(0, MAX))}
          placeholder="Escreva uma legenda…"
          placeholderTextColor={colors.muted}
          multiline
          style={st.input}
          accessibilityLabel="Legenda"
        />
        <Text style={st.contador}>{texto.length}/{MAX}</Text>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {SUGESTOES.map((s) => (
            <Chip key={s} label={s} on={texto === s} onPress={() => setTexto(s)} />
          ))}
        </Row>
      </Card>
      <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
        {db.profile.visibility === 'publico' ? 'Perfil público: qualquer pessoa pode ver.' : 'Perfil privado: só quem segue você vê.'} Fica nos stories por 24 horas. Trajetos de GPS nunca aparecem.
      </Body>
      <Button label={enviando ? 'Publicando…' : 'Publicar'} disabled={!texto.trim() || enviando} onPress={() => void publicar()} />
    </Screen>
  );
}

const st = StyleSheet.create({
  palco: { alignSelf: 'stretch', height: 250, alignItems: 'center', justifyContent: 'flex-end', backgroundColor: colors.peachSoft, paddingBottom: 8, borderRadius: radius.lg },
  input: { minHeight: 70, fontFamily: fonts.regular, fontSize: 16, color: colors.ink, padding: 0, textAlignVertical: 'top' },
  contador: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, alignSelf: 'flex-end' },
});
