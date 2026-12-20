# Learn Go, Visually — Project Guide

## Overview

A free, interactive, visual Go course for complete beginners — a pure static site (no build
step, no dependencies) deployed on GitHub Pages. Every topic is taught with a plain-English
explanation, an interactive or animated visual, and real Go code whose output was captured
from a real Go 1.26 toolchain.

**Domain:** `https://learn-go.r4rajat.com`
**Repository:** `github.com/r4rajat/learn-go-visually`
**Author:** r4rajat (Rajat Gupta) — hello@r4rajat.com
**Deployment:** GitHub Pages from `main` branch, root directory

## Architecture

Zero build step. No npm, no package.json, no bundler, no framework, no web fonts, no CDN.
Go is only used to verify the code examples.

```
index.html              Home: hero demo, how it works, curriculum (with progress), FAQ
start.html              1  Getting Started (install, first program, go run/build, packages, modules, fmt/vet)
basics.html             2  Variables, Types & Control Flow
functions.html          3  Functions
collections.html        4  Arrays, Slices & Maps (and strings/runes)
core.html               5  Structs, Pointers & Methods
interfaces.html         6  Interfaces
errors.html             7  Error Handling
concurrency.html        8  Goroutines & Channels
advanced.html           9  Generics, Context & Testing
rest-api.html           10 Build a REST API (net/http first, then Gin, MongoDB)
grpc-api.html           11 gRPC Services
operators.html          12 Kubernetes Operators
coding-interview.html   13 Practice Problems (slug "practice"; file name kept for old links)

assets/css/style.css          Design system: tokens (light/dark), layout, all shared components
assets/css/home.css           Home page only
assets/css/lessons/<page>.css Visuals specific to one lesson (optional)
assets/js/theme.js            Theme (loaded in <head> to avoid a flash); adds .js to <html>
assets/js/ui.js               Shared UI: COURSE list, sidebar, TOC, pager, progress, syntax
                              highlighting, copy buttons, steppers, tabs, quizzes, predict,
                              annotated code, scroll reveal, search palette (Ctrl/⌘ K)
assets/js/home.js             Home hero demo + course progress
assets/js/<page>.js           Interactive visuals for one lesson
assets/img/favicon.svg
```

### The course list lives in one place

`COURSE` at the top of `assets/js/ui.js` defines lesson order, titles, URLs, slugs, blurbs and
search keywords. The sidebar, the prev/next pager, "mark as complete" and the search palette are
all rendered from it. To add, rename or reorder a lesson, change `COURSE`, the lesson's
`<body data-lesson="slug">`, the home page curriculum cards in `index.html`, and the footer
links (which are static HTML in every page).

## Page skeleton

Copy `start.html` — it is the reference lesson. Every lesson page has:

- `<head>`: meta, `style.css`, optional `assets/css/lessons/<page>.css`, then `theme.js`.
- `<body data-lesson="<slug>">`, a skip link, the shared `<header class="site-header">`
  (identical everywhere; only the `.active` link in `.header-nav` differs: Lessons for 1–9,
  Build for 10–12, Practice for 13).
- `.layout` → `<aside class="sidebar" data-sidebar>` (rendered by ui.js) ·
  `<main class="lesson" id="main"><div class="lesson-inner">…</div></main>` ·
  `<nav class="toc" data-toc>` (rendered by ui.js).
- Inside `.lesson-inner`: `header.lesson-hero` (breadcrumb, eyebrow "Lesson N · Track", h1,
  `.lead`, `.lesson-meta`, `.learn-box`) → `section.lesson-section` blocks, each with an
  `<h2 id>` → "Check your understanding" quizzes → `.recap` → optional interview `.faq` →
  `<div data-pager></div>`.
- The shared `<footer class="site-footer">`.
- Scripts at the end of `<body>`: `ui.js`, then the page script.

## Components (styled in style.css, behaviour in ui.js)

- `.prose` wrapper for paragraphs/lists; `<h3 id>` sub-sections.
- `.term[data-def]` glossary tooltip for jargon on first use.
- `.callout.note|tip|pitfall|analogy|warn` (+ `.callout-icon`, `.callout-body`, `.callout-title`).
- `details.deep-dive` for optional advanced material (internals stay out of the main path).
- `.code` blocks: `.code-head` (`.code-title`, `.is-shell`, `.is-error`; `.code-actions` with the
  Playground link), `pre > code.language-go|sh|proto|yaml|json|text`, optional `.code-out`
  (`.is-error`). Code is written plain and HTML-escaped — **ui.js highlights it**; do not add
  `tok-*` spans by hand. Line highlights: `<pre data-hl="2,4-6" data-hl-bad="3" data-hl-good="5">`.
  In `language-sh`, lines starting with `$ ` are commands and the rest is output.
