// Login por e-mail e senha (Supabase Auth). Sem Supabase configurado, o app funciona sem conta.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError, type Session } from '@supabase/supabase-js';
import { create } from 'zustand';
import { desativarLembrete } from '@/modules/habits/lembrete';
import { urlDeVolta } from '@/services/linkDeAuth';
import { nuvemConfigurada, supabase } from '@/services/supabase';

interface AuthState {
  session: Session | null;
  carregado: boolean;
  /** Entrou por um link de recuperar senha: mostrar a tela de senha nova. */
  trocarSenha: boolean;
  init(): () => void;
  entrar(email: string, senha: string): Promise<string | null>;
  cadastrar(email: string, senha: string): Promise<{ erro: string | null; confirmar: boolean }>;
  recuperarSenha(email: string): Promise<string | null>;
  sair(): Promise<void>;
  /** Apaga a conta na nuvem e tudo que o app guardou no aparelho. Devolve a mensagem de erro, ou null. */
  excluirConta(confirmacao: string): Promise<string | null>;
}

/** Mensagens do Supabase Auth em português (as mais comuns). */
export function traduzirErro(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.';
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Já existe uma conta com este e-mail. Tente entrar.';
  if (m.includes('password should be') || m.includes('weak password')) return 'Senha fraca: use pelo menos 8 caracteres, com letras e números.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Muitas tentativas. Espere alguns minutos e tente de novo.';
  if (m.includes('invalid') && m.includes('email')) return 'E-mail inválido.';
  if (m.includes('network') || m.includes('fetch')) return 'Sem conexão. Verifique a internet e tente de novo.';
  return 'Não foi possível concluir. Tente de novo.';
}

export const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
export const senhaErro = (s: string) =>
  s.length < 8 ? 'Use pelo menos 8 caracteres.' : !/[a-zA-Z]/.test(s) || !/\d/.test(s) ? 'Misture letras e números.' : null;

export const useAuth = create<AuthState>((set) => ({
  session: null,
  carregado: !nuvemConfigurada,
  trocarSenha: false,

  init() {
    if (!supabase) return () => {};
    supabase.auth.getSession().then(({ data }) => set({ session: data.session, carregado: true }));
    const { data } = supabase.auth.onAuthStateChange((_evento, session) => set({ session, carregado: true }));
    return () => data.subscription.unsubscribe();
  },

  async entrar(email, senha) {
    if (!supabase) return null;
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    return error ? traduzirErro(error.message) : null;
  },

  async cadastrar(email, senha) {
    if (!supabase) return { erro: null, confirmar: false };
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: senha, options: { emailRedirectTo: urlDeVolta() } });
    if (error) return { erro: traduzirErro(error.message), confirmar: false };
    // Sem sessão = o projeto exige confirmar o e-mail antes do primeiro login.
    return { erro: null, confirmar: !data.session };
  },

  async recuperarSenha(email) {
    if (!supabase) return null;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: urlDeVolta() });
    return error ? traduzirErro(error.message) : null;
  },

  async sair() {
    await supabase?.auth.signOut();
  },

  async excluirConta(confirmacao) {
    if (!supabase) return null;
    const { data, error } = await supabase.functions.invoke('conta', { body: { action: 'excluir', args: { confirmacao } } });
    if (error) {
      if (error instanceof FunctionsFetchError || error instanceof FunctionsRelayError) return 'Sem conexão com o servidor.';
      if (error instanceof FunctionsHttpError) {
        const corpo = (await error.context.json().catch(() => null)) as { error?: string } | null;
        return corpo?.error ?? 'Erro no servidor.';
      }
      return 'Não foi possível excluir agora.';
    }
    if ((data as { error?: string })?.error) return (data as { error: string }).error;
    // A conta não existe mais: limpa o que ficou no aparelho (cópia do jogo, fila, trajetos, GPS, lembrete).
    try {
      const chaves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('ffg:'));
      await AsyncStorage.multiRemove(chaves);
      await desativarLembrete();
    } catch {
      /* o importante (a nuvem) já foi apagado */
    }
    await supabase.auth.signOut({ scope: 'local' });
    return null;
  },
}));
