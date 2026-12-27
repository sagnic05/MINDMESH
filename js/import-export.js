/* MINDMESH — JSON backup, validated import, collection export */
'use strict';

MM.io = (() => {
  const S = MM.state, { esc } = MM.ui;
  const LIMIT = 15 * 1024 * 1024;
  const envelope = (data, extra = {}) => JSON.stringify({ app: 'mindmesh', version: 1, exportedAt: new Date().toISOString(), ...extra, data }, null, 2);
  const stamp = () => new Date().toISOString().slice(0, 10);

  function exportAll() {
    const { theme, intensity, connectionAnim, particles, reducedMotion, labels } = S.prefs;
    MM.ui.download(`mindmesh-backup-${stamp()}.json`, envelope(S.data, { scope: 'workspace', appearance: { theme, intensity, connectionAnim, particles, reducedMotion, labels } }));
    MM.ui.toast('Workspace backup downloaded', 'success');
  }
  function exportCollection(id) {
    const c = S.data.collections.find(x => x.id === id);
    if (!c) return;
    const notes = S.data.notes.filter(n => n.collectionId === id), ids = new Set(notes.map(n => n.id));
    MM.ui.download(`mindmesh-${c.name}-${stamp()}.json`, envelope({ notes, collections: [c], paths: [],
      connections: S.data.connections.filter(e => ids.has(e.a) && ids.has(e.b)) }, { scope: 'collection' }));
  }

  /* Every field is type-checked and rebuilt; unknown properties are dropped. */
  function validate(text) {
    let raw;
    try { raw = JSON.parse(text); } catch { throw new Error('This file is not valid JSON.'); }
    if (!raw || raw.app !== 'mindmesh' || !raw.data || !Array.isArray(raw.data.notes)) throw new Error('This is not a MINDMESH backup.');
    if (raw.version > 1) throw new Error('This backup was made by a newer version of MINDMESH.');
    const str = (v, max, d = '') => typeof v === 'string' ? v.slice(0, max) : d;
    const num = (v, d) => Number.isFinite(v) && Math.abs(v) < 1e14 ? v : d;
    const idOk = v => typeof v === 'string' && /^[\w-]{1,80}$/.test(v);
    const color = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
    const now = Date.now();
    let skipped = 0, duplicates = 0;
    const list = (arr, fn) => {
      const seen = new Set(), out = [];
      for (const x of Array.isArray(arr) ? arr : []) {
        const item = x && typeof x === 'object' && idOk(x.id) ? fn(x) : null;
        if (!item) { skipped++; continue; }
        if (seen.has(item.id)) { duplicates++; continue; }
        seen.add(item.id); out.push(item);
      }
      return out;
    };
    const notes = list(raw.data.notes, x => str(x.title, 120).trim() ? {
      id: x.id, title: str(x.title, 120).trim(), description: str(x.description, 300), content: str(x.content, 50000), category: str(x.category, 60),
      tags: [...new Set((Array.isArray(x.tags) ? x.tags : []).filter(t => typeof t === 'string' && t.trim()).map(t => t.trim().slice(0, 30)))].slice(0, 20),
      importance: [1, 2, 3].includes(x.importance) ? x.importance : 1, status: MM.STATUSES.includes(x.status) ? x.status : 'Not Started',
      color: color(x.color, ''), x: num(x.x, Math.random() * 600 - 300), y: num(x.y, Math.random() * 600 - 300),
      collectionId: idOk(x.collectionId) ? x.collectionId : '', createdAt: num(x.createdAt, now), updatedAt: num(x.updatedAt, now), demo: x.demo === true } : null);
    const connections = list(raw.data.connections, x => idOk(x.a) && idOk(x.b) && x.a !== x.b ? { id: x.id, a: x.a, b: x.b, createdAt: num(x.createdAt, now), demo: x.demo === true } : null);
    const collections = list(raw.data.collections, x => str(x.name, 60).trim() ? { id: x.id, name: str(x.name, 60).trim(), description: str(x.description, 200),
      color: color(x.color, '#38d6ff'), icon: ['code', 'atom', 'book', 'bulb', 'database', 'star'].includes(x.icon) ? x.icon : 'book', createdAt: num(x.createdAt, now), demo: x.demo === true } : null);
    const paths = list(raw.data.paths, x => str(x.name, 80).trim() ? { id: x.id, name: str(x.name, 80).trim(), description: str(x.description, 200),
      items: (Array.isArray(x.items) ? x.items : []).filter(i => i && idOk(i.noteId)).map(i => ({ noteId: i.noteId, done: i.done === true })),
      lastAt: num(x.lastAt, 0), createdAt: num(x.createdAt, now), demo: x.demo === true } : null);
    return { data: { notes, connections, collections, paths }, skipped, duplicates, appearance: raw.appearance, scope: raw.scope };
  }

  /* Drops references to records that do not exist, and repeated links. */
  function tidy(data) {
    const ids = new Set(data.notes.map(n => n.id)), cols = new Set(data.collections.map(c => c.id)), pairs = new Set();
    data.notes.forEach(n => { if (n.collectionId && !cols.has(n.collectionId)) n.collectionId = ''; });
    data.connections = data.connections.filter(c => {
      const k = [c.a, c.b].sort().join('|');
      if (!ids.has(c.a) || !ids.has(c.b) || pairs.has(k)) return false;
      pairs.add(k); return true;
    });
    data.paths.forEach(p => { const seen = new Set(); p.items = p.items.filter(i => ids.has(i.noteId) && !seen.has(i.noteId) && seen.add(i.noteId)); });
  }

  function apply(incoming, mode, overwrite) {
    MM.store.commit(data => {
      for (const s of MM.db.STORES) {
        const copy = JSON.parse(JSON.stringify(incoming.data[s]));
        if (mode === 'replace') { data[s] = copy; continue; }
        const at = new Map(data[s].map((x, i) => [x.id, i]));
        for (const item of copy) {
          if (!at.has(item.id)) data[s].push(item);
          else if (overwrite) data[s][at.get(item.id)] = item;
        }
      }
      tidy(data);
    });
  }

  function preview(incoming) {
    const clash = MM.db.STORES.reduce((sum, s) => { const have = new Set(S.data[s].map(x => x.id)); return sum + incoming.data[s].filter(x => have.has(x.id)).length; }, 0);
    const d = MM.ui.dialog(`<h2>Import preview</h2>
      ${incoming.scope === 'collection' ? '<p class="error">This file holds a single collection. “Replace everything” would remove all your other notes; “Merge” is usually what you want.</p>' : ''}
      <p class="muted small">Merge adds what is missing. Replace swaps your whole workspace for this file. A safety backup is taken before anything is overwritten.</p>
      <ul class="plain">${MM.db.STORES.map(s => `<li><span>${s[0].toUpperCase() + s.slice(1)}</span><strong>${incoming.data[s].length}</strong></li>`).join('')}
      <li><span>IDs already in your workspace</span><strong>${clash}</strong></li><li><span>Duplicate IDs inside the file (ignored)</span><strong>${incoming.duplicates}</strong></li><li><span>Invalid records (ignored)</span><strong>${incoming.skipped}</strong></li></ul>
      <label class="check"><input type="checkbox" id="overwrite"> When merging, use the file’s version for matching IDs (otherwise yours is kept)</label>
      <div class="row end wrap"><button class="btn" data-close>Cancel</button><button class="btn danger" data-mode="replace">Replace everything</button><button class="btn primary" data-mode="merge">Merge</button></div>`, { label: 'Import preview' });
    d.addEventListener('click', async e => {
      const mode = e.target.closest('[data-mode]')?.dataset.mode;
      if (!mode) return;
      const overwrite = d.querySelector('#overwrite').checked;
      if (mode === 'replace' && !await MM.ui.confirm('Replace your entire workspace with this file? Consider exporting a backup first.', 'Replace')) return;
      d.close();
      if ((mode === 'replace' || overwrite) && !await safety('Before import')) return;
      apply(incoming, mode, overwrite);
      const a = incoming.appearance;
      if (mode === 'replace' && a) MM.settings.restore(a);
      MM.app.setCollection('all');
      MM.network.fit();
      MM.ui.toast('Import complete', 'success');
    });
  }

  /* Resolves true when it is safe to carry on with a destructive operation. */
  async function safety(label) {
    if (!S.data.notes.length && !S.data.paths.length && !S.data.collections.length) return true; // keep the previous backup
    try { await MM.db.snapshot(label, S.data); return true; }
    catch { return MM.ui.confirm('A safety backup could not be saved. Export a backup first if you are unsure. Continue anyway?', 'Continue', 'No safety backup'); }
  }
  async function restoreSafety() {
    const copy = await MM.db.readSnapshot().catch(() => null);
    if (!copy) return MM.ui.toast('There is no safety backup yet');
    if (!await MM.ui.confirm(`Restore the workspace from ${new Date(copy.at).toLocaleString()} (${copy.label.toLowerCase()}, ${copy.data.notes.length} notes)? Your current workspace is replaced; Undo brings it back until you reload.`, 'Restore', 'Restore safety backup')) return;
    const clean = validate(envelope(copy.data));
    apply(clean, 'replace');
    MM.ui.toast('Safety backup restored', 'success');
  }
  async function downloadSafety() {
    const copy = await MM.db.readSnapshot().catch(() => null);
    if (!copy) return MM.ui.toast('There is no safety backup yet');
    MM.ui.download(`mindmesh-safety-${stamp()}.json`, envelope(copy.data, { scope: 'workspace' }));
  }

  async function importFile(file) {
    try {
      if (file.size > LIMIT) throw new Error('This file is larger than 15 MB.');
      preview(validate(await file.text()));
    } catch (err) { MM.ui.toast('Import failed: ' + err.message, 'error'); }
  }

  Object.assign(MM.actions, {
    'restore-safety': restoreSafety,
    'download-safety': downloadSafety,
    'export-all': exportAll,
    'import': () => document.querySelector('#import-file').click()
  });

  return { exportAll, exportCollection, importFile, validate, safety };
})();
