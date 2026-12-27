/* MINDMESH — note creation and editing dialog */
'use strict';

MM.editor = (() => {
  const S = MM.state, { esc, icon } = MM.ui;

  function open(id, at) {
    if (document.querySelector('dialog.editor')) return;
    const n = id ? MM.store.note(id) : null;
    const v = n || { title: '', description: '', content: '', category: '', tags: [], importance: 1, status: 'Not Started', color: '',
      collectionId: S.prefs.collection === 'all' ? '' : S.prefs.collection };
    let tags = [...v.tags];
    const related = new Set(n ? MM.links.neighbors(n.id) : []);
    const before = new Set(related), openedAt = n && n.updatedAt;
    const opt = (value, label, current) => `<option value="${esc(value)}"${String(value) === String(current) ? ' selected' : ''}>${esc(label)}</option>`;
    const d = MM.ui.dialog(`<form novalidate>
      <div class="row between"><h2>${n ? 'Edit note' : 'New knowledge node'}</h2><button type="button" class="icon-btn" data-cancel aria-label="Close">${icon('close')}</button></div>
      <label class="field">Title<input name="title" maxlength="120" value="${esc(v.title)}" autofocus required></label>
      <p class="error" role="alert" hidden></p>
      <label class="field">Description<input name="description" maxlength="300" value="${esc(v.description)}"></label>
      <div class="field"><div class="row between"><label for="f-content">Content (Markdown)</label><button type="button" class="btn sm" data-preview aria-pressed="false">Preview</button></div>
        <textarea id="f-content" name="content" rows="8" maxlength="50000">${esc(v.content)}</textarea><div class="prose preview" hidden></div></div>
      <div class="grid2">
        <label class="field">Category<input name="category" list="cats" maxlength="60" value="${esc(v.category)}"></label>
        <label class="field">Collection<select name="collectionId">${opt('', 'None', v.collectionId)}${S.data.collections.map(c => opt(c.id, c.name, v.collectionId)).join('')}</select></label>
        <label class="field">Importance<select name="importance">${[1, 2, 3].map(i => opt(i, MM.IMPORTANCE[i], v.importance)).join('')}</select></label>
        <label class="field">Learning status<select name="status">${MM.STATUSES.map(s => opt(s, s, v.status)).join('')}</select></label>
        <label class="field">Accent<select name="color">${opt('', 'Follow category', v.color)}${[['#38d6ff', 'Cyan'], ['#4f8cff', 'Blue'], ['#8b7cff', 'Violet'], ['#c084fc', 'Orchid'], ['#46e0b0', 'Mint'], ['#f4b860', 'Amber'], ['#ff7a9c', 'Rose']].map(c => opt(c[0], c[1], v.color)).join('')}${v.color && !/#(38d6ff|4f8cff|8b7cff|c084fc|46e0b0|f4b860|ff7a9c)/i.test(v.color) ? opt(v.color, 'Current colour', v.color) : ''}</select></label>
      </div>
      <datalist id="cats">${[...new Set([...Object.keys(MM.CATEGORY_COLORS), ...MM.notes.categories()])].map(c => `<option value="${esc(c)}">`).join('')}</datalist>
      <div class="field"><label for="f-tag">Tags</label><div class="row"><input id="f-tag" maxlength="30" placeholder="Type a tag, press Enter"><button type="button" class="btn sm" data-add-tag>Add</button></div><div class="row wrap tag-list"></div></div>
      <fieldset class="field"><legend>Related notes</legend><input type="search" data-rel-search placeholder="Search notes to connect" aria-label="Search related notes"><div class="checks"></div></fieldset>
      <div class="row end sticky"><span class="muted small dirty" role="status"></span><button type="button" class="btn" data-cancel>Cancel</button><button class="btn primary">${n ? 'Save changes' : 'Create note'}</button></div></form>`,
      { cls: 'editor', label: n ? 'Edit note' : 'New note' });

    const form = d.querySelector('form'), q = s => d.querySelector(s);
    const snapshot = () => JSON.stringify([...new FormData(form), tags, [...related]]);

    const drawTags = () => { q('.tag-list').innerHTML = tags.map((t, i) => `<button type="button" class="tag" data-untag="${i}" aria-label="Remove tag ${esc(t)}">#${esc(t)} ×</button>`).join(''); };
    const addTag = () => {
      const input = q('#f-tag');
      input.value.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean).forEach(t => {
        if (tags.length < 20 && !tags.some(x => x.toLowerCase() === t.toLowerCase())) tags.push(t.slice(0, 30));
      });
      input.value = ''; drawTags();
    };
    const drawRelated = () => {
      const term = q('[data-rel-search]').value.toLowerCase();
      const list = S.data.notes.filter(o => o.id !== id && o.title.toLowerCase().includes(term))
        .sort((a, b) => related.has(b.id) - related.has(a.id) || a.title.localeCompare(b.title)).slice(0, 60);
      q('.checks').innerHTML = list.map(o => `<label><input type="checkbox" value="${esc(o.id)}"${related.has(o.id) ? ' checked' : ''}> ${esc(o.title)}</label>`).join('') || '<p class="muted small">No matching notes.</p>';
    };
    drawTags(); drawRelated();
    const initial = snapshot();
    const isDirty = () => snapshot() !== initial || q('#f-tag').value.trim() !== '';
    const showDirty = () => { q('.dirty').textContent = isDirty() ? 'Unsaved changes' : ''; };
    const warn = e => { if (isDirty()) { e.preventDefault(); e.returnValue = ''; } };
    addEventListener('beforeunload', warn);
    d.addEventListener('close', () => removeEventListener('beforeunload', warn));
    ['input', 'change', 'click', 'keyup'].forEach(type => d.addEventListener(type, showDirty));
    d.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'Enter')) { e.preventDefault(); form.requestSubmit(); }
    });

    async function cancel() {
      if (isDirty() && !await MM.ui.confirm('Discard your unsaved changes?', 'Discard')) return;
      d.close();
    }
    d.addEventListener('cancel', e => { e.preventDefault(); cancel(); });
    // Handle Escape on keydown too: browsers may skip "cancel" on a repeated press.
    d.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); cancel(); } });
    d.addEventListener('click', e => {
      if (e.target.closest('[data-cancel]')) cancel();
      else if (e.target.closest('[data-add-tag]')) addTag();
      else if (e.target.closest('[data-untag]')) { tags.splice(+e.target.closest('[data-untag]').dataset.untag, 1); drawTags(); }
      else if (e.target.closest('[data-preview]')) {
        const b = e.target.closest('[data-preview]'), show = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', show); b.textContent = show ? 'Write' : 'Preview';
        q('.preview').innerHTML = MM.ui.markdown(q('textarea').value) || '<p class="muted">Nothing to preview.</p>';
        q('.preview').hidden = !show; q('textarea').hidden = show;
      }
    });
    q('#f-tag').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } });
    q('[data-rel-search]').addEventListener('input', drawRelated);
    q('[data-rel-search]').addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
    q('.checks').addEventListener('change', e => { e.target.checked ? related.add(e.target.value) : related.delete(e.target.value); });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      addTag();
      const f = Object.fromEntries(new FormData(form));
      const title = f.title.trim();
      if (!title) {
        const err = q('.error'); err.hidden = false; err.textContent = 'A title is required.';
        q('[name=title]').setAttribute('aria-invalid', 'true'); q('[name=title]').focus();
        return;
      }
      // Another tab (or an undo) may have changed this note while the editor was open.
      let target = n && MM.store.note(n.id);
      if (n && !target && !await MM.ui.confirm('This note was deleted while you were editing. Save your version as a new note?', 'Save as new', 'Note no longer exists')) return;
      if (target && target.updatedAt !== openedAt && !await MM.ui.confirm('This note changed while you were editing. Replace it with your version?', 'Replace', 'Edit conflict')) return;
      target = n && MM.store.note(n.id);
      const now = Date.now(), noteId = target ? n.id : MM.ui.uid('n');
      const fields = { title, description: f.description.trim(), content: f.content, category: f.category.trim(), tags,
        importance: +f.importance, status: f.status, color: f.color, collectionId: f.collectionId };
      let pos = at;
      if (n && !target) pos = { x: n.x, y: n.y };
      if (!n && !pos) {
        // Place near the view centre, spiralling outward until the spot is free.
        const [cx, cy] = MM.network.viewCenter();
        for (let k = 0; k < 400; k++) {
          const x = cx + Math.cos(k * 2.4) * 22 * Math.sqrt(k), y = cy + Math.sin(k * 2.4) * 22 * Math.sqrt(k);
          pos = { x: Math.round(x), y: Math.round(y) };
          if (!S.data.notes.some(o => Math.hypot(o.x - x, o.y - y) < 110)) break;
        }
      }
      MM.store.commit(data => {
        if (target) {
          if (Object.keys(fields).some(k => JSON.stringify(target[k]) !== JSON.stringify(fields[k])))
            Object.assign(target, fields, { updatedAt: now, demo: false });
        } else data.notes.push({ id: noteId, ...fields, ...pos, createdAt: now, updatedAt: now });
        // Apply only the links you added or removed here, keeping any made elsewhere.
        const removed = new Set([...before].filter(x => !related.has(x)));
        data.connections = data.connections.filter(c => !((c.a === noteId && removed.has(c.b)) || (c.b === noteId && removed.has(c.a))));
        const have = new Set(data.connections.flatMap(c => c.a === noteId ? [c.b] : c.b === noteId ? [c.a] : []));
        const exists = new Set(data.notes.map(x => x.id));
        related.forEach(r => { if (!have.has(r) && exists.has(r) && (!target || !before.has(r))) data.connections.push({ id: MM.ui.uid('e'), a: noteId, b: r, createdAt: now }); });
      });
      d.close();
      MM.ui.toast(n ? 'Changes saved' : 'Note created', 'success');
      if (!n) {
        if (fields.collectionId !== S.prefs.collection && S.prefs.collection !== 'all') MM.app.setCollection('all');
        MM.app.openNote(noteId);
      }
    });
  }

  MM.actions['new-note'] = () => open();
  return { open };
})();
