# ORBIT v0.8 — Progressive Research Memory

A vanilla HTML/CSS/JavaScript astronomy site. The only outside dependency is
Three.js (loaded from a CDN). Everything else is hand-written and commented.

## Progressive memory
- Live backend accumulates distinct supporting passages per topic, preserving source links and revision numbers; repeated identical evidence does not increment the revision.
- Storage is bounded to 16 passages and 8,000 characters per topic. Older entries that cannot be parsed are preserved rather than overwritten.
- The combined overview displays up to ten ranked passages and reports genuine memory improvements.
- This is evidence accumulation and extractive presentation, not model training or guaranteed improvement every turn.

## Combined research
- Every eligible public knowledge question checks shared memory and requests fresh web research, in parallel, then combines the results with relevant local knowledge into one extractive ORBIT overview.
- The research-mode selector is removed. The online/shared-memory checkbox still controls whether questions go online.
- Duplicate passages are merged; source URLs and provenance are retained. Follow-ups request additional details. The system is rule-based, not a generative language model.
- The backend's existing daily limit applies; if fresh research is unavailable, stored and local knowledge can still be used.
- The live backend supports saving eligible Tavily results as well as official and Wikipedia results. Third-party storage remains subject to applicable terms and licenses.
- Do not submit private information or API keys in the chat.

## Run
Extract the ZIP and open `index.html` (VS Code + Live Server also works). The 3D pages
need an internet connection the first time to fetch Three.js.

## What's here
- **Home hub** (`index.html`): a Solar System strip and cards for every world, 13 asteroids, 3 stars and the sky map.
- **One world per page.** Planets, the Moon, the asteroid belt, 13 individual asteroids and 3 stars each have their own page
  (`earth.html`, `bennu.html`, `sun.html`, ...). Drag to rotate, scroll to zoom, or use the on-screen buttons and keyboard.
- **Cross-section** on every planet and star, plus Ceres: clipping planes slice a wedge and coloured cut faces fill it in.
- **Real NASA asteroid shapes**: Vesta, Eros, Itokawa, Bennu, Toutatis, Kleopatra, Geographos, Golevka, Mithra and 1996 HW1.
  (Ceres is a sphere with painted terrain; Ida and Ryugu use shapes approximated from published dimensions.)
- **The night sky** (`sky.html`): 79 real stars at their true positions, 12 constellation figures, the Milky Way, and the
  celestial equator and ecliptic. Pick a constellation to fly there, then pick a star for its story.

## Files (read in this order to learn)
| File | What it does |
|---|---|
| `worlds.js` | **Data only**: every body's stats, facts, missions, layers and 3D settings. Edit this to change content. |
| `textures.js` | Paints planet, asteroid and star skins with noise (no image files). |
| `explorer.js` | The Three.js engine for body pages: lights, atmosphere shader, cutaway, moons, asteroid shapes, belt. |
| `sky-data.js` / `sky.js` | Real star data and the planetarium engine. |
| `models/*.js` | Compact NASA shape models (generated). `models/*.png` are the home-page thumbnails. |
| `tools/build_meshes.py` | Converts raw NASA `.stl` scans into `models/`. See its header for how it works. |
| `index.html`, `styles.css`, `explorer.css`, `script.js` | Home page, shared styles, lab layout, page starfield. |
| `earth.html` ... `hw1.html` | Tiny page shells. Only `<body data-world="...">` differs. |

## Adding a mesh
1. Put the binary `.stl` in a folder and add a line to `JOBS` in `tools/build_meshes.py`.
2. Run `python3 tools/build_meshes.py path/to/stl_folder yourname` (needs `numpy`, `scipy`, `pillow`).
3. Add `mesh: { id: "yourname", color: 0xaabbcc }` to the body's `model` in `worlds.js` and a `<script src="models/yourname.js" defer></script>` to its page.
Split files (two halves laid flat for 3D printing) are reassembled automatically.

## Notes
- Models are illustrative: bodies are not drawn to scale relative to each other.
- If a model file is missing, the page falls back to a procedural shape instead of breaking.
- `USE_ONLINE_TEXTURES` in `explorer.js` lets Earth and the Moon upgrade to photo textures when online.

## ORBIT Assistant (original offline symbolic AI)

Open any page and select **Ask ORBIT**. No API key, server, external AI model, or AI library is used. The assistant is written from scratch in vanilla JavaScript. It is a domain-specific symbolic AI, not a trained neural language model.

- Natural-language intent rules distinguish facts and code questions.
- Weighted token matching ranks real source entries; page context selects a default explanation.
- A statement analyzer composes explanations for recognized JavaScript and HTML constructs, with real numbered source excerpts. Ask e.g. `Explain the weight calculator` or `Explain explorer.js lines 173-189`.
- Named topics override page context; otherwise facts follow the current world, or are random on the home page. Repeats are avoided within a page session.
- Unknown questions get a fallback rather than an invented answer. Complex code semantics and arbitrary programming questions are outside this rule-based engine's scope.

