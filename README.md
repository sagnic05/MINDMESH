<div align="center">

<img src="assets/logo.svg" width="120" alt="MINDMESH Logo" />

# 🧠 MINDMESH

### Connect Ideas. Build Knowledge. Think Visually.

**A browser-powered visual knowledge operating system that transforms notes into an interconnected universe of ideas.**

[![Live Demo](https://img.shields.io/badge/🚀_LIVE_DEMO-Launch_MINDMESH-00D4FF?style=for-the-badge)](https://sagnic05.github.io/MINDMESH/)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github)](https://github.com/sagnic05/MINDMESH)
[![License](https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge)](LICENSE)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![IndexedDB](https://img.shields.io/badge/IndexedDB-Local_Storage-7C3AED?style=flat-square)
![Dependencies](https://img.shields.io/badge/Dependencies-Zero-00C853?style=flat-square)
![Backend](https://img.shields.io/badge/Backend-Not_Required-2563EB?style=flat-square)

---

**[🌐 Explore MINDMESH](https://sagnic05.github.io/MINDMESH/) · [📖 Documentation](#-features) · [⚙️ Installation](#-getting-started) · [⌨️ Shortcuts](#-keyboard-shortcuts)**

</div>

---

## 🌌 Overview

Traditional note-taking tools store information in isolated documents.

**MINDMESH transforms information into an interactive knowledge universe.**

Every note becomes a node. Every relationship becomes a connection. Together, they form a living visual network that makes knowledge easier to explore, organize and understand.

MINDMESH combines visual knowledge mapping, Markdown notes, learning paths, intelligent connection suggestions and local analytics into a single lightweight web application.

No accounts. No subscriptions. No API keys. No backend.

Just you and your knowledge.

---

## ✨ Features

### 🌐 01. Interactive Knowledge Universe

- Dynamic canvas-based knowledge network.
- Draggable and interactive knowledge nodes.
- Smooth zooming, panning and pinch navigation.
- Automatic network arrangement.
- Interactive mini-map.
- Manual connections between concepts.
- Undo and redo functionality.

### 📝 02. Smart Note Editor

- Markdown-supported note creation.
- Categories and customizable tags.
- Importance levels.
- Learning status tracking.
- Editable knowledge nodes.
- Automatic local persistence.

### 🔗 03. Suggested Connections

Discover relationships between ideas using a local, rule-based suggestion engine.

Connections are suggested through:

- Shared tags.
- Related categories.
- Title similarities.
- Content keywords.

All suggested connections require user approval. No external AI service is involved.

### 🎯 04. Focus & Deep Focus

Reduce visual complexity and concentrate on what matters.

- **Focus Mode:** Highlights a selected node and its direct connections.
- **Deep Focus:** Explores relationships across one to three connection levels.
- Distinguishes direct and indirect relationships.
- Dims unrelated nodes for better clarity.

### 🧭 05. Learning Paths

Transform scattered knowledge into structured learning journeys.

- Create ordered learning paths.
- Track topic completion.
- Monitor learning progress.
- Receive next-topic recommendations.
- Organize concepts into meaningful sequences.

### 🔍 06. Global Command Palette

Navigate your entire knowledge universe from one interface.

Press `Ctrl + K` or `Cmd + K` to search notes and learning paths instantly.

### 📊 07. Discovery & Analytics

Understand how your knowledge evolves.

- Knowledge hubs.
- Isolated ideas.
- Network growth.
- Learning progress.
- Connection patterns.
- Data-driven workspace insights.

### 🎨 08. Customizable Experience

- Four visual themes.
- Adjustable animation intensity.
- Reduced-motion support.
- Low-effects mode.
- Responsive interface.
- Performance-aware canvas rendering.

### 💾 09. Local Storage & Backup

- Persistent IndexedDB storage.
- JSON workspace import and export.
- Markdown export for individual notes.
- Automatic safety copies before destructive actions.
- Portable knowledge backups.
- No cloud account required.

---

## 🪐 How MINDMESH Works

```mermaid
flowchart TD
    A[Create a Knowledge Node] --> B[Write Notes & Add Tags]
    B --> C[Knowledge Universe]
    C --> D[Connect Related Ideas]
    C --> E[Discover Suggestions]
    C --> F[Focus & Deep Focus]
    D --> G[Learning Paths]
    E --> G
    F --> H[Knowledge Exploration]
    G --> I[Progress Tracking]
    H --> J[Workspace Analytics]
    I --> J
    J --> K[Growing Knowledge Universe]
```

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Visual design and responsive layouts |
| Vanilla JavaScript | Application logic |
| Canvas 2D | Interactive knowledge network |
| IndexedDB | Persistent local database |
| SVG | Icons and visual elements |
| Markdown | Note formatting |
| GitHub Pages | Static website hosting |

### Why Vanilla JavaScript?

MINDMESH is intentionally built without heavy frameworks or unnecessary dependencies.

- No npm installation.
- No compilation required.
- No build pipeline.
- No external API dependencies.
- Lightweight runtime.
- Easy deployment and customization.

---

## 🏗️ Application Architecture

```text
User Interaction
       │
       ▼
   Action Layer
       │
       ▼
 MM.store.commit()
       │
       ▼
  Application State
       │
       ├──────────► UI Rendering
       │
       ├──────────► Canvas Network
       │
       └──────────► IndexedDB
                    Local Persistence
```

### Architecture Highlights

- Centralized state management.
- Unified data mutation through `commit()`.
- Undo and redo history.
- Debounced database writes.
- Changed-records-only persistence.
- Canvas rendering that sleeps when idle.
- Rendering pauses when the browser tab is hidden.
- Shared `MM` JavaScript namespace.

---

## 📂 Project Structure

```text
MINDMESH/
│
├── index.html
│
├── assets/
│   ├── logo.svg
│   ├── favicon.svg
│   └── screenshots/
│
├── css/
│   ├── Reset
│   ├── Variables
│   ├── Layout
│   ├── Components
│   ├── Network
│   ├── Animations
│   └── Responsive
│
├── js/
│   ├── App
│   ├── UI
│   ├── Database
│   ├── State
│   ├── Network
│   ├── Nodes
│   ├── Connections
│   ├── Editor
│   ├── Search
│   ├── Collections
│   ├── Learning
│   ├── Analytics
│   ├── Discovery
│   ├── Import / Export
│   ├── Settings
│   ├── Demo Data
│   └── Shortcuts
│
├── tests/
│   └── regression.py
│
├── README.md
├── CHANGELOG.md
├── QA_REPORT.md
├── LICENSE
└── .gitignore
```

---

## 🚀 Getting Started

### Option 1 — Use the Live Website

No installation required.

### [🌐 Launch MINDMESH](https://sagnic05.github.io/MINDMESH/)

Open the website, create your first note or load the demo workspace to explore the knowledge universe.

### Option 2 — Run Locally

**Step 1: Clone the repository**

```bash
git clone https://github.com/sagnic05/MINDMESH.git
```

**Step 2: Enter the project directory**

```bash
cd MINDMESH
```

**Step 3: Open in VS Code**

```bash
code .
```

**Step 4: Start a local server**

```bash
python -m http.server 8000
```

For Windows users, if Python is not recognized:

```bash
py -m http.server 8000
```

**Step 5: Open in your browser**

```text
http://localhost:8000
```

Alternatively, use the free Live Server extension in VS Code.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl / Cmd + K` | Global search |
| `N` | Create a new note |
| `F` | Focus selected node |
| `Esc` | Close active panel |
| `Ctrl / Cmd + Z` | Undo |
| `Ctrl / Cmd + Shift + Z` | Redo |
| `+` | Zoom in |
| `-` | Zoom out |
| `0` | Fit network to view |
| `Arrow Keys` | Navigate between nodes |
| `Shift + Arrow Keys` | Pan canvas |
| `Enter` | Open selected node |
| `Shift + Drag` | Connect two nodes |
| `Ctrl / Cmd + S` | Save note |
| `?` | Open shortcut help |

---

## 🎓 Use Cases

| Audience | Application |
|---|---|
| Students | Visual study notes and exam preparation |
| Developers | Programming concepts and technical documentation |
| Researchers | Research mapping and relationship discovery |
| Educators | Structured learning journeys |
| Writers | Idea organization and creative planning |
| Learners | Personal knowledge management |
| Project Teams | Concept mapping and project planning |

---

## 🔐 Privacy & Data Ownership

MINDMESH follows a local-first architecture.

- Notes remain inside your browser.
- No registration or authentication.
- No external database.
- No tracking or analytics services.
- No API keys.
- No automatic cloud synchronization.
- External links open only when selected.

Workspace data is stored using IndexedDB.

**Important:** Browser storage is specific to each website origin. Local and GitHub Pages workspaces are separate. Export a JSON backup to transfer your workspace or protect your data.

---

## 🧪 Testing

The project includes a regression testing suite using Playwright.

Install the development testing tools:

```bash
pip install playwright
```

```bash
playwright install chromium
```

Run the tests:

```bash
python tests/regression.py
```

Testing is optional and is not required to run the application.

See [QA_REPORT.md](QA_REPORT.md) for release testing details.

---

## ⚡ Performance Optimization

MINDMESH is designed to remain lightweight even as the knowledge network grows.

- Hardware-accelerated canvas rendering.
- Idle-aware animation loop.
- Background-tab rendering suspension.
- Debounced database operations.
- Incremental persistence.
- Reduced-motion support.
- Low-effects mode.
- Adaptive visual effects for larger networks.

---

## 📋 Known Limitations

- Data is stored locally within the browser.
- Clearing browser storage may delete workspace data.
- Hosted offline reload requires an internet connection.
- Undo history resets when the page is reloaded.
- Simultaneous edits across multiple tabs may overwrite one another.
- Large knowledge networks can become visually dense.
- Background effects are reduced automatically for larger networks.

Regular JSON exports are recommended.

---

## 🌍 Deployment

MINDMESH is compatible with GitHub Pages.

### Deploy Your Own Instance

1. Fork this repository.
2. Open repository **Settings**.
3. Navigate to **Pages**.
4. Select **Deploy from a branch**.
5. Choose `main` and `/ (root)`.
6. Save and wait for deployment.

All application paths are relative, allowing deployment under a repository subdirectory.

---

## 🗺️ Future Roadmap

Potential future enhancements:

- [ ] Progressive Web App support.
- [ ] Full offline reload capability.
- [ ] Advanced graph layout algorithms.
- [ ] Enhanced knowledge clustering.
- [ ] Custom node appearance.
- [ ] Advanced learning analytics.
- [ ] Workspace templates.
- [ ] Multi-workspace management.
- [ ] Collaborative knowledge spaces.
- [ ] Optional encrypted cloud synchronization.

---

## 📜 Project Documentation

- [Changelog](CHANGELOG.md)
- [Quality Assurance Report](QA_REPORT.md)
- [MIT License](LICENSE)

---

## 👨‍💻 Developer

<div align="center">

<img src="https://github.com/sagnic05.png" width="100" style="border-radius:50%;" alt="Developer Avatar" />

### Sagnic Bhattacharyya

**B.Tech Computer Science & Engineering**

Software Developer | Creative Web Developer | Problem Solver

[![GitHub](https://img.shields.io/badge/GitHub-sagnic05-181717?style=for-the-badge&logo=github)](https://github.com/sagnic05)
[![Portfolio](https://img.shields.io/badge/Portfolio-Visit_Website-0078D4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://sagnic05.github.io/sagnic_portfolio2.0/)
[![LeetCode](https://img.shields.io/badge/LeetCode-Sagnic05-FFA116?style=for-the-badge&logo=leetcode&logoColor=black)](https://leetcode.com/u/Sagnic05/)

</div>

---

## 🤝 Contributing

Contributions, feature suggestions and bug reports are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Push your branch.
5. Open a pull request.

---

## 📄 License

This project is licensed under the MIT License.

See the [LICENSE](LICENSE) file for details.

---

<div align="center">

### 🌌 MINDMESH

**Your ideas are not isolated. Neither should your knowledge be.**

[![Launch MINDMESH](https://img.shields.io/badge/🚀_Launch_MINDMESH-Explore_the_Knowledge_Universe-00D4FF?style=for-the-badge)](https://sagnic05.github.io/MINDMESH/)

⭐ If you find this project interesting, consider giving it a star.

**Built with creativity, JavaScript and a passion for visual computing.**

</div>
