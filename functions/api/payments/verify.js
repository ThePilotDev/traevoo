/* =========================================================
   TRAEVOO — verificación de pagos (Pabilo)
   POST /api/payments/verify
   body: { reference, amount, bank, phone, date, order }
   Si no hay credenciales configuradas responde "manual" para
   que el pedido quede en verificación (hasta 1 día hábil).
   ========================================================= */

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch (e) { return json({ ok: false, error: 'cuerpo inválido' }, 400); }

  const reference = String(body.reference || '').trim();
  const amount = Number(body.amount) || 0;
  if (!reference || amount <= 0) return json({ ok: false, error: 'faltan referencia o monto' }, 400);

  const apiUrl = env.PABILO_API_URL;
  const apiKey = env.PABILO_API_KEY;
  if (!apiUrl || !apiKey) {
    return json({
      ok: true,
      status: 'pendiente',
      manual: true,
      message: 'Verificación manual: puede tardar hasta 1 día hábil.'
    });
  }

  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        authorization: 'Bearer ' + apiKey,
        'content-type': 'application/json',
        accept: 'application/json'
      },
      body: JSON.stringify({
        reference: reference,
        amount: amount,
        currency: 'VES',
        bank: body.bank || null,
        phone: body.phone || null,
        date: body.date || null,
        metadata: { order: body.order || null }
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return json({ ok: false, status: 'pendiente', manual: true, error: data.message || ('Pabilo ' + res.status) });
    }

    const state = String(data.status || data.state || '').toLowerCase();
    const paid = ['confirmed', 'approved', 'paid', 'completed', 'success'].indexOf(state) > -1;
    return json({
      ok: true,
      status: paid ? 'confirmado' : 'pendiente',
      manual: !paid,
      provider: data
    });
  } catch (err) {
    return json({ ok: false, status: 'pendiente', manual: true, error: 'No se pudo consultar al proveedor' });
  }
}

export async function onRequestGet() {
  return json({ ok: true, provider: 'pabilo', configured: false }, 200);
}
