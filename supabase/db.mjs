/* =========================================================
   TRAEVOO — migraciones y semilla
   Uso:
     $env:SUPABASE_DB_PASSWORD="..."      (PowerShell)
     node supabase/db.mjs schema
     node supabase/db.mjs seed
   Nunca escribas la contraseña en un archivo.
   ========================================================= */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pg from 'pg';
import { loadEnv } from './env.mjs';

loadEnv();

const __dirname = dirname(fileURLToPath(import.meta.url));

const REF = process.env.SUPABASE_PROJECT_REF || 'kvaltsoikkxmcgfrprfv';
const PASSWORD = process.env.SUPABASE_DB_PASSWORD;
const HOST = process.env.SUPABASE_POOLER_HOST || 'aws-0-us-east-2.pooler.supabase.com';
const PORT = Number(process.env.SUPABASE_POOLER_PORT || 5432);

if (!PASSWORD) {
  console.error('Falta SUPABASE_DB_PASSWORD en el entorno.');
  process.exit(1);
}

const client = new pg.Client({
  host: HOST,
  port: PORT,
  user: 'postgres.' + REF,
  password: PASSWORD,
  database: 'postgres',
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000
});

/* Carga el catálogo desde assets/js/data.js sin duplicarlo */
async function loadCatalog() {
  const src = await readFile(join(__dirname, '..', 'assets', 'js', 'data.js'), 'utf8');
  const ML = {};
  const win = { ML };
  const fn = new Function('window', 'ML', src + '\nreturn window.ML;');
  const out = fn(win, ML);
  return out.PRODUCTS || [];
}

async function runSchema() {
  const sql = await readFile(join(__dirname, 'schema.sql'), 'utf8');
  await client.query(sql);
  console.log('esquema aplicado');
}

async function runOps() {
  const sql = await readFile(join(__dirname, 'ops.sql'), 'utf8');
  await client.query(sql);
  console.log('storage, cola, errores y cron aplicados');
}

async function runAuth() {
  const sql = await readFile(join(__dirname, 'auth.sql'), 'utf8');
  await client.query(sql);
  console.log('perfiles, roles y agencias aplicados');
}

async function runZoom() {
  const sql = await readFile(join(__dirname, 'zoom.sql'), 'utf8');
  await client.query(sql);
  console.log('directorio actualizado a solo Zoom');
}

async function runHardening() {
  const sql = await readFile(join(__dirname, 'hardening.sql'), 'utf8');
  await client.query(sql);
  console.log('endurecimiento aplicado');
}

async function runAdmin() {
  const sql = await readFile(join(__dirname, 'admin.sql'), 'utf8');
  await client.query(sql);
  console.log('admin: roles, reembolsos y auditoria aplicados');
}

async function runTickets() {
  const sql = await readFile(join(__dirname, 'tickets.sql'), 'utf8');
  await client.query(sql);
  console.log('tickets aplicados');
}

async function runMail() {
  const sql = await readFile(join(__dirname, 'mail.sql'), 'utf8');
  await client.query(sql);
  console.log('correos: registro, bajas y tokens aplicados');
}

async function runSubs2() {
  const sql = await readFile(join(__dirname, 'subs.sql'), 'utf8');
  await client.query(sql);
  console.log('sustituciones aplicadas');
}

async function runFulfill() {
  const sql = await readFile(join(__dirname, 'fulfill.sql'), 'utf8');
  await client.query(sql);
  console.log('abastecimiento por articulo aplicado');
}

async function runPagosReglas() {
  const sql = await readFile(join(__dirname, 'pagos-reglas.sql'), 'utf8');
  await client.query(sql);
  console.log('reglas de pago aplicadas');
}

async function runPagos() {
  const sql = await readFile(join(__dirname, 'pagos.sql'), 'utf8');
  await client.query(sql);
  console.log('pagos: referencia, revision y auditoria aplicados');
}

async function runCheckout() {
  const sql = await readFile(join(__dirname, 'checkout.sql'), 'utf8');
  await client.query(sql);
  console.log('checkout: pago e idempotencia aplicados');
}

async function runOrdersAdmin() {
  const sql = await readFile(join(__dirname, 'orders-admin.sql'), 'utf8');
  await client.query(sql);
  console.log('lectura admin de pedidos aplicada');
}

async function runSmart() {
  const sql = await readFile(join(__dirname, 'smartcart.sql'), 'utf8');
  await client.query(sql);
  console.log('smartcart aplicado');
}

async function runCarts() {
  const sql = await readFile(join(__dirname, 'carts.sql'), 'utf8');
  await client.query(sql);
  console.log('carrito por usuario aplicado');
}

async function runFinance() {
  const sql = await readFile(join(__dirname, 'finance.sql'), 'utf8');
  await client.query(sql);
  console.log('margenes, minimos, tasas y rentabilidad aplicados');
}

async function runOrderCosts() {
  const sql = await readFile(join(__dirname, 'ordercosts.sql'), 'utf8');
  await client.query(sql);
  console.log('costos por pedido aplicados');
}

async function runCosts() {
  const sql = await readFile(join(__dirname, 'costs.sql'), 'utf8');
  await client.query(sql);
  console.log('peso, margen e historial aplicados');
}

async function runSource() {
  const sql = await readFile(join(__dirname, 'source.sql'), 'utf8');
  await client.query(sql);
  console.log('columna source aplicada');
}

async function runDetails() {
  const sql = await readFile(join(__dirname, 'details.sql'), 'utf8');
  await client.query(sql);
  console.log('columna details aplicada');
}

