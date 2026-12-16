import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, CoinPill, H1, H2, ProgressBar, RarityBadge, Row, Screen, Segmented } from '@/components/ui';
import { useDb, useMissions, usePlayer } from '@/hooks/useDerived';
import { Peca } from '@/modules/avatar/Peca';
import { COLLECTIONS, ITEMS, missionById } from '@/modules/catalog/data';
import { useGame } from '@/stores/game';
import { colors, fonts, radius } from '@/theme';
import type { Item } from '@/types';
import { formatKm } from '@/utils/dates';

type Tab = 'colecoes' | 'loja' | 'missoes';

function unlockHint(it: Item): string {
  switch (it.unlock.type) {
    case 'loja':
      return `${it.unlock.price} moedas na loja`;
    case 'missao':
      return `Missão: ${missionById(it.unlock.missionId)?.name ?? ''}`;
    case 'nivel':
      return `Chegue ao nível ${it.unlock.level}`;
    default:
      return 'Item inicial';
  }
}

function daysLeft(iso: string): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}

export default function Colecoes() {
  const params = useLocalSearchParams<{ aba?: string }>();
  const fromParam = (a?: string): Tab | null => (a === 'missoes' || a === 'loja' ? a : null);
  const [tab, setTab] = useState<Tab>(fromParam(params.aba) ?? 'colecoes');
  // Link "Ver todas" da tela inicial abre direto na aba de missões.
  const [lastAba, setLastAba] = useState(params.aba);
  if (params.aba !== lastAba) {
    setLastAba(params.aba);
    const t = fromParam(params.aba);
    if (t) setTab(t);
  }

  const { coins } = usePlayer();

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Coleções</H1>
        <CoinPill value={coins} />
      </Row>
      <Segmented
        options={[{ value: 'colecoes', label: 'Coleções' }, { value: 'loja', label: 'Loja' }, { value: 'missoes', label: 'Missões' }]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'colecoes' && <CollectionsTab />}
      {tab === 'loja' && <ShopTab />}
      {tab === 'missoes' && <MissionsTab />}
    </Screen>
  );
}

