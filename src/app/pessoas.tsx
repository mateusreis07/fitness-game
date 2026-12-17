// Encontrar pessoas: busca por nome de usuário ou nome e sugestões de perfis públicos.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Body, Button, Card, H1, Row, Screen } from '@/components/ui';
import { Rosto } from '@/modules/social/Rosto';
import * as social from '@/services/social';
import type { PerfilPublico } from '@/services/social';
import { useSocial } from '@/stores/social';
import { colors, fonts, radius } from '@/theme';
import { avisar } from '@/utils/avisar';

export default function Pessoas() {
  const { sigo, seguir } = useSocial();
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
      {lista?.map((p) => {
        const segue = sigo.includes(p.userId);
        return (
          <Card key={p.userId} style={{ padding: 12 }}>
            <Row gap={12}>
              <Pressable onPress={() => router.push({ pathname: '/u/[username]', params: { username: p.username } })} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel={`Perfil de ${p.username}`}>
                <Row gap={12}>
                  <Rosto avatar={p.avatar} tamanho={48} />
                  <View style={{ flex: 1 }}>
                    <Text style={st.nome} numberOfLines={1}>{p.displayName}</Text>
                    <Body muted style={{ fontSize: 12, lineHeight: 16 }} >
                      @{p.username} · Nível {p.nivel} · {p.seguidores} {p.seguidores === 1 ? 'seguidor' : 'seguidores'}
                    </Body>
                  </View>
                </Row>
              </Pressable>
              <Button
                small
                variant={segue ? 'light' : 'dark'}
                label={segue ? 'Seguindo' : 'Seguir'}
                onPress={() => {
                  const ajuste = (d: number) => setLista((l) => l?.map((x) => (x.userId === p.userId ? { ...x, seguidores: Math.max(0, x.seguidores + d) } : x)) ?? l);
                  ajuste(segue ? -1 : 1);
                  void seguir(p.username, p.userId, !segue).catch((e: Error) => (ajuste(segue ? 1 : -1), avisar(e.message)));
                }}
              />
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}

const st = StyleSheet.create({
  busca: {
    minHeight: 50, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.card,
    paddingHorizontal: 16, fontFamily: fonts.regular, fontSize: 16, color: colors.ink,
  },
  secao: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  nome: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
});
