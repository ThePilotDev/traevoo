/* =========================================================
   TRAEVOO — sincronización de proveedores (eBay)
   Consulta precio y disponibilidad, actualiza costo/precio,
   marca agotados y desactiva lo que deja de ser rentable.

   Uso:
     node tools/sync.mjs            (aplica cambios)
     node tools/sync.mjs --dry      (solo informa)
   ========================================================= */
import { loadEnv } from './env.mjs';
import pg from 'pg';

loadEnv();

const DRY = process.argv.includes('--dry');
const MARGIN = Number(process.env.SYNC_MARGIN || 0.10);
const TAX = Number(process.env.SYNC_TAX || 0.07);
const MIN_PROFIT = Number(process.env.SYNC_MIN_PROFIT || 0.02);
const DELAY_MS = Number(process.env.SYNC_DELAY_MS || 1100);
const CFG = {
  taxRate: TAX,
  protectionRate: 0.01,
  protectionFrom: 100,
  freightPerLb: Number(process.env.SYNC_FREIGHT_LB || 12),
  volumetricDivisor: 139,
  minBillableLb: 0.5,
  importRate: Number(process.env.SYNC_IMPORT_RATE || 0),
  nationalization: Number(process.env.SYNC_NATIONALIZATION || 0),
  reserveRate: 0.03,
  paymentFee: 0.035,
  minProfit: Number(process.env.SYNC_MIN_PROFIT_USD || 5)
};

function landed(price, shipping, weightLb, dims, margin) {
  const vol = dims && dims.l && dims.w && dims.h ? (dims.l * dims.w * dims.h) / CFG.volumetricDivisor : 0;
  const billable = Math.max(Number(weightLb) || 0, vol, CFG.minBillableLb);
  const tax = price * CFG.taxRate;
  const protection = price > CFG.protectionFrom ? price * CFG.protectionRate : 0;
  const freight = billable * CFG.freightPerLb;
  const base = price + shipping + tax + protection + freight;
  const nat = base * CFG.importRate + CFG.nationalization;
  const reserves = base * CFG.reserveRate;
  const subtotal = base + nat + reserves;
  const fees = subtotal * CFG.paymentFee;
  const cost = subtotal + fees;
  const m = (margin === null || margin === undefined) ? MARGIN : Number(margin) / 100;
  const sale = Math.max(cost * (1 + m), cost + CFG.minProfit);
  const r2 = (n) => Math.round(n * 100) / 100;
  return { cost: r2(cost), sale: r2(sale), billable: r2(billable), freight: r2(freight), protection: r2(protection), tax: r2(tax), reserves: r2(reserves), fees: r2(fees) };
}

const REF = process.env.SUPABASE_PROJECT_REF || 'kvaltsoikkxmcgfrprfv';
const HOST = process.env.SUPABASE_POOLER_HOST || 'aws-0-us-east-2.pooler.supabase.com';
const PASSWORD = process.env.SUPABASE_DB_PASSWORD;
const CLIENT_ID = process.env.EBAY_CLIENT_ID;
const CLIENT_SECRET = process.env.EBAY_CLIENT_SECRET;
const EBAY_ENV = process.env.EBAY_ENV || 'production';

if (!PASSWORD) { console.error('Falta SUPABASE_DB_PASSWORD'); process.exit(1); }
if (!CLIENT_ID || !CLIENT_SECRET) { console.error('Faltan EBAY_CLIENT_ID / EBAY_CLIENT_SECRET en .env'); process.exit(1); }

const base = EBAY_ENV === 'production' ? 'https://api.ebay.com' : 'https://api.sandbox.ebay.com';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let token = null;
let tokenExp = 0;

async function getToken() {
  if (token && tokenExp > Date.now() + 60000) return token;
  const basic = Buffer.from(CLIENT_ID + ':' + CLIENT_SECRET).toString('base64');
  const res = await fetch(base + '/identity/v1/oauth2/token', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + basic, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials&scope=' + encodeURIComponent('https://api.ebay.com/oauth/api_scope')
  });
  if (!res.ok) throw new Error('eBay auth ' + res.status);
  const data = await res.json();
  token = data.access_token;
  tokenExp = Date.now() + (Number(data.expires_in) || 7200) * 1000;
  return token;
}

