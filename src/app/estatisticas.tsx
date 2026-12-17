// Estatísticas da semana/mês, recordes pessoais e histórico completo.
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, Button, Card, Chip, H1, H2, Icon, Row, Screen, Segmented } from '@/components/ui';
import { useDb } from '@/hooks/useDerived';
import { BarrasKm } from '@/modules/stats/BarrasKm';
import { abrirAtividade, LinhaAtividade } from '@/modules/stats/LinhaAtividade';
import { NOME_RECORDE, nomeSemana, recordes, resumo, type FiltroTipo, type Periodo, type Recorde } from '@/modules/stats/stats';
import { colors, fonts } from '@/theme';
import type { ActivityType } from '@/types';
import { formatDuration, formatKm, formatPace } from '@/utils/dates';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export default function Estatisticas() {
  const db = useDb();
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const [tipo, setTipo] = useState<FiltroTipo>('todas');
  const [verTudo, setVerTudo] = useState(false);
  const r = useMemo(() => resumo(db.activities, periodo, tipo, new Date()), [db.activities, periodo, tipo]);
  const rec = useMemo(() => recordes(db.activities), [db.activities]);
  const comRecorde = useMemo(
    () => new Set([...rec.porTipo.caminhada, ...rec.porTipo.corrida].map((x) => x.activityId)),
    [rec],
  );
  const close = () => (router.canGoBack() ? router.back() : router.replace('/atividades'));

  const diff = r.atual.metros - r.anterior.metros;
  const comparacao =
    r.anterior.metros === 0 && r.atual.metros === 0
      ? 'Nenhuma atividade ainda neste período.'
      : r.anterior.metros === 0
        ? `Nada no mesmo trecho da ${r.nomeAnterior}.`
        : Math.abs(diff) < 50
          ? `Igual à ${r.nomeAnterior} até aqui.`
          : `${diff > 0 ? '+' : '−'}${formatKm(Math.abs(diff))} km em relação à ${r.nomeAnterior} até aqui.`;

  const historico = verTudo ? db.activities : db.activities.slice(0, 15);
  const nomeMes = (iso: string) => {
    const d = new Date(iso);
    return `${MESES[d.getMonth()]} de ${d.getFullYear()}`;
  };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Estatísticas</H1>
        <Button small variant="light" label="Fechar" onPress={close} />
      </Row>

      <Segmented
        options={[{ value: 'semana', label: 'Semana' }, { value: 'mes', label: 'Mês' }]}
        value={periodo}
        onChange={setPeriodo}
      />
      <Row style={{ flexWrap: 'wrap' }}>
        {(['todas', 'caminhada', 'corrida'] as FiltroTipo[]).map((t) => (
          <Chip key={t} label={t === 'todas' ? 'Todas' : t === 'caminhada' ? 'Caminhada' : 'Corrida'} on={tipo === t} onPress={() => setTipo(t)} />
        ))}
      </Row>

      <Card style={{ gap: 12 }}>
        <View>
          <Body muted style={{ fontSize: 12 }}>{periodo === 'semana' ? `Semana · ${r.titulo}` : r.titulo[0].toUpperCase() + r.titulo.slice(1)}</Body>
          <Text style={st.big}>
            {formatKm(r.atual.metros)} <Text style={{ fontSize: 16 }}>km</Text>
          </Text>
          <Body
            style={{ fontSize: 12, lineHeight: 16, color: diff > 50 && r.anterior.metros > 0 ? colors.success : colors.muted }}>
            {comparacao}
          </Body>
        </View>
        <BarrasKm barras={r.barras} />
        <Row>
          <Mini label="Atividades" value={String(r.atual.atividades)} />
          <Mini label="Tempo" value={formatDuration(r.atual.segundos)} />
          <Mini label="Ritmo médio" value={r.atual.ritmo == null ? "--'--\"" : formatPace(r.atual.metros, r.atual.segundos)} />
        </Row>
      </Card>

      <H2>Recordes pessoais</H2>
      {rec.total.atividades === 0 ? (
        <Body muted style={{ marginTop: -6 }}>Os recordes aparecem depois da primeira atividade aprovada.</Body>
      ) : (
        <View style={{ gap: 10, marginTop: -6 }}>
          {(['corrida', 'caminhada'] as ActivityType[]).map((t) =>
            rec.porTipo[t].length === 0 ? null : (
              <Card key={t} style={{ gap: 4 }}>
                <Text style={st.strong}>{t === 'corrida' ? 'Corrida' : 'Caminhada'}</Text>
                {rec.porTipo[t].map((x) => (
                  <LinhaRecorde key={x.tipo} r={x} />
                ))}
              </Card>
            ),
          )}
          <Card style={{ gap: 6 }}>
            <Text style={st.strong}>Desde o começo</Text>
            <Row>
              <Mini label="Distância" value={`${formatKm(rec.total.metros)} km`} />
              <Mini label="Atividades" value={String(rec.total.atividades)} />
              <Mini label="Tempo" value={formatDuration(rec.total.segundos)} />
            </Row>
            {rec.melhorSemana && (
              <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
                Melhor semana: {formatKm(rec.melhorSemana.metros)} km ({nomeSemana(rec.melhorSemana.key)}).
              </Body>
            )}
          </Card>
          <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
            Caminhada e corrida têm recordes separados. Ritmo só conta em atividades a partir de 1 km.
          </Body>
        </View>
      )}

      <H2>Histórico</H2>
      <View style={{ gap: 8, marginTop: -6 }}>
        {db.activities.length === 0 && <Body muted>Nenhuma atividade ainda.</Body>}
        {historico.map((a, i) => {
          const mes = nomeMes(a.finishedAt);
          const cab = i === 0 || nomeMes(historico[i - 1].finishedAt) !== mes ? mes : null;
          return (
            <View key={a.id} style={{ gap: 8 }}>
              {cab && <Text style={st.mes}>{cab[0].toUpperCase() + cab.slice(1)}</Text>}
              <LinhaAtividade a={a} recorde={comRecorde.has(a.id)} />
            </View>
          );
        })}
        {!verTudo && db.activities.length > historico.length && (
          <Button small variant="light" label={`Ver todas (${db.activities.length})`} onPress={() => setVerTudo(true)} />
        )}
      </View>
    </Screen>
  );
}

