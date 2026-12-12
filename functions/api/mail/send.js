/* =========================================================
   TRAEVOO — correo transaccional
   POST /api/mail/send
   body: { template, to, data, order }
   Proveedor: Resend (RESEND_API_KEY). Sin clave, se registra
   como "sin-proveedor" y no se rompe nada.
   ========================================================= */

const json = (d, s = 200) =>
  new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const B = {
  ivory: '#F7F4EE', carbon: '#15171A', accent: '#5B79E6', muted: '#6B6B6B', line: '#E4DED3', sand: '#EFEAE1'
};

const TEMPLATES = {
  welcome: { subject: 'Bienvenido a Traevoo', title: 'Ya eres parte de Traevoo', intro: 'Guardamos tu cuenta. Cuando quieras, entra y mira lo que hay hoy: piezas elegidas una por una, con precio final en bolívares.', cta: ['Explorar la tienda', '#/tienda'] },
  verify: { subject: 'Confirma tu correo', title: 'Confirma tu correo', intro: 'Solo falta un paso para activar tu cuenta: confirma que este correo es tuyo.', cta: ['Confirmar correo', '#/cuenta'] },
  reset: { subject: 'Recupera tu contraseña', title: 'Restablecer contraseña', intro: 'Pediste cambiar tu contraseña. Si no fuiste tú, ignora este correo: no cambia nada.', cta: ['Cambiar contraseña', '#/cuenta'] },
  order_received: { subject: 'Recibimos tu pedido', title: 'Recibimos tu pedido', intro: 'Ya está registrado. Te escribimos por WhatsApp para coordinar el pago y lo preparamos en cuanto se confirme.', order: true },
  payment_confirmed: { subject: 'Pago confirmado', title: 'Pago confirmado', intro: 'Recibimos tu pago y tu pedido entra en preparación. Te avisamos en cada cambio de estado.', order: true },
  purchase_confirmed: { subject: 'Compra confirmada con el proveedor', title: 'Compra confirmada', intro: 'Ya aseguramos tu pieza con el proveedor. Te avisamos cuando salga en camino.', order: true },
  in_transit: { subject: 'Tu pedido va en camino', title: 'En camino', intro: 'Tu pedido salió del proveedor y va en tránsito hacia Venezuela. Puede tardar unos días según la ruta.', order: true },
  in_venezuela: { subject: 'Tu pedido llegó a Venezuela', title: 'Llegó a Venezuela', intro: 'Tu pedido ya está en el país. Sigue la inspección y la distribución a tu oficina.', order: true },
  distribution: { subject: 'Tu pedido está en distribución', title: 'En distribución', intro: 'Tu pedido salió hacia tu oficina de Zoom. Te avisamos cuando esté disponible para retirar.', order: true },
  delivered: { subject: 'Tu pedido fue entregado', title: 'Entregado', intro: 'Tu pedido llegó a su destino. Gracias por comprar en Traevoo: si algo no cuadra, escríbenos.', order: true },
  incident: { subject: 'Novedad con tu pedido', title: 'Hay una novedad con tu pedido', intro: 'Encontramos una incidencia durante la preparación. Te escribimos por WhatsApp con la solución: reemplazo o devolución del 100%.', order: true },
  cancelled: { subject: 'Pedido cancelado', title: 'Pedido cancelado', intro: 'Tu pedido fue cancelado. Si hiciste un pago, se devuelve el 100% por el mismo medio.', order: true },
  refunded: { subject: 'Reembolso procesado', title: 'Reembolso procesado', intro: 'Procesamos tu reembolso completo. Puede tardar hasta un día hábil en reflejarse según tu banco.', order: true }
};

function money(n) { return 'US$ ' + (Number(n) || 0).toFixed(2).replace('.', ','); }

