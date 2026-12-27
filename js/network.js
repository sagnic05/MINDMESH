/* MINDMESH — Canvas 2D knowledge universe: rendering, camera, pointer and keyboard input */
'use strict';

MM.network = (() => {
  const S = MM.state, { $, esc } = MM.ui;
  let canvas, ctx, mini, mctx, W = 0, H = 0, dpr = 1;
  const cam = { x: 0, y: 0, z: 0.8 };
  let tween = null, moveAnim = null, raf = 0, last = 0, dirty = true;
  let nodes = [], edges = [], byId = new Map(), degree = new Map();
  let hover = null, edgeSel = null, sparks = [], pulse = null, dust = [], theme = {};
  const pointers = new Map();
  let drag = null, pinch = null;

  let hopMap = null, near = null, selAt = 0, shownSel = null, arranging = false;
  let known = null, lastSeen = new Map(), appear = new Map(), ghosts = [];
  const sprites = new Map(), widths = new Map();
  const low = () => S.prefs.lowEffects;
  const maxDpr = () => low() ? 1 : (nodes.length > 300 ? 1.5 : 2);
  const ambient = () => motion() && !low() && nodes.length <= 300;
  const motion = () => !(S.prefs.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches || S.prefs.intensity === 'off');
  const radius = n => 17 + n.importance * 5;
  const toScreen = (x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2];
  const toWorld = (sx, sy) => [(sx - W / 2) / cam.z + cam.x, (sy - H / 2) / cam.z + cam.y];
  const clampZ = z => Math.min(2.5, Math.max(0.08, z));
  const request = () => { dirty = true; if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };

  function readTheme() {
    const cs = getComputedStyle(document.documentElement);
    const v = k => cs.getPropertyValue(k).trim();
    theme = { bg: v('--bg'), node: v('--node'), text: v('--text'), muted: v('--muted'), grid: v('--grid'), edge: v('--edge'), accent: v('--cyan'), violet: v('--violet') };
    sprites.clear(); widths.clear(); request();
  }

  /* New and removed notes get a short transition. Bulk changes (import, load) do not. */
  function track(now) {
    const ids = new Set(S.data.notes.map(n => n.id));
    if (known && motion()) {
      const added = [...ids].filter(id => !known.has(id)), removed = [...known].filter(id => !ids.has(id));
      if (added.length <= 12) added.forEach(id => appear.set(id, now));
      if (removed.length <= 12) removed.forEach(id => { const g = lastSeen.get(id); if (g) ghosts.push({ ...g, start: now }); });
    }
    known = ids;
    lastSeen = new Map(S.data.notes.map(n => [n.id, { x: n.x, y: n.y, r: radius(n), col: MM.notes.color(n) }]));
  }

  function sync() {
    track(performance.now());
    degree = MM.links.degrees();
    if (S.selected !== shownSel) { shownSel = S.selected; selAt = performance.now(); }
    let list = MM.notes.inCollection();
    hopMap = null;
    if (S.focus && S.selected) {
      hopMap = MM.links.hops(S.selected, S.focus === 'deep' ? S.depth : 1);
      if (S.focus === 'deep') list = S.data.notes.filter(n => hopMap.has(n.id));
      else {
        const ids = new Set(list.map(n => n.id));
        list = list.concat([...hopMap.keys()].filter(id => !ids.has(id)).map(id => MM.store.note(id)));
      }
    }
    near = S.selected ? new Set([S.selected, ...MM.links.neighbors(S.selected)]) : null;
    nodes = list;
    byId = new Map(nodes.map(n => [n.id, n]));
    edges = S.data.connections.filter(c => byId.has(c.a) && byId.has(c.b));
    if (edgeSel && !edges.some(e => e.id === edgeSel)) edgeSel = null;
    $('#empty-universe').hidden = nodes.length > 0 || S.view !== 'universe';
    if (W && canvas.width !== Math.round(W * Math.min(maxDpr(), devicePixelRatio || 1))) resize();
    updateChip(); request();
  }
  const fitFocus = () => { if (hopMap) fit([...hopMap.keys()].map(id => MM.store.note(id)).filter(Boolean)); };

  /* ---------- Camera ---------- */
  function animateTo(target, ms = 600) {
    if (!motion()) { Object.assign(cam, target); tween = null; request(); return; }
    tween = { from: { ...cam }, to: target, start: performance.now(), ms };
    request();
  }
  const rightInset = () => innerWidth > 1024 && $('#inspector').classList.contains('open') ? $('#inspector').offsetWidth : 0;
  const bottomInset = () => innerWidth <= 700 && $('#inspector').classList.contains('open') ? $('#inspector').offsetHeight : 0;

  function fit(list = nodes, instant = false) {
    if (!list.length || !W) return;
    const xs = list.map(n => n.x), ys = list.map(n => n.y);
    const x0 = Math.min(...xs) - 80, x1 = Math.max(...xs) + 80, y0 = Math.min(...ys) - 80, y1 = Math.max(...ys) + 80;
    const w = Math.max(120, W - rightInset()), h = Math.max(120, H - bottomInset() - 40);
    const z = clampZ(Math.min(1.25, w / (x1 - x0), h / (y1 - y0)));
    const target = { x: (x0 + x1) / 2 + rightInset() / 2 / z, y: (y0 + y1) / 2 + bottomInset() / 2 / z, z };
    if (instant) { Object.assign(cam, target); tween = null; request(); } else animateTo(target);
  }
  function center(id) {
    const n = MM.store.note(id);
    if (!n) return;
    const z = Math.max(cam.z, 1);
    animateTo({ x: n.x + rightInset() / 2 / z, y: n.y + bottomInset() / 2 / z, z }, 850);
    if (motion()) pulse = { id, start: performance.now() + 650 };
  }
  function zoomAt(factor, sx = W / 2, sy = H / 2) {
    const [wx, wy] = toWorld(sx, sy);
    cam.z = clampZ(cam.z * factor); tween = null;
    cam.x = wx - (sx - W / 2) / cam.z; cam.y = wy - (sy - H / 2) / cam.z;
    request();
  }
  const resetView = () => animateTo({ x: 0, y: 0, z: 0.8 });

  /* ---------- Layout: runs in short slices so the page stays responsive ---------- */
  function separate(P, gap, pull) {
    const cell = new Map(), key = (x, y) => x + ',' + y;
    P.forEach(p => {
      const k = key(Math.floor(p.x / gap), Math.floor(p.y / gap));
      if (!cell.has(k)) cell.set(k, []);
      cell.get(k).push(p);
    });
    for (const a of P) {
      const cx = Math.floor(a.x / gap), cy = Math.floor(a.y / gap);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of cell.get(key(cx + i, cy + j)) || []) {
        if (b.i <= a.i) continue;
        let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d >= gap) continue;
        if (!d) { dx = 1; dy = 0; d = 1; }
        const push = (gap - d) * pull / d;
        a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
      }
    }
  }
  async function arrange() {
    if (arranging || nodes.length < 2) return;
    arranging = true;
    const button = $('[data-action="arrange"]');
    button.disabled = true;
    try {
      const cats = [...new Set(nodes.map(n => n.category))].sort();
      const big = Math.max(420, Math.sqrt(nodes.length) * 105);
      const anchors = new Map(cats.map((c, i) => {
        const a = i / cats.length * Math.PI * 2 - Math.PI / 2;
        return [c, cats.length === 1 ? [0, 0] : [Math.cos(a) * big * 1.3, Math.sin(a) * big * 0.85]];
      }));
      const count = {};
      const P = nodes.map((n, i) => {
        const k = count[n.category] = (count[n.category] || 0) + 1;
        const [ax, ay] = anchors.get(n.category), a = k * 2.399963, r = 62 * Math.sqrt(k);
        return { i, id: n.id, cat: n.category, x: ax + Math.cos(a) * r, y: ay + Math.sin(a) * r };
      });
      const index = new Map(P.map(p => [p.id, p]));
      const links = edges.map(e => [index.get(e.a), index.get(e.b)]);
      const iterations = 120;
      let slice = performance.now();
      const breathe = async () => {
        if (performance.now() - slice < 12) return;
        await new Promise(r => setTimeout(r));
        slice = performance.now();
      };
      for (let it = 0; it < iterations; it++) {
        const cool = 1 - it / iterations;
        separate(P, 150, 0.45);
        for (const [a, b] of links) {
          const k = (a.cat === b.cat ? 0.012 : 0.002) * cool;
          const dx = (b.x - a.x) * k, dy = (b.y - a.y) * k;
          a.x += dx; a.y += dy; b.x -= dx; b.y -= dy;
        }
        for (const p of P) { const [ax, ay] = anchors.get(p.cat); p.x += (ax - p.x) * 0.015 * cool; p.y += (ay - p.y) * 0.015 * cool; }
        await breathe();
      }
      // Final passes remove any remaining overlap between nodes and their labels.
      for (let it = 0; it < 60; it++) { separate(P, 112, 0.5); await breathe(); }
      const from = new Map(nodes.map(n => [n.id, [n.x, n.y]]));
      MM.store.commit(d => d.notes.forEach(n => {
        const p = index.get(n.id);
        if (p) { n.x = Math.round(p.x); n.y = Math.round(p.y); }
      }));
      if (motion() && nodes.length <= 400) moveAnim = { from, start: performance.now() };
      fit();
      MM.ui.toast('Network arranged by category. Undo restores the previous layout.');
    } finally {
      arranging = false; button.disabled = false;
    }
  }

  /* ---------- Drawing ---------- */
  let positions = new Map();
  function computePositions(now) {
    let t = 1;
    if (moveAnim) { t = Math.min(1, (now - moveAnim.start) / 700); }
    const e = 1 - Math.pow(1 - t, 3);
    positions = new Map(nodes.map(n => {
      const f = moveAnim && moveAnim.from.get(n.id);
      return [n.id, f ? [f[0] + (n.x - f[0]) * e, f[1] + (n.y - f[1]) * e] : [n.x, n.y]];
    }));
    if (t >= 1) moveAnim = null;
  }
  function control(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    return [(a[0] + b[0]) / 2 - dy * 0.12, (a[1] + b[1]) / 2 + dx * 0.12];
  }
  const bez = (a, c, b, t) => [0, 1].map(i => (1 - t) * (1 - t) * a[i] + 2 * (1 - t) * t * c[i] + t * t * b[i]);
  const edgePoints = e => {
    const a = toScreen(...positions.get(e.a)), b = toScreen(...positions.get(e.b));
    return [a, control(a, b), b];
  };

  function background(now) {
    ctx.clearRect(0, 0, W, H);
    const step = 56 * cam.z;
    if (step > 14 && !low()) {
      ctx.strokeStyle = theme.grid; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = ((W / 2 - cam.x * cam.z) % step + step) % step; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      for (let y = ((H / 2 - cam.y * cam.z) % step + step) % step; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke();
    }
    if (!S.prefs.particles || low()) return;
    ctx.fillStyle = theme.accent;
    const t = motion() ? now / 1000 : 0;
    const amount = S.prefs.intensity === 'low' ? 20 : (nodes.length > 200 ? 15 : 45);
    for (let i = 0; i < amount; i++) {
      const p = dust[i];
      ctx.globalAlpha = p.a;
      const x = ((p.x * W + t * p.vx - cam.x * 0.03) % W + W) % W;
      const y = ((p.y * H + t * p.vy - cam.y * 0.03) % H + H) % H;
      ctx.fillRect(x, y, p.r, p.r);
    }
    ctx.globalAlpha = 1;
  }

  /* Soft halo behind each category group, so topic clusters read at a glance. */
  function clusters() {
    const groups = new Map();
    nodes.forEach(n => { if (!groups.has(n.category)) groups.set(n.category, []); groups.get(n.category).push(positions.get(n.id)); });
    for (const [name, pts] of groups) {
      if (!name || pts.length < 3) continue;
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      const spread = pts.reduce((s, p) => s + Math.hypot(p[0] - cx, p[1] - cy), 0) / pts.length;
      if (spread > 330) continue;
      const [x, y] = toScreen(cx, cy), r = (spread + 110) * cam.z;
      const col = MM.notes.color({ category: name });
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col + '17'); g.addColorStop(1, col + '00');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.fillStyle = theme.muted; ctx.globalAlpha = 0.65; ctx.textAlign = 'center';
      ctx.font = '600 11px system-ui, sans-serif';
      const top = Math.min(...pts.map(p => toScreen(p[0], p[1])[1]));
      ctx.fillText(name.toUpperCase(), x, top - 34 * cam.z - 12);
      ctx.globalAlpha = 1;
    }
  }

  /* Node bodies are pre-rendered once per look and then stamped, which is far cheaper than redrawing. */
  function sprite(col, level) {
    const key = col + level;
    let c = sprites.get(key);
    if (c) return c;
    const R = 64, size = R * 2 + 8, m = size / 2;
    c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d');
    g.fillStyle = theme.node; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill();
    g.fillStyle = col + '22'; g.fill();
    g.strokeStyle = col; g.lineWidth = 3.5; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2.5;
    g.beginPath(); g.arc(m, m, R * 0.8, Math.PI * 1.1, Math.PI * 1.6); g.stroke();
    // learning status: empty ring, quarter, three quarters, full with tick
    const s = R * 0.34;
    g.strokeStyle = g.fillStyle = col; g.lineWidth = 3;
    g.beginPath(); g.arc(m, m, s, 0, 7); g.stroke();
    if (level > 0) { g.beginPath(); g.moveTo(m, m); g.arc(m, m, s, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * [0, 0.25, 0.75, 1][level]); g.fill(); }
    if (level === 3) {
      g.strokeStyle = theme.bg; g.lineWidth = 5;
      g.beginPath(); g.moveTo(m - s * 0.5, m); g.lineTo(m - s * 0.1, m + s * 0.4); g.lineTo(m + s * 0.55, m - s * 0.35); g.stroke();
    }
    sprites.set(key, c);
    return c;
  }

  /* 1 = full strength. Lower values mark unrelated or indirectly related notes. */
  function strength(id, hoverSet) {
    if (hopMap) { const h = hopMap.get(id); return h === undefined ? 0.12 : h < 2 ? 1 : h === 2 ? 0.75 : 0.55; }
    if (hoverSet) return hoverSet.has(id) ? 1 : 0.3;
    if (near) return near.has(id) ? 1 : 0.45;
    return 1;
  }

  function drawEdges(now, hoverSet) {
    const active = hover || S.selected;
    // Many small paths rasterise far faster than one huge one, so edges are stroked in batches.
    const plain = [], faint = [], second = [], hot = [];
    const straight = edges.length > 500 && cam.z < 0.5; // curves are not visible at this size
    const stroke = list => {
      for (let i = 0; i < list.length; i += 24) {
        ctx.beginPath();
        for (const [a, c, b] of list.slice(i, i + 24)) {
          ctx.moveTo(a[0], a[1]);
          if (straight) ctx.lineTo(b[0], b[1]); else ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]);
        }
        ctx.stroke();
      }
    };
    for (const e of edges) {
      const pa = positions.get(e.a), pb = positions.get(e.b);
      const a = toScreen(...pa), b = toScreen(...pb);
      if ((a[0] < 0 && b[0] < 0) || (a[0] > W && b[0] > W) || (a[1] < 0 && b[1] < 0) || (a[1] > H && b[1] > H)) continue;
      const c = control(a, b);
      let group = plain;
      if (e.id === edgeSel || e.a === active || e.b === active) { hot.push([e, a, c, b]); continue; }
      if (hopMap) {
        const ha = hopMap.get(e.a), hb = hopMap.get(e.b);
        group = ha === undefined || hb === undefined ? faint : second;
      } else if (hoverSet || near) group = faint;
      group.push([a, c, b]);
    }
    ctx.lineWidth = straight ? 1 : 1.1;
    ctx.strokeStyle = theme.edge; stroke(plain);
    ctx.globalAlpha = hopMap ? 0.1 : 0.4; stroke(faint); ctx.globalAlpha = 1;
    ctx.strokeStyle = theme.violet; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.3; stroke(second); ctx.setLineDash([]);
    // Related connections draw themselves outward from the active node.
    const grow = motion() && active === S.selected ? Math.min(1, (now - selAt) / 420) : 1;
    ctx.strokeStyle = theme.accent;
    for (const [e, a, c, b] of hot) {
      const from = e.b === active ? b : a, to = from === a ? b : a;
      ctx.lineWidth = e.id === edgeSel ? 3 : 1.9;
      ctx.beginPath(); ctx.moveTo(...from);
      if (grow >= 1) ctx.quadraticCurveTo(c[0], c[1], to[0], to[1]);
      else for (let t = 0.08; t <= grow; t += 0.08) ctx.lineTo(...bez(from, c, to, t));
      ctx.stroke();
    }
    return { hot, grow };
  }

  function drawPulses(now, hot, active) {
    if (!S.prefs.connectionAnim || !motion() || low()) return;
    let list;
    if (active) list = hot.slice(0, 60);
    else if (ambient() && edges.length <= 250) {
      const stride = S.prefs.intensity === 'low' ? 8 : 4;
      list = [];
      for (let i = 0; i < edges.length; i += stride) { const [a, c, b] = edgePoints(edges[i]); list.push([edges[i], a, c, b]); }
    } else return;
    ctx.fillStyle = theme.accent;
    list.forEach(([e, a, c, b], i) => {
      const from = e.b === active ? b : a, to = from === a ? b : a;
      const [x, y] = bez(from, c, to, (now / (active ? 2400 : 4200) + i * 0.137) % 1);
      ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(x, y, active ? 2.2 : 1.7, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  /* Labels are placed in priority order and skipped where they would collide. */
  function drawLabels(list) {
    if (!S.prefs.labels) list = list.filter(v => v.n.id === S.selected || v.n.id === hover);
    const rank = v => (v.n.id === hover ? 1e6 : 0) + (v.n.id === S.selected ? 1e5 : 0) + (near && near.has(v.n.id) ? 1e4 : 0) + v.n.importance * 100 + (degree.get(v.n.id) || 0);
    list.sort((a, b) => rank(b) - rank(a));
    const size = Math.round(Math.min(14, Math.max(10, 12 * cam.z + 1)));
    ctx.font = `600 ${size}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.lineWidth = 3; ctx.strokeStyle = theme.bg; ctx.lineJoin = 'round'; ctx.fillStyle = theme.text;
    const taken = new Map();
    let placed = 0;
    for (const v of list) {
      const must = v.n.id === hover || v.n.id === S.selected;
      // Zoomed far out, only the most important notes keep a name.
      if (!must && cam.z < 0.38 && v.n.importance < 3) continue;
      if (placed > 220 && !must) break;
      const title = v.n.title.length > 26 ? v.n.title.slice(0, 25) + '…' : v.n.title;
      const key = size + title;
      let w = widths.get(key);
      if (w === undefined) { w = ctx.measureText(title).width; widths.set(key, w); if (widths.size > 4000) widths.clear(); }
      const x0 = v.x - w / 2 - 2, x1 = v.x + w / 2 + 2, y0 = v.y + v.r + 7, y1 = y0 + size + 3;
      const cells = [];
      for (let i = Math.floor(x0 / 80); i <= Math.floor(x1 / 80); i++) for (let j = Math.floor(y0 / 30); j <= Math.floor(y1 / 30); j++) cells.push(i + ',' + j);
      if (!must && cells.some(k => (taken.get(k) || []).some(o => x0 < o[1] && x1 > o[0] && y0 < o[3] && y1 > o[2]))) continue;
      cells.forEach(k => { if (!taken.has(k)) taken.set(k, []); taken.get(k).push([x0, x1, y0, y1]); });
      ctx.globalAlpha = Math.max(0.12, v.alpha);
      ctx.strokeText(title, v.x, v.y + v.r + 8);
      ctx.fillText(title, v.x, v.y + v.r + 8);
      placed++;
    }
    ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
  }

  function glow(x, y, r, col, alpha) {
    const g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 2.3);
    g.addColorStop(0, col + alpha); g.addColorStop(1, col + '00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.3, 0, 7); ctx.fill();
  }

  function draw(now) {
    computePositions(now);
    background(now);
    if (!S.focus && !low()) clusters();
    const hoverSet = hover && byId.has(hover) && !S.focus ? new Set([hover, ...MM.links.neighbors(hover)]) : null;
    const { hot } = drawEdges(now, hoverSet);
    drawPulses(now, hot, hover || S.selected);

    sparks = sparks.filter(s => now - s.start < 900 && positions.has(s.a) && positions.has(s.b));
    for (const s of sparks) {
      const [a, c, b] = edgePoints(s), t = (now - s.start) / 900;
      ctx.fillStyle = theme.accent;
      for (let k = 0; k < 6; k++) {
        const [x, y] = bez(a, c, b, Math.max(0, t - k * 0.035));
        ctx.globalAlpha = 1 - k / 6; ctx.beginPath(); ctx.arc(x, y, 4 - k * 0.5, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    if (drag && drag.type === 'link') {
      const a = toScreen(...positions.get(drag.id));
      ctx.strokeStyle = theme.accent; ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(drag.sx, drag.sy); ctx.stroke(); ctx.setLineDash([]);
    }

    ghosts = ghosts.filter(g => now - g.start < 380);
    for (const g of ghosts) {
      const t = (now - g.start) / 380, [x, y] = toScreen(g.x, g.y);
      ctx.globalAlpha = 1 - t; ctx.strokeStyle = g.col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, g.r * cam.z * (1 + t * 0.9), 0, 7); ctx.stroke();
      ctx.globalAlpha = 1;
    }

    const visible = [];
    for (const n of nodes) {
      const [x, y] = toScreen(...positions.get(n.id));
      if (x < -90 || y < -90 || x > W + 90 || y > H + 90) continue;
      let r = radius(n) * cam.z * (n.id === hover ? 1.1 : 1);
      const born = appear.get(n.id);
      if (born !== undefined) {
        const t = Math.min(1, (now - born) / 420);
        r *= 0.2 + 0.8 * (1 - Math.pow(1 - t, 3));
        if (t >= 1) appear.delete(n.id);
      }
      const col = MM.notes.color(n), sel = n.id === S.selected, alpha = strength(n.id, hoverSet);
      ctx.globalAlpha = alpha;
      if (r < 4 && !sel) {
        ctx.fillStyle = col; ctx.fillRect(x - 2.5, y - 2.5, 5, 5);
      } else {
        if ((sel || n.id === hover) && !low()) glow(x, y, r, col, sel ? '66' : '33');
        const img = sprite(col, MM.STATUSES.indexOf(n.status)), d = r * img.width / 64;
        ctx.drawImage(img, x - d / 2, y - d / 2, d, d);
        if (sel) { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.arc(x, y, r + 7, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
        // connection indicators: one dot per link, up to eight
        if (cam.z > 0.45 && nodes.length <= 400) {
          ctx.fillStyle = col;
          const k = Math.min(8, degree.get(n.id) || 0);
          for (let i = 0; i < k; i++) {
            const a = -Math.PI / 2 + i * Math.PI / 4;
            ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 2, 0, 7); ctx.fill();
          }
        }
      }
      visible.push({ n, x, y, r, alpha });
    }
    ctx.globalAlpha = 1;
    drawLabels(visible);

    if (pulse) {
      const t = (now - pulse.start) / 900, p = positions.get(pulse.id);
      if (t > 1 || !p) pulse = null;
      else if (t > 0) {
        const [x, y] = toScreen(...p);
        ctx.strokeStyle = theme.accent; ctx.lineWidth = 2; ctx.globalAlpha = 1 - t;
        ctx.beginPath(); ctx.arc(x, y, 30 * cam.z + t * 60, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
    drawMini();
    placeChip();
  }

  /* ---------- Mini-map ---------- */
  let miniMap = null;
  function drawMini() {
    const w = mini.width / dpr, h = mini.height / dpr;
    mctx.clearRect(0, 0, w, h);
    miniMap = null;
    if (!nodes.length) return;
    const xs = nodes.map(n => positions.get(n.id)[0]), ys = nodes.map(n => positions.get(n.id)[1]);
    const x0 = Math.min(...xs) - 120, x1 = Math.max(...xs) + 120, y0 = Math.min(...ys) - 120, y1 = Math.max(...ys) + 120;
    const k = Math.min(w / (x1 - x0), h / (y1 - y0));
    const ox = (w - (x1 - x0) * k) / 2 - x0 * k, oy = (h - (y1 - y0) * k) / 2 - y0 * k;
    miniMap = { k, ox, oy };
    nodes.forEach(n => {
      const p = positions.get(n.id);
      mctx.fillStyle = MM.notes.color(n);
      mctx.fillRect(p[0] * k + ox - 1.5, p[1] * k + oy - 1.5, 3, 3);
    });
    const [vx, vy] = toWorld(0, 0), [wx, wy] = toWorld(W, H);
    mctx.strokeStyle = theme.accent; mctx.lineWidth = 1;
    mctx.strokeRect(vx * k + ox, vy * k + oy, (wx - vx) * k, (wy - vy) * k);
  }

  /* ---------- Loop: sleeps when nothing moves; idle effects run at ~30 fps ---------- */
  function frame(now) {
    raf = 0;
    const pulsing = S.prefs.connectionAnim && edges.length > 0 && motion() && !low() && (S.selected || hover || (ambient() && edges.length <= 250));
    const idle = pulsing || (ambient() && S.prefs.particles);
    const growing = appear.size || ghosts.length || (S.selected && motion() && now - selAt < 450);
    const busy = tween || moveAnim || pulse || sparks.length || growing || drag || pinch;
    if (S.view !== 'universe') return;
    for (const [id, born] of appear) if (now - born > 600) appear.delete(id);
    if (dirty || busy || now - last >= 33) {
      if (tween) {
        const t = Math.min(1, (now - tween.start) / tween.ms), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        for (const k of ['x', 'y', 'z']) cam[k] = tween.from[k] + (tween.to[k] - tween.from[k]) * Math.max(0, e);
        if (t >= 1) tween = null;
      }
      dirty = false; last = now;
      draw(now);
    }
    if (!document.hidden && (idle || tween || moveAnim || pulse || sparks.length || growing)) raf = requestAnimationFrame(frame);
  }

  /* ---------- Hit testing & input ---------- */
  function nodeAt(sx, sy) {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i], [x, y] = toScreen(n.x, n.y);
      if (Math.hypot(sx - x, sy - y) <= Math.max(14, radius(n) * cam.z + 4)) return n;
    }
    return null;
  }
  function edgeAt(sx, sy) {
    for (const e of edges) {
      if (!positions.has(e.a) || !positions.has(e.b)) continue;
      const [a, c, b] = edgePoints(e);
      for (let t = 0.1; t < 0.92; t += 0.04) {
        const p = bez(a, c, b, t);
        if (Math.hypot(sx - p[0], sy - p[1]) < 9) return e;
      }
    }
    return null;
  }
  const local = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

  function down(e) {
    if (e.button > 1) return;
    canvas.setPointerCapture(e.pointerId);
    const [sx, sy] = local(e);
    pointers.set(e.pointerId, [sx, sy]);
    tween = null;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      endDrag(false);
      pinch = { dist: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
      return;
    }
    const n = nodeAt(sx, sy);
    drag = { type: n ? (e.shiftKey || linkFrom ? 'link' : 'node') : 'pan', id: n && n.id, sx, sy, x0: sx, y0: sy, moved: false };
    if (n) { drag.ox = n.x; drag.oy = n.y; }
    request();
  }
  function move(e) {
    const [sx, sy] = local(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, [sx, sy]);
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      zoomAt(dist / pinch.dist, mid[0], mid[1]);
      cam.x -= (mid[0] - pinch.mid[0]) / cam.z; cam.y -= (mid[1] - pinch.mid[1]) / cam.z;
      pinch = { dist, mid };
      return;
    }
    if (!drag) {
      const n = nodeAt(sx, sy), id = n ? n.id : null;
      canvas.style.cursor = n || edgeAt(sx, sy) ? 'pointer' : 'grab';
      if (id !== hover) { hover = id; request(); }
      return;
    }
    if (Math.hypot(sx - drag.x0, sy - drag.y0) > 5) drag.moved = true;
    if (drag.type === 'pan' && drag.moved) { cam.x -= (sx - drag.sx) / cam.z; cam.y -= (sy - drag.sy) / cam.z; canvas.style.cursor = 'grabbing'; }
    if (drag.type === 'node' && drag.moved) {
      const n = byId.get(drag.id);
      n.x = drag.ox + (sx - drag.x0) / cam.z; n.y = drag.oy + (sy - drag.y0) / cam.z;
    }
    drag.sx = sx; drag.sy = sy;
    request();
  }
  /* A node drag becomes one undoable step when the pointer is released. */
  function endDrag(keep) {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.type === 'node' && d.moved) {
      const n = byId.get(d.id), x = Math.round(n.x), y = Math.round(n.y);
      n.x = d.ox; n.y = d.oy;
      if (keep) MM.store.commit(() => { n.x = x; n.y = y; });
    }
    request();
  }
  function up(e) {
    pointers.delete(e.pointerId);
    if (pinch) { if (pointers.size < 2) pinch = null; return; }
    if (!drag) return;
    const d = drag, [sx, sy] = local(e);
    if (d.type === 'link' && d.moved) {
      const target = nodeAt(sx, sy);
      drag = null; setLinkFrom(null);
      if (target && target.id !== d.id) MM.links.connect(d.id, target.id);
      request();
      return;
    }
    endDrag(true);
    if (d.moved) return;
    if (d.id) {
      if (linkFrom && linkFrom !== d.id) { const from = linkFrom; setLinkFrom(null); MM.links.connect(from, d.id); return; }
      edgeSel = null; MM.app.select(d.id);
    } else {
      const edge = edgeAt(sx, sy);
      edgeSel = edge ? edge.id : null;
      updateChip();
      if (!edge && !S.focus) MM.app.select(null);
      request();
    }
  }

  /* Floating chip for removing the clicked connection. */
  function updateChip() {
    const chip = $('#edge-chip'), e = edges.find(x => x.id === edgeSel);
    chip.hidden = !e;
    if (e) chip.innerHTML = `<span>${esc(byId.get(e.a).title)} — ${esc(byId.get(e.b).title)}</span><button class="btn sm danger" data-action="disconnect" data-a="${esc(e.a)}" data-b="${esc(e.b)}">Remove connection</button>`;
  }
  function placeChip() {
    const chip = $('#edge-chip'), e = edges.find(x => x.id === edgeSel);
    if (!e || chip.hidden) return;
    const [a, c, b] = edgePoints(e), [x, y] = bez(a, c, b, 0.5);
    chip.style.left = Math.min(W - 130, Math.max(130, x)) + 'px';
    chip.style.top = Math.min(H - 80, Math.max(60, y)) + 'px';
  }

  /* Touch-friendly alternative to Shift-drag. */
  let linkFrom = null;
  function setLinkFrom(id) {
    linkFrom = id;
    $('#link-mode').setAttribute('aria-pressed', String(!!id));
    $('#link-hint').hidden = !id;
  }
  function toggleLinkMode() {
    if (linkFrom) return setLinkFrom(null);
    if (!S.selected) return MM.ui.toast('Select a node first, then press Connect');
    setLinkFrom(S.selected);
  }

  function keys(e) {
    const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (dirs[e.key]) {
      e.preventDefault();
      const [dx, dy] = dirs[e.key];
      if (e.shiftKey) { cam.x += dx * 80 / cam.z; cam.y += dy * 80 / cam.z; return request(); }
      const from = byId.get(S.selected);
      let best = null, score = Infinity;
      if (!from) best = nodes[0];
      else for (const n of nodes) {
        const along = (n.x - from.x) * dx + (n.y - from.y) * dy, across = Math.abs((n.x - from.x) * dy - (n.y - from.y) * dx);
        if (n !== from && along > 0 && along + across * 2 < score) { best = n; score = along + across * 2; }
      }
      if (best) { MM.app.select(best.id); center(best.id); MM.ui.announce(`${best.title}, ${best.status}, ${degree.get(best.id)} connections`); }
    }
    if (e.key === 'Enter' && linkFrom && S.selected && linkFrom !== S.selected) { const a = linkFrom; setLinkFrom(null); MM.links.connect(a, S.selected); }
    else if (e.key === 'Enter' && S.selected) MM.app.expandInspector();
  }

  function resize() {
    const box = canvas.parentElement;
    W = box.clientWidth; H = box.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(maxDpr(), devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mini.width = 180 * dpr; mini.height = 120 * dpr; mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    request();
  }

  function init() {
    canvas = $('#network'); ctx = canvas.getContext('2d');
    mini = $('#minimap'); mctx = mini.getContext('2d');
    dust = Array.from({ length: 45 }, () => ({ x: Math.random(), y: Math.random(), vx: Math.random() * 6 - 3, vy: -Math.random() * 5 - 1, r: Math.random() * 1.6 + 0.6, a: Math.random() * 0.35 + 0.08 }));
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); pinch = null; endDrag(false); });
    canvas.addEventListener('pointerleave', () => { if (hover && !drag) { hover = null; request(); } });
    canvas.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = local(e); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)), x, y); }, { passive: false });
    canvas.addEventListener('dblclick', e => {
      const [x, y] = local(e), n = nodeAt(x, y);
      if (n) MM.editor.open(n.id);
      else if (!edgeAt(x, y)) { const [wx, wy] = toWorld(x, y); MM.editor.open(null, { x: Math.round(wx), y: Math.round(wy) }); }
    });
    canvas.addEventListener('keydown', keys);
    mini.addEventListener('pointerdown', e => {
      if (!miniMap) return;
      const r = mini.getBoundingClientRect();
      animateTo({ x: (e.clientX - r.left - miniMap.ox) / miniMap.k, y: (e.clientY - r.top - miniMap.oy) / miniMap.k, z: cam.z }, 350);
    });
    new ResizeObserver(resize).observe(canvas.parentElement);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else request(); });
    readTheme(); resize();
  }

  Object.assign(MM.actions, {
    'zoom-in': () => zoomAt(1.25), 'zoom-out': () => zoomAt(0.8), 'fit': () => fit(), 'reset-view': resetView,
    'arrange': arrange, 'link-mode': toggleLinkMode,
    'center': () => S.selected ? center(S.selected) : MM.ui.toast('Select a node first')
  });

  return {
    init, sync, fit, fitFocus, center, zoomAt, readTheme, request, motion, isArranging: () => arranging,
    spark: (a, b) => { if (motion()) sparks.push({ a, b, start: performance.now() }); },
    cancelLink: () => { if (!linkFrom) return false; setLinkFrom(null); return true; },
    viewCenter: () => toWorld((W - rightInset()) / 2, H / 2),
    camera: cam, screenOf: id => { const n = MM.store.note(id); return toScreen(n.x, n.y); }
  };
})();
