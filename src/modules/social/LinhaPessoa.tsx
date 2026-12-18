// Uma pessoa numa lista (Pessoas, seguidores, seguindo): rosto, nome, nível e botão Seguir.
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, Button, Card, Row } from '@/components/ui';
import { Rosto } from '@/modules/social/Rosto';
import type { PerfilPublico } from '@/services/social';
import { useAuth } from '@/stores/auth';
import { useSocial } from '@/stores/social';
import { colors, fonts } from '@/theme';
import { avisar } from '@/utils/avisar';

export function LinhaPessoa({ p, aoMudarSeguidores }: { p: PerfilPublico; aoMudarSeguidores?: (delta: number) => void }) {
  const { sigo, seguir } = useSocial();
  const eu = useAuth((s) => s.session?.user.id);
  const segue = sigo.includes(p.userId);
  const souEu = p.userId === eu;
  return (
    <Card style={{ padding: 12 }}>
      <Row gap={12}>
        <Pressable
          onPress={() => (souEu ? router.push('/perfil') : router.push({ pathname: '/u/[username]', params: { username: p.username } }))}
          style={{ flex: 1 }}
          accessibilityRole="button"
          accessibilityLabel={`Perfil de ${p.username}`}>
          <Row gap={12}>
            <Rosto avatar={p.avatar} tamanho={48} />
            <View style={{ flex: 1 }}>
              <Text style={st.nome} numberOfLines={1}>{souEu ? `${p.displayName} (você)` : p.displayName}</Text>
              <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
                @{p.username} · Nível {p.nivel} · {p.seguidores} {p.seguidores === 1 ? 'seguidor' : 'seguidores'}
              </Body>
            </View>
          </Row>
        </Pressable>
        {!souEu && (
          <Button
            small
            variant={segue ? 'light' : 'dark'}
            label={segue ? 'Seguindo' : 'Seguir'}
            onPress={() => {
              aoMudarSeguidores?.(segue ? -1 : 1);
              void seguir(p.username, p.userId, !segue).catch((e: Error) => (aoMudarSeguidores?.(segue ? 1 : -1), avisar(e.message)));
            }}
          />
        )}
      </Row>
    </Card>
  );
}

const st = StyleSheet.create({
  nome: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
});

/** Número com legenda (posts, seguidores, seguindo); com onPress vira botão. */
export function Contador({ n, label, onPress }: { n: number; label: string; onPress?: () => void }) {
  const conteudo = (
    <>
      <Text style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink }}>{n}</Text>
      <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: colors.muted }}>{label}</Text>
    </>
  );
  if (!onPress) return <View style={{ alignItems: 'center' }}>{conteudo}</View>;
  return (
    <Pressable onPress={onPress} style={{ alignItems: 'center', paddingHorizontal: 6 }} accessibilityRole="button" accessibilityLabel={`${n} ${label}`} hitSlop={8}>
      {conteudo}
    </Pressable>
  );
}

/** Abre a lista de seguidores/seguindo de alguém. */
export const abrirConexoes = (p: { userId: string; username: string }, tipo: 'seguidores' | 'seguindo') =>
  router.push({ pathname: '/conexoes', params: { userId: p.userId, username: p.username, tipo } });
