/* =========================================================
   Cloudflare Pages Function — /api/ebay/lookup?url=…
   Soporta artículos normales, variantes (?var=…) y grupos
   de variantes. El secreto vive en las variables del proyecto.
   ========================================================= */

const CACHE = { token: null, exp: 0, key: '' };

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}

function baseUrl(env) {
  return env.EBAY_ENV === 'production' ? 'https://api.ebay.com' : 'https://api.sandbox.ebay.com';
}

/** Extrae el id del artículo y, si existe, el de la variante. */
function parseItem(input) {
  const raw = String(input || '').trim();
  if (!raw) return null;

  // id directo: 123456789012 o v1|123|456
  const direct = raw.match(/^v1\|(\d{9,15})\|(\d{9,15})$/);
  if (direct) return { id: direct[1], variation: direct[2] };
  if (/^\d{9,15}$/.test(raw)) return { id: raw, variation: null };

  let url;
  try { url = new URL(raw); } catch (e) { return null; }

  const fromQuery = url.searchParams.get('item') || '';
  const m = fromQuery.match(/^v1\|(\d{9,15})\|(\d{9,15})$/)
    || url.pathname.match(/\/itm\/(?:[^/?#]+\/)?(\d{9,15})/)
    || raw.match(/\/(\d{12,15})(?:[?#/]|$)/);
  if (!m) return null;

  const id = m[2] ? m[1] : m[1];
  const variation = m[2] ? m[2] : (url.searchParams.get('var') || null);
  return { id: id, variation: variation && /^\d{9,15}$/.test(variation) ? variation : null };
}

async function getToken(env) {
  const now = Date.now();
  const key = (env.EBAY_CLIENT_ID || '') + '|' + (env.EBAY_ENV || 'sandbox');
  if (CACHE.token && CACHE.exp > now + 60000 && CACHE.key === key) return CACHE.token;

  const basic = btoa((env.EBAY_CLIENT_ID || '') + ':' + (env.EBAY_CLIENT_SECRET || ''));
  const res = await fetch(baseUrl(env) + '/identity/v1/oauth2/token', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + basic, 'Content-Type': 'application/x-www-form-urlencoded' },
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

function normalize(item, env) {
  return {
    id: item.itemId || '',
    title: item.title || '',
    image: (item.image && item.image.imageUrl) || '',
    images: (item.additionalImages || []).map((i) => i.imageUrl).filter(Boolean),
    price: Number(item.price && item.price.value) || 0,
    currency: (item.price && item.price.currency) || 'USD',
    brand: item.brand || '',
    condition: item.condition || '',
    shipping: Number(item.shippingOptions && item.shippingOptions[0] && item.shippingOptions[0].shippingCost && item.shippingOptions[0].shippingCost.value) || 0,
    quantity: (item.quantityAvailable !== undefined && item.quantityAvailable !== null)
      ? Number(item.quantityAvailable)
      : (item.estimatedAvailabilities && item.estimatedAvailabilities[0] && item.estimatedAvailabilities[0].estimatedAvailableQuantity !== undefined
        ? Number(item.estimatedAvailabilities[0].estimatedAvailableQuantity)
        : null),
    inStock: !(item.estimatedAvailabilities && item.estimatedAvailabilities[0] && item.estimatedAvailabilities[0].estimatedAvailabilityStatus === 'OUT_OF_STOCK'),
    endedAt: item.itemEndDate || null,
    seller: {
      username: (item.seller && item.seller.username) || '',
      feedback: Number(item.seller && item.seller.feedbackPercentage) || null,
      score: Number(item.seller && item.seller.feedbackScore) || null
    },
    url: item.itemWebUrl || '',
    env: env.EBAY_ENV || 'sandbox'
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const raw = url.searchParams.get('url') || url.searchParams.get('id') || '';
  const parsed = parseItem(raw);

  if (!parsed) return json({ error: 'Pega un enlace de eBay válido (…/itm/123456789012)' }, 400);
  if (!env.EBAY_CLIENT_ID || !env.EBAY_CLIENT_SECRET) {
    return json({ error: 'eBay no está configurado en este entorno' }, 503);
  }

  try {
    const token = await getToken(env);
    const headers = { Authorization: 'Bearer ' + token, 'X-EBAY-C-MARKETPLACE-ID': env.EBAY_MARKETPLACE || 'EBAY_US' };
    const base = baseUrl(env);

    // 1) variante concreta del enlace
    if (parsed.variation) {
      const r = await fetch(base + '/buy/browse/v1/item/' + encodeURIComponent('v1|' + parsed.id + '|' + parsed.variation), { headers });
      if (r.ok) return json(normalize(await r.json(), env));
    }

    // 2) artículo normal
    const legacy = await fetch(base + '/buy/browse/v1/item/get_item_by_legacy_id?legacy_item_id=' + encodeURIComponent(parsed.id), { headers });
    if (legacy.ok) return json(normalize(await legacy.json(), env));

    const legacyBody = await legacy.json().catch(() => null);
    const legacyError = legacyBody && legacyBody.errors && legacyBody.errors[0] ? legacyBody.errors[0] : null;

    // 3) grupo de variantes: pide el grupo y toma la primera variante
    if (legacy.status === 400 || (legacyError && /item group/i.test(legacyError.message || ''))) {
      const group = await fetch(base + '/buy/browse/v1/item/get_items_by_item_group?item_group_id=' + encodeURIComponent(parsed.id), { headers });
      if (group.ok) {
        const data = await group.json();
        const items = data.items || [];
        if (items.length) return json(normalize(items[0], env));
        return json({ error: 'Ese grupo de variantes no tiene artículos disponibles' }, 404);
      }
    }

    if (legacy.status === 404) return json({ error: 'Ese artículo no existe o ya no está disponible' }, 404);
    return json({ error: 'eBay respondió ' + legacy.status + (legacyError && legacyError.message ? ': ' + legacyError.message : '') }, 502);
  } catch (e) {
    return json({ error: String(e && e.message ? e.message : e) }, 500);
  }
}
