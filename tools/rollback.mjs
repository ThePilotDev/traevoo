/* =========================================================
   TRAEVOO — rollback de Cloudflare Pages
   Uso:
     node tools/rollback.mjs                    → vuelve a la anterior
     node tools/rollback.mjs --to=<deployment>  → a una concreta
     node tools/rollback.mjs --list             → lista despliegues
   Requiere CLOUDFLARE_API_TOKEN y CLOUDFLARE_ACCOUNT_ID.
   ========================================================= */
import { loadEnv } from '../supabase/env.mjs';

loadEnv();

const TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID;
const PROJECT = process.env.CF_PAGES_PROJECT || 'traevoo';
const API = 'https://api.cloudflare.com/client/v4';

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const [k, ...v] = a.replace(/^--/, '').split('=');
  return [k, v.join('=')];
}));

if (!TOKEN || !ACCOUNT) {
  console.error('Faltan CLOUDFLARE_API_TOKEN y CLOUDFLARE_ACCOUNT_ID (mira .env.example).');
  process.exit(1);
}

async function api(path, opts) {
  const res = await fetch(API + path, {
    method: (opts && opts.method) || 'GET',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: opts && opts.body ? JSON.stringify(opts.body) : undefined
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.success === false) {
    const msg = json && json.errors && json.errors[0] ? json.errors[0].message : 'HTTP ' + res.status;
    throw new Error(msg);
  }
  return json.result;
}

async function list() {
  return api(`/accounts/${ACCOUNT}/pages/projects/${PROJECT}/deployments?per_page=10`);
}

async function main() {
  const deployments = await list();
  const rows = deployments.map((d) => ({
    id: d.id,
    short: d.short_id,
    env: d.environment,
    created: d.created_on,
    url: d.url,
    stage: d.latest_stage && d.latest_stage.name
  }));

  if (args.list) {
    console.table(rows);
    return;
  }

  const production = rows.filter((r) => r.env === 'production');
  const target = args.to
    ? rows.find((r) => r.id === args.to || r.short === args.to)
    : production[1];

  if (!target) {
    console.error('No encontré un despliegue anterior. Usa --list para ver los disponibles.');
    process.exit(1);
  }

  console.log('Rollback a', target.short, target.created, target.url);
  await api(`/accounts/${ACCOUNT}/pages/projects/${PROJECT}/deployments/${target.id}/rollback`, { method: 'POST' });
  console.log('Listo. Cloudflare está sirviendo de nuevo ese despliegue.');
}

main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
