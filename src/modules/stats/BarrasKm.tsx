// Gráfico de barras de km por dia (semana ou mês), desenhado em SVG.
import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import type { Barra } from '@/modules/stats/stats';
import { colors, fonts } from '@/theme';
import { formatKm } from '@/utils/dates';

const ALTURA = 120;

export function BarrasKm({ barras }: { barras: Barra[] }) {
  const [w, setW] = useState(0);
  const max = Math.max(1000, ...barras.map((b) => b.metros));
  const n = barras.length;
  const slot = w / n;
  const largura = Math.max(3, Math.min(26, slot * 0.62));
  const melhor = barras.reduce((m, b) => (b.metros > m.metros ? b : m), barras[0]);
  const total = barras.reduce((s, b) => s + b.metros, 0);

  return (
    <View accessible accessibilityLabel={`Gráfico de km por dia. Total ${formatKm(total)} km.`}>
      <View style={{ height: ALTURA }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w > 0 && (
          <Svg width={w} height={ALTURA}>
            <Line x1={0} x2={w} y1={ALTURA - 0.5} y2={ALTURA - 0.5} stroke={colors.line} strokeWidth={1} />
            {barras.map((b, i) => {
              const h = b.metros > 0 ? Math.max(4, ((ALTURA - 18) * b.metros) / max) : 0;
              const x = i * slot + (slot - largura) / 2;
              const cor = b.hoje ? colors.primary : b.metros > 0 ? colors.lilac : colors.track;
              return h > 0 ? (
                <Rect key={b.key} x={x} y={ALTURA - h} width={largura} height={h} rx={Math.min(6, largura / 2)} fill={cor} />
              ) : (
                <Rect key={b.key} x={x} y={ALTURA - 3} width={largura} height={3} rx={1.5} fill={b.futuro ? 'transparent' : colors.track} />
              );
            })}
          </Svg>
        )}
        {w > 0 && melhor.metros > 0 && (
          <Text
            style={{
              position: 'absolute',
              top: Math.max(0, ALTURA - Math.max(4, ((ALTURA - 18) * melhor.metros) / max) - 16),
              left: Math.min(w - 44, Math.max(0, barras.indexOf(melhor) * slot + slot / 2 - 22)),
              width: 44,
              textAlign: 'center',
              fontFamily: fonts.semibold,
              fontSize: 10,
              color: colors.muted,
            }}>
            {formatKm(melhor.metros)}
          </Text>
        )}
      </View>
      <View style={{ height: 16, marginTop: 6 }}>
        {w > 0 &&
          barras.map((b, i) =>
            b.label ? (
              <Text
                key={b.key}
                style={{ position: 'absolute', left: i * slot + slot / 2 - 14, width: 28, textAlign: 'center', fontFamily: b.hoje ? fonts.bold : fonts.regular, fontSize: 11, color: b.hoje ? colors.primary : colors.muted }}>
                {b.label}
              </Text>
            ) : null,
          )}
      </View>
    </View>
  );
}
