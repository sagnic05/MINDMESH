/* MINDMESH — central state, undo/redo history and debounced auto-save */
'use strict';

MM.DEFAULT_APPEARANCE = { theme: 'midnight', intensity: 'full', connectionAnim: true, particles: true, reducedMotion: false, labels: true, lowEffects: false };

MM.state = {
  data: { notes: [], connections: [], collections: [], paths: [] },
  prefs: { ...MM.DEFAULT_APPEARANCE, introSeen: false, initialized: false, dismissed: [], recentSearches: [], layoutView: 'grid', collection: 'all' },
  view: 'universe',
  selected: null,
  focus: null, // null | 'focus' | 'deep'
  persistent: true,
  depth: 2,   // hops shown in Deep Focus
  rev: 0      // increases on every data change; used to invalidate caches
};

MM.store = (() => {
  const S = MM.state;
  const listeners = [];
  let undoStack = [], redoStack = [], dirty = false, timer = null;

  let index = null, indexed = null;
  function note(id) {
    const list = S.data.notes;
    if (!index || indexed !== list || index.size !== list.length) { indexed = list; index = new Map(list.map(n => [n.id, n])); }
    return index.get(id);
  }
  const changed = () => { index = null; S.rev++; };
  const on = fn => listeners.push(fn);
  const emit = () => listeners.forEach(fn => fn());

  function status(kind) {
    S.saveKind = kind;
    const text = { saving: 'Saving…', saved: 'Saved', error: 'Save failed', memory: 'Not saving' }[kind];
    document.querySelectorAll('[data-save-status]').forEach(el => { el.textContent = text; el.dataset.kind = kind; });
  }

  async function flush() {
    clearTimeout(timer);
    if (!dirty) return;
    if (!S.persistent) { status('memory'); return; }
    dirty = false;
    try { await MM.db.save(S.data, S.prefs); if (!dirty) status('saved'); }
    catch (err) {
      console.warn(err); dirty = true; status('error');
      MM.ui.toast('Saving failed. Export a backup from Settings to protect your work.', 'error');
    }
  }
  function schedule() {
    dirty = true;
    if (!S.persistent) { status('memory'); return; }
    status('saving'); clearTimeout(timer); timer = setTimeout(flush, 350);
  }

  function afterChange() {
    changed();
    if (S.selected && !note(S.selected)) { S.selected = null; S.focus = null; }
    if (S.prefs.collection !== 'all' && !S.data.collections.some(c => c.id === S.prefs.collection)) S.prefs.collection = 'all';
    schedule(); emit();
  }

  /* Every data edit goes through commit() so it is undoable and saved. */
  function commit(mutate, { history = true } = {}) {
    const before = JSON.stringify(S.data);
    mutate(S.data);
    if (JSON.stringify(S.data) === before) return false;
    if (history) {
      undoStack.push(before); redoStack = [];
      // At most 50 steps and about 40 million characters, so large workspaces do not exhaust memory.
      let size = undoStack.reduce((sum, s) => sum + s.length, 0);
      while (undoStack.length > 1 && (undoStack.length > 50 || size > 4e7)) size -= undoStack.shift().length;
    }
    afterChange();
    return true;
  }
  function travel(from, to, word) {
    if (!from.length) { MM.ui.toast('Nothing to ' + word.toLowerCase()); return; }
    to.push(JSON.stringify(S.data));
    S.data = JSON.parse(from.pop());
    afterChange();
    MM.ui.toast(word + ' done');
  }
  const undo = () => travel(undoStack, redoStack, 'Undo');
  const redo = () => travel(redoStack, undoStack, 'Redo');
  const canUndo = () => undoStack.length > 0;
  const canRedo = () => redoStack.length > 0;

  function setPref(key, value) { S.prefs[key] = value; schedule(); }

  function replaceFromDisk(data, prefs) {
    // What this tab is looking at stays as it is; data and shared settings are refreshed.
    const { collection, layoutView } = S.prefs;
    S.data = data; Object.assign(S.prefs, prefs, { collection, layoutView }); changed();
    if (collection !== 'all' && !data.collections.some(c => c.id === collection)) S.prefs.collection = 'all';
    undoStack = []; redoStack = [];
    if (S.selected && !note(S.selected)) { S.selected = null; S.focus = null; }
    emit();
  }

  return { note, on, emit, commit, undo, redo, canUndo, canRedo, setPref, flush, schedule, replaceFromDisk, status };
})();