- `.code.predict[data-predict]` — guess the output, then reveal it.
- `[data-stepper]` — step-by-step carousel (`.step > .step-visual + .step-text`); emits
  `stepchange` events.
- `[data-tabs]`, `[data-quiz]`, `[data-annotate]` (click-to-explain code), `.compare`, `.recap`,
  `.faq`, `.grid-2/.grid-3/.card`, `.table-wrap > .table`, `.seg`, `.filetree`.
- Interactive visuals: `.viz[data-viz="name"]` with `.viz-head`, `.viz-stage`,
  `.viz-caption[data-role="caption"]`, `.viz-controls`.
- Visual primitives: `.box` (a variable), `.cells > .cell` (arrays/slices), `.chip` (a moving
  value), `.lanes > .lane` (timelines), `.flow > .flow-node + .flow-link`, `.stack > .frame`.
  Colour any of them with `.tone-cyan|amber|coral|violet|green|slate`.

## Code conventions

### HTML
- HTML5, UTF-8, viewport meta; one `<h1>` per page; every lesson section has an `<h2 id>`.
- No inline event handlers, no inline `<script>`; inline `style` only for genuinely dynamic values.

### CSS
- Design tokens are custom properties on `:root` / `:root[data-theme="dark"]` (with a
  `prefers-color-scheme` fallback). Use tokens, never hard-coded colours.
- Brand accent `--accent: #00add8`; visual palette `--cyan|amber|coral|violet|green|slate`, each
  with `-soft` (background) and `-ink` (readable text) variants.
- Tone classes set `--c`, `--c-soft`, `--c-ink`. In component CSS, read them with fallbacks
  (`var(--c, var(--accent))`) — never declare `--c` defaults inside a component rule, or the
  `.tone-*` classes stop working (they are declared last in style.css for this reason).
- Code blocks are always the dark editor surface in both themes; code ligatures are disabled.
- Responsive breakpoints: 1280px (TOC hides), 1080px (sidebar becomes a drawer), 760px, 640px.
- Motion respects `prefers-reduced-motion`.

### JavaScript
- **ES5 syntax**: `var`, `function` expressions; no `const`/`let`, arrow functions, template
  literals, classes or modules. All functions are globals or IIFEs.
- Page visuals: `function init*Viz(root)` wired on `DOMContentLoaded` via
  `document.querySelectorAll('[data-viz="name"]').forEach(initNameViz);`.
- ui.js boots first and exposes `window.LGV` (`reduced`, `highlight`, `stepper`, `tabs`, `quiz`,
  `$`, `$$`, `el`, `esc`, `course`, `lessons`).
- Animation through class toggles + CSS transitions/keyframes; check `LGV.reduced`.
- Captions via `innerHTML` on `[data-role="caption"]`.
- localStorage keys: `lgv-theme`, `lgv-done` (completed lesson slugs), `lgv-tabs-<group>`.

## Content standards

- Audience: people who have never written Go. Define every term on first use, one idea at a
  time, short paragraphs, everyday analogies, why before how. No hype, no jargon walls, no
  fake metrics. Advanced internals go in `details.deep-dive`.
- Every code example is compiled and run against Go 1.26 before publishing; outputs are real,
  captured stdout/stderr — never invented or tidied. Deliberate errors (compile errors, panics,
  deadlocks) show their exact text.
- "Run in Playground" links are permanent `go.dev/play/p/<id>` snippets created with the public
  share API (`curl -X POST -H "Content-Type: text/plain; charset=utf-8" --data-binary @main.go
  https://go.dev/_/share`). The stored code must match the page byte for byte. Multi-file
  examples use the txtar format (`-- go.mod --`, `-- main.go --`). Programs the Playground
  can't run (servers, Kubernetes, external services) have no link and say how they were verified.
- Operators page: compile + `go vet` against real modules, logic tested with envtest, cluster
  behaviour only from output actually captured from a real cluster.

### No in-page "Run" button
- `go.dev/_/compile` sends no CORS headers for cross-origin calls.
- `go.dev/play/` pages send `Content-Security-Policy: frame-ancestors 'self'`.
- Both are hard browser-enforced blocks for a static site.

## Running locally

```sh
python3 -m http.server 8000
# Open http://localhost:8000/index.html
```

## Deployment

GitHub Pages: Settings → Pages → Source: "Deploy from a branch", branch `main`, folder
`/ (root)`. Custom domain `learn-go.r4rajat.com` via the `CNAME` file.

## Git conventions

- Branch from `main`, PR into `main`
- Signed off with `-s` (DCO)
- Co-authored-by footer in commit messages
- No AI tool names in commits

## Versioning / Go target

- Site targets Go 1.26 for all code examples.
- Tool and library versions used by the "Build" lessons are stated on each page and verified
  against the module proxy / official docs before use.
