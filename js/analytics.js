/* MINDMESH — analytics computed entirely from stored data */
'use strict';

MM.analytics = (() => {
  const S = MM.state, { esc } = MM.ui;

  function ring(pct, label, detail) {
    const c = 2 * Math.PI * 42;
    return `<figure class="ring-card"><svg viewBox="0 0 100 100" role="img" aria-label="${label}: ${pct}%"><circle cx="50" cy="50" r="42" class="track-c"/>
      <circle cx="50" cy="50" r="42" class="value-c" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}" style="--len:${c}" transform="rotate(-90 50 50)"/>
      <text x="50" y="55" text-anchor="middle">${pct}%</text></svg><figcaption>${label}<small>${detail}</small></figcaption></figure>`;
  }
  const bars = (rows, max, unit = '') => rows.length ? `<ul class="bars">${rows.map(([label, value, color]) => `<li><span>${esc(label)}</span><div class="bar"><i style="width:${max ? value / max * 100 : 0}%;${color ? 'background:' + color : ''}"></i></div><strong>${value}${unit}</strong></li>`).join('')}</ul>` : '<p class="muted">No data yet.</p>';

  const dayKey = ms => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };

  function timeline(notes) {
    if (!notes.length) return '<p class="muted">No data yet.</p>';
    const per = new Map();
    notes.forEach(n => per.set(dayKey(n.createdAt), (per.get(dayKey(n.createdAt)) || 0) + 1));
    let total = 0;
    const pts = [...per.keys()].sort((a, b) => a - b).map(k => [k, total += per.get(k)]);
    const t0 = pts[0][0], span = pts[pts.length - 1][0] - t0;
    const x = t => span ? 40 + (t - t0) / span * 540 : 310, y = v => 170 - v / total * 145;
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join('');
    const label = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    return `<svg class="chart" viewBox="0 0 600 200" role="img" aria-label="Cumulative notes over time, now ${total}">
      <path d="M40 25V170H580" class="axis"/><text x="32" y="30" text-anchor="end">${total}</text><text x="32" y="174" text-anchor="end">0</text>
      ${pts.length > 1 ? `<path d="${line}V170H${x(t0)}Z" class="area"/><path d="${line}" class="line"/>` : ''}
      ${pts.map(p => `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="4" class="dot"><title>${label(p[0])}: ${p[1]} notes</title></circle>`).join('')}
      <text x="${x(t0)}" y="192" text-anchor="middle">${label(t0)}</text>${span ? `<text x="580" y="192" text-anchor="end">${label(t0 + span)}</text>` : ''}</svg>
      ${pts.length === 1 ? '<p class="muted small">All notes were added on one day. The line appears once you add notes on another day.</p>' : ''}`;
  }

  function render(root) {
    const notes = MM.notes.inCollection();
    const ids = new Set(notes.map(n => n.id));
    const edges = S.data.connections.filter(c => ids.has(c.a) && ids.has(c.b));
    const degree = new Map(notes.map(n => [n.id, 0]));
    edges.forEach(c => { degree.set(c.a, degree.get(c.a) + 1); degree.set(c.b, degree.get(c.b) + 1); });
    const n = notes.length;
    const mastered = notes.filter(x => x.status === 'Mastered').length;
    const connected = notes.filter(x => degree.get(x.id)).length;
    const density = n > 1 ? edges.length / (n * (n - 1) / 2) * 100 : 0;
    const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
    const cats = {};
    notes.forEach(x => { const k = x.category || 'Uncategorised'; cats[k] = (cats[k] || 0) + 1; });
    const catRows = Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, v, MM.notes.color({ category: k })]);
    const statusRows = MM.STATUSES.map(s => [s, notes.filter(x => x.status === s).length]);
    const top = [...notes].filter(x => degree.get(x.id)).sort((a, b) => degree.get(b.id) - degree.get(a.id)).slice(0, 6);
    const histogram = ['0', '1–2', '3–4', '5+'].map((label, i) => [label + ' links', notes.filter(x => { const d = degree.get(x.id); return [d === 0, d >= 1 && d <= 2, d >= 3 && d <= 4, d >= 5][i]; }).length]);
    const scoped = S.prefs.collection !== 'all';
    const isolated = notes.filter(x => !degree.get(x.id));
    const catOf = new Map(notes.map(x => [x.id, x.category || 'Uncategorised']));
    const clusters = catRows.map(([name, total]) => {
      const inside = edges.filter(c => catOf.get(c.a) === name && catOf.get(c.b) === name).length;
      const out = edges.filter(c => (catOf.get(c.a) === name) !== (catOf.get(c.b) === name)).length;
      const done = notes.filter(x => catOf.get(x.id) === name && x.status === 'Mastered').length;
      return `<tr><th scope="row">${esc(name)}</th><td>${total}</td><td>${inside}</td><td>${out}</td><td>${pct(done, total)}%</td></tr>`;
    }).join('');
    const pathRows = S.data.paths.map(p => [p.name, MM.learning.percent(p)]);
    // Built only from stored timestamps: creation, and the latest edit of each note.
    const events = notes.flatMap(x => [{ x, at: x.createdAt, what: 'Created' }, ...(x.updatedAt > x.createdAt ? [{ x, at: x.updatedAt, what: 'Last edited' }] : [])])
      .sort((a, b) => b.at - a.at).slice(0, 8);
    const stat = (v, l) => `<div class="stat"><strong>${v}</strong><span>${l}</span></div>`;
    const noteRow = (x, extra) => `<li><button class="link-btn" data-action="open-note" data-id="${esc(x.id)}">${esc(x.title)}</button><span class="muted">${extra}</span></li>`;

    root.innerHTML = `<header class="page-head"><h1>Analytics</h1><p class="muted">Calculated live from ${scoped ? 'the current collection' : 'your workspace'}${notes.some(x => x.demo) ? ', which includes demo content' : ''}.</p></header>
      <div class="stats">${stat(n, 'Knowledge nodes')}${stat(edges.length, 'Connections')}${stat(S.data.collections.length, 'Collections')}${stat(S.data.paths.length, 'Learning paths')}${stat(mastered, 'Mastered topics')}</div>
      <div class="dash">
        <section class="panel rings">${ring(pct(mastered, n), 'Learning completion', `${mastered} of ${n} mastered`)}${ring(pct(connected, n), 'Connected notes', `${connected} of ${n} linked`)}</section>
        <section class="panel"><h2>Category distribution</h2>${bars(catRows, Math.max(0, ...catRows.map(r => r[1])))}</section>
        <section class="panel wide"><h2>Knowledge growth</h2>${timeline(notes)}</section>
        <section class="panel"><h2>Learning progress</h2>${bars(statusRows, n)}</section>
        <section class="panel"><h2>Connection density</h2><p>${density.toFixed(1)}% of possible pairs are linked · ${n ? (edges.length * 2 / n).toFixed(1) : 0} links per note on average.</p>${bars(histogram, n)}</section>
        <section class="panel"><h2>Most connected concepts</h2><ul class="plain">${top.map(x => noteRow(x, degree.get(x.id) + ' links')).join('') || '<li class="muted">No connections yet.</li>'}</ul></section>
        <section class="panel"><h2>Recent activity</h2><p class="muted small">From stored timestamps. Only the latest edit of each note is kept.</p><ul class="plain">${events.map(v => noteRow(v.x, `${v.what} ${MM.ui.date(v.at)}`)).join('') || '<li class="muted">No activity yet.</li>'}</ul></section>
        <section class="panel"><h2>Isolated nodes (${isolated.length})</h2><ul class="plain">${isolated.slice(0, 8).map(x => noteRow(x, esc(x.category))).join('') || '<li class="muted">Every note is connected.</li>'}</ul></section>
        <section class="panel"><h2>Learning-path completion</h2>${pathRows.length ? bars(pathRows, 100, '%') : '<p class="muted">No learning paths yet.</p>'}</section>
        <section class="panel wide"><h2>Cluster summaries</h2>${clusters ? `<div class="scroll-x"><table class="table"><thead><tr><th scope="col">Category</th><th scope="col">Notes</th><th scope="col">Links inside</th><th scope="col">Links out</th><th scope="col">Mastered</th></tr></thead><tbody>${clusters}</tbody></table></div>` : '<p class="muted">No data yet.</p>'}</section>
      </div>`;
  }

  return { render };
})();
