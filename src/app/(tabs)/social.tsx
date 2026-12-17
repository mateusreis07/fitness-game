// Social: stories (novidades das últimas 24 h de quem você segue), feed "Seguindo" e "Descobrir",
// publicar look e encontrar pessoas.
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Body, Button, Card, H1, Row, Screen, Segmented } from '@/components/ui';
import { PostCard } from '@/modules/social/PostCard';
import { Rosto } from '@/modules/social/Rosto';
import { usandoNuvem } from '@/services/backend';
import { useDb } from '@/hooks/useDerived';
import { useAuth } from '@/stores/auth';
import { useSocial } from '@/stores/social';
import { colors, fonts } from '@/theme';
import type { AvatarAppearance } from '@/types';

export default function Social() {
  if (!usandoNuvem) {
    return (
      <Screen>
        <H1>Social</H1>
        <Card>
          <Body>O Social precisa da conta na nuvem (seguir, curtir e comentar com outras pessoas).</Body>
        </Card>
      </Screen>
    );
  }
  return <SocialNuvem />;
}

function SocialNuvem() {
  const eu = useAuth((s) => s.session?.user.id);
  const db = useDb();
  const { modo, feed, novidades, vistos, carregando, erro, setModo, carregar } = useSocial();
  const lista = feed[modo];

  useFocusEffect(
    useCallback(() => {
      void useSocial.getState().carregar();
    }, []),
  );

  const minhas = novidades.find((n) => n.perfil.userId === eu);
  const outras = novidades.filter((n) => n.perfil.userId !== eu);

  return (
    <Screen refreshing={carregando && lista.length > 0} onRefresh={() => void carregar()}>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Social</H1>
        <Row gap={8}>
          <Button small variant="light" label="Pessoas" onPress={() => router.push('/pessoas')} />
          <Button small label="Studio" onPress={() => router.push('/studio')} />
        </Row>
      </Row>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingRight: 28 }} style={{ marginHorizontal: -20, paddingHorizontal: 20, flexGrow: 0 }}>
        <Bolha
          nome="Você"
          avatar={db.avatar}
          anel={minhas ? (minhas.posts.every((p) => vistos.includes(p.id)) ? 'visto' : 'novo') : 'nenhum'}
          extra={!minhas}
          onPress={() => (minhas ? router.push({ pathname: '/novidades/[username]', params: { username: minhas.perfil.username } }) : router.push('/publicar'))}
        />
        {outras.map((n) => (
          <Bolha
            key={n.perfil.userId}
            nome={n.perfil.username}
            avatar={n.perfil.avatar}
            anel={n.posts.every((p) => vistos.includes(p.id)) ? 'visto' : 'novo'}
            onPress={() => router.push({ pathname: '/novidades/[username]', params: { username: n.perfil.username } })}
          />
        ))}
        {outras.length === 0 && (
          <Pressable style={{ alignItems: 'center', gap: 4, width: 72 }} onPress={() => router.push('/pessoas')} accessibilityRole="button" accessibilityLabel="Encontrar pessoas para seguir">
            <View style={[st.anel, { borderColor: colors.line, borderStyle: 'dashed' }]}>
              <Text style={{ fontSize: 22, color: colors.muted }}>+</Text>
            </View>
            <Text style={st.nome} numberOfLines={1}>Seguir</Text>
          </Pressable>
        )}
      </ScrollView>

      <Segmented
        options={[
          { value: 'seguindo', label: 'Seguindo' },
          { value: 'descobrir', label: 'Descobrir' },
        ]}
        value={modo}
        onChange={setModo}
      />

      <Button variant="light" label="Publicar meu look" onPress={() => router.push('/publicar')} />

      {erro && (
        <Card style={{ gap: 8 }}>
          <Body style={{ color: colors.danger }}>{erro}</Body>
          <Button small variant="light" label="Tentar de novo" onPress={() => void carregar()} />
        </Card>
      )}

      {!erro && lista.length === 0 && !carregando && (
        <Card style={{ gap: 10, alignItems: 'center' }}>
          <Body muted style={{ textAlign: 'center' }}>
            {modo === 'seguindo' ? 'Você ainda não segue ninguém. Encontre pessoas para ver os looks e conquistas delas aqui.' : 'Ainda não há posts por aqui.'}
          </Body>
          {modo === 'seguindo' && <Button small label="Encontrar pessoas" onPress={() => router.push('/pessoas')} />}
        </Card>
      )}
      {lista.length === 0 && carregando && <Body muted style={{ textAlign: 'center' }}>Carregando…</Body>}

      {lista.map((p) => (
        <PostCard key={p.id} post={p} souEu={p.userId === eu} />
      ))}
    </Screen>
  );
}

function Bolha({ nome, avatar, anel, extra, onPress }: { nome: string; avatar?: AvatarAppearance; anel: 'novo' | 'visto' | 'nenhum'; extra?: boolean; onPress: () => void }) {
  const cor = anel === 'novo' ? colors.primary : anel === 'visto' ? colors.line : 'transparent';
  return (
    <Pressable
      style={{ alignItems: 'center', gap: 4, width: 72 }}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={anel === 'nenhum' ? 'Publicar meu look' : `Novidades de ${nome}`}>
      <View style={[st.anel, { borderColor: cor }]}>
        <Rosto avatar={avatar} tamanho={56} />
        {extra && (
          <View style={st.mais}>
            <Text style={{ color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 14, lineHeight: 16 }}>+</Text>
          </View>
        )}
      </View>
      <Text style={st.nome} numberOfLines={1}>{nome}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  anel: { width: 66, height: 66, borderRadius: 33, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  nome: { fontFamily: fonts.regular, fontSize: 11, color: colors.ink, maxWidth: 72 },
  mais: {
    position: 'absolute', right: -3, bottom: -3, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary,
    borderWidth: 2, borderColor: colors.ground, alignItems: 'center', justifyContent: 'center',
  },
});
