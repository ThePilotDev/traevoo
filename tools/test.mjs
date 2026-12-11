/* Prueba funcional de TRAEVOO vía CDP.
   Requiere Edge con --remote-debugging-port=9222
   Uso: node tools/test.mjs
*/
import { setTimeout as sleep } from 'node:timers/promises';
const BASE = 'http://127.0.0.1:9222';
const ORIGIN = 'http://localhost:4173';

const t = await (await fetch(`${BASE}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
let seq = 0; const pending = new Map();
await new Promise((r) => ws.addEventListener('open', r));
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    m.error ? p.rej(new Error(m.error.message)) : p.res(m.result);
  }
});
const send = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq;
  pending.set(id, { res, rej });
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval error');
  return r.result.value;
};
const go = async (hash) => { await send('Page.navigate', { url: ORIGIN + '/?t=' + Date.now() + hash }); await sleep(2200); };
const check = (name, ok, extra = '') => console.log((ok ? 'PASS ' : 'FALLA') + '  ' + name + (extra ? '  → ' + extra : ''));

await send('Page.enable');
await send('Runtime.enable');

// 0. arranque limpio
await go('/#/');
await evaluate('localStorage.clear()');
await go('/#/');

// 1. home
const home = await evaluate(`({
  title: document.querySelector('.hero__title')?.innerText.replace(/\\n/g, ' '),
  cards: document.querySelectorAll('.card').length,
  cats: document.querySelectorAll('.cat-tile').length,
  nav: [...document.querySelectorAll('.nav-links a')].map(a => a.textContent)
})`);
check('home monta', home.cards === 8 && home.cats === 8, JSON.stringify(home));

// 2. sin rastros de courier / marketplace en la interfaz
const forbidden = await evaluate(`(() => {
  const txt = document.body.innerText.toLowerCase();
  const words = ['ebay', 'casillero', 'courier', 'marítimo', 'maritimo', 'aéreo', 'aereo', 'encomienda', 'proxy', 'intermediario'];
  return words.filter(w => txt.includes(w));
})()`);
check('sin lenguaje de intermediación', forbidden.length === 0, JSON.stringify(forbidden));

// 3. añadir al carrito desde el listado
await go('/#/tienda');
await evaluate(`document.querySelector('.card__add').click()`);
const cart1 = await evaluate(`JSON.parse(localStorage.getItem('traevoo.state.v1')).cart`);
check('add al carrito', cart1.length === 1, JSON.stringify(cart1));

// 4. stepper del producto (stock limitado = 2)
await go('/#/p/airpods-pro-2');
await evaluate(`document.querySelector('[data-action=pdp-qty][data-delta="1"]').click(); document.querySelector('[data-action=add][data-qty-target]').click();`);
const cart2 = await evaluate(`JSON.parse(localStorage.getItem('traevoo.state.v1')).cart`);
check('stepper respeta stock limitado', cart2.find(l => l.id === 'airpods-pro-2')?.qty === 2, JSON.stringify(cart2));

// 5. cupón y totales
await go('/#/carrito');
const antes = await evaluate(`document.querySelector('.summary__total strong')?.innerText`);
await evaluate(`(() => { const i = document.querySelector('input[name=code]'); i.value = 'BIENVENIDA10'; i.form.requestSubmit(); })()`);
await sleep(500);
const cupon = await evaluate(`({ on: !!document.querySelector('.coupon--on'), total: document.querySelector('.summary__total strong')?.innerText, bs: document.querySelector('.summary__bs')?.innerText })`);
check('cupón aplicado y total en Bs', cupon.on === true, JSON.stringify({ antes, cupon }));

// 6. checkout: validación
await go('/#/checkout');
await evaluate(`document.querySelector('[data-form=checkout]').requestSubmit()`);
await sleep(300);
const sigue = await evaluate(`location.hash`);
check('checkout no avanza sin datos', sigue.indexOf('/checkout') > -1, sigue);

// 7. pedido
await evaluate(`(() => {
  const f = document.querySelector('[data-form=checkout]');
  const set = (n, v) => { const el = f.querySelector('[name="' + n + '"]'); el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); };
  set('name', 'María Rodríguez'); set('email', 'maria@correo.com'); set('phone', '0414 123 4567');
  set('city', 'Caracas'); set('address', 'Av. Francisco de Miranda, Torre X, piso 4');
  f.querySelector('[name=terms]').checked = true;
  f.requestSubmit();
})()`);
await sleep(1200);
const pedido = await evaluate(`({
  hash: location.hash,
  ordenes: JSON.parse(localStorage.getItem('traevoo.state.v1')).orders.length,
  ref: document.querySelector('.order-ref__code')?.innerText,
  estado: document.querySelector('.timeline')?.innerText.split('\\n')[0],
  totalBs: document.querySelector('.summary__bs')?.innerText
})`);
check('pedido creado con ref TRV', String(pedido.hash).includes('/pedido/TRV-') && pedido.ordenes === 1, JSON.stringify(pedido));

// 8. persistencia y estados
const ref = pedido.ref;
await go('/#/pedido/' + ref);
const recarga = await evaluate(`document.querySelector('.order-ref__code')?.innerText`);
check('pedido persiste al recargar', recarga === ref, recarga);
const estados = await evaluate(`document.querySelectorAll('.timeline li').length`);
check('seguimiento con 8 estados', estados === 8, 'estados=' + estados);

// 9. cuenta
await go('/#/cuenta');
await evaluate(`document.querySelector('[data-action=open-auth][data-tab=register]').click()`);
await sleep(300);
await evaluate(`(() => {
  const f = document.querySelector('[data-form=auth][data-mode=register]');
  f.querySelector('[name=name]').value = 'José Pérez';
  f.querySelector('[name=email]').value = 'jose@correo.com';
  f.querySelector('[name=pass]').value = 'secreto123';
  f.requestSubmit();
})()`);
await sleep(700);
const cuenta = await evaluate(`({ user: JSON.parse(localStorage.getItem('traevoo.state.v1')).user?.email, pedidos: document.querySelectorAll('.order-card').length })`);
check('registro + historial', cuenta.user === 'jose@correo.com' && cuenta.pedidos === 1, JSON.stringify(cuenta));

// 10. buscador
await go('/#/');
await evaluate(`document.querySelector('[data-action=open-search]').click()`);
await sleep(300);
await evaluate(`(() => { const i = document.querySelector('#searchInput'); i.value = 'sony'; i.dispatchEvent(new Event('input', {bubbles:true})); })()`);
const hits = await evaluate(`document.querySelectorAll('.search-hit').length`);
check('buscador filtra', hits > 0, 'hits=' + hits);
await evaluate(`document.querySelector('[data-action=close-modal]').click()`);

// 11. solicitud de producto
await go('/#/solicitar');
await evaluate(`(() => {
  const f = document.querySelector('[data-form=request]');
  f.querySelector('[name=product]').value = 'Auriculares Sony WH-1000XM5';
  f.querySelector('[name=brand]').value = 'Sony';
  f.querySelector('[name=budget]').value = '280';
  f.requestSubmit();
})()`);
await sleep(500);
const solicitud = await evaluate(`({ total: JSON.parse(localStorage.getItem('traevoo.state.v1')).requests.length, done: !document.querySelector('#requestDone').hidden })`);
check('solicitud guardada', solicitud.total === 1 && solicitud.done === true, JSON.stringify(solicitud));

// 12. admin: producto con margen
await go('/#/admin');
const precioCalc = await evaluate(`(() => {
  const f = document.querySelector('[data-form=admin]');
  f.querySelector('[name=title]').value = 'WH-1000XM5';
  f.querySelector('[name=brand]').value = 'Sony';
  f.querySelector('[name=cost]').value = '100';
  f.querySelector('[name=margin]').value = '30';
  f.querySelector('[name=cost]').dispatchEvent(new Event('input', { bubbles: true }));
  f.querySelector('[name=margin]').dispatchEvent(new Event('input', { bubbles: true }));
  return document.querySelector('#admPrice').innerText;
})()`);
check('precio calculado por margen', precioCalc === '€130', precioCalc);
await evaluate(`document.querySelector('[data-form=admin]').requestSubmit()`);
await sleep(800);
const extra = await evaluate(`JSON.parse(localStorage.getItem('traevoo.state.v1')).extra`);
check('producto guardado con costo interno', extra.length === 1 && extra[0].price === 130 && extra[0].cost === 100, JSON.stringify(extra.map(p => ({ p: p.price, c: p.cost }))));

// 13. catálogo suma la pieza
await go('/#/tienda');
const total = await evaluate(`document.querySelectorAll('.card').length`);
check('catálogo suma la pieza nueva', total === 20, 'cards=' + total);

// 14. 404
await go('/#/no-existe');
const notfound = await evaluate(`document.querySelector('.empty h1')?.innerText`);
check('404 amable', !!notfound, String(notfound));

await fetch(`${BASE}/json/close/${t.id}`);
process.exit(0);
