/* MINDMESH — Discover view and "Surprise Me" */
'use strict';

MM.discovery = (() => {
  const { esc, icon, date } = MM.ui;
  let lastSurprise = null;

  /* Every list below states the rule that produced it; all come from your stored notes. */
  function categoryStats(notes, degree) {
    const map = new Map();
    notes.forEach(n => {
      const k = n.category || 'Uncategorised';
      if (!map.has(k)) map.set(k, { name: k, total: 0, fresh: 0, links: 0, first: n });
      const c = map.get(k);
      c.total++; c.links += degree.get(n.id); if (n.status === 'Not Started') c.fresh++;
    });
    return [...map.values()];
  }

  function nextSteps(notes) {
    const out = [], seen = new Set();
    MM.state.data.paths.forEach(p => {
      const item = p.items.find(i => !i.done), n = item && MM.store.note(item.noteId);
      if (n && !seen.has(n.id)) { seen.add(n.id); out.push({ n, why: `First unfinished topic in “${p.name}”` }); }
    });
    const known = n => n.status === 'Practiced' || n.status === 'Mastered';
    notes.filter(n => !known(n) && !seen.has(n.id))
      .map(n => ({ n, base: MM.links.neighbors(n.id).map(id => MM.store.note(id)).filter(known) }))
      .filter(x => x.base.length)
      .sort((a, b) => b.base.length - a.base.length || b.n.importance - a.n.importance)
      .slice(0, 5)
      .forEach(x => out.push({ n: x.n, why: `Linked to ${x.base.length} you have practised, e.g. ${x.base[0].title}` }));
    return out.slice(0, 7);
  }

  function render(root) {
    const notes = MM.notes.inCollection();
    const degree = MM.links.degrees();
    const row = (n, meta) => `<li><button class="link-btn" data-action="open-note" data-id="${esc(n.id)}"><i style="background:${MM.notes.color(n)}"></i>${esc(n.title)}</button><span class="muted small">${esc(meta)}</span></li>`;
    const panel = (title, hint, rows, extra = '') => `<section class="panel"><h2>${title}</h2><p class="muted small">${hint}</p>${extra || `<ul class="plain">${rows || '<li class="muted">Nothing here right now.</li>'}</ul>`}</section>`;
    const list = (title, hint, items, meta) => panel(title, hint, items.map(n => row(n, meta(n))).join(''));
    const by = fn => [...notes].sort(fn).slice(0, 6);
    const all = MM.links.suggest(null, 200, notes);
    const bridges = all.filter(s => s.a.category !== s.b.category).slice(0, 4);
    const within = all.filter(s => !bridges.includes(s)).slice(0, 5);
    const thin = categoryStats(notes, degree)
      .map(c => ({ ...c, avg: c.links / c.total }))
      .filter(c => c.total < 4 || c.avg < 2 || c.fresh / c.total >= 0.5)
      .sort((a, b) => a.avg - b.avg).slice(0, 6);
    const isolated = notes.filter(n => !degree.get(n.id));
    const cards = items => items.map(s => MM.links.card(s)).join('') || '<p class="muted">No suggestions right now.</p>';
    const paths = MM.state.data.paths.map(p => { const pct = MM.learning.percent(p); return `<li><span>${esc(p.name)}</span><span class="muted small">${p.items.filter(i => i.done).length}/${p.items.length} · ${pct}%</span></li>`; }).join('');
    const rule = notes.length > 300 ? ' In workspaces over 300 notes, only pairs sharing a tag or title word are compared.' : '';

    root.innerHTML = `<header class="page-head row between wrap"><div><h1>Discover</h1><p class="muted">Rules applied to your own notes. Nothing here is AI generated.</p></div>
      <button class="btn primary" data-action="surprise"${notes.length ? '' : ' disabled'}>${icon('spark')}Surprise Me</button></header>
      ${notes.length ? '' : `<div class="empty">${icon('discover')}<h3>Nothing to discover yet</h3><p>Create a few notes and suggestions appear here.</p><button class="btn primary" data-action="new-note">Create note</button></div>`}
      <div class="dash"${notes.length ? '' : ' hidden'}>
        ${panel('Suggested next steps', 'Unfinished path topics, then notes linked to ones you have practised.', nextSteps(notes).map(x => row(x.n, x.why)).join(''))}
        ${panel('Bridges between clusters', 'Unlinked pairs from different categories that share tags or keywords.' + rule, '', cards(bridges))}
        ${panel('Other possible connections', 'Unlinked pairs scoring on category, tags, title words and keywords. “Dismiss” hides a pair for good; doing nothing leaves it here.', '', cards(within) + (MM.state.prefs.dismissed.length ? `<button class="btn sm" data-action="restore-dismissed">Restore ${MM.state.prefs.dismissed.length} dismissed</button>` : ''))}
        ${panel('Underexplored categories', 'Fewer than 4 notes, under 2 links per note, or at least half not started.', thin.map(c => row(c.first, `${c.name}: ${c.total} notes, ${c.avg.toFixed(1)} links each, ${c.fresh} not started`)).join(''))}
        ${list('Isolated nodes', `Notes with no connections (${isolated.length}).`, isolated.slice(0, 8), n => n.category)}
        ${list('Frequently connected', 'Notes with the most links.', by((a, b) => degree.get(b.id) - degree.get(a.id)).filter(n => degree.get(n.id)), n => degree.get(n.id) + ' links')}
        ${panel('Learning-path progress', 'Topics marked completed.', paths)}
        ${list('Recently created', 'Newest first.', by((a, b) => b.createdAt - a.createdAt), n => date(n.createdAt))}
        ${list('Recently edited', 'Changed after creation.', notes.filter(n => n.updatedAt > n.createdAt).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6), n => date(n.updatedAt))}
        ${list('Unexplored topics', 'Marked Not Started, most important first.', notes.filter(n => n.status === 'Not Started').sort((a, b) => b.importance - a.importance).slice(0, 8), n => MM.IMPORTANCE[n.importance])}
      </div>`;
  }

  MM.actions.surprise = () => {
    let pool = MM.notes.inCollection();
    if (!pool.length) return MM.ui.toast('Create a note first');
    if (pool.length > 1) pool = pool.filter(n => n.id !== lastSurprise);
    const n = pool[Math.floor(Math.random() * pool.length)];
    lastSurprise = n.id;
    MM.app.openNote(n.id, true);
  };

  return { render };
})();