function render(template, data, origin) {
  const t = TEMPLATES[template];
  if (!t) return null;
  const d = data || {};
  const items = (d.items || []).map((it) =>
    '<tr><td style="padding:8px 0;border-bottom:1px solid ' + B.line + ';font:400 13px Arial,sans-serif;color:' + B.carbon + '">' + escapeHtml(it.title) + '</td>' +
    '<td style="padding:8px 0;border-bottom:1px solid ' + B.line + ';text-align:center;font:400 13px Arial,sans-serif;color:' + B.muted + '">×' + (it.qty || 1) + '</td>' +
    '<td style="padding:8px 0;border-bottom:1px solid ' + B.line + ';text-align:right;font:400 13px Arial,sans-serif;color:' + B.carbon + '">' + money(it.price) + '</td></tr>'
  ).join('');

  const orderBlock = t.order && d.ref ? (
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;border:1px solid ' + B.line + ';border-radius:4px;">' +
      '<tr><td style="padding:14px 16px;background:' + B.ivory + ';font:600 12px Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:' + B.muted + '">Pedido ' + escapeHtml(d.ref) + '</td></tr>' +
      '<tr><td style="padding:4px 16px 12px;">' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + items + '</table>' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px;">' +
          '<tr><td style="font:400 13px Arial,sans-serif;color:' + B.muted + '">Total</td><td style="text-align:right;font:600 15px Arial,sans-serif;color:' + B.carbon + '">' + money(d.total) + '</td></tr>' +
          (d.totalBs ? '<tr><td style="font:400 12px Arial,sans-serif;color:' + B.muted + '">En bolívares</td><td style="text-align:right;font:400 12px Arial,sans-serif;color:' + B.muted + '">Bs ' + Number(d.totalBs).toLocaleString('es-VE', { maximumFractionDigits: 2 }) + '</td></tr>' : '') +
        '</table>' +
      '</td></tr>' +
    '</table>'
  ) : '';

  const cta = t.cta && origin ? (
    '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0;"><tr><td style="border-radius:3px;background:' + B.carbon + '">' +
      '<a href="' + origin + '/#' + (t.cta[1] || '/') + '" style="display:inline-block;padding:12px 22px;font:500 12px Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#fff;text-decoration:none;">' + escapeHtml(t.cta[0]) + '</a>' +
    '</td></tr></table>'
  ) : '';

  const unsub = d.marketing && d.token
    ? '<p style="margin:6px 0 0;font:400 10px Arial,sans-serif;color:' + B.muted + '"><a href="' + origin + '/api/mail/unsubscribe?token=' + encodeURIComponent(d.token) + '" style="color:' + B.muted + '">Darme de baja</a></p>'
    : '<p style="margin:6px 0 0;font:400 10px Arial,sans-serif;color:' + B.muted + '">Recibes este correo porque hiciste un pedido en Traevoo.</p>';

  const html =
    '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + escapeHtml(t.subject) + '</title></head>' +
    '<body style="margin:0;padding:0;background:' + B.ivory + ';">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + B.ivory + ';padding:28px 14px;"><tr><td align="center">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border:1px solid ' + B.line + ';border-radius:4px;">' +
        '<tr><td style="padding:26px 28px 0;font:600 15px Arial,sans-serif;letter-spacing:-.02em;color:' + B.carbon + ';">traevoo</td></tr>' +
        '<tr><td style="padding:18px 28px 0;"><h1 style="margin:0 0 12px;font:400 24px Georgia,serif;line-height:1.25;color:' + B.carbon + ';">' + escapeHtml(t.title) + '</h1>' +
          '<p style="margin:0 0 6px;font:400 13px/1.65 Arial,sans-serif;color:' + B.muted + ';">' + escapeHtml(t.intro) + '</p>' +
          (d.note ? '<p style="margin:10px 0 0;font:400 13px/1.65 Arial,sans-serif;color:' + B.carbon + ';">' + escapeHtml(d.note) + '</p>' : '') +
          orderBlock + cta +
        '</td></tr>' +
        '<tr><td style="padding:22px 28px 26px;border-top:1px solid ' + B.line + ';margin-top:18px;">' +
          '<p style="margin:0;font:400 11px Arial,sans-serif;color:' + B.muted + ';">Traevoo · Lo difícil de encontrar, más fácil de comprar.</p>' + unsub +
        '</td></tr>' +
      '</table>' +
      '<p style="margin:14px 0 0;font:400 9px Arial,sans-serif;color:' + B.muted + ';">Si no reconoces este correo, ignóralo.</p>' +
    '</td></tr></table></body></html>';

  return { subject: t.subject, html: html, text: t.title + '\n\n' + t.intro + (d.ref ? '\n\nPedido ' + d.ref : '') };
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function log(env, row) {
  try {
    await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/mail_log', {
      method: 'POST',
      headers: { apikey: env.SUPABASE_SERVICE_KEY, authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY, 'content-type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify([row])
    });
  } catch (e) {}
}

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch (e) { return json({ ok: false, error: 'cuerpo inválido' }, 400); }

  const template = String(body.template || '');
  const to = String(body.to || '').trim();
  if (!TEMPLATES[template]) return json({ ok: false, error: 'plantilla desconocida' }, 400);
  if (!to || to.indexOf('@') < 1) return json({ ok: false, error: 'correo inválido' }, 400);

  const origin = new URL(request.url).origin;
  const mail = render(template, body.data || {}, origin);
  const row = { template: template, to_email: to, order_ref: (body.data && body.data.ref) || null, payload: body.data || {}, status: 'pendiente', attempts: 0 };

  if (!env.RESEND_API_KEY) {
    await log(env, Object.assign({}, row, { status: 'sin-proveedor' }));
    return json({ ok: true, queued: false, provider: 'none' }, 202);
  }

  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({
          from: env.MAIL_FROM || 'Traevoo <hola@traevoo.com>',
          to: [to],
          subject: mail.subject,
          html: mail.html,
          text: mail.text,
          reply_to: env.MAIL_REPLY_TO || undefined
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        await log(env, Object.assign({}, row, { status: 'enviado', attempts: attempt, provider_id: data.id || null, sent_at: new Date().toISOString() }));
        return json({ ok: true, id: data.id || null, attempts: attempt });
      }
      lastError = (data && (data.message || data.error)) || ('HTTP ' + res.status);
    } catch (e) { lastError = e.message; }
    await new Promise((r) => setTimeout(r, attempt * 600));
  }

  await log(env, Object.assign({}, row, { status: 'fallido', attempts: 3, error: lastError }));
  return json({ ok: false, error: lastError }, 502);
}

export async function onRequestGet({ request }) {
  const origin = new URL(request.url).origin;
  return json({ ok: true, provider: 'resend', templates: Object.keys(TEMPLATES), origin: origin });
}
