import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, H1, Row, Screen } from '@/components/ui';
import { useHabits } from '@/hooks/useDerived';
import { Peca } from '@/modules/avatar/Peca';
import { abrirAtividade } from '@/modules/stats/LinhaAtividade';
import { NOME_RECORDE, novosRecordes, type TipoRecorde } from '@/modules/stats/stats';
import { useGame } from '@/stores/game';
import { colors, fonts, rarityStyle } from '@/theme';
import { formatDuration, formatKm, formatPace } from '@/utils/dates';

const valorDe = (t: TipoRecorde, v: number) =>
  t === 'distancia' ? `${formatKm(v)} km` : t === 'duracao' ? formatDuration(v) : `${formatPace(1000, v)} /km`;

export default function Resultado() {
  const r = useGame((s) => s.lastResult);
  const { ofensiva: of } = useHabits();
  const activities = useGame((s) => s.db?.activities);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const recordes = useMemo(
    () => (r && !r.duplicate && activities ? novosRecordes(activities.find((x) => x.id === r.activity.id) ?? r.activity, activities) : []),
    [r, activities],
  );

  if (!r) {
    return (
      <Screen>
        <H1>Nada para mostrar</H1>
        <Button label="Voltar" onPress={close} />
      </Screen>
    );
  }

  const a = r.activity;
  const approved = a.status === 'aprovada' && !r.duplicate;

  return (
    <Screen>
      <View style={[st.hero, { backgroundColor: approved ? colors.successSoft : colors.dangerSoft }]}>
        <Text style={st.km}>{formatKm(a.distanceM)} km</Text>
        <Body style={{ textAlign: 'center' }}>{a.type === 'caminhada' ? 'Caminhada' : 'Corrida'}</Body>
        <View style={{ marginTop: 8 }}>
          {r.duplicate ? (
            <Badge label="Já registrada: sem nova recompensa" fg={colors.warn} bg={colors.warnSoft} />
          ) : approved ? (
            <Badge label="Atividade aprovada" fg={colors.success} bg="#FFFFFF" />
          ) : (
            <Badge label="Atividade rejeitada" fg={colors.danger} bg="#FFFFFF" />
          )}
        </View>
      </View>

      {!approved && !r.duplicate && (
        <Card>
          <Text style={st.strong}>Motivo</Text>
          <Body muted>{a.reason}</Body>
        </Card>
      )}
      {r.duplicate && (
        <Card>
          <Body muted>Esta atividade já tinha sido enviada. A mesma atividade nunca gera recompensa duas vezes.</Body>
        </Card>
      )}

      {approved && (
        <>
          <Row>
            <Card style={st.gain}>
              <Text style={st.gainValue}>+{r.xpGained}</Text>
              <Body muted style={{ fontSize: 12 }}>XP</Body>
            </Card>
            <Card style={st.gain}>
              <Text style={st.gainValue}>+{r.coinsGained}</Text>
              <Body muted style={{ fontSize: 12 }}>moedas</Body>
            </Card>
          </Row>
          {r.cappedKm > 0 && (
            <Body muted style={{ fontSize: 12 }}>
              {formatKm(r.cappedKm * 1000)} km passaram do limite diário de recompensa. Contam para as missões; descanse e volte amanhã.
            </Body>
          )}
          {recordes.length > 0 && (
            <Card style={{ backgroundColor: colors.butter, gap: 4 }}>
              <Text style={st.strong}>🏆 {recordes.length === 1 ? 'Novo recorde pessoal!' : 'Novos recordes pessoais!'}</Text>
              {recordes.map((x) => (
                <Body key={x.tipo} style={{ fontSize: 13, lineHeight: 18 }}>
                  {NOME_RECORDE[x.tipo]}: {valorDe(x.tipo, x.valor)} (antes {valorDe(x.tipo, x.anterior)})
                </Body>
              ))}
            </Card>
          )}
          {of.atual > 0 && (
            <Card style={{ backgroundColor: colors.peachSoft }}>
              <Text style={st.strong}>
                Ofensiva: {of.atual} {of.atual === 1 ? 'dia seguido' : 'dias seguidos'}
              </Text>
              <Body muted style={{ fontSize: 12 }}>
                {of.proximoMarco ? `Próximo prêmio aos ${of.proximoMarco} dias. Volte amanhã!` : 'Continue amanhã para manter.'}
              </Body>
            </Card>
          )}
          {r.levelAfter > r.levelBefore && (
            <Card style={{ backgroundColor: colors.lilacSoft }}>
              <Text style={st.strong}>Subiu para o nível {r.levelAfter}!</Text>
            </Card>
          )}
          {r.completedMissions.length > 0 && (
            <Card style={{ gap: 6 }}>
              <Text style={st.strong}>Missões e conquistas</Text>
              {r.completedMissions.map((m) => (
                <Body key={m.id}>· {m.name}</Body>
              ))}
            </Card>
          )}
          {r.unlockedItems.map((it) => (
            <Card key={it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: rarityStyle[it.rarity].bg }}>
              <View style={st.thumb}>
                <Peca item={it} size={56} />
              </View>
              <View style={{ flex: 1 }}>
                <Body muted style={{ fontSize: 12 }}>Item desbloqueado · {rarityStyle[it.rarity].label}</Body>
                <Text style={st.strong}>{it.name}</Text>
              </View>
            </Card>
          ))}
        </>
      )}

      <Button label={r.unlockedItems.length ? 'Ver no avatar' : 'Continuar'} onPress={() => (r.unlockedItems.length ? router.replace('/avatar') : close())} />
      {approved && <Button variant="light" label="Criar card no Studio" onPress={() => router.replace('/studio')} />}
      {!r.duplicate && <Button variant="light" label="Ver detalhes da atividade" onPress={() => { router.back(); abrirAtividade(a.id); }} />}
    </Screen>
  );
}

const st = StyleSheet.create({
  hero: { borderRadius: 32, paddingVertical: 28, alignItems: 'center', marginTop: 12 },
  km: { fontFamily: fonts.display, fontSize: 56, color: colors.ink, letterSpacing: -2 },
  strong: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  gain: { flex: 1, alignItems: 'center' },
  gainValue: { fontFamily: fonts.display, fontSize: 30, color: colors.ink },
  thumb: { width: 64, height: 64, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
});
