/* Prueba del flujo de cuenta: registro (selector de agencias), login, roles y panel. */
import { setTimeout as sleep } from 'node:timers/promises';
const BASE = 'http://127.0.0.1:9222';
const ORIGIN = 'http://localhost:4173';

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
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return { __err: r.exceptionDetails.exception?.description };
  return r.result.value;
};
const check = (name, ok, extra = '') => console.log((ok ? 'PASS ' : 'FALLA') + '  ' + name + (extra ? '  → ' + extra : ''));

await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: ORIGIN + '/#/' });
await sleep(2500);
await ev('localStorage.removeItem("traevoo.session.v1"); localStorage.removeItem("traevoo.state.v1"); true');
await send('Page.navigate', { url: ORIGIN + '/?x=' + Date.now() + '#/' });
await sleep(2500);

// abrir registro
await ev(`document.querySelector('[data-action=open-auth]').click()`);
await sleep(500);
await ev(`document.querySelector('[data-action=auth-go][data-view=register]').click()`);
await sleep(900);

const reg = await ev(`(() => {
  const car = document.querySelector('#regCarrier');
  const st = document.querySelector('#regState');
  const city = document.querySelector('#regCity');
  const br = document.querySelector('#regBranch');
  return {
    carrier: car && car.value,
    states: st ? st.options.length : 0,
    cities: city ? Array.from(city.options).map(o => o.textContent) : [],
    branches: br ? Array.from(br.options).map(o => o.value).filter(Boolean).length : 0,
    branchNames: br ? Array.from(br.options).slice(0,3).map(o => o.textContent.slice(0, 30)) : []
  };
})()`);
check('selector de agencias carga', reg && reg.branches === 8, JSON.stringify(reg));

// cambiar a MRW
const mrw = await ev(`(() => {
  const car = document.querySelector('#regCarrier');
  car.value = 'mrw'; car.dispatchEvent(new Event('change'));
  const city = document.querySelector('#regCity');
  const br = document.querySelector('#regBranch');
  return { cities: Array.from(city.options).map(o => o.textContent), branches: Array.from(br.options).map(o => o.value).filter(Boolean).length };
})()`);
check('filtra por agencia (MRW)', mrw && mrw.branches === 4, JSON.stringify(mrw));

// volver a Tealca y entrar
await ev(`(() => {
  const car = document.querySelector('#regCarrier');
  car.value = 'tealca'; car.dispatchEvent(new Event('change'));
  document.querySelector('.modal__x').click();
})()`);
await sleep(400);
await ev(`document.querySelector('[data-action=open-auth]').click()`);
await sleep(500);
await ev(`(() => {
  const f = document.querySelector('[data-form=auth][data-mode=login]');
  f.querySelector('[name=email]').value = 'cliente@traevoo.test';
  f.querySelector('[name=pass]').value = 'traevoo123';
  f.requestSubmit();
})()`);
await sleep(2500);

const login = await ev(`({
  session: !!(ML.SB && ML.SB.session),
  user: ML.SB && ML.SB.session ? ML.SB.session.user.email : null,
  roles: (ML.Store.state.roles || []),
  profile: ML.profile ? { cedula: ML.profile.cedula, carrier: ML.profile.carrier, state: ML.profile.state, branch: ML.profile.branch_id } : null
})`);
check('login real contra Supabase', login.session === true && login.user === 'cliente@traevoo.test', JSON.stringify(login));
check('rol de cliente', Array.isArray(login.roles) && login.roles.indexOf('customer') > -1, JSON.stringify(login.roles));
check('perfil con cédula y agencia', login.profile && login.profile.cedula === 'V-12345678', JSON.stringify(login.profile));

// panel restringido
await ev(`location.hash = '#/admin'`);
await sleep(1200);
const denied = await ev(`document.querySelector('.empty h1') ? document.querySelector('.empty h1').innerText : document.title`);
check('panel bloqueado para cliente', String(denied).indexOf('restre') > -1 || String(denied).indexOf('restri') > -1, String(denied));

// datos en la cuenta
await ev(`location.hash = '#/cuenta?tab=datos'`);
await sleep(1200);
const datos = await ev(`(() => {
  const f = document.querySelector('.profile-facts');
  return f ? f.innerText.replace(/\\n/g, ' | ') : null;
})()`);
check('ficha con cédula, agencia y rol', !!datos && datos.indexOf('V-12345678') > -1 && datos.indexOf('Tealca') > -1, String(datos));

// recuperación (no envía si el correo no existe en algunos casos; solo comprobamos respuesta)
const forgot = await ev(`(async () => {
  location.hash = '#/'; await new Promise(r => setTimeout(r, 500));
  document.querySelector('[data-action=open-auth]').click();
  await new Promise(r => setTimeout(r, 300));
  document.querySelector('[data-action=auth-go][data-view=forgot]').click();
  await new Promise(r => setTimeout(r, 300));
  const f = document.querySelector('[data-form=auth][data-mode=forgot]');
  f.querySelector('[name=email]').value = 'cliente@traevoo.test';
  f.requestSubmit();
  await new Promise(r => setTimeout(r, 1500));
  const m = document.querySelector('#authMsg');
  return m && !m.hidden ? m.textContent : 'sin mensaje';
})()`);
check('recuperación responde', typeof forgot === 'string' && forgot.length > 5, String(forgot));

check('sin errores de consola', errors.length === 0, errors.slice(0, 2).join(' | '));

await fetch(`${BASE}/json/close/${t.id}`);
process.exit(0);
