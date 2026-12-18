// Registro de atividade. No celular (versão de desenvolvimento) usa o GPS real, inclusive com a
// tela bloqueada; o modo simulado continua disponível para testes (e é o único no navegador).
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Body, Button, Card, H1, H2, Icon, Row, Screen, Segmented } from '@/components/ui';
import { useDb } from '@/hooks/useDerived';
import { elapsedS, useGps } from '@/modules/activities/gps/store';
import { trackSummary } from '@/modules/activities/gps/track';
import { gpsAvailable, pauseGps, requestGpsPermission, resumeGps, startGps, stopGps, type GpsPermission } from '@/modules/activities/gps/tracker';
import { MapaTrajeto } from '@/modules/activities/MapaTrajeto';
import { apagarTrajetos, salvarTrajeto } from '@/modules/activities/trajetos';
import { modoTeste } from '@/utils/modoTeste';
import { LinhaAtividade } from '@/modules/stats/LinhaAtividade';
import { resumo } from '@/modules/stats/stats';
import { useGame } from '@/stores/game';
import { colors, fonts, radius } from '@/theme';
import type { ActivityInput, ActivityType } from '@/types';
import { formatDuration, formatKm, formatPace } from '@/utils/dates';
import { uid } from '@/utils/id';

const SPEED_KMH: Record<ActivityType, number> = { caminhada: 5.2, corrida: 9.5 };
type Fonte = 'gps' | 'simulado';

const AVISO_PERMISSAO: Record<Exclude<GpsPermission, 'completa' | 'so-com-app-aberto'>, string> = {
  negada: 'Sem acesso à localização não dá para medir a atividade. Libere nas configurações do celular.',
  desligado: 'A localização do celular está desligada. Ligue o GPS e tente de novo.',
};