function valorRecorde(r: Recorde): string {
  if (r.tipo === 'distancia') return `${formatKm(r.valor)} km`;
  if (r.tipo === 'duracao') return formatDuration(r.valor);
  return formatPace(1000, r.valor) + ' /km';
}

function LinhaRecorde({ r }: { r: Recorde }) {
  const d = new Date(r.em);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${NOME_RECORDE[r.tipo]}: ${valorRecorde(r)}. Abrir atividade`}
      onPress={() => abrirAtividade(r.activityId)}
      style={({ pressed }) => [st.rec, pressed && { opacity: 0.7 }]}>
      <View style={{ flex: 1 }}>
        <Body muted style={{ fontSize: 12, lineHeight: 16 }}>{NOME_RECORDE[r.tipo]}</Body>
        <Text style={st.recValor}>{valorRecorde(r)}</Text>
      </View>
      <Body muted style={{ fontSize: 12 }}>{d.toLocaleDateString('pt-BR')}</Body>
      <Icon name="chevron" size={16} color={colors.muted} />
    </Pressable>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: colors.muted }}>{label}</Text>
      <Text style={st.miniValor}>{value}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  big: { fontFamily: fonts.display, fontSize: 34, color: colors.ink, letterSpacing: -0.5 },
  strong: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  miniValor: { fontFamily: fonts.display, fontSize: 18, color: colors.ink, marginTop: 2 },
  rec: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 6 },
  recValor: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  mes: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted, marginTop: 4 },
});
