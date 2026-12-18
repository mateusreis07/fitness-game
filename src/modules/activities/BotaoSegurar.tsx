// Botão de finalizar que precisa ser segurado (padrão dos apps de corrida): evita encerrar a atividade
// com um toque sem querer. Um preenchimento cresce enquanto o dedo está no botão; ao completar, finaliza.
// Toque rápido só mostra a dica. Leitores de tela finalizam pela ação "ativar".
import { useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { colors } from '@/theme';

const DURACAO_MS = 1000;

export function BotaoSegurar({ onConcluir, onToqueCurto, size = 72 }: { onConcluir: () => void; onToqueCurto?: () => void; size?: number }) {
  const [progresso] = useState(() => new Animated.Value(0));
  const concluiu = useRef(false);

  function segurar() {
    concluiu.current = false;
    Animated.timing(progresso, { toValue: 1, duration: DURACAO_MS, easing: Easing.linear, useNativeDriver: true }).start(({ finished }) => {
      if (!finished) return;
      concluiu.current = true;
      progresso.setValue(0);
      onConcluir();
    });
  }

  function soltar() {
    if (concluiu.current) return;
    progresso.stopAnimation((v) => {
      if (v < 0.25) onToqueCurto?.();
    });
    Animated.timing(progresso, { toValue: 0, duration: 150, useNativeDriver: true }).start();
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Finalizar e enviar atividade"
      accessibilityHint="Segure por um segundo para finalizar"
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(e) => e.nativeEvent.actionName === 'activate' && onConcluir()}
      onPressIn={segurar}
      onPressOut={soltar}
      style={[st.botao, { width: size, height: size, borderRadius: size / 2 }]}>
      <Animated.View
        pointerEvents="none"
        style={[st.preenche, { width: size, height: size, borderRadius: size / 2, transform: [{ scale: progresso }] }]}
      />
      <View style={st.quadrado} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  botao: { backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  preenche: { position: 'absolute', backgroundColor: colors.heart },
  quadrado: { width: 20, height: 20, borderRadius: 4, backgroundColor: '#FFFFFF' },
});
