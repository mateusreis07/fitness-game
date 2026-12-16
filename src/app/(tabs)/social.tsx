import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, Button, Card, H1, Icon, Row, Screen } from '@/components/ui';
import { useDb } from '@/hooks/useDerived';
import { Personagem } from '@/modules/avatar/Personagem';
import { useGame } from '@/stores/game';
import { colors, fonts, radius } from '@/theme';
import { relativeTime } from '@/utils/dates';

const FOLLOWING = [
  { name: 'kai.run', color: '#8FE3CF', fresh: true },
  { name: 'bia.walks', color: '#FFB38A', fresh: true },
  { name: 'theo', color: '#9CC9FF', fresh: false },
  { name: 'mari.k', color: '#FFD25E', fresh: false },
  { name: 'jo.pace', color: '#C9B8F5', fresh: false },
];

const AVATAR_COLORS = ['#FFB38A', '#8FE3CF', '#9CC9FF', '#FFD25E', '#C9B8F5'];
const colorFor = (name: string) => AVATAR_COLORS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % AVATAR_COLORS.length];

export default function Social() {
  const db = useDb();
  const toggleLike = useGame((s) => s.toggleLike);
  const publishLook = useGame((s) => s.publishLook);

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Social</H1>
        <Button small label="Abrir Studio" onPress={() => router.push('/studio')} />
      </Row>

      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        {FOLLOWING.map((f) => (
          <View key={f.name} style={{ alignItems: 'center', gap: 4 }}>
            <View style={[st.story, { backgroundColor: f.color, borderColor: f.fresh ? colors.primary : colors.line }]} />
            <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: colors.ink }}>{f.name}</Text>
          </View>
        ))}
      </Row>

      <Button variant="light" label="Publicar meu look" onPress={() => publishLook('Meu look de hoje.')} />

      {db.posts.map((p) => {
        const liked = db.likedPostIds.includes(p.id);
        const mine = p.author === db.profile.username;
        return (
          <Card key={p.id} style={{ borderRadius: radius.lg, padding: 12, gap: 10 }}>
            <Row gap={10}>
              <View style={[st.author, { backgroundColor: mine ? colors.lilac : colorFor(p.author) }]} />
              <View style={{ flex: 1 }}>
                <Text style={st.strong}>{mine ? 'Você' : p.author}</Text>
                <Body muted style={{ fontSize: 12, lineHeight: 16 }}>Nível {p.authorLevel} · {relativeTime(p.createdAt)}</Body>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Mais opções: denunciar ou bloquear" style={st.more}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.ink }}>···</Text>
              </Pressable>
            </Row>
            {p.look ? (
              <View style={st.lookBox}>
                <View style={st.lookBlob} />
                <View style={{ position: 'absolute', bottom: 12, alignSelf: 'center' }}>
                  <Personagem size={226} base={p.look.base} jacket={p.look.jacket} pants={p.look.pants} shoe={p.look.shoe} accent={p.look.accent} hair={p.look.hair} accessory={p.look.accessory} />
                </View>
                {p.tag && (
                  <View style={st.tag}>
                    <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: '#FFFFFF' }}>{p.tag}</Text>
                  </View>
                )}
              </View>
            ) : (
              p.tag && (
                <View style={st.achievement}>
                  <Text style={{ fontFamily: fonts.display, fontSize: 15, color: colors.success }}>{p.tag}</Text>
                </View>
              )
            )}
            <Body>{p.text}</Body>
            <Row gap={4}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: liked }}
                accessibilityLabel={liked ? 'Descurtir' : 'Curtir'}
                onPress={() => toggleLike(p.id)}
                style={[st.action, liked && { backgroundColor: colors.dangerSoft }]}>
                <Icon name="heart" size={18} color={colors.heart} fill={liked ? colors.heart : 'none'} />
                <Text style={st.actionText}>{p.likes}</Text>
              </Pressable>
              <View style={st.action}>
                <Icon name="comment" size={18} />
                <Text style={st.actionText}>{p.comments}</Text>
              </View>
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}

const st = StyleSheet.create({
  story: { width: 56, height: 56, borderRadius: 28, borderWidth: 3 },
  author: { width: 36, height: 36, borderRadius: 18 },
  strong: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  more: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  lookBox: { height: 250, borderRadius: 22, backgroundColor: colors.peachSoft, overflow: 'hidden' },
  lookBlob: { position: 'absolute', left: -30, top: -30, width: 130, height: 130, borderRadius: 65, backgroundColor: colors.pink },
  tag: { position: 'absolute', left: 12, bottom: 12, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.ink, borderRadius: radius.pill },
  achievement: { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, backgroundColor: colors.successSoft },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: radius.pill },
  actionText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
});
