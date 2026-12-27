/* MINDMESH — IndexedDB persistence with an explicit in-memory fallback */
'use strict';

MM.db = (() => {
  const NAME = 'mindmesh', VERSION = 1;
  const STORES = ['notes', 'connections', 'collections', 'paths'];
  let db = null, chain = Promise.resolve();
  const saved = Object.fromEntries(STORES.map(s => [s, new Map()]));
  let savedPrefs = '';
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('mindmesh') : null;

  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

  function open() {
    return new Promise((resolve, reject) => {
      const r = indexedDB.open(NAME, VERSION);
      const timer = setTimeout(() => reject(new Error('IndexedDB did not respond')), 5000);
      r.onupgradeneeded = () => {
        // Versioned schema: add new "if (oldVersion < n)" blocks for future upgrades.
        const d = r.result;
        STORES.forEach(s => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); });
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
      };
      r.onsuccess = () => {
        clearTimeout(timer);
        const d = r.result;
        d.onversionchange = () => { d.close(); db = null; };
        resolve(d);
      };
      r.onerror = () => { clearTimeout(timer); reject(r.error); };
      r.onblocked = () => { clearTimeout(timer); reject(new Error('Close other MINDMESH tabs and reload')); };
    });
  }

  /* Returns {data, prefs}, or null when persistent storage cannot be used. */
  async function load() {
    try {
      if (!db) db = await open();
      const tx = db.transaction([...STORES, 'meta']);
      const lists = await Promise.all(STORES.map(s => req(tx.objectStore(s).getAll())));
      const prefs = await req(tx.objectStore('meta').get('prefs'));
      const data = {};
      STORES.forEach((s, i) => {
        data[s] = lists[i].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        saved[s] = new Map(data[s].map(x => [x.id, JSON.stringify(x)]));
      });
      savedPrefs = JSON.stringify(prefs || {});
      return { data, prefs: prefs || {} };
    } catch (err) {
      console.warn('MINDMESH storage unavailable:', err);
      db = null;
      return null;
    }
  }

  /* Writes only the records that changed since the last successful save. */
  function save(data, prefs) {
    chain = chain.then(() => new Promise((resolve, reject) => {
      if (!db) return reject(new Error('Storage unavailable'));
      const tx = db.transaction([...STORES, 'meta'], 'readwrite');
      const next = {};
      let changed = 0;
      for (const s of STORES) {
        const store = tx.objectStore(s);
        next[s] = new Map();
        for (const item of data[s]) {
          const json = JSON.stringify(item);
          next[s].set(item.id, json);
          if (saved[s].get(item.id) !== json) { store.put(item); changed++; }
        }
        for (const id of saved[s].keys()) if (!next[s].has(id)) { store.delete(id); changed++; }
      }
      const prefsJson = JSON.stringify(prefs);
      if (prefsJson !== savedPrefs) tx.objectStore('meta').put(prefs, 'prefs');
      tx.oncomplete = () => {
        STORES.forEach(s => { saved[s] = next[s]; });
        savedPrefs = prefsJson;
        if (changed && channel) channel.postMessage('saved');
        resolve();
      };
      tx.onerror = tx.onabort = () => reject(tx.error || new Error('Save failed'));
    }));
    const result = chain;
    chain = chain.catch(() => {});
    return result;
  }

  /* One rolling safety copy, taken before destructive operations. Kept in the
     existing "meta" store, so the database version and older data are untouched. */
  let memoryCopy = null;
  async function snapshot(label, data) {
    const copy = { at: Date.now(), label, data: JSON.parse(JSON.stringify(data)) };
    if (!db) { memoryCopy = copy; return; }
    await new Promise((resolve, reject) => {
      const tx = db.transaction('meta', 'readwrite');
      tx.objectStore('meta').put(copy, 'safety');
      tx.oncomplete = resolve;
      tx.onerror = tx.onabort = () => reject(tx.error || new Error('Backup failed'));
    });
  }
  const readSnapshot = async () => db ? (await req(db.transaction('meta').objectStore('meta').get('safety'))) || null : memoryCopy;

  const onExternalChange = fn => { if (channel) channel.onmessage = fn; };

  return { load, save, snapshot, readSnapshot, onExternalChange, STORES };
})();
