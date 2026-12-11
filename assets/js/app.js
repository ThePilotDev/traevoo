/* =========================================================
   TRAEVOO — router, acciones y chrome
   ========================================================= */
(function () {
  const S = ML.Store;
  const F = ML.FX;
  const C = ML.CONFIG;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));

  const app = $('#app');
  let current = { cleanup: null };

  /* ---------- rutas ---------- */
  function parse() {
    let raw = location.hash.replace(/^#/, '');
    if (!raw) raw = '/';
    const qi = raw.indexOf('?');
    const qs = qi > -1 ? raw.slice(qi + 1) : '';
    let path = qi > -1 ? raw.slice(0, qi) : raw;
    const q = {};
    new URLSearchParams(qs).forEach((v, k) => { q[k] = v; });
    return { path: path, q: q };
  }

  function resolve(path, q) {
    const V = ML.Views;
    if (path === '/' || path === '') return V.home(q);
    if (path === '/tienda') return V.shop(q, null);
    if (path === '/novedades') return V.shop(q, 'nuevo');
    if (path === '/ofertas') return V.shop(q, 'ofertas');
    if (path === '/categorias') return V.categories(q);
    if (path.indexOf('/c/') === 0) { q.id = path.slice(3); return V.collection(q); }
    if (path.indexOf('/p/') === 0) { q.slug = path.slice(3); return V.product(q); }
    if (path === '/carrito') return V.cart(q);
    if (path === '/checkout') return V.checkout(q);
    if (path.indexOf('/pedido') === 0) { q.ref = path.split('/')[2] || q.ref; return V.order(q); }
    if (path === '/pedidos') return V.orders(q);
    if (path === '/cuenta') return V.account(q);
    if (path === '/solicitar') return V.request(q);
    if (path === '/ayuda') return V.help(q);
    if (path.indexOf('/legal') === 0) return V.legal(q);
    if (path === '/admin') return V.admin(q);
    return {
      title: 'No encontrado — Traevoo',
      html: '<div class="container page-pad"><div class="empty empty--big"><span class="empty__mark">' + ML.icon('search') + '</span><h1>Esta página no existe</h1><p>Pero la tienda sí. Pasa por ahí.</p><a class="btn btn--primary" href="#/">Volver al inicio</a></div></div>',
      cleanup: null
    };
  }

  function render() {
    if (current && current.cleanup) { try { current.cleanup(); } catch (e) {} }
    const { path, q } = parse();
    const anchor = path.indexOf('#') > -1 ? path.split('#')[1] : null;
    const cleanPath = path.split('#')[0];
    const view = resolve(cleanPath, q);
    app.innerHTML = view.html;
    document.title = view.title || 'Traevoo';
    if (view.mount) {
      const c = view.mount();
      current = { cleanup: typeof c === 'function' ? c : view.cleanup };
    } else {
      current = { cleanup: view.cleanup };
    }
    updateChrome(cleanPath);
    if (anchor) {
      const el = document.getElementById(anchor);
      if (el) { setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); return; }
    }
    window.scrollTo(0, 0);
  }

  /* ---------- chrome ---------- */
  function updateChrome(path) {
    const count = S.cartCount();
    const badge = $('#cartCount');
    if (badge) { badge.textContent = count; badge.hidden = count === 0; }
    const dot = $('#accountDot');
    if (dot) dot.hidden = !S.state.user;

    const p = path || parse().path;
    const isShop = p === '/tienda' || p === '/p' || p.indexOf('/p/') === 0 || p.indexOf('/c/') === 0;
    $$('.nav-links a').forEach((a) => {
      const key = a.getAttribute('data-nav');
      const on =
        (key === 'inicio' && (p === '/' || p === '')) ||
        (key === 'tienda' && (p === '/tienda' || isShop)) ||
        (key === 'novedades' && p === '/novedades') ||
        (key === 'ofertas' && p === '/ofertas') ||
        (key === 'categorias' && p === '/categorias') ||
        (key === 'ayuda' && p === '/ayuda');
      a.classList.toggle('is-on', on);
    });

    const tabKey =
      p === '/' || p === '' ? 'inicio'
        : p === '/cuenta' && parse().q.tab === 'favs' ? 'favs'
          : p === '/cuenta' || p === '/carrito' || p === '/checkout' ? 'cuenta'
            : p === '/pedidos' || p.indexOf('/pedido') === 0 ? 'pedidos'
              : p === '/tienda' || p.indexOf('/p/') === 0 || p.indexOf('/c/') === 0 || p === '/novedades' || p === '/ofertas' || p === '/categorias' ? 'explorar'
                : '';
    $$('.tabbar a').forEach((a) => a.classList.toggle('is-on', a.getAttribute('data-tab') === tabKey));

    const fr = $('#footRate');
    if (fr) {
      fr.innerHTML = '<span>Tasa BCV</span><strong>' + ML.fmtRate(F.applied) + ' Bs/€</strong>' +
        '<span>Oficial ' + ML.fmtRate(F.base) + ' + ' + Math.round(C.fx.spread * 100) + '%</span>' +
        '<span>' + (F.rate && F.rate.stale ? 'tasa guardada' : 'actualizada ' + ML.dateLong(F.rate ? F.rate.at : Date.now())) + '</span>';
    }
  }

  /* ---------- modales ---------- */
  function brandMark() {
    return '<svg viewBox="6 9 20 16.2" aria-hidden="true"><path d="M9 9H23A3 3 0 0 1 26 12A3 3 0 0 1 23 15H9A3 3 0 0 1 6 12A3 3 0 0 1 9 9Z" fill="currentColor"/><path d="M13.2 9H18.8V22.4A2.8 2.8 0 0 1 13.2 22.4Z" fill="currentColor"/><path d="M21 9H23A3 3 0 0 1 26 12A3 3 0 0 1 23 15H21Z" fill="#5B79E6"/></svg>';
  }

  function openAuth(tab) {
    const active = tab === 'register' ? 'register' : 'login';
    ML.openModal(
      '<div class="auth-modal">' +
        '<button class="modal__x" data-action="close-modal" aria-label="Cerrar">' + ML.icon('x') + '</button>' +
        '<div class="auth-modal__brand"><span class="logo__mark-sm">' + brandMark() + '</span><span>traevoo</span></div>' +
        '<h2 class="auth-modal__title">' + (active === 'register' ? 'Crea tu cuenta' : 'Bienvenido de vuelta') + '</h2>' +
        '<p class="auth-modal__sub">Para seguir tus pedidos y guardar lo que te gusta.</p>' +
        '<div class="auth-tabs"><button class="auth-tab' + (active === 'login' ? ' is-on' : '') + '" data-action="auth-tab" data-tab="login">Entrar</button><button class="auth-tab' + (active === 'register' ? ' is-on' : '') + '" data-action="auth-tab" data-tab="register">Crear cuenta</button></div>' +
        '<div class="auth-panel" data-panel="login"' + (active === 'login' ? '' : ' hidden') + '>' +
          '<form data-form="auth" data-mode="login">' +
            '<label class="field"><span>Correo</span><input type="email" name="email" required placeholder="tu@correo.com" autocomplete="email"></label>' +
            '<label class="field"><span>Contraseña</span><input type="password" name="pass" required minlength="6" placeholder="Mínimo 6 caracteres" autocomplete="current-password"></label>' +
            '<button class="btn btn--primary btn--block" type="submit">Entrar ' + ML.icon('arrow') + '</button>' +
          '</form>' +
        '</div>' +
        '<div class="auth-panel" data-panel="register"' + (active === 'register' ? '' : ' hidden') + '>' +
          '<form data-form="auth" data-mode="register">' +
            '<label class="field"><span>Nombre</span><input name="name" required placeholder="María Rodríguez" autocomplete="name"></label>' +
            '<label class="field"><span>Correo</span><input type="email" name="email" required placeholder="tu@correo.com" autocomplete="email"></label>' +
            '<label class="field"><span>Contraseña</span><input type="password" name="pass" required minlength="6" placeholder="Mínimo 6 caracteres" autocomplete="new-password"></label>' +
            '<button class="btn btn--primary btn--block" type="submit">Crear cuenta ' + ML.icon('arrow') + '</button>' +
          '</form>' +
        '</div>' +
        '<div class="auth-or"><span>o</span></div>' +
        '<button class="btn btn--google btn--block" data-action="google">' + googleG() + ' Continuar con Google</button>' +
        '<p class="auth-demo">' + ML.icon('lock') + (ML.SB && ML.SB.enabled
          ? ' Tu cuenta se guarda en Supabase. Google abre el OAuth real y tu contraseña nunca pasa por Traevoo.'
          : ' Demo sin servidor: la cuenta y los pedidos se guardan en este navegador.') + '</p>' +
      '</div>',
      { label: 'Cuenta', cls: 'modal--auth' }
    );
  }

  function googleG() {
    return '<svg viewBox="0 0 24 24" class="g" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.4Z"/><path fill="#34A853" d="M12 22c2.7 0 4.9-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9l3.3-2.5Z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.5L6.4 10C7.2 7.7 9.4 5.9 12 5.9Z"/></svg>';
  }

  function openGoogle() {
    ML.openModal(
      '<div class="gmodal">' +
        '<button class="modal__x" data-action="close-modal" aria-label="Cerrar">' + ML.icon('x') + '</button>' +
        '<div class="gmodal__head">' + googleG() + '<span>Acceder con Google</span><em>Vista previa</em></div>' +
        '<p class="gmodal__sub">Elige una cuenta para continuar en <strong>traevoo.com</strong></p>' +
        '<button class="gaccount" data-action="google-choice" data-email="demo@gmail.com" data-name="Cuenta demo"><span class="avatar">CD</span><span><strong>Cuenta demo</strong><small>demo@gmail.com</small></span>' + ML.icon('arrow') + '</button>' +
        '<button class="gaccount" data-action="google-choice" data-email="jose@gmail.com" data-name="José"><span class="avatar avatar--alt">J</span><span><strong>José</strong><small>jose@gmail.com</small></span>' + ML.icon('arrow') + '</button>' +
        '<p class="auth-demo">' + ML.icon('lock') + ' Esta pantalla simula el flujo de Google. En producción es un redirect de OAuth: no vemos tu contraseña.</p>' +
      '</div>',
      { label: 'Google', cls: 'modal--google' }
    );
  }

  function openSearch() {
    ML.openModal(
      '<div class="search-modal">' +
        '<button class="modal__x" data-action="close-modal" aria-label="Cerrar">' + ML.icon('x') + '</button>' +
        '<span class="eyebrow">Buscar en Traevoo</span>' +
        '<div class="search-modal__field">' + ML.icon('search') + '<input id="searchInput" type="search" placeholder="Producto, marca o categoría…" autocomplete="off"></div>' +
        '<div class="search-results" id="searchResults"></div>' +
      '</div>',
      {
        label: 'Buscar', cls: 'modal--search',
        onMount: function () {
          const input = $('#searchInput');
          const box = $('#searchResults');
          const paint = () => {
            const v = input.value.trim();
            if (!v) {
              box.innerHTML = '<p class="search-empty">Escribe para ver piezas del catálogo.</p>';
              return;
            }
            const hits = S.all().filter((p) => (p.brand + ' ' + p.title + ' ' + p.sub + ' ' + p.cat).toLowerCase().indexOf(v.toLowerCase()) > -1).slice(0, 5);
            box.innerHTML = hits.length
              ? hits.map((p) => '<a class="search-hit" href="#/p/' + p.slug + '" data-close><img src="' + p.img + '" alt=""><span><strong>' + ML.esc(p.brand + ' ' + p.title) + '</strong><small>' + p.cat + ' · ' + ML.fmtEUR(p.price) + '</small></span>' + ML.icon('arrow') + '</a>').join('')
              : '<p class="search-empty">Nada con “' + ML.esc(v) + '”. <a class="link-underline" href="#/solicitar" data-close>Pídelo aquí</a> y lo buscamos.</p>';
          };
          input.addEventListener('input', paint);
          input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
              e.preventDefault();
              const v = input.value.trim();
              location.hash = '#/tienda?q=' + encodeURIComponent(v);
              ML.closeModal();
            }
          });
          paint();
          setTimeout(() => input.focus(), 30);
        }
      }
    );
  }

  /* ---------- acciones ---------- */
  document.addEventListener('click', function (e) {
    const closer = e.target.closest('[data-close]');
    if (closer) { setTimeout(() => ML.closeModal(), 10); }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.getAttribute('data-action');
    const id = el.getAttribute('data-id');

    if (a === 'whatsapp') {
      e.preventDefault();
      window.open(ML.wa(el.getAttribute('data-msg') || 'Hola Traevoo.'), '_blank', 'noopener');
      return;
    }
    if (a === 'add') {
      e.preventDefault();
      const qtyEl = el.getAttribute('data-qty-target') ? document.getElementById(el.getAttribute('data-qty-target')) : null;
      const qty = qtyEl ? Math.max(1, parseInt(qtyEl.textContent, 10) || 1) : 1;
      if (S.add(id, qty)) {
        ML.toast('Añadido al carrito', 'ok');
        const btn = $('.cart-btn');
        if (btn) { btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump'); }
      } else {
        ML.toast('Ese producto está agotado', 'err');
      }
      return;
    }
    if (a === 'buy-now') {
      e.preventDefault();
      if (S.add(id, 1)) location.hash = '#/checkout';
      return;
    }
    if (a === 'fav') {
      e.preventDefault();
      const on = S.toggleFav(id);
      if (el.classList.contains('card__fav') || el.classList.contains('btn-icon')) {
        el.classList.toggle('is-on', on);
        el.setAttribute('aria-pressed', String(on));
      }
      ML.toast(on ? 'Guardado en favoritos' : 'Quitado de favoritos');
      if (parse().path === '/cuenta') render();
      return;
    }
    if (a === 'pdp-qty') {
      e.preventDefault();
      const elq = $('#pdpQty');
      if (elq) {
        const p = S.byId(el.getAttribute('data-id'));
        const max = p ? S.maxQty(p) : 5;
        elq.textContent = String(Math.max(1, Math.min(max, (parseInt(elq.textContent, 10) || 1) + Number(el.getAttribute('data-delta')))));
      }
      return;
    }
    if (a === 'qty') {
      e.preventDefault();
      const line = S.state.cart.find((l) => l.id === id);
      if (line) { S.setQty(id, line.qty + Number(el.getAttribute('data-delta'))); render(); }
      return;
    }
    if (a === 'remove') { e.preventDefault(); S.remove(id); render(); ML.toast('Quitado del carrito'); return; }
    if (a === 'coupon-remove') { S.setCoupon(null); render(); return; }
    if (a === 'open-auth') { e.preventDefault(); openAuth(el.getAttribute('data-tab')); return; }
    if (a === 'auth-tab') {
      e.preventDefault();
      const tab = el.getAttribute('data-tab');
      $$('.auth-tab').forEach((x) => x.classList.toggle('is-on', x === el));
      $$('.auth-panel').forEach((p) => { p.hidden = p.getAttribute('data-panel') !== tab; });
      const t = $('.auth-modal__title');
      if (t) t.textContent = tab === 'register' ? 'Crea tu cuenta' : 'Bienvenido de vuelta';
      return;
    }
    if (a === 'google') {
      if (ML.SB && ML.SB.enabled) { ML.SB.oauth('google'); return; }
      openGoogle();
      return;
    }
    if (a === 'google-choice') {
      S.login(el.getAttribute('data-email'), el.getAttribute('data-name'));
      ML.closeModal();
      ML.toast('Sesión iniciada con Google (demo)', 'ok');
      updateChrome();
      if (parse().path === '/cuenta' || parse().path === '/checkout') render();
      return;
    }
    if (a === 'logout') {
      S.logout(); updateChrome();
      if (ML.SB && ML.SB.enabled) { ML.SB.signOut().catch(function () {}); ML.remoteOrders = []; }
      if (parse().path === '/cuenta') render();
      ML.toast('Sesión cerrada');
      return;
    }
    if (a === 'open-search') { e.preventDefault(); openSearch(); return; }
    if (a === 'close-modal') { ML.closeModal(); return; }
    if (a === 'copy') { ML.copy(el.getAttribute('data-text') || ''); return; }

    if (a === 'admin-del') { S.removeExtra(id); render(); ML.toast('Producto eliminado'); return; }
    if (a === 'admin-req-del') { S.removeRequest(id); render(); ML.toast('Solicitud eliminada'); return; }
    if (a === 'export-catalog') {
      const blob = new Blob([JSON.stringify(S.state.extra, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'traevoo-catalogo.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      ML.toast('Catálogo descargado', 'ok');
      return;
    }
    if (a === 'copy-snippet') {
      const code = (S.state.extra || []).map((p) => '  ' + JSON.stringify(p)).join(',\n');
      ML.copy('[\n' + code + '\n]');
      return;
    }
  });

  /* ---------- cambios ---------- */
  document.addEventListener('change', function (e) {
    const t = e.target;
    if (t.name === 'delivery') { S.setDelivery(t.value); render(); return; }
    if (t.getAttribute('data-action') === 'sort') {
      const { q } = parse();
      const base = t.getAttribute('data-base') || '#/tienda';
      const params = [];
      if (q.cat) params.push('cat=' + encodeURIComponent(q.cat));
      if (q.q) params.push('q=' + encodeURIComponent(q.q));
      if (t.value !== 'destacado') params.push('sort=' + t.value);
      location.hash = base + (params.length ? '?' + params.join('&') : '');
    }
  });

  /* ---------- formularios ---------- */
  document.addEventListener('submit', async function (e) {
    const form = e.target.closest('[data-form]');
    if (!form) return;
    const kind = form.getAttribute('data-form');
    const fd = new FormData(form);

    if (kind === 'shop-search') {
      e.preventDefault();
      const q = String(fd.get('q') || '').trim();
      const cat = fd.get('cat');
      const mode = fd.get('mode');
      const base = mode === 'nuevo' ? '#/novedades' : mode === 'ofertas' ? '#/ofertas' : '#/tienda';
      const params = [];
      if (cat) params.push('cat=' + encodeURIComponent(cat));
      if (q) params.push('q=' + encodeURIComponent(q));
      location.hash = base + (params.length ? '?' + params.join('&') : '');
      return;
    }
    if (kind === 'coupon') {
      e.preventDefault();
      const code = String(fd.get('code') || '');
      if (S.setCoupon(code)) { render(); ML.toast('Cupón aplicado', 'ok'); }
      else ML.toast('Ese código no existe', 'err');
      return;
    }
    if (kind === 'find-order') {
      e.preventDefault();
      const ref = String(fd.get('ref') || '').trim().toUpperCase();
      const email = String(fd.get('email') || '').trim();
      if (S.order(ref)) { location.hash = '#/pedido/' + ref; return; }
      if (ML.SB && ML.SB.enabled && email) {
        try {
          const found = await ML.SB.trackOrder(ref, email);
          if (found) {
            ML.remoteOrders = (ML.remoteOrders || []).concat([found]);
            location.hash = '#/pedido/' + ref;
            return;
          }
        } catch (err) {}
      }
      ML.toast('No encontramos ese pedido. Revisa el número y el correo.', 'err');
      return;
    }
    if (kind === 'auth') {
      e.preventDefault();
      const mode = form.getAttribute('data-mode');
      const email = String(fd.get('email') || '').trim();
      const pass = String(fd.get('pass') || '');
      const name = String(fd.get('name') || '').trim();
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        if (ML.SB && ML.SB.enabled) {
          const r = mode === 'login' ? await ML.SB.signIn(email, pass) : await ML.SB.signUp(email, pass, name);
          if (!r.ok) { ML.toast(r.error || 'No se pudo completar', 'err'); return; }
          if (r.needsConfirmation) { ML.toast('Revisa tu correo para confirmar la cuenta', 'ok'); return; }
          const u = ML.SB.user();
          S.login(u ? u.email : email, u ? u.name : name);
          await syncOrders();
        } else {
          if (mode === 'login') {
            const user = S.findUser(email, pass);
            if (user) S.login(user.email, user.name);
            else S.login(email, email.split('@')[0]);
          } else {
            S.registerUser({ name: name, email: email, pass: pass });
            S.login(email, name);
          }
        }
      } finally {
        if (btn) btn.disabled = false;
      }
      ML.closeModal();
      ML.toast('Cuenta lista', 'ok');
      updateChrome();
      if (parse().path === '/cuenta' || parse().path === '/checkout') render();
      return;
    }
    if (kind === 'profile') {
      e.preventDefault();
      const name = String(fd.get('name') || '').trim();
      if (name) S.state.user.name = name;
      S.saveProfile({ phone: fd.get('phone'), city: fd.get('city'), address: fd.get('address') });
      updateChrome();
      ML.toast('Datos guardados', 'ok');
      return;
    }
    if (kind === 'checkout') {
      e.preventDefault();
      if (!S.cartLines().length) { location.hash = '#/carrito'; return; }
      if (!form.checkValidity()) { form.reportValidity(); return; }
      S.setDelivery(String(fd.get('delivery') || 'express'));
      const customer = {
        name: String(fd.get('name') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        state: String(fd.get('state') || ''),
        city: String(fd.get('city') || '').trim(),
        address: String(fd.get('address') || '').trim(),
        notes: String(fd.get('notes') || '').trim()
      };
      S.saveProfile({ phone: customer.phone, city: customer.city, address: customer.address });
      const order = S.createOrder(customer, String(fd.get('pay') || 'pagomovil'));
      if (ML.SB && ML.SB.enabled) {
        try { await ML.SB.createOrder(order); } catch (err) { console.warn('pedido local, fallo remoto:', err.message); }
      }
      location.hash = '#/pedido/' + order.ref;
      ML.toast('Pedido creado · ' + order.ref, 'ok');
      return;
    }
    if (kind === 'request') {
      e.preventDefault();
      const data = {
        product: String(fd.get('product') || '').trim(),
        brand: String(fd.get('brand') || '').trim(),
        model: String(fd.get('model') || '').trim(),
        budget: String(fd.get('budget') || '').trim(),
        qty: String(fd.get('qty') || '1'),
        description: String(fd.get('description') || '').trim(),
        reference: String(fd.get('reference') || '').trim()
      };
      if (!data.product) { ML.toast('Cuéntanos qué producto buscas', 'err'); return; }
      S.addRequest(data);
      if (ML.SB && ML.SB.enabled) { try { await ML.SB.createRequest(data); } catch (err) {} }
      form.hidden = true;
      const done = $('#requestDone');
      if (done) { done.hidden = false; done.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      ML.toast('Solicitud enviada', 'ok');
      return;
    }
    if (kind === 'newsletter') {
      e.preventDefault();
      const email = String(fd.get('email') || '').trim();
      try {
        const list = JSON.parse(localStorage.getItem('traevoo.news') || '[]');
        if (!list.includes(email)) list.push(email);
        localStorage.setItem('traevoo.news', JSON.stringify(list));
      } catch (err) {}
      if (ML.SB && ML.SB.enabled) { try { await ML.SB.subscribe(email); } catch (err) {} }
      form.reset();
      ML.toast('Listo, te avisamos cuando llegue algo bueno', 'ok');
      return;
    }
    if (kind === 'admin') {
      e.preventDefault();
      const title = String(fd.get('title') || '').trim();
      const brand = String(fd.get('brand') || '').trim();
      if (!title || !brand) { ML.toast('Falta nombre o marca', 'err'); return; }
      const cost = Number(fd.get('cost')) || 0;
      const margin = Number(fd.get('margin')) || 0;
      const price = Math.round(cost * (1 + margin / 100) * 100) / 100;
      const delivery = [];
      if (fd.get('express')) delivery.push('express');
      if (fd.get('smart')) delivery.push('smart');
      const slugBase = (brand + ' ' + title).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const slug = slugBase.slice(0, 48) + '-' + Date.now().toString(36).slice(-4);
      const suppliers = String(fd.get('suppliers') || '').split('\n').map((s) => s.trim()).filter(Boolean);
      const specs = String(fd.get('specs') || '').split('\n').map((s) => s.trim()).filter(Boolean);
      const product = {
        id: slug, slug: slug, brand: brand, title: title,
        sub: String(fd.get('sub') || '').trim() || 'Producto seleccionado',
        cat: String(fd.get('cat') || 'Tecnología'),
        cond: String(fd.get('cond') || 'Como nuevo — sin uso'),
        availability: String(fd.get('availability') || 'bajo-pedido'),
        delivery: delivery.length ? delivery : ['express'],
        price: price, compare: 0, cost: cost,
        img: String(fd.get('img') || '').trim() || 'assets/img/placeholder.svg',
        added: new Date().toISOString().slice(0, 10),
        tags: ['nuevo'],
        specs: specs.length ? specs : ['Producto importado', 'Revisado antes de enviar'],
        supplier: { name: suppliers[0] || 'Proveedor por definir', url: suppliers[1] || '', links: suppliers }
      };
      S.addExtra(product);
      ML.toast('“' + brand + ' ' + title + '” ya está en el catálogo', 'ok');
      render();
      return;
    }
  });

  /* ---------- ESC ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      const root = $('#modal-root');
      if (root && root.children.length) ML.closeModal();
    }
  });

  /* ---------- pedidos remotos ---------- */
  function mapOrder(r) {
    return {
      ref: r.ref, at: r.created_at, items: r.items,
      subtotal: Number(r.subtotal_eur), off: Number(r.discount_eur || 0),
      shipping: Number(r.delivery_eur), deliveryKey: r.delivery_key,
      total: Number(r.total_eur), rate: Number(r.rate_bs), totalBs: Number(r.total_bs),
      coupon: null, customer: r.customer, pay: r.pay_method, status: r.status
    };
  }

  async function syncOrders() {
    if (!ML.SB || !ML.SB.enabled || !ML.SB.session) return;
    try {
      const rows = await ML.SB.myOrders();
      ML.remoteOrders = (rows || []).map(mapOrder);
    } catch (e) {}
  }

  /* ---------- arranque ---------- */
  async function boot() {
    const y = $('#year'); if (y) y.textContent = String(new Date().getFullYear());

    if (ML.SB && ML.SB.enabled) {
      try {
        await ML.SB.consumeOAuthHash();
        await ML.SB.init();
        const u = ML.SB.user();
        if (u && !S.state.user) S.login(u.email, u.name);
      } catch (e) {}
    }

    render();
    updateChrome();

    if (ML.SB && ML.SB.enabled) {
      if (ML.SB.session) {
        await syncOrders();
        if (ML.remoteOrders && ML.remoteOrders.length) render();
      }
      ML.SB.products().then(function (list) {
        if (list && list.length) {
          S.setCatalog(list);
          if (window.scrollY < 80) render();
        }
      }).catch(function () {});
    }

    F.load().then(function () {
      updateChrome();
      const ae = document.activeElement;
      const typing = ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
      if (!typing) render();
    });
  }

  window.addEventListener('hashchange', render);
  S.onChange(function () { updateChrome(); });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
