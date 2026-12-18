// Links que o Supabase manda por e-mail (confirmar cadastro, recuperar senha). Eles voltam para o app
// pelo esquema do app (ex.: fitnessfashiongame://entrar#access_token=...&type=signup); aqui a sessão
// é aberta com os tokens do link. No navegador o mesmo vale com http://localhost:8081/entrar#...
import * as Linking from 'expo-linking';
import { supabase } from '@/services/supabase';

/** Para onde o e-mail deve voltar (o esquema certo de cada variante do app). */
export const urlDeVolta = () => Linking.createURL('entrar');

export type ResultadoLink = { tipo: 'cadastro' | 'senha' } | { erro: string } | null;

export async function tratarLinkDeAuth(url: string | null): Promise<ResultadoLink> {
  if (!url || !supabase) return null;
  const i = url.search(/[#?]/);
  if (i < 0) return null;
  const p = new URLSearchParams(url.slice(i + 1).replace('#', '&'));
  if (p.get('error_description') || p.get('error')) {
    const codigo = p.get('error_code') ?? '';
    return { erro: codigo === 'otp_expired' ? 'Esse link expirou ou já foi usado. Peça um novo.' : 'Não foi possível usar esse link. Peça um novo.' };
  }
  const access_token = p.get('access_token');
  const refresh_token = p.get('refresh_token');
  if (!access_token || !refresh_token) return null;
  const { error } = await supabase.auth.setSession({ access_token, refresh_token });
  if (error) return { erro: 'Não foi possível entrar com esse link. Peça um novo.' };
  return { tipo: p.get('type') === 'recovery' ? 'senha' : 'cadastro' };
}
