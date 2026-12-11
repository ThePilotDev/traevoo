/* =========================================================
   TRAEVOO — tasa euro ↔ bolívar
   Fuente pública: ve.dolarapi.com (BCV y paralelo).
   Cachea 6 h y cae a un valor de respaldo si no hay internet.
   ========================================================= */
(function () {
  const CFG = ML.CONFIG.fx;
  const KEY = 'traevoo.fx.v1';

  const FX = {
    rate: null,

    _read() {
      try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
    },
    _write(data) {
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
    },
    _compose(base, at, stale) {
      const applied = Math.round(base * (1 + CFG.spread) * 100) / 100;
      this.rate = {
        base: Math.round(base * 100) / 100,
        applied,
        spread: CFG.spread,
        source: CFG.source,
        at: at || new Date().toISOString(),
        stale: !!stale
      };
      return this.rate;
    },

    /** Carga la tasa. Devuelve una promesa con el objeto rate. */
    async load(force) {
      const cached = this._read();
      if (cached && !force) {
        const fresh = Date.now() - new Date(cached.savedAt).getTime() < CFG.ttlMs;
        this._compose(cached.base, cached.at, !fresh);
        if (fresh) return this.rate;
      }
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 7000);
        const res = await fetch(CFG.endpointEur, { signal: ctrl.signal, headers: { accept: 'application/json' } });
        clearTimeout(t);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const list = await res.json();
        const arr = Array.isArray(list) ? list : [list];
        const pick = arr.find((x) => x.fuente === CFG.source) || arr[0];
        const base = Number(pick && pick.promedio);
        if (!base || isNaN(base)) throw new Error('sin dato');
        const at = pick.fechaActualizacion || new Date().toISOString();
        this._compose(base, at, false);
        this._write({ base, at, savedAt: new Date().toISOString() });
        return this.rate;
      } catch (e) {
        if (cached && cached.base) {
          this._compose(cached.base, cached.at, true);
        } else {
          this._compose(CFG.fallbackEur, new Date().toISOString(), true);
        }
        return this.rate;
      }
    },

    get applied() { return this.rate ? this.rate.applied : CFG.fallbackEur * (1 + CFG.spread); },
    get base() { return this.rate ? this.rate.base : CFG.fallbackEur; },

    bs(eur) { return (Number(eur) || 0) * this.applied; },

    dateLabel() {
      if (!this.rate) return '—';
      const d = new Date(this.rate.at);
      if (isNaN(d)) return '—';
      return d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short' });
    },
    shortLabel() {
      if (!this.rate) return '—';
      return 'BCV ' + ML.fmtRate(this.rate.base) + ' + ' + Math.round(this.rate.spread * 100) + '%';
    }
  };

  // Tasa de arranque: evita cualquier lectura nula antes de que responda la API.
  FX._compose(CFG.fallbackEur, new Date().toISOString(), true);
  ML.FX = FX;
})();
