// Pessoas que você bloqueou. Elas não veem seus posts nem você os delas; desbloquear não volta a seguir.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Body, Button, Card, H1, Row, Screen } from '@/components/ui';
import { Rosto } from '@/modules/social/Rosto';
import * as social from '@/services/social';
import type { Bloqueado } from '@/services/social';
import { useSocial } from '@/stores/social';
import { colors, fonts } from '@/theme';
import { avisar, confirmar } from '@/utils/avisar';

export default function Bloqueados() {
  const [lista, setLista] = useState<Bloqueado[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const fechar = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));

  useEffect(() => {
    let vivo = true;
    social
      .bloqueados()
      .then((l) => vivo && setLista(l))
      .catch((e: Error) => vivo && setErro(e.message));
    return () => {
      vivo = false;
    };
  }, []);

  const desbloquear = (b: Bloqueado) =>
    confirmar(`Desbloquear @${b.username}? Vocês voltam a ver os posts um do outro (se o perfil permitir), mas ninguém volta a seguir automaticamente.`, 'Desbloquear', () =>
      void social
        .bloquear(b.username, false)
        .then(() => {
          setLista((l) => l?.filter((x) => x.username !== b.username) ?? l);
          void useSocial.getState().carregar();
        })
        .catch((e: Error) => avisar(e.message)),
    );

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Bloqueados</H1>
        <Button small variant="light" label="Fechar" onPress={fechar} />
      </Row>
      <Body muted>Quem está aqui não vê seus posts, stories e comentários, e você também não vê os dessas pessoas.</Body>
      {erro && <Body muted>{erro}</Body>}
      {!erro && lista === null && <Body muted>Carregando…</Body>}
      {lista?.length === 0 && <Body muted>Você não bloqueou ninguém.</Body>}
      {lista?.map((b) => (
        <Card key={b.username} style={{ padding: 12 }}>
          <Row gap={12}>
            <Rosto avatar={b.avatar} tamanho={48} />
            <View style={{ flex: 1 }}>
              <Text style={st.nome} numberOfLines={1}>{b.displayName}</Text>
              <Body muted style={{ fontSize: 12, lineHeight: 16 }}>@{b.username}</Body>
            </View>
            <Button small variant="light" label="Desbloquear" onPress={() => desbloquear(b)} />
          </Row>
        </Card>
      ))}
    </Screen>
  );
}

const st = StyleSheet.create({
  nome: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
});
