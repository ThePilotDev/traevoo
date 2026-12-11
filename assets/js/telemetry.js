/* =========================================================
   TRAEVOO — monitoreo de errores del cliente
   Envía a Supabase (tabla client_errors) como máximo 5 por
   sesión, sin datos personales. Si falla, no hace nada.
   ========================================================= */
(function () {
  const CFG = (ML.CONFIG && ML.CONFIG.supabase) || {};
  if (!CFG.url || !CFG.key) return;

  const MAX = 5;
  const seen = {};
  let sent = 0;

  function send(payload) {
    if (sent >= MAX) return;
    const key = (payload.message || '').slice(0, 80);
    if (seen[key]) return;
    seen[key] = 1;
    sent++;
    try {
      fetch(CFG.url + '/rest/v1/client_errors', {
        method: 'POST',
        keepalive: true,
        headers: {
          apikey: CFG.key,
          Authorization: 'Bearer ' + CFG.key,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal'
        },
        body: JSON.stringify({
          message: String(payload.message || 'error').slice(0, 500),
          stack: payload.stack ? String(payload.stack).slice(0, 2000) : null,
          url: location.pathname + location.hash,
          ua: navigator.userAgent.slice(0, 200)
        })
      }).catch(function () {});
    } catch (e) {}
  }

  window.addEventListener('error', function (e) {
    if (!e || !e.message) return;
    send({ message: e.message, stack: e.error && e.error.stack });
  });

  window.addEventListener('unhandledrejection', function (e) {
    const r = e && e.reason;
    send({ message: (r && r.message) || 'promesa rechazada', stack: r && r.stack });
  });
})();
