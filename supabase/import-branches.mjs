/* =========================================================
   TRAEVOO — importar agencias desde CSV
   Uso:
     node supabase/import-branches.mjs archivo.csv --replace
   Columnas: carrier,state,city,name,address,phone
   (carrier es opcional: por defecto "zoom")
   --replace borra las agencias de ese carrier antes de cargar.
   ========================================================= */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, isAbsolute, join } from 'node:path';
import pg from 'pg';
import { loadEnv } from './env.mjs';

loadEnv();

const REF = process.env.SUPABASE_PROJECT_REF || 'kvaltsoikkxmcgfrprfv';
const HOST = process.env.SUPABASE_POOLER_HOST || 'aws-0-us-east-2.pooler.supabase.com';
const PASSWORD = process.env.SUPABASE_DB_PASSWORD;

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const replace = args.includes('--replace');

if (!PASSWORD) { console.error('Falta SUPABASE_DB_PASSWORD'); process.exit(1); }
if (!file) { console.error('Uso: node supabase/import-branches.mjs archivo.csv [--replace]'); process.exit(1); }

const client = new pg.Client({
  host: HOST, port: 5432, user: 'postgres.' + REF, password: PASSWORD,
  database: 'postgres', ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000
});

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',' || c === ';') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((v) => String(v).trim()));
}

async function main() {
  const path = isAbsolute(file) ? file : join(process.cwd(), file);
  const text = await readFile(path, 'utf8');
  const rows = parseCsv(text);
  if (!rows.length) { console.error('CSV vacío'); process.exit(1); }

  let header = rows[0].map((h) => h.trim().toLowerCase());
  const known = ['carrier', 'state', 'city', 'name', 'address', 'phone', 'estado', 'ciudad', 'nombre', 'direccion', 'telefono'];
  const hasHeader = header.some((h) => known.includes(h));
  if (!hasHeader) header = ['state', 'city', 'name', 'address', 'phone'];
  const data = hasHeader ? rows.slice(1) : rows;

  const idx = (names) => header.findIndex((h) => names.includes(h));
  const iCarrier = idx(['carrier', 'transportista']);
  const iState = idx(['state', 'estado']);
  const iCity = idx(['city', 'ciudad']);
  const iName = idx(['name', 'nombre', 'oficina', 'agencia']);
  const iAddr = idx(['address', 'direccion', 'dirección']);
  const iPhone = idx(['phone', 'telefono', 'teléfono']);

  if (iState < 0 || iCity < 0 || iName < 0) {
    console.error('El CSV necesita al menos estado, ciudad y nombre');
    process.exit(1);
  }

  await client.connect();
  if (replace) await client.query("delete from public.branches where carrier = $1", ['zoom']);

  let ok = 0, skipped = 0;
  for (const r of data) {
    const carrier = (iCarrier >= 0 ? r[iCarrier] : 'zoom') || 'zoom';
    const state = String(r[iState] || '').trim();
    const city = String(r[iCity] || '').trim();
    const name = String(r[iName] || '').trim();
    if (!state || !city || !name) { skipped++; continue; }
    await client.query(
      `insert into public.branches (carrier, state, city, name, address, phone)
       values ($1,$2,$3,$4,$5,$6)
       on conflict (carrier, state, city, name) do update
         set address = coalesce(excluded.address, public.branches.address),
             phone = coalesce(excluded.phone, public.branches.phone)`,
      [carrier.trim().toLowerCase(), state, city, name,
       iAddr >= 0 ? String(r[iAddr] || '').trim() : '',
       iPhone >= 0 ? String(r[iPhone] || '').trim() : '']
    );
    ok++;
  }

  const total = await client.query('select count(*)::int n from public.branches');
  console.log(`importadas ${ok} · omitidas ${skipped} · total en base: ${total.rows[0].n}`);
  await client.end();
}

main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
