// Linha do histórico: toca para abrir o detalhe da atividade.
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Icon } from '@/components/ui';
import { colors, fonts, radius } from '@/theme';
import type { Activity } from '@/types';
import { formatDuration, formatKm, relativeTime } from '@/utils/dates';

export function abrirAtividade(id: string) {
  router.push({ pathname: '/atividade/[id]', params: { id } });
}

export function LinhaAtividade({ a, recorde }: { a: Activity; recorde?: boolean }) {
  const nome = a.type === 'caminhada' ? 'Caminhada' : 'Corrida';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${nome} de ${formatKm(a.distanceM)} km, ${relativeTime(a.finishedAt)}. Abrir detalhes`}
      onPress={() => abrirAtividade(a.id)}
      style={({ pressed }) => [st.row, pressed && { opacity: 0.85 }]}>
      <View style={{ flex: 1 }}>
        <Text style={st.strong}>
          {nome} · {formatKm(a.distanceM)} km{recorde ? '  🏆' : ''}
        </Text>
        <Body muted style={{ fontSize: 12, lineHeight: 16 }}>
          {relativeTime(a.finishedAt)} · {formatDuration(a.durationS)}
          {a.status === 'aprovada' ? ` · +${a.xp} XP · +${a.coins} moedas` : ` · ${a.reason}`}
        </Body>
      </View>
      {a.status === 'aprovada' ? (
        <Badge label="Aprovada" fg={colors.success} bg={colors.successSoft} />
      ) : (
        <Badge label="Rejeitada" fg={colors.danger} bg={colors.dangerSoft} />
      )}
      <Icon name="chevron" size={18} color={colors.muted} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: colors.card, borderRadius: radius.md },
  strong: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
});
