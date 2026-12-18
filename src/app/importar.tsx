// Importar do relógio: treinos que o app do relógio (Garmin, Samsung...) repassou ao Health Connect.
// O trajeto é lido aqui, a distância é recalculada e a atividade passa pelas mesmas regras do GPS do celular.
// O trajeto fica só no aparelho; o servidor recebe o resumo e o nome do app de origem.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, H1, Row, Screen } from '@/components/ui';
import {
  converterTreino,
  idDaImportacao,
  motivoParaNaoImportar,
  nomeDaOrigem,
} from '@/modules/activities/relogio/converter';
import {
  abrirHealthConnect,
  disponibilidade,
  listarTreinos,
  pedirPermissao,
  pedirTrajeto,
  temPermissao,
  type Disponibilidade,
  type TreinoRelogio,
} from '@/modules/activities/relogio/healthConnect';
import { salvarTrajeto } from '@/modules/activities/trajetos';
import { useGame } from '@/stores/game';
import { colors, fonts } from '@/theme';
import { avisar } from '@/utils/avisar';
import { formatDuration } from '@/utils/dates';

type Estado =
  | { fase: 'carregando' }
  | { fase: 'indisponivel'; motivo: Disponibilidade }
  | { fase: 'sem-permissao' }
  | { fase: 'lista'; treinos: TreinoRelogio[] }
  | { fase: 'erro'; msg: string };

const TEXTO_INDISPONIVEL: Record<Disponibilidade, string> = {
  ok: '',
  'sem-modulo': 'Esta versão do app ainda não sabe ler o Health Connect. Instale a versão nova do app de testes.',
  instalar: 'Instale o app Health Connect, do Google, na Play Store. Depois, no app do seu relógio, ative o envio dos treinos para o Health Connect.',
  atualizar: 'Atualize o app Health Connect na Play Store e volte aqui.',
  indisponivel: 'A importação do relógio por enquanto só funciona no Android.',
};

function quando(iso: string) {
  const d = new Date(iso);
  const hoje = new Date();
  const ontem = new Date(hoje.getTime() - 86_400_000);
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === hoje.toDateString()) return `hoje, ${hora}`;
  if (d.toDateString() === ontem.toDateString()) return `ontem, ${hora}`;
  return `${d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}, ${hora}`;
}

