# QA report — MINDMESH 2.0.0

Date: 27 December 2026. Environment: headless Chromium (Playwright) on a 2-core Linux cloud container with software rendering. This is not the target laptop.

## Passed

`tests/regression.py`: 92 of 92 checks, with no page errors or console errors or warnings. The app was served from a subdirectory.

- startup shown
- startup ends
- first launch demo
- intro remembered
- empty title rejected
- create
- safe render
- edit
- duplicate
- delete
- undo
- redo
- drag
- connect by drag
- disconnect
- zoom
- pan
- search results
- search opens
- focus
- deep focus
- exit focus
- path progress
- path reorder
- new path
- analytics live
- suggestion connect
- surprise
- library search
- filter
- reader closes
- collection create+switch
- collection switch
- refresh persistence
- theme persists
- export
- empty workspace
- empty persists
- import merge
- import replace
- invalid import 0
- invalid import 1
- invalid import 2
- clear demo keeps own
- load demo keeps own
- replay intro
- skip
- help
- 140 nodes responsive
- reduced motion skips intro
- mobile no overflow
- pinch zoom
- tap select
- mobile nav
- no-IDB fallback warns
- intro under 4.2 s including fade
- deep focus reaches second hop 5 -> 11
- deep focus depth control
- inspector connect button
- unsaved marker
- discard is confirmed
- cancelled discard keeps text
- edit conflict is reported
- double Enter creates one note
- reload straight after saving keeps note
- safety backup restores after reload
- collection file warns before replace
- rejects truncated file
- rejects binary file
- rejects newer file
- imported markup never executes
- other tab changes arrive
- other tab does not switch my collection
- both tabs keep both notes
- arrow keys select a node
- arrow keys move between nodes
- low-effects persists and caps resolution
- arrange leaves no overlapping nodes
- survives browser restart
- tablet has no horizontal overflow
- tablet notes fits
- tablet paths fits
- tablet discover fits
- tablet analytics fits
- tablet settings fits
- phone notes fits
- phone paths fits
- phone discover fits
- phone analytics fits
- phone settings fits
- touch pan
- touch drag node

One-off upgrade check (run during release, not part of the script): data created with the 1.0.0 code, including a custom note, connection, path progress, theme and dismissed suggestions, was identical after replacing the files with 2.0.0 at the same address. A 1.0.0 JSON backup also imported with all content intact; the only difference was that records without a `demo` field gained `demo: false`.

## Failed

No checks fail in this release.

Found and fixed during this cycle: a double Enter could create a duplicate note (also present in 1.0.0), and an early version of the new renderer panned a 1,000-note graph at about 11 fps.

## Performance

Synthetic notes with about 1.2 connections per note, 1440×900, graph fitted to screen while panning. Figures from the final run; "1.0.0" is the previous release measured the same way.

| Measure | 50 | 250 | 1,000 |
|---|---|---|---|
| Panning, frames per second (1.0.0) | 60 | 60 | 29 |
| Panning, frames per second (2.0.0) | 60 | 49 (39–49 over four runs) | 53 (49–56) |
| 95th percentile frame time | 20 ms | 28 ms | 28 ms |
| Open Discover | 18 ms | 69 ms | 52 ms (1.0.0: 749 ms) |
| Open Analytics | 18 ms | 12 ms | 19 ms |
| Open All Notes | 13 ms | 22 ms | 26 ms (1.0.0: 123 ms) |
| Auto-arrange, total | 22 ms | 194 ms | 871 ms (1.0.0: 367 ms) |
| Auto-arrange, longest freeze | 37 ms | 50 ms | 98 ms (1.0.0: 415 ms) |

Trade-offs: at 250 notes panning is slower than 1.0.0, mainly on this software renderer. Auto-arrange takes longer in total at 1,000 notes because it now yields to the page and removes overlap.

## Unverified

- Frame rate, memory use and heat on an 8 GB laptop or any device with a GPU.
- Long-session memory leaks (no extended soak test).
- Firefox, Safari and iOS.
- Real phones and tablets (touch was emulated).
- A live GitHub Pages deployment (subdirectory serving was tested locally).
- Screen readers, and a measured contrast audit.
- Storage quota exhaustion during a save.

## Known limitations

- No service worker: a hosted copy needs a connection to reload.
- A 1,000-note graph is dense; labels and pulses are deliberately reduced.
- Simultaneous edits to one note in two tabs: the later save wins.
- One rolling safety copy, stored in the same browser storage as the workspace.
