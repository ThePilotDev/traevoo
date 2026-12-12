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
    // enlaces antiguos (#/p/x) se convierten en rutas limpias (/p/x)
    if (location.hash.indexOf('#/') === 0) {
      const legacy = location.hash.slice(1);
      history.replaceState(null, '', legacy + location.search);
    }
    return parseFrom(location.pathname + location.search);
  }

  function parseFrom(full) {
    const qi = full.indexOf('?');
    const qs = qi > -1 ? full.slice(qi + 1) : '';
    let path = qi > -1 ? full.slice(0, qi) : full;
    if (!path) path = '/';
    if (path.length > 1 && path.slice(-1) === '/') path = path.slice(0, -1);
    const q = {};
    new URLSearchParams(qs).forEach((v, k) => { q[k] = v; });
    return { path: path, q: q };
  }

  function go(path, opts) {
    const target = String(path || '/');
    if (target === location.pathname + location.search) { render(); return; }
    if (opts && opts.replace) history.replaceState(null, '', target);
    else history.pushState(null, '', target);
    render();
    if (!opts || opts.scroll !== false) window.scrollTo(0, 0);
  }
  window.MLgo = go;

  function resolve(path, q) {
    const V = ML.Views;
    if (path === '/' || path === '') return V.home(q);
    if (path === '/tienda') return V.shop(q, null);
    if (path === '/novedades') return V.shop(q, 'nuevo');
    if (path === '/ofertas') return V.shop(q, 'ofertas');
    if (path === '/categorias') return V.categories(q);
    if (path.indexOf('/marca/') === 0) return V.brand(decodeURIComponent(path.slice(7)));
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
    if (path === '/admin') {
      if (ML.SB && ML.SB.enabled && (!S.state.user || (S.state.roles || []).indexOf('admin') < 0)) return V.denied(q);
      return V.admin(q);
    }
    return {
      title: 'No encontrado — Traevoo',
      html: '<div class="container page-pad"><div class="empty empty--big"><span class="empty__mark">' + ML.icon('search') + '</span><h1>Esta página no existe</h1><p>Pero la tienda sí. Pasa por ahí.</p><a class="btn btn--primary" href="/">Volver al inicio</a></div></div>',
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
    if (ML.SEO) {
      const seg = path.split('/').filter(Boolean);
      const seo = { type: 'website' };
      if (path.indexOf('/p/') === 0) {
        const prod = S.bySlug(path.slice(3));
        if (prod) {
          seo.type = 'product';
          seo.product = prod;
          seo.image = prod.img;
          seo.title = prod.brand + ' ' + prod.title + ' — Traevoo';
          seo.description = (prod.sub || '') + ' Compra en Traevoo con precio final en bolívares y entrega a toda Venezuela.';
        }
      } else if (path.indexOf('/tienda') === 0 || path.indexOf('/ofertas') === 0 || path.indexOf('/novedades') === 0) {
        seo.title = (path.indexOf('/ofertas') === 0 ? 'Ofertas' : path.indexOf('/novedades') === 0 ? 'Novedades' : 'Tienda') + ' — Traevoo';
        seo.description = 'Catálogo curado con precio final en bolívares, entrega Express o Smart y garantía Traevoo.';
      } else if (path.indexOf('/marca/') === 0) {
        seo.title = decodeURIComponent(path.slice(7)) + ' — Traevoo';
        seo.description = 'Productos de ' + decodeURIComponent(path.slice(7)) + ' con precio final en bolívares y entrega a toda Venezuela.';
      } else if (['/admin', '/cuenta', '/carrito', '/checkout', '/pedidos'].some(function (x) { return path.indexOf(x) === 0; })) {
        seo.noindex = true;
      }
      ML.SEO.apply(path + (location.search || ''), seo);
    }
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
    const accBtn = $('[data-action="open-auth"]');
    if (accBtn) {
      const who = S.state.user ? (S.state.user.name || S.state.user.email) : '';
      accBtn.setAttribute('title', who ? 'Cuenta: ' + who : 'Entrar o crear cuenta');
      accBtn.setAttribute('aria-label', who ? 'Cuenta de ' + who : 'Entrar o crear cuenta');
      accBtn.classList.toggle('is-logged', !!S.state.user);
      const icon = accBtn.querySelector('svg');
      const initial = $('#accountInitial');
      if (initial) {
        if (S.state.user) {
          initial.textContent = String(who || '?').trim().charAt(0).toUpperCase();
          initial.hidden = false;
          if (icon) icon.style.display = 'none';
        } else {
          initial.hidden = true;
          if (icon) icon.style.display = '';
        }
      }
    }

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
      fr.innerHTML = '<span>Dólar USDT</span><strong>' + ML.fmtRate(F.applied) + ' Bs/US$</strong>' +
        '<span>BCV ' + ML.fmtRate(F.base) + ' · -' + F.discount + '% en divisas</span>' +
        '<span>' + (F.rate && F.rate.stale ? 'tasa guardada' : 'actualizada ' + ML.dateLong(F.rate ? F.rate.at : Date.now())) + '</span>';
    }
  }

  /* ---------- modales ---------- */
  function brandMark() {
    return '<svg viewBox="6 9 20 16.2" aria-hidden="true"><path d="M9 9H23A3 3 0 0 1 26 12A3 3 0 0 1 23 15H9A3 3 0 0 1 6 12A3 3 0 0 1 9 9Z" fill="currentColor"/><path d="M13.2 9H18.8V22.4A2.8 2.8 0 0 1 13.2 22.4Z" fill="currentColor"/><path d="M21 9H23A3 3 0 0 1 26 12A3 3 0 0 1 23 15H21Z" fill="#5B79E6"/></svg>';
  }

  async function loadIdentity() {
    if (!ML.SB || !ML.SB.enabled || !ML.SB.session) { S.state.roles = []; ML.profile = null; return; }
    try { S.state.roles = await ML.SB.roles(); } catch (e) { S.state.roles = []; }
    try { ML.profile = await ML.SB.profile(); } catch (e) { ML.profile = null; }
    try { ML.addresses = await ML.SB.addresses(); } catch (e) { ML.addresses = []; }
    if ((ML.addresses || []).length && !ML._branches) {
      try { ML._branches = await ML.SB.branches(); } catch (e) {}
    }
  }

  function collectMeta(fd) {
    return {
      name: String(fd.get('name') || '').trim(),
      cedula: String(fd.get('cedula') || '').trim().toUpperCase().replace(/\s+/g, ''),
      phone: String(fd.get('phone') || '').trim(),
      carrier: 'zoom',
      state: String(fd.get('state') || ''),
      city: String(fd.get('city') || ''),
      branch_id: String(fd.get('branch_id') || ''),
      terms: !!fd.get('terms')
    };
  }

  function showConfirm(email) {
    ML.openModal(
      '<div class="auth-modal auth-modal--center">' +
        '<button class="modal__x" data-action="close-modal" aria-label="Cerrar">' + ML.icon('x') + '</button>' +
        '<span class="order-hero__check">' + ML.icon('mail') + '</span>' +
        '<h2 class="auth-modal__title">Revisa tu correo</h2>' +
        '<p class="auth-copy">Te enviamos un enlace de confirmación a <strong>' + ML.esc(email) + '</strong>. Ábrelo para activar la cuenta y poder entrar.</p>' +
        '<button class="btn btn--primary btn--block" data-action="resend" data-email="' + ML.esc(email) + '">Reenviar el correo</button>' +
        '<button class="btn btn--line btn--block" data-action="auth-go" data-view="login" style="margin-top:8px">Ya lo confirmé, entrar</button>' +
        '<p class="auth-demo">' + ML.icon('lock') + ' Si no llega en 5 minutos, revisa spam o escríbenos.</p>' +
      '</div>',
      { label: 'Confirma tu correo', cls: 'modal--auth' }
    );
  }

  const STATES = ['Amazonas', 'Anzoátegui', 'Apure', 'Aragua', 'Barinas', 'Bolívar', 'Carabobo', 'Cojedes', 'Delta Amacuro', 'Distrito Capital', 'Falcón', 'Guárico', 'La Guaira', 'Lara', 'Mérida', 'Miranda', 'Monagas', 'Nueva Esparta', 'Portuguesa', 'Sucre', 'Táchira', 'Trujillo', 'Yaracuy', 'Zulia'];
  const GUARD_KEY = 'traevoo.auth.guard';


  function authError(msg) {
    const m = String(msg || '').toLowerCase();
    if (m.indexOf('rate limit') > -1) return 'Demasiados correos en poco tiempo. Espera unos minutos o escribe a hola@traevoo.com.';
    if (m.indexOf('invalid login') > -1) return 'Correo o contraseña incorrectos.';
    if (m.indexOf('email not confirmed') > -1) return 'Confirma tu correo antes de entrar. Revisa tu bandeja y el spam.';
    if (m.indexOf('already registered') > -1 || m.indexOf('user already') > -1) return 'Ese correo ya tiene cuenta. Entra o recupera la contraseña.';
    if (m.indexOf('should be at least') > -1) return 'La contraseña es demasiado corta.';
    if (m.indexOf('is invalid') > -1) return 'Ese correo no parece válido.';
    if (m.indexOf('for security purposes') > -1) return 'Espera unos segundos antes de reintentar.';
    return msg || 'No se pudo completar. Intenta de nuevo.';
  }

  function authMsg(msg, kind) {
    const el = $('#authMsg');
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
    el.className = 'auth-msg' + (kind ? ' auth-msg--' + kind : '');
  }

  function guardRead() {
    try { return JSON.parse(localStorage.getItem(GUARD_KEY) || '{}'); } catch (e) { return {}; }
  }
  function guardWrite(g) { try { localStorage.setItem(GUARD_KEY, JSON.stringify(g)); } catch (e) {} }
  function guardLeft(email) {
    const g = guardRead();
    if (!g.email || g.email !== email || !g.until) return 0;
    return Math.max(0, g.until - Date.now());
  }
  function guardFail(email) {
    const g = guardRead();
    const now = Date.now();
    const count = (g.email === email ? (g.count || 0) : 0) + 1;
    const until = count >= 3 ? now + Math.min(300000, 30000 * (count - 2)) : 0;
    guardWrite({ email: email, count: count, until: until });
    return count;
  }
  function guardClear() { guardWrite({}); }

  function authTabs(view) {
    return '<div class="auth-tabs" id="authTabs">' +
      '<button class="auth-tab' + (view === 'login' ? ' is-on' : '') + '" data-action="auth-go" data-view="login">Entrar</button>' +
      '<button class="auth-tab' + (view === 'register' ? ' is-on' : '') + '" data-action="auth-go" data-view="register">Crear cuenta</button>' +
    '</div>';
  }

  function authPanelLogin() {
    return '<div class="auth-panel" data-panel="login">' +
      '<form data-form="auth" data-mode="login">' +
        '<label class="field"><span>Correo</span><input type="email" name="email" required placeholder="tu@correo.com" autocomplete="email"></label>' +
        '<label class="field"><span>Contraseña</span><input type="password" name="pass" required minlength="6" placeholder="Tu contraseña" autocomplete="current-password"></label>' +
        '<button class="btn btn--primary btn--block" type="submit">Entrar ' + ML.icon('arrow') + '</button>' +
        '<button class="link-more" type="button" data-action="auth-go" data-view="forgot" style="align-self:flex-start">¿Olvidaste tu contraseña?</button>' +
      '</form>' +
    '</div>';
  }

  function authPanelRegister() {
    return '<div class="auth-panel" data-panel="register" hidden>' +
      '<form data-form="auth" data-mode="register">' +
        '<div class="field-grid">' +
          '<label class="field field--full"><span>Nombre y apellido</span><input name="name" required autocomplete="name" placeholder="María Rodríguez"></label>' +
          '<label class="field"><span>Cédula</span><input name="cedula" required placeholder="V-12345678" autocomplete="off"></label>' +
          '<label class="field"><span>Teléfono</span><input name="phone" required autocomplete="tel" placeholder="0414 123 4567"></label>' +
          '<label class="field field--full"><span>Correo</span><input type="email" name="email" required autocomplete="email" placeholder="tu@correo.com"></label>' +
          '<label class="field field--full"><span>Contraseña</span><input type="password" name="pass" required minlength="6" placeholder="Mínimo 6 caracteres" autocomplete="new-password"></label>' +
        '</div>' +
        '<span class="auth-sep">¿En qué oficina de Zoom retiras?</span>' +
        '<div class="field-grid">' +
          '<label class="field field--full"><span>Estado</span><select name="state" id="regState">' +
            STATES.map(function (s) { return '<option>' + s + '</option>'; }).join('') +
          '</select></label>' +
          '<label class="field field--full"><span>Ciudad</span><select name="city" id="regCity"></select></label>' +
          '<label class="field field--full"><span>Oficina Zoom</span><select name="branch_id" id="regBranch"></select></label>' +
        '</div>' +
        '<p class="hint" id="regBranchNote" hidden></p>' +
        '<label class="check"><input type="checkbox" name="terms" required><span>Acepto los <a href="/legal#terminos" target="_blank">términos</a> y la <a href="/legal#privacidad" target="_blank">política de privacidad</a>.</span></label>' +
        '<button class="btn btn--primary btn--block" type="submit">Crear cuenta ' + ML.icon('arrow') + '</button>' +
      '</form>' +
    '</div>';
  }

  function authPanelForgot() {
    return '<div class="auth-panel" data-panel="forgot" hidden>' +
      '<form data-form="auth" data-mode="forgot">' +
        '<p class="auth-copy">Escribe tu correo y te enviamos un enlace para crear una contraseña nueva.</p>' +
        '<label class="field"><span>Correo</span><input type="email" name="email" required autocomplete="email" placeholder="tu@correo.com"></label>' +
        '<button class="btn btn--primary btn--block" type="submit">Enviar enlace ' + ML.icon('mail') + '</button>' +
        '<button class="link-more" type="button" data-action="auth-go" data-view="login" style="align-self:flex-start">Volver a entrar</button>' +
      '</form>' +
    '</div>';
  }

  function authPanelReset() {
    return '<div class="auth-panel" data-panel="reset" hidden>' +
      '<form data-form="auth" data-mode="reset">' +
        '<p class="auth-copy">Crea una contraseña nueva para tu cuenta.</p>' +
        '<label class="field"><span>Contraseña nueva</span><input type="password" name="pass" required minlength="6" autocomplete="new-password" placeholder="Mínimo 6 caracteres"></label>' +
        '<label class="field"><span>Repite la contraseña</span><input type="password" name="pass2" required minlength="6" autocomplete="new-password" placeholder="Otra vez"></label>' +
        '<button class="btn btn--primary btn--block" type="submit">Guardar contraseña</button>' +
      '</form>' +
    '</div>';
  }

  function openAuth(view, opts) {
    const v = view || 'login';
    ML._authView = v;
    ML.openModal(
      '<div class="auth-modal">' +
        '<button class="modal__x" data-action="close-modal" aria-label="Cerrar">' + ML.icon('x') + '</button>' +
        '<div class="auth-modal__brand"><span class="logo__mark-sm">' + brandMark() + '</span><span>traevoo</span></div>' +
        '<h2 class="auth-modal__title" id="authTitle">' + (v === 'register' ? 'Crea tu cuenta' : v === 'forgot' ? 'Recuperar acceso' : v === 'reset' ? 'Nueva contraseña' : 'Bienvenido de vuelta') + '</h2>' +
        '<p class="auth-modal__sub" id="authSub">' + (v === 'register' ? 'Para seguir tus pedidos y guardar lo que te gusta.' : v === 'forgot' ? 'Te enviamos un enlace seguro por correo.' : v === 'reset' ? 'Elige una contraseña que no uses en otro sitio.' : 'Entra para ver tus pedidos y favoritos.') + '</p>' +
        (v === 'login' || v === 'register' ? authTabs(v) : '') +
        authPanelLogin() + authPanelRegister() + authPanelForgot() + authPanelReset() +
        '<div id="authMsg" class="auth-msg" hidden></div>' +
        '<div class="auth-or"><span>o</span></div>' +
        '<button class="btn btn--google btn--block" data-action="google">' + googleG() + ' Continuar con Google</button>' +
        '<p class="auth-demo">' + ML.icon('lock') + (ML.SB && ML.SB.enabled
          ? ' Cuenta protegida por Supabase. Tu contraseña no pasa por Traevoo.'
          : ' Demo sin servidor: la cuenta se guarda en este navegador.') + '</p>' +
      '</div>',
      {
        label: 'Cuenta', cls: 'modal--auth',
        onMount: function (root) {
          $$('[data-panel]', root).forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== v; });
          if (v === 'reset') { const f = $('[data-panel=reset] input', root); if (f) f.focus(); }
          if (v === 'register') mountRegister(root);
          const email = opts && opts.email;
          if (email) { const i = $('input[name=email]', root); if (i) i.value = email; }
        }
      }
    );
  }

  async function mountRegister(root) {
    const carrier = { value: 'zoom' };
    const state = $('#regState', root);
    const city = $('#regCity', root);
    const branch = $('#regBranch', root);
    const note = $('#regBranchNote', root);
    if (!carrier) return;

    let all = ML._branches;
    if (!all) {
      all = (ML.SB && ML.SB.enabled) ? await ML.SB.branches() : [];
      ML._branches = all;
    }

    function citiesFor(car, st) {
      const cities = [];
      all.forEach(function (b) {
        if (b.carrier === car && b.state === st && cities.indexOf(b.city) === -1) cities.push(b.city);
      });
      return cities;
    }

    function fillCities() {
      const car = carrier.value;
      let st = state.value;
      let cities = citiesFor(car, st);
      if (!cities.length) {
        const statesWith = all.filter(function (b) { return b.carrier === car; })
          .map(function (b) { return b.state; })
          .filter(function (v, i, a) { return a.indexOf(v) === i; });
        const alt = statesWith.indexOf('Distrito Capital') > -1 ? 'Distrito Capital' : statesWith[0];
        if (alt && alt !== st) { state.value = alt; st = alt; cities = citiesFor(car, st); }
      }
      city.innerHTML = cities.length
        ? cities.map(function (c) { return '<option>' + c + '</option>'; }).join('')
        : '<option value="">Por confirmar</option>';
      fillBranches();
    }

    function fillBranches() {
      const car = carrier.value;
      const st = state.value;
      const ct = city.value;
      const list = all.filter(function (b) { return b.carrier === car && b.state === st && b.city === ct; });
      if (list.length) {
        branch.innerHTML = list.map(function (b) {
          return '<option value="' + b.id + '">' + b.name + (b.address ? ' — ' + b.address : '') + '</option>';
        }).join('');
        if (note) note.hidden = true;
      } else {
        branch.innerHTML = '<option value="">Por confirmar al despachar</option>';
        if (note) {
          note.hidden = false;
          note.textContent = 'Aún no hay agencias cargadas para esa ciudad. Confirmamos el punto de retiro al despachar.';
        }
      }
    }

    state.addEventListener('change', fillCities);
    city.addEventListener('change', fillBranches);
    fillCities();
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
              ? hits.map((p) => '<a class="search-hit" href="/p/' + p.slug + '" data-close><img src="' + p.img + '" alt=""><span><strong>' + ML.esc(p.brand + ' ' + p.title) + '</strong><small>' + p.cat + ' · ' + ML.fmtEUR(p.price) + '</small></span>' + ML.icon('arrow') + '</a>').join('')
              : '<p class="search-empty">Nada con “' + ML.esc(v) + '”. <a class="link-underline" href="/solicitar" data-close>Pídelo aquí</a> y lo buscamos.</p>';
          };
          input.addEventListener('input', paint);
          input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
              e.preventDefault();
              const v = input.value.trim();
              go('/tienda?q=') + encodeURIComponent(v);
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
      const variantId = el.getAttribute('data-variant') || '';
      if (S.add(id, qty, variantId)) {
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
      if (S.add(id, 1, el.getAttribute('data-variant') || '')) go('/checkout');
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
        let selVariant = (ML._sel && ML._sel[el.getAttribute('data-id')]) || '';
        if (!selVariant && p) { const av = S.availableVariants(p); selVariant = av[0] ? av[0].id : ''; }
        const max = p ? S.maxQty(p, selVariant) : 5;
        elq.textContent = String(Math.max(1, Math.min(max, (parseInt(elq.textContent, 10) || 1) + Number(el.getAttribute('data-delta')))));
      }
      return;
    }
    if (a === 'qty') {
      e.preventDefault();
      const key = el.getAttribute('data-key') || id;
      const line = S.state.cart.find((l) => S.lineKey(l.id, l.variantId) === key || l.id === key);
      if (line) { S.setQty(key, line.qty + Number(el.getAttribute('data-delta'))); render(); }
      return;
    }
    if (a === 'remove') { e.preventDefault(); S.remove(el.getAttribute('data-key') || id); render(); ML.toast('Quitado del carrito'); return; }
    if (a === 'coupon-remove') { S.setCoupon(null); render(); return; }
    if (a === 'open-auth') {
      e.preventDefault();
      if (S.state.user) { go('/cuenta'); return; }
      openAuth(el.getAttribute('data-tab'));
      return;
    }
    if (a === 'auth-tab') {
      e.preventDefault();
      const tab = el.getAttribute('data-tab');
      $$('.auth-tab').forEach((x) => x.classList.toggle('is-on', x === el));
      $$('.auth-panel').forEach((p) => { p.hidden = p.getAttribute('data-panel') !== tab; });
      const t = $('.auth-modal__title');
      if (t) t.textContent = tab === 'register' ? 'Crea tu cuenta' : 'Bienvenido de vuelta';
      return;
    }
    if (a === 'sub-accept' || a === 'sub-reject') {
      e.preventDefault();
      const ref2 = el.getAttribute('data-ref');
      const sub = (ML._remoteOrder && ML._remoteOrder.substitutions || []).filter(function (s) { return s.status === 'propuesta'; })[0];
      if (!sub) return;
      ML.SB.respondSub(ref2, sub.id, a === 'sub-accept').then(function (res) {
        if (!res || !res.ok) { ML.toast((res && res.error) || 'No se pudo responder', 'err'); return; }
        ML.toast(a === 'sub-accept' ? 'Cambio aceptado' : 'Mantenemos tu pedido', 'ok');
        ML._remoteOrder = null;
        render();
      });
      return;
    }
    if (a === 'request-done') {
      e.preventDefault();
      ML.SB.updateRequest(el.getAttribute('data-id'), { status: 'atendida' }).then(function () {
        ML.toast('Solicitud atendida', 'ok');
        loadAdminRequests();
      });
      return;
    }
    if (a === 'refund') {
      e.preventDefault();
      const ref2 = el.getAttribute('data-ref');
      if (!window.confirm('¿Reembolsar el total de ' + ref2 + '? Queda registrado en auditoría.')) return;
      ML.SB.refundOrder(ref2, null, 'reembolso desde el panel').then(function (res) {
        if (!res || !res.ok) { ML.toast((res && res.error) || 'No se pudo reembolsar', 'err'); return; }
        ML.toast('Reembolso registrado', 'ok');
        loadAdminOrders();
        loadAdminAudit();
      });
      return;
    }
    if (a === 'export-orders') {
      e.preventDefault();
      exportOrders();
      return;
    }
    if (a === 'ticket-status') {
      e.preventDefault();
      ML.SB.updateTicket(el.getAttribute('data-ref'), { status: el.getAttribute('data-status') }).then(function (res) {
        if (!res || !res.ok) { ML.toast('No se pudo actualizar', 'err'); return; }
        ML.toast('Ticket actualizado', 'ok');
        loadAdminTickets();
      });
      return;
    }
    if (a === 'order-open') {
      e.preventDefault();
      openOrderModal(el.getAttribute('data-ref'));
      return;
    }
    if (a === 'line-sub') {
      e.preventDefault();
      const ref2 = el.getAttribute('data-ref');
      const item = el.getAttribute('data-item');
      const to = window.prompt('¿Qué propones en su lugar? (ej: mismo modelo en otro color)');
      if (!to) return;
      const note = window.prompt('Nota para el cliente (opcional)') || null;
      ML.SB.proposeSub(ref2, item, to, note).then(function (res) {
        if (!res || !res.ok) { ML.toast((res && res.error) || 'No se pudo proponer', 'err'); return; }
        ML.toast('Cambio propuesto al cliente', 'ok');
        openOrderModal(ref2);
      });
      return;
    }
    if (a === 'line-invoice') {
      e.preventDefault();
      openInvoice(el.getAttribute('data-ref'));
      return;
    }
    if (a === 'invoice-print') {
      e.preventDefault();
      window.print();
      return;
    }
    if (a === 'line-save') {
      e.preventDefault();
      const card = el.closest('.ful-line');
      const patch = {};
      card.querySelectorAll('[data-f]').forEach(function (input) {
        const k = input.getAttribute('data-f');
        patch[k] = input.value === '' ? null : (k === 'cost' ? Number(input.value) : input.value);
      });
      ML.SB.updateLine(el.getAttribute('data-ref'), el.getAttribute('data-item'), patch).then(function (res) {
        if (!res || !res.ok) { ML.toast((res && res.error) || 'No se pudo guardar', 'err'); return; }
        ML.toast('Línea actualizada', 'ok');
        const MAP = { comprado: 'purchase_confirmed', 'en-transito': 'in_transit', recibido: 'in_venezuela', inspeccionado: 'distribution', entregado: 'delivered', incidencia: 'incident', cancelado: 'cancelled' };
        const tpl = MAP[patch.status];
        if (tpl) {
          ML.SB.orderByRef(el.getAttribute('data-ref')).then(function (o) {
            if (o && o.customer && o.customer.email) {
              sendMail(tpl, o.customer.email, { ref: o.ref, items: o.items, total: o.total_eur, totalBs: o.total_bs, note: patch.incident || null });
            }
          });
        }
        openOrderModal(el.getAttribute('data-ref'));
        loadAdminOrders();
      });
      return;
    }
    if (a === 'pay-confirm' || a === 'pay-reject') {
      e.preventDefault();
      const ref = el.getAttribute('data-ref');
      const action = a === 'pay-confirm' ? 'confirmar' : 'rechazar';
      const force = el.getAttribute('data-force') === '1';
      ML.SB.reviewPayment(ref, action, null, force).then(function (res) {
        if (res && res.ok) {
          ML.toast(action === 'confirmar' ? 'Pago confirmado' : 'Pago rechazado', 'ok');
          if (action === 'confirmar') {
            ML.SB.orderByRef(ref).then(function (o) {
              if (o && o.customer && o.customer.email) {
                sendMail('payment_confirmed', o.customer.email, { ref: o.ref, items: o.items, total: o.total_eur, totalBs: o.total_bs });
              }
            });
          }
          loadAdminOrders();
          return;
        }
        if (res && res.error === 'sin stock') {
          ML.openModal('<div class="auth-modal auth-modal--center"><h2 class="auth-modal__title">Sin stock para confirmar</h2><p class="auth-copy">' +
            (res.faltantes || []).map(function (f) { return '· ' + ML.esc(f.item) + ': ' + ML.esc(f.motivo); }).join('<br>') +
            '</p><p class="auth-copy">Si confirmas igual, el cliente queda avisado y se le devuelve el 100% si no hay reemplazo.</p><div class="form-actions"><button class="btn btn--line" data-action="close-modal">Cancelar</button><button class="btn btn--primary" data-action="pay-confirm" data-ref="' + ML.esc(ref) + '" data-force="1">Confirmar igual</button></div></div>', { label: 'Confirmar pago', cls: 'modal--auth' });
          return;
        }
        ML.toast((res && res.error) || 'No se pudo actualizar', 'err');
      });
      return;
    }
    if (a === 'accept-cart') {
      e.preventDefault();
      S.acceptCartChanges();
      ML.cartCheck = [];
      render();
      ML.toast('Carrito actualizado', 'ok');
      return;
    }
    if (a === 'retry-rate') {
      e.preventDefault();
      F.load(true).then(function () { render(); });
      return;
    }
    if (a === 'retry-catalog') {
      e.preventDefault();
      ML.catalogError = false;
      ML.catalogReady = false;
      render();
      ML.SB.products().then(function (list) {
        S.setCatalog(list);
        ML.catalogReady = true;
        render();
      }).catch(function () { ML.catalogError = true; ML.catalogReady = true; render(); });
      return;
    }
    if (a === 'variant-add') {
      e.preventDefault();
      ML._variants = ML._variants || [];
      ML._variants.push({ id: 'v' + Date.now().toString(36), label: '', condition: 'Como nuevo — sin uso', link: '', backup1: '', backup2: '', cost: 0, price: 0, image: '', active: true });
      variantsRender();
      return;
    }
    if (a === 'variant-del') {
      e.preventDefault();
      (ML._variants || []).splice(Number(el.getAttribute('data-i')), 1);
      variantsRender();
      return;
    }
    if (a === 'variant-import') {
      e.preventDefault();
      const i = Number(el.getAttribute('data-i'));
      const v = (ML._variants || [])[i];
      if (!v || !v.link) { ML.toast('Pega el link de la variante', 'err'); return; }
      el.disabled = true;
      ebayLookup(v.link).then(function (res) {
        el.disabled = false;
        if (!res.ok) { ML.toast(res.d.error || 'No se pudo consultar', 'err'); return; }
        const d = res.d;
        const rate = (ML.CONFIG.ebay && ML.CONFIG.ebay.taxRate) || 0;
        const landed = Math.round(((Number(d.price) || 0) + (Number(d.shipping) || 0) + (Number(d.price) || 0) * rate) * 100) / 100;
        v.cost = landed;
        v.price = Math.round(landed * (1 + ((ML.CONFIG.margin || 0.1))) * 100) / 100;
        if (!v.label) v.label = d.title ? d.title.slice(0, 40) : v.label;
        if (d.image) v.image = d.image;
        variantsRender();
        ML.toast('Variante actualizada: costo ' + ML.fmtUSD(landed), 'ok');
      });
      return;
    }
    if (a === 'pdp-thumb') {
      e.preventDefault();
      const src = el.getAttribute('data-src');
      const box = document.getElementById('galleryMain');
      const main = box ? box.querySelector('img') : null;
      if (main && src) { main.removeAttribute('srcset'); main.removeAttribute('sizes'); main.src = src; }
      if (box) box.setAttribute('data-src', src);
      Array.from(document.querySelectorAll('.gallery__thumbs .thumb')).forEach(function (t) { t.classList.toggle('is-on', t === el); });
      return;
    }
    if (a === 'pdp-zoom') {
      e.preventDefault();
      const src = el.getAttribute('data-src');
      if (!src) return;
      ML.openModal('<div class="zoom"><button class="modal__x" data-action="close-modal" aria-label="Cerrar">' + ML.icon('x') + '</button><img src="' + ML.esc(src) + '" alt=""></div>', { label: 'Foto', cls: 'modal--zoom' });
      return;
    }
    if (a === 'share') {
      e.preventDefault();
      const prod = S.byId(id);
      const url = location.origin + '/p/' + (prod ? prod.slug : '');
      if (navigator.share) {
        navigator.share({ title: prod ? prod.brand + ' ' + prod.title : 'Traevoo', url: url }).catch(function () {});
      } else {
        ML.copy(url);
      }
      return;
    }
    if (a === 'pdp-variant') {
      e.preventDefault();
      ML._sel = ML._sel || {};
      ML._sel[el.getAttribute('data-id')] = el.getAttribute('data-variant');
      render();
      return;
    }
    if (a === 'adm-img-add') {
      e.preventDefault();
      const input = $('#admImgUrl');
      const url = input ? String(input.value || '').trim() : '';
      if (!/^https?:\/\//i.test(url) && !/^data:image\//i.test(url)) { ML.toast('Pega una URL de imagen válida', 'err'); return; }
      galleryAdd(url);
      if (input) input.value = '';
      return;
    }
    if (a === 'adm-img-del') {
      e.preventDefault();
      const i = Number(el.getAttribute('data-i'));
      (ML._gallery || []).splice(i, 1);
      galleryRender();
      return;
    }
    if (a === 'adm-img-up' || a === 'adm-img-down') {
      e.preventDefault();
      const i = Number(el.getAttribute('data-i'));
      const j = a === 'adm-img-up' ? i - 1 : i + 1;
      const list = ML._gallery || [];
      if (j < 0 || j >= list.length) return;
      const tmp = list[i]; list[i] = list[j]; list[j] = tmp;
      galleryRender();
      return;
    }
    if (a === 'addr-new') { e.preventDefault(); openAddressForm(); return; }
    if (a === 'addr-edit') { e.preventDefault(); openAddressForm(el.getAttribute('data-id')); return; }
    if (a === 'addr-default') {
      e.preventDefault();
      ML.SB.setDefaultAddress(el.getAttribute('data-id')).then(function (r) {
        if (!r.ok) { ML.toast('No se pudo cambiar', 'err'); return; }
        reloadAddresses().then(function () { render(); ML.toast('Dirección predeterminada actualizada', 'ok'); });
      });
      return;
    }
    if (a === 'addr-delete') {
      e.preventDefault();
      const id = el.getAttribute('data-id');
      ML.openModal('<div class="auth-modal auth-modal--center"><h2 class="auth-modal__title">¿Eliminar dirección?</h2><p class="auth-copy">Se quitará de tu cuenta. Si era la predeterminada, otra toma el puesto.</p><div class="form-actions"><button class="btn btn--line" data-action="close-modal">Cancelar</button><button class="btn btn--danger" data-action="addr-delete-yes" data-id="' + id + '">Eliminar</button></div></div>', { label: 'Eliminar dirección', cls: 'modal--auth' });
      return;
    }
    if (a === 'addr-delete-yes') {
      e.preventDefault();
      const id = el.getAttribute('data-id');
      ML.SB.deleteAddress(id).then(function (r) {
        ML.closeModal();
        if (!r.ok) { ML.toast('No se pudo eliminar', 'err'); return; }
        reloadAddresses().then(function () { render(); ML.toast('Dirección eliminada', 'ok'); });
      });
      return;
    }
    if (a === 'export-data') {
      e.preventDefault();
      ML.SB.exportData().then(function (data) {
        if (!data) { ML.toast('No se pudo exportar', 'err'); return; }
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url; link.download = 'traevoo-mis-datos.json'; link.click();
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
        ML.toast('Descargamos una copia de tus datos', 'ok');
      });
      return;
    }
    if (a === 'delete-account') {
      e.preventDefault();
      ML.openModal('<div class="auth-modal auth-modal--center"><h2 class="auth-modal__title">¿Eliminar tu cuenta?</h2><p class="auth-copy">Se borran tu perfil, direcciones y favoritos. Los pedidos quedan registrados por obligación contable. Esta acción no se puede deshacer.</p><div class="form-actions"><button class="btn btn--line" data-action="close-modal">Cancelar</button><button class="btn btn--danger" data-action="delete-account-yes">Sí, eliminar</button></div></div>', { label: 'Eliminar cuenta', cls: 'modal--auth' });
      return;
    }
    if (a === 'delete-account-yes') {
      e.preventDefault();
      el.disabled = true;
      ML.SB.deleteAccount().then(function (r) {
        if (!r.ok) { el.disabled = false; ML.toast(r.error || 'No se pudo eliminar', 'err'); return; }
        ML.closeModal();
        S.logout();
      ML._cartMerged = false; updateChrome();
        ML.toast('Tu cuenta fue eliminada', 'ok');
        go('/');
        render();
      });
      return;
    }
    if (a === 'ebay-import') {
      e.preventDefault();
      const input = $('#ebayUrl');
      const msg = $('#ebayMsg');
      const link = input ? String(input.value || '').trim() : '';
      if (!link) { if (msg) { msg.hidden = false; msg.textContent = 'Pega el enlace del artículo.'; } return; }
      el.disabled = true;
      if (msg) { msg.hidden = false; msg.textContent = 'Consultando eBay…'; }

      (async function () {
        const form = document.querySelector('[data-form=admin]');
        const primary = variantKey(link);
        let res = await ebayLookup(link);
        let usado = '';

        // Respaldos: solo si son exactamente la misma variante.
        if (!res.ok && primary && form) {
          for (const name of ['sup2', 'sup3']) {
            const field = form.querySelector('[name=' + name + ']');
            const alt = field ? String(field.value || '').trim() : '';
            if (!alt) continue;
            const k = variantKey(alt);
            if (!k || k.key !== primary.key) continue;
            const again = await ebayLookup(alt);
            if (again.ok) { res = again; usado = name.replace('sup', 'respaldo '); break; }
          }
        }

        if (!res.ok) {
          if (msg) msg.textContent = (res.d.error || 'No se pudo importar') + (res.d.hint ? ' · ' + res.d.hint : '');
          return;
        }

        const d = res.d || {};
        const rate = (ML.CONFIG.ebay && ML.CONFIG.ebay.taxRate) || 0;
        const shipping = Number(d.shipping) || 0;
        const base = Number(d.price) || 0;
        const tax = Math.round(base * rate * 100) / 100;
        const landed = Math.round((base + shipping + tax) * 100) / 100;

        if (form) {
          const set = function (name, value) { const f2 = form.querySelector('[name=' + name + ']'); if (f2) f2.value = value; };
          const key = variantKey(link);
          ML._source = {
            provider: 'ebay',
            itemId: key ? key.id : null,
            variationId: key ? key.variation : null,
            seller: d.seller || null,
            quantity: d.quantity === undefined ? null : d.quantity,
            checkedAt: new Date().toISOString(),
            verified: false
          };
          const sup1 = form.querySelector('[name=sup1]');
          if (sup1 && !String(sup1.value || '').trim()) sup1.value = link;
          gallerySet([d.image].concat(d.images || []));
          set('title', d.title || '');
          set('brand', d.brand || 'eBay');
          set('img', d.image || '');
          set('origin', base);
          set('shipCost', shipping);
          set('weight', 1);
          set('margin', 10);
          recalcCost();
          const cost = form.querySelector('[name=cost]');
          if (cost) cost.dispatchEvent(new Event('input', { bubbles: true }));
          supAnalysis();
        }

        if (msg) {
          msg.textContent = 'Importado: ' + (d.title || '') +
            ' · artículo ' + ML.fmtUSD(base) +
            (shipping ? ' + envío ' + ML.fmtUSD(shipping) : '') +
            ' + tax ' + Math.round(rate * 100) + '% ' + ML.fmtUSD(tax) +
            ' = costo ' + ML.fmtUSD(landed) +
            (usado ? ' · usado el ' + usado : '') +
            (d.seller && d.seller.username ? ' · vendedor ' + d.seller.username + (d.seller.feedback ? ' (' + d.seller.feedback + '%)' : '') : '');
        }
        ML.toast('Producto importado de eBay', 'ok');
      })().catch(function () { if (msg) msg.textContent = 'No se pudo consultar eBay.'; })
        .finally(function () { el.disabled = false; });
      return;
    }
    if (a === 'auth-go') {
      e.preventDefault();
      openAuth(el.getAttribute('data-view'));
      return;
    }
    if (a === 'resend') {
      e.preventDefault();
      if (ML.SB && ML.SB.enabled) {
        ML.SB.resend(el.getAttribute('data-email')).then(function (r) {
          ML.toast(r.ok ? 'Correo reenviado' : 'No se pudo reenviar', r.ok ? 'ok' : 'err');
        });
      }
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
      ML.closeModal();
      S.logout(); updateChrome();
      if (ML.SB && ML.SB.enabled) { ML.SB.signOut().catch(function () {}); ML.remoteOrders = []; }
      if (parse().path === '/cuenta') render();
      ML.toast('Sesión cerrada');
      return;
    }
    if (a === 'open-search') { e.preventDefault(); openSearch(); return; }
    if (a === 'close-modal') { ML.closeModal(); return; }
    if (a === 'copy') { ML.copy(el.getAttribute('data-text') || ''); return; }

    if (a === 'adm-edit') {
      e.preventDefault();
      const prod = S.all().filter(function (x) { return x.id === id; })[0];
      if (!prod) return;
      const form = document.querySelector('[data-form=admin]');
      if (!form) return;
      const set = function (name, value) { const f = form.querySelector('[name=' + name + ']'); if (f) f.value = value; };
      set('editing', prod.id);
      set('title', prod.title);
      set('brand', prod.brand);
      set('cat', prod.cat);
      set('subcat', prod.subcat || '');
      set('cond', prod.cond || '');
      set('availability', prod.availability || 'bajo-pedido');
      set('cost', prod.cost || '');
      set('sub', prod.sub || '');
      gallerySet([prod.img].concat(prod.images || []));
      set('img', prod.img || '');
      set('specs', (prod.specs || []).join('\n'));
      set('details', Object.keys(prod.details || {}).map(function (k) { return k + ': ' + prod.details[k]; }).join('\n'));
      set('origin', prod.origin || '');
      set('weight', prod.weight || 1);
      if (prod.dims) { set('dimL', prod.dims.l || ''); set('dimW', prod.dims.w || ''); set('dimH', prod.dims.h || ''); }
      ML._source = prod.source || {};
      const ver = form.querySelector('[name=verified]');
      if (ver) ver.checked = !!(prod.source && prod.source.verified);
      variantsSet(prod.variants || []);
      const savedLinks = prod.links || [];
      ['sup1', 'sup2', 'sup3'].forEach(function (n, i) { set(n, savedLinks[i] && savedLinks[i].url ? savedLinks[i].url : ''); });
      supAnalysis();
      if (ML.SB && ML.SB.enabled && ML.SB.session) {
        ML.SB.productPrivate(prod.id).then(function (priv) {
          if (!priv || !priv.links) return;
          ['sup1', 'sup2', 'sup3'].forEach(function (n, i) { set(n, priv.links[i] && priv.links[i].url ? priv.links[i].url : ''); });
          supAnalysis();
        });
      }
      const title = document.getElementById('admTitle');
      if (title) title.innerHTML = ML.icon('pencil') + ' Editar producto';
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      ML.toast('Editando ' + prod.brand + ' ' + prod.title);
      return;
    }
    if (a === 'admin-del') {
      e.preventDefault();
      const prod = S.all().filter(function (x) { return x.id === id; })[0];
      const remote = (ML.remoteCatalog || []).some(function (x) { return x.id === id; });
      if (!remote) { S.removeExtra(id); render(); ML.toast('Producto eliminado'); return; }
      ML.openModal('<div class="auth-modal auth-modal--center"><h2 class="auth-modal__title">¿Eliminar producto?</h2><p class="auth-copy">Se borra <strong>' + ML.esc(prod ? prod.brand + ' ' + prod.title : id) + '</strong> del catálogo y su costo interno.</p><div class="form-actions"><button class="btn btn--line" data-action="close-modal">Cancelar</button><button class="btn btn--danger" data-action="adm-del-yes" data-id="' + id + '">Eliminar</button></div></div>', { label: 'Eliminar producto', cls: 'modal--auth' });
      return;
    }
    if (a === 'adm-del-yes') {
      e.preventDefault();
      el.disabled = true;
      ML.SB.deleteProduct(id).then(async function (r) {
        ML.closeModal();
        if (!r.ok) { ML.toast('No se pudo eliminar: ' + r.error, 'err'); return; }
        const fresh = await ML.SB.products();
        S.setCatalog(fresh);
        render();
        ML.toast('Producto eliminado', 'ok');
      });
      return;
    }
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
  document.addEventListener('input', function (e) {
    const t = e.target;
    if (t && /^sup[123]$/.test(t.name || '')) supAnalysis();
    if (t && ['origin', 'shipCost', 'weight', 'dimL', 'dimW', 'dimH', 'margin'].indexOf(t.name) > -1) recalcCost();
    if (t && t.closest && t.closest('#admVariants')) {
      const card = t.closest('.variant');
      const i = Number(card.getAttribute('data-i'));
      const field = t.getAttribute('data-field');
      if (ML._variants && ML._variants[i] && field) {
        ML._variants[i][field] = field === 'stock' ? (t.value === '' ? null : Number(t.value)) : t.value;
        const hidden = $('#admVariantsJson');
        if (hidden) hidden.value = JSON.stringify(ML._variants);
        const st = card.querySelector('[data-status]');
        if (st) st.textContent = variantStatus(ML._variants[i]);
      }
    }
  });

  document.addEventListener('change', function (e) {
    const t = e.target;
    if (t.id === 'admFile' && t.files && t.files.length) {
      galleryUpload(t.files).then(function () { ML.toast('Fotos agregadas', 'ok'); });
      t.value = '';
      return;
    }
    if (t.name === 'delivery') { S.setDelivery(t.value); render(); return; }
    if (t.name === 'pay') { S.setPay(t.value); render(); return; }
    if (t.name === 'address_id') {
      const a = (ML.addresses || []).filter(function (x) { return x.id === t.value; })[0];
      const form = t.closest('form');
      if (!form) return;
      const set = function (name, value) { const el = form.querySelector('[name=' + name + ']'); if (el) el.value = value; };
      if (a) {
        set('state', a.state);
        set('city', a.city);
        set('address', a.address_line || '');
        if (a.phone) set('phone', a.phone);
      } else {
        set('address', '');
      }
      return;
    }
    if (t.getAttribute('data-action') === 'sort') {
      const { q } = parse();
      const base = t.getAttribute('data-base') || '/tienda';
      const params = [];
      if (q.cat) params.push('cat=' + encodeURIComponent(q.cat));
      if (q.q) params.push('q=' + encodeURIComponent(q.q));
      if (t.value !== 'destacado') params.push('sort=' + t.value);
      go(base + (params.length ? '?' + params.join('&') : ''));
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
      const base = mode === 'nuevo' ? '/novedades' : mode === 'ofertas' ? '/ofertas' : '/tienda';
      const params = [];
      if (cat) params.push('cat=' + encodeURIComponent(cat));
      if (q) params.push('q=' + encodeURIComponent(q));
      go(base + (params.length ? '?' + params.join('&') : ''));
      return;
    }
    if (kind === 'shop-filters') {
      e.preventDefault();
      const mode = fd.get('mode') || '';
      const base = mode === 'nuevo' ? '/novedades' : mode === 'ofertas' ? '/ofertas' : '/tienda';
      const params = [];
      const cat = String(fd.get('cat') || '');
      const qq = String(fd.get('q') || '').trim();
      if (cat) params.push('cat=' + encodeURIComponent(cat));
      if (qq) params.push('q=' + encodeURIComponent(qq));
      ['cond', 'avail'].forEach(function (k) {
        const v = String(fd.get(k) || '');
        if (v) params.push(k + '=' + encodeURIComponent(v));
      });
      ['min', 'max'].forEach(function (k) {
        const v = String(fd.get(k) || '').trim();
        if (v && Number(v) > 0) params.push(k + '=' + encodeURIComponent(v));
      });
      const sortNow = parse().q.sort;
      if (sortNow && sortNow !== 'destacado') params.push('sort=' + sortNow);
      go(base + (params.length ? '?' + params.join('&') : ''));
      return;
    }
    if (kind === 'ticket') {
      e.preventDefault();
      const email = (S.state.user && S.state.user.email) || '';
      const subject = String(fd.get('subject') || '').trim();
      const message = String(fd.get('message') || '').trim();
      if (!subject || !message) { ML.toast('Completa asunto y mensaje', 'err'); return; }
      ML.SB.createTicket({ email: email, subject: subject, message: message, order: String(fd.get('order') || '').trim() || null }).then(function (res) {
        if (!res || !res.ok) { ML.toast((res && res.error) || 'No se pudo enviar', 'err'); return; }
        form.reset();
        ML.toast('Ticket ' + res.ref + ' creado. Te respondemos por correo.', 'ok');
        loadMyTickets();
      });
      return;
    }
    if (kind === 'payment') {
      e.preventDefault();
      const ref = form.getAttribute('data-ref');
      const data = {
        method: 'pagomovil',
        bank: String(fd.get('bank') || ''),
        phone: String(fd.get('phone') || ''),
        reference: String(fd.get('reference') || '').trim(),
        date: String(fd.get('date') || ''),
        amount: Number(fd.get('amount')) || 0,
        at: new Date().toISOString()
      };
      if (!data.reference) { ML.toast('Escribe el número de referencia', 'err'); return; }
      ML.SB.submitPayment(ref, data).then(function (res) {
        if (res && res.ok) {
          const local = (S.state.orders || []).filter(function (o) { return o.ref === ref; })[0];
          if (local) { local.paymentRef = Object.assign({}, data, { verdict: res.verdict, difference: res.difference }); local.paymentStatus = 'pendiente'; S.save(); }
          if (res.verdict === 'excedente') {
            ML.toast('Registramos tu pago. Pagaste ' + ML.fmtUSD(res.difference) + ' de más: te devolvemos la diferencia.', 'ok');
          } else {
            ML.toast('Referencia enviada. La verificamos en breve.', 'ok');
          }
          render();
          return;
        }
        if (res && res.error === 'monto incompleto') {
          ML.toast('El monto está por debajo del total: faltan ' + Math.round(res.missing * 100) / 100 + ' Bs. Si fue un error, te devolvemos el 100%.', 'err');
          return;
        }
        ML.toast((res && res.error) || 'No se pudo registrar', 'err');
      });
      return;
    }
    if (kind === 'smart') {
      e.preventDefault();
      const cfg = Object.assign({}, (ML.settings && ML.settings.smartcart) || (ML.SMART ? ML.SMART.cfg : {}));
      const tiers = [];
      for (let i = 0; i < 3; i++) {
        const min = Number(fd.get('t' + i + 'min'));
        const off = Number(fd.get('t' + i + 'off'));
        if (min > 0 && off > 0) tiers.push({ min: min, off: off });
      }
      cfg.tiers = tiers;
      cfg.enabled = true;
      ML.SB.saveSetting('smartcart', cfg).then(function (r) {
        if (!r.ok) { ML.toast('No se pudo guardar', 'err'); return; }
        ML.settings = ML.settings || {};
        ML.settings.smartcart = cfg;
        ML.SMART.load(cfg);
        ML.toast('Niveles de SmartCart actualizados', 'ok');
        render();
      });
      return;
    }
    if (kind === 'margins') {
      e.preventDefault();
      const rows = ML.CATS.map(function (c) {
        return { category: c, margin_pct: Number(fd.get('m_' + encodeURIComponent(c))) || 0 };
      });
      ML.SB.saveCategoryMargins(rows).then(function (r) {
        if (!r.ok) { ML.toast('No se pudo guardar', 'err'); return; }
        rows.forEach(function (x) { ML.margins[x.category] = x.margin_pct; });
        ML.toast('Márgenes actualizados', 'ok');
      });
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
      if (S.order(ref)) { go('/pedido/') + ref; return; }
      if (ML.SB && ML.SB.enabled && email) {
        try {
          const found = await ML.SB.trackOrder(ref, email);
          if (found) {
            ML.remoteOrders = (ML.remoteOrders || []).concat([found]);
            go('/pedido/') + ref;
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
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      authMsg('');
      try {
        if (!(ML.SB && ML.SB.enabled)) {
          if (mode === 'login') {
            const u = S.findUser(email, pass);
            if (u) S.login(u.email, u.name); else S.login(email, email.split('@')[0]);
          } else if (mode === 'register') {
            const meta = collectMeta(fd);
            S.registerUser({ name: meta.name, email: email, pass: pass });
            S.login(email, meta.name);
            S.saveProfile({ phone: meta.phone, city: meta.city, address: S.state.profile.address });
          }
          ML.closeModal();
          ML.toast('Cuenta lista', 'ok');
          updateChrome();
          if (parse().path === '/cuenta' || parse().path === '/checkout') render();
          return;
        }

        if (mode === 'login') {
          const left = guardLeft(email);
          if (left > 0) { authMsg('Demasiados intentos. Espera ' + Math.ceil(left / 60000) + ' minuto(s).', 'err'); return; }
          const r = await ML.SB.signIn(email, pass);
          if (!r.ok) {
            const n = guardFail(email);
            authMsg(authError(r.error) + (n >= 3 ? ' Espera un minuto antes de reintentar.' : ''), 'err');
            return;
          }
          guardClear();
          const u = ML.SB.user();
          S.login(u ? u.email : email, u ? u.name : '');
          await loadIdentity();
          await syncCart();
          ML.closeModal();
          ML.toast('Bienvenido', 'ok');
          updateChrome();
          const p = parse().path;
          if (p === '/cuenta' || p === '/checkout' || p === '/admin') render();
          setTimeout(maybeCompleteProfile, 500);
          return;
        }

        if (mode === 'register') {
          const meta = collectMeta(fd);
          if (!/^[VE]-?\d{6,9}$/.test(meta.cedula)) { authMsg('La cédula debe ser V-12345678 o E-12345678.', 'err'); return; }
          if (!/^0\d{3}[- ]?\d{7}$/.test(meta.phone.replace(/\s+/g, ' '))) { authMsg('Revisa el teléfono: 0414 123 4567.', 'err'); return; }
          if (!meta.terms) { authMsg('Acepta los términos y la política de privacidad.', 'err'); return; }
          const r = await ML.SB.signUp(email, pass, meta);
          if (!r.ok) { authMsg(authError(r.error), 'err'); return; }
          if (r.needsConfirmation) { showConfirm(email); return; }
          const u = ML.SB.user();
          S.login(u.email, u.name);
          await loadIdentity();
          ML.closeModal();
          ML.toast('Cuenta creada', 'ok');
          updateChrome();
          if (parse().path === '/cuenta' || parse().path === '/checkout') render();
          return;
        }

        if (mode === 'forgot') {
          const r = await ML.SB.recover(email);
          if (!r.ok) { authMsg(authError(r.error), 'err'); return; }
          authMsg('Te enviamos un enlace a ' + email + '. Revisa también el spam.', 'ok');
          form.reset();
          return;
        }

        if (mode === 'reset') {
          const p2 = String(fd.get('pass2') || '');
          if (pass !== p2) { authMsg('Las contraseñas no coinciden.', 'err'); return; }
          const r = await ML.SB.updatePassword(pass);
          if (!r.ok) { authMsg(authError(r.error), 'err'); return; }
          ML.closeModal();
          ML.toast('Contraseña actualizada', 'ok');
          return;
        }
      } finally {
        if (btn) btn.disabled = false;
      }
      return;
    }
    if (kind === 'address') {
      e.preventDefault();
      const id = form.getAttribute('data-id') || '';
      const data = {
        label: String(fd.get('label') || '').trim() || 'Casa',
        carrier: 'zoom',
        state: String(fd.get('state') || ''),
        city: String(fd.get('city') || ''),
        branch_id: String(fd.get('branch_id') || '') || null,
        address_line: String(fd.get('address_line') || '').trim(),
        phone: String(fd.get('phone') || '').trim()
      };
      if (!data.state || !data.city) { ML.toast('Falta estado o ciudad', 'err'); return; }
      const wantDefault = !!fd.get('is_default');
      const btn = form.querySelector('button[type=submit]');
      if (btn) btn.disabled = true;
      const finish = async function (res) {
        if (!res.ok) { if (btn) btn.disabled = false; ML.toast(res.error || 'No se pudo guardar', 'err'); return; }
        const targetId = id || (res.address && res.address.id);
        if (wantDefault && targetId) await ML.SB.setDefaultAddress(targetId);
        await reloadAddresses();
        ML.closeModal();
        render();
        ML.toast(id ? 'Dirección actualizada' : 'Dirección agregada', 'ok');
      };
      (id ? ML.SB.updateAddress(id, data) : ML.SB.addAddress(data)).then(finish);
      return;
    }
    if (kind === 'prefs') {
      e.preventDefault();
      const patch = {
        notify_email: !!fd.get('notify_email'),
        notify_whatsapp: !!fd.get('notify_whatsapp'),
        notify_news: !!fd.get('notify_news')
      };
      ML.SB.updateProfile(patch).then(function (r) {
        if (!r.ok) { ML.toast('No se pudo guardar', 'err'); return; }
        ML.profile = Object.assign(ML.profile || {}, patch);
        ML.toast('Preferencias guardadas', 'ok');
      });
      return;
    }
    if (kind === 'complete') {
      e.preventDefault();
      const cedula = String(fd.get('cedula') || '').trim().toUpperCase();
      const phone = String(fd.get('phone') || '').trim();
      const carrier = 'zoom';
      const state = String(fd.get('state') || '');
      const city = String(fd.get('city') || '');
      const branchId = String(fd.get('branch_id') || '');
      const terms = !!fd.get('terms');
      if (!/^[VE]-?\d{6,9}$/.test(cedula)) { ML.toast('Revisa la cédula: V-12345678', 'err'); return; }
      if (!/^0\d{3}[- ]?\d{7}$/.test(phone)) { ML.toast('Revisa el teléfono: 0414 123 4567', 'err'); return; }
      if (!terms) { ML.toast('Acepta los términos para continuar', 'err'); return; }
      const btn = form.querySelector('button[type=submit]');
      if (btn) btn.disabled = true;
      try {
        const r = await ML.SB.updateProfile({
          cedula: cedula, phone: phone, carrier: 'zoom', state: state, city: city,
          branch_id: branchId || null,
          terms_accepted_at: terms ? new Date().toISOString() : null
        });
        if (!r.ok) { ML.toast('No se pudo guardar. Intenta de nuevo.', 'err'); return; }
        ML.profile = Object.assign(ML.profile || {}, {
          cedula: cedula, phone: phone, carrier: carrier, state: state, city: city, branch_id: branchId || null
        });
        ML.closeModal();
        ML.toast('Perfil completo', 'ok');
        updateChrome();
        render();
      } finally {
        if (btn) btn.disabled = false;
      }
      return;
    }
    if (kind === 'profile') {
      e.preventDefault();
      const name = String(fd.get('name') || '').trim();
      const cedula = String(fd.get('cedula') || '').trim().toUpperCase();
      const carrier = String(fd.get('carrier') || '');
      const phone = String(fd.get('phone') || '');
      const city = String(fd.get('city') || '');
      if (name) S.state.user.name = name;
      S.saveProfile({ phone: phone, city: city, address: fd.get('address') });
      if (ML.SB && ML.SB.enabled && ML.SB.session) {
        try {
          const r = await ML.SB.updateProfile({ name: name, cedula: cedula || null, carrier: carrier || null, phone: phone || null, city: city || null });
          if (!r.ok) { ML.toast('No se pudo guardar en el servidor', 'err'); return; }
          ML.profile = Object.assign(ML.profile || {}, { name: name, cedula: cedula, carrier: carrier, phone: phone, city: city });
        } catch (err) { ML.toast('No se pudo guardar en el servidor', 'err'); return; }
      }
      updateChrome();
      ML.toast('Datos guardados', 'ok');
      render();
      return;
    }
    if (kind === 'checkout') {
      e.preventDefault();
      if (ML._submitting) return;
      if (!S.cartLines().length) { go('/carrito'); return; }
      if (ML.cartCheck && ML.cartCheck.length) {
        ML.toast('Acepta los cambios del carrito antes de pagar', 'err');
        go('/carrito');
        return;
      }
      if (!form.checkValidity()) { form.reportValidity(); return; }

      ML._submitting = true;
      const submitBtn = form.querySelector('[type=submit]');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.dataset.label = submitBtn.textContent; submitBtn.textContent = 'Confirmando…'; }

      // firma del carrito: evita pedidos duplicados por doble clic o reintento
      const firma = JSON.stringify(S.state.cart.map(function (l) { return [l.id, l.variantId, l.qty]; }).sort());
      if (ML._lastFirma === firma && Date.now() - (ML._lastOrderAt || 0) < 60000) {
        ML._submitting = false;
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitBtn.dataset.label || 'Confirmar'; }
        ML.toast('Ese pedido ya se registró. Revisa tu cuenta.', 'err');
        return;
      }

      // disponibilidad y precio frescos justo antes de cobrar
      if (ML.SB && ML.SB.enabled) {
        try {
          const fresh = await ML.SB.products();
          if (!fresh) throw new Error('sin catálogo');
          S.setCatalog(fresh);
          const cambios = S.checkCart();
          if (cambios.length) {
            ML.cartCheck = cambios;
            ML._submitting = false;
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitBtn.dataset.label || 'Confirmar'; }
            ML.toast('El carrito cambió. Revisa antes de pagar.', 'err');
            go('/carrito');
            return;
          }
        } catch (err) {
          ML._submitting = false;
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitBtn.dataset.label || 'Confirmar'; }
          ML.toast('No pudimos verificar disponibilidad. Intenta de nuevo.', 'err');
          return;
        }
      }
      const opts = S.deliveryOptions();
      const chosen = String(fd.get('delivery') || '');
      S.setDelivery(opts.indexOf(chosen) > -1 ? chosen : (opts[0] || 'express'));
      const customer = {
        name: String(fd.get('name') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        state: String(fd.get('state') || ''),
        city: String(fd.get('city') || '').trim(),
        address: String(fd.get('address') || '').trim(),
        notes: String(fd.get('notes') || '').trim(),
        address_id: String(fd.get('address_id') || '') || null
      };
      S.saveProfile({ phone: customer.phone, city: customer.city, address: customer.address });
      if (ML.SB && ML.SB.enabled) {
        const items = S.cartLines().map(function (l) { return { id: l.p.id, price: l.price || l.p.price, qty: l.qty }; });
        const ok = await ML.SB.orderProfitOk(items);
        if (!ok) {
          ML.toast('Este pedido no alcanza el beneficio mínimo. Agrega otra pieza o escríbenos.', 'err');
          return;
        }
      }
      const order = S.createOrder(customer, String(fd.get('pay') || 'pagomovil'));
      ML._lastFirma = firma;
      ML._lastOrderAt = Date.now();
      sendMail('order_received', order.customer && order.customer.email, {
        ref: order.ref,
        items: order.items,
        total: order.total,
        totalBs: order.totalBs
      });
      ML._submitting = false;
      if (ML.SB && ML.SB.enabled) {
        try { await ML.SB.createOrder(order); } catch (err) { console.warn('pedido local, fallo remoto:', err.message); }
        try { await ML.SB.rest('rpc/record_order_costs', { method: 'POST', body: { p_ref: order.ref } }); } catch (err) {}
        const conVariante = (order.items || []).filter((it) => it.variantId);
        for (const it of conVariante) {
          try { await ML.SB.decrementStock(it.id, it.variantId, it.qty); } catch (err) {}
        }
        if (conVariante.length) {
          setTimeout(async function () {
            try { const fresh = await ML.SB.products(); if (fresh && fresh.length) S.setCatalog(fresh); } catch (err) {}
          }, 1200);
        }
      }
      go('/pedido/') + order.ref;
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
      const catSel = String(fd.get('cat') || 'Tecnología');
      const margin = Number(fd.get('margin')) || (ML.margins && ML.margins[catSel] !== undefined ? Number(ML.margins[catSel]) : 0);
      const editingId = String(fd.get('editing') || '');
      const existingProd = editingId ? S.all().filter((x) => x.id === editingId)[0] : null;
      // al editar sin costo nuevo, conserva el precio actual
      const price = cost > 0 ? Math.round(cost * (1 + margin / 100) * 100) / 100 : (existingProd ? existingProd.price : 0);
      const delivery = [];
      if (fd.get('express')) delivery.push('express');
      if (fd.get('smart')) delivery.push('smart');
      const slugBase = (brand + ' ' + title).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const slug = slugBase.slice(0, 48) + '-' + Date.now().toString(36).slice(-4);
      const suppliers = String(fd.get('suppliers') || '').split('\n').map((s) => s.trim()).filter(Boolean);
      const variantsList = (ML._variants || []).filter(function (v) { return v.label || v.link; }).map(function (v) {
        const hasStock = v.stock !== undefined && v.stock !== null && v.stock !== '';
        const stock = hasStock ? Math.max(0, Number(v.stock) || 0) : null;
        return { id: v.id, label: v.label, condition: v.condition, link: v.link, backup1: v.backup1, backup2: v.backup2, cost: Number(v.cost) || 0, price: Number(v.price) || 0, image: v.image, stock: stock, active: hasStock ? stock > 0 : v.active !== false };
      });
      const linkList = ['sup1', 'sup2', 'sup3'].map(function (n, i) {
        const url = String(fd.get(n) || '').trim();
        if (!url) return null;
        const k = variantKey(url);
        return { url: url, label: 'Proveedor ' + (i + 1), itemId: k ? k.id : null, variationId: k ? k.variation : null };
      }).filter(Boolean);
      const specs = String(fd.get('specs') || '').split('\n').map((s) => s.trim()).filter(Boolean);
      const details = {};
      String(fd.get('details') || '').split('\n').forEach(function (line) {
        const m2 = line.match(/^\s*([^:]{2,40}):\s*(.+)$/);
        if (m2) details[m2[1].trim()] = m2[2].trim();
      });
      const product = {
        id: slug, slug: slug, brand: brand, title: title,
        images: (ML._gallery || []).slice(),
        sub: String(fd.get('sub') || '').trim() || 'Producto seleccionado',
        cat: String(fd.get('cat') || 'Tecnología'),
        subcat: String(fd.get('subcat') || '').trim(),
        cond: String(fd.get('cond') || 'Como nuevo — sin uso'),
        availability: String(fd.get('availability') || 'bajo-pedido'),
        delivery: delivery.length ? delivery : ['express'],
        price: price, compare: 0, cost: cost,
        img: (ML._gallery || [])[0] || String(fd.get('img') || '').trim() || 'assets/img/placeholder.svg',
        added: new Date().toISOString().slice(0, 10),
        tags: ['nuevo'],
        specs: specs.length ? specs : ['Producto importado', 'Revisado antes de enviar'],
        details: details,
        weight: Number(fd.get('weight')) || null,
        dims: { l: Number(fd.get('dimL')) || 0, w: Number(fd.get('dimW')) || 0, h: Number(fd.get('dimH')) || 0 },
        marginPct: Number(fd.get('margin')) || 10,
        breakdown: ML._costBreak || null,
        links: linkList,
        source: Object.assign({}, ML._source || {}, { verified: !!fd.get('verified') }),
        variants: variantsList,
        supplier: { name: (linkList[0] && linkList[0].label) || 'Proveedor por definir', url: (linkList[0] && linkList[0].url) || '', links: suppliers }
      };
      const editing = String(fd.get('editing') || '');
      if (ML.SB && ML.SB.enabled && ML.SB.session && (S.state.roles || []).indexOf('admin') > -1 && editing) {
        const btn = form.querySelector('button[type=submit]');
        if (btn) btn.disabled = true;
        const upd = await ML.SB.updateProduct(editing, {
          brand: brand, title: title, subtitle: product.sub, category: product.cat, subcategory: product.subcat || null,
          condition: product.cond, availability: product.availability,
          price_usd: price, image_url: product.img, specs: product.specs, deliveries: product.delivery,
          source: Object.assign({}, ML._source || {}, { verified: !!fd.get('verified') })
        });
        if (btn) btn.disabled = false;
        if (!upd.ok) { ML.toast('No se pudo actualizar: ' + upd.error, 'err'); return; }
        if (cost) await ML.SB.setCost(editing, cost, product.supplier.name, product.supplier.url, product.breakdown);
        await ML.SB.addHistory(editing, { cost_usd: cost || null, price_usd: price, margin: (product.marginPct || 0) / 100, rate_bs: ML.FX.applied, source: 'admin' });
        const listUpd = await ML.SB.products();
        if (listUpd && listUpd.length) S.setCatalog(listUpd);
        ML.toast('“' + brand + ' ' + title + '” actualizado', 'ok');
        render();
        return;
      }
      if (ML.SB && ML.SB.enabled && ML.SB.session && (S.state.roles || []).indexOf('admin') > -1) {
        const btn = form.querySelector('button[type=submit]');
        if (btn) btn.disabled = true;
        const res = await ML.SB.createProduct(product);
        if (btn) btn.disabled = false;
        if (!res.ok) {
          ML.toast('No se pudo guardar: ' + res.error, 'err');
          return;
        }
        await ML.SB.setCost(res.product.id, cost, product.supplier.name, product.supplier.url, product.breakdown);
        await ML.SB.addHistory(res.product.id, { cost_usd: cost || null, price_usd: price, margin: (product.marginPct || 0) / 100, rate_bs: ML.FX.applied, source: 'admin' });
        const fresh = await ML.SB.products();
        if (fresh && fresh.length) S.setCatalog(fresh);
        ML.toast('“' + brand + ' ' + title + '” guardado en Supabase', 'ok');
        render();
        return;
      }
      S.addExtra(product);
      ML.toast('“' + brand + ' ' + title + '” ya está en el catálogo', 'ok');
      render();
      return;
    }
  });

  /* ---------- ESC ---------- */
  document.addEventListener('paste', function (e) {
    const t = e.target;
    if (!t || t.id !== 'admImgUrl') return;
    const data = e.clipboardData;
    if (!data) return;
    const file = data.files && data.files[0];
    if (file && /^image\//.test(file.type)) {
      e.preventDefault();
      galleryUpload([file]);
      return;
    }
    const text = String(data.getData('text') || '').trim();
    if (/^https?:\/\/\S+$/i.test(text)) {
      e.preventDefault();
      galleryAdd(text);
      t.value = '';
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      const root = $('#modal-root');
      if (root && root.children.length) ML.closeModal();
    }
  });

  /* ---------- proveedores y variantes ---------- */
  function variantKey(url) {
    const raw = String(url || '').trim();
    if (!raw) return null;
    const m = raw.match(/\/itm\/(?:[^/?#]+\/)?(\d{9,15})/);
    const id = m ? m[1] : (/^\d{9,15}$/.test(raw) ? raw : null);
    if (!id) return null;
    let variation = null;
    try { variation = new URL(raw).searchParams.get('var'); } catch (e) {}
    return { id: id, variation: variation || null, key: id + '|' + (variation || '0') };
  }

  function supAnalysis() {
    const form = document.querySelector('[data-form=admin]');
    const el = $('#supStatus');
    if (!form || !el) return;
    const keys = ['sup1', 'sup2', 'sup3']
      .map(function (n) { const i = form.querySelector('[name=' + n + ']'); return i ? i.value.trim() : ''; })
      .filter(Boolean).map(variantKey).filter(Boolean);
    if (!keys.length) { el.textContent = 'Los respaldos solo se usan si son la misma variante.'; el.className = 'hint'; return; }
    const sameKey = keys.every(function (k) { return k.key === keys[0].key; });
    const sameItem = keys.every(function (k) { return k.id === keys[0].id; });
    if (sameKey) { el.textContent = 'Mismo artículo y variante: el respaldo es seguro.'; el.className = 'hint hint--ok'; }
    else if (sameItem) { el.textContent = 'Mismo artículo, distinta variante (color o talla): NO se usará como respaldo.'; el.className = 'hint hint--warn'; }
    else { el.textContent = 'Son artículos distintos: cada enlace es un producto diferente.'; el.className = 'hint hint--warn'; }
  }

  async function ebayLookup(link) {
    const r = await fetch('/api/ebay/lookup?url=' + encodeURIComponent(link));
    const d = await r.json().catch(function () { return {}; });
    return { ok: r.ok, d: d };
  }

  /* ---------- motor de costos (admin) ---------- */
  function recalcCost() {
    const form = document.querySelector('[data-form=admin]');
    if (!form || !ML.COST) return;
    const val = function (n) { const el = form.querySelector('[name=' + n + ']'); return el ? Number(el.value) || 0 : 0; };
    const origin = val('origin');
    if (!origin) return;
    const out = ML.COST.compute({
      price: origin,
      shipping: val('shipCost'),
      weightLb: val('weight'),
      dims: { l: val('dimL'), w: val('dimW'), h: val('dimH') },
      margin: val('margin') / 100
    });
    const cost = form.querySelector('[name=cost]');
    if (cost) cost.value = out.cost;
    const margin = form.querySelector('[name=margin]');
    if (margin && !margin.value) margin.value = 10;
    const priceEl = $('#admPrice');
    if (priceEl) priceEl.textContent = ML.fmtUSD(out.sale);
    const profitEl = $('#admProfit');
    if (profitEl) profitEl.textContent = 'Beneficio ' + ML.fmtUSD(out.profit);
    const box = $('#costBreak');
    if (box) {
      box.hidden = false;
      box.innerHTML = [
        ['Origen', out.price],
        ['Envío USA', out.shipping],
        ['Tax ' + Math.round(ML.COST.cfg.taxRate * 100) + '%', out.tax],
        ['Protección', out.protection],
        ['Flete ' + out.weightBillable + ' lb', out.freight],
        ['Reservas', out.reserves],
        ['Comisión', out.fees],
        ['Costo real', out.cost]
      ].map(function (row) {
        return '<div><span>' + row[0] + '</span><strong>' + ML.fmtUSD(row[1]) + '</strong></div>';
      }).join('');
    }
    ML._costBreak = out;
  }

  async function loadAdminRequests() {
    const box = document.getElementById('admRequests');
    if (!box || !(ML.SB && ML.SB.enabled && ML.SB.session)) return;
    const rows = await ML.SB.adminRequests();
    if (!rows || !rows.length) { box.innerHTML = '<span class="hint">Sin solicitudes.</span>'; return; }
    box.innerHTML = rows.map(function (r) {
      return '<div class="ticket-row"><div class="ticket-row__main"><strong>' + ML.esc(r.name || r.email || 'Solicitud') + '</strong>' +
        '<span>' + new Date(r.created_at).toLocaleDateString('es-VE') + ' · ' + ML.esc(r.email || '') + '</span>' +
        '<p>' + ML.esc(r.message || r.query || '') + '</p></div>' +
        '<div class="ticket-row__act"><span class="tag">' + ML.esc(r.status || 'nueva') + '</span>' +
        (r.status === 'atendida' ? '' : '<button class="btn btn--line btn--xs" data-action="request-done" data-id="' + ML.esc(r.id) + '">Atendida</button>') +
        '</div></div>';
    }).join('');
  }

  async function loadAdminUsers() {
    const box = document.getElementById('admUsers');
    if (!box || !(ML.SB && ML.SB.enabled && ML.SB.session)) return;
    const rows = await ML.SB.adminProfiles();
    if (!rows || !rows.length) { box.innerHTML = '<span class="hint">Sin usuarios.</span>'; return; }
    box.innerHTML = rows.map(function (u) {
      return '<div class="ticket-row"><div class="ticket-row__main"><strong>' + ML.esc(u.name || 'Sin nombre') + '</strong>' +
        '<span>' + ML.esc(u.cedula || '') + ' · ' + ML.esc(u.phone || '') + ' · ' + new Date(u.updated_at).toLocaleDateString('es-VE') + '</span></div>' +
        '<div class="ticket-row__act"><select data-action="role-change" data-user="' + ML.esc(u.id) + '">' +
          ['customer', 'support', 'admin'].map(function (r) { return '<option value="' + r + '"' + (u.role === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') +
        '</select></div></div>';
    }).join('');
  }

  async function loadAdminAudit() {
    const box = document.getElementById('admAudit');
    if (!box || !(ML.SB && ML.SB.enabled && ML.SB.session)) return;
    const rows = await ML.SB.audit(40);
    if (!rows || !rows.length) { box.innerHTML = '<span class="hint">Sin eventos.</span>'; return; }
    box.innerHTML = '<div class="ticket-list">' + rows.map(function (x) {
      return '<div class="ticket-row"><div class="ticket-row__main"><strong>' + ML.esc(x.action) + '</strong>' +
        '<span>' + new Date(x.at).toLocaleString('es-VE') + (x.target ? ' · ' + ML.esc(x.target) : '') + '</span></div></div>';
    }).join('') + '</div>';
  }

  async function loadAdminStats() {
    const box = document.getElementById('admStats');
    if (!box || !(ML.SB && ML.SB.enabled && ML.SB.session)) return;
    try {
      const orders = (await ML.SB.adminOrders()) || [];
      const tickets = (await ML.SB.adminTickets()) || [];
      const vendido = orders.reduce(function (a2, o) { return a2 + (Number(o.total_eur) || 0); }, 0);
      const porVerificar = orders.filter(function (o) { return o.payment_status !== 'confirmado' && o.payment_ref; }).length;
      const abiertos = tickets.filter(function (x) { return x.status !== 'resuelto'; }).length;
      const cards = [
        ['Productos activos', S.all().length],
        ['Pedidos', orders.length],
        ['Por verificar pago', porVerificar],
        ['Tickets abiertos', abiertos],
        ['Vendido USD', Math.round(vendido * 100) / 100]
      ];
      box.innerHTML = cards.map(function (c) {
        return '<div class="stat"><span>' + c[0] + '</span><strong>' + c[1] + '</strong></div>';
      }).join('');
    } catch (e) { box.innerHTML = '<span class="hint">Sin datos.</span>'; }
  }

  async function exportOrders() {
    const rows = (await ML.SB.adminOrders()) || [];
    const head = ['Pedido', 'Fecha', 'Cliente', 'Correo', 'Total USD', 'Total Bs', 'Pago', 'Estado', 'Referencia'];
    const body = rows.map(function (o) {
      const c = o.customer || {};
      return [o.ref, new Date(o.created_at).toISOString().slice(0, 10), c.name || '', c.email || '',
        Number(o.total_eur) || 0, Number(o.total_bs) || 0, o.payment_status || '', o.status || '',
        (o.payment_ref && o.payment_ref.reference) || '']
        .map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(';');
    });
    const csv = [head.join(';')].concat(body).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'traevoo-pedidos-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    ML.toast('Pedidos exportados', 'ok');
  }

  async function loadAdminTickets() {
    const box = document.getElementById('admTickets');
    if (!box || !(ML.SB && ML.SB.enabled && ML.SB.session)) return;
    const rows = await ML.SB.adminTickets();
    if (!rows || !rows.length) { box.innerHTML = '<span class="hint">Sin tickets abiertos.</span>'; return; }
    box.innerHTML = rows.map(function (tk) {
      return '<div class="ticket-row"><div class="ticket-row__main"><strong>' + ML.esc(tk.subject) + '</strong>' +
        '<span>' + ML.esc(tk.email) + (tk.order_ref ? ' · ' + ML.esc(tk.order_ref) : '') + ' · ' + new Date(tk.created_at).toLocaleDateString('es-VE') + '</span>' +
        '<p>' + ML.esc(tk.message) + '</p></div>' +
        '<div class="ticket-row__act"><span class="tag">' + ML.esc(tk.status) + '</span>' +
          '<button class="btn btn--line btn--xs" data-action="ticket-status" data-ref="' + ML.esc(tk.ref) + '" data-status="en-proceso">En proceso</button>' +
          '<button class="btn btn--primary btn--xs" data-action="ticket-status" data-ref="' + ML.esc(tk.ref) + '" data-status="resuelto">Resuelto</button>' +
        '</div></div>';
    }).join('');
  }

  async function loadMyTickets() {
    const box = document.getElementById('myTickets');
    if (!box || !(ML.SB && ML.SB.enabled && ML.SB.session)) return;
    const rows = await ML.SB.myTickets();
    if (!rows || !rows.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<h3 class="sub-title" style="margin-top:18px">Mis tickets</h3><div class="ticket-list">' + rows.map(function (tk) {
      return '<div class="ticket-row"><div class="ticket-row__main"><strong>' + ML.esc(tk.subject) + '</strong>' +
        '<span class="mono">' + ML.esc(tk.ref) + ' · ' + new Date(tk.created_at).toLocaleDateString('es-VE') + '</span></div>' +
        '<span class="tag">' + ML.esc(tk.status) + '</span></div>';
    }).join('') + '</div>';
  }

  async function openInvoice(ref) {
    const o = await ML.SB.orderByRef(ref);
    if (!o) { ML.toast('No se encontró el pedido', 'err'); return; }
    const inv = o.invoice || null;
    const num = inv && inv.number ? inv.number : 'TRV-' + String(o.ref).replace('TRV-', '');
    const items = (o.items || []).map(function (it) {
      return '<tr><td>' + ML.esc(it.title) + (it.variant ? ' · ' + ML.esc(it.variant) : '') + '</td><td>' + (it.qty || 1) + '</td><td>' + ML.fmtUSD(Number(it.price) || 0) + '</td></tr>';
    }).join('');
    const html = '<div class="invoice" id="invoiceBox">' +
      '<div class="invoice__head"><img src="brand/logo-horizontal.svg" alt="traevoo"><div><strong>Comprobante de compra</strong><span class="mono">' + ML.esc(num) + '</span></div></div>' +
      '<p class="invoice__meta">' + new Date(o.created_at).toLocaleString('es-VE') + ' · ' + ML.esc((o.customer && (o.customer.name || o.customer.email)) || '') + '<br>Pago: ' + ML.esc(o.payment_status === 'confirmado' ? 'confirmado' : 'pendiente') + ' · Método: ' + ML.esc(o.pay_method || '') + '</p>' +
      '<table class="invoice__table"><thead><tr><th>Artículo</th><th>Cant.</th><th>Precio</th></tr></thead><tbody>' + items + '</tbody></table>' +
      '<div class="invoice__totals"><div><span>Total</span><strong>' + ML.fmtUSD(Number(o.total_eur) || 0) + '</strong></div>' +
      '<div><span>Total en Bs</span><strong>Bs ' + (Number(o.total_bs) || 0).toLocaleString('es-VE', { maximumFractionDigits: 2 }) + '</strong></div></div>' +
      '<p class="invoice__note">Documento de respaldo de la compra. No sustituye una factura fiscal.</p>' +
      '</div>';
    ML.openModal(html + '<div class="form-actions" style="margin-top:14px"><button class="btn btn--line" data-action="close-modal">Cerrar</button><button class="btn btn--primary" data-action="invoice-print">Imprimir</button></div>', { label: 'Comprobante', cls: 'modal--auth modal--wide' });
    if (ML.SB.setInvoice) ML.SB.setInvoice(ref, { number: num, at: new Date().toISOString() });
  }

  const FUL_STATUS = ['pendiente', 'comprado', 'en-transito', 'recibido', 'inspeccionado', 'entregado', 'incidencia', 'cancelado'];

  async function openOrderModal(ref) {
    if (!ML.SB || !ML.SB.enabled) return;
    const rows = await ML.SB.rest('orders?select=ref,items,fulfillment,customer,total_eur,payment_status,status&ref=eq.' + encodeURIComponent(ref));
    const o = (rows || [])[0];
    if (!o) { ML.toast('No se encontró el pedido', 'err'); return; }
    const ful = o.fulfillment || {};
    const rowsHtml = (o.items || []).map(function (it, i) {
      const id = it.id + (it.variantId ? '::' + it.variantId : '');
      const f = ful[id] || ful[it.id] || {};
      return '<div class="ful-line" data-item="' + ML.esc(id) + '">' +
        '<div class="ful-line__head"><strong>' + ML.esc(it.title) + '</strong><span class="mono">×' + (it.qty || 1) + ' · ' + ML.fmtUSD(Number(it.price) || 0) + '</span></div>' +
        '<div class="ful-grid">' +
          '<label><span>Estado</span><select data-f="status">' + FUL_STATUS.map(function (s) { return '<option' + (f.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
          '<label><span>Proveedor</span><input data-f="supplier" value="' + ML.esc(f.supplier || '') + '"></label>' +
          '<label><span>Ref. compra</span><input data-f="purchaseRef" value="' + ML.esc(f.purchaseRef || '') + '"></label>' +
          '<label><span>Tracking</span><input data-f="tracking" value="' + ML.esc(f.tracking || '') + '"></label>' +
          '<label><span>Costo real US$</span><input data-f="cost" type="number" step="0.01" value="' + (f.cost || '') + '"></label>' +
          '<label><span>ETA</span><input data-f="eta" type="date" value="' + ML.esc(f.eta || '') + '"></label>' +
        '</div>' +
        '<input data-f="incident" placeholder="Incidencia o nota (defecto, retraso, cambio de proveedor)" value="' + ML.esc(f.incident || '') + '">' +
        '<div class="ful-line__foot"><button class="btn btn--primary btn--xs" data-action="line-save" data-ref="' + ML.esc(o.ref) + '" data-item="' + ML.esc(id) + '">Guardar línea</button>' +
          '<button class="btn btn--line btn--xs" data-action="line-sub" data-ref="' + ML.esc(o.ref) + '" data-item="' + ML.esc(id) + '">Proponer cambio</button>' +
          '<button class="btn btn--line btn--xs" data-action="line-invoice" data-ref="' + ML.esc(o.ref) + '">Comprobante</button>' +
          '<small class="hint">' + (f.history && f.history.length ? 'Último: ' + ML.esc((f.history[f.history.length - 1].status || '') + ' · ' + new Date(f.history[f.history.length - 1].at).toLocaleDateString('es-VE')) : 'Sin eventos') + '</small></div>' +
      '</div>';
    }).join('');

    ML.openModal('<div class="ful-modal"><button class="modal__x" data-action="close-modal" aria-label="Cerrar">' + ML.icon('x') + '</button>' +
      '<h2 class="auth-modal__title">Pedido <span class="mono">' + ML.esc(o.ref) + '</span></h2>' +
      '<p class="auth-copy">' + ML.esc((o.customer && (o.customer.name || o.customer.email)) || '') + ' · ' + ML.fmtUSD(Number(o.total_eur) || 0) + ' · pago ' + ML.esc(o.payment_status || '') + '</p>' +
      rowsHtml +
      (o.payment_status === 'confirmado' ? '<div class="ful-line__foot" style="margin-top:14px"><button class="btn btn--line btn--xs" data-action="refund" data-ref="' + ML.esc(o.ref) + '">Reembolsar total</button></div>' : '') +
      '</div>', { label: 'Pedido', cls: 'modal--auth modal--wide' });
  }

  async function loadAdminOrders() {
    const box = document.getElementById('admOrders');
    if (!box || !(ML.SB && ML.SB.enabled && ML.SB.session)) return;
    const rows = await ML.SB.adminOrders();
    if (!rows || !rows.length) { box.innerHTML = '<span class="hint">Todavía no hay pedidos.</span>'; return; }
    const badge = function (o) {
      if (o.payment_status === 'confirmado') return '<span class="tag tag--ok">Pagado</span>';
      if (o.payment_status === 'rechazado') return '<span class="tag tag--err">Rechazado</span>';
      if (o.payment_ref) return '<span class="tag tag--wait">Por verificar</span>';
      return '<span class="tag">Sin referencia</span>';
    };
    box.innerHTML = '<div class="orders-table">' + rows.map(function (o) {
      const pr = o.payment_ref || {};
      const cust = o.customer || {};
      const fecha = new Date(o.created_at).toLocaleDateString('es-VE', { day: '2-digit', month: 'short' });
      return '<div class="order-row" data-action="order-open" data-ref="' + ML.esc(o.ref) + '" style="cursor:pointer">' +
        '<div class="order-row__main"><strong class="mono">' + ML.esc(o.ref) + '</strong><span>' + fecha + ' · ' + ML.esc(cust.name || cust.email || '—') + '</span></div>' +
        '<div class="order-row__pay"><span>' + ML.fmtUSD(Number(o.total_eur) || 0) + '</span>' + badge(o) + (pr.reference ? '<small class="mono">' + ML.esc(pr.reference) + ' · ' + ML.esc(pr.bank || '') + '</small>' : '<small>Sin referencia</small>') + '</div>' +
        '<div class="order-row__act">' +
          (o.payment_status === 'confirmado' ? '<span class="hint">Confirmado</span>' :
            '<button class="btn btn--primary btn--xs" data-action="pay-confirm" data-ref="' + ML.esc(o.ref) + '">Confirmar</button>' +
            '<button class="btn btn--line btn--xs" data-action="pay-reject" data-ref="' + ML.esc(o.ref) + '">Rechazar</button>') +
        '</div>' +
      '</div>';
    }).join('') + '</div>';
  }

  async function loadSmartStats() {
    const box = document.getElementById('smartStats');
    if (!box || !(ML.SB && ML.SB.enabled && ML.SB.session)) return;
    try {
      const rows = await ML.SB.rest('orders?select=total_eur,smartcart_usd');
      const list = rows || [];
      if (!list.length) { ML.smartStatsHtml = '<span class="hint">Aún no hay pedidos para medir.</span>'; box.innerHTML = ML.smartStatsHtml; return; }
      const total = list.reduce(function (a2, o) { return a2 + Number(o.total_eur || 0); }, 0);
      const avg = total / list.length;
      const conDto = list.filter(function (o) { return Number(o.smartcart_usd) > 0; }).length;
      const dto = list.reduce(function (a2, o) { return a2 + Number(o.smartcart_usd || 0); }, 0);
      ML.smartStatsHtml = '<div class="smart__row"><span>Ticket medio</span><strong>' + ML.fmtUSD(avg) + '</strong></div>' +
        '<div class="smart__row"><span>Pedidos con ahorro</span><strong>' + Math.round(conDto / list.length * 100) + '%</strong></div>' +
        '<div class="smart__row"><span>Ahorro entregado</span><strong>' + ML.fmtUSD(dto) + '</strong></div>';
      box.innerHTML = ML.smartStatsHtml;
    } catch (e) { box.innerHTML = '<span class="hint">Sin datos.</span>'; }
  }

  function sendMail(template, to, data) {
    if (!to || String(to).indexOf('@') < 1) return;
    try {
      fetch('/api/mail/send', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ template: template, to: to, data: data || {} })
      }).catch(function () {});
    } catch (e) {}
  }
  ML.sendMail = sendMail;

  async function refreshSmart() {
    if (!ML.SMART) return;
    const lines = S.cartLines();
    if (!lines.length) { ML.smartPct = 0; ML.smartCapped = false; return; }
    const subtotal = lines.reduce(function (a2, l) { return a2 + (l.price || l.p.price) * l.qty; }, 0);
    const qty = lines.reduce(function (a2, l) { return a2 + l.qty; }, 0);
    const nom = ML.SMART.nominal(subtotal, qty);
    ML.smartNominal = nom;
    if (!nom.off) { ML.smartPct = 0; ML.smartCapped = false; ML.smartEligible = null; return; }
    if (!(ML.SB && ML.SB.enabled)) { ML.smartPct = nom.off; return; }
    const items = lines.map(function (l) { return { id: l.p.id, price: l.price || l.p.price, qty: l.qty }; });
    const res = await ML.SB.smartQuote(items, nom.off);
    ML.smartPct = Number(res && res.pct) || 0;
    ML.smartCapped = !!(res && res.capped);
    ML.smartEligible = (res && Array.isArray(res.eligible)) ? res.eligible : null;
  }

  async function syncCart() {
    if (!(ML.SB && ML.SB.enabled && ML.SB.session)) return;
    try {
      if (!ML._cartMerged) {
        const remote = await ML.SB.loadCart();
        if (remote && remote.length) S.mergeCart(remote);
        ML._cartMerged = true;
      }
      await ML.SB.saveCart(S.state.cart);
      updateChrome();
    } catch (e) {}
  }

  /* ---------- variantes (admin) ---------- */
  function variantStatus(v) {
    const primary = variantKey(v.link);
    if (!primary) return '';
    const others = [v.backup1, v.backup2].filter(Boolean);
    if (!others.length) return '';
    const keys = others.map(variantKey).filter(Boolean);
    const same = keys.every(function (k) { return k.key === primary.key; });
    if (same) return 'Respaldos de la misma variante: seguros.';
    const sameItem = keys.every(function (k) { return k.id === primary.id; });
    return sameItem ? 'Ojo: los respaldos son otra variante (color o talla).' : 'Ojo: los respaldos son otro artículo.';
  }

  function variantsRender() {
    const box = $('#admVariants');
    if (!box) return;
    const list = ML._variants || [];
    box.innerHTML = list.map(function (v, i) {
      const conds = ['Nuevo — sellado', 'Nuevo — caja abierta', 'Como nuevo — sin uso', 'Reacondicionado oficial', 'Usado — excelente estado', 'Usado — buen estado'];
      return '<div class="variant" data-i="' + i + '">' +
        '<div class="variant__head">' +
          '<input data-field="label" value="' + ML.esc(v.label || '') + '" placeholder="Ej: Titanium Gray · 256 GB">' +
          '<button type="button" data-action="variant-del" data-i="' + i + '" aria-label="Quitar variante">×</button>' +
        '</div>' +
        '<div class="variant__grid">' +
          '<label><span>Condición</span><select data-field="condition">' +
            conds.map(function (c) { return '<option' + (v.condition === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') +
          '</select></label>' +
          '<label><span>Costo US$</span><input data-field="cost" type="number" min="0" step="0.01" value="' + (Number(v.cost) || '') + '"></label>' +
          '<label><span>Precio US$</span><input data-field="price" type="number" min="0" step="0.01" value="' + (Number(v.price) || '') + '"></label>' +
          '<label><span>Stock</span><input data-field="stock" type="number" min="0" step="1" value="' + (v.stock === undefined || v.stock === null ? '' : v.stock) + '" placeholder="∞"></label>' +
        '</div>' +
        '<input data-field="link" value="' + ML.esc(v.link || '') + '" placeholder="Link del artículo con su variante">' +
        '<div class="variant__backups">' +
          '<input data-field="backup1" value="' + ML.esc(v.backup1 || '') + '" placeholder="Respaldo 1">' +
          '<input data-field="backup2" value="' + ML.esc(v.backup2 || '') + '" placeholder="Respaldo 2">' +
        '</div>' +
        '<input data-field="image" value="' + ML.esc(v.image || '') + '" placeholder="Foto de esta variante (opcional)">' +
        '<div class="variant__foot">' +
          '<button type="button" class="btn btn--line btn--sm" data-action="variant-import" data-i="' + i + '">Traer precio y foto</button>' +
          '<small class="hint" data-status>' + ML.esc(variantStatus(v)) + '</small>' +
        '</div>' +
      '</div>';
    }).join('');
    const hidden = $('#admVariantsJson');
    if (hidden) hidden.value = JSON.stringify(list);
  }

  function variantsSet(list) {
    ML._variants = (list || []).map(function (v, i) {
      return {
        id: v.id || 'v' + (i + 1) + '-' + Date.now().toString(36).slice(-3),
        label: v.label || '',
        condition: v.condition || 'Como nuevo — sin uso',
        link: v.link || '',
        backup1: v.backup1 || '',
        backup2: v.backup2 || '',
        cost: Number(v.cost) || 0,
        price: Number(v.price) || 0,
        image: v.image || '',
        stock: (v.stock === undefined || v.stock === null || v.stock === '') ? null : Number(v.stock),
        active: v.active !== false
      };
    });
    variantsRender();
  }

  /* ---------- galería de fotos (admin) ---------- */
  function galleryRender() {
    const grid = $('#admGallery');
    if (!grid) return;
    const list = ML._gallery || [];
    grid.innerHTML = list.map(function (url, i) {
      return '<figure class="img-thumb' + (i === 0 ? ' is-main' : '') + '">' +
        '<img src="' + ML.esc(url) + '" alt="Foto ' + (i + 1) + '">' +
        (i === 0 ? '<span class="img-thumb__badge">Principal</span>' : '') +
        '<div class="img-thumb__tools">' +
          (i > 0 ? '<button type="button" data-action="adm-img-up" data-i="' + i + '" aria-label="Mover a la izquierda">←</button>' : '') +
          (i < list.length - 1 ? '<button type="button" data-action="adm-img-down" data-i="' + i + '" aria-label="Mover a la derecha">→</button>' : '') +
          '<button type="button" data-action="adm-img-del" data-i="' + i + '" aria-label="Quitar">×</button>' +
        '</div>' +
      '</figure>';
    }).join('');
    const hidden = $('#admImages');
    if (hidden) hidden.value = JSON.stringify(list);
    const main = $('#admImg');
    if (main) main.value = list[0] || '';
  }

  function gallerySet(list) {
    const seen = [];
    (list || []).forEach(function (u) { if (u && seen.indexOf(u) === -1) seen.push(u); });
    ML._gallery = seen;
    galleryRender();
  }

  function galleryAdd(url) {
    if (!url) return;
    ML._gallery = ML._gallery || [];
    if (ML._gallery.indexOf(url) === -1) ML._gallery.push(url);
    galleryRender();
  }

  async function galleryUpload(files) {
    const status = $('#admImgStatus');
    const list = Array.from(files || []);
    if (!list.length) return;
    for (const file of list) {
      if (!/^image\//.test(file.type)) continue;
      if (status) { status.hidden = false; status.textContent = 'Subiendo ' + file.name + '…'; }
      if (ML.SB && ML.SB.enabled && ML.SB.session) {
        const r = await ML.SB.uploadImage(file, 'productos');
        if (r.ok) galleryAdd(r.url);
        else if (status) status.textContent = 'No se pudo subir: ' + r.error;
      } else {
        const dataUrl = await new Promise(function (res) {
          const reader = new FileReader();
          reader.onload = function () { res(String(reader.result)); };
          reader.readAsDataURL(file);
        });
        galleryAdd(dataUrl);
      }
    }
    if (status) status.textContent = 'Fotos listas. La primera es la principal.';
  }

  /* ---------- direcciones ---------- */
  async function reloadAddresses() {
    if (!(ML.SB && ML.SB.enabled && ML.SB.session)) { ML.addresses = []; return; }
    ML.addresses = await ML.SB.addresses();
  }

  function openAddressForm(id) {
    const list = ML.addresses || [];
    const current = id ? list.filter(function (a) { return a.id === id; })[0] : null;
    const a = current || {};
    const opt = function (list2, sel) {
      return list2.map(function (v) { return '<option value="' + v[0] + '"' + (v[0] === sel ? ' selected' : '') + '>' + v[1] + '</option>'; }).join('');
    };
    ML.openModal(
      '<div class="auth-modal">' +
        '<button class="modal__x" data-action="close-modal" aria-label="Cerrar">' + ML.icon('x') + '</button>' +
        '<h2 class="auth-modal__title">' + (current ? 'Editar dirección' : 'Nueva dirección') + '</h2>' +
        '<p class="auth-modal__sub">Elige la oficina de Zoom donde retiras tu pedido.</p>' +
        '<form data-form="address" data-id="' + (current ? current.id : '') + '">' +
          '<div class="field-grid">' +
            '<label class="field field--full"><span>Nombre de la dirección</span><input name="label" required value="' + ML.esc(a.label || '') + '" placeholder="Casa, trabajo, la de mi mamá"></label>' +
            '<label class="field"><span>Estado</span><select name="state">' + opt(STATES.map(function (s) { return [s, s]; }), a.state || 'Distrito Capital') + '</select></label>' +
            '<label class="field"><span>Ciudad</span><select name="city"></select></label>' +
            '<label class="field field--full"><span>Oficina Zoom</span><select name="branch_id"></select></label>' +
            '<label class="field field--full"><span>Dirección o referencia</span><input name="address_line" value="' + ML.esc(a.address_line || '') + '" placeholder="Av. Principal, edificio, piso"></label>' +
            '<label class="field field--full"><span>Teléfono de contacto</span><input name="phone" value="' + ML.esc(a.phone || '') + '" placeholder="0414 123 4567"></label>' +
          '</div>' +
          '<label class="check"><input type="checkbox" name="is_default"' + (a.is_default ? ' checked' : '') + '><span>Usar como dirección predeterminada</span></label>' +
          '<button class="btn btn--primary btn--block" type="submit">' + (current ? 'Guardar cambios' : 'Agregar dirección') + '</button>' +
        '</form>' +
      '</div>',
      { label: 'Dirección', cls: 'modal--auth', onMount: function (root) { mountAddressPicker(root, a); } }
    );
  }

  async function mountAddressPicker(root, current) {
    const form = $('[data-form=address]', root);
    if (!form) return;
    const state = form.querySelector('[name=state]');
    const city = form.querySelector('[name=city]');
    const branch = form.querySelector('[name=branch_id]');

    let all = ML._branches;
    if (!all) { all = (ML.SB && ML.SB.enabled) ? await ML.SB.branches() : []; ML._branches = all; }

    function citiesFor(st) {
      const out = [];
      all.forEach(function (b) { if (b.carrier === 'zoom' && b.state === st && out.indexOf(b.city) === -1) out.push(b.city); });
      return out;
    }
    function fillBranches() {
      const list = all.filter(function (b) { return b.carrier === 'zoom' && b.state === state.value && b.city === city.value; });
      const keep = current && current.branch_id;
      branch.innerHTML = (list.length ? list.map(function (b) {
        return '<option value="' + b.id + '"' + (b.id === keep ? ' selected' : '') + '>' + b.name + (b.address ? ' — ' + b.address : '') + '</option>';
      }).join('') : '<option value="">Por confirmar al despachar</option>');
    }
    function fillCities() {
      let cities = citiesFor(state.value);
      if (!cities.length) {
        const alt = all.filter(function (b) { return b.carrier === 'zoom'; }).map(function (b) { return b.state; });
        if (alt.indexOf('Distrito Capital') > -1) { state.value = 'Distrito Capital'; cities = citiesFor('Distrito Capital'); }
      }
      const keepCity = current && current.city;
      city.innerHTML = cities.map(function (c) { return '<option' + (c === keepCity ? ' selected' : '') + '>' + c + '</option>'; }).join('') || '<option value="">Por confirmar</option>';
      fillBranches();
    }
    state.addEventListener('change', function () { current = null; fillCities(); });
    city.addEventListener('change', fillBranches);
    fillCities();
  }

  /* ---------- completar perfil (Google o cuentas antiguas) ---------- */
  function openCompleteProfile(p) {
    const prof = p || {};
    const opt = function (list, sel) {
      return list.map(function (v) { return '<option value="' + v[0] + '"' + (v[0] === sel ? ' selected' : '') + '>' + v[1] + '</option>'; }).join('');
    };
    ML.openModal(
      '<div class="auth-modal">' +
        '<button class="modal__x" data-action="close-modal" aria-label="Cerrar">' + ML.icon('x') + '</button>' +
        '<div class="auth-modal__brand"><span class="logo__mark-sm">' + brandMark() + '</span><span>traevoo</span></div>' +
        '<h2 class="auth-modal__title">Completa tu perfil</h2>' +
        '<p class="auth-modal__sub">Sesión: <strong>' + ML.esc((ML.SB.user() || {}).email || '') + '</strong>. Nos faltan estos datos para despachar tu pedido.</p>' +
        '<form data-form="complete">' +
          '<div class="field-grid">' +
            '<label class="field"><span>Cédula</span><input name="cedula" required value="' + ML.esc(prof.cedula || '') + '" placeholder="V-12345678"></label>' +
            '<label class="field"><span>Teléfono</span><input name="phone" required value="' + ML.esc(prof.phone || '') + '" placeholder="0414 123 4567"></label>' +
            '<label class="field field--full"><span>Estado</span><select name="state">' +
              opt(STATES.map(function (s) { return [s, s]; }), prof.state || 'Distrito Capital') +
            '</select></label>' +
            '<label class="field field--full"><span>Ciudad</span><select name="city"></select></label>' +
            '<label class="field field--full"><span>Oficina Zoom</span><select name="branch_id"></select></label>' +
          '</div>' +
          '<p class="hint" data-branch-note hidden></p>' +
          '<label class="check"><input type="checkbox" name="terms" ' + (prof.terms_accepted_at ? 'checked' : '') + ' required><span>Acepto los <a href="/legal#terminos" target="_blank">términos</a> y la <a href="/legal#privacidad" target="_blank">privacidad</a>.</span></label>' +
          '<button class="btn btn--primary btn--block" type="submit">Guardar y continuar</button>' +
        '</form>' +
        '<p class="auth-demo">' + ML.icon('lock') + ' Puedes cambiar estos datos después en Mi cuenta.</p>' +
        '<button class="link-more" type="button" data-action="logout" style="margin-top:12px">No soy yo · cerrar sesión</button>' +
      '</div>',
      { label: 'Completa tu perfil', cls: 'modal--auth', onMount: mountCompleteProfile }
    );
  }

  async function mountCompleteProfile(root) {
    const form = $('[data-form=complete]', root);
    if (!form) return;
    const carrier = { value: 'zoom' };
    const state = form.querySelector('[name=state]');
    const city = form.querySelector('[name=city]');
    const branch = form.querySelector('[name=branch_id]');
    const note = form.querySelector('[data-branch-note]');

    let all = ML._branches;
    if (!all) { all = (ML.SB && ML.SB.enabled) ? await ML.SB.branches() : []; ML._branches = all; }

    function citiesFor(car, st) {
      const out = [];
      all.forEach(function (b) { if (b.carrier === car && b.state === st && out.indexOf(b.city) === -1) out.push(b.city); });
      return out;
    }
    function fillBranches() {
      const list = all.filter(function (b) { return b.carrier === carrier.value && b.state === state.value && b.city === city.value; });
      if (list.length) {
        branch.innerHTML = list.map(function (b) { return '<option value="' + b.id + '">' + b.name + (b.address ? ' — ' + b.address : '') + '</option>'; }).join('');
        if (note) note.hidden = true;
      } else {
        branch.innerHTML = '<option value="">Por confirmar al despachar</option>';
        if (note) { note.hidden = false; note.textContent = 'Aún no hay agencias cargadas para esa ciudad. La confirmamos al despachar.'; }
      }
    }
    function fillCities() {
      let cities = citiesFor(carrier.value, state.value);
      if (!cities.length) {
        const statesWith = all.filter(function (b) { return b.carrier === carrier.value; }).map(function (b) { return b.state; });
        const alt = statesWith.indexOf('Distrito Capital') > -1 ? 'Distrito Capital' : statesWith[0];
        if (alt && alt !== state.value) { state.value = alt; cities = citiesFor(carrier.value, state.value); }
      }
      city.innerHTML = cities.length ? cities.map(function (c) { return '<option>' + c + '</option>'; }).join('') : '<option value="">Por confirmar</option>';
      fillBranches();
    }
    state.addEventListener('change', fillCities);
    city.addEventListener('change', fillBranches);
    fillCities();
    const first = form.querySelector('[name=cedula]');
    if (first) first.focus();
  }

  function maybeCompleteProfile() {
    if (ML._completeAsked) return;
    if (!(ML.SB && ML.SB.enabled && ML.SB.session)) return;
    if (!ML.profile) return; // sin perfil cargado no se pide nada
    const p = ML.profile;
    if (p.cedula && p.carrier) return;
    ML._completeAsked = true;
    openCompleteProfile(p);
  }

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
        const hashResult = await ML.SB.consumeOAuthHash();
        await ML.SB.init();
        const u = ML.SB.user();
        if (u) {
          S.login(u.email, u.name);
          await loadIdentity();
          if (location.pathname.indexOf('/admin') > -1) { loadSmartStats(); loadAdminStats(); }
          await syncCart();
          setTimeout(maybeCompleteProfile, 900);
        } else if (S.state.user) {
          // no hay sesión remota: no conserves un usuario viejo del navegador
          S.logout();
        }
        if (hashResult && hashResult.error) {
          ML.toast('No se pudo iniciar sesión: ' + hashResult.error, 'err');
        } else if (hashResult && hashResult.type) {
          if (hashResult.type === 'recovery') setTimeout(function () { openAuth('reset'); }, 400);
          else if (hashResult.type === 'signup') ML.toast('Correo verificado', 'ok');
          else if (u) setTimeout(maybeCompleteProfile, 600);
        }
      } catch (e) {}
    }

    render();
    updateChrome();

    if (ML.SB && ML.SB.enabled) {
      try {
        const cs = await ML.SB.categorySettings();
        ML.margins = {};
        (cs || []).forEach(function (r) { ML.margins[r.category] = Number(r.margin_pct); });
        ML.settings = await ML.SB.settings();
        if (ML.SMART) ML.SMART.load(ML.settings.smartcart);
      } catch (e) {}
      if (ML.SB.session) {
        await loadIdentity();
        if (location.pathname.indexOf('/admin') > -1) { loadSmartStats(); loadAdminStats(); }
        await syncOrders();
        if (ML.remoteOrders && ML.remoteOrders.length) render();
      }
      ML.SB.products().then(function (list) {
        S.setCatalog(list);
        ML.catalogReady = true;
        ML.catalogError = false;
        if (ML.SB.session) syncCart();
        if (window.scrollY < 80) render();
      }).catch(function () {
        ML.catalogReady = true;
        ML.catalogError = true;
        render();
      });
    }

    F.load().then(function () {
      updateChrome();
      const ae = document.activeElement;
      const typing = ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
      if (!typing) render();
    });
  }

  window.addEventListener('popstate', function () {
    const p = parse().path;
    if (p.indexOf('/pedido/') === 0 && ML.SB && ML.SB.enabled && ML.SB.session) {
      const ref = p.split('/')[2];
      render();
      if (ref && (!ML._remoteOrder || ML._remoteOrder.ref !== ref)) {
        ML.SB.orderByRef(ref).then(function (o) { if (o) { ML._remoteOrder = o; render(); } }).catch(function () {});
      }
      return;
    }

    if (p === '/admin') setTimeout(function () { render(); loadSmartStats(); loadAdminOrders(); loadAdminTickets(); loadAdminStats(); loadAdminRequests(); loadAdminUsers(); loadAdminAudit(); }, 50);
    if ((p === '/carrito' || p === '/checkout') && ML.SB && ML.SB.enabled) {
      ML.SB.products().then(function (list) {
        if (list) S.setCatalog(list);
        ML.cartCheck = S.checkCart();
        refreshSmart().then(function () { render(); });
      }).catch(function () { ML.cartCheck = S.checkCart(); refreshSmart().then(function () { render(); }); });
      return;
    }
    render();
  });
  S.onChange(function () {
    updateChrome();
    if (ML.SB && ML.SB.enabled && ML.SB.session) {
      clearTimeout(ML._cartTimer);
      ML._cartTimer = setTimeout(function () { ML.SB.saveCart(S.state.cart); refreshSmart(); }, 700);
    }
  });

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    if (href.indexOf('/') !== 0 || href.indexOf('//') === 0 || href.indexOf('/api/') === 0) return;
    if (a.hasAttribute('data-action')) return;
    e.preventDefault();
    go(href);
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
