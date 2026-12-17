// Aplica as migrações de supabase/migrations no projeto ligado, pela API HTTPS do Supabase
// (`supabase db query --remote`). Na rede da empresa a conexão direta com o Postgres é bloqueada,
// então `supabase db push` não funciona; este script faz o mesmo e registra cada migração no
// histórico oficial (supabase_migrations.schema_migrations), para o `db push` continuar coerente.
// Uso: npm run banco:migrar   (pede confirmação; --sim pula a pergunta)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const pasta = path.join(raiz, 'supabase', 'migrations');

const temp = mkdtempSync(path.join(tmpdir(), 'ffg-migrar-'));
process.on('exit', () => rmSync(temp, { recursive: true, force: true }));
let n = 0;

/** Roda SQL sempre por arquivo (evita problemas de aspas na linha de comando do Windows). */
function sql(consulta, { arquivo } = {}) {
  if (!arquivo) {
    arquivo = path.join(temp, `q${n++}.sql`);
    writeFileSync(arquivo, consulta, 'utf8');
  }
  const args = ['supabase', 'db', 'query', '--remote', '--yes', '--output-format', 'json', '--file', `"${arquivo}"`];
  const saida = execFileSync('npx', args, { cwd: raiz, encoding: 'utf8', shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
  const inicio = saida.indexOf('{');
  return inicio >= 0 ? JSON.parse(saida.slice(inicio)) : {};
}

const q = (s) => `'${s.replace(/'/g, "''")}'`;

sql(`create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);`);
const feitas = new Set((sql('select version from supabase_migrations.schema_migrations').rows ?? []).map((r) => r.version));

const pendentes = readdirSync(pasta)
  .filter((f) => /^\d+_.+\.sql$/.test(f))
  .sort()
  .filter((f) => !feitas.has(f.split('_')[0]));

if (!pendentes.length) {
  console.log('Banco em dia: nenhuma migração pendente.');
  process.exit(0);
}
console.log('Migrações pendentes:\n' + pendentes.map((f) => '  - ' + f).join('\n'));
if (!process.argv.includes('--sim')) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const r = (await rl.question('Aplicar no projeto ligado (produção)? [s/N] ')).trim().toLowerCase();
  rl.close();
  if (r !== 's') process.exit(1);
}

for (const f of pendentes) {
  const [versao, ...resto] = f.replace(/\.sql$/, '').split('_');
  process.stdout.write(`Aplicando ${f}... `);
  sql(null, { arquivo: path.join(pasta, f) });
  const conteudo = readFileSync(path.join(pasta, f), 'utf8');
  sql(`insert into supabase_migrations.schema_migrations (version, name, statements) values (${q(versao)}, ${q(resto.join('_'))}, array[${q(conteudo)}]) on conflict do nothing;`);
  console.log('ok');
}
