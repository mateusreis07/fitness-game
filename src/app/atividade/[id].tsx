// Detalhe de uma atividade: números, recordes que ela detém, mapa (se o trajeto ficou no aparelho)
// e a qualidade do GPS.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, H1, Icon, Row, Screen } from '@/components/ui';
import { useDb } from '@/hooks/useDerived';
import type { GpsPoint } from '@/modules/activities/gps/track';
import { MapaTrajeto } from '@/modules/activities/MapaTrajeto';
import { nomeDaOrigem } from '@/modules/activities/relogio/converter';
import { lerTrajeto } from '@/modules/activities/trajetos';
import { NOME_RECORDE, recordesDa } from '@/modules/stats/stats';
import { colors, fonts, radius } from '@/theme';
import { formatDuration, formatKm, formatPace } from '@/utils/dates';

export default function DetalheAtividade() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useDb();
  const a = db.activities.find((x) => x.id === id);
  const [rota, setRota] = useState<GpsPoint[] | null | undefined>(undefined);
  const recs = useMemo(() => (a ? recordesDa(a, db.activities) : []), [a, db.activities]);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/atividades'));

  useEffect(() => {
    if (!a || a.source !== 'gps') return;
    let vivo = true;
    lerTrajeto(a.clientId).then((r) => vivo && setRota(r)).catch(() => vivo && setRota(null));
    return () => {
      vivo = false;
    };
  }, [a]);

  if (!a) {
    return (
      <Screen>
        <H1>Atividade não encontrada</H1>
        <Body muted>Ela pode ter sido apagada ao zerar os dados de teste.</Body>
        <Button label="Voltar" onPress={close} />
      </Screen>
    );
  }

  const nome = a.type === 'caminhada' ? 'Caminhada' : 'Corrida';
  const fim = new Date(a.finishedAt);
  // No GPS o início real vale (as pausas ficam de fora do tempo); no simulado o tempo é acelerado,
  // então o início é estimado pela duração.
  const ini = a.source === 'gps' ? new Date(a.startedAt) : new Date(fim.getTime() - a.durationS * 1000);
  const hora = (d: Date) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const data = fim.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const kmh = a.durationS > 0 ? (a.distanceM / 1000) / (a.durationS / 3600) : 0;
  const temRota = a.source === 'gps' && rota && rota.length > 1;

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>{nome}</H1>
        <Button small variant="light" label="Fechar" onPress={close} />
      </Row>
      <Body muted style={{ marginTop: -8 }}>
        {data[0].toUpperCase() + data.slice(1)} · {hora(ini)} às {hora(fim)}
      </Body>

      {temRota ? (
        <View style={st.map}>
          <MapaTrajeto route={rota} height={220} />
          <View style={st.mapChip}>
            <Icon name="lock" size={13} />
            <Text style={st.mapChipText}>Trajeto privado · guardado só neste celular</Text>
          </View>
        </View>
      ) : (
        <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Icon name="lock" size={18} color={colors.muted} />
          <Body muted style={{ flex: 1, fontSize: 12, lineHeight: 16 }}>
            {a.source === 'gps'
              ? rota === undefined
                ? 'Carregando o trajeto…'
                : 'O trajeto desta atividade não está neste celular (feita antes desta versão do app ou em outro aparelho).'
              : 'Atividade simulada: não tem trajeto para mostrar.'}
          </Body>
        </Card>
      )}

      <Row>
        <Grande label="Distância" value={formatKm(a.distanceM)} unit="km" />
        <Grande label="Tempo" value={formatDuration(a.durationS)} />
      </Row>
      <Row>
        <Grande label="Ritmo" value={formatPace(a.distanceM, a.durationS)} unit="/km" />
        <Grande label="Velocidade média" value={kmh.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} unit="km/h" />
      </Row>

      {recs.length > 0 && (
        <Card style={{ backgroundColor: colors.butter, gap: 4 }}>
          <Text style={st.strong}>🏆 Recorde pessoal</Text>
          <Body style={{ fontSize: 13, lineHeight: 18 }}>
            {recs.map((t) => NOME_RECORDE[t].toLowerCase()).join(', ').replace(/^./, (c) => c.toUpperCase())} de {nome.toLowerCase()}.
          </Body>
        </Card>
      )}

      <Card style={{ gap: 8 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={st.strong}>Resultado</Text>
          {a.status === 'aprovada' ? (
            <Badge label="Aprovada" fg={colors.success} bg={colors.successSoft} />
          ) : (
            <Badge label="Rejeitada" fg={colors.danger} bg={colors.dangerSoft} />
          )}
        </Row>
        <Body muted style={{ fontSize: 13, lineHeight: 18 }}>
          {a.status === 'aprovada' ? `Rendeu +${a.xp} XP e +${a.coins} moedas.` : `Motivo: ${a.reason}`}
        </Body>
      </Card>

      <Card style={{ gap: 4 }}>
        <Text style={st.strong}>Como foi medida</Text>
        {a.source === 'gps' && a.gps ? (
          <Body muted style={{ fontSize: 13, lineHeight: 18 }}>
            {a.gps.origem ? `GPS do relógio (${nomeDaOrigem(a.gps.origem)})` : 'GPS do celular'}: {a.gps.points} leituras, precisão média de ±{Math.round(a.gps.avgAccuracyM)} m
            {a.gps.jumps > 0 ? `, ${a.gps.jumps} salto(s) ignorado(s)` : ', sem saltos'}.
          </Body>
        ) : (
          <Body muted style={{ fontSize: 13, lineHeight: 18 }}>
            {a.source === 'gps' ? 'GPS do celular.' : 'Modo simulado (teste), sem GPS.'}
          </Body>
        )}
      </Card>
    </Screen>
  );
}

function Grande({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View style={st.stat}>
      <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: colors.muted }}>{label}</Text>
      <Text style={st.statValue}>
        {value}
        {unit && <Text style={{ fontSize: 12 }}> {unit}</Text>}
      </Text>
    </View>
  );
}

const st = StyleSheet.create({
  map: { height: 220, borderRadius: radius.lg, backgroundColor: '#E9F3EF', overflow: 'hidden' },
  mapChip: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.card, borderRadius: radius.pill },
  mapChipText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.ink },
  stat: { flex: 1, padding: 12, backgroundColor: colors.card, borderRadius: 18 },
  statValue: { fontFamily: fonts.display, fontSize: 22, color: colors.ink, marginTop: 2 },
  strong: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
});
