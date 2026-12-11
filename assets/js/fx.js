/* =========================================================
   TRAEVOO — precios en dólares y brecha USDT/BCV
   El precio base está en USD al nivel USDT. Quien paga en
   divisas recibe un descuento igual a la brecha BCV↔USDT,
   redondeada hacia abajo al múltiplo de 5.
   ========================================================= */
(function () {
  const CFG = ML.CONFIG.fx;
  const KEY = 'traevoo.fx.v2';

  const FX = {
    rate: null,

    _read() {
      try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
    },
    _write(data) {
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
    },

    _compose(bcv, usdt, at, stale) {
      const b = Number(bcv) || 0;
      const u = Number(usdt) || b;
      const gap = b > 0 ? Math.max(0, (u - b) / b) : 0;
      const step = CFG.rounding || 5;
      let discount = Math.floor((gap * 100) / step) * step;
      discount = Math.max(CFG.minDiscount || 0, Math.min(CFG.maxDiscount || 35, discount));
      if (gap <= 0) discount = 0;

      this.rate = {
        bcv: Math.round(b * 100) / 100,
        usdt: Math.round(u * 100) / 100,
        gap: Math.round(gap * 1000) / 10,
        discount: discount,
        at: at || new Date().toISOString(),
        stale: !!stale
      };
      return this.rate;
    },

    async load(force) {
      const cached = this._read();
      if (cached && !force) {
        const fresh = Date.now() - new Date(cached.savedAt).getTime() < CFG.ttlMs;
        this._compose(cached.bcv, cached.usdt, cached.at, !fresh);
        if (fresh) return this.rate;
      }
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 7000);
        const res = await fetch(CFG.endpointUsd, { signal: ctrl.signal, headers: { accept: 'application/json' } });
        clearTimeout(t);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const list = await res.json();
        const arr = Array.isArray(list) ? list : [list];
        const pick = (names) => {
          for (const n of names) {
            const hit = arr.find((x) => String(x.fuente || '').toLowerCase() === n);
            if (hit && Number(hit.promedio)) return Number(hit.promedio);
          }
          return 0;
        };
        const bcv = pick(['oficial', 'bcv']);
        const usdt = pick(['binance', 'paralelo', 'usdt', 'monitor']);
        if (!bcv) throw new Error('sin BCV');
        const at = (arr.find((x) => x.fuente === 'oficial') || {}).fechaActualizacion || new Date().toISOString();
        this._compose(bcv, usdt || bcv, at, false);
        this._write({ bcv: this.rate.bcv, usdt: this.rate.usdt, at: at, savedAt: new Date().toISOString() });
        this._log();
        return this.rate;
      } catch (e) {
        if (cached && cached.bcv) this._compose(cached.bcv, cached.usdt, cached.at, true);
        else this._compose(CFG.fallback.bcv, CFG.fallback.usdt, new Date().toISOString(), true);
        return this.rate;
      }
    },

    _log() {
      try {
        if (!ML.SB || !ML.SB.enabled) return;
        const last = Number(localStorage.getItem('traevoo.rateLog') || 0);
        if (Date.now() - last < 3 * 60 * 60 * 1000) return;
        localStorage.setItem('traevoo.rateLog', String(Date.now()));
        ML.SB.logRate(this.rate.bcv, this.rate.usdt, CFG.endpointUsd);
      } catch (e) {}
    },

    /** Tasa EUR/USD para conversiones puntuales. */
    async loadEur() {
      try {
        const res = await fetch('https://ve.dolarapi.com/v1/euros', { headers: { accept: 'application/json' } });
        if (!res.ok) return null;
        const list = await res.json();
        const arr = Array.isArray(list) ? list : [list];
        const pick = arr.find((x) => x.fuente === 'oficial') || arr[0];
        this.eur = Number(pick && pick.promedio) || null;
        return this.eur;
      } catch (e) { return null; }
    },

    /** Convierte un monto en USD a EUR usando las tasas del día. */
    usdToEur(usd) {
      if (!this.eur || !this.rate || !this.rate.bcv) return null;
      return (Number(usd) || 0) * (this.eur / this.rate.bcv);
    },

    get applied() { return this.rate ? this.rate.usdt : (CFG.fallback.usdt || CFG.fallback.bcv); },
    get base() { return this.rate ? this.rate.bcv : CFG.fallback.bcv; },
    get discount() { return this.rate ? this.rate.discount : 0; },

    /** Bolívares a la tasa USDT (el precio ya está al nivel USDT). */
    bs(usd) { return (Number(usd) || 0) * this.applied; },

    /** Lo que se paga en divisas, con el descuento de la brecha. */
    net(usd) { return (Number(usd) || 0) * (1 - this.discount / 100); },

    dateLabel() {
      if (!this.rate) return '—';
      const d = new Date(this.rate.at);
      if (isNaN(d)) return '—';
      return d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short' });
    },
    shortLabel() {
      if (!this.rate) return '—';
      return 'BCV ' + ML.fmtRate(this.rate.bcv) + ' · USDT ' + ML.fmtRate(this.rate.usdt);
    }
  };

  FX._compose(CFG.fallback.bcv, CFG.fallback.usdt, new Date().toISOString(), true);
  FX.eur = null;
  ML.FX = FX;
})();
