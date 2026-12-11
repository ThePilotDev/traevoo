/* =========================================================
   TRAEVOO — configuración del negocio
   Cambia aquí marca, tasa, entregas y datos de cobro.
   ========================================================= */
window.ML = window.ML || {};

ML.CONFIG = {
  brand: 'Traevoo',
  legalName: 'Traevoo C.A.',
  claim: 'Lo difícil de encontrar, más fácil de comprar.',
  domain: 'traevoo.com',
  email: 'hola@traevoo.com',
  whatsapp: '584120000000',          // formato internacional, sin + ni espacios
  instagram: 'traevoo',
  city: 'Caracas, Venezuela',

  // ---- Supabase --------------------------------------------------------
  // La publishable key está diseñada para el navegador: no da acceso a nada
  // que las políticas RLS no permitan. Nunca pongas aquí la service_role.
  supabase: (window.__ENV__ && window.__ENV__.supabase) || {
    url: 'https://kvaltsoikkxmcgfrprfv.supabase.co',
    key: 'sb_publishable_b_rk62fgVkXsJqe_WViSCw_p0g70K68'
  },

  // ---- Tasa de cambio -------------------------------------------------
  // source: 'oficial' (BCV) o 'paralelo'.
  // spread: ajuste que cubre TU costo real de comprar divisas.
  // OJO: hoy el euro paralelo está ~15,7% arriba del BCV. Si el spread no
  // cubre esa brecha, pierdes dinero en cada venta.
  // Precio base en USD al nivel USDT. La brecha entre USDT y BCV se
  // convierte en descuento para quien paga en divisas, redondeada a 5.
  fx: {
    endpointUsd: 'https://ve.dolarapi.com/v1/dolares',
    ttlMs: 3 * 60 * 60 * 1000,
    rounding: 5,
    minDiscount: 5,
    maxDiscount: 35,
    fallback: { bcv: 939.32, usdt: 1091.88 }
  },

  // ---- Precios y moneda ------------------------------------------------
  currency: { code: 'USD', symbol: 'US$', decimals: 0 },

  margin: 0.10,

  // Impuesto de compra en EE. UU. que se suma al costo real (7% Florida).
  ebay: { taxRate: 0.07 },

  // ---- Entregas Traevoo (EUR) -----------------------------------------
  delivery: {
    express: {
      label: 'Traevoo Express',
      icon: 'bolt',
      days: '7–10 días',
      leadMin: 7, leadMax: 10,
      price: 24.9,
      note: 'Entrega prioritaria. Recibe tu compra en menos tiempo.',
      short: 'Prioritaria'
    },
    smart: {
      label: 'Traevoo Smart',
      icon: 'box',
      days: '18–25 días',
      leadMin: 18, leadMax: 25,
      price: 11.9,
      note: 'Entrega económica. Ahorra eligiendo una entrega más pausada.',
      short: 'Económica'
    },
    now: {
      label: 'Traevoo Now',
      icon: 'clock',
      days: '24–48 h',
      leadMin: 1, leadMax: 2,
      price: 4.9,
      note: 'Entrega desde inventario en Venezuela. Disponible próximamente.',
      short: 'Próximamente',
      disabled: true
    }
  },
  freeDeliveryFrom: 280,             // Express gratis desde este monto en EUR
  rateLockMinutes: 20,

  coupon: { code: 'BIENVENIDA10', off: 0.10 },

  // ---- Datos de cobro --------------------------------------------------
  pay: {
    pagomovil: {
      bank: 'Banco de Venezuela',
      phone: '04247401768',
      id: '32155806',
      holder: 'Jose Gregorio Duarte Navarro'
    },
    binance: {
      id: 'thepilotdev@gmail.com',
      mail: 'thepilotdev@gmail.com'
    }
  }
};
