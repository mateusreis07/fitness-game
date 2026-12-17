import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, CoinPill, H1, H2, ProgressBar, RarityBadge, Row, Screen, Segmented } from '@/components/ui';
import { useDb, useMissions, usePlayer } from '@/hooks/useDerived';
import { Peca } from '@/modules/avatar/Peca';
import { COLLECTIONS, ITEMS, missionById } from '@/modules/catalog/data';
import { conjuntos, conjuntoVestido, vestirConjunto, type ConjuntoView } from '@/modules/sets/sets';
import { formatarRenova, lojaDoDia, PESO_RARIDADE, presenteDisponivel, proximaVez, valorPresente, type Oferta } from '@/modules/shop/shop';
import { useGame } from '@/stores/game';
import { colors, fonts, radius, rarityStyle } from '@/theme';
import type { Item, Mission, Rarity } from '@/types';
import { dayKey, formatKm } from '@/utils/dates';

type Tab = 'colecoes' | 'loja' | 'missoes';

const RARIDADES: Rarity[] = ['comum', 'raro', 'epico', 'lendario'];
const dataCurta = (d: Date) => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });

function unlockHint(it: Item): string {
  switch (it.unlock.type) {
    case 'loja':
      return `${it.unlock.price} moedas na loja`;
    case 'rotativa': {
      const hoje = lojaDoDia().ofertas.some((o) => o.item.id === it.id);
      if (hoje) return 'Na loja do dia hoje!';
      const prox = proximaVez(it.id);
      return prox ? `Loja do dia · volta em ${dataCurta(prox)}` : 'Aparece na loja do dia';
    }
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

/** Borda e fundo pela raridade: comum discreto, lendário dourado. */
function moldura(r: Rarity, tem = true) {
  if (!tem || r === 'comum') return { borderColor: 'transparent' };
  return { borderColor: rarityStyle[r].fg + (r === 'lendario' ? '' : '66') };
}

function textoMissoes(c: Mission[]): string {
  return c.length ? ` ${c.length === 1 ? 'Concluído' : 'Concluídos'}: ${c.map((m) => m.name).join(', ')}.` : '';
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
  const sets = conjuntos(db.inventory, db.claims);
  return (
    <>
      <H2>Conjuntos</H2>
      <Body muted style={{ fontSize: 12, lineHeight: 16, marginTop: -8 }}>
        Junte as 4 peças de um conjunto para ganhar o bônus e vestir tudo de uma vez.
      </Body>
      <View style={{ gap: 10 }}>
        {sets.map((v) => (
          <CardConjunto key={v.set.id} v={v} />
        ))}
      </View>

      <H2>Coleções</H2>
      {COLLECTIONS.map((c) => {
        const items = ITEMS.filter((i) => i.collectionId === c.id);
        const have = items.filter((i) => owned.has(i.id)).length;
        const porRaridade = RARIDADES.map((r) => {
          const doTipo = items.filter((i) => i.rarity === r);
          return { r, total: doTipo.length, tem: doTipo.filter((i) => owned.has(i.id)).length };
        }).filter((x) => x.total > 0 && x.r !== 'comum');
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
              {porRaridade.length > 0 && (
                <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                  {porRaridade.map((x) => (
                    <Badge key={x.r} label={`${rarityStyle[x.r].label} ${x.tem}/${x.total}`} fg={rarityStyle[x.r].fg} bg="#FFFFFFCC" />
                  ))}
                </Row>
              )}
            </View>
            <View style={st.grid}>
              {items.map((it) => {
                const has = owned.has(it.id);
                return (
                  <View key={it.id} style={[st.itemCard, moldura(it.rarity, has)]}>
                    <View style={[st.thumb, { backgroundColor: has ? (it.rarity === 'comum' ? colors.ground : rarityStyle[it.rarity].bg) : '#F3F0F5' }]}>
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

function CardConjunto({ v }: { v: ConjuntoView }) {
  const db = useDb();
  const save = useGame((s) => s.saveAvatar);
  const [msg, setMsg] = useState<string | null>(null);
  const vestido = conjuntoVestido(db.avatar)?.id === v.set.id;
  const premio = [v.set.reward.coins && `${v.set.reward.coins} moedas`, v.set.reward.xp && `${v.set.reward.xp} XP`].filter(Boolean).join(' + ');
  const cor = COLLECTIONS.find((c) => c.id === v.set.collectionId);

  async function vestir() {
    const err = await save(vestirConjunto(db.avatar, v.set));
    setMsg(err === 'incompativel' ? 'Uma das peças não serve no seu modelo-base atual. Troque a base na aba Avatar.' : err ? 'Não deu para vestir agora.' : null);
  }

  return (
    <Card style={{ gap: 10, borderWidth: 2, borderColor: v.completo ? colors.mintDeep : 'transparent' }}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text style={st.setName}>{v.set.name}</Text>
          <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
            {cor?.name} · {v.set.description}
          </Body>
        </View>
        <Text style={[st.count, { fontSize: 18, color: cor?.ink ?? colors.ink }]}>{v.tem}/{v.itens.length}</Text>
      </Row>
      <Row gap={6}>
        {v.itens.map(({ item, tem }) => (
          <View key={item.id} style={[st.setThumb, { backgroundColor: tem ? (cor?.color ?? colors.ground) : '#F3F0F5' }]} accessibilityLabel={`${item.name}${tem ? '' : ', ainda não é sua'}`}>
            <Peca item={item} size={44} locked={!tem} />
          </View>
        ))}
      </Row>
      {v.recebido ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <Badge label={`Bônus recebido ✓ (${premio})`} fg={colors.success} bg={colors.successSoft} />
          {vestido ? (
            <Badge label="Vestindo" fg={colors.primaryInk} bg={colors.lilacSoft} />
          ) : (
            <Button small label="Vestir conjunto" onPress={vestir} />
          )}
        </Row>
      ) : (
        <Body muted style={{ fontSize: 12, lineHeight: 16 }}>Bônus ao completar: {premio}</Body>
      )}
      {msg && <Body style={{ fontSize: 12, lineHeight: 16, color: colors.danger }}>{msg}</Body>}
    </Card>
  );
}

function ShopTab() {
  const db = useDb();
  const { coins } = usePlayer();
  const buy = useGame((s) => s.buyItem);
  const claimGift = useGame((s) => s.claimDailyGift);
  const [msg, setMsg] = useState<string | null>(null);
  // Redesenha a cada minuto: contagem até a renovação e troca da vitrine à meia-noite.
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const owned = new Set(db.inventory.map((u) => u.itemId));
  const loja = lojaDoDia(agora);
  const fixa = ITEMS.filter((i) => i.unlock.type === 'loja');
  const presente = presenteDisponivel(db, agora);

  async function onBuy(it: Item) {
    const { error, unlocked, completed } = await buy(it.id);
    if (error === 'saldo_insuficiente') setMsg('Moedas insuficientes. Complete atividades e missões para ganhar mais.');
    else if (error === 'fora_da_loja') setMsg('Esta peça saiu da vitrine. A loja do dia renovou.');
    else if (error) setMsg('Não foi possível comprar este item.');
    else
      setMsg(
        `${it.name} foi para o seu inventário.${unlocked.length > 1 ? ` Você também ganhou: ${unlocked.slice(1).map((u) => u.name).join(', ')}.` : ''}${textoMissoes(completed)}`,
      );
  }

  async function onGift() {
    const v = await claimGift();
    setMsg(v > 0 ? `Presente do dia: +${v} moedas!` : 'O presente de hoje já foi aberto.');
  }

  return (
    <>
      <Body muted style={{ fontSize: 12 }}>Itens comprados só com moedas ganhas no jogo. Nada aqui dá vantagem: é tudo cosmético.</Body>
      {msg && (
        <Card style={{ backgroundColor: colors.lilacSoft }}>
          <Body>{msg}</Body>
        </Card>
      )}

      <Card style={[st.gift, { backgroundColor: presente ? colors.butter : colors.card }]}>
        <View style={{ flex: 1 }}>
          <Text style={st.itemName}>{presente ? 'Presente do dia' : 'Presente de hoje aberto'}</Text>
          <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
            {presente ? 'Abra para ganhar algumas moedas. Um por dia.' : `Volte em ${formatarRenova(loja.renovaEmMs)} para o próximo.`}
          </Body>
        </View>
        {presente ? <Button small label="Abrir" onPress={onGift} /> : <Badge label={`+${valorPresente(dayKey(agora))} ✓`} fg={colors.success} bg={colors.successSoft} />}
      </Card>

      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <H2>Loja do dia</H2>
        <Body muted style={{ fontSize: 12 }}>Renova em {formatarRenova(loja.renovaEmMs)}</Body>
      </Row>
      <View style={{ gap: 8, marginTop: -6 }}>
        {loja.ofertas.map((o) => (
          <LinhaOferta key={o.item.id} o={o} has={owned.has(o.item.id)} coins={coins} onBuy={onBuy} />
        ))}
      </View>
      <Body muted style={{ fontSize: 11, lineHeight: 15 }}>
        Chance de cada raridade aparecer: {RARIDADES.map((r) => `${rarityStyle[r].label.toLowerCase()} ${PESO_RARIDADE[r]}%`).join(' · ')}. O destaque é sempre raro ou melhor, com 25% de desconto.
      </Body>

      <H2>Sempre disponível</H2>
      <View style={{ gap: 8, marginTop: -6 }}>
        {fixa.map((it) => (
          <LinhaOferta
            key={it.id}
            o={{ item: it, preco: it.unlock.type === 'loja' ? it.unlock.price : 0, precoCheio: 0, destaque: false }}
            has={owned.has(it.id)}
            coins={coins}
            onBuy={onBuy}
          />
        ))}
      </View>
    </>
  );
}

function LinhaOferta({ o, has, coins, onBuy }: { o: Oferta; has: boolean; coins: number; onBuy: (it: Item) => void }) {
  const it = o.item;
  const grande = o.destaque;
  return (
    <Card style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2 }, moldura(it.rarity), grande && { backgroundColor: rarityStyle[it.rarity].bg }]}>
      <View style={[st.thumb, { width: grande ? 84 : 64, height: grande ? 84 : 64, backgroundColor: grande ? '#FFFFFF' : it.rarity === 'comum' ? colors.ground : rarityStyle[it.rarity].bg }]}>
        <Peca item={it} size={grande ? 72 : 54} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        {grande && <Text style={[st.kicker, { color: rarityStyle[it.rarity].fg }]}>Destaque do dia</Text>}
        <Text style={st.itemName}>{it.name}</Text>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          <RarityBadge rarity={it.rarity} />
          {o.precoCheio > o.preco && <Text style={st.riscado}>{o.precoCheio}</Text>}
        </Row>
      </View>
      {has ? (
        <Badge label="Já é seu" fg={colors.success} bg={colors.successSoft} />
      ) : (
        <Button small label={`${o.preco}`} variant={coins >= o.preco ? 'dark' : 'light'} onPress={() => onBuy(it)} />
      )}
    </Card>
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
  itemCard: { width: '48%', flexGrow: 1, maxWidth: '49%', padding: 10, gap: 6, backgroundColor: colors.card, borderRadius: 22, borderWidth: 2 },
  thumb: { height: 78, borderRadius: 16, backgroundColor: colors.ground, alignItems: 'center', justifyContent: 'center' },
  itemName: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink, flexShrink: 1 },
  setName: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  setThumb: { flex: 1, height: 58, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  gift: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  riscado: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted, textDecorationLine: 'line-through' },
});
