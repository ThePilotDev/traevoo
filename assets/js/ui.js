/* =========================================================
   TRAEVOO — helpers de interfaz
   ========================================================= */
(function () {
  const nf0 = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 0 });
  const nf2 = new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const ICONS = {
    search: '<circle cx="11" cy="11" r="6.6"/><path d="m16.2 16.2 4.3 4.3"/>',
    user: '<circle cx="12" cy="8.4" r="3.5"/><path d="M4.9 20c1.2-3.6 3.9-5.5 7.1-5.5s5.9 1.9 7.1 5.5"/>',
    cart: '<path d="M5.5 7.5h13l1.2 12a1.6 1.6 0 0 1-1.6 1.7H5.9a1.6 1.6 0 0 1-1.6-1.7l1.2-12Z"/><path d="M9 9V6.6a3 3 0 0 1 6 0V9"/>',
    heart: '<path d="M12 20s-7.4-4.4-7.4-9.3A4 4 0 0 1 12 8a4 4 0 0 1 7.4 2.7C19.4 15.6 12 20 12 20Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    upRight: '<path d="M7 17 17 7M8 7h9v9"/>',
    check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
    bolt: '<path d="M13 2 4.5 13.2H11L10 22l8.6-11.4H12L13 2Z"/>',
    box: '<path d="m12 3 8 4.4v9.2L12 21l-8-4.4V7.4L12 3Z"/><path d="m4 7.4 8 4.4 8-4.4M12 11.8v9.2"/>',
    spark: '<path d="M12 3.2 13.6 9l5.8 1.6-5.8 1.6L12 18l-1.6-5.8L4.6 10.6 10.4 9 12 3.2Z"/>',
    truck: '<path d="M2.8 7h10.8v9H2.8z"/><path d="M13.6 10h3.7l3 3v3h-6.7z"/><circle cx="6.6" cy="18" r="1.7"/><circle cx="17" cy="18" r="1.7"/>',
    shield: '<path d="M12 3.5 19 6v5.4c0 4.3-3 7.4-7 8.9-4-1.5-7-4.6-7-8.9V6l7-2.5Z"/><path d="m9.2 11.8 2.1 2.1 3.8-3.9"/>',
    globe: '<circle cx="12" cy="12" r="8.4"/><path d="M3.7 12h16.6M12 3.6c2.2 2.4 3.3 5.3 3.3 8.4s-1.1 6-3.3 8.4c-2.2-2.4-3.3-5.3-3.3-8.4s1.1-6 3.3-8.4Z"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    trash: '<path d="M4.5 7h15M9.5 7V5h5v2M7 7l.9 13h8.2L17 7"/>',
  pencil: '<path d="M4 20h4L18 10l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
  share: '<circle cx="6" cy="12" r="2.4"/><circle cx="17.5" cy="6" r="2.4"/><circle cx="17.5" cy="18" r="2.4"/><path d="m8.2 10.8 7.2-3.6M8.2 13.2l7.2 3.6"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="1.8"/><path d="M15 5.5H6.3A1.3 1.3 0 0 0 5 6.8v8.7"/>',
    lock: '<rect x="4.6" y="10" width="14.8" height="10.2" rx="2.2"/><path d="M8.2 10V7.6a3.8 3.8 0 0 1 7.6 0V10"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.2"/><path d="m4 7 8 6 8-6"/>',
    check2: '<circle cx="12" cy="12" r="8.6"/><path d="m8.4 12 2.4 2.4 4.8-4.9"/>',
    whatsapp: '<path d="M12 2.2a9.8 9.8 0 0 0-8.4 14.9L2.3 21.8l4.8-1.3A9.8 9.8 0 1 0 12 2.2Z"/><path d="M8.5 7.8c-.3.5-.7 1.2-.2 2.2.5 1 1.6 2.3 3 3 .9.5 1.9.8 2.5.4.4-.3.7-.8.8-1.1.1-.2 0-.4-.2-.5l-1.4-.7c-.2-.1-.4 0-.5.1l-.5.7c-.1.2-.3.2-.5.1-.8-.4-1.9-1.4-2.3-2.3-.1-.2 0-.4.1-.5l.6-.5c.1-.1.2-.3.1-.5l-.7-1.5c-.1-.2-.3-.3-.5-.2l-.7.3Z"/>',
    instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.6"/><circle cx="12" cy="12" r="3.7"/><circle cx="17" cy="7" r=".9" fill="currentColor" stroke="none"/>',
    clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.6V12l3 1.9"/>',
    pin: '<path d="M12 21s6.4-6 6.4-10.9a6.4 6.4 0 1 0-12.8 0C5.6 15 12 21 12 21Z"/><circle cx="12" cy="10" r="2.2"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    filter: '<path d="M4 6.5h16M7 12h10M10 17.5h4"/>',
    star: '<path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1.1 5.8-5.3-2.8-5.3 2.8 1.1-5.8L3.5 9.8l5.9-.8L12 3.6Z"/>',
    tag: '<path d="M4 4.5h6.6l8.9 8.9-6.5 6.5L4 11V4.5Z"/><circle cx="8.2" cy="8.2" r="1.2"/>'
  };

  function icon(name, cls) {
    const path = ICONS[name] || '';
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmtUSD(n, withSymbol) {
    const v = Number(n) || 0;
    const str = Number.isInteger(v) ? nf0.format(v) : nf2.format(v);
    return (withSymbol === false ? '' : (ML.CONFIG.currency ? ML.CONFIG.currency.symbol + ' ' : 'US$ ')) + str;
  }
  function fmtBs(n, decimals) {
    const v = Number(n) || 0;
    return 'Bs ' + (decimals ? nf2.format(v) : nf0.format(Math.round(v)));
  }
  function fmtNum(n) { return nf0.format(Number(n) || 0); }

  function waLink(msg) {
    return 'https://wa.me/' + ML.CONFIG.whatsapp + '?text=' + encodeURIComponent(msg || '');
  }

  function dateLong(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  function timeShort(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
  }

  /* Suma días hábiles y devuelve "18–27 dic" */
  function etaRange(min, max) {
    const add = (n) => {
      const d = new Date();
      let left = n;
      while (left > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) left--; }
      return d;
    };
    const f = (d) => d.toLocaleDateString('es-VE', { day: 'numeric', month: 'short' }).replace(/\./g, '').replace(/-/g, ' ');
    return f(add(Number(min) || 0)) + ' – ' + f(add(Number(max) || 0));
  }

  let toastTimer = null;
  function toast(msg, kind) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    root.innerHTML = '<div class="toast ' + (kind || '') + '">' + (kind === 'ok' ? icon('check') : '') + '<span>' + esc(msg) + '</span></div>';
    const el = root.firstElementChild;
    requestAnimationFrame(() => el.classList.add('is-in'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('is-in');
      setTimeout(() => { root.innerHTML = ''; }, 260);
    }, 2800);
  }

  let lastFocus = null;
  function openModal(html, opts) {
    const root = document.getElementById('modal-root');
    const o = opts || {};
    lastFocus = document.activeElement;
    root.innerHTML = '<div class="modal-veil"><div class="modal ' + (o.cls || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.label || 'Ventana') + '">' + html + '</div></div>';
    document.documentElement.classList.add('is-locked');
    const veil = root.querySelector('.modal-veil');
    veil.addEventListener('click', (e) => { if (e.target === veil) closeModal(); });
    setTimeout(() => {
      const focusable = root.querySelector('input,button,select,textarea,a[href]');
      if (focusable) focusable.focus({ preventScroll: true });
    }, 40);
    if (o.onMount) o.onMount(root);
  }
  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = '';
    document.documentElement.classList.remove('is-locked');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => toast('Copiado', 'ok')).catch(() => toast('No se pudo copiar', 'err'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('Copiado', 'ok'); } catch (e) { toast('No se pudo copiar', 'err'); }
      ta.remove();
    }
  }

  function initials(name) {
    return String(name || 'T').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  }

  ML.icon = icon;
  ML.esc = esc;
  ML.fmtUSD = fmtUSD;
  ML.fmtEUR = fmtUSD;
  ML.fmtBs = fmtBs;
  ML.fmtNum = fmtNum;
  ML.wa = waLink;
  ML.dateLong = dateLong;
  ML.timeShort = timeShort;
  ML.etaRange = etaRange;
  ML.toast = toast;
  ML.openModal = openModal;
  ML.closeModal = closeModal;
  ML.copy = copy;
  ML.initials = initials;
})();
