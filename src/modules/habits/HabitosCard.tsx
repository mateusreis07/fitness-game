// Cartão do Início: ofensiva de dias seguidos, a semana atual e a meta semanal (editável).
import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, Card, Chip, Icon, ProgressBar, Row, Segmented } from '@/components/ui';
import { useHabits } from '@/hooks/useDerived';
import { useGame } from '@/stores/game';
import { colors, fonts, radius } from '@/theme';
import type { WeeklyGoal } from '@/types';
import { descreverMeta, goalReward, GOAL_OPTIONS } from './habits';
import { ativarLembrete, lembreteDisponivel, useLembrete } from './lembrete';
import { formatarHorario } from './lembreteTexto';

function mensagemOfensiva(atual: number, emRisco: boolean, hojeFeito: boolean, proximo: number | null): string {
  if (atual === 0) return 'Faça uma atividade hoje para começar uma ofensiva.';
  if (emRisco) return `Faça uma atividade hoje para manter a ofensiva de ${atual} ${atual === 1 ? 'dia' : 'dias'}.`;
  if (hojeFeito && proximo) return `Ofensiva garantida hoje. Próximo prêmio aos ${proximo} dias.`;
  return 'Ofensiva garantida hoje.';
}

const formatarProgresso = (g: WeeklyGoal, p: number) =>
  g.metric === 'dias' ? `${p} de ${g.target} dias` : `${p.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} de ${g.target} km`;

export function HabitosCard() {
  const { ofensiva: of, semana, meta } = useHabits();
  const setWeeklyGoal = useGame((s) => s.setWeeklyGoal);
  const activities = useGame((s) => s.db?.activities ?? []);
  const lembrete = useLembrete();
  const [editando, setEditando] = useState(false);
  const [metrica, setMetrica] = useState<WeeklyGoal['metric']>(meta.goal.metric);

  const chama = of.atual > 0 && !of.emRisco ? colors.coral : colors.muted;

  return (
    <Card style={{ gap: 12 }}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Row gap={10} style={{ alignItems: 'center', flexShrink: 1 }}>
          <View style={[st.flame, { backgroundColor: of.atual > 0 && !of.emRisco ? colors.peachSoft : colors.track }]}>
            <Icon name="flame" size={26} color={chama} fill={of.atual > 0 && !of.emRisco ? colors.peach : 'none'} />
          </View>
          <View style={{ flexShrink: 1 }}>
            <Text style={st.num} accessibilityLabel={`Ofensiva de ${of.atual} dias`}>
              {of.atual} <Text style={st.numUnit}>{of.atual === 1 ? 'dia seguido' : 'dias seguidos'}</Text>
            </Text>
            <Body muted style={{ fontSize: 12, lineHeight: 16 }}>Recorde: {of.recorde} {of.recorde === 1 ? 'dia' : 'dias'}</Body>
          </View>
        </Row>
      </Row>

      <Row gap={6} style={{ justifyContent: 'space-between' }} accessibilityLabel="Dias ativos nesta semana">
        {semana.map((d) => (
          <View key={d.key} style={{ alignItems: 'center', gap: 4, flex: 1 }}>
            <View
              style={[
                st.dia,
                d.ativo && { backgroundColor: colors.coral, borderColor: colors.coral },
                d.hoje && !d.ativo && { borderColor: colors.ink },
                d.futuro && { opacity: 0.45 },
              ]}>
              {d.ativo && <Text style={st.check}>✓</Text>}
            </View>
            <Text style={[st.diaLabel, d.hoje && { color: colors.ink, fontFamily: fonts.bold }]}>{d.label}</Text>
          </View>
        ))}
      </Row>
      <Body muted style={{ fontSize: 12, lineHeight: 16 }}>{mensagemOfensiva(of.atual, of.emRisco, of.hojeFeito, of.proximoMarco)}</Body>
      {lembreteDisponivel && lembrete.carregado && !lembrete.ativo && (
        <Row gap={10} style={{ flexWrap: 'wrap' }}>
          <Pressable accessibilityRole="button" onPress={() => void ativarLembrete(activities)} hitSlop={8}>
            <Text style={st.link}>
              {lembrete.negado ? 'Notificações bloqueadas · libere nas configurações' : `Me lembrar às ${formatarHorario(lembrete.hora, lembrete.minuto)}`}
            </Text>
          </Pressable>
          {!lembrete.negado && (
            <Pressable accessibilityRole="button" onPress={() => router.push('/perfil')} hitSlop={8}>
              <Text style={[st.link, { color: colors.muted }]}>Outro horário</Text>
            </Pressable>
          )}
        </Row>
      )}
      {lembreteDisponivel && lembrete.ativo && (
        <Pressable accessibilityRole="button" accessibilityLabel="Mudar horário do lembrete" onPress={() => router.push('/perfil')} hitSlop={8}>
          <Text style={[st.link, { color: colors.muted }]}>🔔 Lembrete às {formatarHorario(lembrete.hora, lembrete.minuto)} · mudar</Text>
        </Pressable>
      )}

      <View style={st.divider} />

      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flexShrink: 1 }}>
          <Text style={st.strong}>Meta da semana</Text>
          <Body muted style={{ fontSize: 12, lineHeight: 16 }}>{descreverMeta(meta.goal)}</Body>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Alterar meta da semana" onPress={() => setEditando((e) => !e)} hitSlop={10}>
          <Text style={st.link}>{editando ? 'Fechar' : 'Alterar'}</Text>
        </Pressable>
      </Row>
      <ProgressBar ratio={meta.ratio} color={meta.done ? colors.mintDeep : colors.primary} height={10} />
      <Row style={{ justifyContent: 'space-between' }}>
        <Body style={{ fontSize: 13 }}>{formatarProgresso(meta.goal, meta.progress)}</Body>
        <Body muted style={{ fontSize: 12 }}>
          {meta.claimed ? 'Bônus recebido ✓' : `Bônus: +${meta.reward.coins} moedas · +${meta.reward.xp} XP`}
        </Body>
      </Row>

      {editando && (
        <View style={{ gap: 8 }}>
          <Segmented
            options={[{ value: 'dias', label: 'Dias ativos' }, { value: 'km', label: 'Quilômetros' }]}
            value={metrica}
            onChange={setMetrica}
          />
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            {GOAL_OPTIONS[metrica].map((n) => {
              const g: WeeklyGoal = { metric: metrica, target: n };
              const on = meta.goal.metric === metrica && meta.goal.target === n;
              return (
                <Chip
                  key={n}
                  label={`${n} ${metrica === 'dias' ? 'dias' : 'km'} · +${goalReward(g).coins}`}
                  on={on}
                  onPress={() => {
                    void setWeeklyGoal(g);
                    setEditando(false);
                  }}
                />
              );
            })}
          </Row>
          <Body muted style={{ fontSize: 11, lineHeight: 15 }}>
            O bônus cresce com a meta e é pago uma vez por semana, quando você a cumpre.
          </Body>
        </View>
      )}
    </Card>
  );
}

const st = StyleSheet.create({
  flame: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  num: { fontFamily: fonts.display, fontSize: 26, color: colors.ink },
  numUnit: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  dia: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  check: { fontFamily: fonts.bold, fontSize: 14, color: '#FFFFFF' },
  diaLabel: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  divider: { height: 1, backgroundColor: colors.line },
  strong: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  link: { fontFamily: fonts.semibold, fontSize: 13, color: colors.primaryInk, borderRadius: radius.pill },
});
