/* =========================================================
   TRAEVOO — cliente Supabase sin dependencias (fetch)
   Catálogo, auth (correo y Google), pedidos, favoritos,
   solicitudes y newsletter. Si no hay configuración, la app
   sigue funcionando en modo local.
   ========================================================= */
(function () {
  const CFG = (ML.CONFIG && ML.CONFIG.supabase) || {};
  const URL = (CFG.url || '').replace(/\/$/, '');
  const KEY = CFG.key || '';
  const SESSION_KEY = 'traevoo.session.v1';
  const OAUTH_KEY = 'traevoo.oauth.v1';

  function read(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  const SB = {
    enabled: !!(URL && KEY),
    session: null,
    _refreshing: null,

    async init() {
      if (!this.enabled) return false;
      this.session = read(SESSION_KEY, null);
      if (this.session && this.session.expires_at && Date.now() > this.session.expires_at - 60000) {
        await this.refresh();
      }
      return !!this.session;
    },

    headers(extra) {
      const h = Object.assign({
        apikey: KEY,
        'Content-Type': 'application/json'
      }, extra || {});
      const token = this.session && this.session.access_token;
      h.Authorization = 'Bearer ' + (token || KEY);
      return h;
    },

    async rest(path, opts) {
      const o = opts || {};
      const run = () => fetch(URL + '/rest/v1/' + path, {
        method: o.method || 'GET',
        headers: this.headers(o.headers),
        body: o.body === undefined ? undefined : JSON.stringify(o.body)
      });

      let res = await run();
      // token vencido: intenta refrescar una vez y repite
      if (res.status === 401 && this.session && this.session.refresh_token) {
        const fresh = await this.refresh();
        if (fresh) res = await run();
      }
      if (res.status === 401) this._setSession(null);

      if (res.status === 204) return null;
      const text = await res.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
      if (!res.ok) {
        const err = new Error((data && (data.message || data.hint)) || ('HTTP ' + res.status));
        err.status = res.status;
        err.detail = data;
        throw err;
      }
      return data;
    },

    /* ---------- sesión ---------- */
    _setSession(s) {
      if (!s || !s.access_token) { this.session = null; write(SESSION_KEY, null); return null; }
      const expires = s.expires_in ? Date.now() + s.expires_in * 1000 : (s.expires_at || 0);
      this.session = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: expires, user: s.user || (this.session && this.session.user) || null };
      write(SESSION_KEY, this.session);
      return this.session;
    },

    async refresh() {
      if (!this.enabled) return null;
      if (!this.session || !this.session.refresh_token) return null;
      if (this._refreshing) return this._refreshing;
      const self = this;
      this._refreshing = (async function () {
        try {
          const res = await fetch(URL + '/auth/v1/token?grant_type=refresh_token', {
            method: 'POST',
            headers: { apikey: KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: self.session.refresh_token })
          });
          if (!res.ok) { self._setSession(null); return null; }
          const data = await res.json();
          return self._setSession(data);
        } catch (e) { return null; }
        finally { self._refreshing = null; }
      })();
      return this._refreshing;
    },

    user() {
      return (this.session && this.session.user) || null;
    },

    /* ---------- correo ---------- */
    async signUp(email, password, meta) {
      const res = await fetch(URL + '/auth/v1/signup', {
        method: 'POST',
        headers: { apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, data: meta || {} })
      });
      const data = await res.json().catch(function () { return null; });
      if (!res.ok) return { ok: false, error: (data && (data.msg || data.message)) || 'No se pudo crear la cuenta' };
      if (data && data.access_token) { this._setSession(data); return { ok: true, session: this.session }; }
      return { ok: true, needsConfirmation: true };
    },

    async recover(email) {
      const res = await fetch(URL + '/auth/v1/recover', {
        method: 'POST',
        headers: { apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email })
      });
      if (!res.ok) {
        const d = await res.json().catch(function () { return null; });
        return { ok: false, error: (d && (d.msg || d.message)) || 'No se pudo enviar el correo' };
      }
      return { ok: true };
    },

    async updatePassword(password) {
      if (!this.session) return { ok: false, error: 'Sesión no válida' };
      const res = await fetch(URL + '/auth/v1/user', {
        method: 'PUT',
        headers: this.headers(),
        body: JSON.stringify({ password: password })
      });
      if (!res.ok) {
        const d = await res.json().catch(function () { return null; });
        return { ok: false, error: (d && (d.msg || d.message)) || 'No se pudo cambiar la contraseña' };
      }
      return { ok: true };
    },

    async resend(email) {
      const res = await fetch(URL + '/auth/v1/resend', {
        method: 'POST',
        headers: { apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'signup', email: email })
      });
      return { ok: res.ok };
    },

    async signIn(email, password) {
      const res = await fetch(URL + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: { apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json().catch(function () { return null; });
      if (!res.ok) {
        const msg = (data && (data.error_description || data.msg || data.message)) || 'Correo o contraseña incorrectos';
        return { ok: false, error: msg };
      }
      this._setSession(data);
      if (!this.session.user) await this.loadUser();
      return { ok: true, session: this.session };
    },

    async loadUser() {
      if (!this.enabled || !this.session) return null;
      try {
        const res = await fetch(URL + '/auth/v1/user', { headers: this.headers() });
        if (!res.ok) return null;
        const user = await res.json();
        this.session.user = { id: user.id, email: user.email, name: (user.user_metadata && user.user_metadata.name) || (user.email || '').split('@')[0] };
        write(SESSION_KEY, this.session);
        return this.session.user;
      } catch (e) { return null; }
    },

    async signOut() {
      try {
        if (this.session) await fetch(URL + '/auth/v1/logout', { method: 'POST', headers: this.headers() });
      } catch (e) {}
      this._setSession(null);
    },

    /* ---------- Google ---------- */
    oauth(provider) {
      if (!this.enabled) return false;
      const redirect = location.origin + location.pathname;
      try { sessionStorage.setItem(OAUTH_KEY, '1'); } catch (e) {}
      location.href = URL + '/auth/v1/authorize?provider=' + encodeURIComponent(provider || 'google') +
        '&redirect_to=' + encodeURIComponent(redirect);
      return true;
    },

    /* Lee lo que devuelve Supabase: sesión (#access_token) o error (#error) */
    async consumeOAuthHash() {
      const raw = location.hash || '';
      if (raw.indexOf('access_token=') === -1 && raw.indexOf('error') === -1) return null;
      const params = new URLSearchParams(raw.replace(/^#/, ''));

      const err = params.get('error_description') || params.get('error');
      if (err) {
        history.replaceState(null, '', location.pathname + location.search + '#/');
        return { error: err.replace(/\+/g, ' ') };
      }

      const access = params.get('access_token');
      if (!access) return null;
      const refresh = params.get('refresh_token');
      const expires = params.get('expires_in');
      const type = params.get('type') || 'oauth';
      this._setSession({ access_token: access, refresh_token: refresh, expires_in: Number(expires) || 3600 });
      history.replaceState(null, '', location.pathname + location.search + '#/');
      await this.loadUser();
      return { type: type };
    },

    async roles() {
      if (!this.session) return [];
      try {
        const rows = await this.rest('user_roles?select=role');
        return (rows || []).map(function (r) { return r.role; });
      } catch (e) { return []; }
    },

    async isAdmin() {
      const r = await this.roles();
      return r.indexOf('admin') > -1;
    },

    async profile() {
      if (!this.session || !this.session.user) return null;
      try {
        const rows = await this.rest('profiles?select=*&id=eq.' + encodeURIComponent(this.session.user.id));
        return (rows && rows[0]) || null;
      } catch (e) { return null; }
    },

    async updateProfile(patch) {
      if (!this.session || !this.session.user) return { ok: false };
      const clean = {};
      Object.keys(patch || {}).forEach(function (k) {
        const v = patch[k];
        clean[k] = (v === '' || v === undefined) ? null : v;
      });
      if ('carrier' in clean && clean.carrier && ['mrw', 'zoom', 'tealca'].indexOf(clean.carrier) === -1) delete clean.carrier;
      clean.updated_at = new Date().toISOString();
      try {
        await this.rest('profiles?id=eq.' + encodeURIComponent(this.session.user.id), { method: 'PATCH', body: clean, headers: { Prefer: 'return=minimal' } });
        return { ok: true };
      } catch (e) { return { ok: false, error: e.message, status: e.status }; }
    },

    /* ---------- direcciones ---------- */
    async addresses() {
      if (!this.session) return [];
      try {
        const rows = await this.rest('addresses?select=*&order=is_default.desc,created_at.asc');
        return rows || [];
      } catch (e) { return []; }
    },
    async addAddress(data) {
      if (!this.session) return { ok: false, error: 'Sesión no válida' };
      try {
        const rows = await this.rest('addresses', {
          method: 'POST',
          body: Object.assign({}, data, { user_id: this.session.user.id }),
          headers: { Prefer: 'return=representation' }
        });
        return { ok: true, address: rows && rows[0] };
      } catch (e) { return { ok: false, error: e.message }; }
    },
    async updateAddress(id, patch) {
      try {
        await this.rest('addresses?id=eq.' + encodeURIComponent(id), {
          method: 'PATCH', body: Object.assign({}, patch, { updated_at: new Date().toISOString() }),
          headers: { Prefer: 'return=minimal' }
        });
        return { ok: true };
      } catch (e) { return { ok: false, error: e.message }; }
    },
    async deleteAddress(id) {
      try {
        await this.rest('addresses?id=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
        return { ok: true };
      } catch (e) { return { ok: false, error: e.message }; }
    },
    async setDefaultAddress(id) {
      try {
        await this.rest('rpc/set_default_address', { method: 'POST', body: { p_id: id } });
        return { ok: true };
      } catch (e) { return { ok: false, error: e.message }; }
    },

    /* ---------- datos personales ---------- */
    async exportData() {
      try { return await this.rest('rpc/export_my_data', { method: 'POST', body: {} }); }
      catch (e) { return null; }
    },
    async deleteAccount() {
      try {
        await this.rest('rpc/delete_my_account', { method: 'POST', body: {} });
        this._setSession(null);
        return { ok: true };
      } catch (e) { return { ok: false, error: e.message }; }
    },

    async branches() {
      try {
        const rows = await this.rest('branches?select=id,carrier,state,city,name,address,phone&active=eq.true&order=state.asc,city.asc,name.asc');
        return rows || [];
      } catch (e) { return []; }
    },

    /* ---------- catálogo ---------- */
    async products() {
      const rows = await this.rest('products_public?select=*&order=sort_order.asc');
      return (rows || []).map(function (r) {
        return {
          id: r.id, slug: r.slug, brand: r.brand, title: r.title, sub: r.subtitle || '',
          cat: r.category, subcat: r.subcategory || '', cond: r.condition || '', availability: r.availability,
          price: Number(r.price_usd !== undefined ? r.price_usd : r.price_eur), compare: (r.compare_usd || r.compare_eur) ? Number(r.compare_usd || r.compare_eur) : 0,
          img: r.image_url || 'assets/img/placeholder.svg',
          images: Array.isArray(r.images) ? r.images : [],
          links: Array.isArray(r.links) ? r.links : [],
          variants: Array.isArray(r.variants) ? r.variants : [],
          specs: Array.isArray(r.specs) ? r.specs : [],
          details: (r.details && typeof r.details === 'object') ? r.details : {},
          source: (r.source && typeof r.source === 'object') ? r.source : {},
          weight: r.weight_lb !== null && r.weight_lb !== undefined ? Number(r.weight_lb) : null,
          dims: (r.dims_in && typeof r.dims_in === 'object') ? r.dims_in : null,
          marginPct: r.margin_pct !== null && r.margin_pct !== undefined ? Number(r.margin_pct) : null,
          delivery: r.deliveries || ['express', 'smart'],
          featured: !!r.featured, tags: r.tags || [],
          added: (r.created_at || '').slice(0, 10)
        };
      });
    },

    /* ---------- alta de producto (admin) ---------- */
    async createProduct(p) {
      if (!this.session) return { ok: false, error: 'Sesión no válida' };
      const slug = p.slug || String(p.brand + ' ' + p.title).toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) + '-' + Date.now().toString(36).slice(-4);
      const row = {
        id: slug,
        slug: slug,
        brand: p.brand || '',
        title: p.title || '',
        subtitle: p.sub || '',
        category: p.cat || 'Tecnología',
        subcategory: p.subcat || null,
        condition: p.cond || '',
        availability: p.availability || 'bajo-pedido',
        price_usd: Number(p.price) || 0,
        compare_usd: p.compare ? Number(p.compare) : null,
        image_url: p.img || '',
        images: Array.isArray(p.images) ? p.images : [],
        links: Array.isArray(p.links) ? p.links : [],
        variants: Array.isArray(p.variants) ? p.variants : [],
        specs: Array.isArray(p.specs) ? p.specs : [],
        details: (p.details && typeof p.details === 'object') ? p.details : {},
        source: (p.source && typeof p.source === 'object') ? p.source : {},
        weight_lb: p.weight === undefined ? null : p.weight,
        dims_in: p.dims || null,
        margin_pct: p.marginPct === undefined ? null : p.marginPct,
        deliveries: Array.isArray(p.delivery) && p.delivery.length ? p.delivery : ['express', 'smart'],
        featured: false,
        tags: Array.isArray(p.tags) ? p.tags : ['nuevo'],
        active: true,
        sort_order: 200
      };
      try {
        const rows = await this.rest('products', { method: 'POST', body: row, headers: { Prefer: 'return=representation' } });
        if (p.cost) {
          try {
            await this.rest('supplier_costs', {
              method: 'POST',
              body: { product_id: slug, cost_usd: Number(p.cost) || 0, supplier: (p.supplier && p.supplier.name) || null, supplier_url: (p.supplier && p.supplier.url) || null },
              headers: { Prefer: 'return=minimal' }
            });
          } catch (e) {}
        }
        return { ok: true, product: rows && rows[0] };
      } catch (e) { return { ok: false, error: e.message }; }
    },

    async uploadImage(file, prefix) {
      if (!this.session) return { ok: false, error: 'Sesión no válida' };
      try {
        const ext = (String(file.name || 'foto').split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
        const path = (prefix || 'productos') + '/' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
        const res = await fetch(URL + '/storage/v1/object/products/' + path, {
          method: 'POST',
          headers: {
            apikey: KEY,
            Authorization: 'Bearer ' + this.session.access_token,
            'Content-Type': file.type || 'image/jpeg'
          },
          body: file
        });
        if (!res.ok) {
          const detail = await res.text().catch(function () { return ''; });
          return { ok: false, error: 'Storage ' + res.status + ' ' + detail.slice(0, 120) };
        }
        return { ok: true, url: URL + '/storage/v1/object/public/products/' + path };
      } catch (e) { return { ok: false, error: e.message }; }
    },

    async updateProduct(id, patch) {
      try {
        const body = {};
        ['brand', 'title', 'subtitle', 'category', 'subcategory', 'condition', 'availability', 'image_url', 'weight_lb', 'dims_in', 'margin_pct'].forEach(function (k) {
          if (patch[k] !== undefined) body[k] = patch[k];
        });
        if (patch.price_usd !== undefined) body.price_usd = Number(patch.price_usd);
        if (patch.compare_usd !== undefined) body.compare_usd = patch.compare_usd ? Number(patch.compare_usd) : null;
        if (patch.images) body.images = patch.images;
        if (patch.links) body.links = patch.links;
        if (patch.variants) body.variants = patch.variants;
        if (patch.specs) body.specs = patch.specs;
        if (patch.details) body.details = patch.details;
        if (patch.source) body.source = patch.source;
        if (patch.deliveries) body.deliveries = patch.deliveries;
        if (patch.active !== undefined) body.active = !!patch.active;
        await this.rest('products?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: body, headers: { Prefer: 'return=minimal' } });
        return { ok: true };
      } catch (e) { return { ok: false, error: e.message }; }
    },

    async addHistory(productId, row) {
      try {
        await this.rest('price_history', {
          method: 'POST',
          body: Object.assign({ product_id: productId }, row),
          headers: { Prefer: 'return=minimal' }
        });
        return { ok: true };
      } catch (e) { return { ok: false, error: e.message }; }
    },

    async submitPayment(order, data) {
      try { return await this.rest('rpc/submit_payment', { method: 'POST', body: { p_order: order, p_data: data } }); }
      catch (e) { return { ok: false, error: e.message }; }
    },

    async reviewPayment(order, action, note, force) {
      try {
        return await this.rest('rpc/review_payment', {
          method: 'POST',
          body: { p_order: order, p_action: action, p_note: note || null, p_force: !!force }
        });
      } catch (e) { return { ok: false, error: e.message }; }
    },

    async adminOrders() {
      try { return await this.rest('orders?select=ref,created_at,customer,total_eur,total_bs,payment_status,payment_ref,status,items,fulfillment,invoice&order=created_at.desc&limit=60'); }
      catch (e) { return []; }
    },

    async productPrivate(id) {
      try { return await this.rest('rpc/product_private', { method: 'POST', body: { p_id: id } }); }
      catch (e) { return null; }
    },

    async adminProfiles() {
      try {
        const p = await this.rest('profiles?select=id,name,phone,cedula,updated_at&order=updated_at.desc&limit=100');
        const r = await this.rest('user_roles?select=user_id,role');
        const roles = {};
        (r || []).forEach(function (x) { roles[x.user_id] = x.role; });
        return (p || []).map(function (x) { return Object.assign({}, x, { role: roles[x.id] || 'customer' }); });
      } catch (e) { return []; }
    },

    async setRole(user, role) {
      try { return await this.rest('rpc/set_role', { method: 'POST', body: { p_user: user, p_role: role } }); }
      catch (e) { return { ok: false, error: e.message }; }
    },

    async refundOrder(order, amount, note) {
      try { return await this.rest('rpc/refund_order', { method: 'POST', body: { p_order: order, p_amount: amount, p_note: note || null } }); }
      catch (e) { return { ok: false, error: e.message }; }
    },

    async adminRequests() {
      try { return await this.rest('requests?select=*&order=created_at.desc&limit=60'); }
      catch (e) { return []; }
    },

    async updateRequest(id, patch) {
      try { await this.rest('requests?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: patch, headers: { Prefer: 'return=minimal' } }); return { ok: true }; }
      catch (e) { return { ok: false, error: e.message }; }
    },

    async audit(limit) {
      try { return await this.rest('admin_audit?select=at,actor,action,target,meta&order=at.desc&limit=' + (limit || 50)); }
      catch (e) { return []; }
    },

    async createTicket(t) {
      try {
        const ref = 'TKT-' + Math.random().toString(36).slice(2, 7).toUpperCase();
        await this.rest('tickets', {
          method: 'POST',
          body: {
            ref: ref,
            user_id: (this.session && this.session.user) ? this.session.user.id : null,
            email: t.email,
            order_ref: t.order || null,
            subject: t.subject,
            message: t.message
          },
          headers: { Prefer: 'return=minimal' }
        });
        return { ok: true, ref: ref };
      } catch (e) { return { ok: false, error: e.message }; }
    },

    async myTickets() {
      try { return await this.rest('tickets?select=ref,subject,status,order_ref,created_at&order=created_at.desc&limit=20'); }
      catch (e) { return []; }
    },

    async adminTickets() {
      try { return await this.rest('tickets?select=ref,email,subject,message,status,order_ref,created_at&order=created_at.desc&limit=60'); }
      catch (e) { return []; }
    },

    async updateTicket(ref, patch) {
      try { await this.rest('tickets?ref=eq.' + encodeURIComponent(ref), { method: 'PATCH', body: Object.assign({ updated_at: new Date().toISOString() }, patch), headers: { Prefer: 'return=minimal' } }); return { ok: true }; }
      catch (e) { return { ok: false, error: e.message }; }
    },

    async setInvoice(order, invoice) {
      try { return await this.rest('rpc/set_invoice', { method: 'POST', body: { p_order: order, p_invoice: invoice } }); }
      catch (e) { return { ok: false, error: e.message }; }
    },

    async orderByRef(ref) {
      try {
        const rows = await this.rest('orders?select=*&ref=eq.' + encodeURIComponent(ref));
        return (rows || [])[0] || null;
      } catch (e) { return null; }
    },

    async proposeSub(order, item, to, note) {
      try { return await this.rest('rpc/propose_substitution', { method: 'POST', body: { p_order: order, p_item: item, p_to: to, p_note: note || null } }); }
      catch (e) { return { ok: false, error: e.message }; }
    },

    async respondSub(order, id, accept) {
      try { return await this.rest('rpc/respond_substitution', { method: 'POST', body: { p_order: order, p_id: id, p_accept: accept } }); }
      catch (e) { return { ok: false, error: e.message }; }
    },

    async updateLine(order, item, patch) {
      try { return await this.rest('rpc/update_line', { method: 'POST', body: { p_order: order, p_item: item, p_patch: patch } }); }
      catch (e) { return { ok: false, error: e.message }; }
    },

    async saveSetting(key, value) {
      try {
        await this.rest('app_settings?on_conflict=key', {
          method: 'POST',
          body: { key: key, value: value, updated_at: new Date().toISOString() },
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }
        });
        return { ok: true };
      } catch (e) { return { ok: false, error: e.message }; }
    },

    async smartQuote(items, pct) {
      try {
        const res = await this.rest('rpc/smartcart_quote', { method: 'POST', body: { p_items: items, p_pct: pct } });
        return res && typeof res === 'object' ? res : { pct: 0, usd: 0, capped: false };
      } catch (e) { return { pct: 0, usd: 0, capped: false }; }
    },

    async loadCart() {
      if (!this.session) return null;
      try {
        const rows = await this.rest('carts?select=items');
        return rows && rows[0] ? rows[0].items : null;
      } catch (e) { return null; }
    },

    async saveCart(items) {
      if (!this.session || !this.session.user) return { ok: false };
      try {
        await this.rest('rpc/save_cart', { method: 'POST', body: { p_items: items || [] } });
        return { ok: true };
      } catch (e) { return { ok: false, error: e.message }; }
    },

    async logRate(bcv, usdt, source) {
      try {
        await this.rest('rate_history', { method: 'POST', body: { bcv: bcv, usdt: usdt, source: source || 'auto' }, headers: { Prefer: 'return=minimal' } });
        return { ok: true };
      } catch (e) { return { ok: false }; }
    },

    async categorySettings() {
      try { return await this.rest('category_settings?select=category,margin_pct'); } catch (e) { return []; }
    },

    async saveCategoryMargins(rows) {
      try {
        for (const r of rows) {
          await this.rest('category_settings?on_conflict=category', {
            method: 'POST',
            body: { category: r.category, margin_pct: Number(r.margin_pct) || 0, updated_at: new Date().toISOString() },
            headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }
          });
        }
        return { ok: true };
      } catch (e) { return { ok: false, error: e.message }; }
    },

    async settings() {
      try {
        const rows = await this.rest('app_settings?select=key,value');
        const out = {};
        (rows || []).forEach(function (r) { out[r.key] = r.value; });
        return out;
      } catch (e) { return {}; }
    },

    async orderProfitOk(items) {
      try {
        const res = await this.rest('rpc/order_profit_ok', { method: 'POST', body: { p_items: items } });
        return res === true || res === 'true';
      } catch (e) { return true; }
    },

    async decrementStock(productId, variantId, qty) {
      try {
        return await this.rest('rpc/decrement_variant_stock', {
          method: 'POST',
          body: { p_product_id: productId, p_variant_id: variantId, p_qty: qty }
        });
      } catch (e) { return null; }
    },

    async setCost(productId, cost, supplier, url, breakdown) {
      try {
        await this.rest('supplier_costs?product_id=eq.' + encodeURIComponent(productId), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
        await this.rest('supplier_costs', {
          method: 'POST',
          body: {
            product_id: productId,
            supplier: supplier || 'Proveedor por definir',
            cost_usd: Number(cost) || 0,
            supplier_url: url || null,
            breakdown: breakdown || {},
            updated_at: new Date().toISOString()
          },
          headers: { Prefer: 'return=minimal' }
        });
        return { ok: true };
      } catch (e) { return { ok: false, error: e.message }; }
    },

    async deleteProduct(id) {
      // Borrado lógico: el producto sale del catálogo pero se puede recuperar.
      if (!id || typeof id !== 'string' || id.length < 3) return { ok: false, error: 'Producto no válido' };
      try {
        await this.rest('products?id=eq.' + encodeURIComponent(id), {
          method: 'PATCH',
          body: { active: false },
          headers: { Prefer: 'return=minimal' }
        });
        return { ok: true };
      } catch (e) { return { ok: false, error: e.message }; }
    },

    /* ---------- pedidos ---------- */
    async createOrder(order) {
      const row = {
        ref: order.ref,
        user_id: this.session ? this.session.user && this.session.user.id : null,
        customer: order.customer,
        items: order.items,
        subtotal_eur: order.subtotal,
        delivery_key: order.deliveryKey,
        delivery_eur: order.shipping,
        discount_eur: order.off || 0,
        total_eur: order.total,
        rate_bs: order.rate,
        total_bs: order.totalBs,
        pay_method: order.pay,
        status: order.status || 'recibido'
      };
      if (!row.user_id) delete row.user_id;
      // return=minimal: la fila no se puede devolver porque la política de
      // lectura solo permite ver pedidos propios y este puede ser de invitado.
      return this.rest('orders', { method: 'POST', body: row, headers: { Prefer: 'return=minimal' } });
    },

    async myOrders() {
      if (!this.session) return [];
      return this.rest('orders?select=*&order=created_at.desc') || [];
    },

    async trackOrder(ref, email) {
      const data = await this.rest('rpc/track_order', { method: 'POST', body: { p_ref: ref, p_email: email } });
      return data || null;
    },

    /* ---------- favoritos ---------- */
    async favorites() {
      if (!this.session) return [];
      const rows = await this.rest('favorites?select=product_id');
      return (rows || []).map(function (r) { return r.product_id; });
    },
    async addFavorite(productId) {
      if (!this.session) return;
      try {
        await this.rest('favorites', { method: 'POST', body: { user_id: this.session.user.id, product_id: productId } });
      } catch (e) { if (e.status !== 409) throw e; }
    },
    async removeFavorite(productId) {
      if (!this.session) return;
      await this.rest('favorites?product_id=eq.' + encodeURIComponent(productId), { method: 'DELETE' });
    },

    /* ---------- solicitudes y newsletter ---------- */
    async createRequest(data) {
      return this.rest('requests', { method: 'POST', body: Object.assign({}, data, { user_id: this.session ? this.session.user && this.session.user.id : null }), headers: { Prefer: 'return=minimal' } });
    },
    async subscribe(email) {
      try {
        return await this.rest('newsletter', { method: 'POST', body: { email: email } });
      } catch (e) {
        if (e.status === 409) return null; // ya estaba suscrito
        throw e;
      }
    }
  };

  ML.SB = SB;
})();
