/* MINDMESH — command-palette search (Ctrl/Cmd + K) */
'use strict';

MM.search = (() => {
  const S = MM.state, { esc, icon } = MM.ui;

  function mark(text, terms) {
    if (!terms.length) return esc(text);
    const re = new RegExp('(' + terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
    return String(text).split(re).map((part, i) => i % 2 ? `<mark>${esc(part)}</mark>` : esc(part)).join('');
  }

  function find(query) {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return { terms, results: [] };
    const results = [];
    const add = (type, item, fields) => {
      let score = 0;
      for (const t of terms) {
        const hit = fields.find(([text]) => text.toLowerCase().includes(t));
        if (!hit) return;
        score += hit[1] + (fields[0][0].toLowerCase().startsWith(t) ? 5 : 0);
      }
      results.push({ type, item, score });
    };
    S.data.notes.forEach(n => add('note', n, [[n.title, 10], [n.tags.join(' '), 5], [n.category, 4], [n.description, 3], [n.content, 2]]));
    S.data.paths.forEach(p => add('path', p, [[p.name, 9], [p.description, 3], [p.items.map(i => MM.store.note(i.noteId)?.title || '').join(' '), 2]]));
    return { terms, results: results.sort((a, b) => b.score - a.score).slice(0, 30) };
  }

  function snippet(n, terms) {
    const inText = [n.description, n.content].find(t => terms.some(x => t.toLowerCase().includes(x))) || n.description;
    const hits = terms.map(t => inText.toLowerCase().indexOf(t)).filter(i => i >= 0);
    const at = hits.length ? Math.max(0, Math.min(...hits) - 30) : 0;
    return (at ? '…' : '') + inText.slice(at, at + 100).replace(/\n/g, ' ');
  }

  function open() {
    if (document.querySelector('dialog[open]')) return;
    const d = MM.ui.dialog(`<div class="search-bar">${icon('search')}<input type="text" role="combobox" aria-expanded="true" aria-controls="search-list" aria-label="Search knowledge" placeholder="Search notes, tags, categories, paths…" autocomplete="off" autofocus><button class="icon-btn" data-close aria-label="Close search">${icon('close')}</button></div>
      <div id="search-list" role="listbox" aria-label="Results"></div><p class="muted small hint">↑ ↓ to move · Enter to open · Esc to close</p>`, { cls: 'palette', label: 'Search' });
    const input = d.querySelector('input'), list = d.querySelector('#search-list');
    let items = [], active = 0;

    function highlight() {
      list.querySelectorAll('[role=option]').forEach((el, i) => {
        el.setAttribute('aria-selected', i === active);
        if (i === active) { el.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', el.id); }
      });
    }
    function draw() {
      const { terms, results } = find(input.value);
      items = results; active = 0;
      input.removeAttribute('aria-activedescendant');
      if (!terms.length) {
        const recent = S.prefs.recentSearches;
        list.innerHTML = recent.length
          ? `<p class="muted small">Recent searches</p>${recent.map(r => `<button class="recent" data-recent="${esc(r)}">${icon('reset')}${esc(r)}</button>`).join('')}<button class="btn sm" data-clear-recent>Clear history</button>`
          : '<p class="empty">Start typing to search your knowledge.</p>';
        return;
      }
      list.innerHTML = results.map((r, i) => {
        const it = r.item;
        return r.type === 'note'
          ? `<div role="option" id="sr-${i}" data-i="${i}"><i style="background:${MM.notes.color(it)}"></i><span><strong>${mark(it.title, terms)}</strong><small>${mark(snippet(it, terms), terms)}</small><small>${mark([it.category, ...it.tags.map(t => '#' + t)].join(' · '), terms)}</small></span></div>`
          : `<div role="option" id="sr-${i}" data-i="${i}">${icon('paths')}<span><strong>${mark(it.name, terms)}</strong><small>Learning path · ${it.items.length} topics</small></span></div>`;
      }).join('') || `<p class="empty">No results for “${esc(input.value)}”.</p>`;
      highlight();
    }
    function choose(i) {
      const r = items[i];
      if (!r) return;
      const q = input.value.trim();
      MM.store.setPref('recentSearches', [q, ...S.prefs.recentSearches.filter(x => x !== q)].slice(0, 6));
      d.close();
      if (r.type === 'note') MM.app.openNote(r.item.id);
      else { MM.app.go('paths'); document.getElementById('path-' + r.item.id)?.scrollIntoView({ block: 'center' }); }
    }
    input.addEventListener('input', MM.ui.debounce(draw, 80));
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (items.length) { active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; highlight(); }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const fresh = find(input.value).results; // Enter may arrive before the debounce fires
        if (fresh.length !== items.length || fresh[0]?.item !== items[0]?.item) draw();
        choose(active);
      }
    });
    list.addEventListener('click', e => {
      const o = e.target.closest('[data-i]'), r = e.target.closest('[data-recent]');
      if (o) choose(+o.dataset.i);
      else if (r) { input.value = r.dataset.recent; draw(); input.focus(); }
      else if (e.target.closest('[data-clear-recent]')) { MM.store.setPref('recentSearches', []); draw(); input.focus(); }
    });
    draw();
  }

  MM.actions.search = open;
  return { open, find };
})();
