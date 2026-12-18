// Encontrar pessoas: busca por nome de usuário ou nome e sugestões de perfis públicos.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { Body, Button, H1, Row, Screen } from '@/components/ui';
import { LinhaPessoa } from '@/modules/social/LinhaPessoa';
import * as social from '@/services/social';
import type { PerfilPublico } from '@/services/social';
import { useSocial } from '@/stores/social';
import { colors, fonts, radius } from '@/theme';
import { avisar } from '@/utils/avisar';

export default function Pessoas() {
  const [texto, setTexto] = useState('');
  const [lista, setLista] = useState<PerfilPublico[] | null>(null);
  const fechar = () => (router.canGoBack() ? router.back() : router.replace('/social'));

  useEffect(() => {
    void useSocial.getState().garantirSigo();
  }, []);

  useEffect(() => {
    let vivo = true;
    const t = setTimeout(() => {
      social
        .pessoas(texto)
        .then((r) => vivo && setLista(r))
        .catch((e: Error) => vivo && (avisar(e.message), setLista([])));
    }, texto ? 300 : 0);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [texto]);

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Pessoas</H1>
        <Button small variant="light" label="Fechar" onPress={fechar} />
      </Row>
      <TextInput
        value={texto}
        onChangeText={setTexto}
        placeholder="Buscar por nome ou @usuário"
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        autoCorrect={false}
        style={st.busca}
        accessibilityLabel="Buscar pessoas"
      />
      <Text style={st.secao}>{texto.trim() ? 'Resultados' : 'Sugestões para seguir'}</Text>
      {lista === null && <Body muted>Carregando…</Body>}
      {lista?.length === 0 && <Body muted>{texto.trim() ? 'Ninguém encontrado.' : 'Você já segue todo mundo por aqui. 🎉'}</Body>}
      {lista?.map((p) => (
        <LinhaPessoa
          key={p.userId}
          p={p}
          aoMudarSeguidores={(d) => setLista((l) => l?.map((x) => (x.userId === p.userId ? { ...x, seguidores: Math.max(0, x.seguidores + d) } : x)) ?? l)}
        />
      ))}
    </Screen>
  );
}

const st = StyleSheet.create({
  busca: {
    minHeight: 50, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.card,
    paddingHorizontal: 16, fontFamily: fonts.regular, fontSize: 16, color: colors.ink,
  },
  secao: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
});
