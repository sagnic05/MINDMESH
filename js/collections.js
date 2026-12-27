/* MINDMESH — collections: sidebar list, create, edit, delete */
'use strict';

MM.collections = (() => {
  const S = MM.state, { $, esc, icon } = MM.ui;
  const ICONS = ['code', 'atom', 'book', 'bulb', 'database', 'star'];

  function render() {
    const item = (id, name, ic, color, count) => `<li><button class="nav-item" data-action="collection" data-id="${esc(id)}"${S.prefs.collection === id ? ' aria-current="true"' : ''} style="--c:${color}">${icon(ic)}<span>${esc(name)}</span><em>${count}</em></button></li>`;
    $('#collections').innerHTML = item('all', 'All Knowledge', 'all', 'var(--cyan)', S.data.notes.length) +
      S.data.collections.map(c => item(c.id, c.name, c.icon, c.color, S.data.notes.filter(n => n.collectionId === c.id).length)).join('');
    const current = S.data.collections.find(c => c.id === S.prefs.collection);
    $('#collection-tools').hidden = !current;
  }

  function edit(id) {
    const c = S.data.collections.find(x => x.id === id) || { name: '', description: '', color: '#38d6ff', icon: 'book' };
    const d = MM.ui.dialog(`<form novalidate><h2>${id ? 'Edit collection' : 'New collection'}</h2>
      <label class="field">Name<input name="name" maxlength="60" value="${esc(c.name)}" autofocus></label><p class="error" role="alert" hidden>A name is required.</p>
      <label class="field">Description<input name="description" maxlength="200" value="${esc(c.description)}"></label>
      <div class="grid2"><label class="field">Accent colour<input type="color" name="color" value="${esc(c.color)}"></label>
      <label class="field">Icon<select name="icon">${ICONS.map(i => `<option value="${i}"${i === c.icon ? ' selected' : ''}>${i[0].toUpperCase() + i.slice(1)}</option>`).join('')}</select></label></div>
      <fieldset class="field"><legend>Notes in this collection</legend><div class="checks">${[...S.data.notes].sort((a, b) => a.title.localeCompare(b.title)).map(n => `<label><input type="checkbox" name="note" value="${esc(n.id)}"${id && n.collectionId === id ? ' checked' : ''}> ${esc(n.title)}</label>`).join('') || '<p class="muted small">No notes yet.</p>'}</div></fieldset>
      <div class="row end"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></form>`, { label: 'Collection' });
    d.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.target), name = f.get('name').trim();
      if (!name) { d.querySelector('.error').hidden = false; return; }
      const cid = id || MM.ui.uid('c'), picked = new Set(f.getAll('note'));
      MM.store.commit(data => {
        const fields = { name, description: f.get('description').trim(), color: f.get('color'), icon: f.get('icon'), demo: false };
        const existing = data.collections.find(x => x.id === cid);
        if (existing) Object.assign(existing, fields);
        else data.collections.push({ id: cid, ...fields, createdAt: Date.now() });
        data.notes.forEach(n => {
          if (picked.has(n.id)) n.collectionId = cid;
          else if (n.collectionId === cid) n.collectionId = '';
        });
      });
      d.close();
      MM.app.setCollection(cid);
      MM.ui.toast('Collection saved', 'success');
    });
  }

  async function remove(id) {
    const c = S.data.collections.find(x => x.id === id);
    if (!c || !await MM.ui.confirm(`Delete the collection “${c.name}”? Its notes are kept.`)) return;
    MM.store.commit(data => {
      data.collections = data.collections.filter(x => x.id !== id);
      data.notes.forEach(n => { if (n.collectionId === id) n.collectionId = ''; });
    });
    MM.ui.toast('Collection deleted');
  }

  Object.assign(MM.actions, {
    'collection': el => { MM.app.setCollection(el.dataset.id); MM.app.closeSidebar(); },
    'new-collection': () => edit(),
    'edit-collection': () => edit(S.prefs.collection),
    'delete-collection': () => remove(S.prefs.collection),
    'export-collection': () => MM.io.exportCollection(S.prefs.collection)
  });

  return { render };
})();