async function runSubs() {
  const sql = await readFile(join(__dirname, 'subs.sql'), 'utf8');
  await client.query(sql);
  console.log('columna subcategory aplicada');
}

async function runStock() {
  const sql = await readFile(join(__dirname, 'stock.sql'), 'utf8');
  await client.query(sql);
  console.log('funcion de stock aplicada');
}

async function runVariants() {
  const sql = await readFile(join(__dirname, 'variants.sql'), 'utf8');
  await client.query(sql);
  console.log('columna variants aplicada');
}

async function runSuppliers() {
  const sql = await readFile(join(__dirname, 'suppliers.sql'), 'utf8');
  await client.query(sql);
  console.log('columna links aplicada');
}

async function runGallery() {
  const sql = await readFile(join(__dirname, 'gallery.sql'), 'utf8');
  await client.query(sql);
  console.log('columna images aplicada');
}

async function runUsd() {
  const sql = await readFile(join(__dirname, 'usd.sql'), 'utf8');
  await client.query(sql);
  console.log('columnas de precio renombradas a USD');
}

async function runAccount() {
  const sql = await readFile(join(__dirname, 'account.sql'), 'utf8');
  await client.query(sql);
  console.log('direcciones, preferencias y datos de cuenta aplicados');
}

async function runBranches() {
  const sql = await readFile(join(__dirname, 'branches.sql'), 'utf8');
  await client.query(sql);
  console.log('directorio de agencias cargado');
}

async function runSeed() {
  const products = await loadCatalog();
  const cols = ['id', 'slug', 'brand', 'title', 'subtitle', 'category', 'condition', 'availability',
    'price_usd', 'compare_usd', 'image_url', 'specs', 'deliveries', 'featured', 'tags', 'active', 'sort_order', 'subcategory'];

  let i = 0;
  for (const p of products) {
    i++;
    const values = [
      p.id, p.slug, p.brand, p.title, p.sub || null, p.cat, p.cond || null, p.availability || 'bajo-pedido',
      p.price, p.compare || null, p.img || null, JSON.stringify(p.specs || []),
      p.delivery || ['express', 'smart'], !!p.featured, p.tags || [], (p.availability !== 'agotado'), i, p.subcat || null
    ];
    const placeholders = values.map((_, k) => '$' + (k + 1)).join(',');
    await client.query(
      `insert into public.products (${cols.join(',')}) values (${placeholders})
       on conflict (id) do update set
         slug=excluded.slug, brand=excluded.brand, title=excluded.title, subtitle=excluded.subtitle,
         category=excluded.category, condition=excluded.condition, availability=excluded.availability,
         price_usd=excluded.price_usd, compare_usd=excluded.compare_usd, image_url=excluded.image_url,
         specs=excluded.specs, deliveries=excluded.deliveries, featured=excluded.featured,
         tags=excluded.tags, active=excluded.active, sort_order=excluded.sort_order`,
      values
    );
    if (p.cost) {
      await client.query(
        `insert into public.supplier_costs (product_id, supplier, cost_usd, supplier_url, note)
         values ($1,$2,$3,$4,$5)
         on conflict (product_id, supplier) do update set cost_usd=excluded.cost_usd, supplier_url=excluded.supplier_url`,
        [p.id, (p.supplier && p.supplier.name) || 'Proveedor', p.cost, (p.supplier && p.supplier.url) || null, (p.supplier && p.supplier.note) || null]
      );
    }
  }
  console.log(`semilla aplicada: ${products.length} productos`);
}

async function main() {
  const cmd = process.argv[2] || 'schema';
  await client.connect();
  try {
    if (cmd === 'schema') await runSchema();
    else if (cmd === 'ops') await runOps();
    else if (cmd === 'auth') await runAuth();
    else if (cmd === 'branches') await runBranches();
    else if (cmd === 'account') await runAccount();
    else if (cmd === 'usd') await runUsd();
    else if (cmd === 'gallery') await runGallery();
    else if (cmd === 'suppliers') await runSuppliers();
    else if (cmd === 'variants') await runVariants();
    else if (cmd === 'stock') await runStock();
    else if (cmd === 'subs') await runSubs();
    else if (cmd === 'details') await runDetails();
    else if (cmd === 'source') await runSource();
    else if (cmd === 'costs') await runCosts();
    else if (cmd === 'ordercosts') await runOrderCosts();
    else if (cmd === 'finance') await runFinance();
    else if (cmd === 'carts') await runCarts();
    else if (cmd === 'smartcart') await runSmart();
    else if (cmd === 'ordersadmin') await runOrdersAdmin();
    else if (cmd === 'checkout') await runCheckout();
    else if (cmd === 'pagos') await runPagos();
    else if (cmd === 'pagosreglas') await runPagosReglas();
    else if (cmd === 'fulfill') await runFulfill();
    else if (cmd === 'substitutions') await runSubs2();
    else if (cmd === 'mail') await runMail();
    else if (cmd === 'tickets') await runTickets();
    else if (cmd === 'admin') await runAdmin();
    else if (cmd === 'hardening') await runHardening();
    else if (cmd === 'zoom') await runZoom();
    else if (cmd === 'seed') await runSeed();
    else if (cmd === 'reset') {
      await client.query('drop table if exists public.favorites, public.orders, public.requests, public.newsletter, public.profiles, public.supplier_costs, public.products, public.admins cascade;');
      console.log('tablas eliminadas');
    } else {
      console.error('Comando no válido: ' + cmd);
      process.exitCode = 1;
    }
  } finally {
    await client.end();
  }
}

main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
