/* MINDMESH — keyboard shortcuts and help panel */
'use strict';

MM.shortcuts = (() => {
  const S = MM.state;
  const LIST = [['Ctrl/Cmd + K', 'Global search'], ['N', 'Create note'], ['F', 'Focus selected node'], ['Esc', 'Close active panel'],
    ['Ctrl/Cmd + Z', 'Undo'], ['Ctrl/Cmd + Shift + Z', 'Redo'], ['+', 'Zoom in'], ['-', 'Zoom out'], ['0', 'Fit network to screen'],
    ['Arrow keys', 'Move between nodes (canvas focused)'], ['Shift + Arrows', 'Pan the canvas'], ['Enter', 'Open selected node details'], ['Shift + drag', 'Connect two nodes'], ['?', 'This help panel']];

  function help() {
    MM.ui.dialog(`<div class="row between"><h2>Keyboard shortcuts</h2><button class="icon-btn" data-close aria-label="Close" autofocus>${MM.ui.icon('close')}</button></div>
      <ul class="plain">${LIST.map(([k, v]) => `<li><span>${v}</span><kbd>${k}</kbd></li>`).join('')}</ul>`, { cls: 'small', label: 'Keyboard shortcuts' });
  }

  function onKey(e) {
    const typing = e.target.closest('input, textarea, select, [contenteditable="true"]');
    const modal = document.querySelector('dialog[open]');
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (mod && key === 'k') { e.preventDefault(); if (!modal) MM.search.open(); return; }
    if (modal) return; // dialogs handle their own Escape
    if (e.key === 'Escape') {
      if (MM.network.cancelLink()) return;
      if (MM.app.closeSidebar()) return;
      if (S.focus) return MM.app.exitFocus();
      if (S.selected) return MM.app.select(null);
      if (S.view !== 'universe') return MM.app.go('universe');
      return;
    }
    if (typing && typing.type !== 'checkbox') return;
    if (mod && key === 'z') { e.preventDefault(); e.shiftKey ? MM.store.redo() : MM.store.undo(); return; }
    if (mod || e.altKey) return;
    if (key === 'n') { e.preventDefault(); MM.editor.open(); }
    else if (key === 'f') { e.preventDefault(); MM.app.focus(S.selected); }
    else if (e.key === '?') help();
    else if (S.view === 'universe' && (e.key === '+' || e.key === '=')) MM.network.zoomAt(1.25);
    else if (S.view === 'universe' && e.key === '-') MM.network.zoomAt(0.8);
    else if (S.view === 'universe' && e.key === '0') MM.network.fit();
  }

  MM.actions.help = help;
  return { init: () => document.addEventListener('keydown', onKey) };
})();
