// Ferramentas de teste (modo simulado, "Zerar dados de teste", atividade suspeita): só no modo de
// desenvolvimento e nos APKs de teste (EXPO_PUBLIC_MODO_TESTE=1 nos perfis development e preview do
// eas.json). Na versão da loja ficam escondidas.
export const modoTeste = __DEV__ || process.env.EXPO_PUBLIC_MODO_TESTE === '1';
