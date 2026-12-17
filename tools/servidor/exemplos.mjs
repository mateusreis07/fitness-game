// Cria/atualiza as contas de exemplo do Social no projeto ligado (pela API HTTPS, como o migrar.mjs).
// Uso: npm run social:exemplos            (recria posts recentes, curtidas e comentários)
//      npm run social:exemplos -- --remover (apaga as contas de exemplo e tudo delas)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const remover = process.argv.includes('--remover');
const temp = mkdtempSync(path.join(tmpdir(), 'ffg-exemplos-'));
const arquivo = path.join(temp, 'exemplos.sql');
const sql = readFileSync(path.join(raiz, 'tools', 'servidor', 'exemplos.sql'), 'utf8');
// Tudo numa transação; o modo "remover" é passado por uma configuração local da transação.
writeFileSync(arquivo, `begin;\nset local ffg.remover = '${remover ? 'sim' : 'nao'}';\n${sql}\ncommit;\n`, 'utf8');
try {
  execFileSync('npx', ['supabase', 'db', 'query', '--remote', '--yes', '--file', `"${arquivo}"`], {
    cwd: raiz,
    stdio: ['ignore', 'ignore', 'inherit'],
    shell: process.platform === 'win32',
  });
  console.log(remover ? 'Contas de exemplo removidas.' : 'Contas de exemplo prontas (posts recentes recriados).');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
