// Cliente do Supabase. Só existe se o .env tiver a URL e a chave PÚBLICA do projeto; sem isso o app
// usa o backend local (tudo no aparelho). A sessão do login fica guardada no aparelho.
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chave = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const nuvemConfigurada = Boolean(url && chave);

export const supabase: SupabaseClient | null = nuvemConfigurada
  ? createClient(url!, chave!, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    })
  : null;

// No celular, renova o token só com o app em primeiro plano (recomendação do Supabase para RN).
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
