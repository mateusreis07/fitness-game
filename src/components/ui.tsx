import { BottomTabBarHeightContext } from 'expo-router/tabs';
import { useContext, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors, fonts, radius, rarityStyle } from '@/theme';
import type { Rarity } from '@/types';

export function Screen({ children, scroll = true, refreshing, onRefresh }: { children: ReactNode; scroll?: boolean; refreshing?: boolean; onRefresh?: () => void }) {
  // Nas abas, a barra de abas já fica acima da navegação do Android; nas outras telas (perfil,
  // resultado, entrar…) o fim do conteúdo precisa de folga para não ficar atrás dela.
  const dentroDasAbas = useContext(BottomTabBarHeightContext) !== undefined;
  const { bottom } = useSafeAreaInsets();
  const folga = dentroDasAbas ? 0 : bottom;
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.ground }}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[s.screen, folga > 0 && { paddingBottom: (s.screen.paddingBottom ?? 0) + folga }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} /> : undefined}>
          {children}
        </ScrollView>
      ) : (
        <View style={[s.screen, { flex: 1 }, folga > 0 && { paddingBottom: (s.screen.paddingBottom ?? 0) + folga }]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function H1({ children }: { children: ReactNode }) {
  return <Text style={s.h1} accessibilityRole="header">{children}</Text>;
}

export function H2({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.h2, style]} accessibilityRole="header">{children}</Text>;
}

export function Body({ children, style, muted }: { children: ReactNode; style?: StyleProp<TextStyle>; muted?: boolean }) {
  return <Text style={[s.body, muted && { color: colors.muted }, style]}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Row({ children, style, gap = 8, accessibilityLabel }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number; accessibilityLabel?: string }) {
  return <View accessibilityLabel={accessibilityLabel} style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function ProgressBar({ ratio, color = colors.primary, height = 8 }: { ratio: number; color?: string; height?: number }) {
  return (
    <View style={{ height, backgroundColor: colors.track, borderRadius: radius.pill, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(Math.min(1, Math.max(0, ratio)) * 100)}%`, height, backgroundColor: color, borderRadius: radius.pill }} />
    </View>
  );
}

export function Badge({ label, fg, bg }: { label: string; fg: string; bg: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: bg }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: fg }}>{label}</Text>
    </View>
  );
}

export function RarityBadge({ rarity }: { rarity: Rarity }) {
  const r = rarityStyle[rarity];
  return <Badge label={r.label} fg={r.fg} bg={r.bg} />;
}

export function CoinPill({ value }: { value: number }) {
  return (
    <View style={s.pill} accessibilityLabel={`${value} moedas`}>
      <CoinIcon />
      <Text style={s.pillText}>{value.toLocaleString('pt-BR')}</Text>
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'dark',
  disabled,
  style,
  small,
}: {
  label: string;
  onPress?: () => void;
  variant?: 'dark' | 'mint' | 'light' | 'butter';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const bg = { dark: colors.ink, mint: colors.mint, light: colors.card, butter: colors.coin }[variant];
  const fg = variant === 'dark' ? '#FFFFFF' : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        s.button,
        small ? { minHeight: 44, paddingHorizontal: 16 } : { minHeight: 56, paddingHorizontal: 22 },
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        style,
      ]}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: small ? 14 : 17, color: fg }}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={s.segment} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[s.segmentItem, on && { backgroundColor: colors.ink }]}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: on ? '#FFFFFF' : colors.ink }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={[s.chip, on && { backgroundColor: colors.ink }]}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: on ? '#FFFFFF' : colors.ink }}>{label}</Text>
    </Pressable>
  );
}

export function Swatch({ color, on, onPress, label }: { color: string; on: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress} style={[s.swatchWrap, on && { borderColor: colors.primary }]}>
      <View style={[s.swatch, { backgroundColor: color }]} />
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  error,
  hint,
  placeholder,
  maxLength,
  autoCapitalize = 'sentences',
  prefix,
  secure,
  keyboardType,
  autoComplete,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  error?: string | null;
  hint?: string;
  placeholder?: string;
  maxLength?: number;
  autoCapitalize?: 'none' | 'sentences' | 'words';
  prefix?: string;
  /** Campo de senha (texto oculto). */
  secure?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoComplete?: 'email' | 'password' | 'new-password' | 'off';
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.fieldLabel}>{label}</Text>
      <View style={[s.field, error ? { borderColor: colors.danger } : null]}>
        {prefix && <Text style={[s.fieldInput, { color: colors.muted, flex: 0 }]}>{prefix}</Text>}
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#8E86A0"
          maxLength={maxLength}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          secureTextEntry={secure}
          keyboardType={keyboardType}
          autoComplete={autoComplete}
          style={s.fieldInput}
        />
      </View>
      {error ? <Text style={[s.fieldHint, { color: colors.danger }]}>{error}</Text> : hint ? <Text style={s.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

export function CoinIcon({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Circle cx={10} cy={10} r={9} fill={colors.coin} />
      <Circle cx={10} cy={10} r={5.5} fill="none" stroke="#C98A00" strokeWidth={2} />
    </Svg>
  );
}

type IconName = 'home' | 'avatar' | 'pulse' | 'grid' | 'heart' | 'lock' | 'chevron' | 'comment' | 'share' | 'flame';

export function Icon({ name, size = 22, color = colors.ink, fill = 'none' }: { name: IconName; size?: number; color?: string; fill?: string }) {
  const p = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'home' && <Path {...p} d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />}
      {name === 'avatar' && (
        <>
          <Circle {...p} cx={12} cy={8} r={4.5} />
          <Path {...p} d="M4 21c1-4.5 4.2-7 8-7s7 2.5 8 7" />
        </>
      )}
      {name === 'pulse' && <Path {...p} d="M3 12h4l3-7 4 14 3-7h4" />}
      {name === 'grid' && (
        <>
          <Rect {...p} x={3} y={3} width={7.5} height={7.5} rx={2} />
          <Rect {...p} x={13.5} y={3} width={7.5} height={7.5} rx={2} />
          <Rect {...p} x={3} y={13.5} width={7.5} height={7.5} rx={2} />
          <Rect {...p} x={13.5} y={13.5} width={7.5} height={7.5} rx={2} />
        </>
      )}
      {name === 'heart' && <Path {...p} fill={fill} d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />}
      {name === 'lock' && (
        <>
          <Rect {...p} x={5} y={11} width={14} height={10} rx={2} />
          <Path {...p} d="M8 11V8a4 4 0 0 1 8 0v3" />
        </>
      )}
      {name === 'chevron' && <Path {...p} d="M9 6l6 6-6 6" />}
      {name === 'comment' && <Path {...p} d="M4 5h16v11H9l-5 4z" />}
      {name === 'flame' && (
        <Path {...p} fill={fill} d="M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-3.2 2.2-5.3 3.6-7.6.4 1.6 1.3 2.7 2.4 3.2C11.7 7.4 13 5 15.4 3c-.3 2.9.9 4.8 2.1 6.6 1 1.5 1.9 3 1.9 5.2C19.4 18.4 16.2 21 12 21z" />
      )}
      {name === 'share' && <Path {...p} d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />}
    </Svg>
  );
}

const s = StyleSheet.create({
  screen: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, gap: 14 },
  h1: { fontFamily: fonts.display, fontSize: 26, color: colors.ink, letterSpacing: -0.5 },
  h2: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 14, color: colors.ink, lineHeight: 20 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: 14 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.card, borderRadius: radius.pill },
  pillText: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  button: { borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', padding: 4, gap: 4, backgroundColor: colors.card, borderRadius: radius.pill },
  segmentItem: { flex: 1, minHeight: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.card, justifyContent: 'center' },
  swatchWrap: { padding: 3, borderRadius: 26, borderWidth: 3, borderColor: 'transparent' },
  swatch: { width: 40, height: 40, borderRadius: 20 },
  fieldLabel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted },
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.card, borderWidth: 2, borderColor: colors.line },
  fieldInput: { flex: 1, fontFamily: fonts.medium, fontSize: 16, color: colors.ink, paddingVertical: 12 },
  fieldHint: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
});
