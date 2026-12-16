// Regras de nome de usuário e perfil. No Supabase, a unicidade vem de um índice único em
// profiles.username; aqui só existe um jogador, então checamos formato e nomes reservados.

export const USERNAME_RULES = { min: 3, max: 20, pattern: /^[a-z0-9._]+$/ };
const RESERVED = ['admin', 'suporte', 'moderacao', 'oficial'];

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/^@/, '');
}

export function usernameError(raw: string): string | null {
  const u = normalizeUsername(raw);
  if (u.length < USERNAME_RULES.min) return `Use pelo menos ${USERNAME_RULES.min} caracteres.`;
  if (u.length > USERNAME_RULES.max) return `Use no máximo ${USERNAME_RULES.max} caracteres.`;
  if (!USERNAME_RULES.pattern.test(u)) return 'Use só letras minúsculas, números, ponto e sublinhado.';
  if (/^[._]|[._]$/.test(u)) return 'Não comece nem termine com ponto ou sublinhado.';
  if (RESERVED.includes(u)) return 'Este nome é reservado.';
  return null;
}

export function displayNameError(raw: string): string | null {
  const n = raw.trim();
  if (n.length < 1) return 'Diga como quer ser chamado.';
  if (n.length > 30) return 'Use no máximo 30 caracteres.';
  return null;
}
