/* MINDMESH — connections and the local, rule-based suggestion engine (no AI) */
'use strict';

MM.links = (() => {
  const S = MM.state;
  const pair = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  const between = (a, b) => S.data.connections.find(c => pair(c.a, c.b) === pair(a, b));
  let cacheRev = -1, adj = new Map();
  function adjacency() {
    if (cacheRev !== S.rev) {
      cacheRev = S.rev; adj = new Map(S.data.notes.map(n => [n.id, []]));
      S.data.connections.forEach(c => { adj.get(c.a)?.push(c.b); adj.get(c.b)?.push(c.a); });
    }
    return adj;
  }
  const neighbors = id => [...(adjacency().get(id) || [])];
  const degrees = () => new Map([...adjacency()].map(([id, list]) => [id, list.length]));
  /* Breadth-first distance from one note, up to "depth" links away. */
  function hops(id, depth) {
    const seen = new Map([[id, 0]]);
    let front = [id];
    for (let d = 1; d <= depth; d++) {
      const next = [];
      front.forEach(x => (adjacency().get(x) || []).forEach(y => { if (!seen.has(y)) { seen.set(y, d); next.push(y); } }));
      front = next;
    }
    return seen;
  }

  function connect(a, b) {
    if (a === b || !MM.store.note(a) || !MM.store.note(b)) return false;
    if (between(a, b)) { MM.ui.toast('Those notes are already connected'); return false; }
    MM.network.spark(a, b);
    MM.store.commit(d => d.connections.push({ id: MM.ui.uid('e'), a, b, createdAt: Date.now() }));
    MM.ui.toast(`Connected ${MM.store.note(a).title} and ${MM.store.note(b).title}`, 'success');
    return true;
  }
  async function disconnect(a, b) {
    const c = between(a, b);
    if (!c) return;
    const ok = await MM.ui.confirm(`Remove the connection between “${MM.store.note(a).title}” and “${MM.store.note(b).title}”?`, 'Remove');
    if (!ok) return;
    MM.store.commit(d => { d.connections = d.connections.filter(x => x.id !== c.id); });
    MM.ui.toast('Connection removed');
  }

  const STOP = new Set('about after also and are because been before being between both but can could does each for from had has have how into its more most not one only other our out over should some such than that the their them then there these they this those through use used uses using very was way were what when where which while who why will with without would you your core idea per'.split(' '));
  const words = text => new Set((String(text).toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}+#]{2,}/gu) || []).filter(w => !STOP.has(w)));
  const cache = new Map();
  function profile(n) {
    const key = n.title + '\u0001' + n.description + '\u0001' + n.content;
    let p = cache.get(n.id);
    if (!p || p.key !== key) {
      p = { key, title: words(n.title), body: words(n.description + ' ' + n.content) };
      cache.set(n.id, p);
    }
    return p;
  }
  const shared = (a, b) => [...a].filter(x => b.has(x));
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  function score(a, b) {
    const pa = profile(a), pb = profile(b);
    const lower = new Set(b.tags.map(t => t.toLowerCase()));
    const tags = a.tags.filter(t => lower.has(t.toLowerCase()));
    const cat = !!a.category && a.category.toLowerCase() === b.category.toLowerCase();
    const title = shared(pa.title, pb.title);
    const body = shared(pa.body, pb.body);
    const value = tags.length * 2 + (cat ? 1 : 0) + title.length * 3 + Math.min(body.length, 6) * 0.5;
    const why = [];
    if (cat) why.push('shared category');
    if (tags.length) why.push(`${plural(tags.length, 'shared tag')} (${tags.slice(0, 3).join(', ')})`);
    if (title.length) why.push(`similar title words (${title.slice(0, 3).join(', ')})`);
    if (body.length) why.push(`${plural(body.length, 'shared keyword')} (${body.slice(0, 3).join(', ')})`);
    const reason = why.join(', ');
    return { value, reason: reason.charAt(0).toUpperCase() + reason.slice(1) + '.' };
  }

  /* In large workspaces only pairs sharing a tag or title word are compared. */
  function candidates(scope) {
    const buckets = new Map();
    scope.forEach((n, i) => {
      new Set([...n.tags.map(t => '#' + t.toLowerCase()), ...profile(n).title]).forEach(k => {
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(i);
      });
    });
    const pairs = new Set();
    for (const list of buckets.values()) {
      if (list.length > 80) continue; // too common to be informative
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) pairs.add(list[i] * 100000 + list[j]);
    }
    return [...pairs].map(k => [scope[Math.floor(k / 100000)], scope[k % 100000]]);
  }

  /* Suggestions for one note, or across a set of notes. Nothing is connected automatically. */
  let memo = { key: '', all: [] };
  function suggest(noteId, limit = 4, scope = S.data.notes) {
    const linked = new Set(S.data.connections.map(c => pair(c.a, c.b)));
    const dismissed = new Set(S.prefs.dismissed);
    const out = [];
    const test = (a, b) => {
      const key = pair(a.id, b.id);
      if (linked.has(key) || dismissed.has(key)) return;
      const s = score(a, b);
      if (s.value >= 4) out.push({ a, b, ...s });
    };
    if (noteId) {
      const a = MM.store.note(noteId);
      if (a) S.data.notes.forEach(b => { if (b.id !== a.id) test(a, b); });
      return out.sort((x, y) => y.value - x.value).slice(0, limit);
    }
    const key = [S.rev, S.prefs.dismissed.length, S.prefs.collection, scope.length].join();
    if (memo.key !== key) {
      if (scope.length > 300) candidates(scope).forEach(([a, b]) => test(a, b));
      else for (let i = 0; i < scope.length; i++) for (let j = i + 1; j < scope.length; j++) test(scope[i], scope[j]);
      memo = { key, all: out.sort((x, y) => y.value - x.value).slice(0, 200) };
    }
    return memo.all.slice(0, limit);
  }

  function dismiss(a, b) {
    MM.store.setPref('dismissed', [...S.prefs.dismissed, pair(a, b)]);
    MM.store.emit();
  }

  function card(s, fromId) {
    const e = MM.ui.esc;
    const names = fromId ? e(s.b.title) : `${e(s.a.title)} <span aria-label="and">↔</span> ${e(s.b.title)}`;
    return `<div class="suggestion"><strong>${names}</strong><small>${e(s.reason)}</small>
      <div class="row wrap">${fromId ? '' : `<button class="btn sm" data-action="open-note" data-id="${e(s.a.id)}">Inspect</button>`}<button class="btn sm primary" data-action="connect" data-a="${e(s.a.id)}" data-b="${e(s.b.id)}">Connect</button>
      <button class="btn sm" data-action="dismiss" data-a="${e(s.a.id)}" data-b="${e(s.b.id)}">Dismiss</button></div></div>`;
  }

  MM.actions.connect = el => connect(el.dataset.a, el.dataset.b);
  MM.actions.dismiss = el => dismiss(el.dataset.a, el.dataset.b);
  MM.actions['restore-dismissed'] = () => { MM.store.setPref('dismissed', []); MM.store.emit(); };
  MM.actions.disconnect = el => disconnect(el.dataset.a, el.dataset.b);

  return { between, neighbors, degrees, hops, connect, disconnect, suggest, card };
})();
