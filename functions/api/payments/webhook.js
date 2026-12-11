/* =========================================================
   TRAEVOO — webhook de pagos (Pabilo)
   POST /api/payments/webhook
   Verifica la firma HMAC-SHA256 del cuerpo con PABILO_WEBHOOK_SECRET,
   registra el evento (idempotente por id) y confirma el pedido.
   ========================================================= */

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });

async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
  const A = String(a || ''), B = String(b || '');
  if (A.length !== B.length) return false;
  let out = 0;
  for (let i = 0; i < A.length; i++) out |= A.charCodeAt(i) ^ B.charCodeAt(i);
  return out === 0;
}

async function supabase(env, path, init) {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_KEY;
  if (!url || !key) throw new Error('Supabase no configurado');
  const res = await fetch(url.replace(/\/$/, '') + '/rest/v1/' + path, {
    ...init,
    headers: {
      apikey: key,
      authorization: 'Bearer ' + key,
      'content-type': 'application/json',
      ...(init && init.headers ? init.headers : {})
    }
  });
  return res;
}

export async function onRequestPost({ request, env }) {
  const raw = await request.text();
  const secret = env.PABILO_WEBHOOK_SECRET;
  if (!secret) return json({ ok: false, error: 'webhook sin secreto configurado' }, 500);

  const signature =
    request.headers.get('x-pabilo-signature') ||
    request.headers.get('pabilo-signature') ||
    request.headers.get('x-signature') || '';
  const expected = await hmacHex(secret, raw);
  if (!safeEqual(expected, signature.replace(/^sha256=/, ''))) {
    return json({ ok: false, error: 'firma inválida' }, 401);
  }

  let event;
  try { event = JSON.parse(raw); } catch (e) { return json({ ok: false, error: 'cuerpo inválido' }, 400); }

  const id = String(event.id || event.event_id || '') || await hmacHex(secret, raw).then((h) => h.slice(0, 32));
  const type = String(event.type || event.event || '').toLowerCase();
  const data = event.data || event.payload || {};
  const orderRef = data.order || data.reference_order || data.metadata && data.metadata.order || null;

  // idempotencia: el mismo evento no se procesa dos veces
  const ins = await supabase(env, 'payment_events?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify([{ id: id, type: type, order_ref: orderRef, payload: event }])
  });
  if (!ins.ok) return json({ ok: false, error: 'no se pudo registrar el evento' }, 500);

  const paid = ['payment.confirmed', 'payment.approved', 'payment.succeeded', 'charge.paid'].indexOf(type) > -1 ||
    ['confirmed', 'approved', 'paid', 'completed', 'success'].indexOf(String(data.status || '').toLowerCase()) > -1;

  if (paid && orderRef) {
    await supabase(env, 'orders?ref=eq.' + encodeURIComponent(orderRef), {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        payment_status: 'confirmado',
        paid_at: new Date().toISOString(),
        verified_by: 'pabilo-webhook',
        payment_ref: data
      })
    });
    await supabase(env, 'payment_audit', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify([{ order_ref: orderRef, actor: 'pabilo', action: 'confirmar', reference: data.reference || null, amount: data.amount || null, meta: event }])
    });
  }

  return json({ ok: true, received: id, paid: paid });
}

export async function onRequestGet() {
  return json({ ok: true, endpoint: 'pabilo-webhook' });
}
