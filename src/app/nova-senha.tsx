// Depois do link de "esqueci a senha": a pessoa já entrou pelo link e escolhe a senha nova.
import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput } from 'react-native';
import { Body, Button, Card, H1, Screen } from '@/components/ui';
import { supabase } from '@/services/supabase';
import { senhaErro, traduzirErro, useAuth } from '@/stores/auth';
import { colors, fonts } from '@/theme';
import { avisar } from '@/utils/avisar';

export default function NovaSenha() {
  const [senha, setSenha] = useState('');
  const [senha2, setSenha2] = useState('');
  const [tentou, setTentou] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const erro = tentou ? senhaErro(senha) ?? (senha2 !== senha ? 'As senhas não são iguais.' : null) : null;
  const fechar = () => (useAuth.setState({ trocarSenha: false }), router.canGoBack() ? router.back() : router.replace('/'));

  const salvar = async () => {
    setTentou(true);
    if (senhaErro(senha) || senha2 !== senha || !supabase) return;
    setOcupado(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setOcupado(false);
    if (error) return avisar(traduzirErro(error.message));
    avisar('Senha alterada.');
    fechar();
  };

  const campo = { borderWidth: 1, borderColor: colors.track, borderRadius: 12, padding: 12, fontFamily: fonts.regular, fontSize: 15, color: colors.ink, backgroundColor: colors.ground };
  return (
    <Screen>
      <H1>Nova senha</H1>
      <Card style={{ gap: 10 }}>
        <Body muted>Você entrou pelo link do e-mail. Escolha a senha nova (8 caracteres ou mais, com letras e números).</Body>
        <TextInput value={senha} onChangeText={setSenha} secureTextEntry placeholder="Senha nova" placeholderTextColor={colors.muted} style={campo} autoComplete="new-password" />
        <TextInput value={senha2} onChangeText={setSenha2} secureTextEntry placeholder="Repita a senha" placeholderTextColor={colors.muted} style={campo} autoComplete="new-password" />
        {erro && <Body style={{ color: colors.danger, fontSize: 13 }}>{erro}</Body>}
        <Button label={ocupado ? 'Salvando…' : 'Salvar senha'} disabled={ocupado} onPress={() => void salvar()} />
        <Button variant="light" label="Agora não" onPress={fechar} />
      </Card>
    </Screen>
  );
}
