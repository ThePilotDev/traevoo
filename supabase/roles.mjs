/* =========================================================
   TRAEVOO — roles
   Uso:
     node supabase/roles.mjs list
     node supabase/roles.mjs set correo@x.com admin
     node supabase/roles.mjs set correo@x.com support
     node supabase/roles.mjs remove correo@x.com admin
   ========================================================= */
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import pg from 'pg';
import { loadEnv } from './env.mjs';

loadEnv();

const REF = process.env.SUPABASE_PROJECT_REF || 'kvaltsoikkxmcgfrprfv';
const HOST = process.env.SUPABASE_POOLER_HOST || 'aws-0-us-east-2.pooler.supabase.com';
const PASSWORD = process.env.SUPABASE_DB_PASSWORD;

if (!PASSWORD) { console.error('Falta SUPABASE_DB_PASSWORD'); process.exit(1); }

const [cmd, email, role] = process.argv.slice(2);
const ROLES = ['customer', 'support', 'admin'];

const client = new pg.Client({
  host: HOST, port: 5432, user: 'postgres.' + REF, password: PASSWORD,
  database: 'postgres', ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000
});

async function userId(addr) {
  const r = await client.query('select id from auth.users where lower(email) = lower($1)', [addr]);
  if (!r.rows.length) throw new Error('No existe un usuario con ' + addr);
  return r.rows[0].id;
}

async function main() {
  await client.connect();

  if (!cmd || cmd === 'list') {
    const r = await client.query(`
      select u.email, r.role
      from public.user_roles r
      join auth.users u on u.id = r.user_id
      order by r.role, u.email`);
    console.table(r.rows);
    return;
  }

  if (cmd === 'set' || cmd === 'remove') {
    if (!email || ROLES.indexOf(role) === -1) {
      console.error('Uso: set <correo> <customer|support|admin>');
      process.exit(1);
    }
    const id = await userId(email);
    if (cmd === 'set') {
      await client.query('insert into public.user_roles (user_id, role) values ($1,$2) on conflict do nothing', [id, role]);
      console.log(`${email} ahora tiene rol ${role}`);
    } else {
      await client.query('delete from public.user_roles where user_id = $1 and role = $2', [id, role]);
      console.log(`${email} ya no tiene rol ${role}`);
    }
    return;
  }

  console.error('Comando no válido. Usa list, set o remove.');
  process.exitCode = 1;
}

main()
  .catch((e) => { console.error('ERROR:', e.message); process.exit(1); })
  .finally(() => client.end().catch(() => {}));
