// Registro de atividade. No celular (versão de desenvolvimento) usa o GPS real, inclusive com a
// tela bloqueada; o modo simulado continua disponível para testes (e é o único no navegador).
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Animated, AppState, Platform, Pressable, StyleSheet, Switch, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Body, Button, Card, H1, H2, Icon, Row, Screen, Segmented } from '@/components/ui';
import { useDb } from '@/hooks/useDerived';
import { elapsedS, useGps } from '@/modules/activities/gps/store';
import { trackSummary, type GpsPoint } from '@/modules/activities/gps/track';
import {
  abrirConfiguracoes, gpsAvailable, ligarLocalizacao, pauseGps, permissaoSemServico, posicaoAtual, requestGpsPermission, resumeGps,
  startGps, stopGps,
} from '@/modules/activities/gps/tracker';
import { BotaoSegurar } from '@/modules/activities/BotaoSegurar';
import { MapaTrajeto } from '@/modules/activities/MapaTrajeto';
import { VALIDATION_RULES } from '@/modules/activities/validation';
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

type Escolha = 'continuar' | 'descartar' | 'enviar';

/** Atividade abaixo da distância mínima: pergunta antes de enviar (senão vira "Rejeitada" no histórico). */
function perguntarCurta(): Promise<Escolha> {
  const titulo = 'Atividade muito curta';
  const msg = `Com menos de ${VALIDATION_RULES.minDistanceM} m ela não conta. Quer continuar ou descartar?`;
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${titulo}\n\n${msg}\n\nOK descarta; Cancelar continua.`) ? 'descartar' : 'continuar');
  return new Promise((resolve) => {
    Alert.alert(
      titulo,
      msg,
      [
        ...(modoTeste ? [{ text: 'Enviar (teste)', onPress: () => resolve('enviar') }] : []),
        { text: 'Descartar', style: 'destructive' as const, onPress: () => resolve('descartar') },
        { text: 'Continuar', style: 'cancel' as const, onPress: () => resolve('continuar') },
      ],
      { cancelable: true, onDismiss: () => resolve('continuar') },
    );
  });
}

/** Pergunta com um botão que leva direto à tela certa do sistema. */
function avisoLocalizacao(mensagem: string, oQue: 'localizacao' | 'permissao') {
  Alert.alert('Localização', mensagem, [
    { text: 'Agora não', style: 'cancel' },
    { text: 'Abrir configurações', onPress: () => void abrirConfiguracoes(oQue) },
  ]);
}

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
  /** Onde o celular está, para o mapa antes de iniciar (só com permissão já dada e GPS ligado). */
  const [aqui, setAqui] = useState<GpsPoint | null>(null);
  /** Dica "segure para finalizar", mostrada depois de um toque rápido no botão de parar. */
  const [dicaParar, setDicaParar] = useState(false);
  const { height: alturaTela } = useWindowDimensions();
  const [piscar] = useState(() => new Animated.Value(1));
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

  // Pausado: o cronômetro pisca de leve, como nos relógios de corrida.
  const estaPausado = emAndamento && !rodando;
  useEffect(() => {
    if (!estaPausado) {
      piscar.setValue(1);
      return;
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(piscar, { toValue: 0.3, duration: 600, useNativeDriver: true }),
        Animated.timing(piscar, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [estaPausado, piscar]);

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

  // Posição atual no mapa antes de iniciar: ao abrir a tela e ao voltar das configurações do celular.
  const atualizarAqui = useCallback(() => {
    if (!usandoGps || useGps.getState().status !== 'parado') return;
    // Primeiro a posição guardada (aparece na hora); depois uma leitura nova do GPS, que mostra o sinal real.
    void posicaoAtual('rapida').then((p) => {
      setAqui(p);
      if (!p) return;
      void posicaoAtual('precisa').then((q) => q && useGps.getState().status === 'parado' && setAqui(q));
    });
  }, [usandoGps]);
  useFocusEffect(atualizarAqui);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && atualizarAqui());
    return () => sub.remove();
  }, [atualizarAqui]);

  async function start() {
    if (usandoGps) {
      if (gps.status === 'pausado') {
        await resumeGps();
        return;
      }
      let perm = await requestGpsPermission();
      if (perm === 'desligado') {
        // Localização desligada: pede ao sistema para ligar ali mesmo. Se ligou, continua iniciando; se a pessoa
        // recusou na janela, respeita; só sem a janela do sistema oferece abrir as configurações.
        const r = await ligarLocalizacao();
        if (r === 'recusada') return;
        if (r === 'sem-janela') {
          avisoLocalizacao('A localização do celular está desligada. Ligue para medir sua atividade pelo GPS.', 'localizacao');
          return;
        }
        perm = await requestGpsPermission();
        // Ligou, mas o sistema ainda não confirmou: começa assim mesmo (o GPS passa a entregar leituras em seguida).
        if (perm === 'desligado') perm = await permissaoSemServico();
      }
      if (perm === 'negada') {
        avisoLocalizacao('O app precisa de acesso à localização para medir a atividade. Libere nas configurações.', 'permissao');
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
    setDicaParar(false);
    const metros = usandoGps ? gps.track.distanceM : distance;
    let escolha: Escolha = 'enviar';
    if (metros < VALIDATION_RULES.minDistanceM) {
      escolha = await perguntarCurta();
      if (escolha === 'continuar') return;
    }
    if (escolha === 'descartar') {
      if (usandoGps) await stopGps();
      setRunning(false);
      setStarted(null);
      setElapsed(0);
      setDistance(0);
      atualizarAqui();
      return;
    }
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
      // O cronômetro simulado pode correr acelerado: o início é contado para trás a partir da duração simulada,
      // senão o servidor recusa por "duração maior que o tempo entre o início e o fim".
      const durationS = Math.max(1, Math.round(elapsed));
      const fim = Date.now();
      input = {
        clientId: started.clientId,
        type,
        distanceM: Math.round(distance),
        durationS,
        startedAt: new Date(fim - durationS * 1000).toISOString(),
        finishedAt: new Date(fim).toISOString(),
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
  const pontosMapa = !usandoGps
    ? []
    : gps.track.route.length
      ? gps.track.route
      : gps.track.last
        ? [gps.track.last]
        : gps.status === 'parado' && aqui
          ? [aqui]
          : [];
  // Precisão atual: durante a atividade, a última leitura; antes de iniciar, a posição mostrada no mapa.
  const sinal = gps.status === 'parado' ? (aqui && Number.isFinite(aqui.acc) ? aqui.acc : null) : gps.track.lastAcc;
  const qualidade = sinal == null ? null : sinal <= 15 ? 'bom' : sinal <= 30 ? 'ok' : 'fraco';
  const semanaAtual = resumo(db.activities, 'semana');
  const chipGps = !usandoGps
    ? 'GPS simulado'
    : sinal == null
      ? gps.status === 'parado' ? 'GPS' : 'Procurando sinal…'
      : `GPS · ±${Math.round(sinal)} m · ${qualidade}`;
  const chipFraco = usandoGps && qualidade === 'fraco';

  const pausado = emAndamento && !rodando;
  const Label = label === 'caminhada' ? 'Caminhada' : 'Corrida';
  // Em atividade o mapa ocupa boa parte da tela; antes de iniciar, um pouco menos.
  const alturaMapa = emAndamento ? Math.round(Math.min(460, Math.max(240, alturaTela * 0.4))) : 230;

  return (
    <Screen>
      {emAndamento ? (
        <View style={st.cabecalho}>
          <View style={[st.ponto, { backgroundColor: pausado ? colors.warn : colors.mintDeep }]} />
          <Text style={st.cabecalhoTexto}>{pausado ? `${Label} pausada` : label === 'caminhada' ? 'Caminhando' : 'Correndo'}</Text>
        </View>
      ) : (
        <H1>Atividades</H1>
      )}
      {!emAndamento && (
        <Segmented
          options={[{ value: 'caminhada', label: 'Caminhada' }, { value: 'corrida', label: 'Corrida' }]}
          value={tipo}
          onChange={setType}
        />
      )}
      {!emAndamento && gpsAvailable && modoTeste && (
        <Segmented
          options={[{ value: 'gps', label: 'GPS real' }, { value: 'simulado', label: 'Simulado (teste)' }]}
          value={fonte}
          onChange={setFonte}
        />
      )}

      <View style={[st.map, { height: alturaMapa }]}>
        <View style={{ flex: 1, opacity: pausado ? 0.55 : 1 }}>
          {pontosMapa.length > 0 ? (
            <MapaTrajeto route={pontosMapa} height={alturaMapa} seguir={emAndamento} aoVivo={usandoGps} />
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
        </View>
        <View style={[st.mapChip, { left: 12 }]} accessible accessibilityLabel="Trajeto privado: só você vê">
          <Icon name="lock" size={13} />
          <Text style={st.mapChipText}>Privado</Text>
        </View>
        <View style={[st.mapChip, { right: 12, backgroundColor: pausado ? colors.butter : chipFraco ? colors.peach : colors.ink }]}>
          <Text style={[st.mapChipText, { color: pausado || chipFraco ? colors.ink : '#FFFFFF' }]}>{pausado ? 'Pausado' : chipGps}</Text>
        </View>
      </View>

      {emAndamento ? (
        <View style={st.painel}>
          <Text style={st.kmGrande} accessibilityLabel={`${formatKm(shownDistance)} quilômetros`}>
            {formatKm(shownDistance)}
            <Text style={st.kmUnidade}> km</Text>
          </Text>
          <Row style={{ justifyContent: 'center', gap: 28 }}>
            <View style={{ alignItems: 'center' }}>
              <Animated.Text style={[st.painelValor, { opacity: piscar }]}>{formatDuration(shownElapsed)}</Animated.Text>
              <Text style={st.painelRotulo}>Tempo</Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Text style={st.painelValor}>{formatPace(shownDistance, shownElapsed)}</Text>
              <Text style={st.painelRotulo}>Ritmo /km</Text>
            </View>
          </Row>
        </View>
      ) : (
        <Row>
          <Stat label="Distância" value={formatKm(shownDistance)} unit="km" />
          <Stat label="Tempo" value={formatDuration(shownElapsed)} />
          <Stat label="Ritmo" value={formatPace(shownDistance, shownElapsed)} />
        </Row>
      )}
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

      {emAndamento ? (
        <View style={{ gap: 6 }}>
          <Row style={{ alignItems: 'center', gap: 14 }}>
            <Button
              style={{ flex: 1, minHeight: 72 }}
              variant={rodando ? 'butter' : 'mint'}
              label={rodando ? 'Pausar' : 'Retomar'}
              onPress={rodando ? pause : start}
            />
            <BotaoSegurar onConcluir={() => void finish()} onToqueCurto={() => setDicaParar(true)} />
          </Row>
          <Body muted style={{ fontSize: 12, textAlign: 'right', opacity: dicaParar ? 1 : 0.7 }}>
            {dicaParar ? 'Segure o botão ■ por 1 segundo para finalizar' : 'Segure ■ para finalizar'}
          </Body>
        </View>
      ) : (
        <Button variant="mint" style={{ minHeight: 64 }} label={`Iniciar ${label}`} onPress={start} />
      )}

      {!emAndamento && Platform.OS === 'android' && (
        <Button variant="light" label="Importar treino do relógio" onPress={() => router.push('/importar')} />
      )}

      {!emAndamento && modoTeste && (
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

      {!emAndamento && (
        <>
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
        </>
      )}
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
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 6, paddingRight: 76, minHeight: 52 },
  ponto: { width: 12, height: 12, borderRadius: 6 },
  cabecalhoTexto: { fontFamily: fonts.display, fontSize: 24, color: colors.ink },
  painel: { alignItems: 'center', gap: 8, paddingVertical: 6 },
  kmGrande: { fontFamily: fonts.display, fontSize: 64, color: colors.ink, letterSpacing: -2, lineHeight: 70 },
  kmUnidade: { fontFamily: fonts.displaySemi, fontSize: 22, letterSpacing: 0 },
  painelValor: { fontFamily: fonts.display, fontSize: 28, color: colors.ink },
  painelRotulo: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  strong: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  outline: { borderWidth: 1, borderColor: colors.line },
  statsCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, backgroundColor: colors.lilacSoft, borderRadius: radius.md },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primaryInk },
});
