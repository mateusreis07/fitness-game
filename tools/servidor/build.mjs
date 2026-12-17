// Empacota as regras do jogo (src/) num único arquivo para a Edge Function do Supabase.
// Todo `Date` das regras vira DataBR (horário de Brasília), porque o servidor roda em UTC.
// Uso: npm run servidor:build  (roda sozinho antes de `npm run servidor:deploy`).
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const saida = path.join(raiz, 'supabase', 'functions', 'game', 'logica.js');

await build({
  entryPoints: [path.join(raiz, 'src', 'server', 'logica.ts')],
  outfile: saida,
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  tsconfig: path.join(raiz, 'tsconfig.json'),
  inject: [path.join(raiz, 'src', 'server', 'data-brasil.ts')],
  define: { Date: 'DataBR' },
  banner: { js: '// GERADO por tools/servidor/build.mjs a partir de src/. Não edite à mão.\n// deno-lint-ignore-file' },
  logLevel: 'warning',
});
console.log('Pacote do servidor gerado em', path.relative(raiz, saida));