export default function Atividades() {
  const db = useDb();
  const submit = useGame((s) => s.submitActivity);
  const reset = useGame((s) => s.reset);
  const [type, setType] = useState<ActivityType>('caminhada');
  const [running, setRunning] = useState(false);
  const [started, setStarted] = useState<{ at: string; clientId: string } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [distance, setDistance] = useState(0);
  const [fast, setFast] = useState(true);
  const [lastInput, setLastInput] = useState<ActivityInput | null>(null);
  const [fonte, setFonte] = useState<Fonte>(gpsAvailable ? 'gps' : 'simulado');
  const gps = useGps();
  const [, setTick] = useState(0);
  const usandoGps = fonte === 'gps';
  // No GPS o andamento vem do estado salvo (sobrevive ao app ser fechado); no simulado, do estado local.
  const emAndamento = usandoGps ? gps.status !== 'parado' : started !== null;
  const rodando = usandoGps ? gps.status === 'rastreando' : running;
  const tipo = usandoGps && emAndamento ? gps.type : type;

  // No modo GPS a tela só precisa redesenhar o cronômetro; a distância vem do rastreador.
  useEffect(() => {
    if (!usandoGps || gps.status === 'parado') return;
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [usandoGps, gps.status]);

  useEffect(() => {
    if (usandoGps || !running) return;
    const factor = fast ? 60 : 1; // modo teste: 1 s real = 1 min de atividade
    const t = setInterval(() => {
      setElapsed((e) => e + factor);
      const mps = (SPEED_KMH[type] * 1000) / 3600;
      const jitter = 0.85 + Math.random() * 0.3;
      setDistance((d) => d + mps * factor * jitter);
    }, 1000);
    return () => clearInterval(t);
  }, [usandoGps, running, fast, type]);

  async function start() {
    if (usandoGps) {
      if (gps.status === 'pausado') {
        await resumeGps();
        return;
      }
      const perm = await requestGpsPermission();
      if (perm === 'negada' || perm === 'desligado') {
        Alert.alert('Localização', AVISO_PERMISSAO[perm]);
        return;
      }
      await startGps(type, perm, uid());
      return;
    }
    if (!started) setStarted({ at: new Date().toISOString(), clientId: uid() });
    setRunning(true);
  }

  function pause() {
    if (usandoGps) pauseGps();
    else setRunning(false);
  }

  async function send(input: ActivityInput) {
    setLastInput(input);
    try {
      await submit(input);
      router.push('/resultado');
    } catch (e) {
      // Sem internet a atividade fica na fila (ver backend/supabase.ts); outros erros só avisam.
      const msg = e instanceof Error ? e.message : 'Não foi possível enviar a atividade.';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Atividade', msg);
    }
  }

  async function finish() {
    let input: ActivityInput;
    if (usandoGps) {
      if (gps.status === 'parado') return;
      const tipoAtividade = gps.type;
      const r = await stopGps();
      const clientId = r.clientId ?? uid();
      // O trajeto fica só no aparelho (para o mapa no detalhe); o servidor recebe apenas o resumo.
      await salvarTrajeto(clientId, r.track.route).catch(() => undefined);
      input = {
        clientId,
        type: tipoAtividade,
        distanceM: Math.round(r.track.distanceM),
        durationS: r.durationS,
        startedAt: new Date(r.startedAt).toISOString(),
        finishedAt: new Date().toISOString(),
        source: 'gps',
        gps: trackSummary(r.track),
      };
    } else {
      if (!started) return;
      setRunning(false);
      input = {
        clientId: started.clientId,
        type,
        distanceM: Math.round(distance),
        durationS: Math.max(1, Math.round(elapsed)),
        startedAt: started.at,
        finishedAt: new Date().toISOString(),
        source: 'simulado',
      };
    }
    setStarted(null);
    setElapsed(0);
    setDistance(0);
    await send(input);
  }

  function suspicious() {
    const now = Date.now();
    send({
      clientId: uid(), type: 'caminhada', distanceM: 5000, durationS: 300,
      startedAt: new Date(now - 300_000).toISOString(), finishedAt: new Date(now).toISOString(),
    });
  }

  const label = tipo === 'caminhada' ? 'caminhada' : 'corrida';
  const shownDistance = usandoGps ? gps.track.distanceM : distance;
  const shownElapsed = usandoGps ? elapsedS(gps) : elapsed;
  const progress = Math.min(1, shownDistance / 3000);
  const pontosMapa = usandoGps ? (gps.track.route.length ? gps.track.route : gps.track.last ? [gps.track.last] : []) : [];
  const sinal = gps.track.lastAcc;
  const semanaAtual = resumo(db.activities, 'semana');
  const chipGps = !usandoGps
    ? 'GPS simulado'
    : gps.status === 'parado'
      ? 'GPS real'
      : sinal == null
        ? 'Procurando sinal…'
        : `GPS · ±${Math.round(sinal)} m`;

  return (
    <Screen>
      <H1>Atividades</H1>
      <Segmented
        options={[{ value: 'caminhada', label: 'Caminhada' }, { value: 'corrida', label: 'Corrida' }]}
        value={tipo}
        onChange={(v) => !emAndamento && setType(v)}
      />
      {gpsAvailable && modoTeste && (
        <Segmented
          options={[{ value: 'gps', label: 'GPS real' }, { value: 'simulado', label: 'Simulado (teste)' }]}
          value={fonte}
          onChange={(v) => !emAndamento && setFonte(v)}
        />
      )}

      <View style={st.map}>
        {pontosMapa.length > 0 ? (
          <MapaTrajeto route={pontosMapa} height={190} />
        ) : (
        <Svg width="100%" height="100%" viewBox="0 0 350 190" preserveAspectRatio="xMidYMid slice">
          <Path d="M0 40 H350 M0 100 H350 M0 160 H350 M60 0 V190 M150 0 V190 M250 0 V190" stroke="#FFFFFF" strokeWidth={10} />
          {usandoGps ? null : (
            <>
              <Path d="M60 160 V100 H150 V40 H250 V100" fill="none" stroke={colors.track} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
              <Path
                d="M60 160 V100 H150 V40 H250 V100"
                fill="none" stroke={colors.primary} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray={`${Math.round(progress * 410)} 410`}
              />
              <Circle cx={60} cy={160} r={9} fill="#FFFFFF" stroke={colors.primary} strokeWidth={4} />
            </>
          )}
        </Svg>
        )}
        <View style={[st.mapChip, { left: 12 }]}>
          <Icon name="lock" size={13} />
          <Text style={st.mapChipText}>Trajeto privado · só você vê</Text>
        </View>
        <View style={[st.mapChip, { right: 12, backgroundColor: colors.ink }]}>
          <Text style={[st.mapChipText, { color: '#FFFFFF' }]}>{chipGps}</Text>
        </View>
      </View>

      <Row>
        <Stat label="Distância" value={formatKm(shownDistance)} unit="km" />
        <Stat label="Tempo" value={formatDuration(shownElapsed)} />
        <Stat label="Ritmo" value={formatPace(shownDistance, shownElapsed)} />
      </Row>
      {usandoGps && gps.restaurada && emAndamento && (
        <Card style={{ backgroundColor: colors.butter }}>
          <Text style={st.strong}>Atividade recuperada</Text>
          <Body style={{ fontSize: 12, lineHeight: 16 }}>
            O app foi fechado durante a atividade. Ela continuou de onde parou; o trecho em que o app ficou fechado pode não
            ter sido medido.
          </Body>
        </Card>
      )}
      {usandoGps && emAndamento && gps.permission === 'so-com-app-aberto' && (
        <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
          Sem permissão de localização “o tempo todo”: mantenha o app aberto e a tela ligada durante a atividade.
        </Body>
      )}

      <Row>
        <Button
          style={{ flex: 1 }}
          variant={rodando ? 'butter' : 'mint'}
          label={rodando ? 'Pausar' : emAndamento ? 'Retomar' : `Iniciar ${label}`}
          onPress={rodando ? pause : start}
        />
        {emAndamento && (
          <Pressable accessibilityRole="button" accessibilityLabel="Finalizar e enviar atividade" onPress={finish} style={st.stop}>
            <View style={{ width: 16, height: 16, borderRadius: 3, backgroundColor: '#FFFFFF' }} />
          </Pressable>
        )}
      </Row>

      {modoTeste && (
        <Card style={{ gap: 10 }}>
          {!usandoGps && <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={st.strong}>Modo teste</Text>
              <Body muted style={{ fontSize: 12, lineHeight: 16 }}>1 segundo real conta como 1 minuto de atividade.</Body>
            </View>
            <Switch value={fast} onValueChange={setFast} trackColor={{ true: colors.primary, false: colors.track }} accessibilityLabel="Modo teste" />
          </Row>}
          <Row style={{ flexWrap: 'wrap' }}>
            <Button small variant="light" style={st.outline} label="Simular atividade suspeita" onPress={suspicious} />
            <Button small variant="light" style={st.outline} label="Reenviar a última" disabled={!lastInput} onPress={() => lastInput && send(lastInput)} />
            <Button small variant="light" style={st.outline} label="Zerar dados de teste" onPress={() => { setLastInput(null); void apagarTrajetos(); reset(); }} />
          </Row>
        </Card>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Estatísticas e recordes. Nesta semana: ${formatKm(semanaAtual.atual.metros)} km`}
        onPress={() => router.push('/estatisticas')}
        style={({ pressed }) => [st.statsCard, pressed && { opacity: 0.85 }]}>
        <View style={{ flex: 1 }}>
          <Text style={st.strong}>Estatísticas e recordes</Text>
          <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
            Nesta semana: {formatKm(semanaAtual.atual.metros)} km em {semanaAtual.atual.atividades}{' '}
            {semanaAtual.atual.atividades === 1 ? 'atividade' : 'atividades'}
          </Body>
        </View>
        <Icon name="chevron" size={20} />
      </Pressable>

      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <H2>Histórico</H2>
        {db.activities.length > 5 && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/estatisticas')} hitSlop={10}>
            <Text style={st.link}>Ver tudo</Text>
          </Pressable>
        )}
      </Row>
      <View style={{ gap: 8, marginTop: -6 }}>
        {db.activities.length === 0 && <Body muted>Nenhuma atividade ainda. Que tal a primeira caminhada?</Body>}
        {db.activities.slice(0, 5).map((a) => (
          <LinhaAtividade key={a.id} a={a} />
        ))}
      </View>
    </Screen>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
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
  map: { height: 190, borderRadius: radius.lg, backgroundColor: '#E9F3EF', overflow: 'hidden' },
  mapChip: { position: 'absolute', top: 12, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.card, borderRadius: radius.pill },
  mapChipText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.ink },
  stat: { flex: 1, padding: 12, backgroundColor: colors.card, borderRadius: 18 },
  statValue: { fontFamily: fonts.display, fontSize: 22, color: colors.ink, marginTop: 2 },
  stop: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  strong: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  outline: { borderWidth: 1, borderColor: colors.line },
  statsCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, backgroundColor: colors.lilacSoft, borderRadius: radius.md },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primaryInk },
});
