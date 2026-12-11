/* Staging: proyecto Supabase propio, sin indexar y con aviso visible. */
window.__ENV__ = {
  name: 'staging',
  supabase: {
    url: 'https://hkeaninenwvaqiyjmzfo.supabase.co',
    key: 'sb_publishable_ffDa3s_c4KzVc3VHQHGBog_Tg9YYJAe'
  },
  noindex: true,
  debug: true
};

(function () {
  function badge() {
    if (document.getElementById('env-badge')) return;
    var el = document.createElement('div');
    el.id = 'env-badge';
    el.textContent = 'STAGING';
    el.setAttribute('style', [
      'position:fixed', 'left:12px', 'bottom:12px', 'z-index:9999',
      'background:#5B79E6', 'color:#fff', 'font:500 9px/1 "JetBrains Mono",monospace',
      'letter-spacing:.18em', 'padding:8px 10px', 'border-radius:3px',
      'pointer-events:none', 'box-shadow:0 4px 14px rgba(0,0,0,.18)'
    ].join(';'));
    document.body.appendChild(el);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', badge);
  else badge();
})();
