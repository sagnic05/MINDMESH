/* MINDMESH — learning paths */
'use strict';

MM.learning = (() => {
  const S = MM.state, { esc, icon } = MM.ui;
  const find = (data, id) => data.paths.find(p => p.id === id);
  const percent = p => p.items.length ? Math.round(p.items.filter(i => i.done).length / p.items.length * 100) : 0;

  function render(root) {
    root.innerHTML = `<header class="page-head row between"><div><h1>Learning Paths</h1><p class="muted">Ordered journeys through your knowledge.</p></div><button class="btn primary" data-action="new-path">${icon('plus')}New path</button></header>` +
      (S.data.paths.map(p => {
        const pct = percent(p), next = p.items.find(i => !i.done), id = esc(p.id);
        const nextNote = next && MM.store.note(next.noteId);
        const available = S.data.notes.filter(n => !p.items.some(i => i.noteId === n.id)).sort((a, b) => a.title.localeCompare(b.title));
        return `<section class="panel path" id="path-${id}">
          <div class="row between wrap"><div><h2>${esc(p.name)}</h2><p class="muted">${esc(p.description)}</p></div>
            <span class="row"><button class="icon-btn" data-action="rename-path" data-id="${id}" aria-label="Edit path ${esc(p.name)}">${icon('edit')}</button>
            <button class="icon-btn" data-action="delete-path" data-id="${id}" aria-label="Delete path ${esc(p.name)}">${icon('trash')}</button></span></div>
          <div class="row"><div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Path progress"><i style="width:${pct}%"></i></div><strong>${pct}%</strong></div>
          <p>${nextNote ? `Next recommended: <strong>${esc(nextNote.title)}</strong> <button class="btn sm primary" data-action="resume-path" data-id="${id}">${p.lastAt ? 'Resume' : 'Start'} learning</button>` : p.items.length ? 'Path completed.' : 'Add a note to begin.'}</p>
          <ol class="track">${p.items.map((it, i) => {
            const n = MM.store.note(it.noteId);
            return n ? `<li class="${it.done ? 'done' : ''}${it === next ? ' next' : ''}"><span class="step">${it.done ? icon('check') : i + 1}</span>
              <button class="link-btn" data-action="open-note" data-id="${esc(n.id)}">${esc(n.title)}</button>
              <label><input type="checkbox" data-change="path-done" data-id="${id}" data-i="${i}"${it.done ? ' checked' : ''}> Completed</label>
              <span class="row"><button class="icon-btn" data-action="path-move" data-id="${id}" data-i="${i}" data-d="-1" aria-label="Move ${esc(n.title)} earlier"${i ? '' : ' disabled'}>${icon('up')}</button>
              <button class="icon-btn" data-action="path-move" data-id="${id}" data-i="${i}" data-d="1" aria-label="Move ${esc(n.title)} later"${i < p.items.length - 1 ? '' : ' disabled'}>${icon('down')}</button>
              <button class="icon-btn" data-action="path-remove" data-id="${id}" data-i="${i}" aria-label="Remove ${esc(n.title)} from path">${icon('close')}</button></span></li>` : '';
          }).join('')}</ol>
          <label class="field">Add topic<select data-change="path-add" data-id="${id}"><option value="">Choose a note…</option>${available.map(n => `<option value="${esc(n.id)}">${esc(n.title)}</option>`).join('')}</select></label></section>`;
      }).join('') || `<div class="empty">${icon('paths')}<h3>No learning paths yet</h3><p>Create one and add notes in the order you want to study them.</p></div>`);
  }

  function edit(id) {
    const p = find(S.data, id) || { name: '', description: '' };
    const d = MM.ui.dialog(`<form novalidate><h2>${id ? 'Edit path' : 'New learning path'}</h2>
      <label class="field">Name<input name="name" maxlength="80" value="${esc(p.name)}" autofocus></label><p class="error" role="alert" hidden>A name is required.</p>
      <label class="field">Description<input name="description" maxlength="200" value="${esc(p.description)}"></label>
      <div class="row end"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></form>`, { cls: 'small', label: 'Learning path' });
    d.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.target), name = f.get('name').trim();
      if (!name) { d.querySelector('.error').hidden = false; return; }
      MM.store.commit(data => {
        const x = find(data, id), description = f.get('description').trim();
        if (x) Object.assign(x, { name, description, demo: false });
        else data.paths.push({ id: MM.ui.uid('p'), name, description, items: [], lastAt: 0, createdAt: Date.now() });
      });
      d.close();
    });
  }

  const change = (id, fn) => MM.store.commit(data => { const p = find(data, id); fn(p); p.demo = false; });

  Object.assign(MM.actions, {
    'new-path': () => edit(),
    'rename-path': el => edit(el.dataset.id),
    'delete-path': async el => {
      const p = find(S.data, el.dataset.id);
      if (await MM.ui.confirm(`Delete the learning path “${p.name}”? Notes are kept.`)) MM.store.commit(d => { d.paths = d.paths.filter(x => x.id !== p.id); });
    },
    'resume-path': el => {
      const next = find(S.data, el.dataset.id).items.find(i => !i.done);
      if (!next) return;
      change(el.dataset.id, p => { p.lastAt = Date.now(); });
      MM.app.openNote(next.noteId);
    },
    'path-done': el => change(el.dataset.id, p => { p.items[+el.dataset.i].done = el.checked; p.lastAt = Date.now(); }),
    'path-add': el => { if (el.value) change(el.dataset.id, p => p.items.push({ noteId: el.value, done: false })); },
    'path-remove': el => change(el.dataset.id, p => p.items.splice(+el.dataset.i, 1)),
    'path-move': el => change(el.dataset.id, p => {
      const i = +el.dataset.i, j = i + +el.dataset.d;
      if (j >= 0 && j < p.items.length) [p.items[i], p.items[j]] = [p.items[j], p.items[i]];
    })
  });

  return { render, percent };
})();
