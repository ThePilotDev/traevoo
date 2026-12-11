/* Verificación del sitio desplegado en Cloudflare Pages. */
import { setTimeout as sleep } from 'node:timers/promises';
const BASE = 'http://127.0.0.1:9222';
const URL = process.argv[2] || 'https://traevoo.pages.dev/';

const t = await (await fetch(`${BASE}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
let seq = 0; const pending = new Map(); const errors = [];
await new Promise((r) => ws.addEventListener('open', r));
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text);
});
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return { __err: r.exceptionDetails.exception?.description };
  return r.result.value;
};
const check = (name, ok, extra = '') => console.log((ok ? 'PASS ' : 'FALLA') + '  ' + name + (extra ? '  → ' + extra : ''));

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Page.navigate', { url: URL });
await sleep(4500);

const info = await ev(`({
  title: document.title,
  sb: !!(ML.SB && ML.SB.enabled),
  remote: (ML.remoteCatalog || []).length,
  cards: document.querySelectorAll('.card').length,
  cats: document.querySelectorAll('.cat-tile').length,
  sw: document.documentElement.scrollWidth,
  iw: window.innerWidth,
  cw: document.documentElement.clientWidth
})`);
check('página cargada', info && info.title.includes('Traevoo'), JSON.stringify(info));
check('Supabase activo en producción', info.sb === true);
check('catálogo remoto', typeof info.remote === 'number', 'remote=' + info.remote);
check('sin scroll horizontal', info.sw <= info.iw + 1, info.sw + '/' + info.iw);
check('sin errores de consola', errors.length === 0, errors.slice(0, 2).join(' | '));

const perf = await ev(`(() => { const n = performance.getEntriesByType('navigation')[0]; return n ? { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) } : null; })()`);
check('carga rápida', perf && perf.dcl < 2000, JSON.stringify(perf));

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(600);
const mob = await ev(`(() => { window.scrollTo(600, 0); return { sw: document.documentElement.scrollWidth, iw: window.innerWidth, x: window.scrollX }; })()`);
check('móvil sin scroll horizontal', mob.sw <= mob.iw + 1 && mob.x === 0, JSON.stringify(mob));

await fetch(`${BASE}/json/close/${t.id}`);
process.exit(0);
