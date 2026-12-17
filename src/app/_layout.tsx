import { BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import '@/modules/activities/gps/tracker';
import { aoTocarLembrete, carregarLembrete, reagendarLembretes, useLembrete } from '@/modules/habits/lembrete';
import { useGame } from '@/stores/game';
import { colors } from '@/theme';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = { anchor: '(tabs)' };

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const ready = useGame((s) => s.db !== null);
  const init = useGame((s) => s.init);

  useEffect(() => {
    init();
    void carregarLembrete();
    return aoTocarLembrete((url) => router.push(url as '/atividades'));
  }, [init]);

  // Reagenda o lembrete da ofensiva sempre que as atividades ou a preferência mudam.
  const activities = useGame((s) => s.db?.activities);
  const lembrete = useLembrete();
  useEffect(() => {
    if (activities && lembrete.carregado) void reagendarLembretes(activities).catch(() => {});
  }, [activities, lembrete.carregado, lembrete.ativo, lembrete.hora]);

  useEffect(() => {
    if (fontError) throw fontError;
  }, [fontError]);

  useEffect(() => {
    if (fontsLoaded && ready) SplashScreen.hideAsync();
  }, [fontsLoaded, ready]);

  if (!fontsLoaded || !ready) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.ground } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="perfil" options={{ headerShown: false }} />
        <Stack.Screen name="resultado" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="studio" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="estatisticas" options={{ headerShown: false }} />
        <Stack.Screen name="atividade/[id]" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}
