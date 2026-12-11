/* =========================================================
   TRAEVOO — backup lógico de la base
   Uso: node supabase/backup.mjs
   Genera backups/traevoo-AAAAMMDD-HHmm.json con todas las
   tablas públicas + copia del esquema.
   ========================================================= */
import { readFile, writeFile, mkdir, cp, readdir, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pg from 'pg';
import { loadEnv } from './env.mjs';

loadEnv();

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const REF = process.env.SUPABASE_PROJECT_REF || 'kvaltsoikkxmcgfrprfv';
const PASSWORD = process.env.SUPABASE_DB_PASSWORD;
const HOST = process.env.SUPABASE_POOLER_HOST || 'aws-0-us-east-2.pooler.supabase.com';

const TABLES = ['products', 'supplier_costs', 'orders', 'favorites', 'requests', 'newsletter', 'profiles', 'admins', 'jobs', 'client_errors'];

if (!PASSWORD) { console.error('Falta SUPABASE_DB_PASSWORD'); process.exit(1); }

const client = new pg.Client({
  host: HOST, port: 5432, user: 'postgres.' + REF, password: PASSWORD,
  database: 'postgres', ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000
});

function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

async function main() {
  await client.connect();
  const data = { meta: { project: REF, at: new Date().toISOString(), tables: {} }, tables: {} };

  for (const t of TABLES) {
    const r = await client.query(`select coalesce(json_agg(row_to_json(x)), '[]'::json) as rows from public.${t} x`);
    const rows = r.rows[0].rows;
    data.tables[t] = rows;
    data.meta.tables[t] = rows.length;
  }

  await client.end();

  const dir = join(ROOT, 'backups');
  await mkdir(dir, { recursive: true });
  const name = `traevoo-${stamp()}.json`;
  const body = JSON.stringify(data);
  await writeFile(join(dir, name), body, 'utf8');

  // copia del esquema para poder reconstruir
  await cp(join(__dirname, 'schema.sql'), join(dir, 'schema.sql'), { force: true });
  await cp(join(__dirname, 'ops.sql'), join(dir, 'ops.sql'), { force: true });

  const kb = (body.length / 1024).toFixed(0);
  console.log(`backup ${name} · ${kb} KB`);
  console.log('  ' + Object.entries(data.meta.tables).map(([k, v]) => `${k}=${v}`).join('  '));
  console.log('  ruta: ' + join(dir, name));

  // conserva los últimos 30 backups
  const files = (await readdir(dir)).filter((f) => /^traevoo-\d{8}-\d{4}\.json$/.test(f)).sort();
  const extra = files.slice(0, Math.max(0, files.length - 30));
  for (const f of extra) await unlink(join(dir, f));
  if (extra.length) console.log(`  rotación: ${extra.length} backup(s) antiguos eliminados`);
}

main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
