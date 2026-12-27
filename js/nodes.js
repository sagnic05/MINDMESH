/* MINDMESH — note operations, the right-hand inspector and the All Notes library */
'use strict';

MM.STATUSES = ['Not Started', 'Learning', 'Practiced', 'Mastered'];
MM.IMPORTANCE = { 1: 'Normal', 2: 'High', 3: 'Core' };
MM.CATEGORY_COLORS = {
  'Web Development': '#38d6ff', 'Programming': '#4f8cff', 'Computer Science': '#8b7cff',
  'Software Engineering': '#c084fc', 'Databases': '#46e0b0', 'Learning': '#f4b860'
};

MM.notes = (() => {
  const S = MM.state, { $, esc, icon, date } = MM.ui;

  function color(n) {
    if (n.color) return n.color;
    if (MM.CATEGORY_COLORS[n.category]) return MM.CATEGORY_COLORS[n.category];
    const palette = Object.values(MM.CATEGORY_COLORS);
    let h = 0;
    for (const ch of n.category || '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return palette[h % palette.length];
  }
  const inCollection = () => S.prefs.collection === 'all' ? S.data.notes : S.data.notes.filter(n => n.collectionId === S.prefs.collection);
  const categories = () => [...new Set(S.data.notes.map(n => n.category).filter(Boolean))].sort();
  const tags = () => [...new Set(S.data.notes.flatMap(n => n.tags))].sort();

  /* Shape + text, so learning status never depends on colour alone. */
  function badge(status) {
    const i = MM.STATUSES.indexOf(status);
    const arc = ['', '<path d="M8 8V2a6 6 0 0 1 6 6z"/>', '<path d="M8 8V2a6 6 0 1 1-6 6z"/>', '<circle cx="8" cy="8" r="6"/>'][i] || '';
    return `<span class="status s${i}"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" class="ring"/>${arc}</svg>${esc(status)}</span>`;
  }

  async function remove(id) {
    const n = MM.store.note(id);
    if (!n) return;
    const links = MM.links.neighbors(id).length;
    if (!await MM.ui.confirm(`Delete “${n.title}” and its ${links} connection${links === 1 ? '' : 's'}? You can undo this with Ctrl/Cmd+Z.`)) return;
    MM.store.commit(d => {
      d.notes = d.notes.filter(x => x.id !== id);
      d.connections = d.connections.filter(c => c.a !== id && c.b !== id);
      d.paths.forEach(p => { p.items = p.items.filter(i => i.noteId !== id); });
    });
    MM.ui.toast('Note deleted');
  }

  function duplicate(id) {
    const n = MM.store.note(id);
    if (!n) return;
    const now = Date.now();
    const copy = { ...n, tags: [...n.tags], id: MM.ui.uid('n'), title: (n.title + ' (copy)').slice(0, 120), x: n.x + 70, y: n.y + 70, createdAt: now, updatedAt: now, demo: false };
    MM.store.commit(d => d.notes.push(copy));
    MM.app.select(copy.id);
    MM.ui.toast('Note duplicated', 'success');
  }

  function toMarkdown(n) {
    const rel = MM.links.neighbors(n.id).map(id => `- ${MM.store.note(id).title}`).join('\n');
    return `# ${n.title}\n\n> ${n.description}\n\n- Category: ${n.category}\n- Tags: ${n.tags.join(', ')}\n- Status: ${n.status}\n- Importance: ${MM.IMPORTANCE[n.importance]}\n- Created: ${new Date(n.createdAt).toISOString()}\n- Modified: ${new Date(n.updatedAt).toISOString()}\n\n${n.content}\n${rel ? `\n## Related notes\n${rel}\n` : ''}`;
  }

  /* ---------- Inspector ---------- */
  let shownId = null;
  function renderInspector() {
    const box = $('#inspector');
    const n = S.selected && MM.store.note(S.selected);
    const open = !!n && S.view === 'universe' && !box.dataset.collapsed;
    box.classList.toggle('open', open);
    box.inert = !open;
    $('#inspector-tab').hidden = !(n && S.view === 'universe' && box.dataset.collapsed);
    if (!n) { box.innerHTML = ''; shownId = null; return; }
    const scroll = shownId === n.id ? box.scrollTop : 0;
    shownId = n.id;
    const rel = MM.links.neighbors(n.id).map(id => MM.store.note(id)).sort((a, b) => a.title.localeCompare(b.title));
    const others = S.data.notes.filter(o => o.id !== n.id && !rel.includes(o)).sort((a, b) => a.title.localeCompare(b.title));
    const sugg = MM.links.suggest(n.id, 3);
    const col = S.data.collections.find(c => c.id === n.collectionId);
    const id = esc(n.id);
    box.innerHTML = `
      <div class="row between"><span class="chip" style="--c:${color(n)}">${esc(n.category || 'Uncategorised')}</span>
        <span class="row"><button class="icon-btn" data-action="collapse" aria-label="Collapse inspector">${icon('down')}</button>
        <button class="icon-btn" data-action="deselect" aria-label="Close inspector">${icon('close')}</button></span></div>
      <h2>${esc(n.title)}</h2>
      ${n.demo ? '<span class="chip demo">Demo content</span>' : ''}
      <p class="muted">${esc(n.description)}</p>
      <div class="row wrap">${badge(n.status)}<span class="chip">${MM.IMPORTANCE[n.importance]} importance</span>${col ? `<span class="chip">${esc(col.name)}</span>` : ''}</div>
      <div class="row wrap">${n.tags.map(t => `<span class="tag">#${esc(t)}</span>`).join('')}</div>
      <div class="row wrap actions">
        <button class="btn primary sm" data-action="edit" data-id="${id}">${icon('edit')}Edit</button>
        <button class="btn sm" data-action="link-mode">${icon('link')}Connect</button>
        <button class="btn sm" data-action="focus" data-id="${id}">${icon('focus')}Focus</button>
        <button class="btn sm" data-action="duplicate" data-id="${id}">${icon('copy')}Duplicate</button>
        <button class="btn sm" data-action="export-note" data-id="${id}">${icon('download')}Markdown</button>
        <button class="btn sm danger" data-action="delete" data-id="${id}">${icon('trash')}Delete</button></div>
      <div class="prose">${MM.ui.markdown(n.content) || '<p class="muted">No content yet.</p>'}</div>
      <h3>Related notes (${rel.length})</h3>
      <ul class="rel">${rel.map(r => `<li><button class="link-btn" data-action="open-note" data-id="${esc(r.id)}"><i style="background:${color(r)}"></i>${esc(r.title)}</button>
        <button class="icon-btn" data-action="disconnect" data-a="${id}" data-b="${esc(r.id)}" aria-label="Remove connection to ${esc(r.title)}">${icon('close')}</button></li>`).join('') || '<li class="muted">Not connected yet.</li>'}</ul>
      <label class="field">Connect to<select data-change="connect-select" data-a="${id}"><option value="">Choose a note…</option>${others.map(o => `<option value="${esc(o.id)}">${esc(o.title)}</option>`).join('')}</select></label>
      <p class="muted small">Tip: Shift-drag from a node onto another to connect them.</p>
      ${sugg.length ? `<h3>Suggested connections</h3>${sugg.map(s => MM.links.card(s, n.id)).join('')}` : ''}
      <p class="muted small">Created ${date(n.createdAt)} · Modified ${date(n.updatedAt)}<br>Storage: <span data-save-status></span></p>`;
    MM.store.status(S.saveKind || (S.persistent ? 'saved' : 'memory'));
    box.scrollTop = scroll;
  }

  /* ---------- All Notes library ---------- */
  const F = { q: '', category: '', tag: '', status: '', sort: 'date' };
  let shown = 120; // cards rendered at once, so large libraries stay responsive

  function results() {
    const q = F.q.trim().toLowerCase();
    let list = inCollection().filter(n =>
      (!F.category || n.category === F.category) && (!F.tag || n.tags.includes(F.tag)) && (!F.status || n.status === F.status) &&
      (!q || [n.title, n.description, n.content, n.category, ...n.tags].join(' ').toLowerCase().includes(q)));
    const sorters = { title: (a, b) => a.title.localeCompare(b.title), date: (a, b) => b.updatedAt - a.updatedAt, importance: (a, b) => b.importance - a.importance || a.title.localeCompare(b.title) };
    return list.sort(sorters[F.sort]);
  }

  function drawResults() {
    const box = $('#lib-results');
    const list = results();
    $('#lib-count').textContent = `${list.length} note${list.length === 1 ? '' : 's'}`;
    box.className = 'lib ' + S.prefs.layoutView;
    box.innerHTML = list.slice(0, shown).map(n => `<article class="card" style="--c:${color(n)}">
      <button class="card-main" data-action="read" data-id="${esc(n.id)}"><small>${esc(n.category || 'Uncategorised')}${n.demo ? ' · Demo' : ''}</small>
        <h3>${esc(n.title)}</h3><p>${esc(n.description)}</p></button>
      <div class="row between">${badge(n.status)}<span class="row">
        <button class="icon-btn" data-action="edit" data-id="${esc(n.id)}" aria-label="Edit ${esc(n.title)}">${icon('edit')}</button>
        <button class="icon-btn" data-action="open-note" data-id="${esc(n.id)}" aria-label="Show ${esc(n.title)} in universe">${icon('target')}</button>
        <button class="icon-btn" data-action="delete" data-id="${esc(n.id)}" aria-label="Delete ${esc(n.title)}">${icon('trash')}</button></span></div></article>`).join('')
      || `<div class="empty">${icon('notes')}<h3>No notes match</h3><p>Adjust the filters, or create a new note.</p><button class="btn primary" data-action="new-note">Create note</button></div>`;
    if (list.length > shown) box.insertAdjacentHTML('beforeend', `<button class="btn more" data-action="lib-more">Show more (${list.length - shown} left)</button>`);
  }

  function renderLibrary(root) {
    const opt = (value, label, current) => `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(label)}</option>`;
    const cats = categories(), allTags = tags();
    if (F.category && !cats.includes(F.category)) F.category = '';
    if (F.tag && !allTags.includes(F.tag)) F.tag = '';
    if (!$('#lib-results', root)) {
      root.innerHTML = `<header class="page-head"><h1>All Notes</h1><p id="lib-count" class="muted"></p></header>
        <div class="toolbar"><input type="search" id="lib-q" data-input="lib-q" placeholder="Search notes" aria-label="Search notes">
          <span id="lib-filters" class="row wrap"></span></div><div id="lib-results"></div>`;
      $('#lib-q').value = F.q;
    }
    $('#lib-filters').innerHTML = `
      <select aria-label="Category" data-change="lib" data-key="category">${opt('', 'All categories', F.category)}${cats.map(c => opt(c, c, F.category)).join('')}</select>
      <select aria-label="Tag" data-change="lib" data-key="tag">${opt('', 'All tags', F.tag)}${allTags.map(c => opt(c, '#' + c, F.tag)).join('')}</select>
      <select aria-label="Learning status" data-change="lib" data-key="status">${opt('', 'All statuses', F.status)}${MM.STATUSES.map(c => opt(c, c, F.status)).join('')}</select>
      <select aria-label="Sort by" data-change="lib" data-key="sort">${opt('date', 'Recently modified', F.sort)}${opt('title', 'Title', F.sort)}${opt('importance', 'Importance', F.sort)}</select>
      <button class="btn sm" data-action="lib-layout">${S.prefs.layoutView === 'grid' ? 'List view' : 'Grid view'}</button>`;
    drawResults();
  }

  function read(id) {
    const n = MM.store.note(id);
    const d = MM.ui.dialog(`<div class="row between"><span class="chip" style="--c:${color(n)}">${esc(n.category || 'Uncategorised')}</span><button class="icon-btn" data-close aria-label="Close">${icon('close')}</button></div>
      <h2>${esc(n.title)}</h2><p class="muted">${esc(n.description)}</p>${badge(n.status)}<div class="prose">${MM.ui.markdown(n.content)}</div>
      <div class="row end"><button class="btn" data-go="open">Show in universe</button><button class="btn primary" data-go="edit">Edit</button></div>`, { label: n.title });
    d.addEventListener('click', e => {
      const go = e.target.closest('[data-go]');
      if (!go) return;
      d.close();
      if (go.dataset.go === 'edit') MM.editor.open(id); else MM.app.openNote(id);
    });
  }

  Object.assign(MM.actions, {
    'edit': el => MM.editor.open(el.dataset.id),
    'duplicate': el => duplicate(el.dataset.id),
    'delete': el => remove(el.dataset.id),
    'read': el => read(el.dataset.id),
    'export-note': el => { const n = MM.store.note(el.dataset.id); MM.ui.download(n.title + '.md', toMarkdown(n), 'text/markdown'); },
    'connect-select': el => { if (el.value) MM.links.connect(el.dataset.a, el.value); },
    'lib-more': () => { shown += 120; drawResults(); },
    'lib': el => { shown = 120; F[el.dataset.key] = el.value; drawResults(); },
    'lib-q': MM.ui.debounce(el => { shown = 120; F.q = el.value; if ($('#lib-results')) drawResults(); }, 150),
    'lib-layout': () => { MM.store.setPref('layoutView', S.prefs.layoutView === 'grid' ? 'list' : 'grid'); MM.app.render(); }
  });

  return { color, inCollection, categories, badge, remove, duplicate, toMarkdown, renderInspector, renderLibrary };
})();
