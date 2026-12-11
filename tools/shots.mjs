/* Capturas de TRAEVOO vía CDP (Edge con --remote-debugging-port=9222) */
import { writeFileSync, mkdirSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const BASE = 'http://127.0.0.1:9222';
const ORIGIN = 'http://localhost:4173';
const OUT = 'C:/Users/Jose/Documents/traevoo/_shots/';
mkdirSync(OUT, { recursive: true });

const t = await (await fetch(`${BASE}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
let seq = 0; const pending = new Map(); const errors = [];
await new Promise((r) => ws.addEventListener('open', r));
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
});
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { __err: r.exceptionDetails.exception?.description }; return r.result.value; };

await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: ORIGIN + '/' }); await sleep(1400);
await ev('localStorage.clear()');

const SEED = `localStorage.setItem('traevoo.state.v1', JSON.stringify({
  cart: [{id:'sony-wh1000xm4',qty:1},{id:'nike-air-max-90',qty:1}], favs:['apple-watch-se'],
  orders: [{ref:'TRV-K7X2P', at:new Date().toISOString(),
    items:[{id:'sony-wh1000xm4',title:'WH-1000XM4',brand:'Sony',img:'assets/img/headphones.jpg',price:148,qty:1},
           {id:'nike-air-max-90',title:'Air Max 90',brand:'Nike',img:'assets/img/sneaker2.jpg',price:92,qty:1}],
    subtotal:240, off:0, shipping:24.9, deliveryKey:'express', total:264.9, rate:1174.67, totalBs:264.9*1174.67,
    coupon:null, status:'pagado',
    customer:{name:'María Rodríguez',email:'maria@correo.com',phone:'0414 123 4567',state:'Distrito Capital',city:'Caracas',address:'Av. Francisco de Miranda, Torre X, piso 4',notes:''},
    pay:'pagomovil'}],
  requests:[{id:'REQ-DEMO',at:new Date().toISOString(),status:'nueva',product:'Auriculares Sony WH-1000XM5',brand:'Sony',model:'WH-1000XM5',budget:'280',qty:'1',description:'Color negro',reference:''}],
  user:{email:'maria@correo.com',name:'María Rodríguez'}, extra:[],
  profile:{phone:'0414 123 4567',city:'Caracas',address:'Av. Francisco de Miranda, Torre X, piso 4'},
  delivery:'express', coupon:null, checkout:null}));`;

const PAGES = [
  { n: 'home', url: '/#/', w: 1440, h: 1050 },
  { n: 'home-full', url: '/#/', w: 1440, h: 1000, full: true },
  { n: 'm-home', url: '/#/', w: 390, h: 844, mobile: true },
  { n: 'shop', url: '/#/tienda', w: 1440, h: 1050 },
  { n: 'm-shop', url: '/#/tienda', w: 390, h: 844, mobile: true },
  { n: 'pdp', url: '/#/p/sony-wh1000xm4', w: 1440, h: 1000 },
  { n: 'm-pdp', url: '/#/p/sony-wh1000xm4', w: 390, h: 844, mobile: true },
  { n: 'cart', url: '/#/carrito', w: 1440, h: 950, seed: true },
  { n: 'checkout', url: '/#/checkout', w: 1440, h: 1000, seed: true },
  { n: 'order', url: '/#/pedido/TRV-K7X2P', w: 1440, h: 1000, seed: true },
  { n: 'admin', url: '/#/admin', w: 1440, h: 1100, seed: true },
  { n: 'request', url: '/#/solicitar', w: 1440, h: 900 },
  { n: 'help', url: '/#/ayuda', w: 1440, h: 1100 },
  { n: 'auth', url: '/#/', w: 1440, h: 1000, pre: `document.querySelector('[data-action=open-auth]').click()` }
];

let nav = 0;
for (const p of PAGES) {
  await send('Emulation.setDeviceMetricsOverride', { width: p.w, height: p.h, deviceScaleFactor: 1, mobile: !!p.mobile });
  if (p.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (p.seed) await ev(SEED);
  errors.length = 0;
  await send('Page.navigate', { url: ORIGIN + '/?v=' + (++nav) + p.url });
  await sleep(2300);
  if (p.pre) { await ev(p.pre); await sleep(600); }
  await ev("document.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; i.src = i.src; })");
  await sleep(1000);
  await sleep(900);
  let params = { format: 'png' };
  if (p.full) {
    const m = await send('Page.getLayoutMetrics');
    const s = m.cssContentSize || m.contentSize;
    params = { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: s.width, height: Math.min(s.height, 7000), scale: 1 } };
  }
  const { data } = await send('Page.captureScreenshot', params);
  writeFileSync(OUT + p.n + '.png', Buffer.from(data, 'base64'));
  const info = await ev(`({ h: document.querySelector('#app')?.innerHTML.length, t: document.title })`);
  console.log('ok', p.n, JSON.stringify(info), errors.length ? 'ERR ' + errors[0].slice(0, 160) : '');
}
await fetch(`${BASE}/json/close/${t.id}`);
process.exit(0);
