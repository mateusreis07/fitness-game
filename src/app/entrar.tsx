// Entrar, criar conta ou recuperar a senha (e-mail e senha, Supabase Auth).
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, Button, Card, Field, H1, Screen } from '@/components/ui';
import { emailValido, senhaErro, useAuth } from '@/stores/auth';
import { colors, fonts, radius } from '@/theme';

type Modo = 'entrar' | 'cadastrar' | 'esqueci';

export default function Entrar() {
  const { entrar, cadastrar, recuperarSenha } = useAuth();
  const [modo, setModo] = useState<Modo>('entrar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [senha2, setSenha2] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [tentou, setTentou] = useState(false);

  const erroEmail = tentou && !emailValido(email) ? 'Digite um e-mail válido.' : null;
  const erroSenha = tentou && modo === 'cadastrar' ? senhaErro(senha) : tentou && modo === 'entrar' && !senha ? 'Digite sua senha.' : null;
  const erroSenha2 = tentou && modo === 'cadastrar' && senha2 !== senha ? 'As senhas não são iguais.' : null;

  function trocar(m: Modo) {
    setModo(m);
    setErro(null);
    setAviso(null);
    setTentou(false);
    setSenha('');
    setSenha2('');
  }

  async function enviar() {
    setTentou(true);
    setErro(null);
    setAviso(null);
    if (!emailValido(email)) return;
    if (modo === 'entrar' && !senha) return;
    if (modo === 'cadastrar' && (senhaErro(senha) || senha2 !== senha)) return;
    setEnviando(true);
    try {
      if (modo === 'entrar') {
        setErro(await entrar(email, senha));
      } else if (modo === 'cadastrar') {
        const r = await cadastrar(email, senha);
        if (r.erro) setErro(r.erro);
        else if (r.confirmar) {
          trocar('entrar');
          setAviso(`Conta criada! Enviamos um link de confirmação para ${email.trim()}. Abra o e-mail, confirme e depois entre aqui.`);
        }
      } else {
        const e = await recuperarSenha(email);
        if (e) setErro(e);
        else setAviso('Se existir uma conta com este e-mail, enviamos um link para criar uma nova senha.');
      }
    } finally {
      setEnviando(false);
    }
  }

  const titulo = modo === 'entrar' ? 'Entrar' : modo === 'cadastrar' ? 'Criar conta' : 'Recuperar senha';
  const botao = modo === 'entrar' ? 'Entrar' : modo === 'cadastrar' ? 'Criar conta' : 'Enviar link';

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={st.hero}>
          <Text style={st.marca}>Fitness Fashion</Text>
          <Body style={{ textAlign: 'center' }}>Caminhe, corra e monte o look do seu personagem.</Body>
        </View>

        <H1>{titulo}</H1>
        {aviso && (
          <Card style={{ backgroundColor: colors.successSoft }}>
            <Body style={{ fontSize: 13, lineHeight: 18 }}>{aviso}</Body>
          </Card>
        )}

        <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="voce@exemplo.com" error={erroEmail} maxLength={120} />
        {modo !== 'esqueci' && (
          <Field
            label="Senha"
            value={senha}
            onChangeText={setSenha}
            autoCapitalize="none"
            secure
            autoComplete={modo === 'cadastrar' ? 'new-password' : 'password'}
            error={erroSenha}
            hint={modo === 'cadastrar' ? 'Pelo menos 8 caracteres, com letras e números.' : undefined}
            maxLength={72}
          />
        )}
        {modo === 'cadastrar' && (
          <Field label="Repita a senha" value={senha2} onChangeText={setSenha2} autoCapitalize="none" secure autoComplete="new-password" error={erroSenha2} maxLength={72} />
        )}

        {erro && <Body style={{ color: colors.danger, fontSize: 13, lineHeight: 18 }}>{erro}</Body>}
        <Button label={enviando ? 'Aguarde…' : botao} disabled={enviando} onPress={enviar} />

        <View style={{ gap: 4, alignItems: 'center' }}>
          {modo === 'entrar' && (
            <>
              <Link label="Ainda não tenho conta" onPress={() => trocar('cadastrar')} />
              <Link label="Esqueci minha senha" onPress={() => trocar('esqueci')} />
            </>
          )}
          {modo !== 'entrar' && <Link label="Já tenho conta: entrar" onPress={() => trocar('entrar')} />}
        </View>

        <Body muted style={{ fontSize: 11, lineHeight: 15, textAlign: 'center' }}>
          Seu progresso fica salvo na sua conta. O trajeto das atividades nunca sai do seu celular.
        </Body>
      </Screen>
    </KeyboardAvoidingView>
  );
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={st.link} hitSlop={6}>
      <Text style={st.linkText}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6, paddingVertical: 28, marginTop: 12, borderRadius: radius.lg, backgroundColor: colors.lilacSoft },
  marca: { fontFamily: fonts.display, fontSize: 30, color: colors.ink, letterSpacing: -0.5 },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  linkText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primaryInk },
});
