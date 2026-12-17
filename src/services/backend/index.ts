// Ponto único de troca: com o Supabase configurado (.env), tudo vai para a nuvem; sem ele, o jogo
// roda só no aparelho (backend local), como antes.
import { nuvemConfigurada } from '@/services/supabase';
import { localBackend } from './local';
import { supabaseBackend } from './supabase';

export const backend = nuvemConfigurada ? supabaseBackend : localBackend;
export const usandoNuvem = nuvemConfigurada;
export type { Backend } from './types';
