# Changelog

## 2.0.0 — Definitive Knowledge OS Edition

Upgrades the first release in place. The database name, version and record format are unchanged, so existing notes and backups keep working.

### Data safety
- A safety copy of the workspace is saved before replace-import, overwrite-merge, clearing demo data and emptying the workspace. It can be restored or downloaded from Settings, even after a reload.
- Import preview now warns when a single-collection file is about to replace everything.
- Editor shows "Unsaved changes", warns before the tab closes, and reports a conflict if the note changed or was deleted elsewhere while you edited it.
- The editor applies only the links you changed, so links made meanwhile are kept.
- Another tab's changes no longer switch your current collection or layout, and pending edits are written before reloading.
- Fixed: a quick double Enter could create a duplicate record.
- Undo history is capped by size as well as step count.

### Knowledge universe
- Hover highlights a node's neighbourhood; selection draws its links outward and sends pulses along them.
- Deep Focus now shows 1 to 3 steps, with solid direct links and dashed indirect links.
- Labels are prioritised and no longer drawn on top of each other.
- Creation and removal transitions.
- Auto-arrange runs in small slices and removes node overlap.

### Performance
- Node sprites, batched connection drawing, indexed lookups and cached suggestions.
- Low-effects mode in Settings.
- All Notes renders 120 cards at a time.

### Discover and analytics
- Suggested next steps, bridges between categories, underexplored categories, learning-path progress and an Inspect button. Each list states its rule.
- Cluster summaries, isolated notes, learning-path completion and a recent-activity list.

### Interface
- Tooltips on icon buttons, Connect button in the inspector, save status in the inspector, Ctrl/Cmd + S or Enter to save in the editor.
- The intro ends by expanding into the workspace and finishes in under 4 seconds.
- Page animations play only when you change views.

## 1.0.0
- First release.
