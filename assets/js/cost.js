/* =========================================================
   TRAEVOO — motor de costos
   Costo real de traer una pieza a Venezuela, en USD.
   Fórmula: origen + envío USA + tax + protección + flete
   (peso facturable) + nacionalización + reservas + comisión.
   ========================================================= */
(function () {
  const CFG = {
    taxRate: 0.07,            // impuesto de compra en EE. UU.
    protectionRate: 0.01,     // 1% si el artículo supera el umbral
    protectionFrom: 100,      // USD
    freightPerLb: 12,         // USD por libra facturable
    volumetricDivisor: 139,   // in³ por libra
    minBillableLb: 0.5,
    importRate: 0,            // nacionalización proporcional (ajustable)
    nationalization: 0,       // costo fijo por envío (ajustable)
    reserveRate: 0.03,        // garantías, incidencias y devoluciones
    paymentFee: 0.035,        // comisión de cobro y conversión
    margin: 0.10,             // margen por defecto
    minProfit: 5              // beneficio mínimo por pieza (USD)
  };

  const COST = {
    cfg: CFG,

    volumetric(l, w, h) {
      const L = Number(l) || 0, W = Number(w) || 0, H = Number(h) || 0;
      if (!L || !W || !H) return 0;
      return (L * W * H) / CFG.volumetricDivisor;
    },

    /**
     * @param {object} o {price, shipping, weightLb, dims:{l,w,h}, margin}
     * @returns desglose completo con costo y precio sugerido
     */
    compute(o) {
      const price = Math.max(0, Number(o && o.price) || 0);
      const shipping = Math.max(0, Number(o && o.shipping) || 0);
      const realLb = Math.max(0, Number(o && o.weightLb) || 0);
      const dims = (o && o.dims) || null;
      const volLb = dims ? this.volumetric(dims.l, dims.w, dims.h) : 0;
      const billable = Math.max(realLb, volLb, CFG.minBillableLb);

      const tax = price * CFG.taxRate;
      const protection = price > CFG.protectionFrom ? price * CFG.protectionRate : 0;
      const freight = billable * CFG.freightPerLb;

      const base = price + shipping + tax + protection + freight;
      const nationalization = base * CFG.importRate + CFG.nationalization;
      const reserves = base * CFG.reserveRate;

      const subtotal = base + nationalization + reserves;
      const fees = subtotal * CFG.paymentFee;
      const cost = subtotal + fees;

      const margin = (o && o.margin !== undefined && o.margin !== null && o.margin !== '') ? Number(o.margin) : CFG.margin;
      let sale = cost * (1 + margin);
      if (sale - cost < CFG.minProfit) sale = cost + CFG.minProfit;

      const r2 = (n) => Math.round(n * 100) / 100;
      return {
        price: r2(price),
        shipping: r2(shipping),
        tax: r2(tax),
        protection: r2(protection),
        weightReal: r2(realLb),
        weightVolumetric: r2(volLb),
        weightBillable: r2(billable),
        freight: r2(freight),
        nationalization: r2(nationalization),
        reserves: r2(reserves),
        fees: r2(fees),
        cost: r2(cost),
        margin: margin,
        sale: r2(sale),
        profit: r2(sale - cost)
      };
    },

    /** Precio de venta sugerido para un costo dado. */
    saleFrom(cost, margin) {
      const m = (margin === undefined || margin === null || margin === '') ? CFG.margin : Number(margin);
      const c = Number(cost) || 0;
      const sale = Math.max(c * (1 + m), c + CFG.minProfit);
      return Math.round(sale * 100) / 100;
    }
  };

  ML.COST = COST;
})();