export default function Importar() {
  const submit = useGame((s) => s.submitActivity);
  const atividades = useGame((s) => s.db?.activities);
  const [estado, setEstado] = useState<Estado>({ fase: 'carregando' });
  const [enviando, setEnviando] = useState<string | null>(null);
  const fechar = () => (router.canGoBack() ? router.back() : router.replace('/atividades'));

  const carregar = useCallback(async () => {
    try {
      const disp = await disponibilidade();
      if (disp !== 'ok') return setEstado({ fase: 'indisponivel', motivo: disp });
      if (!(await temPermissao())) return setEstado({ fase: 'sem-permissao' });
      setEstado({ fase: 'lista', treinos: await listarTreinos(7) });
    } catch (e) {
      setEstado({ fase: 'erro', msg: e instanceof Error ? e.message : 'Não foi possível ler o Health Connect.' });
    }
  }, []);

  // Recarrega ao voltar (ex.: depois de ajustar permissões no Health Connect).
  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar]),
  );

  async function permitir() {
    try {
      if (await pedirPermissao()) await carregar();
      else avisar('Sem a permissão, o app não consegue ver os treinos do relógio. Você pode permitir depois no Health Connect.');
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'Não foi possível pedir a permissão.');
    }
  }

  async function importar(t: TreinoRelogio) {
    setEnviando(t.id);
    try {
      const pontos = t.trajeto === 'ok' ? t.rota : await pedirTrajeto(t.id);
      if (pontos.length < 2) {
        avisar('Sem o trajeto GPS o treino não pode ser conferido. Toque em Importar de novo e permita o acesso ao trajeto.');
        return;
      }
      const { input, rota } = converterTreino(t, pontos);
      await salvarTrajeto(input.clientId, rota).catch(() => undefined);
      await submit(input);
      router.replace('/resultado');
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'Não foi possível importar o treino.');
    } finally {
      setEnviando(null);
    }
  }

  const jaImportados = new Set((atividades ?? []).map((a) => a.clientId));

  return (
    <Screen>
      {/* paddingRight: espaço para o botão flutuante de configurações. */}
      <Row style={{ justifyContent: 'space-between', paddingRight: 76 }}>
        <H1>Do relógio</H1>
        <Button small variant="light" label="Fechar" onPress={fechar} />
      </Row>
      <Body muted>
        Corridas e caminhadas dos últimos 7 dias que o app do seu relógio enviou ao Health Connect. Elas passam pelas
        mesmas regras do GPS do celular, e o trajeto fica só neste aparelho.
      </Body>

      {estado.fase === 'carregando' && <Body muted>Lendo os treinos…</Body>}

      {estado.fase === 'indisponivel' && (
        <Card style={{ gap: 8 }}>
          <Text style={st.titulo}>Health Connect indisponível</Text>
          <Body muted>{TEXTO_INDISPONIVEL[estado.motivo]}</Body>
        </Card>
      )}

      {estado.fase === 'sem-permissao' && (
        <Card style={{ gap: 10 }}>
          <Text style={st.titulo}>Permitir acesso aos treinos</Text>
          <Body muted>
            O app só lê seus treinos (tipo, horário e trajeto). Nada é gravado no Health Connect. O trajeto de cada treino
            é pedido na hora de importar.
          </Body>
          <Button variant="mint" label="Permitir acesso" onPress={permitir} />
        </Card>
      )}

      {estado.fase === 'erro' && (
        <Card style={{ gap: 8 }}>
          <Body muted>{estado.msg}</Body>
          <Button small variant="light" label="Tentar de novo" onPress={() => void carregar()} />
        </Card>
      )}

      {estado.fase === 'lista' && estado.treinos.length === 0 && (
        <Card style={{ gap: 8 }}>
          <Text style={st.titulo}>Nenhum treino nos últimos 7 dias</Text>
          <Body muted>
            Sincronize o relógio com o app dele e confira, nas configurações desse app, se o envio para o Health Connect
            está ligado.
          </Body>
          <Button small variant="light" label="Abrir Health Connect" onPress={abrirHealthConnect} />
        </Card>
      )}

      {estado.fase === 'lista' &&
        estado.treinos.map((t) => {
          const importado = jaImportados.has(idDaImportacao(t.id));
          const motivo = importado ? null : motivoParaNaoImportar(t, t.trajeto !== 'sem');
          const duracao = Math.max(0, (Date.parse(t.fim) - Date.parse(t.inicio)) / 1000);
          return (
            <Card key={t.id} style={{ gap: 8 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={st.titulo}>{t.tipo === 'corrida' ? 'Corrida' : t.tipo === 'caminhada' ? 'Caminhada' : 'Outro treino'}</Text>
                {importado && <Badge label="Já importado" fg={colors.success} bg={colors.successSoft} />}
              </Row>
              <Body muted style={{ fontSize: 13, lineHeight: 18 }}>
                {quando(t.inicio)} · {formatDuration(duracao)} · {nomeDaOrigem(t.origem) || 'app desconhecido'}
              </Body>
              {motivo ? (
                <View style={st.aviso}>
                  <Text style={st.avisoTexto}>{motivo}</Text>
                </View>
              ) : !importado ? (
                <Button
                  small
                  variant="mint"
                  label={enviando === t.id ? 'Importando…' : 'Importar'}
                  disabled={enviando != null}
                  onPress={() => void importar(t)}
                />
              ) : null}
            </Card>
          );
        })}

      {estado.fase === 'lista' && estado.treinos.length > 0 && (
        <Button small variant="light" label="Permissões no Health Connect" onPress={abrirHealthConnect} />
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  titulo: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  aviso: { backgroundColor: colors.warnSoft, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  avisoTexto: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.warn },
});
