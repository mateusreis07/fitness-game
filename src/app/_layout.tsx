import { BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import '@/modules/activities/gps/tracker';
import { aoTocarLembrete, carregarLembrete, reagendarLembretes, useLembrete } from '@/modules/habits/lembrete';
import { Text, View } from 'react-native';
import { Body, Button } from '@/components/ui';
import { usandoNuvem } from '@/services/backend';
import { useAuth } from '@/stores/auth';
import { useGame } from '@/stores/game';
import { colors, fonts } from '@/theme';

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
  const temDb = useGame((s) => s.db !== null);
  const erroCarga = useGame((s) => s.erroCarga);
  const init = useGame((s) => s.init);
  const limpar = useGame((s) => s.limpar);
  const iniciarAuth = useAuth((s) => s.init);
  const authPronto = useAuth((s) => s.carregado);
  const userId = useAuth((s) => s.session?.user.id ?? null);
  const sair = useAuth((s) => s.sair);
  // Sem Supabase configurado não há conta: o jogo roda direto no aparelho.
  const logado = !usandoNuvem || userId !== null;

  useEffect(() => iniciarAuth(), [iniciarAuth]);

  useEffect(() => {
    void carregarLembrete();
    return aoTocarLembrete((url) => router.push(url as '/atividades'));
  }, []);

  // Carrega o jogo de quem entrou; ao sair (ou trocar de conta), esquece o estado anterior.
  useEffect(() => {
    if (!authPronto) return;
    limpar();
    if (logado) void init();
  }, [authPronto, logado, userId, init, limpar]);

  const ready = authPronto && (!logado || temDb || erroCarga !== null);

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

  if (logado && !temDb && erroCarga) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.ground, padding: 24, justifyContent: 'center', gap: 14 }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 24, color: colors.ink }}>Não deu para abrir seu jogo</Text>
        <Body muted>{erroCarga} Verifique a internet e tente de novo.</Body>
        <Button label="Tentar de novo" onPress={() => void init()} />
        <Button variant="light" label="Sair da conta" onPress={() => void sair()} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.ground } }}>
        <Stack.Protected guard={logado && temDb}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="perfil" options={{ headerShown: false }} />
          <Stack.Screen name="resultado" options={{ presentation: 'modal', headerShown: false }} />
          <Stack.Screen name="studio" options={{ presentation: 'modal', headerShown: false }} />
          <Stack.Screen name="estatisticas" options={{ headerShown: false }} />
          <Stack.Screen name="atividade/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="post/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="u/[username]" options={{ headerShown: false }} />
          <Stack.Screen name="novidades/[username]" options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }} />
          <Stack.Screen name="pessoas" options={{ headerShown: false }} />
          <Stack.Screen name="conexoes" options={{ headerShown: false }} />
          <Stack.Screen name="bloqueados" options={{ headerShown: false }} />
          <Stack.Screen name="publicar" options={{ headerShown: false, presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={!logado}>
          <Stack.Screen name="entrar" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
