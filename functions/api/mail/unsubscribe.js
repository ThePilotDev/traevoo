/* =========================================================
   TRAEVOO — baja de correos de marketing
   GET /api/mail/unsubscribe?token=...
   ========================================================= */

const page = (title, text) => new Response(
  '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + ' — Traevoo</title></head>' +
  '<body style="margin:0;background:#F7F4EE;font-family:Arial,Helvetica,sans-serif;color:#15171A;display:grid;place-items:center;min-height:100vh;">' +
  '<div style="max-width:440px;padding:32px;text-align:center;">' +
  '<p style="font:600 16px Arial;letter-spacing:-.02em;margin:0 0 22px;">traevoo</p>' +
  '<h1 style="font:400 26px Georgia,serif;margin:0 0 10px;">' + title + '</h1>' +
  '<p style="font:400 13px/1.6 Arial;color:#6B6B6B;margin:0 0 22px;">' + text + '</p>' +
  '<a href="https://traevoo.pages.dev/#/tienda" style="display:inline-block;padding:12px 22px;background:#15171A;color:#fff;text-decoration:none;border-radius:3px;font:500 12px Arial;letter-spacing:.06em;text-transform:uppercase;">Ir a la tienda</a>' +
  '</div></body></html>',
  { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } }
);

export async function onRequestGet({ request, env }) {
  const token = new URL(request.url).searchParams.get('token') || '';
  if (!token) return page('Falta el enlace', 'El enlace no trae el código de baja. Escríbenos y lo hacemos manualmente.');

  try {
    const res = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/unsubscribe_newsletter', {
      method: 'POST',
      headers: { apikey: env.SUPABASE_SERVICE_KEY, authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ p_token: token })
    });
    const data = await res.json().catch(() => null);
    if (data && data.ok) return page('Listo, no te escribimos más', 'Te dimos de baja de los correos de novedades. Tus correos de pedidos siguen llegando, porque son parte de tu compra.');
    return page('Ese enlace ya no sirve', 'Puede que ya te hayas dado de baja. Si sigues recibiendo correos, escríbenos por WhatsApp.');
  } catch (e) {
    return page('No pudimos completar la baja', 'Intenta de nuevo en unos minutos o escríbenos por WhatsApp.');
  }
}
