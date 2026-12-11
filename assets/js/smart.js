/* =========================================================
   TRAEVOO — SmartCart
   Descuento por valor y por volumen. Los niveles NO se suman:
   se aplica el mayor. El tope final lo decide el backend según
   el margen de cada producto (ML.smartPct).
   ========================================================= */
(function () {
  const CFG = {
    enabled: true,
    tiers: [{ min: 150, off: 3 }, { min: 300, off: 5 }, { min: 500, off: 8 }],
    volume: [{ qty: 2, off: 2 }, { qty: 3, off: 3 }],
    maxOff: 10,
    minMargin: 0.06
  };

  const SMART = {
    cfg: CFG,

    load(settings) {
      if (!settings || typeof settings !== 'object') return;
      if (Array.isArray(settings.tiers)) CFG.tiers = settings.tiers;
      if (Array.isArray(settings.volume)) CFG.volume = settings.volume;
      if (settings.maxOff !== undefined) CFG.maxOff = Number(settings.maxOff);
      if (settings.minMargin !== undefined) CFG.minMargin = Number(settings.minMargin);
      if (settings.enabled !== undefined) CFG.enabled = !!settings.enabled;
    },

    tierFor(subtotal) {
      const tiers = (CFG.tiers || []).slice().sort((a, b) => a.min - b.min);
      let tier = null, next = null;
      tiers.forEach((t) => {
        if (subtotal >= t.min) tier = t;
        else if (!next) next = t;
      });
      return { tier, next };
    },

    volumeFor(qty) {
      let best = null;
      (CFG.volume || []).slice().sort((a, b) => a.qty - b.qty).forEach((v) => { if (qty >= v.qty) best = v; });
      return best;
    },

    /** Descuento nominal antes de la protección de margen. */
    nominal(subtotal, qty) {
      const t = this.tierFor(subtotal);
      const v = this.volumeFor(qty);
      const valueOff = t.tier ? Number(t.tier.off) : 0;
      const volOff = v ? Number(v.off) : 0;
      const off = Math.min(Number(CFG.maxOff) || 0, Math.max(valueOff, volOff));
      return {
        off: off,
        valueOff: valueOff,
        volOff: volOff,
        by: volOff > valueOff ? 'volumen' : 'valor',
        next: t.next,
        missing: t.next ? Math.max(0, t.next.min - subtotal) : 0
      };
    },

    /** Reparte el descuento de forma proporcional entre las líneas. */
    alloc(lines, pct) {
      return (lines || []).map((l) => {
        const base = (l.price || l.p.price) * l.qty;
        return { key: l.key, usd: Math.round(base * (Number(pct) || 0) / 100 * 100) / 100 };
      });
    }
  };

  ML.SMART = SMART;
})();
