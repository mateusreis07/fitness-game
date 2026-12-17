import { Alert, Platform } from 'react-native';

/** Mensagem simples que funciona no celular e no navegador. */
export function avisar(msg: string, titulo = 'Fitness Fashion') {
  if (Platform.OS === 'web') window.alert(msg);
  else Alert.alert(titulo, msg);
}

/** Pede confirmação (celular e navegador). */
export function confirmar(msg: string, acao: string, aoConfirmar: () => void, titulo = 'Confirmar', aoCancelar?: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(msg)) aoConfirmar();
    else aoCancelar?.();
    return;
  }
  Alert.alert(titulo, msg, [{ text: 'Cancelar', style: 'cancel', onPress: aoCancelar }, { text: acao, style: 'destructive', onPress: aoConfirmar }], {
    cancelable: true,
    onDismiss: aoCancelar,
  });
}
