/* =========================================================
   Cloudflare Pages Function — /api/ebay/account-deletion
   Requisito de eBay (Marketplace Account Deletion):
   - GET ?challenge_code=… → { challengeResponse: sha256(code + token + url) }
   - POST → notificación firmada; se acusa recibo con 200.
   El token vive en EBAY_VERIFICATION_TOKEN.
   ========================================================= */

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const challenge = url.searchParams.get('challenge_code');

  if (!challenge) return json({ error: 'challenge_code requerido' }, 400);

  const token = env.EBAY_VERIFICATION_TOKEN || '';
  if (!token) return json({ error: 'Falta EBAY_VERIFICATION_TOKEN en el entorno' }, 503);

  // eBay compara contra la URL exacta registrada; por defecto usamos la recibida
  const endpoint = (env.EBAY_DELETION_ENDPOINT || (url.origin + url.pathname)).replace(/\/$/, '');
  const challengeResponse = await sha256Hex(challenge + token + endpoint);

  return json({ challengeResponse: challengeResponse });
}

export async function onRequestPost(context) {
  const { request } = context;
  let body = '';
  try { body = await request.text(); } catch (e) {}

  // eBay firma con X-EBAY-SIGNATURE; aquí solo se registra y se acusa recibo.
  console.log('ebay account deletion', {
    signature: request.headers.get('x-ebay-signature') ? 'presente' : 'ausente',
    bytes: body.length,
    at: new Date().toISOString()
  });

  return new Response(null, { status: 200 });
}
