// Cartão de post do Social: autor (abre o perfil), look ou conquista, texto, curtir, comentar e menu.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, Card, Icon, Row } from '@/components/ui';
import { Personagem } from '@/modules/avatar/Personagem';
import type { PostSocial } from '@/services/social';
import { useSocial } from '@/stores/social';
import { colors, fonts, radius } from '@/theme';
import { avisar } from '@/utils/avisar';
import { relativeTime } from '@/utils/dates';
import { MenuPost } from './MenuPost';
import { propsDoLook, Rosto } from './Rosto';

export function PostCard({ post, souEu, detalhe, aoApagar }: { post: PostSocial; souEu: boolean; detalhe?: boolean; aoApagar?: () => void }) {
  const curtir = useSocial((s) => s.curtir);
  const [menu, setMenu] = useState(false);
  const abrirPerfil = () => router.push({ pathname: '/u/[username]', params: { username: post.author } });
  const abrirPost = () => !detalhe && router.push({ pathname: '/post/[id]', params: { id: post.id } });

  return (
    <Card style={{ borderRadius: radius.lg, padding: 12, gap: 10 }}>
      <Row gap={10}>
        <Pressable onPress={abrirPerfil} accessibilityRole="button" accessibilityLabel={`Perfil de ${post.author}`} hitSlop={4}>
          <Rosto avatar={post.avatar} look={post.look ? propsDoLook(post.look) : undefined} tamanho={38} />
        </Pressable>
        <Pressable style={{ flex: 1 }} onPress={abrirPerfil} accessibilityRole="button">
          <Text style={st.strong}>{souEu ? 'Você' : post.author}</Text>
          <Body muted style={{ fontSize: 12, lineHeight: 16 }}>Nível {post.authorLevel} · {relativeTime(post.createdAt)}</Body>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Mais opções do post" style={st.more} onPress={() => setMenu(true)} hitSlop={4}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.ink }}>···</Text>
        </Pressable>
      </Row>

      <Pressable onPress={abrirPost} disabled={detalhe} accessibilityLabel={detalhe ? undefined : 'Abrir post e comentários'}>
        {post.look ? (
          <View style={st.lookBox}>
            <View style={st.lookBlob} />
            <View style={{ position: 'absolute', bottom: 12, alignSelf: 'center' }}>
              <Personagem size={226} {...propsDoLook(post.look)} />
            </View>
            {post.tag && (
              <View style={st.tag}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: '#FFFFFF' }}>{post.tag}</Text>
              </View>
            )}
          </View>
        ) : (
          post.tag && (
            <View style={st.achievement}>
              <Text style={{ fontFamily: fonts.display, fontSize: 15, color: colors.success }}>🏅 {post.tag}</Text>
            </View>
          )
        )}
        <Body style={{ marginTop: post.look || post.tag ? 10 : 0 }}>{post.text}</Body>
      </Pressable>

      <Row gap={4}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: post.curtido }}
          accessibilityLabel={post.curtido ? 'Descurtir' : 'Curtir'}
          onPress={() => void curtir(post).catch((e: Error) => avisar(e.message))}
          style={[st.action, post.curtido && { backgroundColor: colors.dangerSoft }]}>
          <Icon name="heart" size={18} color={colors.heart} fill={post.curtido ? colors.heart : 'none'} />
          <Text style={st.actionText}>{post.likes}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${post.comments} ${post.comments === 1 ? 'comentário' : 'comentários'}`} onPress={abrirPost} disabled={detalhe} style={st.action}>
          <Icon name="comment" size={18} />
          <Text style={st.actionText}>{post.comments}</Text>
        </Pressable>
      </Row>

      <MenuPost post={post} souEu={souEu} aberto={menu} fechar={() => setMenu(false)} aoApagar={aoApagar} />
    </Card>
  );
}

const st = StyleSheet.create({
  strong: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  more: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  lookBox: { height: 250, borderRadius: 22, backgroundColor: colors.peachSoft, overflow: 'hidden' },
  lookBlob: { position: 'absolute', left: -30, top: -30, width: 130, height: 130, borderRadius: 65, backgroundColor: colors.pink },
  tag: { position: 'absolute', left: 12, bottom: 12, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.ink, borderRadius: radius.pill },
  achievement: { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, backgroundColor: colors.successSoft },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: radius.pill },
  actionText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
});
