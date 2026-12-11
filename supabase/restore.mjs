/* =========================================================
   TRAEVOO — restauración de un backup lógico
   Uso:
     node supabase/restore.mjs --file=backups/xxx.json --schema=restore_test
     node supabase/restore.mjs --file=backups/xxx.json            (producción)
   En un esquema temporal no toca los datos reales.
   ========================================================= */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, isAbsolute } from 'node:path';
import pg from 'pg';
import { loadEnv } from './env.mjs';

loadEnv();

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const [k, ...v] = a.replace(/^--/, '').split('=');
  return [k, v.join('=')];
}));

const REF = process.env.SUPABASE_PROJECT_REF || 'kvaltsoikkxmcgfrprfv';
const PASSWORD = process.env.SUPABASE_DB_PASSWORD;
const HOST = process.env.SUPABASE_POOLER_HOST || 'aws-0-us-east-2.pooler.supabase.com';
const schema = args.schema || 'public';
const file = args.file;

if (!PASSWORD) { console.error('Falta SUPABASE_DB_PASSWORD'); process.exit(1); }
if (!file) { console.error('Falta --file=backups/....json'); process.exit(1); }
if (schema !== 'public' && !/^[a-z_][a-z0-9_]*$/.test(schema)) { console.error('Nombre de esquema no válido'); process.exit(1); }

const client = new pg.Client({
  host: HOST, port: 5432, user: 'postgres.' + REF, password: PASSWORD,
  database: 'postgres', ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000
});

const path = isAbsolute(file) ? file : join(ROOT, file);
const ORDER = ['products', 'supplier_costs', 'profiles', 'favorites', 'orders', 'requests', 'newsletter', 'admins', 'jobs', 'client_errors'];

async function main() {
  const data = JSON.parse(await readFile(path, 'utf8'));
  await client.connect();
  await client.query('begin');

  try {
    if (schema !== 'public') {
      await client.query(`drop schema if exists ${schema} cascade`);
      await client.query(`create schema ${schema}`);
      for (const t of ORDER) {
        if (!data.tables[t]) continue;
        await client.query(`create table ${schema}.${t} (like public.${t} including defaults including constraints)`);
      }
    } else {
      await client.query(`truncate ${ORDER.map((t) => 'public.' + t).join(', ')} restart identity cascade`);
    }

    for (const t of ORDER) {
      const rows = data.tables[t] || [];
      if (!rows.length) continue;
      await client.query(
        `insert into ${schema}.${t} select * from json_populate_recordset(null::${schema}.${t}, $1::json)`,
        [JSON.stringify(rows)]
      );
    }

    // comparación de conteos dentro de la transacción
    const report = {};
    for (const t of ORDER) {
      const r = await client.query(`select count(*)::int as n from ${schema}.${t}`);
      const expected = (data.tables[t] || []).length;
      report[t] = { restored: r.rows[0].n, expected, ok: r.rows[0].n === expected };
    }

    const ok = Object.values(report).every((v) => v.ok);
    if (schema === 'public' && !ok) throw new Error('conteos no coinciden; se revierte');

    await client.query('commit');

    console.log(`restaurado en ${schema} desde ${path}`);
    for (const [t, v] of Object.entries(report)) {
      console.log(`  ${v.ok ? 'ok ' : 'MAL'} ${t}: ${v.restored}/${v.expected}`);
    }
    if (!ok) process.exitCode = 1;
  } catch (e) {
    await client.query('rollback').catch(() => {});
    throw e;
  } finally {
    await client.end();
  }
}

main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
