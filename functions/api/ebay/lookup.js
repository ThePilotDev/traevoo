/* =========================================================
   Cloudflare Pages Function — /api/ebay/lookup?url=…
   OAuth client_credentials contra eBay (sandbox o producción)
   y devuelve el artículo normalizado. El secreto vive en las
   variables del proyecto, nunca en el navegador.
   ========================================================= */

const CACHE = { token: null, exp: 0, key: '' };

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}

function itemIdFrom(input) {
  if (!input) return null;
  const s = String(input).trim();
  if (/^\d{9,15}$/.test(s)) return s;
  const patterns = [/\/itm\/(?:[^/?#]+\/)?(\d{9,15})/, /[?&]item=(\d{9,15})/, /\/(\d{12,15})(?:[?#/]|$)/];
  for (const re of patterns) {
    const m = s.match(re);
    if (m) return m[1];
  }
  return null;
}

function baseUrl(env) {
  return env.EBAY_ENV === 'production' ? 'https://api.ebay.com' : 'https://api.sandbox.ebay.com';
}

async function getToken(env) {
  const now = Date.now();
  const key = (env.EBAY_CLIENT_ID || '') + '|' + (env.EBAY_ENV || 'sandbox');
  if (CACHE.token && CACHE.exp > now + 60000 && CACHE.key === key) return CACHE.token;

  const basic = btoa((env.EBAY_CLIENT_ID || '') + ':' + (env.EBAY_CLIENT_SECRET || ''));
  const res = await fetch(baseUrl(env) + '/identity/v1/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + basic,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials&scope=' + encodeURIComponent('https://api.ebay.com/oauth/api_scope')
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    const label = env.EBAY_ENV === 'production' ? 'producción' : 'sandbox';
    throw new Error('eBay rechazó las credenciales de ' + label + ' (' + res.status + '). Revisa App ID y Cert ID en developer.ebay.com. ' + detail.slice(0, 100));
  }
  const data = await res.json();
  CACHE.token = data.access_token;
  CACHE.exp = now + (Number(data.expires_in) || 7200) * 1000;
  CACHE.key = key;
  return CACHE.token;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const raw = url.searchParams.get('url') || url.searchParams.get('id') || '';
  const id = itemIdFrom(raw);

  if (!id) return json({ error: 'Pega un enlace de eBay válido (…/itm/123456789012)' }, 400);
  if (!env.EBAY_CLIENT_ID || !env.EBAY_CLIENT_SECRET) {
    return json({ error: 'eBay no está configurado en este entorno' }, 503);
  }

  try {
    const token = await getToken(env);
    const res = await fetch(
      baseUrl(env) + '/buy/browse/v1/item/get_item_by_legacy_id?legacy_item_id=' + encodeURIComponent(id),
      { headers: { Authorization: 'Bearer ' + token, 'X-EBAY-C-MARKETPLACE-ID': env.EBAY_MARKETPLACE || 'EBAY_US' } }
    );

    if (res.status === 404) {
      return json({
        error: 'Ese artículo no existe o ya no está disponible',
        hint: env.EBAY_ENV === 'production' ? null : 'Estás en sandbox: solo aparecen artículos de prueba.'
      }, 404);
    }
    if (!res.ok) return json({ error: 'eBay respondió ' + res.status }, 502);

    const item = await res.json();
    const images = (item.additionalImages || []).map((i) => i.imageUrl).filter(Boolean);
    return json({
      id: id,
      title: item.title || '',
      image: (item.image && item.image.imageUrl) || '',
      images: images,
      price: Number(item.price && item.price.value) || 0,
      currency: (item.price && item.price.currency) || 'USD',
      brand: item.brand || '',
      condition: item.condition || '',
      url: item.itemWebUrl || '',
      env: env.EBAY_ENV || 'sandbox'
    });
  } catch (e) {
    return json({ error: String(e && e.message ? e.message : e) }, 500);
  }
}
