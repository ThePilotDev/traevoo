/* Prueba de la integración Supabase desde el navegador (CDP). */
import { setTimeout as sleep } from 'node:timers/promises';
const BASE = 'http://127.0.0.1:9222';
const ORIGIN = 'http://localhost:4173';

const t = await (await fetch(`${BASE}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
let seq = 0; const pending = new Map();
await new Promise((r) => ws.addEventListener('open', r));
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
});
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return { __err: r.exceptionDetails.exception?.description };
  return r.result.value;
};
const check = (name, ok, extra = '') => console.log((ok ? 'PASS ' : 'FALLA') + '  ' + name + (extra ? '  → ' + extra : ''));

await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: ORIGIN + '/' });
await sleep(3000);

check('cliente cargado', await ev('!!(ML.SB && ML.SB.enabled)'));

const prod = await ev('ML.SB.products().then(l => ({ n: l.length, first: l[0] && l[0].title }))');
check('catálogo desde Supabase', prod && prod.n === 19, JSON.stringify(prod));

const remoteUsed = await ev('(ML.remoteCatalog || []).length');
check('catálogo remoto en uso', remoteUsed === 19, 'remote=' + remoteUsed);

const signup = await ev(`ML.SB.signUp('prueba+${Date.now()}@traevoo.com','prueba12345','Prueba').then(r => r)`);
check('registro responde', !!signup && (signup.ok === true || /rate limit/i.test(signup.error || '')), JSON.stringify(signup));

const order = await ev(`(() => {
  const ref = 'TRV-' + Math.random().toString(36).slice(2,7).toUpperCase();
  const o = { ref, customer: { name: 'Prueba', email: 'prueba@traevoo.com', phone: '0414', state: 'Distrito Capital', city: 'Caracas', address: 'Calle 1' },
    items: [{ id: 'sony-wh1000xm4', title: 'WH-1000XM4', brand: 'Sony', img: 'assets/img/headphones.jpg', price: 148, qty: 1 }],
    subtotal: 148, deliveryKey: 'express', shipping: 24.9, off: 0, total: 172.9, rate: 1174.67, totalBs: 203100, pay: 'pagomovil', status: 'recibido' };
  window.__testRef = ref;
  return ML.SB.createOrder(o).then(r => ({ ok: true, ref })).catch(e => ({ ok: false, msg: e.message, detail: e.detail }));
})()`);
check('pedido insertado', order && order.ok, JSON.stringify(order));

const track = await ev(`ML.SB.trackOrder(window.__testRef,'prueba@traevoo.com').then(r => r ? { ref: r.ref, status: r.status } : null)`);
check('seguimiento por ref + correo', track && track.ref === order.ref, JSON.stringify(track));

const badTrack = await ev(`ML.SB.trackOrder(window.__testRef,'otro@correo.com').then(r => r)`);
check('seguimiento rechaza correo ajeno', badTrack === null, String(badTrack));

const req = await ev(`ML.SB.createRequest({ product: 'Prueba CDP', brand: 'Test' }).then(() => true).catch(e => e.message)`);
check('solicitud insertada', req === true, String(req));

const news = await ev(`ML.SB.subscribe('news@traevoo.com').then(() => true).catch(e => e.message)`);
check('newsletter insertada', news === true, String(news));

const noLeak = await ev(`ML.SB.rest('supplier_costs?select=*').then(r => r.length).catch(e => 'bloqueado')`);
check('costos protegidos por RLS', noLeak === 'bloqueado' || noLeak === 0, String(noLeak));

await fetch(`${BASE}/json/close/${t.id}`);
process.exit(0);
