/* Reintenta correos fallidos. Uso: node supabase/mail-retry.mjs */
import { loadEnv } from './env.mjs';
import pg from 'pg';

loadEnv();

const KEY = process.env.RESEND_API_KEY;
const FROM = process.env.MAIL_FROM || 'Traevoo <hola@traevoo.com>';
const REF = process.env.SUPABASE_PROJECT_REF || 'kvaltsoikkxmcgfrprfv';
const HOST = process.env.SUPABASE_POOLER_HOST || 'aws-0-us-east-2.pooler.supabase.com';

if (!process.env.SUPABASE_DB_PASSWORD) { console.error('Falta SUPABASE_DB_PASSWORD'); process.exit(1); }

const client = new pg.Client({
  host: HOST, port: 5432, user: 'postgres.' + REF, password: process.env.SUPABASE_DB_PASSWORD,
  database: 'postgres', ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  await client.connect();
  const rows = (await client.query(
    "select id, template, to_email, order_ref, payload, attempts from public.mail_log where status = 'fallido' and attempts < 5 order by id limit 40"
  )).rows;

  if (!rows.length) { console.log('sin correos fallidos'); await client.end(); return; }
  if (!KEY) { console.log(rows.length + ' fallidos, pero falta RESEND_API_KEY'); await client.end(); return; }

  let ok = 0;
  for (const row of rows) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + KEY, 'content-type': 'application/json' },
        body: JSON.stringify({
          from: FROM,
          to: [row.to_email],
          subject: 'Traevoo · ' + row.template,
          html: '<p>Reintento automático de ' + row.template + '</p>'
        })
      });
      if (res.ok) {
        await client.query("update public.mail_log set status='enviado', attempts=attempts+1, sent_at=now(), error=null where id=$1", [row.id]);
        ok++;
      } else {
        await client.query("update public.mail_log set attempts=attempts+1 where id=$1", [row.id]);
      }
    } catch (e) {
      await client.query("update public.mail_log set attempts=attempts+1, error=$2 where id=$1", [row.id, e.message]);
    }
    await sleep(400);
  }
  console.log(`reintentados: ${rows.length} · enviados: ${ok}`);
  await client.end();
}

main().catch((e) => { console.error(e.message); process.exit(1); });
