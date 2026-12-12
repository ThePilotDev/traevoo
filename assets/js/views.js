/* =========================================================
   TRAEVOO — vistas
   ========================================================= */
(function () {
  const C = ML.CONFIG;
  const S = ML.Store;
  const F = ML.FX;
  const ico = ML.icon;
  const esc = ML.esc;
  const usd = ML.fmtUSD;
  const bs = ML.fmtBs;
  const rate = ML.fmtRate;

  const AVAIL = ML.AVAIL;
  const SHORT = { inmediata: 'Entrega inmediata', limitada: 'Stock limitado', 'bajo-pedido': 'Bajo pedido', agotado: 'Agotado' };

  const availOf = (p) => AVAIL[p.availability] || AVAIL['bajo-pedido'];
  const delivKeys = (p) => (p.delivery || []).filter((k) => C.delivery[k] && !C.delivery[k].disabled);
  const delivText = (p) => delivKeys(p).map((k) => C.delivery[k].label.replace('Traevoo ', '')).join(' · ');

  /* ---------- piezas compartidas ---------- */

  function imgTag(src, alt, opts) {
    const o = opts || {};
    const lazy = o.eager ? '' : ' loading="lazy"';
    const cls = o.cls ? ' class="' + o.cls + '"' : '';
    const sizes = o.sizes || '(max-width: 720px) 50vw, 25vw';
    const m = /assets\/img\/([^/?#]+)$/.exec(String(src || ''));
    const manifest = window.ML_IMG || {};
    const entry = m ? manifest[m[1]] : null;
    if (entry && entry.sources && Object.keys(entry.sources).length) {
      const widths = Object.keys(entry.sources).map(Number).sort(function (a, b) { return a - b; });
      const biggest = widths[widths.length - 1];
      const srcset = widths.map(function (w) { return 'assets/img/' + entry.sources[w] + ' ' + w + 'w'; }).join(', ');
      return '<img src="assets/img/' + entry.sources[biggest] + '" srcset="' + srcset + '" sizes="' + sizes + '" alt="' + esc(alt) + '"' + cls + lazy + '>';
    }
    return '<img src="' + src + '" alt="' + esc(alt) + '"' + cls + lazy + '>';
  }

  function card(p, opts) {
    const fav = S.isFav(p.id);
    const soldout = !S.isAvailable(p);
    const showRef = opts && opts.ref;
    return '<article class="card' + (soldout ? ' card--off' : '') + '">' +
      '<div class="card__media">' +
        '<a href="#/p/' + p.slug + '" aria-label="' + esc(p.brand + ' ' + p.title) + '">' + imgTag(p.img, p.brand + ' ' + p.title, { sizes: '(max-width: 720px) 50vw, 25vw' }) + '</a>' +
        '<button class="card__fav' + (fav ? ' is-on' : '') + '" data-action="fav" data-id="' + p.id + '" aria-label="Guardar ' + esc(p.title) + '" aria-pressed="' + fav + '">' + ico('heart') + '</button>' +
        (soldout ? '<span class="card__flag">Agotado</span>' : '') +
      '</div>' +
      '<div class="card__body">' +
        '<span class="card__brand">' + esc(p.brand) + '</span>' +
        '<h3><a href="#/p/' + p.slug + '">' + esc(p.title) + '</a></h3>' +
        '<p class="card__meta">' + esc(p.cond) + ' <i>·</i> ' + SHORT[p.availability] + '</p>' +
        '<div class="card__price">' +
          '<span class="card__off">-' + F.discount + '%</span>' +
          '<span class="card__eur">' + (S.hasRange(p) ? 'desde ' : '') + usd(S.fromPrice(p)) + '</span>' +
          (showRef && p.compare ? '<span class="card__ref">Ref. ' + usd(p.compare) + '</span>' : '') +
          '<span class="card__bs">' + bs(F.bs(S.fromPrice(p))) + '</span>' +
        '</div>' +
        '<p class="card__deliv">' + delivText(p) + '</p>' +
      '</div>' +
      (soldout ? '' : '<button class="card__add" data-action="add" data-id="' + p.id + '" aria-label="Añadir ' + esc(p.title) + ' al carrito">' + ico('plus') + '</button>') +
    '</article>';
  }

  function grid(list, cls, opts) {
    return '<div class="grid-cards ' + (cls || '') + '">' + list.map((p) => card(p, opts)).join('') + '</div>';
  }

  function smartBlock(t) {
    if (!ML.SMART || !t.lines.length) return '';
    const nom = ML.SMART.nominal(t.subtotal, t.count);
    if (!nom.off && !nom.next) return '';
    const next = nom.next;
    const pct = next ? Math.min(100, Math.round((t.subtotal / next.min) * 100)) : 100;
    const bar = '<div class="smart__bar"><span style="width:' + pct + '%"></span></div>';
    if (t.smartOff > 0) {
      return '<div class="smart">' +
        '<div class="smart__row"><strong>Ahorro SmartCart −' + t.smartPct + '%</strong><span>−' + usd(t.smartOff) + '</span></div>' +
        (ML.smartCapped ? '<p class="hint">Ajustado para no romper el margen de las piezas.</p>' : '') +
        (next ? '<p class="hint">Con ' + usd(next.min) + ' llegas a ' + next.off + '%.</p>' : '') +
        bar +
      '</div>';
    }
    return '<div class="smart">' +
      '<p class="hint">' + (next ? 'Te faltan ' + usd(nom.missing) + ' para ' + next.off + '% de ahorro' : 'Añade más piezas para ahorrar') + '</p>' +
      bar +
    '</div>';
  }

  function secHead(num, title, href, cta, blurb) {
    return '<div class="sec-head">' +
      '<div class="sec-head__main"><span class="sec-num">' + num + '</span><div>' +
        '<h2 class="sec-title">' + title + '</h2>' +
        (blurb ? '<p class="sec-blurb">' + blurb + '</p>' : '') +
      '</div></div>' +
      (href ? '<a class="sec-link" href="' + href + '">' + (cta || 'Ver todo') + ' ' + ico('arrow') + '</a>' : '') +
    '</div>';
  }

  function faqList(items) {
    return '<div class="faq">' + items.map((it, i) =>
      '<details class="faq__item"' + (i === 0 ? ' open' : '') + '>' +
        '<summary><span>' + it.q + '</span>' + ico('plus', 'faq__x') + '</summary>' +
        '<div class="faq__a"><p>' + it.a + '</p></div>' +
      '</details>').join('') + '</div>';
  }

  const FAQ = [
    { q: '¿Los productos son nuevos?', a: 'Depende de la pieza y está indicado en cada ficha: nuevo, como nuevo, reacondicionado o usado en buen estado. Si la condición no aparece clara, escríbenos antes de comprar y te enviamos fotos reales del artículo.' },
    { q: '¿Cuánto tarda en llegar mi pedido?', a: 'Con Traevoo Express, entre 7 y 10 días hábiles. Con Traevoo Smart, entre 18 y 25. El plazo empieza a contar desde que confirmamos el pago y la disponibilidad del producto.' },
    { q: '¿Cómo pago?', a: 'En bolívares por Pago Móvil o transferencia, y también con Binance (USDT). El total se calcula a la tasa BCV del día y queda bloqueado por 15 minutos mientras completas el pago.' },
    { q: '¿Qué pasa si un producto no está disponible?', a: 'Antes de procesar el pago verificamos la disponibilidad. Si ya no está, te lo decimos el mismo día y eliges entre reembolso total o una alternativa equivalente. Nunca enviamos algo distinto sin tu aprobación.' },
    { q: '¿Puedo devolverlo?', a: 'Sí, si el producto no coincide con lo publicado o llega dañado. Tienes 48 horas desde la entrega para reportarlo con fotos. Abrimos el caso y te reembolsamos o reemplazamos. Los detalles están en la política de devoluciones.' },
    { q: '¿Hay garantía?', a: 'Todos los productos tienen garantía Traevoo de 30 días por defectos de funcionamiento, además de la garantía del fabricante cuando aplica. Las piezas reacondicionadas indican su propio plazo en la ficha.' }
  ];

  const V = {};

  /* =======================================================
     INICIO
     ======================================================= */
  V.home = function () {
    const all = S.all();
    const byNew = all.slice().sort((a, b) => String(b.added || '').localeCompare(String(a.added || '')));
    const heroA = byNew[0] || null;
    const heroB = byNew[1] || null;
    const heroC = byNew[2] || null;
    const nuevos = byNew.slice(0, 4);
    const ofertas = all.filter((p) => p.compare > p.price).sort((a, b) => (b.compare - b.price) - (a.compare - a.price)).slice(0, 4);
    const featured = all.filter((p) => p.featured);
    const destacados = (featured.length ? featured : byNew.slice(4, 8)).slice(0, 4);
    const editorial = byNew[3] || null;
    const hay = all.length > 0;
    const brands = ['Sony', 'Apple', 'Nike', 'DJI', 'LEGO', 'Dyson', 'JBL', 'Polaroid', 'Ray-Ban', 'Fjällräven'];

    const heroMedia = heroA
      ? '<div class="hero__media">' +
          '<figure class="hero__shot hero__shot--a"><a href="#/p/' + heroA.slug + '"><img src="' + heroA.img + '" alt="' + esc(heroA.brand + ' ' + heroA.title) + '"></a>' +
            '<figcaption><span>' + esc(heroA.brand + ' ' + heroA.title) + '</span><span>' + usd(heroA.price) + '</span></figcaption></figure>' +
          (heroB ? '<figure class="hero__shot hero__shot--b"><a href="#/p/' + heroB.slug + '"><img src="' + heroB.img + '" alt="' + esc(heroB.brand + ' ' + heroB.title) + '"></a></figure>' : '') +
          (heroC ? '<figure class="hero__shot hero__shot--c"><a href="#/p/' + heroC.slug + '"><img src="' + heroC.img + '" alt="' + esc(heroC.brand + ' ' + heroC.title) + '"></a></figure>' : '') +
        '</div>'
      : '<div class="hero__media hero__media--empty">' +
          '<div class="hero-empty">' +
            '<span class="hero-empty__mark"><img src="brand/isotype.svg" alt="Traevoo"></span>' +
            '<p>Estamos preparando la selección.</p>' +
            '<small>Muy pronto, piezas que valen la pena.</small>' +
          '</div>' +
        '</div>';

    const seccionVacia = (titulo, nota) =>
      '<div class="empty empty--slim"><span class="empty__mark">' + ico('box') + '</span><h2>' + titulo + '</h2><p>' + nota + '</p><a class="btn btn--line" href="' + ML.wa('Hola Traevoo, quiero saber cuándo llega el catálogo.') + '" data-action="whatsapp" data-msg="Hola Traevoo, quiero saber cuándo llega el catálogo.">' + ico('whatsapp') + ' Avísame</a></div>';

    const html =
      '<section class="hero">' +
        '<div class="container hero__grid">' +
          '<div class="hero__copy">' +
            '<p class="eyebrow">Nueva selección · ' + new Date().toLocaleDateString('es-VE', { month: 'long', year: 'numeric' }) + '</p>' +
            '<h1 class="hero__title">Lo difícil<br>de encontrar,<br><em>más fácil</em><br>de comprar.</h1>' +
            '<p class="hero__sub">Grandes marcas, descubrimientos inesperados y productos que merecen estar más cerca de ti.</p>' +
            '<div class="hero__cta">' +
              '<a class="btn btn--primary" href="#/tienda">Explorar tienda</a>' +
              '<a class="btn btn--line" href="#/novedades">Descubrir novedades</a>' +
            '</div>' +
            '<ul class="hero__notes"><li>Entrega Express o Smart</li><li>Pago en bolívares</li><li>Garantía Traevoo</li></ul>' +
          '</div>' +
          heroMedia +
        '</div>' +
      '</section>' +

      '<div class="brands"><div class="container brands__in">' +
        brands.map((b) => '<a href="#/marca/' + encodeURIComponent(b) + '">' + b + '</a>').join('') +
      '</div></div>' +

      '<section class="section container">' +
        secHead('01', 'Recién llegado', '#/novedades', 'Ver novedades') +
        (nuevos.length ? grid(nuevos) : seccionVacia('Todavía no hay piezas', 'La primera tanda está en camino. Escríbenos y te avisamos.') ) +
      '</section>' +

      (ofertas.length
        ? '<section class="section container">' +
            secHead('02', 'Ofertas seleccionadas', '#/ofertas', 'Ver ofertas', 'Precios de referencia del fabricante. Sin urgencias inventadas.') +
            grid(ofertas) +
          '</section>'
        : '') +

      '<section class="feature">' +
        '<div class="container feature__grid">' +
          '<div class="feature__copy">' +
            '<p class="eyebrow">La selección</p>' +
            '<h2 class="feature__title">No vendemos todo.<br>Vendemos lo que <em>vale la pena</em>.</h2>' +
            '<p class="feature__text">Cada pieza entra al catálogo por una razón: calidad comprobada, un precio que tiene sentido y disponibilidad real. Si no la usaríamos nosotros, no está aquí.</p>' +
            '<a class="sec-link" href="#/tienda">Ver el catálogo ' + ico('arrow') + '</a>' +
          '</div>' +
          (editorial
            ? '<figure class="feature__media"><a href="#/p/' + editorial.slug + '"><img src="' + editorial.img + '" alt="' + esc(editorial.brand + ' ' + editorial.title) + '" loading="lazy"></a></figure>'
            : '<figure class="feature__media feature__media--empty"><span class="hero-empty__mark"><img src="brand/isotype.svg" alt="Traevoo"></span></figure>') +
        '</div>' +
      '</section>' +

      (destacados.length
        ? '<section class="section container">' +
            secHead('03', 'Destacados', '#/tienda?sort=destacado', 'Ver catálogo') +
            grid(destacados) +
          '</section>'
        : '') +

      '<section class="section container">' +
        secHead('04', 'Categorías', '#/categorias', 'Todas las categorías') +
        '<div class="cat-grid">' +
          ML.CATS.map((c) => {
            const meta = ML.CAT_META[c] || {};
            const n = all.filter((p) => p.cat === c).length;
            return '<a class="cat-tile" href="#/tienda?cat=' + encodeURIComponent(c) + '">' +
              '<img src="' + (meta.img || 'assets/img/placeholder.svg') + '" alt="' + c + '" loading="lazy">' +
              '<span class="cat-tile__body"><span class="cat-tile__name">' + c + '</span><span class="cat-tile__n">' + n + ' piezas</span></span>' +
            '</a>';
          }).join('') +
        '</div>' +
      '</section>' +

      '<section class="section container">' +
        secHead('05', 'Selecciones', null, null, 'Tres formas de empezar si no sabes por dónde.') +
        '<div class="coll-grid">' +
          ML.COLLECTIONS.map((col) => {
            let items = col.ids.map((id) => S.byId(id)).filter(Boolean);
            if (!items.length) items = all.slice(0, 3);
            return '<a class="coll" href="#/c/' + col.id + '">' +
              '<span class="coll__imgs">' + items.map((p) => '<img src="' + p.img + '" alt="' + esc(p.title) + '" loading="lazy">').join('') + '</span>' +
              '<span class="coll__body"><h3>' + col.title + '</h3><p>' + col.blurb + '</p><span class="coll__link">Ver selección ' + ico('arrow') + '</span></span>' +
            '</a>';
          }).join('') +
        '</div>' +
      '</section>' +

      '<section class="section container">' +
        secHead('06', 'Cómo comprar', null, null, 'Cuatro pasos, sin vueltas y sin letra pequeña.') +
        '<div class="steps">' +
          '<div class="step"><span class="step__n">01</span><h3>Elige tu pieza</h3><p>Filtra por categoría, condición o precio. Cada ficha dice qué hay y cuándo llega.</p></div>' +
          '<div class="step"><span class="step__n">02</span><h3>Paga como prefieras</h3><p>Pago Móvil en bolívares o Binance en USDT. Si pagas en divisas, aplica el descuento del día.</p></div>' +
          '<div class="step"><span class="step__n">03</span><h3>Confirmamos contigo</h3><p>Te escribimos por WhatsApp con los datos de pago y el número de pedido.</p></div>' +
          '<div class="step"><span class="step__n">04</span><h3>Recibes y sigues</h3><p>Eliges oficina de Zoom y ves el estado en tu cuenta, del despacho a la entrega.</p></div>' +
        '</div>' +
      '</section>' +

      '<section class="section container">' +
        '<div class="values">' +
          '<div class="value"><span class="value__ic">' + ico('tag') + '</span><h3>Selección con criterio</h3><p>Cada producto se elige por calidad, precio y disponibilidad. No llenamos el catálogo por llenarlo.</p></div>' +
          '<div class="value"><span class="value__ic">' + ico('tag') + '</span><h3>Precio final en bolívares</h3><p>Calculado a la tasa BCV del día y visible desde el primer clic. Sin cargos que aparecen al final.</p></div>' +
          '<div class="value"><span class="value__ic">' + ico('truck') + '</span><h3>Entrega con seguimiento</h3><p>Express o Smart, con estados reales en tu cuenta. Sabes dónde está tu pedido sin preguntar.</p></div>' +
          '<div class="value"><span class="value__ic">' + ico('whatsapp') + '</span><h3>Atención de personas</h3><p>WhatsApp directo con alguien que conoce el catálogo. Sin bots con respuestas enlatadas.</p></div>' +
        '</div>' +
      '</section>' +

      '<section class="section container">' +
        '<div class="faq-wrap">' +
          '<div class="faq-intro"><p class="eyebrow">Antes de comprar</p><h2 class="sec-title">Preguntas <em>frecuentes</em></h2><p class="sec-blurb">Si tu duda no está aquí, escríbenos: contestamos en horario de Caracas.</p><a class="btn btn--line" href="' + ML.wa('Hola Traevoo, tengo una pregunta.') + '" data-action="whatsapp" data-msg="Hola Traevoo, tengo una pregunta.">' + ico('whatsapp') + ' Preguntar por WhatsApp</a></div>' +
          faqList(FAQ.slice(0, 4)) +
        '</div>' +
      '</section>' +

      '<section class="news">' +
        '<div class="container news__in">' +
          '<div class="news__copy"><p class="eyebrow">Novedades</p><h2 class="news__title">Lo que llega, antes que nadie.</h2><p>Una nota al mes con productos nuevos y ofertas que duran poco.</p></div>' +
          '<form class="news__form" data-form="newsletter">' +
            '<label class="sr-only" for="newsMail">Correo</label>' +
            '<input id="newsMail" type="email" name="email" required placeholder="tu@correo.com">' +
            '<button class="btn btn--primary" type="submit">Suscribirme</button>' +
          '</form>' +
        '</div>' +
      '</section>';

    return { title: 'Traevoo — Lo difícil de encontrar, más fácil de comprar', html, cleanup: null };
  };

  /* =======================================================
     TIENDA / NOVEDADES / OFERTAS
     ======================================================= */
  V.shop = function (q, mode) {
    const cat = q.cat || 'Todas';
    const term = (q.q || '').trim();
    const termLc = term.toLowerCase();
    const sort = q.sort || (mode === 'nuevo' ? 'nuevo' : 'destacado');
    const subcat = q.sub || '';
    const cond = q.cond || '';
    const avail = q.avail || '';
    const min = Number(q.min) || 0;
    const max = Number(q.max) || 0;
    const step = 12;
    const shown = Math.max(step, Number(q.n) || step);
    const ready = !(ML.SB && ML.SB.enabled) || ML.catalogReady;
    const fallo = !!(ML.SB && ML.SB.enabled && ML.catalogError);

    let list = S.all().slice();
    if (mode === 'ofertas') list = list.filter((p) => p.compare > p.price);
    if (cat !== 'Todas') list = list.filter((p) => p.cat === cat);
    if (subcat) list = list.filter((p) => (p.subcat || '').toLowerCase() === subcat.toLowerCase());
    if (termLc) list = list.filter((p) => (p.brand + ' ' + p.title + ' ' + (p.sub || '') + ' ' + p.cat).toLowerCase().indexOf(termLc) > -1);
    if (avail) list = list.filter((p) => p.availability === avail);
    if (cond === 'nuevo') list = list.filter((p) => /^nuevo/i.test(p.cond || ''));
    else if (cond === 'como-nuevo') list = list.filter((p) => /^como nuevo/i.test(p.cond || ''));
    else if (cond === 'reacondicionado') list = list.filter((p) => /^reacondicionado/i.test(p.cond || ''));
    else if (cond === 'usado') list = list.filter((p) => /^usado/i.test(p.cond || ''));
    if (min) list = list.filter((p) => S.fromPrice(p) >= min);
    if (max) list = list.filter((p) => S.fromPrice(p) <= max);

    if (sort === 'precio-asc') list.sort((a, b) => S.fromPrice(a) - S.fromPrice(b));
    else if (sort === 'precio-desc') list.sort((a, b) => S.fromPrice(b) - S.fromPrice(a));
    else if (sort === 'nuevo') list.sort((a, b) => String(b.added || '').localeCompare(String(a.added || '')));
    else list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

    const total = list.length;
    const page = list.slice(0, shown);

    const base = mode === 'ofertas' ? '#/ofertas' : mode === 'nuevo' ? '#/novedades' : '#/tienda';
    const hrefWith = (over) => {
      const cur = Object.assign({ cat: cat, q: term, sort: sort, subcat: subcat, cond: cond, avail: avail, min: min, max: max, n: shown }, over || {});
      const params = [];
      if (cur.cat && cur.cat !== 'Todas') params.push('cat=' + encodeURIComponent(cur.cat));
      if (cur.q) params.push('q=' + encodeURIComponent(cur.q));
      if (cur.sort && cur.sort !== 'destacado') params.push('sort=' + cur.sort);
      if (cur.subcat) params.push('sub=' + encodeURIComponent(cur.subcat));
      if (cur.cond) params.push('cond=' + cur.cond);
      if (cur.avail) params.push('avail=' + cur.avail);
      if (cur.min) params.push('min=' + cur.min);
      if (cur.max) params.push('max=' + cur.max);
      if (cur.n && cur.n !== step) params.push('n=' + cur.n);
      return base + (params.length ? '?' + params.join('&') : '');
    };

    const title = mode === 'ofertas' ? 'Ofertas <em>seleccionadas</em>' : mode === 'nuevo' ? 'Recién <em>llegado</em>' : 'La <em>tienda</em>';
    const kicker = mode === 'ofertas' ? 'Precios de referencia' : mode === 'nuevo' ? 'Lo último que entró' : 'Catálogo';
    const sub = mode === 'ofertas'
      ? 'Piezas con precio por debajo de su referencia de fabricante. Cuando se van, se van: no reponemos a ciegas.'
      : mode === 'nuevo'
        ? 'Lo que acaba de entrar al catálogo. Pocas unidades, condiciones verificadas y entrega a toda Venezuela.'
        : 'Tecnología, calzado, relojes, fotografía y objetos elegidos uno por uno. Precio final en bolívares, entrega Express o Smart.';

    const filtrosActivos = !!(cond || avail || min || max);
    const skeleton = '<div class="grid-cards">' + Array.from({ length: 8 }).map(() => '<div class="card card--skeleton"><div class="card__media"></div><div class="sk-line"></div><div class="sk-line sk-line--short"></div></div>').join('') + '</div>';

    const html =
      '<div class="container page-pad">' +
        '<div class="page-head">' +
          '<p class="eyebrow">' + kicker + ' · ' + (ready ? total : '—') + ' piezas</p>' +
          '<h1 class="page-title">' + title + '</h1>' +
          '<p class="page-sub">' + sub + '</p>' +
        '</div>' +
        '<div class="shop-bar">' +
          '<div class="chips" role="tablist" aria-label="Categorías">' +
            ['Todas'].concat(ML.CATS).map((c) => '<a class="chip' + (c === cat ? ' is-on' : '') + '" href="' + hrefWith({ cat: c, n: step }) + '">' + c + '</a>').join('') +
          '</div>' +
          (cat !== 'Todas' && ML.SUBS[cat] ? '<div class="chips chips--sub" aria-label="Subcategorías">' +
            ['Todas'].concat(ML.SUBS[cat]).map((x) => {
              const val = x === 'Todas' ? '' : x;
              return '<a class="chip chip--sm' + ((subcat || '') === val ? ' is-on' : '') + '" href="' + hrefWith({ subcat: val, n: step }) + '">' + x + '</a>';
            }).join('') + '</div>' : '') +
          '<div class="shop-tools">' +
            '<form class="shop-search" data-form="shop-search">' +
              ico('search') +
              '<input name="q" type="search" value="' + esc(term) + '" placeholder="Buscar marca, modelo o producto" aria-label="Buscar">' +
              (cat !== 'Todas' ? '<input type="hidden" name="cat" value="' + esc(cat) + '">' : '') +
              (mode ? '<input type="hidden" name="mode" value="' + mode + '">' : '') +
            '</form>' +
            '<label class="select"><span class="sr-only">Ordenar</span><select data-action="sort" data-base="' + base + '">' +
              '<option value="destacado"' + (sort === 'destacado' ? ' selected' : '') + '>Destacados</option>' +
              '<option value="nuevo"' + (sort === 'nuevo' ? ' selected' : '') + '>Recién llegado</option>' +
              '<option value="precio-asc"' + (sort === 'precio-asc' ? ' selected' : '') + '>Precio: menor</option>' +
              '<option value="precio-desc"' + (sort === 'precio-desc' ? ' selected' : '') + '>Precio: mayor</option>' +
            '</select>' + ico('chevron') + '</label>' +
          '</div>' +
        '</div>' +

        '<form class="shop-filters" data-form="shop-filters">' +
          (cat !== 'Todas' ? '<input type="hidden" name="cat" value="' + esc(cat) + '">' : '') +
          (term ? '<input type="hidden" name="q" value="' + esc(term) + '">' : '') +
          (mode ? '<input type="hidden" name="mode" value="' + mode + '">' : '') +
          '<label class="select"><span>Condición</span><select name="cond">' +
            '<option value="">Todas</option>' +
            '<option value="nuevo"' + (cond === 'nuevo' ? ' selected' : '') + '>Nuevo</option>' +
            '<option value="como-nuevo"' + (cond === 'como-nuevo' ? ' selected' : '') + '>Como nuevo</option>' +
            '<option value="reacondicionado"' + (cond === 'reacondicionado' ? ' selected' : '') + '>Reacondicionado</option>' +
            '<option value="usado"' + (cond === 'usado' ? ' selected' : '') + '>Usado</option>' +
          '</select></label>' +
          '<label class="select"><span>Disponibilidad</span><select name="avail">' +
            '<option value="">Todas</option>' +
            '<option value="inmediata"' + (avail === 'inmediata' ? ' selected' : '') + '>Entrega inmediata</option>' +
            '<option value="limitada"' + (avail === 'limitada' ? ' selected' : '') + '>Stock limitado</option>' +
            '<option value="bajo-pedido"' + (avail === 'bajo-pedido' ? ' selected' : '') + '>Bajo pedido</option>' +
          '</select></label>' +
          '<label class="field-inline"><span>Desde US$</span><input name="min" type="number" min="0" step="10" value="' + (min || '') + '" placeholder="0"></label>' +
          '<label class="field-inline"><span>Hasta US$</span><input name="max" type="number" min="0" step="10" value="' + (max || '') + '" placeholder="∞"></label>' +
          '<button class="btn btn--primary btn--sm" type="submit">Aplicar</button>' +
          (filtrosActivos ? '<a class="link-more" href="' + hrefWith({ cond: '', avail: '', min: 0, max: 0, n: step }) + '">Limpiar filtros</a>' : '') +
        '</form>' +

        (fallo
          ? '<div class="empty"><span class="empty__mark">' + ico('box') + '</span><h2>No pudimos cargar el catálogo</h2><p>Revisa tu conexión y vuelve a intentar.</p><button class="btn btn--primary" data-action="retry-catalog">Reintentar</button></div>'
          : !ready
            ? skeleton
            : (page.length
                ? grid(page, '', mode === 'ofertas' ? { ref: true } : null)
                : '<div class="empty"><span class="empty__mark">' + ico('search') + '</span><h2>Nada por aquí todavía</h2><p>No encontramos piezas con ese filtro. Prueba con otra categoría o pídenos algo concreto.</p><a class="btn btn--primary" href="#/solicitar">Solicitar un producto</a></div>')) +

        (ready && total > shown
          ? '<div class="shop-more"><a class="btn btn--line" href="' + hrefWith({ n: shown + step }) + '">Ver más · ' + (total - shown) + ' restantes</a></div>'
          : '') +

        '<div class="shop-foot">' +
          '<p class="muted">' + ico('search') + ' ¿No lo encuentras? Cuéntanos qué buscas y lo conseguimos.</p>' +
          '<a class="sec-link" href="#/solicitar">Solicitar un producto ' + ico('arrow') + '</a>' +
        '</div>' +
      '</div>';

    return { title: (mode === 'ofertas' ? 'Ofertas' : mode === 'nuevo' ? 'Novedades' : 'Tienda') + ' — Traevoo', html, cleanup: null };
  };

  /* =======================================================
     MARCA
     ======================================================= */
  V.brand = function (name) {
    const brand = String(name || '').trim();
    const list = S.all().filter((p) => p.brand.toLowerCase() === brand.toLowerCase());
    const html =
      '<div class="container page-pad">' +
        '<div class="page-head">' +
          '<p class="eyebrow">Marca · ' + list.length + ' piezas</p>' +
          '<h1 class="page-title">' + esc(brand) + '</h1>' +
          '<p class="page-sub">Todo lo que tenemos de ' + esc(brand) + ', con precio final en bolívares y entrega a toda Venezuela.</p>' +
        '</div>' +
        (list.length ? grid(list) : '<div class="empty"><span class="empty__mark">' + ico('tag') + '</span><h2>Sin piezas de ' + esc(brand) + ' por ahora</h2><p>Podemos conseguirla: cuéntanos el modelo exacto.</p><a class="btn btn--primary" href="#/solicitar">Solicitar un producto</a></div>') +
      '</div>';
    return { title: esc(brand) + ' — Traevoo', html, cleanup: null };
  };

  /* =======================================================
     CATEGORÍAS
     ======================================================= */
  V.categories = function () {
    const all = S.all();
    const html =
      '<div class="container page-pad">' +
        '<div class="page-head"><p class="eyebrow">Explorar</p><h1 class="page-title">Categorías</h1><p class="page-sub">Ocho territorios, una misma regla: solo entra lo que vale la pena.</p></div>' +
        '<div class="cat-grid cat-grid--big">' +
          ML.CATS.map((c) => {
            const meta = ML.CAT_META[c] || {};
            const n = all.filter((p) => p.cat === c).length;
            return '<a class="cat-tile cat-tile--big" href="#/tienda?cat=' + encodeURIComponent(c) + '">' +
              '<img src="' + (meta.img || '') + '" alt="' + c + '" loading="lazy">' +
              '<span class="cat-tile__body"><span class="cat-tile__name">' + c + '</span><span class="cat-tile__blurb">' + (meta.blurb || '') + '</span><span class="cat-tile__n">' + n + ' piezas</span></span>' +
            '</a>';
          }).join('') +
        '</div>' +
      '</div>';
    return { title: 'Categorías — Traevoo', html, cleanup: null };
  };

  /* =======================================================
     COLECCIÓN
     ======================================================= */
  V.collection = function (q) {
    const col = ML.COLLECTIONS.find((c) => c.id === q.id);
    if (!col) return { title: 'No encontrado — Traevoo', html: '<div class="container page-pad"><div class="empty"><h2>Esa selección no existe</h2><a class="btn btn--primary" href="#/tienda">Ir a la tienda</a></div></div>', cleanup: null };
    const items = col.ids.map((id) => S.byId(id)).filter(Boolean);
    return {
      title: col.title + ' — Traevoo',
      html: '<div class="container page-pad"><div class="page-head"><p class="eyebrow">Selección</p><h1 class="page-title">' + col.title + '</h1><p class="page-sub">' + col.blurb + '</p></div>' + grid(items) + '</div>',
      cleanup: null
    };
  };

  /* =======================================================
     PRODUCTO
     ======================================================= */
  V.product = function (q) {
    const p = S.bySlug(q.slug);
    if (!p) {
      return { title: 'No encontrado — Traevoo', html: '<div class="container page-pad"><div class="empty"><span class="empty__mark">' + ico('search') + '</span><h2>Esa pieza ya no está</h2><p>Puede que se haya agotado. Mira lo que hay hoy en la tienda.</p><a class="btn btn--primary" href="#/tienda">Ir a la tienda</a></div></div>', cleanup: null };
    }
    const variants = S.variantsOf(p);
    const available = S.availableVariants(p);
    const selId = (ML._sel && ML._sel[p.id]) || (available[0] && available[0].id) || null;
    const sel = variants.filter((v) => v.id === selId)[0] || null;
    const price = sel ? (Number(sel.price) || p.price) : S.fromPrice(p);
    const img = (sel && sel.image) ? sel.image : p.img;
    const range = S.hasRange(p);
    const gallery = [img].concat((p.images || []).filter(Boolean)).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).slice(0, 6);

    const fav = S.isFav(p.id);
    const a = availOf(p);
    const soldout = !S.isAvailable(p);
    const related = S.all().filter((x) => x.id !== p.id && x.cat === p.cat).concat(S.all().filter((x) => x.id !== p.id && x.cat !== p.cat)).slice(0, 4);
    const delivs = delivKeys(p);
    const now = C.delivery.now;

    const html =
      '<div class="container">' +
        '<nav class="crumbs" aria-label="Ruta"><a href="#/">Inicio</a><span>/</span><a href="#/tienda">Tienda</a><span>/</span><a href="#/tienda?cat=' + encodeURIComponent(p.cat) + '">' + p.cat + '</a><span>/</span><span class="crumbs__now">' + esc(p.brand + ' ' + p.title) + '</span></nav>' +

        '<div class="pdp">' +
          '<div class="pdp__gallery">' +
            '<div class="gallery" id="gallery">' +
              '<button class="gallery__main" id="galleryMain" data-action="pdp-zoom" data-src="' + esc(gallery[0]) + '" aria-label="Ampliar foto">' +
                imgTag(gallery[0], p.brand + ' ' + p.title, { eager: true, sizes: '(max-width: 860px) 100vw, 50vw' }) +
              '</button>' +
              '<div class="gallery__thumbs">' +
                gallery.map(function (src, i) {
                  return '<button class="thumb' + (i === 0 ? ' is-on' : '') + '" data-action="pdp-thumb" data-src="' + esc(src) + '" aria-label="Foto ' + (i + 1) + '">' + imgTag(src, '', { sizes: '72px' }) + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="pdp__info">' +
            '<div class="pdp__top"><a class="pdp__brand" href="#/marca/' + encodeURIComponent(p.brand) + '">' + esc(p.brand) + '</a><span class="pdp__cat">' + esc(p.cat) + (p.subcat ? ' · ' + esc(p.subcat) : '') + '</span></div>' +
            '<h1 class="pdp__title">' + esc(p.brand) + ' ' + esc(p.title) + '</h1>' +
            '<p class="pdp__sub">' + esc(p.sub) + '</p>' +

            '<div class="pdp__status"><span class="dot-tone dot-tone--' + a.tone + '"></span>' + a.label + '<i>·</i>' + esc(p.cond) + '</div>' +
            (variants.length
              ? '<div class="pdp__variants">' + variants.map((v) => {
                  const stock = (v.stock === undefined || v.stock === null || v.stock === '') ? null : Number(v.stock);
                  const off = v.active === false || (stock !== null && stock <= 0);
                  const extra = off ? ' · agotado' : (stock !== null && stock <= 3 ? ' · quedan ' + stock : '');
                  return '<button type="button" class="variant-chip' + (v.id === selId ? ' is-on' : '') + (off ? ' is-off' : '') + '" data-action="pdp-variant" data-id="' + p.id + '" data-variant="' + v.id + '"' + (off ? ' disabled' : '') + '>' + esc(v.label) + extra + '</button>';
                }).join('') + '</div>'
              : '') +

            '<div class="pdp__price">' +
              '<div class="pdp__price-row"><span class="pdp__eur">' + (range ? 'desde ' : '') + usd(price) + '</span>' + (p.compare ? '<span class="pdp__ref">Ref. ' + usd(p.compare) + '</span>' : '') + '</div>' +
              '<div class="pdp__bs">' + bs(F.bs(price)) + '</div>' +
              '<div class="pdp__off">' + ico('tag') + ' Pagando en divisas: <strong>-' + F.discount + '%</strong> · ' + usd(F.net(price)) + '</div>' +
              '<div class="pdp__rate">' + ico('tag') + ' Tasa USDT del ' + ML.dateLong(F.rate ? F.rate.at : Date.now()) + ' · ' + rate(F.applied) + ' Bs/US$' + (p.compare ? ' · Referencia del fabricante: ' + usd(p.compare) : '') + '</div>' +
            '</div>' +

            '<div class="pdp__deliv">' +
              delivs.map((k) => {
                const d = C.delivery[k];
                return '<div class="deliv-opt"><span class="deliv-opt__ic">' + ico(d.icon) + '</span><span class="deliv-opt__body"><strong>' + d.label + '</strong><small>' + d.days + ' · ' + usd(d.price) + '</small></span></div>';
              }).join('') +
              (now ? '<div class="deliv-opt is-off"><span class="deliv-opt__ic">' + ico(now.icon) + '</span><span class="deliv-opt__body"><strong>' + now.label + '</strong><small>Próximamente · inventario en Venezuela</small></span></div>' : '') +
            '</div>' +

            (soldout
              ? '<div class="pdp__soldout">' + ico('clock') + '<div><strong>Temporalmente agotado</strong><p>Escríbenos y te avisamos cuando vuelva, o buscamos una alternativa.</p></div></div>'
              : '<div class="pdp__actions">' +
                  '<div class="qty"><button type="button" data-action="pdp-qty" data-id="' + p.id + '" data-delta="-1" aria-label="Quitar uno">' + ico('minus') + '</button><span id="pdpQty">1</span><button type="button" data-action="pdp-qty" data-id="' + p.id + '" data-delta="1" aria-label="Añadir uno">' + ico('plus') + '</button></div>' +
                  '<button class="btn btn--primary btn--grow" data-action="add" data-id="' + p.id + '" data-variant="' + (selId || '') + '" data-qty-target="pdpQty">Añadir al carrito</button>' +
                  '<button class="btn-icon" data-action="share" data-id="' + p.id + '" aria-label="Compartir producto">' + ico('share') + '</button>' +
                  '<button class="btn-icon' + (fav ? ' is-on' : '') + '" data-action="fav" data-id="' + p.id + '" aria-label="Guardar" aria-pressed="' + fav + '">' + ico('heart') + '</button>' +
                '</div>') +

            '<div class="pdp__promise">' +
              '<span>' + ico('shield') + 'Garantía Traevoo de 30 días</span>' +
              '<span>' + ico('truck') + 'Seguimiento en tu cuenta</span>' +
              '<span>' + ico('lock') + 'Pago en bolívares verificado</span>' +
            '</div>' +

            '<div class="accordion">' +
              '<details open><summary>Especificaciones' + ico('plus') + '</summary><div class="accordion__body">' +
                (p.details && Object.keys(p.details).length
                  ? '<dl class="spec-table">' + Object.keys(p.details).map(function (k) { return '<div><dt>' + esc(k) + '</dt><dd>' + esc(p.details[k]) + '</dd></div>'; }).join('') + '</dl>'
                  : '') +
                '<ul class="specs">' + (p.specs || []).map((s2) => '<li>' + ico('check') + esc(s2) + '</li>').join('') + '</ul>' +
              '</div></details>' +
              '<details><summary>Condición y procedencia' + ico('plus') + '</summary><div class="accordion__body"><p><strong>' + esc(p.cond) + '.</strong> Producto importado, revisado por Traevoo antes de enviarse. La ficha indica la condición exacta; si necesitas fotos reales de la pieza, pídelas por WhatsApp antes de comprar.</p><p>Disponibilidad: ' + a.label.toLowerCase() + '. Confirmamos existencias antes de procesar el pago.</p></div></details>' +
              '<details><summary>Entrega' + ico('plus') + '</summary><div class="accordion__body"><p>Preparamos tu pedido y lo enviamos con el servicio que elijas en el checkout. ' + delivs.map((k) => C.delivery[k].label + ': ' + C.delivery[k].days).join('. ') + '. Te avisamos en cada cambio de estado desde tu cuenta.</p></div></details>' +
              '<details><summary>Garantía y devoluciones' + ico('plus') + '</summary><div class="accordion__body"><p>Garantía Traevoo de 30 días por defectos de funcionamiento. Si el producto no coincide con lo publicado o llega dañado, tienes 48 horas desde la entrega para reportarlo con fotos y lo resolvemos con reembolso o reemplazo.</p></div></details>' +
            '</div>' +

            '<div class="pdp__note">' + ico('check2') + '<p>Seleccionado por Traevoo. Se trae especialmente para ti, por eso la disponibilidad es <strong>' + a.label.toLowerCase() + '</strong>.</p></div>' +
          '</div>' +
        '</div>' +

        '<section class="section">' + secHead('—', 'También te puede gustar', '#/tienda', 'Ver todo') + grid(related) + '</section>' +
      '</div>' +
      (soldout ? '' :
        '<div class="buybar"><div class="buybar__info"><span>' + esc(p.brand + ' ' + p.title) + '</span><strong>' + usd(p.price) + ' · ' + bs(F.bs(p.price)) + '</strong></div><button class="btn btn--primary" data-action="add" data-id="' + p.id + '">Añadir</button></div>');

    function mount() {
      const g = document.getElementById('gallery');
      const bar = document.querySelector('.buybar');
      let onScroll = null;
      if (bar) {
        bar.style.display = 'none';
        onScroll = () => { bar.style.display = window.scrollY > 380 ? 'flex' : 'none'; };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
      }
      if (!g) return () => { if (onScroll) window.removeEventListener('scroll', onScroll); };
      const main = document.getElementById('galleryMain');
      const thumbs = Array.prototype.slice.call(g.querySelectorAll('.thumb'));
      thumbs.forEach((t) => {
        t.addEventListener('click', () => {
          thumbs.forEach((x) => x.classList.remove('is-on'));
          t.classList.add('is-on');
          const i = Number(t.getAttribute('data-thumb'));
          main.innerHTML = '<img src="' + p.img + '" alt="' + esc(p.brand + ' ' + p.title) + '" class="' + (i === 1 ? 'is-crop' : i === 2 ? 'is-crop2' : '') + '">';
        });
      });
      return () => { if (onScroll) window.removeEventListener('scroll', onScroll); };
    }

    return { title: p.brand + ' ' + p.title + ' — Traevoo', html, mount, cleanup: null };
  };

  /* =======================================================
     CARRITO
     ======================================================= */
  function emptyCart() {
    return '<div class="container page-pad"><div class="empty empty--big">' +
      '<span class="empty__mark">' + ico('cart') + '</span>' +
      '<h1>Tu carrito está vacío</h1>' +
      '<p>Empieza por la selección de la semana o busca algo concreto en el catálogo.</p>' +
      '<div class="empty__actions"><a class="btn btn--primary" href="#/tienda">Explorar tienda</a><a class="btn btn--line" href="#/novedades">Ver novedades</a></div>' +
    '</div></div>';
  }

  V.cart = function () {
    const t = S.totals();
    if (!t.lines.length) return { title: 'Carrito — Traevoo', html: emptyCart(), cleanup: null };

    const changes = ML.cartCheck || S.checkCart();
    const aviso = changes.length
      ? '<div class="cart-warning"><strong>Hay cambios en tu carrito</strong><ul>' + changes.map(function (c) {
          if (c.type === 'missing') return '<li>' + esc(c.label) + ' ya no está disponible y se quitará.</li>';
          if (c.type === 'price') return '<li>' + esc(c.label) + ': ' + usd(c.old) + ' → <strong>' + usd(c.now) + '</strong></li>';
          return '<li>' + esc(c.label) + ': solo quedan ' + c.max + ' unidades.</li>';
        }).join('') + '</ul><button class="btn btn--primary btn--sm" type="button" data-action="accept-cart">Aceptar cambios</button></div>'
      : '';

    const html =
      '<div class="container page-pad">' +
        '<div class="page-head page-head--tight"><p class="eyebrow">Paso 1 de 2</p><h1 class="page-title">Tu <em>carrito</em></h1><p class="page-sub">' + t.count + ' ' + (t.count === 1 ? 'pieza' : 'piezas') + ' · precio final en bolívares a la tasa de hoy.</p></div>' +
        aviso +
        '<div class="cart-grid">' +
          '<div class="cart-lines">' +
            t.lines.map((l) =>
              '<article class="cart-line">' +
                '<a class="cart-line__img" href="#/p/' + l.p.slug + '"><img src="' + ((l.variant && l.variant.image) || l.p.img) + '" alt="' + esc(l.p.title) + '"></a>' +
                '<div class="cart-line__body">' +
                  '<span class="cart-line__brand">' + esc(l.p.brand) + '</span>' +
                  '<h2><a href="#/p/' + l.p.slug + '">' + esc(l.p.title) + (l.variant ? ' · ' + esc(l.variant.label) : '') + '</a></h2>' +
                  '<p class="muted">' + esc((l.variant && l.variant.condition) || l.p.cond) + ' · ' + SHORT[l.p.availability] + '</p>' +
                  '<div class="qty qty--sm">' +
                    '<button type="button" data-action="qty" data-id="' + l.p.id + '" data-key="' + l.key + '" data-delta="-1" aria-label="Quitar uno">' + ico('minus') + '</button>' +
                    '<span>' + l.qty + '</span>' +
                    '<button type="button" data-action="qty" data-id="' + l.p.id + '" data-key="' + l.key + '" data-delta="1" aria-label="Añadir uno">' + ico('plus') + '</button>' +
                  '</div>' +
                '</div>' +
                '<div class="cart-line__end">' +
                  '<strong>' + usd((l.price || l.p.price) * l.qty) + '</strong>' +
                  '<span class="mono">' + bs(F.bs((l.price || l.p.price) * l.qty)) + '</span>' +
                  '<button class="cart-line__del" data-action="remove" data-id="' + l.p.id + '" data-key="' + l.key + '" aria-label="Quitar ' + esc(l.p.title) + '">' + ico('trash') + '</button>' +
                '</div>' +
              '</article>').join('') +
            '<a class="sec-link sec-link--back" href="#/tienda">' + ico('arrow') + ' Seguir comprando</a>' +
          '</div>' +

          '<aside class="summary">' +
            '<h2 class="summary__title">Resumen</h2>' +
            '<div class="summary__row"><span>Subtotal</span><span>' + usd(t.subtotal) + '</span></div>' +
            (t.couponOff ? '<div class="summary__row summary__row--off"><span>Descuento ' + t.coupon.code + '</span><span>−' + usd(t.couponOff) + '</span></div>' : '') +
            (t.smartOff ? '<div class="summary__row summary__row--off"><span>SmartCart −' + t.smartPct + '%</span><span>−' + usd(t.smartOff) + '</span></div>' : '') +
          (t.payOff ? '<div class="summary__row summary__row--off"><span>Pago en divisas −' + t.discount + '%</span><span>−' + usd(t.payOff) + '</span></div>' : '') +

            smartBlock(t) +
            '<div class="summary__block">' +
              '<span class="eyebrow">Entrega</span>' +
              S.deliveryOptions().concat(Object.keys(C.delivery).filter((k) => S.deliveryOptions().indexOf(k) === -1)).map((k) => {
                const d = C.delivery[k];
                const free = k === 'express' && t.subtotal - t.off >= C.freeDeliveryFrom;
                if (d.disabled) {
                  return '<div class="ship-opt is-off"><span class="ship-opt__ic">' + ico(d.icon) + '</span><span class="ship-opt__body"><strong>' + d.label + '</strong><small>Próximamente</small></span><span class="ship-opt__price">—</span></div>';
                }
                return '<label class="ship-opt"><input type="radio" name="delivery" value="' + k + '"' + (t.deliveryKey === k ? ' checked' : '') + '>' +
                  '<span class="ship-opt__ic">' + ico(d.icon) + '</span>' +
                  '<span class="ship-opt__body"><strong>' + d.label + '</strong><small>' + d.days + '</small></span>' +
                  '<span class="ship-opt__price">' + (free ? 'Gratis' : d.price ? usd(d.price) : '—') + '</span>' +
                '</label>';
              }).join('') +
              '<p class="hint">' + ico('bolt') + ' Express gratis desde ' + usd(C.freeDeliveryFrom) + '.</p>' +
            '</div>' +

            '<div class="summary__block">' +
              (S.state.coupon
                ? '<div class="coupon coupon--on"><span>' + ico('check') + 'Cupón <strong>' + S.state.coupon.code + '</strong> aplicado</span><button data-action="coupon-remove" aria-label="Quitar cupón">' + ico('x') + '</button></div>'
                : '<form class="coupon" data-form="coupon"><input name="code" placeholder="Código de descuento" aria-label="Código de descuento"><button class="btn btn--line btn--sm" type="submit">Aplicar</button></form>') +
            '</div>' +

            '<div class="summary__total">' +
              '<div><span>Total</span><strong>' + usd(t.total) + '</strong></div>' +
              '<div class="summary__bs">' + bs(t.totalBs, true) + '</div>' +
              '<small>Tasa USDT del ' + ML.dateLong(F.rate ? F.rate.at : Date.now()) + ' · ' + rate(t.rate) + ' Bs/US$</small>' +
            '</div>' +
            '<a class="btn btn--primary btn--block" href="#/checkout">Continuar al pago ' + ico('arrow') + '</a>' +
            '<p class="summary__note">' + ico('lock') + ' Bloqueamos el precio 20 minutos. Confirmamos disponibilidad antes de procesar el pago.</p>' +
            '<ul class="summary__perks"><li>' + ico('shield') + 'Garantía 30 días</li><li>' + ico('truck') + 'Seguimiento</li><li>' + ico('whatsapp') + 'Atención directa</li></ul>' +
          '</aside>' +
        '</div>' +
      '</div>';

    return { title: 'Carrito — Traevoo', html, cleanup: null };
  };

  /* =======================================================
     CHECKOUT
     ======================================================= */
  V.checkout = function () {
    const t = S.totals();
    if (!S.state.checkout || !S.state.checkout.exp || S.state.checkout.exp < Date.now()) {
      S.state.checkout = { rate: F.applied, exp: Date.now() + 15 * 60 * 1000 };
      S.save();
    }
    const quoteMin = Math.max(0, Math.round((S.state.checkout.exp - Date.now()) / 60000));
    if (ML.cartCheck && ML.cartCheck.length) {
      return {
        title: 'Pago — Traevoo',
        html: '<div class="container page-pad"><div class="empty"><span class="empty__mark">' + ico('clock') + '</span><h2>Revisa tu carrito</h2><p>Hay cambios de precio o disponibilidad que necesitas aceptar antes de pagar.</p><a class="btn btn--primary" href="#/carrito">Revisar el carrito</a></div></div>',
        cleanup: null
      };
    }
    if (!F.rate || !(Number(F.rate.bcv) > 0)) {
      return {
        title: 'Pago — Traevoo',
        html: '<div class="container page-pad"><div class="empty"><span class="empty__mark">' + ico('clock') + '</span><h2>No hay una tasa válida</h2><p>No pudimos confirmar la tasa del día. Para no cobrarte un monto incorrecto, el pago queda en pausa.</p><button class="btn btn--primary" data-action="retry-rate">Reintentar</button></div></div>',
        cleanup: null
      };
    }
    const addrs = (ML.addresses || []).slice();
    const defAddr = addrs.filter(function (a) { return a.is_default; })[0] || addrs[0] || null;
    const coState = defAddr ? defAddr.state : (ML.profile && ML.profile.state) || 'Distrito Capital';
    const coCity = defAddr ? defAddr.city : ((ML.profile && ML.profile.city) || '');
    const coAddress = defAddr ? (defAddr.address_line || '') : ((ML.profile && ML.profile.address) || '');
    const coPhone = (defAddr && defAddr.phone) || (ML.profile && ML.profile.phone) || '';
    if (!t.lines.length) return { title: 'Pago — Traevoo', html: emptyCart(), cleanup: null };

    const now = Date.now();
    const lock = S.state.checkout;
    const staleLock = lock && lock.stale && F.rate && !F.rate.stale;
    if (!lock || !lock.exp || lock.exp < now || staleLock) {
      S.state.checkout = { rate: F.applied, at: now, exp: now + C.rateLockMinutes * 60 * 1000, stale: !!(F.rate && F.rate.stale) };
      S.save();
    }
    const lockRate = S.state.checkout.rate;
    const user = S.state.user;
    const prof = S.state.profile;

    const html =
      '<div class="container page-pad">' +
        '<div class="page-head page-head--tight"><p class="eyebrow">Paso 2 de 2</p><h1 class="page-title">Finalizar <em>compra</em></h1><p class="page-sub">Revisa tus datos. Al confirmar te enviamos las instrucciones de pago y verificamos disponibilidad.</p></div>' +

        '<div class="co-grid">' +
          '<form class="co-form" data-form="checkout" novalidate>' +
            '<section class="co-block">' +
              '<h2 class="co-title"><span>01</span> Datos de contacto</h2>' +
              (addrs.length ? '<div class="addr-pick">' + addrs.map(function (a) {
                const br = (ML._branches || []).filter(function (b) { return b.id === a.branch_id; })[0];
                return '<label class="addr-pick__opt' + (defAddr && a.id === defAddr.id ? ' is-on' : '') + '">' +
                  '<input type="radio" name="address_id" value="' + a.id + '"' + (defAddr && a.id === defAddr.id ? ' checked' : '') + '>' +
                  '<span><strong>' + esc(a.label) + (a.is_default ? ' · predeterminada' : '') + '</strong>' +
                  '<small>' + esc(br ? br.name : 'Oficina por confirmar') + ' · ' + esc(a.city) + '</small></span></label>';
              }).join('') +
              '<label class="addr-pick__opt"><input type="radio" name="address_id" value=""><span><strong>Otra dirección</strong><small>Escríbela abajo</small></span></label>' +
              '</div>' : '') +
              '<div class="field-grid">' +
                '<label class="field field--full"><span>Nombre y apellido</span><input name="name" required autocomplete="name" value="' + esc(user ? user.name : '') + '" placeholder="María Rodríguez"></label>' +
                '<label class="field"><span>Correo</span><input type="email" name="email" required autocomplete="email" value="' + esc(user ? user.email : '') + '" placeholder="tu@correo.com"></label>' +
                '<label class="field"><span>Teléfono / WhatsApp</span><input name="phone" required autocomplete="tel" value="' + esc(coPhone) + '" placeholder="0412 000 0000"></label>' +
                '<label class="field"><span>Estado</span><select name="state" required>' +
                  ['Distrito Capital', 'Miranda', 'Zulia', 'Carabobo', 'Lara', 'Anzoátegui', 'Aragua', 'Táchira', 'Nueva Esparta', 'Bolívar', 'Falcón', 'Monagas', 'Sucre', 'Portuguesa', 'Barinas', 'Mérida', 'Trujillo', 'Yaracuy', 'Guárico', 'Apure', 'Cojedes', 'La Guaira', 'Delta Amacuro', 'Amazonas']
                    .map((s2) => '<option' + (coState === s2 ? ' selected' : '') + '>' + s2 + '</option>').join('') +
                '</select></label>' +
                '<label class="field"><span>Ciudad</span><input name="city" required autocomplete="address-level2" value="' + esc(coCity) + '" placeholder="Caracas"></label>' +
                '<label class="field field--full"><span>Dirección de entrega</span><input name="address" required autocomplete="street-address" value="' + esc(coAddress) + '" placeholder="Av. Principal, edificio, piso, apto."></label>' +
                '<label class="field field--full"><span>Punto de referencia <em>(opcional)</em></span><input name="notes" placeholder="Al lado de la farmacia, portón negro…"></label>' +
              '</div>' +
            '</section>' +

            '<section class="co-block">' +
              '<h2 class="co-title"><span>02</span> Entrega</h2>' +
              Object.keys(C.delivery).map((k) => {
                const d = C.delivery[k];
                const compatible = S.deliveryOptions().indexOf(k) > -1;
                if (d.disabled || !compatible) return '<div class="ship-opt ship-opt--wide is-off"><span class="ship-opt__ic">' + ico(d.icon) + '</span><span class="ship-opt__body"><strong>' + d.label + '</strong><small>' + d.note + '</small></span><span class="ship-opt__price">—</span></div>';
                const free = k === 'express' && t.subtotal - t.off >= C.freeDeliveryFrom;
                return '<label class="ship-opt ship-opt--wide"><input type="radio" name="delivery" value="' + k + '"' + (t.deliveryKey === k ? ' checked' : '') + '>' +
                  '<span class="ship-opt__ic">' + ico(d.icon) + '</span>' +
                  '<span class="ship-opt__body"><strong>' + d.label + ' · ' + d.days + '</strong><small>' + d.note + '</small></span>' +
                  '<span class="ship-opt__price">' + (free ? 'Gratis' : usd(d.price)) + '</span>' +
                '</label>';
              }).join('') +
            '</section>' +

            '<section class="co-block">' +
              '<h2 class="co-title"><span>03</span> Pago</h2>' +
              '<label class="pay-opt"><input type="radio" name="pay" value="pagomovil"' + (t.pay === 'pagomovil' ? ' checked' : '') + '><span class="pay-opt__body"><strong>Pago Móvil o transferencia en Bs</strong><small>Te damos banco, teléfono y cédula. Confirmas con el comprobante.</small></span><span class="pay-opt__tag">Bs</span></label>' +
              '<label class="pay-opt"><input type="radio" name="pay" value="binance"' + (t.pay === 'binance' ? ' checked' : '') + '><span class="pay-opt__body"><strong>Binance · USDT</strong><small>Para quienes ya tienen saldo en cripto.</small></span><span class="pay-opt__tag">USDT</span></label>' +
              '<p class="co-note">' + ico('lock') + ' No pedimos datos de tarjeta. El pago se coordina por WhatsApp y queda registrado en tu pedido.</p>' +
            '</section>' +

            '<label class="check"><input type="checkbox" name="terms" required><span>Acepto los <a href="#/legal" target="_blank">términos</a>, la <a href="#/legal#privacidad" target="_blank">política de privacidad</a> y entiendo que la disponibilidad se confirma antes de procesar el pago.</span></label>' +
            '<button class="btn btn--primary btn--block btn--lg" type="submit">Confirmar pedido · ' + bs(t.totalBs) + '</button>' +
            '<p class="co-secure">' + ico('shield') + 'Después de confirmar verás los datos de pago y el resumen. Nada se cobra automáticamente.</p>' +
          '</form>' +

          '<aside class="summary summary--sticky">' +
            '<div class="lock" id="lockBox"><span>Tasa bloqueada</span><strong id="lockTimer">--:--</strong><small>' + rate(lockRate) + ' Bs/US$</small><small class="lock__note">La cotización vence al terminar. No reserva el producto en el proveedor.</small></div>' +
            '<h2 class="summary__title">Tu pedido</h2>' +
            '<ul class="mini-lines">' +
              t.lines.map((l) => '<li><img src="' + ((l.variant && l.variant.image) || l.p.img) + '" alt=""><span>' + esc(l.p.title) + (l.variant ? ' · ' + esc(l.variant.label) : '') + '<small>×' + l.qty + '</small></span><span>' + usd((l.price || l.p.price) * l.qty) + '</span></li>').join('') +
            '</ul>' +
            '<div class="summary__row"><span>Subtotal</span><span>' + usd(t.subtotal) + '</span></div>' +
            (t.couponOff ? '<div class="summary__row summary__row--off"><span>Descuento ' + t.coupon.code + '</span><span>−' + usd(t.couponOff) + '</span></div>' : '') +
          (t.payOff ? '<div class="summary__row summary__row--off"><span>Pago en divisas −' + t.discount + '%</span><span>−' + usd(t.payOff) + '</span></div>' : '') +
            '<div class="summary__row"><span>Entrega · ' + C.delivery[t.deliveryKey].label + '</span><span>' + (t.shipping ? usd(t.shipping) : 'Gratis') + '</span></div>' +
            '<div class="summary__total"><div><span>Total</span><strong>' + usd(t.total) + '</strong></div><div class="summary__bs">' + bs(t.totalBs, true) + '</div><small>Calculado a la tasa bloqueada</small></div>' +
            '<p class="summary__note">' + ico('whatsapp') + ' Al confirmar te llega un WhatsApp con los datos de pago y el número de pedido.</p>' +
          '</aside>' +
        '</div>' +
      '</div>';

    function mount() {
      const el = document.getElementById('lockTimer');
      if (!el) return;
      let iv = null;
      const tick = () => {
        if (!S.state.checkout || !S.state.checkout.exp) { if (iv) clearInterval(iv); return; }
        const left = Math.max(0, S.state.checkout.exp - Date.now());
        const m = Math.floor(left / 60000);
        const s = Math.floor((left % 60000) / 1000);
        el.textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
        if (left === 0) { el.textContent = '00:00'; const box = document.getElementById('lockBox'); if (box) box.classList.add('is-expired'); }
      };
      tick();
      iv = setInterval(tick, 1000);
      V._cleanup = () => { if (iv) clearInterval(iv); };
      return V._cleanup;
    }

    return { title: 'Finalizar compra — Traevoo', html, mount, cleanup: function () { if (V._cleanup) V._cleanup(); } };
  };

  /* =======================================================
     PEDIDO
     ======================================================= */
  V.order = function (q) {
    const localOrder = q.ref ? S.order(q.ref) : null;
    const ro = (q.ref && ML._remoteOrder && ML._remoteOrder.ref === q.ref) ? ML._remoteOrder : null;
    const order = localOrder || (ro ? {
      ref: ro.ref,
      at: ro.created_at,
      items: (ro.items || []).map(function (it) { return Object.assign({}, it, { img: it.img || 'assets/img/placeholder.svg' }); }),
      subtotal: Number(ro.subtotal_eur) || 0,
      off: Number(ro.discount_eur) || 0,
      shipping: Number(ro.delivery_eur) || 0,
      deliveryKey: ro.delivery_key || 'express',
      total: Number(ro.total_eur) || 0,
      rate: Number(ro.rate_bs) || 0,
      totalBs: Number(ro.total_bs) || 0,
      coupon: null,
      customer: ro.customer || {},
      pay: ro.pay_method || 'pagomovil',
      status: ro.status || 'recibido',
      paymentStatus: ro.payment_status || 'pendiente',
      paymentRef: ro.payment_ref || null,
      history: []
    } : null);
    const remote = (order && ML._remoteOrder && ML._remoteOrder.ref === order.ref) ? ML._remoteOrder : null;
    const ful = (remote && remote.fulfillment) ? remote.fulfillment : {};

    if (!order) {
      return {
        title: 'Seguir pedido — Traevoo',
        html: '<div class="container page-pad"><div class="empty empty--big"><span class="empty__mark">' + ico('box') + '</span>' +
          '<h1>Buscar un pedido</h1><p>Escribe el número que te enviamos al confirmar (empieza con <strong>TRV-</strong>) o entra a tu cuenta.</p>' +
          '<form class="search-inline search-inline--narrow" data-form="find-order"><input name="ref" placeholder="TRV-XXXXX" aria-label="Número de pedido"><input name="email" type="email" placeholder="Tu correo" aria-label="Correo del pedido"><button class="btn btn--primary" type="submit">Buscar</button></form>' +
          '<p class="muted" style="margin-top:16px"><a class="link-underline" href="#/pedidos">Ver todos mis pedidos</a></p>' +
          '</div></div>',
        cleanup: null
      };
    }

    const idx = Math.max(0, ML.STATUSES.findIndex((s) => s.key === order.status));
    const payLabels = { pagomovil: 'Pago Móvil o transferencia en Bs', binance: 'Binance · USDT' };
    const pay = C.pay[order.pay] || C.pay.pagomovil;

    const payBox = order.pay === 'pagomovil'
      ? [['Banco', pay.bank], ['Teléfono', pay.phone], ['Cédula / RIF', pay.id], ['Titular', pay.holder], ['Monto', bs(order.totalBs, true)]]
      : [['Binance Pay / ID', pay.id], ['Correo', pay.mail], ['Monto', order.total.toFixed(2) + ' USDT']];

    const d = C.delivery[order.deliveryKey] || C.delivery.express;

    const html =
      '<div class="container page-pad">' +
        '<div class="order-hero">' +
          '<span class="order-hero__check">' + ico('check') + '</span>' +
          '<div><p class="eyebrow">Pedido confirmado</p><h1 class="page-title">Gracias, ya casi es <em>tuyo</em>.</h1>' +
          '<p class="page-sub">Guarda este número. Te enviamos también la confirmación por correo.</p></div>' +
          '<p class="pay-status pay-status--' + (order.paymentStatus === 'confirmado' ? 'ok' : 'wait') + '">' + (order.paymentStatus === 'confirmado' ? 'Pago confirmado' : 'Pago pendiente de verificación') + '</p>' +
          '<p class="pay-status pay-status--' + (order.paymentStatus === 'confirmado' ? 'ok' : 'wait') + '">' + ico(order.paymentStatus === 'confirmado' ? 'check' : 'clock') + ' ' + (order.paymentStatus === 'confirmado' ? 'Pago confirmado' : 'Pago pendiente de verificación') + '</p>' +
          '<div class="order-ref"><span class="mono">Número de pedido</span><strong class="order-ref__code">' + order.ref + '</strong><button class="btn-copy" data-action="copy" data-text="' + order.ref + '" aria-label="Copiar número">' + ico('copy') + '</button></div>' +
        '</div>' +

        (order.paymentStatus === 'confirmado'
          ? '<div class="pay-box pay-box--ok">' + ico('check') + '<div><strong>Pago confirmado</strong><p>Recibimos tu pago y el pedido entra en preparación.</p></div></div>'
          : order.paymentRef
            ? '<div class="pay-box pay-box--wait">' + ico('clock') + '<div><strong>Pago en verificación</strong><p>Referencia <span class="mono">' + esc(order.paymentRef.reference || '') + '</span> · ' + (order.paymentRef.bank || '') + ' · ' + usd(Number(order.paymentRef.amount) || 0) + '. Si no se confirma al instante puede tardar hasta 1 día hábil.</p></div></div>'
            : '<form class="pay-box pay-box--form" data-form="payment" data-ref="' + order.ref + '">' +
                '<div class="pay-box__head">' + ico('tag') + '<div><strong>Ya pagué</strong><p>Registra la referencia para que podamos verificarla. Si no se confirma al instante puede tardar hasta 1 día hábil.</p><p class="pay-box__promise">Si hubo un error con tu pago, te devolvemos el <strong>100%</strong>.</p></div></div>' +
                '<div class="pay-form">' +
                  '<label class="field"><span>Banco</span><select name="bank">' + ['Banesco','Mercantil','Venezuela','Provincial','BNC','Bancamiga','Otro'].map(function (b) { return '<option>' + b + '</option>'; }).join('') + '</select></label>' +
                  '<label class="field"><span>Teléfono emisor</span><input name="phone" inputmode="tel" placeholder="0414…"></label>' +
                  '<label class="field"><span>Número de referencia</span><input name="reference" required placeholder="Últimos dígitos"></label>' +
                  '<label class="field"><span>Fecha del pago</span><input name="date" type="date"></label>' +
                  '<label class="field"><span>Monto (Bs)</span><input name="amount" type="number" step="0.01" value="' + Math.round(order.totalBs * 100) / 100 + '"></label>' +
                  '<button class="btn btn--primary" type="submit">Enviar referencia</button>' +
                '</div>' +
              '</form>') +

        '<div class="order-grid">' +
          '<div>' +
            '<section class="panel">' +
              '<h2 class="panel__title">' + ico('tag') + ' Cómo pagar</h2>' +
              '<p class="muted">Método elegido: <strong>' + payLabels[order.pay] + '</strong>. Envía el monto exacto y mándanos el comprobante por WhatsApp citando <strong class="ref-inline">' + order.ref + '</strong>.</p>' +
              '<ul class="pay-list">' +
                payBox.map((row) => '<li><span>' + row[0] + '</span><span class="mono">' + esc(row[1]) + '</span><button data-action="copy" data-text="' + esc(row[1]) + '" aria-label="Copiar ' + row[0] + '">' + ico('copy') + '</button></li>').join('') +
              '</ul>' +
              '<p class="co-note">' + ico('clock') + ' Tasa registrada al momento del pedido: ' + rate(order.rate) + ' Bs/US$. Tienes 24 horas para completar el pago.</p>' +
              '<a class="btn btn--primary btn--block" href="' + ML.wa('Hola Traevoo, acabo de hacer el pedido ' + order.ref + '. Te envío el comprobante.') + '" data-action="whatsapp" data-msg="Hola Traevoo, acabo de hacer el pedido ' + order.ref + '. Te envío el comprobante.">' + ico('whatsapp') + ' Enviar comprobante por WhatsApp</a>' +
            '</section>' +

            '<section class="panel">' +
              (remote && remote.substitutions && remote.substitutions.some(function (x) { return x.status === 'propuesta'; })
              ? '<section class="panel panel--sub"><h2 class="panel__title">' + ico('tag') + ' Cambio propuesto</h2>' +
                  remote.substitutions.filter(function (x) { return x.status === 'propuesta'; }).map(function (x) {
                    const it = (remote.items || []).filter(function (y) { return y.id === x.item; })[0] || {};
                    return '<p class="muted">Para <strong>' + esc(it.title || x.item) + '</strong> proponemos: <strong>' + esc(x.to) + '</strong>' + (x.note ? ' · ' + esc(x.note) : '') + '</p>';
                  }).join('') +
                  '<div class="form-actions"><button class="btn btn--primary" data-action="sub-accept" data-ref="' + order.ref + '">Aceptar cambio</button>' +
                  '<button class="btn btn--line" data-action="sub-reject" data-ref="' + order.ref + '">Mantener mi pedido</button></div></section>'
              : '') +
            '<h2 class="panel__title">' + ico('box') + ' Estado del pedido</h2>' +
              '<ol class="timeline">' + ML.STATUSES.map((s, i) =>
                '<li class="' + (i < idx ? 'is-done' : i === idx ? 'is-now' : '') + '"><span class="timeline__dot">' + (i < idx ? ico('check') : '') + '</span><span class="timeline__t">' + s.label + (i === idx ? '<small>' + s.note + '</small>' : '') + '</span>' + (i === idx ? '<span class="timeline__now">Ahora</span>' : '') + '</li>').join('') +
              '</ol>' +
              '<p class="muted">Actualizamos el estado desde tu cuenta. También te escribimos por WhatsApp en cada cambio.</p>' +
            '</section>' +
          '</div>' +

          '<aside class="summary">' +
            '<h2 class="summary__title">Resumen</h2>' +
            '<ul class="mini-lines">' + order.items.map((it) => {
              const f = ful[it.id + (it.variantId ? '::' + it.variantId : '')] || ful[it.id] || null;
              return '<li><img src="' + it.img + '" alt=""><span>' + esc(it.title) +
                '<small>×' + it.qty + (f && f.status ? ' · <span class="ful-chip ful-chip--' + esc(f.status) + '">' + esc(f.status.replace('-', ' ')) + '</span>' : '') + '</small></span><span>' + usd(it.price * it.qty) + '</span></li>';
            }).join('') + '</ul>' +
            '<div class="summary__row"><span>Subtotal</span><span>' + usd(order.subtotal) + '</span></div>' +
            (order.off ? '<div class="summary__row summary__row--off"><span>Descuento</span><span>−' + usd(order.off) + '</span></div>' : '') +
            '<div class="summary__row"><span>' + d.label + ' · ' + d.days + '</span><span>' + (order.shipping ? usd(order.shipping) : 'Gratis') + '</span></div>' +
            '<div class="summary__total"><div><span>Total</span><strong>' + usd(order.total) + '</strong></div><div class="summary__bs">' + bs(order.totalBs, true) + '</div><small>' + rate(order.rate) + ' Bs/US$</small></div>' +
            '<div class="summary__block"><span class="eyebrow">Entrega</span><p class="summary__addr">' + esc(order.customer.name) + '<br>' + esc(order.customer.address) + '<br>' + esc(order.customer.city) + ', ' + esc(order.customer.state) + '<br><span class="mono">' + esc(order.customer.phone) + '</span></p></div>' +
            '<a class="btn btn--line btn--block" href="#/tienda">Seguir comprando</a>' +
            '<p class="summary__note">' + ico('mail') + ' Enviamos la confirmación a <strong>' + esc(order.customer.email) + '</strong>.</p>' +
          '</aside>' +
        '</div>' +
      '</div>';

    return { title: order.ref + ' — Traevoo', html, cleanup: null };
  };

  /* =======================================================
     MIS PEDIDOS
     ======================================================= */
  V.orders = function () {
    const orders = S.allOrders();
    const html =
      '<div class="container page-pad">' +
        '<div class="page-head page-head--tight"><p class="eyebrow">Seguimiento</p><h1 class="page-title">Mis <em>pedidos</em></h1><p class="page-sub">El estado de cada compra, sin depender de WhatsApp.</p></div>' +
        (orders.length
          ? '<div class="orders">' + orders.map((o) => {
              const st = ML.STATUSES.find((s) => s.key === o.status) || ML.STATUSES[0];
              return '<a class="order-card" href="#/pedido/' + o.ref + '">' +
                '<div class="order-card__top"><span class="mono">' + o.ref + '</span><span class="status">' + st.label + '</span><span class="mono">' + ML.dateLong(o.at) + '</span></div>' +
                '<div class="order-card__body">' +
                  '<div class="order-card__thumbs">' + o.items.slice(0, 3).map((it) => '<img src="' + it.img + '" alt="">').join('') + '</div>' +
                  '<div><strong>' + esc(o.items[0].title) + (o.items.length > 1 ? ' y ' + (o.items.length - 1) + ' más' : '') + '</strong><span class="muted">' + usd(o.total) + ' · ' + bs(o.totalBs) + '</span></div>' +
                '</div>' +
                ico('arrow') +
              '</a>';
            }).join('') + '</div>'
          : '<div class="empty"><span class="empty__mark">' + ico('box') + '</span><h2>Todavía no hay pedidos</h2><p>Cuando compres algo, aquí ves el estado y el seguimiento.</p><a class="btn btn--primary" href="#/tienda">Explorar tienda</a></div>') +
        '<div class="orders-search"><span class="eyebrow">¿Tienes un número?</span><form class="search-inline search-inline--narrow" data-form="find-order"><input name="ref" placeholder="TRV-XXXXX" aria-label="Número de pedido"><input name="email" type="email" placeholder="Tu correo" aria-label="Correo del pedido"><button class="btn btn--line" type="submit">Buscar</button></form></div>' +
      '</div>';
    return { title: 'Mis pedidos — Traevoo', html, cleanup: null };
  };

  /* =======================================================
     CUENTA
     ======================================================= */
  V.account = function (q) {
    const user = S.state.user;
    const tab = q.tab || 'pedidos';

    if (!user) {
      return {
        title: 'Cuenta — Traevoo',
        html: '<div class="container page-pad"><div class="auth-land">' +
          '<div class="auth-land__copy"><p class="eyebrow">Tu cuenta</p><h1 class="page-title">Guarda lo que <em>quieres</em>.</h1>' +
          '<p class="page-sub">Con una cuenta sigues tus pedidos, guardas favoritos y no vuelves a escribir tu dirección.</p>' +
          '<ul class="auth-land__list"><li>' + ico('check') + 'Estado de cada pedido</li><li>' + ico('check') + 'Favoritos guardados</li><li>' + ico('check') + 'Datos de envío listos</li></ul>' +
          '<div class="auth-land__actions"><button class="btn btn--primary" data-action="open-auth" data-tab="register">Crear cuenta</button><button class="btn btn--line" data-action="open-auth" data-tab="login">Ya tengo cuenta</button></div></div>' +
          '<div class="auth-land__art"><div class="account-card"><span class="eyebrow">Traevoo</span><strong>Tu próxima compra<br>empieza aquí.</strong><span class="account-card__line"></span><small>Envíos a toda Venezuela</small></div></div>' +
        '</div></div>',
        cleanup: null
      };
    }

    const orders = S.allOrders();
    const favs = (S.state.favs || []).map((id) => S.byId(id)).filter(Boolean);
    let body = '';

    if (tab === 'favs') {
      body = favs.length ? grid(favs) : '<div class="empty"><span class="empty__mark">' + ico('heart') + '</span><h2>Sin favoritos todavía</h2><p>Toca el corazón de una pieza para guardarla aquí.</p><a class="btn btn--primary" href="#/tienda">Explorar tienda</a></div>';
    } else if (tab === 'dirs') {
      const list = ML.addresses || [];
      const cards = list.map(function (a) {
        const br = (ML._branches || []).filter(function (b) { return b.id === a.branch_id; })[0];
        return '<article class="addr-card' + (a.is_default ? ' is-default' : '') + '">' +
          '<div class="addr-card__top"><strong>' + esc(a.label) + '</strong>' + (a.is_default ? '<span class="addr-badge">Predeterminada</span>' : '') + '</div>' +
          '<p class="addr-card__place">' + esc(br ? br.name : 'Oficina por confirmar') + '</p>' +
          '<p class="addr-card__meta">' + esc(a.state) + ' · ' + esc(a.city) + '</p>' +
          (a.address_line ? '<p class="addr-card__meta">' + esc(a.address_line) + '</p>' : '') +
          (a.phone ? '<p class="addr-card__meta">' + esc(a.phone) + '</p>' : '') +
          '<div class="addr-card__actions">' +
            (a.is_default ? '' : '<button class="link-more" type="button" data-action="addr-default" data-id="' + a.id + '">Usar esta</button>') +
            '<button class="link-more" type="button" data-action="addr-edit" data-id="' + a.id + '">Editar</button>' +
            '<button class="link-more" type="button" data-action="addr-delete" data-id="' + a.id + '">Eliminar</button>' +
          '</div>' +
        '</article>';
      }).join('');

      body = '<div class="addr-head"><div><h2 class="panel__title">' + ico('box') + ' Mis direcciones</h2><p class="hint">La predeterminada se usa al pagar.</p></div>' +
          '<button class="btn btn--primary btn--sm" type="button" data-action="addr-new">Agregar dirección</button></div>' +
        (list.length ? '<div class="addr-grid">' + cards + '</div>'
          : '<div class="empty"><span class="empty__mark">' + ico('box') + '</span><h2>Sin direcciones todavía</h2><p>Agrega la oficina de Zoom donde quieres retirar.</p><button class="btn btn--primary" type="button" data-action="addr-new">Agregar dirección</button></div>');
    } else if (tab === 'datos') {
      const prof = ML.profile || {};
      const branch = (ML._branches || []).filter(function (b) { return b.id === prof.branch_id; })[0];
      const carrierName = { mrw: 'MRW', zoom: 'Zoom', tealca: 'Tealca' }[prof.carrier] || '—';
      const facts = '<div class="profile-facts">' +
        [['Cédula', prof.cedula || '—'], ['Agencia', carrierName], ['Retiro', branch ? branch.name : 'Por confirmar'], ['Rol', (S.state.roles || ['cliente']).join(', ')]]
          .map(function (r) { return '<div><span>' + r[0] + '</span><strong>' + esc(r[1]) + '</strong></div>'; }).join('') +
      '</div>';
      body = facts + '<form class="panel panel--form" data-form="profile">' +
        '<h2 class="panel__title">' + ico('user') + ' Tus datos</h2>' +
        '<div class="field-grid">' +
          '<label class="field"><span>Nombre</span><input name="name" value="' + esc(user.name) + '"></label>' +
          '<label class="field"><span>Correo</span><input value="' + esc(user.email) + '" disabled></label>' +
          '<label class="field"><span>Cédula</span><input name="cedula" value="' + esc(prof.cedula || '') + '" placeholder="V-12345678"></label>' +
          '<label class="field"><span>Teléfono</span><input name="phone" value="' + esc(prof.phone || S.state.profile.phone) + '" placeholder="0412 000 0000"></label>' +

          '<label class="field"><span>Ciudad</span><input name="city" value="' + esc(prof.city || S.state.profile.city) + '" placeholder="Caracas"></label>' +
          '<label class="field field--full"><span>Dirección</span><input name="address" value="' + esc(S.state.profile.address) + '" placeholder="Av. Principal, edificio, piso, apto."></label>' +
        '</div>' +
        '<div class="form-actions"><button class="btn btn--primary" type="submit">Guardar cambios</button><button class="btn btn--line" type="button" data-action="logout">Cerrar sesión</button></div>' +
      '</form>' +
      '<form class="panel panel--form" data-form="prefs" style="margin-top:16px">' +
        '<h2 class="panel__title">' + ico('mail') + ' Notificaciones</h2>' +
        '<label class="check-line"><input type="checkbox" name="notify_email"' + (prof.notify_email === false ? '' : ' checked') + '> Avisos de pedidos por correo</label>' +
        '<label class="check-line"><input type="checkbox" name="notify_whatsapp"' + (prof.notify_whatsapp ? ' checked' : '') + '> Avisos por WhatsApp</label>' +
        '<label class="check-line"><input type="checkbox" name="notify_news"' + (prof.notify_news ? ' checked' : '') + '> Novedades y ofertas</label>' +
        '<div class="form-actions"><button class="btn btn--primary" type="submit">Guardar preferencias</button></div>' +
      '</form>' +
      '<div class="panel panel--danger" style="margin-top:16px">' +
        '<h2 class="panel__title">' + ico('lock') + ' Tus datos</h2>' +
        '<p class="hint">Descarga una copia de tu información o elimina tu cuenta cuando quieras.</p>' +
        '<div class="form-actions"><button class="btn btn--line" type="button" data-action="export-data">Descargar mis datos</button><button class="btn btn--danger" type="button" data-action="delete-account">Eliminar mi cuenta</button></div>' +
      '</div>';
    } else {
      body = orders.length ? '<div class="orders">' + orders.map((o) => {
        const st = ML.STATUSES.find((s) => s.key === o.status) || ML.STATUSES[0];
        return '<a class="order-card" href="#/pedido/' + o.ref + '">' +
          '<div class="order-card__top"><span class="mono">' + o.ref + '</span><span class="status">' + st.label + '</span></div>' +
          '<div class="order-card__body">' +
            '<div class="order-card__thumbs">' + o.items.slice(0, 3).map((it) => '<img src="' + it.img + '" alt="">').join('') + '</div>' +
            '<div><strong>' + esc(o.items[0].title) + (o.items.length > 1 ? ' y ' + (o.items.length - 1) + ' más' : '') + '</strong><span class="muted">' + ML.dateLong(o.at) + ' · ' + usd(o.total) + ' · ' + bs(o.totalBs) + '</span></div>' +
          '</div>' + ico('arrow') +
        '</a>';
      }).join('') + '</div>' : '<div class="empty"><span class="empty__mark">' + ico('box') + '</span><h2>Todavía no hay pedidos</h2><p>Cuando compres algo, aquí verás el estado y el seguimiento.</p><a class="btn btn--primary" href="#/tienda">Explorar tienda</a></div>';
    }

    const html =
      '<div class="container page-pad">' +
        '<div class="account-head">' +
          '<span class="avatar avatar--lg">' + ML.initials(user.name) + '</span>' +
          '<div><p class="eyebrow">Mi cuenta</p><h1 class="account-name">' + esc(user.name) + '</h1><p class="account-mail">' + esc(user.email) + '</p></div>' +
          '<div class="account-head__actions">' +
            ((S.state.roles || []).indexOf('admin') > -1 ? '<a class="btn btn--primary btn--sm" href="#/admin">Panel</a>' : '') +
            '<button class="btn btn--line btn--sm" data-action="logout">Cerrar sesión</button>' +
          '</div>' +
        '</div>' +
        '<nav class="tabs">' +
          '<a class="tab' + (tab === 'pedidos' ? ' is-on' : '') + '" href="#/cuenta?tab=pedidos">Pedidos <span>' + orders.length + '</span></a>' +
          '<a class="tab' + (tab === 'favs' ? ' is-on' : '') + '" href="#/cuenta?tab=favs">Favoritos <span>' + favs.length + '</span></a>' +
          '<a class="tab' + (tab === 'dirs' ? ' is-on' : '') + '" href="#/cuenta?tab=dirs">Direcciones <span>' + ((ML.addresses || []).length) + '</span></a>' +
          '<a class="tab' + (tab === 'datos' ? ' is-on' : '') + '" href="#/cuenta?tab=datos">Datos</a>' +
        '</nav>' +
        body +
        (ML.SB && ML.SB.enabled
          ? '<p class="demo-note">' + ico('lock') + ' Cuenta protegida por Supabase. Tus pedidos y favoritos quedan guardados en tu perfil.</p>'
          : '<p class="demo-note">' + ico('lock') + ' Demo sin servidor: la cuenta vive en este navegador.</p>') +
      '</div>';

    return { title: 'Cuenta — Traevoo', html, cleanup: null };
  };

  /* =======================================================
     SOLICITAR UN PRODUCTO
     ======================================================= */
  V.request = function () {
    const html =
      '<div class="container page-pad">' +
        '<div class="request-grid">' +
          '<div class="request-copy">' +
            '<p class="eyebrow">Búsquedas especiales</p>' +
            '<h1 class="page-title">Solicitar un <em>producto</em></h1>' +
            '<p class="page-sub">¿Buscas algo que todavía no está en Traevoo? Cuéntanos qué necesitas.</p>' +
            '<p class="request-note">Leemos todas las solicitudes. Si el producto se puede conseguir a un precio que valga la pena, lo añadimos al catálogo y te escribimos primero a ti.</p>' +
            '<ul class="request-list"><li>' + ico('check') + 'Sin compromiso de compra</li><li>' + ico('check') + 'Respuesta por WhatsApp en 48 h</li><li>' + ico('check') + 'Tú decides si lo compras después</li></ul>' +
          '</div>' +
          '<form class="panel panel--form request-form" data-form="request">' +
            '<div class="field-grid">' +
              '<label class="field field--full"><span>Producto</span><input name="product" required placeholder="Ej. Auriculares Sony WH-1000XM5"></label>' +
              '<label class="field"><span>Marca</span><input name="brand" placeholder="Sony"></label>' +
              '<label class="field"><span>Modelo</span><input name="model" placeholder="WH-1000XM5"></label>' +
              '<label class="field"><span>Presupuesto aproximado (€)</span><input name="budget" type="number" min="1" step="1" placeholder="250"></label>' +
              '<label class="field"><span>Cantidad</span><input name="qty" type="number" min="1" step="1" value="1"></label>' +
              '<label class="field field--full"><span>Descripción</span><textarea name="description" rows="3" placeholder="Color, talla, condición que aceptarías, detalles que importen…"></textarea></label>' +
              '<label class="field field--full"><span>Enlace o referencia <em>(opcional)</em></span><input name="reference" placeholder="https://… o el nombre de la tienda donde lo viste"></label>' +
            '</div>' +
            '<button class="btn btn--primary btn--block" type="submit">Enviar solicitud ' + ico('arrow') + '</button>' +
            '<p class="hint">' + ico('lock') + ' Usamos estos datos solo para responderte. No creamos una cuenta ni te suscribimos a nada.</p>' +
          '</form>' +
        '</div>' +
        '<div class="request-done" id="requestDone" hidden>' +
          '<span class="order-hero__check">' + ico('check') + '</span>' +
          '<h2>Recibimos tu solicitud</h2>' +
          '<p>Te escribimos por WhatsApp si encontramos el producto. Mientras tanto, puedes seguir explorando el catálogo.</p>' +
          '<a class="btn btn--primary" href="#/tienda">Explorar tienda</a>' +
        '</div>' +
      '</div>';
    return { title: 'Solicitar un producto — Traevoo', html, cleanup: null };
  };

  /* =======================================================
     AYUDA
     ======================================================= */
  V.help = function () {
    const html =
      '<div class="container page-pad">' +
        '<div class="page-head"><p class="eyebrow">Estamos del otro lado</p><h1 class="page-title">Ayuda</h1><p class="page-sub">Cómo compramos, cómo entregamos y qué pasa si algo sale mal.</p></div>' +

        '<section class="help-block" id="soporte">' +
          '<h2 class="sub-title">Escríbenos</h2>' +
          '<p class="help-note">Cuéntanos qué pasó y te respondemos por correo. Si es por un pedido, pon el número y lo revisamos con el detalle a mano.</p>' +
          ((S.state.user || (ML.SB && ML.SB.session && ML.SB.session.user))
            ? '<form class="ticket-form" data-form="ticket">' +
                '<div class="ticket-grid">' +
                  '<label class="field"><span>Asunto</span><input name="subject" required placeholder="Ej: mi pedido llegó con un detalle"></label>' +
                  '<label class="field"><span>Pedido (opcional)</span><input name="order" placeholder="TRV-XXXXX"></label>' +
                '</div>' +
                '<label class="field field--full"><span>Mensaje</span><textarea name="message" rows="4" required placeholder="Cuéntanos con detalle"></textarea></label>' +
                '<button class="btn btn--primary" type="submit">Enviar a soporte</button>' +
              '</form>' +
              '<div id="myTickets"></div>'
            : '<div class="ticket-login"><p>Para abrir un ticket entra a tu cuenta. También puedes escribirnos a <a class="link-underline" href="mailto:hola@traevoo.com">hola@traevoo.com</a>.</p><a class="btn btn--line" href="#/cuenta">Entrar</a></div>') +
        '</section>' +

        '<section class="help-block" id="protocolos">' +
          '<h2 class="sub-title">Si algo sale mal</h2>' +
          '<div class="faq-wrap"><div class="faq-list">' +
            '<details open><summary>Se agotó después de que pagué<svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 5v14M5 12h14"/></svg></summary><div class="accordion__body"><p>Si al confirmar la compra con el proveedor la pieza ya no está, te avisamos el mismo día con dos opciones: un reemplazo equivalente (si lo autorizas) o la devolución del <strong>100%</strong> por el mismo medio de pago. Nada de créditos ni vales: devolución completa.</p></div></details>' +
            '<details><summary>Llegó con un defecto<svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 5v14M5 12h14"/></svg></summary><div class="accordion__body"><p>Revisamos cada pieza antes de enviarla, pero si algo falla: escríbenos dentro de las <strong>48 horas</strong> siguientes a la entrega con fotos o video del problema. Lo evaluamos y resolvemos con reemplazo o devolución del 100%. La garantía Traevoo cubre <strong>30 días</strong> por defectos de funcionamiento.</p></div></details>' +
            '<details><summary>Cómo se hace una reclamación<svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 5v14M5 12h14"/></svg></summary><div class="accordion__body"><p>1) Abre un ticket aquí o escríbenos por correo con tu número de pedido. 2) Adjunta fotos o video. 3) Te respondemos con la evaluación y la solución en un plazo de <strong>2 días hábiles</strong>. 4) Si la solución es devolución, se procesa completa por el mismo medio.</p></div></details>' +
            '<details><summary>Inspección antes de enviar<svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 5v14M5 12h14"/></svg></summary><div class="accordion__body"><p>Cada pedido pasa por revisión al llegar al país: se verifican modelo, estado, accesorios y funcionamiento básico. Si algo no coincide con lo publicado, no se envía: te avisamos y se resuelve antes de que salga a distribución.</p></div></details>' +
          '</div></div>' +
        '</section>' +

        '<section class="help-block" id="entregas">' +
          '<h2 class="sub-title">Entregas</h2>' +
          '<div class="deliv-grid">' +
            Object.keys(C.delivery).map((k) => {
              const d = C.delivery[k];
              return '<article class="deliv-card' + (d.disabled ? ' is-off' : '') + '">' +
                '<span class="deliv-card__ic">' + ico(d.icon) + '</span>' +
                '<h3>' + d.label + '</h3>' +
                '<p class="deliv-card__days">' + d.days + '</p>' +
                '<p>' + d.note + '</p>' +
                '<span class="deliv-card__price">' + (d.price ? usd(d.price) : '—') + (d.disabled ? ' · Próximamente' : '') + '</span>' +
              '</article>';
            }).join('') +
          '</div>' +
          '<p class="help-note">Los plazos se cuentan desde que confirmamos el pago y la disponibilidad. Express incluye seguimiento y entrega prioritaria; Smart es más económico y más pausado.</p>' +
        '</section>' +

        '<section class="help-block" id="pagos">' +
          '<h2 class="sub-title">Formas de pago</h2>' +
          '<div class="pay-grid">' +
            '<div class="pay-card"><h3>Pago Móvil o transferencia</h3><p>En bolívares, a la tasa BCV publicada el día del pedido. Te damos los datos al confirmar y verificamos el comprobante.</p></div>' +
            '<div class="pay-card"><h3>Binance · USDT</h3><p>Te damos el ID y el correo de la cuenta. Si pagas en divisas aplica el descuento del día.</p></div>' +
          '</div>' +
          '<p class="help-note">El total se calcula con la tasa del día y queda bloqueado 20 minutos mientras completas el pago. Si la tasa cambia después, tu precio no cambia.</p>' +
        '</section>' +

        '<section class="help-block" id="faq">' +
          '<h2 class="sub-title">Preguntas frecuentes</h2>' + faqList(FAQ) +
        '</section>' +

        '<section class="help-block">' +
          '<h2 class="sub-title">Contacto</h2>' +
          '<div class="contact-grid">' +
            '<a class="contact" href="' + ML.wa('Hola Traevoo, necesito ayuda.') + '" data-action="whatsapp" data-msg="Hola Traevoo, necesito ayuda."><span class="contact__ic">' + ico('whatsapp') + '</span><strong>WhatsApp</strong><span>Lun–Sáb · 9:00 a 18:00</span><small>Respuesta media: 12 min</small></a>' +
            '<a class="contact" href="mailto:' + C.email + '"><span class="contact__ic">' + ico('mail') + '</span><strong>Correo</strong><span>' + C.email + '</span><small>Para facturas y reclamos</small></a>' +
            '<a class="contact" href="#/pedidos"><span class="contact__ic">' + ico('box') + '</span><strong>Mis pedidos</strong><span>Estado y seguimiento</span><small>Sin depender de WhatsApp</small></a>' +
          '</div>' +
        '</section>' +
      '</div>';
    return { title: 'Ayuda — Traevoo', html, cleanup: null };
  };

  /* =======================================================
     LEGAL
     ======================================================= */
  V.legal = function () {
    const html =
      '<div class="container page-pad legal">' +
        '<div class="page-head"><p class="eyebrow">La letra que sí importa</p><h1 class="page-title">Legal</h1><p class="page-sub">Versión demo, escrita en claro. Antes de operar, un abogado venezolano debe revisar estos textos.</p></div>' +
        '<section id="terminos"><h2>1. Términos y condiciones</h2><p>Traevoo es una tienda independiente. Vendemos productos al consumidor final y actuamos como vendedor frente a ti: no somos un servicio de reenvío ni de intermediación de compras.</p><p>Los precios se publican en dólares (US$) y se cobran en bolívares a la tasa indicada al momento del pedido. La tasa queda bloqueada por 15 minutos; si el pago no se completa en ese lapso, el monto se recalcula.</p><p>Parte del catálogo se adquiere a proveedores internacionales una vez confirmado el pedido. Eso significa que la disponibilidad se confirma antes de procesar el pago y que los plazos de entrega dependen del servicio elegido.</p></section>' +
        '<section id="productos"><h2>2. Condición y disponibilidad</h2><p>Cada ficha indica la condición real del producto: nuevo, nuevo con caja abierta, como nuevo, reacondicionado o usado en buen estado. Las fotografías son representativas; si necesitas imágenes de la pieza exacta, solicítalas antes de comprar.</p><p>Los estados de disponibilidad son: entrega inmediata (solo con inventario local), disponibilidad limitada, disponible bajo pedido y temporalmente agotado. No inventamos unidades ni urgencias.</p></section>' +
        '<section id="garantia"><h2>3. Garantía, devoluciones y cancelaciones</h2>' +
          '<p><strong>Garantía:</strong> 30 días por defectos de funcionamiento desde la entrega. Cubre fallas de fábrica, no daños por uso, golpes o humedad.</p>' +
          '<p><strong>Devolución por defecto:</strong> tienes 48 horas desde la entrega para reportarlo con fotos o video. Evaluamos y resolvemos con reemplazo o devolución del 100% por el mismo medio de pago.</p>' +
          '<p><strong>Sin devolución por arrepentimiento:</strong> no aceptamos devoluciones por cambio de opinión. Cada equipo se prueba y se revisa antes de entregarse, y la condición exacta está publicada en la ficha. Solo se atienden fallas de fábrica o defectos de funcionamiento.</p>' +
          '<p><strong>Cancelación:</strong> puedes cancelar sin costo mientras el pedido no haya sido comprado al proveedor. Si ya se compró, se aplica la política de devolución.</p>' +
          '<p><strong>Agotado después del pago:</strong> si la pieza no está disponible al confirmar la compra, se devuelve el 100% o se ofrece un reemplazo equivalente que debes autorizar.</p>' +
        '</section>' +

        '<section id="identidad"><h2>4. Identidad y contacto</h2>' +
          '<p>Traevoo es una tienda independiente operada en Venezuela por <strong>Jose Gregorio Duarte Navarro</strong>, cédula <strong>32155806</strong>, RIF <strong>J-321558069</strong>.</p>' +
          '<p>Domicilio fiscal: San Cristóbal, estado Táchira, Venezuela.</p>' +
          '<p>Contacto: <a class="link-underline" href="mailto:hola@traevoo.com">hola@traevoo.com</a>. Reclamos y soporte: desde <a class="link-underline" href="#/ayuda">el centro de ayuda</a>, con número de ticket.</p>' +
          
        '</section>' +

        '<section id="privacidad"><h2>5. Privacidad</h2><p>Guardamos nombre, correo, teléfono y dirección para procesar y entregar tu pedido, y nada más. No vendemos datos a terceros. Los datos de pago no se almacenan: se coordinan por WhatsApp y se verifican manualmente.</p><p>Puedes pedir la eliminación de tu cuenta escribiendo a ' + C.email + '. En esta demo, los datos viven únicamente en tu navegador.</p></section>' +
        '<section id="devoluciones"><h2>4. Devoluciones y garantía</h2><p>Tienes 48 horas desde la entrega para reportar que el producto no coincide con lo publicado o llegó dañado, con fotos. Lo resolvemos con reembolso o reemplazo según disponibilidad.</p><p>Todos los productos tienen garantía Traevoo de 30 días por defectos de funcionamiento, además de la garantía del fabricante cuando aplique. Las piezas reacondicionadas indican su propio plazo en la ficha.</p><p>No aplican devoluciones por cambio de opinión en piezas únicas ya adquiridas al proveedor, salvo que la ley aplicable o la política del fabricante lo exijan.</p></section>' +
        '<section><h2>5. Contacto</h2><p>' + C.email + ' · ' + C.city + '.</p></section>' +
        '<p class="muted legal__foot">Última actualización: diciembre de 2026 · Documento de demostración.</p>' +
      '</div>';
    return { title: 'Legal — Traevoo', html, cleanup: null };
  };

  /* =======================================================
     PANEL INTERNO
     ======================================================= */
  V.admin = function () {
    const all = S.all();
    const extra = S.state.extra || [];
    const reqs = S.state.requests || [];
    const sold = all.filter((p) => !S.isAvailable(p)).length;
    const margins = all.map((p) => (p.cost ? (p.price - p.cost) / p.price : 0));
    const avgMargin = margins.length ? margins.reduce((a, b) => a + b, 0) / margins.length : 0;

    const html =
      '<div class="container page-pad">' +
        '<div class="page-head page-head--tight">' +
          '<p class="eyebrow">Acceso interno · no enlazado en el menú</p>' +
          '<h1 class="page-title">Panel de <em>operación</em></h1>' +
          '<p class="page-sub">Catálogo, costos, márgenes y solicitudes. En producción esto va detrás de autenticación con rol de administrador.</p>' +
        '</div>' +

        '<div class="stat-row">' +
          '<div class="stat"><span>Productos</span><strong>' + all.length + '</strong><small>' + (all.length - sold) + ' activos · ' + sold + ' agotados</small></div>' +
          '<div class="stat"><span>Margen medio</span><strong>' + Math.round(avgMargin * 100) + '%</strong><small>sobre precio de venta</small></div>' +
          '<div class="stat"><span>Solicitudes</span><strong>' + reqs.length + '</strong><small>sin responder: ' + reqs.filter((r) => r.status === 'nueva').length + '</small></div>' +
          '<div class="stat"><span>Tasa aplicada</span><strong>' + rate(F.applied) + '</strong><small>Bs por dólar</small></div>' +
        '</div>' +

        '<div class="admin-grid">' +
          '<form class="panel panel--form" data-form="admin">' +
            '<input type="hidden" name="editing" value="">' +
            '<h2 class="panel__title" id="admTitle">' + ico('plus') + ' Nuevo producto</h2>' +
            '<div class="ebay-import">' +
              '<label class="field field--full"><span>Importar de eBay</span>' +
                '<div class="ebay-import__row">' +
                  '<input id="ebayUrl" placeholder="https://www.ebay.com/itm/123456789012" autocomplete="off">' +
                  '<button class="btn btn--line btn--sm" type="button" data-action="ebay-import">Importar</button>' +
                '</div>' +
              '</label>' +
              '<p class="hint" id="ebayMsg" hidden></p>' +
            '</div>' +
            '<div class="field-grid">' +
              '<label class="field field--full"><span>Nombre del producto</span><input name="title" required placeholder="WH-1000XM5"></label>' +
              '<label class="field"><span>Marca</span><input name="brand" required placeholder="Sony"></label>' +
              '<label class="field"><span>Categoría</span><select name="cat">' + ML.CATS.map((c) => '<option>' + c + '</option>').join('') + '</select></label>' +
              '<label class="field"><span>Subcategoría</span><select name="subcat"><option value="">—</option>' +
                ML.CATS.map((c) => (ML.SUBS[c] || []).map((x) => '<option value="' + x + '">' + c + ' · ' + x + '</option>').join('')).join('') +
              '</select></label>' +
              '<label class="field"><span>Condición</span><select name="cond"><option>Nuevo — sellado</option><option>Nuevo — caja abierta</option><option>Como nuevo — sin uso</option><option>Reacondicionado oficial</option><option>Usado — excelente estado</option><option>Usado — buen estado</option></select></label>' +
              '<label class="field"><span>Disponibilidad</span><select name="availability">' + Object.keys(AVAIL).map((k) => '<option value="' + k + '"' + (k === 'bajo-pedido' ? ' selected' : '') + '>' + AVAIL[k].label + '</option>').join('') + '</select></label>' +
              '<label class="field"><span>Precio de origen (US$)</span><input name="origin" id="admOrigin" type="number" min="0" step="0.01" placeholder="139"></label>' +
              '<label class="field"><span>Envío interno USA (US$)</span><input name="shipCost" id="admShip" type="number" min="0" step="0.01" value="0"></label>' +
              '<label class="field"><span>Peso real (lb)</span><input name="weight" id="admWeight" type="number" min="0" step="0.1" value="1"></label>' +
              '<label class="field"><span>Dimensiones (pulg)</span><div class="dims"><input name="dimL" id="admDimL" type="number" min="0" step="0.1" placeholder="L"><input name="dimW" id="admDimW" type="number" min="0" step="0.1" placeholder="A"><input name="dimH" id="admDimH" type="number" min="0" step="0.1" placeholder="H"></div></label>' +
              '<label class="field"><span>Costo de adquisición (US$)</span><input name="cost" id="admCost" type="number" min="1" step="0.01" required placeholder="100"></label>' +
              '<label class="field"><span>Margen (%)</span><input name="margin" id="admMargin" type="number" min="0" max="80" step="1" value="10"></label>' +
              '<label class="field field--full"><span>Precio de venta calculado</span><div class="calc-field"><strong id="admPrice">US$ 0</strong><small id="admProfit">—</small></div></label>' +
              '<div class="field field--full"><div class="cost-break" id="costBreak" hidden></div></div>' +
              '<label class="field field--full"><span>Descripción corta</span><input name="sub" placeholder="Audífonos con cancelación de ruido"></label>' +
              '<input type="hidden" name="img" id="admImg" value="">' +
              '<input type="hidden" name="images" id="admImages" value="[]">' +
              '<div class="field field--full"><span>Variantes (color, talla, capacidad…)</span>' +
                '<div class="variants" id="admVariants"></div>' +
                '<button class="btn btn--line btn--sm" type="button" data-action="variant-add">Agregar variante</button>' +
                '<small class="hint">Son alternativas, no se suman. La ficha muestra el precio de la más barata disponible.</small>' +
                '<input type="hidden" name="variants" id="admVariantsJson" value="[]">' +
              '</div>' +
              '<div class="field field--full"><span>Fotos del producto</span>' +
                '<div class="img-manager">' +
                  '<div class="img-manager__grid" id="admGallery"></div>' +
                  '<div class="img-manager__add">' +
                    '<input id="admImgUrl" placeholder="Pega una URL de foto y pulsa Agregar" autocomplete="off">' +
                    '<button class="btn btn--line btn--sm" type="button" data-action="adm-img-add">Agregar</button>' +
                    '<label class="btn btn--line btn--sm img-manager__file">Subir<input type="file" accept="image/*" multiple id="admFile" hidden></label>' +
                  '</div>' +
                  '<small class="hint" id="admImgStatus">La primera es la principal. Puedes reordenar, quitar o pegar otra URL.</small>' +
                '</div>' +
              '</div>' +
              '<div class="field field--full"><span>Enlaces de proveedor</span>' +
                '<div class="sup-links">' +
                  '<input name="sup1" placeholder="Proveedor 1 · link del artículo">' +
                  '<input name="sup2" placeholder="Respaldo 2 · mismo artículo y variante">' +
                  '<input name="sup3" placeholder="Respaldo 3 · mismo artículo y variante">' +
                '</div>' +
                '<small class="hint" id="supStatus">Los respaldos solo se usan si son la misma variante.</small>' +
              '</div>' +
              '<label class="field field--full"><span>Especificaciones (una por línea)</span><textarea name="specs" rows="3" placeholder="Batería 30 h&#10;Bluetooth 5.3"></textarea></label>' +
              '<label class="field field--full"><span>Ficha técnica (Clave: valor por línea)</span><textarea name="details" rows="4" placeholder="Batería: 89%&#10;Desbloqueo: Libre de fábrica&#10;IMEI: 35…&#10;Red: 5G"></textarea><small class="hint">En celulares: batería, desbloqueo, IMEI y red.</small></label>' +
            '</div>' +
            '<div class="ship-checks"><span class="eyebrow">Control de proveedor</span>' +
              '<label class="check-line"><input type="checkbox" name="verified"> Verificado manualmente (link y precio revisados)</label>' +
            '</div>' +
            '<div class="ship-checks"><span class="eyebrow">Entregas disponibles</span>' +
              '<label class="check-line"><input type="checkbox" name="express" checked> Traevoo Express</label>' +
              '<label class="check-line"><input type="checkbox" name="smart" checked> Traevoo Smart</label>' +
            '</div>' +
            '<button class="btn btn--primary btn--block" type="submit">Guardar producto ' + ico('arrow') + '</button>' +
          '</form>' +

          '<div>' +
            '<div class="panel">' +
              '<h2 class="panel__title">' + ico('tag') + ' Márgenes por categoría</h2>' +
              '<form data-form="margins">' +
                '<div class="margin-grid">' +
                  ML.CATS.map(function (c) {
                    const m = (ML.margins && ML.margins[c] !== undefined) ? ML.margins[c] : 10;
                    return '<label class="field"><span>' + c + '</span><input name="m_' + encodeURIComponent(c) + '" type="number" min="0" max="90" step="1" value="' + m + '"></label>';
                  }).join('') +
                '</div>' +
                '<button class="btn btn--primary btn--block" type="submit" style="margin-top:12px">Guardar márgenes</button>' +
              '</form>' +
            '</div>' +

            '<div class="panel panel--wide">' +
              '<h2 class="panel__title">' + ico('box') + ' Resumen</h2>' +
              '<div class="stats-grid" id="admStats"><span class="hint">Cargando…</span></div>' +
              '<button class="btn btn--line btn--sm" type="button" data-action="export-orders" style="margin-top:12px">Exportar pedidos (CSV)</button>' +
            '</div>' +

            '<div class="panel panel--wide">' +
              '<h2 class="panel__title">' + ico('search') + ' Solicitudes</h2>' +
              '<div id="admRequests"><span class="hint">Cargando…</span></div>' +
            '</div>' +

            '<div class="panel panel--wide">' +
              '<h2 class="panel__title">' + ico('user') + ' Usuarios y roles</h2>' +
              '<div id="admUsers"><span class="hint">Cargando…</span></div>' +
            '</div>' +

            '<div class="panel panel--wide">' +
              '<h2 class="panel__title">' + ico('lock') + ' Auditoría</h2>' +
              '<div id="admAudit"><span class="hint">Cargando…</span></div>' +
            '</div>' +

            '<div class="panel panel--wide">' +
              '<h2 class="panel__title">' + ico('whatsapp') + ' Soporte</h2>' +
              '<div id="admTickets"><span class="hint">Cargando tickets…</span></div>' +
            '</div>' +

            '<div class="panel panel--wide">' +
              '<h2 class="panel__title">' + ico('box') + ' Pedidos</h2>' +
              '<div id="admOrders"><span class="hint">Cargando pedidos…</span></div>' +
            '</div>' +

            '<div class="panel">' +
              '<h2 class="panel__title">' + ico('bolt') + ' SmartCart</h2>' +
              '<form data-form="smart">' +
                '<div class="margin-grid">' +
                  (ML.SMART ? ML.SMART.cfg.tiers : []).slice(0, 3).map(function (t, i) {
                    return '<label class="field"><span>Desde US$</span><input name="t' + i + 'min" type="number" min="0" step="10" value="' + t.min + '"></label>' +
                           '<label class="field"><span>Descuento %</span><input name="t' + i + 'off" type="number" min="0" max="30" step="1" value="' + t.off + '"></label>';
                  }).join('') +
                '</div>' +
                '<button class="btn btn--primary btn--block" type="submit" style="margin-top:12px">Guardar niveles</button>' +
              '</form>' +
              '<div class="smart-stats" id="smartStats">' + (ML.smartStatsHtml || '<span class="hint">Cargando métricas…</span>') + '</div>' +
            '</div>' +

            '<div class="panel">' +
              '<h2 class="panel__title">' + ico('box') + ' Catálogo</h2>' +
              '<div class="admin-list">' + all.slice().sort((a, b) => String(b.added || '').localeCompare(String(a.added || ''))).map((p) => {
                const m = p.cost ? Math.round(((p.price - p.cost) / p.price) * 100) : null;
                return '<div class="admin-row">' +
                  '<img src="' + p.img + '" alt="">' +
                  '<span class="admin-row__main"><strong>' + esc(p.brand + ' ' + p.title) + '</strong><small>' + p.cat + ' · ' + usd(p.price) + (m !== null ? ' · margen ' + m + '%' : '') + ' · ' + SHORT[p.availability] + '</small></span>' +
                  '<a class="btn-icon" href="#/p/' + p.slug + '" aria-label="Ver">' + ico('upRight') + '</a>' +
                  '<button class="btn-icon" data-action="adm-edit" data-id="' + p.id + '" aria-label="Editar">' + ico('pencil') + '</button>' +
                  '<button class="btn-icon" data-action="admin-del" data-id="' + p.id + '" aria-label="Eliminar">' + ico('trash') + '</button>' +
                '</div>';
              }).join('') + '</div>' +
              '<div class="admin-export">' +
                '<button class="btn btn--line btn--block" data-action="export-catalog">Descargar catálogo (JSON)</button>' +
                '<button class="btn btn--line btn--block" data-action="copy-snippet">Copiar para data.js</button>' +
              '</div>' +
            '</div>' +

            '<div class="panel">' +
              '<h2 class="panel__title">' + ico('mail') + ' Solicitudes</h2>' +
              (reqs.length ? '<div class="admin-list">' + reqs.map((r) =>
                '<div class="admin-row admin-row--req"><span class="admin-row__main"><strong>' + esc(r.product) + '</strong><small>' + esc(r.brand || '') + (r.model ? ' · ' + esc(r.model) : '') + ' · presupuesto ' + (r.budget ? '€' + esc(r.budget) : '—') + ' · ' + ML.dateLong(r.at) + '</small><small class="muted">' + esc(r.description || '') + '</small></span><button class="btn-icon" data-action="admin-req-del" data-id="' + r.id + '" aria-label="Eliminar">' + ico('trash') + '</button></div>').join('') + '</div>'
                : '<p class="muted">Sin solicitudes aún.</p>') +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="panel panel--note">' +
          '<h2 class="panel__title">' + ico('lock') + ' Cómo debe funcionar en producción</h2>' +
          '<ol class="num-list">' +
            '<li><strong>Autenticación y rol.</strong> Este panel no puede ser público: Supabase Auth + una tabla de roles que solo permita lectura al administrador.</li>' +
            '<li><strong>Costos fuera del front.</strong> El costo de adquisición y el margen no deben viajar al navegador. Guárdalos en una tabla protegida y calcula el precio en el servidor.</li>' +
            '<li><strong>Sincronización.</strong> Los enlaces de proveedor se validan con las APIs autorizadas; si el producto desaparece, se marca agotado conservando la ficha.</li>' +
            '<li><strong>Disponibilidad honesta.</strong> Solo marca «entrega inmediata» cuando haya inventario físico en Venezuela.</li>' +
          '</ol>' +
        '</div>' +
      '</div>';

    function mount() {
      const cost = document.getElementById('admCost');
      const margin = document.getElementById('admMargin');
      const priceOut = document.getElementById('admPrice');
      const profitOut = document.getElementById('admProfit');
      const file = document.getElementById('admFile');
      if (!cost || !margin) return;

      const calc = () => {
        const c = Number(cost.value) || 0;
        const m = Number(margin.value) || 0;
        const price = c * (1 + m / 100);
        priceOut.textContent = usd(price);
        profitOut.textContent = c ? 'Margen bruto ' + usd(price - c) + ' por unidad' : '—';
      };
      cost.addEventListener('input', calc);
      margin.addEventListener('input', calc);
      calc();

      if (file) {
        file.addEventListener('change', function () {
          const f = file.files && file.files[0];
          if (!f) return;
          const img = new Image();
          const reader = new FileReader();
          reader.onload = function () {
            img.onload = function () {
              const canvas = document.createElement('canvas');
              const scale = Math.min(1, 900 / Math.max(img.width, img.height));
              canvas.width = img.width * scale;
              canvas.height = img.height * scale;
              canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
              document.getElementById('admImg').value = canvas.toDataURL('image/jpeg', 0.82);
              ML.toast('Foto lista para guardar', 'ok');
            };
            img.src = reader.result;
          };
          reader.readAsDataURL(f);
        });
      }
    }

    return { title: 'Panel — Traevoo', html, mount, cleanup: null };
  };


  /* =======================================================
     ACCESO RESTRINGIDO
     ======================================================= */
  V.denied = function () {
    return {
      title: 'Acceso restringido — Traevoo',
      html: '<div class="container page-pad"><div class="empty"><span class="empty__mark">' + ico('lock') + '</span><h1>Acceso restringido</h1><p>Esta sección es solo para administradores. Si necesitas entrar, pide que activen tu rol.</p><a class="btn btn--primary" href="#/">Volver al inicio</a></div></div>',
      cleanup: null
    };
  };

  ML.Views = V;
})();