function parseLink(url) {
  const raw = String(url || '');
  const m = raw.match(/\/itm\/(?:[^/?#]+\/)?(\d{9,15})/);
  const id = m ? m[1] : (/^\d{9,15}$/.test(raw) ? raw : null);
  if (!id) return null;
  let variation = null;
  try { variation = new URL(raw).searchParams.get('var'); } catch (e) {}
  return { id, variation };
}

async function ebayItem(id, variation) {
  const headers = { Authorization: 'Bearer ' + await getToken(), 'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US' };
  if (variation) {
    const r = await fetch(base + '/buy/browse/v1/item/' + encodeURIComponent('v1|' + id + '|' + variation), { headers });
    if (r.ok) return { ok: true, item: await r.json() };
    if (r.status !== 404) return { ok: false, status: r.status };
  }
  const legacy = await fetch(base + '/buy/browse/v1/item/get_item_by_legacy_id?legacy_item_id=' + encodeURIComponent(id), { headers });
  if (legacy.ok) return { ok: true, item: await legacy.json() };
  if (legacy.status === 404) return { ok: false, status: 404 };
  const body = await legacy.json().catch(() => null);
  const err = body && body.errors && body.errors[0];
  if (legacy.status === 400 && err && /item group/i.test(err.message || '')) {
    const group = await fetch(base + '/buy/browse/v1/item/get_items_by_item_group?item_group_id=' + encodeURIComponent(id), { headers });
    if (group.ok) {
      const data = await group.json();
      const items = data.items || [];
      if (items.length) return { ok: true, item: items[0] };
      return { ok: false, status: 404 };
    }
  }
  return { ok: false, status: legacy.status };
}

async function withRetry(fn, attempts = 3) {
  let wait = 800;
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fn();
      if (res && res.ok) return res;
      if (res && (res.status === 429 || res.status >= 500)) {
        if (i < attempts) { await sleep(wait); wait *= 2; continue; }
      }
      return res;
    } catch (e) {
      if (i === attempts) throw e;
      await sleep(wait); wait *= 2;
    }
  }
  return { ok: false, status: 0 };
}

const client = new pg.Client({
  host: HOST, port: 5432, user: 'postgres.' + REF, password: PASSWORD,
  database: 'postgres', ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000
});

async function main() {
  await client.connect();
  const rows = (await client.query(
    "select id, title, brand, price_usd, links, source, weight_lb, dims_in, margin_pct from public.products where active and jsonb_array_length(links) > 0 order by sort_order"
  )).rows;

  console.log(`${rows.length} productos con proveedor · margen ${Math.round(MARGIN * 100)}% · tax ${Math.round(TAX * 100)}%${DRY ? ' · DRY RUN' : ''}`);
  const report = [];

  for (const row of rows) {
    const link = (row.links || [])[0] || {};
    const parsed = parseLink(link.url) || (row.source && row.source.itemId ? { id: row.source.itemId, variation: row.source.variationId } : null);
    if (!parsed) { report.push({ id: row.id, status: 'sin link válido' }); continue; }

    const res = await withRetry(() => ebayItem(parsed.id, parsed.variation));
    await sleep(DELAY_MS);

    if (!res.ok) {
      const missing = res.status === 404;
      if (!DRY) {
        await client.query(
          "update public.products set active = false, availability = $2, source = source || $3::jsonb where id = $1",
          [row.id, missing ? 'agotado' : 'bajo-pedido', JSON.stringify({ missingAt: new Date().toISOString(), lastStatus: res.status })]
        );
      }
      report.push({ id: row.id, status: missing ? 'eliminado en eBay → desactivado' : 'error ' + res.status + ' → desactivado' });
      continue;
    }

    const item = res.item;
    const price = Number(item.price && item.price.value) || 0;
    const shipping = Number(item.shippingOptions && item.shippingOptions[0] && item.shippingOptions[0].shippingCost && item.shippingOptions[0].shippingCost.value) || 0;
    const calc = landed(price, shipping, row.weight_lb, row.dims_in, row.margin_pct);
    const cost = calc.cost;
    const sale = calc.sale;
    const est = item.estimatedAvailabilities && item.estimatedAvailabilities[0];
    const quantity = (item.quantityAvailable !== undefined && item.quantityAvailable !== null)
      ? Number(item.quantityAvailable)
      : (est && est.estimatedAvailableQuantity !== undefined ? Number(est.estimatedAvailableQuantity) : null);
    const inStock = !(est && est.estimatedAvailabilityStatus === 'OUT_OF_STOCK');
    const seller = item.seller || {};
    const hayStock = inStock && (quantity === null || quantity > 0);
    const profitable = sale >= cost * (1 + MIN_PROFIT) && hayStock;

    if (!DRY) {
      await client.query('update public.products set price_usd = $2, availability = $3, active = $4, source = source || $5::jsonb where id = $1', [
        row.id, sale, hayStock ? 'bajo-pedido' : 'agotado', profitable,
        JSON.stringify({ checkedAt: new Date().toISOString(), quantity, seller: { username: seller.username || '', feedback: Number(seller.feedbackPercentage) || null, score: Number(seller.feedbackScore) || null }, lastPrice: price, breakdown: calc })
      ]);
      await client.query('delete from public.supplier_costs where product_id = $1', [row.id]);
      await client.query('insert into public.supplier_costs (product_id, supplier, cost_usd, supplier_url, breakdown) values ($1,$2,$3,$4,$5)', [
        row.id, seller.username || 'eBay', cost, link.url || null, JSON.stringify(calc)
      ]);
      await client.query('insert into public.price_history (product_id, cost_usd, price_usd, margin, source) values ($1,$2,$3,$4,$5)', [
        row.id, cost, sale, (row.margin_pct || MARGIN * 100) / 100, 'sync'
      ]);
    }
    report.push({ id: row.id, status: (profitable ? 'ok' : 'no rentable → desactivado'), cost, sale, quantity });
  }

  console.table(report);
  const ok = report.filter((r) => r.status === 'ok').length;
  console.log(`resumen: ${ok} ok · ${report.length - ok} con cambios/avisos${DRY ? ' (sin aplicar)' : ''}`);
  await client.end();
}

main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