After modifying the website source, run `python tools/build_chat_code.py` to refresh the bundled source index. No Python is required to use the chatbot. The original website's Three.js CDN requirement for 3D rendering remains unchanged.

### Conversational assistant upgrade
The assistant is a locally implemented symbolic AI, not a pretrained language model. It supports topic memory, follow-up questions, named users, recent conversation recap, comparative statistics, mission history, source excerpts and simplified explanations. Session storage preserves recent conversation across pages when the browser permits it. Ask “reset conversation” to clear context. Unspecified new fact requests use the current page, or random facts at home; “another” follows the last topic. Answers are bounded by ORBIT’s data and its source analysis rules. No AI API or model is used.

To test the assistant engine with Node.js, run `node tools/test_chatbot.cjs` from this folder. To refresh the source index after editing code, run `python tools/build_chat_code.py`.

## Offline teaching assistant (tutor upgrade)

Open any content page and select **Ask ORBIT**. No model, API key, server or external AI service is used by the chatbot. Existing 3D graphics may still depend on network resources used by the original site.

Try: `Explain this page's code`, `Explain function fillWeightCalculator`, `Explain explorer.js lines 173-189`, `next lines`, `Explain variable missionForm in mission-form.js`, `Explain index.html dependencies`, `Explain this code: const x = 3;`, `What is a black hole?`, `Why do seasons happen?`, `Fun fact`, or `Tell me about Mars` followed by `How hot is it?`. Shift+Enter inserts a newline for pasted code.

The original lexical scanner indexes named declarations and uses balanced braces to estimate function boundaries. The tutor explains common statement patterns, HTML tags and CSS properties, and lists textual references. It is a heuristic symbolic tutor, not a complete JavaScript parser, scope resolver or execution simulator. Unrecognized lines are identified explicitly; generated mesh data, external library source and arbitrary code semantics are not fully explained. The astronomy lessons combine original written explanations with the existing world database. Conversation is supported within these domains; unsupported questions may need rephrasing. After editing sources, run `python tools/build_chat_code.py` to refresh the embedded index. Run `node tools/test_tutor.cjs` from this directory for automated logic checks.

### Typing and scroll
Answers appear progressively with a blinking cursor. The chat follows new text unless you scroll upward; scrolling back to the bottom resumes following. Skip reveals the complete answer immediately. Reduced-motion preferences disable the animation. This is local visual playback, not remote AI streaming.

### Context-aware dialogue update
The original offline engine now maintains the last substantive answer separately from social turns, remembers requested planetary statistics for elliptical follow-ups, handles simple topic corrections, and carries pending clarification questions into the next turn. The tutor persists its source range and lesson across page navigation when session storage is available. Ordinary informal wording is normalized without rewriting fenced code. Try `How hot is it?` → `Mars` → `and Venus?` → `No, I meant Mercury` → `Wow, how many moons does it have?`. This remains a bounded symbolic system, not a trained general-purpose language model; unsupported questions require clarification or a candid knowledge limit. Run `node tools/test_tutor.cjs` from the project directory for the dialogue regression suite.

## Official-source cloud learning
Open index.html directly. See CLOUD-SETUP.txt for deployment. Shared question mappings use original instance-based learning and server-side validation. The cloud research function searches Wikipedia for general public topics, NASA/ESA sources for astronomy, and Tavily as a fallback. Each eligible question checks shared memory and requests broader web results, including available extracted page text. ORBIT ranks and deduplicates passages and presents them with source links. It does not use an external LLM or independently validate scientific claims. Sources may be unavailable; retrieved excerpts are cited, not proof of independent agreement. The obsolete local Python learning backend is not shipped in this edition. The original offline tutor remains available.

### RC3 conversation routing fix
Standalone greetings, acknowledgments, and reactions (such as `good!`, `sounds good`, and `thanks!`) now stay local and do not use shared prediction or online research. Explicit knowledge questions such as `What is good?` remain eligible for research. Acknowledgments preserve the previous research topic. The mocked-network overview regression checks this behavior.

### RC4: learning-oriented code tutor
The offline tutor now presents a source-grounded lesson: purpose, selected statements, an illustrative concept or worked example, a practice question, and the numbered original excerpt. `quiz me`, `show answer`, `simpler`, and `next lines` continue an indexed lesson without cloud requests. Examples are illustrative, not runtime execution. Generic syntax recognition has limits, especially for complex/minified expressions. All five Node regression suites passed, including mock-network checks that code tutoring remains local. Browser end-to-end testing is not performed. No backend changes are needed.

## RC5 project-aware tutor
Natural-language questions about website features are routed to the offline tutor before cloud lookup. The 3D lesson follows the actual scene, geometry, material, texture and animation code. Asset-origin questions distinguish documented NASA STL scans from procedural geometry and optional online textures; exact original download links are not documented. The tutor also recognizes multiple other project features, with contextual model-origin follow-ups. The routing remains heuristic, not unrestricted language comprehension.