function CollectionsTab() {
  const db = useDb();
  const owned = new Set(db.inventory.map((u) => u.itemId));
  return (
    <>
      {COLLECTIONS.map((c) => {
        const items = ITEMS.filter((i) => i.collectionId === c.id);
        const have = items.filter((i) => owned.has(i.id)).length;
        return (
          <View key={c.id} style={{ gap: 10 }}>
            <View style={[st.banner, { backgroundColor: c.color }]}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  {c.endsAt && (
                    <Text style={[st.kicker, { color: c.ink }]}>Drop limitado · termina em {daysLeft(c.endsAt)} dias</Text>
                  )}
                  <Text style={st.bannerTitle}>{c.name}</Text>
                  <Body style={{ fontSize: 13 }}>{c.description}</Body>
                </View>
                <Text style={[st.count, { color: c.ink }]}>{have}/{items.length}</Text>
              </Row>
              <ProgressBar ratio={have / items.length} color={colors.ink} />
            </View>
            <View style={st.grid}>
              {items.map((it) => {
                const has = owned.has(it.id);
                return (
                  <View key={it.id} style={st.itemCard}>
                    <View style={[st.thumb, { backgroundColor: has ? colors.ground : '#F3F0F5' }]}>
                      <Peca item={it} size={64} locked={!has} />
                    </View>
                    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <Text style={st.itemName}>{it.name}</Text>
                      <RarityBadge rarity={it.rarity} />
                    </Row>
                    <Body muted style={{ fontSize: 12, lineHeight: 16 }}>{has ? 'No inventário' : unlockHint(it)}</Body>
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}
    </>
  );
}

function ShopTab() {
  const db = useDb();
  const { coins } = usePlayer();
  const buy = useGame((s) => s.buyItem);
  const [msg, setMsg] = useState<string | null>(null);
  const owned = new Set(db.inventory.map((u) => u.itemId));
  const forSale = ITEMS.filter((i) => i.unlock.type === 'loja');

  async function onBuy(it: Item) {
    const { error, unlocked } = await buy(it.id);
    if (error === 'saldo_insuficiente') setMsg('Moedas insuficientes. Complete atividades e missões para ganhar mais.');
    else if (error) setMsg('Não foi possível comprar este item.');
    else setMsg(`${it.name} foi para o seu inventário.${unlocked.length > 1 ? ` Bônus: ${unlocked.slice(1).map((u) => u.name).join(', ')}.` : ''}`);
  }

  return (
    <>
      <Body muted style={{ fontSize: 12 }}>Itens comprados só com moedas ganhas no jogo. Nada aqui dá vantagem: é tudo cosmético.</Body>
      {msg && (
        <Card style={{ backgroundColor: colors.lilacSoft }}>
          <Body>{msg}</Body>
        </Card>
      )}
      <View style={{ gap: 8 }}>
        {forSale.map((it) => {
          const price = it.unlock.type === 'loja' ? it.unlock.price : 0;
          const has = owned.has(it.id);
          return (
            <Card key={it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[st.thumb, { width: 64, height: 64 }]}>
                <Peca item={it} size={54} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={st.itemName}>{it.name}</Text>
                <RarityBadge rarity={it.rarity} />
              </View>
              {has ? (
                <Badge label="Já é seu" fg={colors.success} bg={colors.successSoft} />
              ) : (
                <Button small label={`${price}`} variant={coins >= price ? 'dark' : 'light'} onPress={() => onBuy(it)} />
              )}
            </Card>
          );
        })}
      </View>
    </>
  );
}

function MissionsTab() {
  const missions = useMissions();
  const groups: { type: string; label: string }[] = [
    { type: 'diaria', label: 'Diárias' },
    { type: 'semanal', label: 'Semanais' },
    { type: 'colecao', label: 'De coleção' },
    { type: 'permanente', label: 'Conquistas' },
  ];
  return (
    <>
      <Body muted style={{ fontSize: 12 }}>Dias de descanso não zeram seu progresso acumulado.</Body>
      {groups.map((g) => (
        <View key={g.type} style={{ gap: 8 }}>
          <H2>{g.label}</H2>
          {missions
            .filter((m) => m.mission.type === g.type)
            .map((m) => {
              const r = m.mission.reward;
              const reward = [r.xp && `${r.xp} XP`, r.coins && `${r.coins} moedas`, r.itemId && ITEMS.find((i) => i.id === r.itemId)?.name]
                .filter(Boolean)
                .join(' · ');
              return (
                <Card key={m.mission.id} style={{ gap: 8 }}>
                  <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={st.itemName}>{m.mission.name}</Text>
                      <Body muted style={{ fontSize: 12, lineHeight: 16 }}>Recompensa: {reward}</Body>
                    </View>
                    {m.claimed ? (
                      <Badge label="Concluída" fg={colors.success} bg={colors.successSoft} />
                    ) : (
                      <Body muted style={{ fontSize: 13 }}>
                        {m.mission.metric === 'distancia'
                          ? `${formatKm(m.progress)}/${formatKm(m.mission.target)} km`
                          : `${m.progress}/${m.mission.target}`}
                      </Body>
                    )}
                  </Row>
                  <ProgressBar ratio={m.claimed ? 1 : m.ratio} color={m.claimed ? colors.mintDeep : colors.primary} />
                </Card>
              );
            })}
        </View>
      ))}
    </>
  );
}

const st = StyleSheet.create({
  banner: { borderRadius: radius.lg, padding: 18, gap: 12 },
  kicker: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' },
  bannerTitle: { fontFamily: fonts.display, fontSize: 26, color: colors.ink },
  count: { fontFamily: fonts.display, fontSize: 22 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  itemCard: { width: '48%', flexGrow: 1, maxWidth: '49%', padding: 10, gap: 6, backgroundColor: colors.card, borderRadius: 22 },
  thumb: { height: 78, borderRadius: 16, backgroundColor: colors.ground, alignItems: 'center', justifyContent: 'center' },
  itemName: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink, flexShrink: 1 },
});
