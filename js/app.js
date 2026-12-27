/* MINDMESH — boot, navigation, focus mode and the cinematic intro */
'use strict';

MM.app = (() => {
  const S = MM.state, { $, esc, icon } = MM.ui;
  const TITLES = { universe: 'Knowledge Universe', notes: 'All Notes', paths: 'Learning Paths', discover: 'Discover', analytics: 'Analytics', settings: 'Settings' };

  function render() {
    MM.collections.render();
    const col = S.data.collections.find(c => c.id === S.prefs.collection);
    $('#view-title').textContent = TITLES[S.view];
    $('#view-sub').textContent = col ? col.name : 'All Knowledge';
    document.querySelectorAll('[data-view]').forEach(b => b.dataset.view === S.view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    const universe = S.view === 'universe';
    $('#universe').hidden = !universe;
    $('#page').hidden = universe;
    if (!universe) {
      const page = $('#page');
      if (page.dataset.view !== S.view) {
        page.innerHTML = ''; page.dataset.view = S.view; page.scrollTop = 0;
        page.classList.add('enter'); setTimeout(() => page.classList.remove('enter'), 500);
      }
      const scroll = page.scrollTop, active = document.activeElement;
      // Remember the focused control so keyboard users keep their place after a re-render.
      const key = page.contains(active) && active.dataset && (active.dataset.action || active.dataset.change)
        ? ['action', 'change', 'id', 'i', 'd', 'key'].filter(k => k in active.dataset).map(k => `[data-${k}="${CSS.escape(active.dataset[k])}"]`).join('') : '';
      ({ notes: MM.notes.renderLibrary, paths: MM.learning.render, discover: MM.discovery.render, analytics: MM.analytics.render, settings: MM.settings.render })[S.view](page);
      page.scrollTop = scroll;
      if (key && !page.contains(document.activeElement)) page.querySelector(key)?.focus({ preventScroll: true });
    }
    MM.notes.renderInspector();
    MM.network.sync();
    renderFocusBar();
    $('#undo').disabled = !MM.store.canUndo();
    $('#redo').disabled = !MM.store.canRedo();
  }

  function go(view) {
    S.view = view;
    if (view !== 'universe') S.focus = null;
    document.body.classList.toggle('focusing', !!S.focus);
    closeSidebar(); render();
  }

  function select(id) {
    if (!id) S.focus = null;
    S.selected = id;
    delete $('#inspector').dataset.collapsed;
    document.body.classList.toggle('focusing', !!S.focus);
    MM.notes.renderInspector(); MM.network.sync(); renderFocusBar();
    if (id && S.view === 'universe') S.focus ? MM.network.fitFocus() : MM.network.center(id);
  }

  /* Jump to a note's place in the universe. */
  function openNote(id, cinematic) {
    const n = MM.store.note(id);
    if (!n) return;
    if (S.prefs.collection !== 'all' && n.collectionId !== S.prefs.collection) MM.store.setPref('collection', 'all');
    S.view = 'universe'; S.selected = id;
    closeSidebar(); delete $('#inspector').dataset.collapsed; render();
    if (cinematic && MM.network.motion()) {
      // Pull back to the whole network, then glide into the chosen node.
      MM.network.fit(undefined, true);
      setTimeout(() => MM.network.center(id), 260);
    } else requestAnimationFrame(() => MM.network.center(id));
    MM.ui.announce('Opened ' + n.title);
  }

  function setCollection(id) {
    MM.store.setPref('collection', id);
    if (S.selected && id !== 'all' && MM.store.note(S.selected)?.collectionId !== id) { S.selected = null; S.focus = null; document.body.classList.remove('focusing'); }
    render();
    if (S.view === 'universe') MM.network.fit();
  }

  /* ---------- Focus mode ---------- */
  function focus(id, mode = 'focus') {
    if (!id || !MM.store.note(id)) return MM.ui.toast('Select a node first, then enter Focus Mode');
    S.view = 'universe'; S.selected = id; S.focus = mode;
    delete $('#inspector').dataset.collapsed;
    document.body.classList.add('focusing');
    render();
    setTimeout(MM.network.fitFocus, 60);
    MM.ui.announce(mode === 'deep' ? 'Deep focus on' : 'Focus mode on');
  }
  function exitFocus() {
    S.focus = null;
    document.body.classList.remove('focusing');
    render();
    setTimeout(() => MM.network.fit(), 60);
    MM.ui.announce('Focus mode off');
  }
  function renderFocusBar() {
    const bar = $('#focus-bar'), n = S.focus && S.selected && MM.store.note(S.selected);
    bar.hidden = !n;
    $('#focus-btn').setAttribute('aria-pressed', String(!!n));
    if (!n) return;
    bar.innerHTML = `<span>${S.focus === 'deep' ? 'Deep focus' : 'Focus'}: <strong>${esc(n.title)}</strong></span>
      <button class="btn sm" data-action="deep" aria-pressed="${S.focus === 'deep'}">Deep Focus</button>
      ${S.focus === 'deep' ? `<span class="row" role="group" aria-label="Deep Focus depth">${[1, 2, 3].map(d => `<button class="btn sm" data-action="depth" data-d="${d}" aria-pressed="${S.depth === d}" aria-label="${d} step${d > 1 ? 's' : ''}">${d}</button>`).join('')}</span>
      <span class="legend"><i></i>Direct<i class="far"></i>Indirect</span>` : ''}
      <button class="btn sm primary" data-action="exit-focus">${icon('close')}Exit focus</button>`;
  }

  function expandInspector() {
    delete $('#inspector').dataset.collapsed;
    MM.notes.renderInspector();
    $('#inspector button')?.focus();
  }
  function closeSidebar() {
    const open = document.body.classList.contains('nav-open');
    document.body.classList.remove('nav-open');
    return open;
  }

  /* ---------- Cinematic intro (~3.6 s). The workspace is already running underneath. ---------- */
  let stopIntro = null;
  function intro(force) {
    const box = $('#intro');
    const reduced = !MM.network.motion();
    if (!force && (S.prefs.introSeen || reduced)) { box.hidden = true; return; }
    if (stopIntro) stopIntro();
    let raf = 0;
    const done = () => {
      cancelAnimationFrame(raf); clearTimeout(failsafe);
      box.classList.add('leaving');
      setTimeout(() => { box.hidden = true; box.classList.remove('leaving', 'reveal'); }, reduced ? 0 : 500);
      stopIntro = null;
      MM.store.setPref('introSeen', true);
    };
    let failsafe = setTimeout(done, reduced ? 1500 : 3550);
    stopIntro = done;
    box.hidden = false;
    $('#skip-intro').onclick = done;
    $('#skip-intro').focus();
    if (reduced) { box.classList.add('reveal'); return; }
    try {
      const c = $('#intro-canvas'), g = c.getContext('2d');
      const W = c.width = innerWidth, H = c.height = innerHeight, cx = W / 2, cy = H * 0.4;
      const size = Math.min(150, W * 0.3);
      // Two mirrored lobes of points form the abstract brain mesh.
      const mesh = [];
      for (let i = 0; i < 70; i++) {
        const side = i % 2 ? 1 : -1, a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
        mesh.push({ x: cx + side * size * 0.55 + Math.cos(a) * r * size * 0.62, y: cy + Math.sin(a) * r * size * 0.8,
          sa: Math.random() * Math.PI * 2, sr: Math.max(W, H) * (0.4 + Math.random() * 0.3) });
      }
      const links = [];
      mesh.forEach((p, i) => mesh.map((q, j) => [Math.hypot(p.x - q.x, p.y - q.y), j]).sort((a, b) => a[0] - b[0]).slice(1, 4).forEach(([, j]) => { if (i < j) links.push([i, j]); }));
      const start = performance.now();
      const tick = now => {
        const t = (now - start) / 1000;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, W, H);
        const grow = Math.pow(Math.max(0, (t - 2.9) / 0.6), 2);
        g.globalAlpha = Math.min(1, t / 0.3) * Math.max(0, 1 - grow * 0.8);
        g.setTransform(1 + grow * 2, 0, 0, 1 + grow * 2, -cx * grow * 2, -cy * grow * 2);
        const gather = 1 - Math.pow(1 - Math.min(1, Math.max(0, (t - 0.45) / 1.3)), 3);
        const pos = mesh.map(p => [p.x + (cx + Math.cos(p.sa) * p.sr - p.x) * (1 - gather), p.y + (cy + Math.sin(p.sa) * p.sr - p.y) * (1 - gather)]);
        const weave = Math.min(1, Math.max(0, (t - 1.3) / 1.2));
        g.strokeStyle = 'rgba(80,170,255,0.45)'; g.lineWidth = 1; g.beginPath();
        for (let i = 0; i < links.length * weave; i++) { g.moveTo(...pos[links[i][0]]); g.lineTo(...pos[links[i][1]]); }
        g.stroke();
        g.fillStyle = '#7fe4ff';
        if (t > 0.45) pos.forEach(p => { g.beginPath(); g.arc(p[0], p[1], 1.8, 0, 7); g.fill(); });
        const core = Math.min(1, t / 0.45) * (1 - weave * 0.75);
        const glow = g.createRadialGradient(cx, cy, 0, cx, cy, 46);
        glow.addColorStop(0, `rgba(120,220,255,${core})`); glow.addColorStop(1, 'rgba(40,120,255,0)');
        g.fillStyle = glow; g.fillRect(cx - 46, cy - 46, 92, 92);
        if (t > 2) box.classList.add('reveal');
        if (t < 3.45) raf = requestAnimationFrame(tick); else done();
      };
      raf = requestAnimationFrame(tick);
    } catch (err) { console.warn('Intro skipped:', err); done(); }
  }

  /* ---------- Boot ---------- */
  function bind() {
    document.querySelectorAll('[data-icon]').forEach(el => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)));
    const run = (name, el, e) => { if (MM.actions[name]) MM.actions[name](el, e); };
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-action]');
      if (el && !el.disabled) run(el.dataset.action, el, e);
    });
    document.addEventListener('change', e => { const el = e.target.closest('[data-change]'); if (el) run(el.dataset.change, el, e); });
    document.addEventListener('input', e => { const el = e.target.closest('[data-input]'); if (el) run(el.dataset.input, el, e); });
    $('#import-file').addEventListener('change', e => { if (e.target.files[0]) MM.io.importFile(e.target.files[0]); e.target.value = ''; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) MM.store.flush(); });
    addEventListener('pagehide', () => MM.store.flush());
  }

  Object.assign(MM.actions, {
    'view': el => go(el.dataset.view),
    'open-note': el => openNote(el.dataset.id),
    'deselect': () => select(null),
    'collapse': () => { $('#inspector').dataset.collapsed = '1'; MM.notes.renderInspector(); },
    'expand': expandInspector,
    'focus': el => focus(el.dataset.id),
    'focus-toggle': () => S.focus ? exitFocus() : focus(S.selected),
    'deep': () => focus(S.selected, S.focus === 'deep' ? 'focus' : 'deep'),
    'exit-focus': exitFocus,
    'depth': el => { S.depth = +el.dataset.d; MM.network.sync(); renderFocusBar(); MM.network.fitFocus(); },
    'menu': () => document.body.classList.toggle('nav-open'),
    'close-menu': closeSidebar,
    'undo': () => MM.store.undo(),
    'redo': () => MM.store.redo()
  });

  async function boot() {
    bind();
    const loaded = await MM.db.load();
    if (loaded) {
      S.data = loaded.data;
      Object.assign(S.prefs, loaded.prefs);
    } else {
      S.persistent = false;
      $('#storage-warning').hidden = false;
      MM.store.status('memory');
    }
    MM.network.init();
    MM.settings.apply();
    MM.store.on(render);
    if (!S.prefs.initialized) {
      S.prefs.initialized = true;
      if (!S.data.notes.length) { MM.demo.load(); }
      else MM.store.schedule();
    }
    MM.shortcuts.init();
    render();
    MM.network.fit(undefined, true);
    MM.db.onExternalChange(async () => {
      // Another tab saved. Write this tab's pending records first, then reload.
      await MM.store.flush();
      const fresh = await MM.db.load();
      if (!fresh) return;
      MM.store.replaceFromDisk(fresh.data, fresh.prefs);
      MM.ui.toast('Updated with changes from another tab');
    });
    $('#loading').remove();
    intro(false);
  }

  boot().catch(err => {
    console.error(err);
    $('#intro').hidden = true;
    $('#loading')?.remove();
    const w = $('#storage-warning');
    w.hidden = false; w.textContent = 'MINDMESH could not start: ' + err.message;
  });

  return { render, go, select, openNote, setCollection, focus, exitFocus, expandInspector, closeSidebar, intro };
})();
