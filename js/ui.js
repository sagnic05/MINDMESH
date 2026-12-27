/* MINDMESH — shared helpers: DOM, icons, dialogs, toasts, safe Markdown */
'use strict';
window.MM = window.MM || {};
MM.actions = {};

MM.ui = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p = 'id') => p + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const date = ms => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  const PATHS = {
    universe: '<circle cx="12" cy="12" r="3"/><circle cx="4" cy="6" r="2"/><circle cx="20" cy="7" r="2"/><circle cx="7" cy="20" r="2"/><path d="M5.5 7.3 9.7 10.5M18.3 8.2 14.6 10.6M8 18.2 10.5 14.6"/>',
    notes: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/>',
    paths: '<circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 19h8a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h8"/>',
    discover: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    analytics: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    focus: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="3"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    link: '<path d="M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-6-6l-1.5 1.5M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 6 6l1.5-1.5"/>',
    download: '<path d="M12 4v11m-5-4 5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5m-5 4 5-5 5 5M5 20h14"/>',
    fit: '<path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5"/><rect x="8" y="8" width="8" height="8" rx="1"/>',
    target: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    arrange: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="8.5" y="14" width="7" height="7" rx="1"/>',
    undo: '<path d="M9 7 4 12l5 5M5 12h9a5 5 0 0 1 0 10"/>',
    redo: '<path d="m15 7 5 5-5 5M19 12h-9a5 5 0 0 0 0 10"/>',
    reset: '<path d="M4 4v6h6M5 10a8 8 0 1 1 0 5"/>',
    up: '<path d="m6 14 6-6 6 6"/>',
    down: '<path d="m6 10 6 6 6-6"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    spark: '<path d="M12 3v6M12 15v6M3 12h6M15 12h6M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',
    all: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
    atom: '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
    book: '<path d="M12 6c-2-2-5-2-8-1v14c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zM12 6v14"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.700 1-2.5A6 6 0 0 0 12 3z"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.600 3 8 3s8-1.300 8-3V5M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3"/>',
    star: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>'
  };
  const icon = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${PATHS[n] || PATHS.universe}</svg>`;

  function announce(msg) {
    const el = $('#announcer'); el.textContent = '';
    setTimeout(() => { el.textContent = msg; }, 30);
  }
  function toast(msg, kind = 'info') {
    const box = $('#toasts');
    const t = document.createElement('div');
    t.className = 'toast ' + kind; t.textContent = msg;
    box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, kind === 'error' ? 6000 : 3000);
    announce(msg);
  }

  /* Modal dialog built on <dialog>: native focus containment and Escape. */
  function dialog(html, { cls = '', label = 'Dialog' } = {}) {
    const d = document.createElement('dialog');
    d.className = 'modal ' + cls;
    d.setAttribute('aria-label', label);
    d.innerHTML = html;
    // A repeated Enter can still reach a dialog that is fading out; never submit twice.
    d.addEventListener('submit', e => { if (d.classList.contains('closing')) { e.preventDefault(); e.stopPropagation(); } }, true);
    const opener = document.activeElement;
    document.body.appendChild(d);
    // Short exit transition before the native close.
    const nativeClose = d.close.bind(d);
    d.close = () => {
      if (d.classList.contains('closing')) return;
      if (document.documentElement.dataset.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches) return nativeClose();
      d.classList.add('closing');
      d.inert = true; // a second Enter during the exit transition must not submit again
      setTimeout(nativeClose, 150);
    };
    if (cls !== 'editor') d.addEventListener('cancel', e => { e.preventDefault(); d.close(); });
    d.addEventListener('close', () => { d.remove(); if (opener && opener.isConnected) opener.focus(); });
    d.addEventListener('click', e => { if (e.target.closest('[data-close]')) d.close(); });
    d.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const f = [...d.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')].filter(x => !x.disabled && x.offsetParent);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    d.showModal();
    return d;
  }

  function confirm(message, okLabel = 'Delete', title = 'Are you sure?') {
    return new Promise(resolve => {
      const d = dialog(`<h2>${esc(title)}</h2><p>${esc(message)}</p>
        <div class="row end"><button class="btn" data-close autofocus>Cancel</button><button class="btn danger" data-ok>${esc(okLabel)}</button></div>`, { cls: 'small', label: title });
      let ok = false;
      d.querySelector('[data-ok]').onclick = () => { ok = true; d.close(); };
      d.addEventListener('close', () => resolve(ok));
    });
  }

  function download(name, text, type = 'application/json') {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name.replace(/[^\p{L}\p{N} ._()-]+/gu, '-');
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* Minimal Markdown. All input is escaped first, so no user HTML can ever execute. */
  function inline(s) {
    const code = [];
    s = s.replace(/`([^`]+)`/g, (_, c) => { code.push(c); return '\u0001' + (code.length - 1) + '\u0001'; });
    s = s.replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    return s.replace(/\u0001(\d+)\u0001/g, (_, i) => `<code>${code[i]}</code>`);
  }
  function markdown(src) {
    const lines = esc(String(src || '').replace(/\u0001/g, '')).split(/\r?\n/);
    let out = '', list = '', fence = false, para = [];
    const flush = () => {
      if (para.length) { out += `<p>${para.map(inline).join('<br>')}</p>`; para = []; }
    };
    const endList = () => { if (list) { out += `</${list}>`; list = ''; } };
    for (const line of lines) {
      if (line.startsWith('```')) { flush(); endList(); out += fence ? '</code></pre>' : '<pre><code>'; fence = !fence; continue; }
      if (fence) { out += line + '\n'; continue; }
      let m;
      if ((m = line.match(/^(#{1,4})\s+(.*)/))) { flush(); endList(); const n = m[1].length + 2; out += `<h${n}>${inline(m[2])}</h${n}>`; }
      else if ((m = line.match(/^\s*(?:([-*])|\d+\.)\s+(.*)/))) {
        flush(); const want = m[1] ? 'ul' : 'ol';
        if (list !== want) { endList(); out += `<${want}>`; list = want; }
        out += `<li>${inline(m[2])}</li>`;
      } else if ((m = line.match(/^&gt;\s?(.*)/))) { flush(); endList(); out += `<blockquote>${inline(m[1])}</blockquote>`; }
      else if (!line.trim()) { flush(); endList(); }
      else { endList(); para.push(line); }
    }
    flush(); endList();
    if (fence) out += '</code></pre>';
    return out;
  }

  return { $, esc, uid, debounce, date, icon, announce, toast, dialog, confirm, download, markdown };
})();
