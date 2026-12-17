import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGame } from '@/stores/game';
import { Icon } from '@/components/ui';
import { colors, fonts } from '@/theme';

const TABS = [
  { name: 'index', title: 'Início', icon: 'home' },
  { name: 'avatar', title: 'Avatar', icon: 'avatar' },
  { name: 'atividades', title: 'Atividades', icon: 'pulse' },
  { name: 'colecoes', title: 'Coleções', icon: 'grid' },
  { name: 'social', title: 'Social', icon: 'heart' },
] as const;

export default function TabLayout() {
  const onboarded = useGame((s) => Boolean(s.db?.profile.onboardedAt));
  // Espaço da barra de navegação do Android (botões ou gestos): a barra de abas fica acima dela.
  const { bottom } = useSafeAreaInsets();
  // Primeiro acesso: o personagem é criado antes de qualquer outra tela.
  if (!onboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: '#5E5573',
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line, height: 64 + Math.max(bottom, 8), paddingTop: 8, paddingBottom: Math.max(bottom, 8) },
        sceneStyle: { backgroundColor: colors.ground },
      }}>
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, focused }) => {
              const c = typeof color === 'string' ? color : colors.ink;
              return <Icon name={t.icon} color={c} fill={focused && t.icon === 'heart' ? c : 'none'} />;
            },
          }}
        />
      ))}
    </Tabs>
  );
}
