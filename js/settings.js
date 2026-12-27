/* MINDMESH — settings, themes and workspace management */
'use strict';

MM.settings = (() => {
  const S = MM.state, { icon } = MM.ui;
  const THEMES = { midnight: 'Midnight Neural', electric: 'Electric Blue', violet: 'Cosmic Violet', light: 'Light Intelligence' };

  function apply() {
    const root = document.documentElement;
    root.dataset.theme = THEMES[S.prefs.theme] ? S.prefs.theme : 'midnight';
    root.dataset.motion = MM.network.motion() ? S.prefs.intensity : 'off';
    MM.network.readTheme();
  }
  function set(key, value) { MM.store.setPref(key, value); apply(); }

  function restore(a) {
    const ok = { theme: v => !!THEMES[v], intensity: v => ['full', 'low', 'off'].includes(v) };
    for (const k of Object.keys(MM.DEFAULT_APPEARANCE))
      if (ok[k] ? ok[k](a[k]) : typeof a[k] === 'boolean') MM.store.setPref(k, a[k]);
    apply();
  }

  function render(root) {
    const toggle = (key, label, hint) => `<label class="toggle"><span>${label}<small>${hint}</small></span><input type="checkbox" role="switch" data-change="pref" data-key="${key}"${S.prefs[key] ? ' checked' : ''}></label>`;
    root.innerHTML = `<header class="page-head"><h1>Settings</h1><p class="muted">Stored on this device only.</p></header>
      <div class="dash">
        <section class="panel"><h2>Theme</h2><div class="themes">${Object.entries(THEMES).map(([k, v]) => `<button class="theme-btn t-${k}" data-action="theme" data-id="${k}" aria-pressed="${S.prefs.theme === k}"><i></i>${v}</button>`).join('')}</div></section>
        <section class="panel"><h2>Motion and display</h2>
          <label class="field">Animation intensity<select data-change="pref" data-key="intensity">${[['full', 'Full'], ['low', 'Subtle'], ['off', 'Off']].map(([v, l]) => `<option value="${v}"${S.prefs.intensity === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
          ${toggle('connectionAnim', 'Connection animation', 'Energy pulses along links')}
          ${toggle('particles', 'Particle background', 'Floating particles on the canvas')}
          ${toggle('reducedMotion', 'Reduced motion', 'Your system preference is also respected')}
          ${toggle('labels', 'Network labels', 'Titles under nodes')}
          ${toggle('lowEffects', 'Low-effects mode', 'No particles, pulses or glows; lower canvas resolution')}
          <div class="row wrap"><button class="btn" data-action="reset-appearance">Reset appearance</button><button class="btn" data-action="replay-intro">Replay intro</button><button class="btn" data-action="help">${icon('help')}Keyboard shortcuts</button></div></section>
        <section class="panel"><h2>Backup</h2><p class="muted">Export regularly. Clearing browser data erases your workspace.</p>
          <div class="row wrap"><button class="btn primary" data-action="export-all">${icon('download')}Export JSON</button><button class="btn" data-action="import">${icon('upload')}Import JSON</button></div>
          <p class="muted small">A safety copy is kept from just before the last destructive operation.</p>
          <div class="row wrap"><button class="btn sm" data-action="restore-safety">Restore safety backup</button><button class="btn sm" data-action="download-safety">Download it</button></div></section>
        <section class="panel"><h2>Workspace</h2><p class="muted">Demo notes are labelled. Loading them never overwrites your records.</p>
          <div class="row wrap"><button class="btn" data-action="load-demo">Load Demo Workspace</button><button class="btn" data-action="clear-demo">Clear Demo Data</button><button class="btn danger" data-action="empty-workspace">Create Empty Workspace</button></div></section>
      </div>`;
  }

  Object.assign(MM.actions, {
    'theme': el => { set('theme', el.dataset.id); MM.app.render(); },
    'pref': el => set(el.dataset.key, el.type === 'checkbox' ? el.checked : el.value),
    'reset-appearance': () => { restore(MM.DEFAULT_APPEARANCE); MM.app.render(); MM.ui.toast('Appearance reset'); },
    'replay-intro': () => MM.app.intro(true),
    'load-demo': () => {
      const added = MM.demo.load();
      MM.ui.toast(added ? 'Demo workspace loaded' : 'Demo content is already present');
      if (added) MM.app.go('universe'), MM.network.fit();
    },
    'clear-demo': async () => {
      if (!await MM.ui.confirm('Remove untouched demo content? Demo notes you edited are kept.', 'Remove demo data')) return;
      if (!S.data.notes.some(n => n.demo)) return MM.ui.toast('There is no demo data to remove');
      if (!await MM.io.safety('Before clearing demo data')) return;
      MM.ui.toast(MM.demo.clear() ? 'Demo data removed' : 'There is no demo data to remove');
    },
    'empty-workspace': async () => {
      if (!await MM.ui.confirm('This removes every note, connection, collection and path, including your own. Export a backup first if unsure.', 'Erase and start empty')) return;
      if (!await MM.io.safety('Before emptying the workspace')) return;
      MM.store.commit(d => { for (const s of MM.db.STORES) d[s] = []; });
      MM.app.go('universe');
      MM.ui.toast('Empty workspace ready. Undo is available until you reload.');
    }
  });

  return { apply, render, restore };
})();
