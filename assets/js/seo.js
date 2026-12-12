/* =========================================================
   TRAEVOO — SEO en cliente
   Ajusta título, descripción, canonical, Open Graph y JSON-LD
   cada vez que cambia la ruta.
   ========================================================= */
(function () {
  const SITE = (typeof location !== 'undefined' ? location.origin : 'https://traevoo.pages.dev');
  const BRAND = 'Traevoo';

  function setMeta(attr, key, value) {
    let el = document.head.querySelector('meta[' + attr + '="' + key + '"]');
    if (!value) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
    el.setAttribute('content', value);
  }

  function setLink(rel, href) {
    let el = document.head.querySelector('link[rel="' + rel + '"]');
    if (!el) { el = document.createElement('link'); el.setAttribute('rel', rel); document.head.appendChild(el); }
    el.setAttribute('href', href);
  }

  function jsonLd(id, data) {
    let el = document.getElementById(id);
    if (!data) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('script'); el.type = 'application/ld+json'; el.id = id; document.head.appendChild(el); }
    el.textContent = JSON.stringify(data);
  }

  function abs(src) {
    if (!src) return SITE + '/assets/img/placeholder.svg';
    if (/^https?:/i.test(src)) return src;
    return SITE + '/' + String(src).replace(/^\//, '');
  }

  const SEO = {
    site: SITE,

    apply(route, ctx) {
      const c = ctx || {};
      let title = c.title || (BRAND + ' — Lo difícil de encontrar, más fácil de comprar');
      let desc = c.description || 'Tienda independiente de catálogo curado. Precio final en bolívares, entrega Express o Smart y garantía Traevoo.';
      const image = abs(c.image);
      const url = SITE + (route && route !== '/' ? route : '/');

      document.title = title;
      setMeta('name', 'description', desc);
      setLink('canonical', url);
      setMeta('property', 'og:site_name', BRAND);
      setMeta('property', 'og:type', c.type || 'website');
      setMeta('property', 'og:title', title);
      setMeta('property', 'og:description', desc);
      setMeta('property', 'og:url', url);
      setMeta('property', 'og:image', image);
      setMeta('property', 'og:locale', 'es_VE');
      setMeta('name', 'twitter:card', 'summary_large_image');
      setMeta('name', 'twitter:title', title);
      setMeta('name', 'twitter:description', desc);
      setMeta('name', 'twitter:image', image);

      if (c.noindex) setMeta('name', 'robots', 'noindex, nofollow');
      else setMeta('name', 'robots', 'index, follow');

      /* datos estructurados */
      if (c.product) {
        const p = c.product;
        const disponible = ML.Store ? ML.Store.isAvailable(p) : true;
        jsonLd('ld-product', {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: p.brand + ' ' + p.title,
          brand: { '@type': 'Brand', name: p.brand },
          description: (p.sub || '') + ' ' + ((p.specs || []).join('. ')),
          sku: p.id,
          image: (p.images && p.images.length ? p.images : [p.img]).map(abs),
          url: SITE + '/p/' + p.slug,
          offers: {
            '@type': 'Offer',
            priceCurrency: 'USD',
            price: Number(p.price) || 0,
            availability: disponible ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            itemCondition: /nuevo/i.test(p.cond || '') ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
            url: SITE + '/p/' + p.slug,
            seller: { '@type': 'Organization', name: BRAND }
          }
        });
        jsonLd('ld-crumbs', {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE + '/' },
            { '@type': 'ListItem', position: 2, name: p.cat, item: SITE + '/tienda?cat=' + encodeURIComponent(p.cat) },
            { '@type': 'ListItem', position: 3, name: p.brand + ' ' + p.title, item: SITE + '/p/' + p.slug }
          ]
        });
      } else {
        jsonLd('ld-product', null);
        jsonLd('ld-crumbs', null);
      }

      jsonLd('ld-org', {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: BRAND,
        legalName: 'Jose Gregorio Duarte Navarro',
        taxID: 'J-321558069',
        url: SITE,
        logo: SITE + '/brand/logo-horizontal.svg',
        address: { '@type': 'PostalAddress', addressLocality: 'San Cristóbal', addressRegion: 'Táchira', addressCountry: 'VE' },
        contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: 'hola@traevoo.com', availableLanguage: 'es' }
      });
    }
  };

  ML.SEO = SEO;
})();
