import { Link, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, Card, CoinPill, H1, H2, Icon, ProgressBar, Row, Screen } from '@/components/ui';
import { useDb, useMissions, usePlayer } from '@/hooks/useDerived';
import { PlayerAvatar3D } from '@/modules/avatar/PlayerAvatar3D';
import { Peca } from '@/modules/avatar/Peca';
import { HabitosCard } from '@/modules/habits/HabitosCard';
import { COLLECTIONS, ITEMS, itemById } from '@/modules/catalog/data';
import type { MissionView } from '@/modules/missions/progress';
import { colors, fonts, radius } from '@/theme';
import { formatKm } from '@/utils/dates';

/** Esforço restante aproximado em metros, para escolher a recompensa mais próxima. */
function effort(m: MissionView): number {
  const left = Math.max(0, m.mission.target - m.progress);
  if (m.mission.metric === 'distancia') return left;
  return left * 2000; // uma atividade ou peça ≈ 2 km de esforço
}

export default function Inicio() {
  const db = useDb();
  const { coins, level } = usePlayer();
  const missions = useMissions();

  // Próxima recompensa: item de missão ainda não resgatada mais perto de ser concluída.
  const nextReward = missions
    .filter((m) => !m.claimed && m.mission.reward.itemId && !db.inventory.some((u) => u.itemId === m.mission.reward.itemId))
    .sort((a, b) => effort(a) - effort(b) || b.ratio - a.ratio)[0];
  const nextItem = nextReward ? itemById(nextReward.mission.reward.itemId!) : undefined;
  const remaining = nextReward ? nextReward.mission.target - nextReward.progress : 0;
  const remainingText = !nextReward
    ? ''
    : nextReward.mission.metric === 'distancia'
      ? `faltam ${formatKm(remaining)} km`
      : nextReward.mission.metric === 'atividades'
        ? `falta${remaining > 1 ? 'm' : ''} ${remaining} atividade${remaining > 1 ? 's' : ''}`
        : `falta${remaining > 1 ? 'm' : ''} ${remaining} peça${remaining > 1 ? 's' : ''}`;

  const active = missions.filter((m) => !m.claimed && (m.mission.type === 'diaria' || m.mission.type === 'semanal')).slice(0, 3);

  const featured = COLLECTIONS.find((c) => c.endsAt) ?? COLLECTIONS[0];
  const featuredItems = ITEMS.filter((i) => i.collectionId === featured.id);
  const owned = featuredItems.filter((i) => db.inventory.some((u) => u.itemId === i.id)).length;
  const totalKm = db.activities.filter((a) => a.status === 'aprovada').reduce((s, a) => s + a.distanceM, 0);

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="link" accessibilityLabel="Abrir meu perfil" onPress={() => router.push('/perfil')} style={{ flexShrink: 1 }}>
          <Body muted style={{ fontSize: 13 }}>Bom te ver de volta · ver perfil</Body>
          <H1>Oi, {db.profile.displayName}</H1>
        </Pressable>
        <Row>
          <CoinPill value={coins} />
          <View style={st.level}>
            <Text style={st.levelText}>Nv {level.level}</Text>
          </View>
        </Row>
      </Row>

      <View style={st.hero}>
        <View style={st.ring} />
        <View style={st.ball} />
        <View style={StyleSheet.absoluteFill}>
          <PlayerAvatar3D pedestal="#CDBBF5" />
        </View>
        <View style={st.heroChip}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.ink }}>{formatKm(totalKm)} km no total</Text>
        </View>
        <Link href="/avatar" asChild>
          <Pressable style={st.heroBtn} accessibilityRole="button">
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: '#FFFFFF' }}>Trocar look</Text>
          </Pressable>
        </Link>
      </View>

      <HabitosCard />

      <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <View style={st.rewardThumb}>{nextItem ? <Peca item={nextItem} size={48} /> : <Icon name="grid" />}</View>
        <View style={{ flex: 1, gap: 6 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={st.strong}>Nível {level.level}</Text>
            <Body muted style={{ fontSize: 13 }}>{level.current} / {level.needed} XP</Body>
          </Row>
          <ProgressBar ratio={level.current / level.needed} height={10} />
          <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
            {nextItem ? (
              <>
                Próxima recompensa: <Text style={{ fontFamily: fonts.bold, color: colors.ink }}>{nextItem.name}</Text> · {remainingText}
              </>
            ) : (
              'Você já conquistou todas as recompensas de missão disponíveis.'
            )}
          </Body>
        </View>
      </Card>

      <Row style={{ justifyContent: 'space-between' }}>
        <H2>Missões em andamento</H2>
        <Link href="/colecoes?aba=missoes" style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.primaryInk }}>
          Ver todas
        </Link>
      </Row>
      <View style={{ gap: 8, marginTop: -6 }}>
        {active.length === 0 && <Body muted>Missões do dia e da semana concluídas. Descansar também conta.</Body>}
        {active.map((m, i) => (
          <Card key={m.mission.id} style={{ gap: 8, paddingVertical: 12 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={st.missionName}>{m.mission.name}</Text>
              <Body muted style={{ fontSize: 13 }}>
                {m.mission.metric === 'distancia'
                  ? `${formatKm(m.progress)} / ${formatKm(m.mission.target)} km`
                  : `${m.progress} / ${m.mission.target}`}
              </Body>
            </Row>
            <ProgressBar ratio={m.ratio} color={[colors.mintDeep, colors.coral, colors.primary][i % 3]} />
          </Card>
        ))}
      </View>

      <Pressable
        accessibilityRole="link"
        onPress={() => router.push('/colecoes')}
        style={[st.featured, { backgroundColor: featured.color }]}>
        <Row gap={0}>
          {featuredItems.slice(0, 3).map((it, i) => (
            <View key={it.id} style={[st.dot, { backgroundColor: it.color, marginLeft: i ? -10 : 0, borderColor: featured.color }]} />
          ))}
        </Row>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: featured.ink }}>Coleção em destaque</Text>
          <Text style={st.strong}>
            {featured.name} · {owned} de {featuredItems.length} peças
          </Text>
        </View>
        <Icon name="chevron" size={20} />
      </Pressable>
    </Screen>
  );
}

const st = StyleSheet.create({
  level: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.ink, borderRadius: radius.pill },
  levelText: { fontFamily: fonts.bold, fontSize: 14, color: '#FFFFFF' },
  hero: { height: 290, borderRadius: 32, backgroundColor: colors.lilacSoft, overflow: 'hidden' },
  ring: { position: 'absolute', left: -40, bottom: -70, width: 200, height: 200, borderRadius: 100, borderWidth: 34, borderColor: colors.peach },
  ball: { position: 'absolute', right: 26, top: 26, width: 44, height: 44, borderRadius: 22, backgroundColor: colors.mint },
  pedestal: { position: 'absolute', alignSelf: 'center', bottom: 14, width: 180, height: 34, borderRadius: 90, backgroundColor: '#CDBBF5' },
  heroAvatar: { position: 'absolute', bottom: 22, alignSelf: 'center' },
  heroChip: { position: 'absolute', left: 14, top: 14, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.card, borderRadius: radius.pill },
  heroBtn: { position: 'absolute', right: 14, bottom: 14, minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: colors.ink, borderRadius: radius.pill },
  rewardThumb: { width: 56, height: 56, borderRadius: 16, backgroundColor: '#FFF1E8', alignItems: 'center', justifyContent: 'center' },
  strong: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  missionName: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink, flexShrink: 1 },
  featured: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md },
  dot: { width: 34, height: 34, borderRadius: 17, borderWidth: 2 },
});
