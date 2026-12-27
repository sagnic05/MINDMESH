/* MINDMESH — demo knowledge universe (every record is flagged demo: true) */
'use strict';

MM.demo = (() => {
  // [key, title, category, importance, status, tags, description, content]
  const N = [
    ['html', 'HTML', 'Web Development', 3, 'Mastered', 'web,markup,frontend,browser', 'The structural language of web pages.', '## Core idea\nHTML describes the **meaning and structure** of a document. The browser parses it into the DOM.\n\n- Use `header`, `nav`, `main` and `footer` to mark regions\n- Headings form an outline, so do not skip levels for looks\n- Every form control needs a `label`'],
    ['css', 'CSS', 'Web Development', 3, 'Practiced', 'web,styling,frontend,browser', 'Controls layout and visual presentation.', '## Core idea\nThe **cascade** decides which rule wins: origin and importance, then layers, specificity and order.\n\n- Flexbox lays out one dimension, Grid two\n- Custom properties such as `--accent` enable theming\n- `transform` and `opacity` are the cheapest properties to animate'],
    ['js', 'JavaScript', 'Web Development', 3, 'Practiced', 'web,programming,frontend,language', 'The programming language of the browser.', '## Core idea\nJavaScript is dynamic and single threaded per context, driven by an **event loop**.\n\n- Closures keep access to their defining scope\n- Promises and `async`/`await` express asynchronous work\n- Objects inherit through prototypes'],
    ['ts', 'TypeScript', 'Web Development', 2, 'Learning', 'language,types,programming,frontend', 'JavaScript with static types.', '## Core idea\nTypeScript checks types at compile time and emits plain JavaScript. Types are **erased** at runtime.\n\n- Typing is structural: shape matters, not name\n- Unions plus narrowing model real states safely\n- Validate external data at runtime; types cannot'],
    ['react', 'React', 'Web Development', 3, 'Learning', 'frontend,components,ui,web', 'A library for building component-based interfaces.', '## Core idea\nUI is a function of state. When state changes, React re-renders and updates only what differs.\n\n- Props flow downward, events flow upward\n- Hooks such as `useState` add state to function components\n- Give list items stable `key` values'],
    ['next', 'Next.js', 'Web Development', 2, 'Not Started', 'frontend,framework,web,rendering', 'A React framework with server rendering and routing.', '## Core idea\nNext.js adds file-based routing and several rendering strategies on top of React.\n\n- Static generation builds pages ahead of time\n- Server rendering builds them per request\n- Server components keep code off the client'],
    ['perf', 'Web Performance', 'Web Development', 2, 'Learning', 'web,optimization,browser,metrics', 'Making pages load fast and respond instantly.', '## Core Web Vitals\n- **LCP**: how soon the main content appears\n- **INP**: how quickly the page responds to input\n- **CLS**: how much the layout shifts\n\nMeasure first. Ship less JavaScript and compress images.'],
    ['a11y', 'Accessibility', 'Web Development', 2, 'Learning', 'web,ui,inclusive,frontend', 'Building interfaces everyone can use.', '## POUR principles\nContent should be **Perceivable, Operable, Understandable and Robust**.\n\n- Prefer native elements over ARIA\n- All actions must work from the keyboard\n- Body text needs a contrast ratio of at least 4.5:1'],
    ['node', 'Node.js', 'Programming', 2, 'Learning', 'backend,runtime,javascript,server', 'A JavaScript runtime outside the browser.', '## Core idea\nNode.js uses non-blocking I/O, so one thread can serve many waiting connections.\n\n- Suited to I/O-heavy services\n- Move CPU-heavy work to worker threads\n- npm is its usual package manager'],
    ['rest', 'REST APIs', 'Programming', 2, 'Practiced', 'backend,http,server,web', 'A resource-oriented style for HTTP services.', '## Conventions\n- Nouns in URLs: `/notes/42`\n- `GET` reads, `POST` creates, `PUT` replaces, `DELETE` removes\n- Status codes carry meaning: 201 created, 404 missing\n\nRequests are **stateless**.'],
    ['async', 'Asynchronous Programming', 'Programming', 2, 'Learning', 'javascript,concurrency,programming', 'Doing work without blocking while waiting.', '## Core idea\nAn operation starts now and finishes later.\n\n- Run independent waits together with `Promise.all`\n- Always handle rejection\n- Concurrency is not the same as parallelism'],
    ['git', 'Git', 'Software Engineering', 2, 'Practiced', 'version-control,collaboration,tools', 'Distributed version control.', '## Core idea\nA commit is a **snapshot** linked to its parents; a branch is a movable pointer to a commit.\n\n```\ngit switch -c feature\ngit add -p\ngit commit -m "Describe why"\n```\nPrefer `revert` for history others already have.'],
    ['arch', 'Software Architecture', 'Software Engineering', 3, 'Not Started', 'design,systems,engineering', 'The high-level structure and trade-offs of a system.', '## Core idea\nArchitecture is the set of decisions that are expensive to change.\n\n- Aim for low coupling and high cohesion\n- Record why a decision was made\n- A well-structured monolith is a fine starting point'],
    ['test', 'Testing', 'Software Engineering', 2, 'Learning', 'quality,engineering,automation', 'Evidence that software behaves as intended.', '## Levels\n- **Unit** tests check small pieces quickly\n- **Integration** tests check that parts cooperate\n- **End-to-end** tests follow user journeys\n\nTest behaviour, not implementation details.'],
    ['patterns', 'Design Patterns', 'Software Engineering', 1, 'Not Started', 'design,engineering,programming', 'Named solutions to recurring design problems.', '## Examples\n- Observer: notify subscribers of changes\n- Strategy: swap algorithms behind one interface\n- Adapter: make an incompatible interface fit\n\nUse one when the problem calls for it, not by default.'],
    ['ds', 'Data Structures', 'Computer Science', 3, 'Practiced', 'fundamentals,memory,organization', 'Ways to organise data for efficient operations.', '## Choosing\nPick the structure that makes your **most frequent operation** cheap.\n\n- Array: fast index access\n- Hash map: average constant-time lookup\n- Heap: fast access to the minimum or maximum'],
    ['algo', 'Algorithms', 'Computer Science', 3, 'Learning', 'fundamentals,complexity,problem-solving', 'Precise procedures for solving problems.', '## Complexity\nBig O describes how cost grows with input size.\n\n- Binary search: O(log n), needs sorted data\n- Merge sort: O(n log n)\n- Comparing all pairs: O(n²)'],
    ['arrays', 'Arrays', 'Computer Science', 1, 'Mastered', 'fundamentals,memory,indexing', 'Contiguous, indexed sequences.', '## Costs\n- Read by index: O(1)\n- Insert in the middle: O(n), elements shift\n- Append: amortised O(1) for dynamic arrays\n\nContiguity makes them cache friendly.'],
    ['lists', 'Linked Lists', 'Computer Science', 1, 'Practiced', 'fundamentals,memory,pointers', 'Nodes chained by references.', '## Costs\n- Insert or remove at a known node: O(1)\n- Find the k-th element: O(n)\n\nPractise reversal and the fast/slow pointer technique for cycle detection.'],
    ['trees', 'Trees', 'Computer Science', 2, 'Learning', 'fundamentals,hierarchy,recursion', 'Hierarchical structures with one root.', '## Binary search tree\nSmaller keys go left and larger keys go right. Search is O(h), where h is the height.\n\n- In-order traversal yields sorted keys\n- Balancing keeps h near log n'],
    ['graphs', 'Graphs', 'Computer Science', 2, 'Not Started', 'fundamentals,networks,traversal', 'Vertices joined by edges.', '## Traversal\n- **BFS** finds shortest paths in unweighted graphs\n- **DFS** helps detect cycles and order dependencies\n- Dijkstra handles non-negative weights\n\nThis knowledge map is a graph.'],
    ['rec', 'Recursion', 'Computer Science', 2, 'Practiced', 'problem-solving,functions,recursion', 'A function that solves a problem through itself.', '## Two requirements\n1. A **base case** that stops\n2. A step that moves toward it\n\nEach call uses a stack frame, so very deep recursion can overflow.'],
    ['dp', 'Dynamic Programming', 'Computer Science', 2, 'Not Started', 'problem-solving,optimization,recursion', 'Reusing answers to overlapping subproblems.', '## When it applies\nThe problem has **overlapping subproblems** and optimal substructure.\n\n- Memoisation works top down\n- Tabulation works bottom up\n\nStart by defining the state clearly.'],
    ['os', 'Operating Systems', 'Computer Science', 2, 'Learning', 'systems,memory,concurrency', 'Software that manages hardware for programs.', '## Responsibilities\n- Schedule processes and threads\n- Provide virtual memory\n- Manage files and devices\n\nThreads in one process share memory; processes are isolated.'],
    ['net', 'Computer Networks', 'Computer Science', 2, 'Learning', 'systems,networks,http', 'How machines exchange data.', '## Layers\n- DNS turns names into addresses\n- TCP gives reliable ordered delivery\n- TLS encrypts the connection\n- HTTP defines requests and responses\n\nLatency often matters more than bandwidth.'],
    ['sql', 'SQL', 'Databases', 2, 'Practiced', 'data,query,database', 'The language of relational databases.', '## Query shape\n```\nSELECT category, COUNT(*)\nFROM notes\nGROUP BY category\nHAVING COUNT(*) > 2;\n```\nUse parameterised queries to prevent injection.'],
    ['dbd', 'Database Design', 'Databases', 3, 'Learning', 'data,database,modeling', 'Modelling data so it stays consistent.', '## Principles\n- Each table describes one kind of thing\n- Normalise to remove duplication\n- Enforce rules with keys and constraints\n\nDenormalise only for a measured reason.'],
    ['idx', 'Database Indexing', 'Databases', 1, 'Not Started', 'database,optimization,query', 'Structures that speed up lookups.', '## Trade-off\nA B-tree index makes reads faster but adds cost to every write and uses space.\n\n- Index columns used to filter and join\n- Column order matters in composite indexes\n- Check the query plan'],
    ['recall', 'Active Recall', 'Learning', 2, 'Practiced', 'study,memory,technique', 'Retrieving knowledge instead of rereading it.', '## How\nClose the source and write down or explain what you remember, then check the gaps.\n\nThe effort of retrieval is what strengthens memory.'],
    ['space', 'Spaced Repetition', 'Learning', 2, 'Learning', 'study,memory,technique', 'Reviewing at growing intervals.', '## Schedule idea\nReview after about a day, then a few days, then weeks. Shorten the interval when you forget.\n\nCombine it with active recall.'],
    ['feyn', 'Feynman Technique', 'Learning', 1, 'Not Started', 'study,technique,explanation', 'Learning by explaining in plain words.', '## Steps\n1. Explain the idea to a beginner\n2. Notice where you stumble\n3. Return to the source\n4. Simplify again']
  ];
  const E = 'html-css html-js css-js js-ts ts-react js-react react-next ts-next html-a11y css-a11y css-perf perf-next perf-html js-async async-node node-js node-rest rest-net rest-next net-os net-perf async-os node-test git-test git-arch arch-patterns arch-test arch-rest arch-dbd patterns-react ds-algo ds-arrays ds-lists ds-trees ds-graphs algo-graphs algo-rec algo-dp rec-dp rec-trees trees-idx arrays-lists os-ds dbd-sql dbd-idx sql-idx sql-rest recall-space recall-feyn space-algo feyn-rec';
  const CLUSTERS = {
    'Web Development': [-560, -200], 'Programming': [0, -430], 'Software Engineering': [600, -270],
    'Computer Science': [330, 250], 'Databases': [-230, 390], 'Learning': [-760, 290]
  };
  const COLLECTIONS = [
    ['web', 'Web Development', 'Building for the browser and server.', '#38d6ff', 'code', ['Web Development', 'Programming']],
    ['cs', 'Computer Science', 'Foundations of computing.', '#8b7cff', 'atom', ['Computer Science', 'Databases']],
    ['eng', 'Software Engineering', 'Craft and process.', '#4f8cff', 'star', ['Software Engineering']],
    ['learn', 'Personal Learning', 'How to learn well.', '#46e0b0', 'book', ['Learning']]
  ];

  function build() {
    const now = Date.now();
    const seen = {};
    const notes = N.map(([key, title, category, importance, status, tags, description, content], i) => {
      const k = seen[category] = (seen[category] || 0) + 1;
      const total = N.filter(x => x[2] === category).length;
      const [cx, cy] = CLUSTERS[category];
      // One node in the middle of each cluster, the rest on one or two rings.
      let x = cx, y = cy;
      if (k > 1) {
        const outer = total > 6 && k > 5;
        const count = total > 6 ? (outer ? total - 5 : 4) : total - 1;
        const pos = outer ? k - 6 : k - 2;
        const a = (pos / count) * Math.PI * 2 + (outer ? 0.35 : -0.7);
        const r = outer ? 245 : (total > 6 ? 125 : 135);
        x += Math.cos(a) * r * 1.1; y += Math.sin(a) * r * 0.85;
      }
      const col = COLLECTIONS.find(c => c[5].includes(category));
      return { id: 'demo-' + key, title, category, importance, status, tags: tags.split(','), description, content, color: '',
        x: Math.round(x), y: Math.round(y), collectionId: 'demo-col-' + col[0], createdAt: now + i, updatedAt: now + i, demo: true };
    });
    const connections = E.split(' ').map(p => {
      const [a, b] = p.split('-');
      return { id: 'demo-e-' + p, a: 'demo-' + a, b: 'demo-' + b, createdAt: now, demo: true };
    });
    const collections = COLLECTIONS.map(([k, name, description, color, ic], i) => ({ id: 'demo-col-' + k, name, description, color, icon: ic, createdAt: now + i, demo: true }));
    const path = (k, name, description, keys) => ({ id: 'demo-path-' + k, name, description, createdAt: now, lastAt: 0, demo: true,
      items: keys.split(' ').map(x => ({ noteId: 'demo-' + x, done: false })) });
    const paths = [
      path('web', 'Web Development Journey', 'From markup to full applications.', 'html css js ts react next'),
      path('algo', 'Algorithmic Thinking', 'Structures first, then techniques.', 'arrays lists trees graphs rec dp')
    ];
    return { notes, connections, collections, paths };
  }

  /* Adds demo records that are missing. Existing records are never overwritten. */
  function load() {
    const demo = build();
    return MM.store.commit(data => {
      for (const s of MM.db.STORES) {
        const have = new Set(data[s].map(x => x.id));
        const pairs = s === 'connections' ? new Set(data[s].map(c => [c.a, c.b].sort().join())) : null;
        data[s].push(...demo[s].filter(x => !have.has(x.id) && !(pairs && pairs.has([x.a, x.b].sort().join()))));
      }
    });
  }

  /* Removes only untouched demo content; anything you edited is kept. */
  function clear() {
    return MM.store.commit(data => {
      data.notes = data.notes.filter(n => !n.demo);
      const ids = new Set(data.notes.map(n => n.id));
      data.connections = data.connections.filter(c => !c.demo && ids.has(c.a) && ids.has(c.b));
      data.paths.forEach(p => { p.items = p.items.filter(i => ids.has(i.noteId)); });
      data.paths = data.paths.filter(p => !p.demo);
      const used = new Set(data.notes.map(n => n.collectionId));
      data.collections = data.collections.filter(c => !c.demo || used.has(c.id));
    });
  }

  return { load, clear };
})();
