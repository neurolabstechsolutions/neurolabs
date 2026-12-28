import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { Client } from '../../cloudflare-worker/node_modules/@neondatabase/serverless/index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const schemaPath = path.join(rootDir, 'schema_neon.sql');
const devVarsPath = path.join(rootDir, '.dev.vars');

function readDatabaseUrlFromDevVars() {
  if (!fs.existsSync(devVarsPath)) return '';
  const lines = fs.readFileSync(devVarsPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^\s*DATABASE_URL\s*=\s*(.+)\s*$/);
    if (match) {
      return match[1].trim().replace(/^["']|["']$/g, '');
    }
  }
  return '';
}

let databaseUrl = (process.env.DATABASE_URL || '').trim() || readDatabaseUrlFromDevVars();

if (!databaseUrl) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  databaseUrl = (await rl.question('Pega tu Neon DATABASE_URL (postgresql://...): ')).trim().replace(/^["']|["']$/g, '');
  rl.close();
}

if (!databaseUrl) {
  console.error('Error: DATABASE_URL vacía.');
  process.exit(1);
}

const sqlText = fs.readFileSync(schemaPath, 'utf8');
const client = new Client({ connectionString: databaseUrl });

try {
  await client.connect();
  await client.query(sqlText);
  const { rows: tables } = await client.query(
    "SELECT COUNT(*)::int AS total FROM information_schema.tables WHERE table_schema = 'public'",
  );
  const { rows: counts } = await client.query(
    `SELECT
      (SELECT COUNT(*)::int FROM public.campuses) AS campuses,
      (SELECT COUNT(*)::int FROM public.programs) AS programs,
      (SELECT COUNT(*)::int FROM public.subjects) AS subjects`,
  );
  console.log('Esquema Neon aplicado correctamente.');
  console.log(`Tablas en public: ${tables[0].total}`);
  console.log(`Semillas -> Sedes: ${counts[0].campuses}, Programas: ${counts[0].programs}, Materias: ${counts[0].subjects}`);
} finally {
  await client.end();
}
