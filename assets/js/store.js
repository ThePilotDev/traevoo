/* =========================================================
   TRAEVOO — estado del cliente
   Carrito, favoritos, cuenta, pedidos y solicitudes.
   En producción esto vive en Supabase (ver README).
   ========================================================= */
(function () {
  const KEY = 'traevoo.state.v1';
  const USERS = 'traevoo.users.v1';

  const blank = () => ({
    cart: [], favs: [], orders: [], requests: [], user: null, extra: [],
    profile: { phone: '', city: '', address: '' },
    delivery: 'express', coupon: null, checkout: null
  });

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  /* Disponibilidad comercial: el máximo de unidades que se pueden pedir. */
  ML.AVAIL = {
    inmediata:    { label: 'Entrega inmediata',      tone: 'ok',   max: 3 },
    limitada:     { label: 'Disponibilidad limitada', tone: 'warn', max: 2 },
    'bajo-pedido':{ label: 'Disponible bajo pedido',  tone: 'soft', max: 5 },
    agotado:      { label: 'Temporalmente agotado',   tone: 'off',  max: 0 }
  };

  /* Estados reales del pedido, en orden. */
  ML.STATUSES = [
    { key: 'recibido',    label: 'Pedido recibido',        note: 'Recibimos tu pedido y los datos de entrega.' },
    { key: 'pagado',      label: 'Pago confirmado',        note: 'Verificamos el pago en bolívares.' },
    { key: 'comprado',    label: 'Compra confirmada',      note: 'Aseguramos las piezas con nuestro proveedor.' },
    { key: 'preparando',  label: 'Preparando tu pedido',   note: 'Consolidamos y revisamos cada artículo.' },
    { key: 'transito',    label: 'En tránsito internacional', note: 'Tu pedido viene en camino a Venezuela.' },
    { key: 'en-venezuela',label: 'Recibido en Venezuela',  note: 'Llegó a nuestro centro de distribución.' },
    { key: 'distribucion',label: 'En distribución nacional', note: 'Va camino a tu dirección.' },
    { key: 'entregado',   label: 'Entregado',              note: '¡Disfrútalo!' }
  ];

  const Store = {
    state: Object.assign(blank(), read(KEY, {})),
    _subs: [],

    save() { write(KEY, this.state); this._subs.forEach((fn) => fn()); },
    onChange(fn) { this._subs.push(fn); },

    /* ---------- catálogo ---------- */
    all() {
      // Con backend, el catálogo es el backend (aunque esté vacío).
      // Sin backend (modo local/demo), se usa data.js.
      const base = (ML.SB && ML.SB.enabled) ? (ML.remoteCatalog || []) : ML.PRODUCTS;
      return base.concat(this.state.extra || []);
    },
    setCatalog(list) { if (list && list.length) ML.remoteCatalog = list; },
    allOrders() {
      const local = this.state.orders || [];
      const remote = (ML.remoteOrders || []).filter((r) => !local.some((l) => l.ref === r.ref));
      return local.concat(remote);
    },
    byId(id) { return this.all().find((p) => p.id === id) || null; },
    bySlug(slug) { return this.all().find((p) => p.slug === slug) || null; },
    maxQty(p, variantId) {
      const a = ML.AVAIL[p.availability] || ML.AVAIL['bajo-pedido'];
      let max = a.max;
      if (variantId) {
        const v = this.variantOf(p, variantId);
        if (v && v.stock !== undefined && v.stock !== null && v.stock !== '') {
          max = Math.min(max, Math.max(0, Number(v.stock) || 0));
        }
      }
      return max;
    },
    isAvailable(p) { return this.maxQty(p) > 0; },
    variantStock(p, variantId) {
      const v = this.variantOf(p, variantId);
      if (!v) return null;
      if (v.stock === undefined || v.stock === null || v.stock === '') return null;
      return Math.max(0, Number(v.stock) || 0);
    },

    /* ---------- carrito ---------- */
    variantsOf(p) { return (p.variants || []).filter((v) => v && v.label); },
    availableVariants(p) {
      return this.variantsOf(p).filter((v) => {
        if (v.active === false) return false;
        if (v.stock === undefined || v.stock === null || v.stock === '') return true;
        return Number(v.stock) > 0;
      });
    },
    /** Precio que se muestra: la variante disponible más barata. */
    fromPrice(p) {
      const list = this.availableVariants(p);
      const prices = list.map((v) => Number(v.price) || 0).filter((n) => n > 0);
      return prices.length ? Math.min.apply(null, prices) : p.price;
    },
    hasRange(p) {
      const prices = this.availableVariants(p).map((v) => Number(v.price) || 0).filter((n) => n > 0);
      return prices.length > 1 && Math.min.apply(null, prices) !== Math.max.apply(null, prices);
    },
    variantOf(p, variantId) {
      const list = (p.variants || []).filter((v) => v.active !== false);
      return list.filter((v) => v.id === variantId)[0] || null;
    },
    lineKey(id, variantId) { return id + '::' + (variantId || ''); },
    cartLines() {
      return (this.state.cart || []).map((l) => {
        const p = this.byId(l.id);
        if (!p) return null;
        const variant = this.variantOf(p, l.variantId);
        const price = variant && Number(variant.price) ? Number(variant.price) : p.price;
        return { p, qty: l.qty, variantId: l.variantId || null, variant, price, key: this.lineKey(l.id, l.variantId) };
      }).filter(Boolean);
    },
    cartCount() { return (this.state.cart || []).reduce((a, l) => a + l.qty, 0); },
    add(id, qty, variantId) {
      const p = this.byId(id);
      if (!p || !this.isAvailable(p)) return false;
      const max = this.maxQty(p, variantId);
      if (max < 1) return false;
      const key = this.lineKey(id, variantId);
      const line = this.state.cart.find((l) => this.lineKey(l.id, l.variantId) === key);
      const v = this.variantOf(p, variantId);
      const unit = (v && Number(v.price)) ? Number(v.price) : p.price;
      if (line) line.qty = Math.min(max, line.qty + (qty || 1));
      else this.state.cart.push({ id: id, qty: Math.min(max, qty || 1), variantId: variantId || null, price: unit, title: p.brand + ' ' + p.title });
      this.save();
      return true;
    },
    setQty(idOrKey, qty) {
      const line = this.state.cart.find((l) => this.lineKey(l.id, l.variantId) === idOrKey || l.id === idOrKey);
      if (!line) return;
      const p = this.byId(line.id);
      const max = Math.max(1, p ? this.maxQty(p) : 1);
      line.qty = Math.max(1, Math.min(max, qty));
      this.save();
    },
    remove(idOrKey) {
      this.state.cart = this.state.cart.filter((l) => this.lineKey(l.id, l.variantId) !== idOrKey && l.id !== idOrKey);
      this.save();
    },
    /** Fusiona el carrito remoto con el local sumando cantidades. */
    mergeCart(remote) {
      const map = {};
      const add = (l) => {
        if (!l || !l.id) return;
        const key = this.lineKey(l.id, l.variantId);
        if (!map[key]) map[key] = { id: l.id, variantId: l.variantId || null, qty: Number(l.qty) || 1, price: l.price, title: l.title };
        else map[key].qty = Math.max(map[key].qty, Number(l.qty) || 1);
      };
      (remote || []).forEach(add);
      (this.state.cart || []).forEach(add);
      this.state.cart = Object.keys(map).map((k) => {
        const l = map[k];
        const p = this.byId(l.id);
        if (!p) return { id: l.id, variantId: l.variantId, qty: l.qty, price: l.price, title: l.title };
        const max = this.maxQty(p, l.variantId);
        if (max < 1) return { id: l.id, variantId: l.variantId, qty: l.qty, price: l.price, title: l.title };
        return { id: l.id, variantId: l.variantId, qty: Math.min(max, l.qty), price: l.price, title: l.title };
      }).filter(Boolean);
      this.save();
    },

    /** Compara el carrito con el catálogo actual. */
    checkCart() {
      const out = [];
      (this.state.cart || []).forEach((l) => {
        const p = this.byId(l.id);
        const key = this.lineKey(l.id, l.variantId);
        if (!p || !this.isAvailable(p)) {
          out.push({ key: key, type: 'missing', label: p ? p.title : (l.title || 'Producto retirado') });
          return;
        }
        const v = this.variantOf(p, l.variantId);
        const price = (v && Number(v.price)) ? Number(v.price) : p.price;
        if (l.price !== undefined && Math.abs(Number(l.price) - price) > 0.005) {
          out.push({ key: key, type: 'price', label: p.title, old: Number(l.price), now: price });
        }
        const max = this.maxQty(p, l.variantId);
        if (max > 0 && l.qty > max) {
          out.push({ key: key, type: 'stock', label: p.title, max: max, qty: l.qty });
        }
      });
      return out;
    },

    /** Aplica los cambios detectados: quita agotados, ajusta precios y cantidades. */
    acceptCartChanges() {
      this.state.cart = (this.state.cart || []).map((l) => {
        const p = this.byId(l.id);
        if (!p || !this.isAvailable(p)) return null;
        const v = this.variantOf(p, l.variantId);
        const price = (v && Number(v.price)) ? Number(v.price) : p.price;
        const max = this.maxQty(p, l.variantId);
        return { id: l.id, variantId: l.variantId || null, price: price, qty: Math.max(1, Math.min(max || l.qty, l.qty)) };
      }).filter(Boolean);
      this.save();
    },

    /** Métodos de entrega disponibles para TODAS las líneas del carrito. */
    deliveryOptions() {
      const lines = this.cartLines();
      if (!lines.length) return [];
      const sets = lines.map((l) => (l.p.delivery || []).filter((k) => ML.CONFIG.delivery[k] && !ML.CONFIG.delivery[k].disabled));
      return sets.reduce((a, b) => a.filter((k) => b.indexOf(k) > -1));
    },

    clearCart() { this.state.cart = []; this.save(); },
    setDelivery(key) { this.state.delivery = key; this.save(); },
    setCoupon(code) {
      const c = ML.CONFIG.coupon;
      if (!code) { this.state.coupon = null; this.save(); return false; }
      if (code.trim().toUpperCase() === c.code) {
        this.state.coupon = { code: c.code, off: c.off };
        this.save();
        return true;
      }
      return false;
    },

    totals() {
      const lines = this.cartLines();
      const subtotal = lines.reduce((a, l) => a + (l.price || l.p.price) * l.qty, 0);
      const couponOff = this.state.coupon ? subtotal * this.state.coupon.off : 0;
      const pay = this.state.pay || 'pagomovil';
      const usdPay = pay === 'zelle' || pay === 'binance';
      const smartPct = Math.min(Number(ML.smartPct) || 0, (ML.SMART ? ML.SMART.cfg.maxOff : 10));
      const elegibles = ML.smartEligible && ML.smartEligible.length ? ML.smartEligible : null;
      const baseSmart = elegibles
        ? lines.filter(function (l) { return elegibles.indexOf(l.p.id) > -1; }).reduce(function (a2, l) { return a2 + (l.price || l.p.price) * l.qty; }, 0)
        : subtotal;
      const smartOff = Math.min(subtotal - couponOff, Math.round(baseSmart * smartPct) / 100);
      const base = Math.max(0, subtotal - couponOff - smartOff);
      const payOff = usdPay ? base * (ML.FX.discount / 100) : 0;
      const off = couponOff + smartOff + payOff;
      const key = this.state.delivery || 'express';
      const def = ML.CONFIG.delivery[key] || ML.CONFIG.delivery.express;
      let shipping = def.price;
      const free = key === 'express' && base - payOff >= ML.CONFIG.freeDeliveryFrom;
      if (free) shipping = 0;
      const total = Math.max(0, base - payOff + shipping);
      const rate = ML.FX.applied;
      return {
        lines, subtotal, off, couponOff, payOff, smartOff, smartPct, pay, usdPay, discount: ML.FX.discount,
        shipping, deliveryKey: key, free,
        total, rate, totalBs: total * rate, count: lines.reduce((a, l) => a + l.qty, 0),
        coupon: this.state.coupon
      };
    },
    setPay(k) { this.state.pay = k; this.save(); },

    /* ---------- favoritos ---------- */
    isFav(id) { return (this.state.favs || []).indexOf(id) > -1; },
    toggleFav(id) {
      const i = this.state.favs.indexOf(id);
      if (i > -1) this.state.favs.splice(i, 1); else this.state.favs.push(id);
      this.save();
      return this.isFav(id);
    },

    /* ---------- cuenta ---------- */
    login(email, name) {
      this.state.user = { email, name: name || email.split('@')[0], at: new Date().toISOString() };
      this.save();
      return this.state.user;
    },
    logout() { this.state.user = null; this.save(); },
    saveProfile(patch) { Object.assign(this.state.profile, patch); this.save(); },

    registerUser(user) {
      const users = read(USERS, []);
      if (!users.find((u) => u.email === user.email)) { users.push(user); write(USERS, users); }
    },
    findUser(email, pass) {
      const users = read(USERS, []);
      return users.find((u) => u.email.toLowerCase() === String(email).toLowerCase() && u.pass === pass) || null;
    },

    /* ---------- pedidos ---------- */
    ref() {
      const abc = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
      let s = '';
      for (let i = 0; i < 5; i++) s += abc[Math.floor(Math.random() * abc.length)];
      return 'TRV-' + s;
    },
    createOrder(customer, pay) {
      const t = this.totals();
      const lock = this.state.checkout;
      const lockedRate = lock && lock.exp && lock.exp > Date.now() ? lock.rate : null;
      const rate = lockedRate || t.rate;
      const order = {
        ref: this.ref(),
        at: new Date().toISOString(),
        items: t.lines.map((l) => ({ id: l.p.id, title: l.p.title, brand: l.p.brand, img: (l.variant && l.variant.image) || l.p.img, price: l.price || l.p.price, qty: l.qty, availability: l.p.availability, variant: l.variant ? l.variant.label : null, variantId: l.variantId || null, smartDiscount: Math.round((l.price || l.p.price) * l.qty * (t.smartPct || 0)) / 100 })),
        subtotal: t.subtotal, off: t.off, shipping: t.shipping, deliveryKey: t.deliveryKey, smartcart: t.smartOff || 0,
        total: t.total, rate: rate, totalBs: t.total * rate,
        coupon: this.state.coupon ? this.state.coupon.code : null,
        customer, pay, status: 'recibido', paymentStatus: 'pendiente', paymentRef: null,
        history: [{ key: 'recibido', at: new Date().toISOString() }]
      };
      this.state.orders.unshift(order);
      this.clearCart();
      this.state.coupon = null;
      this.state.checkout = null;
      this.save();
      return order;
    },
    order(ref) { return (this.state.orders || []).find((o) => o.ref === String(ref).toUpperCase()) || null; },

    /* ---------- solicitudes ---------- */
    addRequest(data) {
      const r = Object.assign({ id: 'REQ-' + Date.now().toString(36).toUpperCase(), at: new Date().toISOString(), status: 'nueva' }, data);
      this.state.requests.unshift(r);
      this.save();
      return r;
    },
    removeRequest(id) {
      this.state.requests = this.state.requests.filter((r) => r.id !== id);
      this.save();
    },

    /* ---------- panel ---------- */
    addExtra(product) {
      this.state.extra.unshift(product);
      this.save();
    },
    removeExtra(id) {
      this.state.extra = this.state.extra.filter((p) => p.id !== id);
      this.save();
    }
  };

  ML.Store = Store;
  ML.fmtRate = function (n) {
    return new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);
  };
})();
