<div align="center">

<img src="assets/logo.svg" width="120" alt="MINDMESH logo">

# M I N D M E S H

**Connect ideas. Build knowledge. Think visually.**

A visual knowledge operating system that runs entirely in your browser.<br>
No backend · No accounts · No API keys · No build step

</div>

---

## Overview

MINDMESH turns notes into nodes in an explorable universe. Connect concepts, follow learning paths, focus on one idea and its neighbours, and watch your knowledge grow.

## Features

| | |
|---|---|
| **Knowledge Universe** | Canvas network with drag, pan, zoom, pinch, mini-map, auto-arrange and undo/redo |
| **Notes** | Markdown content, categories, tags, importance and learning status |
| **Suggested connections** | A local, rule-based engine (shared tags, category, title and content keywords). It is not AI, and it never connects anything without approval |
| **Focus and Deep Focus** | Focus dims everything but direct connections; Deep Focus shows 1 to 3 steps, direct and indirect styled differently |
| **Command palette** | Search notes and learning paths with Ctrl/Cmd + K |
| **Learning Paths** | Ordered topics, completion tracking and a next recommendation |
| **Discover and Analytics** | Hubs, isolated ideas, growth and progress, all computed from your data |
| **Backup** | Validated JSON import/export, Markdown export per note, automatic safety copy before destructive actions |
| **Appearance** | Four themes, animation intensity, reduced motion and low-effects mode |

## Screenshots

![Knowledge Universe](assets/screenshots/universe.png)
![Note inspector](assets/screenshots/inspector.png)
![Analytics](assets/screenshots/analytics.png)

## Technology

HTML5, CSS3 (custom properties), vanilla JavaScript, Canvas 2D, inline SVG and IndexedDB. There are no dependencies.

## Architecture

```
user input ─► actions ─► MM.store.commit() ─► state ─► render (views + canvas)
                                  │
                                  └─► debounced, changed-records-only save ─► IndexedDB
```

- Every data edit goes through `commit()`, which records undo history and schedules a save.
- The canvas loop sleeps when nothing moves and pauses when the tab is hidden.
- Classic scripts share one `MM` namespace, so there is nothing to compile.

## Folder structure

```
MINDMESH/
├── index.html
├── css/     reset · variables · layout · components · network · animations · responsive
├── js/      app · ui · database · state · network · nodes · connections · editor · search
│            collections · learning · analytics · discovery · import-export · settings
│            demo-data · shortcuts
├── assets/  logo.svg · favicon.svg · screenshots/
├── tests/   regression.py
├── README.md · CHANGELOG.md · QA_REPORT.md
├── LICENSE
└── .gitignore
```

## Run locally

1. Open the `MINDMESH` folder in VS Code.
2. Open a terminal (**Terminal → New Terminal**) and run:
   ```bash
   python -m http.server 8000
   ```
   On Windows, use `py -m http.server 8000` if `python` is not found.
3. Visit <http://localhost:8000>.

Alternatively, install the free **Live Server** extension and choose **Open with Live Server** on `index.html`.

## Run the tests

```bash
pip install playwright
playwright install chromium
python tests/regression.py
```

Testing is optional and only needed for development. The app itself has no dependencies. Results for this release are in [QA_REPORT.md](QA_REPORT.md).

## Updating from the first release

Replace the files at the **same address** and your notes stay where they are. Exporting a JSON backup first is still a good habit.

## Deploy to GitHub Pages

1. Create a repository and push the contents of this folder to the `main` branch.
2. Go to **Settings → Pages**.
3. Choose **Deploy from a branch**, then `main` and `/ (root)`, and save.

All paths are relative, so a repository subdirectory works.

## Keyboard shortcuts

| Keys | Action |
|---|---|
| Ctrl/Cmd + K | Global search |
| N | New note |
| F | Focus selected node |
| Esc | Close the active panel |
| Ctrl/Cmd + Z, + Shift | Undo, redo |
| + / - / 0 | Zoom in, zoom out, fit |
| Arrows, Shift + Arrows | Move between nodes, pan (canvas focused) |
| Enter | Open selected node details |
| Shift + drag | Connect two nodes |
| Ctrl/Cmd + S or Enter | Save in the note editor |
| ? | Shortcut help |

## Data storage

Data lives in your browser's IndexedDB (database `mindmesh`, version 1). Each address has its own storage, so `localhost` and your GitHub Pages site do not share notes. Use **Settings → Export JSON** to move or back up a workspace. If storage is unavailable, the app warns you and runs in memory only.

## Privacy

Nothing you write leaves your device. There are no analytics, trackers or network services. External links in your notes open only when you click them.

## Limitations

- Offline: the app keeps working once loaded, but it has no service worker, so reloading a hosted copy needs a connection.
- Undo history lasts until the page is reloaded.
- Above 250 visible connections or 300 notes, background pulses and particle motion stop; the selected node's links still pulse.
- A 1,000-note network is navigable but dense; use collections, Focus or Deep Focus to read it.
- If two tabs edit the same note at the same moment, the later save wins.
- There is one safety copy, replaced by the next destructive action. It lives in the same browser storage, so it is not a substitute for exporting.

## Author

**Sagnic Bhattacharyya** · [github.com/sagnic05](https://github.com/sagnic05) · [Portfolio](https://sagnic05.github.io/sagnic_portfolio2.0/)

## License

[MIT](LICENSE)
