# Learn Go, Visually

A free, beginner-friendly course that teaches the Go programming language with interactive
visuals. Every lesson explains one idea at a time in plain English, shows it with a diagram or
animation you can step through, and backs it with real Go code that was compiled and run before
publishing.

**Live site:** https://learn-go.r4rajat.com

## What's inside

**Learn the language**

1. **Getting Started** (`start.html`): install Go, write and run your first program, `go run` vs `go build`, packages, modules, `go fmt` and `go vet`
2. **Variables, Types & Control Flow** (`basics.html`)
3. **Functions** (`functions.html`): multiple returns, closures, `defer`, recursion
4. **Arrays, Slices & Maps** (`collections.html`), plus strings, bytes and runes
5. **Structs, Pointers & Methods** (`core.html`)
6. **Interfaces** (`interfaces.html`)
7. **Error Handling** (`errors.html`)
8. **Goroutines & Channels** (`concurrency.html`)
9. **Generics, Context & Testing** (`advanced.html`)

**Build real things**

10. **Build a REST API** (`rest-api.html`): `net/http` first, then Gin and MongoDB
11. **gRPC Services** (`grpc-api.html`)
12. **Kubernetes Operators** (`operators.html`)

**Practice**

13. **Practice Problems** (`coding-interview.html`): exercises with hints and worked solutions

Each lesson ends with a short quiz and a recap. You can mark lessons complete; progress is kept
in your browser's local storage, and nothing is sent anywhere.

## How it's built

A plain static site: HTML, one CSS design system, and small ES5 scripts. There's no build step,
no framework, no npm and no web fonts.

- `assets/css/style.css`: design tokens (light and dark), layout and every shared component
- `assets/js/ui.js`: the course list plus the shared behaviour: sidebar, table of contents,
  syntax highlighting, step-by-step carousels, tabs, quizzes and search (<kbd>Ctrl</kbd>/<kbd>⌘</kbd>
  <kbd>K</kbd>)
- `assets/js/<page>.js` and `assets/css/lessons/<page>.css`: one lesson's interactive visuals

See [`CLAUDE.md`](CLAUDE.md) for the full set of conventions and components.

## Accuracy

- Every Go example was compiled and run with a real Go 1.26 toolchain. The output on the page is
  the captured output, including compiler errors, panics and deadlock messages.
- Output that depends on timing or scheduling is labelled as such.
- The Kubernetes operator lesson goes further: its code compiles against the real libraries,
  its controller logic is tested against a real API server using `envtest`, and the page states
  which claims rest on which kind of check.

## Why there's no in-page "Run" button

The Tour of Go can run code because it's served from `go.dev` itself. This site is a different
origin: `go.dev/_/compile` sends no CORS headers, and `go.dev/play/` pages forbid being embedded
in a frame (`Content-Security-Policy: frame-ancestors 'self'`). Neither can be worked around from
a static site. Instead, each runnable example shows its verified output inline and links to a
permanent `go.dev/play/p/<id>` copy, where you can edit and run it.

**Creating Playground links:** the share API needs `Content-Type: text/plain`. Without it, curl
sends a form-encoded body, and the stored snippet comes out as percent-encoded text:

```sh
curl -X POST -H "Content-Type: text/plain; charset=utf-8" --data-binary @main.go https://go.dev/_/share
```

Multi-file programs can be shared using the txtar format (`-- go.mod --`, `-- main.go --`, …).

## Running locally

No build step. From this directory:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000/index.html.

## Deploying to GitHub Pages

1. Push this repository to GitHub.
2. In Settings → Pages, set Source to "Deploy from a branch", branch `main`, folder `/ (root)`.
3. The `CNAME` file holds the custom domain. Remove or change it if you fork the project.

## Contributing

Corrections are very welcome. Please run any Go code you change and paste its real output.
Every lesson page has a "Suggest an edit" link in its table of contents.
