/* Learn Go, Visually — shared UI
   ---------------------------------------------------------------
   Loaded on every page (after theme.js, before the page script).
   - COURSE: the single source of truth for lesson order & titles
   - Sidebar, table of contents, lesson pager, "mark complete"
   - Syntax highlighting for <pre><code class="language-*">
   - Copy buttons, steppers (carousels), tabs, quizzes, predict-the-output
   - Scroll reveal, reading progress, command palette (Ctrl/⌘ K)
   Page scripts can use window.LGV (see bottom of file).
   --------------------------------------------------------------- */
(function () {
  "use strict";

  var COURSE = [
    {
      track: "Learn the language",
      lessons: [
        { slug: "start", url: "start.html", title: "Getting Started", blurb: "Install Go, then write, run and build your first program.",
          topics: "install setup hello world go run go build go mod init module package import exported gofmt go vet playground editor" },
        { slug: "basics", url: "basics.html", title: "Variables, Types & Control Flow", blurb: "Store values, pick types, and make decisions with if, for and switch.",
          topics: "var := zero value int float string bool constants iota type conversion printf if else for loop while switch scope shadowing" },
        { slug: "functions", url: "functions.html", title: "Functions", blurb: "Parameters, multiple return values, closures and defer.",
          topics: "func parameters return multiple results named results variadic function values anonymous closures defer call stack" },
        { slug: "collections", url: "collections.html", title: "Arrays, Slices & Maps", blurb: "Group values together: fixed arrays, growable slices, key-value maps, and strings.",
          topics: "array slice append len cap make copy backing array map delete comma ok range string rune byte utf-8 sort" },
        { slug: "core", url: "core.html", title: "Structs, Pointers & Methods", blurb: "Model your own data, share it with pointers, and give it behaviour.",
          topics: "struct fields pointer address & * dereference nil new methods receiver value receiver pointer receiver embedding composition struct tags" },
        { slug: "interfaces", url: "interfaces.html", title: "Interfaces", blurb: "Describe behaviour, not data — Go's way of writing flexible code.",
          topics: "interface implicit implementation any empty interface type assertion type switch stringer polymorphism nil interface io.Reader" },
        { slug: "errors", url: "errors.html", title: "Error Handling", blurb: "Errors are values: create, wrap, inspect — and when to panic.",
          topics: "error errors.New fmt.Errorf %w wrap unwrap errors.Is errors.As sentinel custom error panic recover" },
        { slug: "concurrency", url: "concurrency.html", title: "Goroutines & Channels", blurb: "Do many things at once — safely.",
          topics: "goroutine go keyword channel unbuffered buffered close range select timeout waitgroup mutex data race worker pool deadlock scheduler leak" },
        { slug: "advanced", url: "advanced.html", title: "Generics, Context & Testing", blurb: "Reusable typed code, cancellation, and tests you can trust.",
          topics: "generics type parameters constraints comparable context cancel timeout deadline testing table driven tests subtests benchmarks fuzzing" }
      ]
    },
    {
      track: "Build real things",
      lessons: [
        { slug: "rest-api", url: "rest-api.html", title: "Build a REST API", blurb: "HTTP, JSON, routing, middleware and tests — with the standard library.",
          topics: "rest http net/http server handler json routing middleware validation status codes httptest gin mongodb crud" },
        { slug: "grpc-api", url: "grpc-api.html", title: "gRPC Services", blurb: "Typed APIs with Protocol Buffers, servers, clients and streaming.",
          topics: "grpc protobuf protocol buffers proto service rpc unary streaming client server interceptor" },
        { slug: "operators", url: "operators.html", title: "Kubernetes Operators", blurb: "Teach Kubernetes to manage something new with a controller.",
          topics: "kubernetes operator controller crd custom resource reconcile loop controller-runtime kubebuilder finalizer owner reference envtest webhook" }
      ]
    },
    {
      track: "Practice",
      lessons: [
        { slug: "practice", url: "coding-interview.html", title: "Practice Problems", blurb: "Classic exercises solved step by step in Go.",
          topics: "practice exercises interview coding problems linked list stack queue tree heap lru cache two pointers" }
      ]
    }
  ];

  var REPO = "https://github.com/r4rajat/learn-go-visually";
  var DONE_KEY = "lgv-done";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- tiny helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function slugify(s) {
    return String(s).toLowerCase().replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "")
      .replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 60);
  }

  var ICON = {
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    up: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
    edit: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>'
  };

  /* ---------- course helpers ---------- */
  function allLessons() {
    var list = [];
    COURSE.forEach(function (t) { t.lessons.forEach(function (l) { l.track = t.track; list.push(l); }); });
    return list;
  }
  function getDone() {
    try { return JSON.parse(localStorage.getItem(DONE_KEY) || "[]"); } catch (e) { return []; }
  }
  function setDone(slug, on) {
    var d = getDone().filter(function (s) { return s !== slug; });
    if (on) d.push(slug);
    try { localStorage.setItem(DONE_KEY, JSON.stringify(d)); } catch (e) { /* ignore */ }
  }
  var currentSlug = null; // set in boot() from <body data-lesson="...">


  /* =========================================================
     Syntax highlighting
     ========================================================= */
  function words(s) { var o = {}; s.split(" ").forEach(function (w) { o[w] = 1; }); return o; }
  var GO_KW = words("break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var");
  var GO_TYPES = words("bool byte complex64 complex128 error float32 float64 int int8 int16 int32 int64 rune string uint uint8 uint16 uint32 uint64 uintptr any comparable");
  var GO_BUILTINS = words("append cap clear close complex copy delete imag len make max min new panic print println real recover true false iota nil");
  var PROTO_KW = words("syntax package option import service rpc returns message enum stream repeated optional oneof map reserved");
  var PROTO_TYPES = words("string int32 int64 uint32 uint64 sint32 sint64 bool double float bytes fixed32 fixed64");

  function tokenize(src, lang) {
    var toks = [];
    var i = 0, n = src.length, m, j;
    var lastSig = "";
    function push(kind, text) { toks.push([kind, text]); if (!/^\s+$/.test(text)) lastSig = text; }
    function nextNonSpace(k) { while (k < n && (src[k] === " " || src[k] === "\t")) k++; return src[k]; }

    while (i < n) {
      var ch = src[i];
      var hashComment = (lang === "yaml" || lang === "sh" || lang === "make" || lang === "docker");
      if (!hashComment && ch === "/" && src[i + 1] === "/") {
        j = src.indexOf("\n", i); if (j < 0) j = n;
        push("com", src.slice(i, j)); i = j; continue;
      }
      if (hashComment && ch === "#" && (i === 0 || /\s/.test(src[i - 1]))) {
        j = src.indexOf("\n", i); if (j < 0) j = n;
        push("com", src.slice(i, j)); i = j; continue;
      }
      if (ch === "/" && src[i + 1] === "*" && lang !== "yaml") {
        j = src.indexOf("*/", i + 2); j = j < 0 ? n : j + 2;
        push("com", src.slice(i, j)); i = j; continue;
      }
      if (ch === '"' || (ch === "'" && lang !== "yaml" && lang !== "sh" || ch === "'" && (lang === "sh" || lang === "yaml") && /[\s=:(\[,]/.test(src[i - 1] || " "))) {
        j = i + 1;
        while (j < n && src[j] !== ch && src[j] !== "\n") { if (src[j] === "\\") j++; j++; }
        j = Math.min(n, j + 1);
        var s = src.slice(i, j);
        if (lang === "json" && nextNonSpace(j) === ":") push("fn", s); else push("str", s);
        i = j; continue;
      }
      if (ch === "`" && lang === "go") {
        j = src.indexOf("`", i + 1); j = j < 0 ? n : j + 1;
        push("str", src.slice(i, j)); i = j; continue;
      }
      if (/[0-9]/.test(ch) && !/[A-Za-z_]/.test(src[i - 1] || "")) {
        m = /^(0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|[0-9][0-9_]*(\.[0-9_]+)?([eE][+-]?[0-9]+)?i?)/.exec(src.slice(i, i + 64));
        if (m) { push("num", m[0]); i += m[0].length; continue; }
      }
      if (/[A-Za-z_]/.test(ch)) {
        m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i, i + 128));
        var w = m[0];
        var after = nextNonSpace(i + w.length);
        var kind = null;
        if (lang === "go") {
          var prevDot = lastSig === ".";
          if (GO_KW[w] && !prevDot) kind = "kw";
          else if (prevDot) kind = after === "(" ? "fn" : null;
          else if (after === "(" && !GO_TYPES[w]) kind = GO_BUILTINS[w] ? "builtin" : "fn";
          else if (GO_TYPES[w]) kind = "type";
          else if (GO_BUILTINS[w]) kind = "builtin";
          else if (lastSig === "type") kind = "type";
          else if (/^[A-Z]/.test(w)) kind = "type";
        } else if (lang === "proto") {
          if (PROTO_KW[w]) kind = "kw";
          else if (PROTO_TYPES[w]) kind = "type";
          else if (/^[A-Z]/.test(w)) kind = "type";
        } else if (lang === "yaml") {
          if (after === ":" ) kind = "fn";
          else if (w === "true" || w === "false" || w === "null") kind = "builtin";
        } else if (lang === "json") {
          if (w === "true" || w === "false" || w === "null") kind = "builtin";
        } else if (lang === "sh") {
          if (/^(sudo|export|cd|mkdir|cat|echo|curl|go|kubectl|kind|make|docker|brew|tar|rm|ls|protoc|buf|grpcurl|git|cp|mv|chmod|which|source)$/.test(w) &&
              (lastSig === "$" || lastSig === "" || lastSig === "&&" || lastSig === "|" || lastSig === ";" || /\n\s*$/.test(src.slice(Math.max(0, i - 4), i)))) kind = "fn";
        }
        push(kind, w); i += w.length; continue;
      }
      if (lang === "sh" && ch === "$" && (i === 0 || src[i - 1] === "\n") && src[i + 1] === " ") {
        push("prompt", "$"); i += 1; continue;
      }
      if (/\s/.test(ch)) {
        j = i; while (j < n && /\s/.test(src[j])) j++;
        push(null, src.slice(i, j)); i = j; continue;
      }
      if (lang === "sh" && ch === "&" && src[i + 1] === "&") { push(null, "&&"); i += 2; continue; }
      push(null, ch); i++;
    }
    return toks;
  }

  function toLines(toks) {
    var lines = [""];
    toks.forEach(function (t) {
      var parts = t[1].split("\n");
      parts.forEach(function (p, idx) {
        if (idx > 0) lines.push("");
        if (p === "") return;
        lines[lines.length - 1] += t[0] ? '<span class="tok-' + t[0] + '">' + esc(p) + "</span>" : esc(p);
      });
    });
    return lines;
  }

  function parseRanges(s) {
    var set = {};
    if (!s) return set;
    s.split(",").forEach(function (part) {
      var r = part.trim().split("-");
      var a = parseInt(r[0], 10), b = parseInt(r[1] || r[0], 10);
      for (var k = a; k <= b; k++) set[k] = true;
    });
    return set;
  }

  function langOf(code) {
    var c = code.className || "";
    var m = /language-([a-z0-9]+)/.exec(c);
    var l = m ? m[1] : "go";
    if (l === "bash" || l === "shell" || l === "console" || l === "zsh" || l === "sh") return "sh";
    if (l === "yml") return "yaml";
    if (l === "protobuf") return "proto";
    if (l === "makefile") return "make";
    if (l === "dockerfile") return "docker";
    return l;
  }

  // Shell blocks: "$ cmd" lines are highlighted, everything else is program output.
  function shellLines(src) {
    return src.split("\n").map(function (line) {
      if (/^\$ /.test(line)) return '<span class="tok-prompt">$</span> ' + toLines(tokenize(line.slice(2), "sh")).join("");
      if (/^\s*#/.test(line)) return '<span class="tok-com">' + esc(line) + "</span>";
      return line ? '<span class="tok-out">' + esc(line) + "</span>" : "";
    });
  }

  function highlight(code) {
    if (!code || code.getAttribute("data-hl-done")) return;
    code.setAttribute("data-hl-done", "1");
    if (code.querySelector("[class^='tok-'], .anno")) return; // hand-annotated
    var lang = langOf(code);
    if (lang === "text" || lang === "plain" || lang === "output") return;
    var src = code.textContent.replace(/\s+$/, "");
    var lines = lang === "sh" ? shellLines(src) : toLines(tokenize(src, lang));
    var pre = code.parentNode;
    var hl = parseRanges(pre.getAttribute("data-hl"));
    var bad = parseRanges(pre.getAttribute("data-hl-bad"));
    var good = parseRanges(pre.getAttribute("data-hl-good"));
    code.innerHTML = lines.map(function (line, idx) {
      var ln = idx + 1;
      var cls = hl[ln] ? "hl" : bad[ln] ? "hl hl-bad" : good[ln] ? "hl hl-good" : "";
      return cls ? '<span class="' + cls + '">' + (line || " ") + "</span>" : line;
    }).join("\n");
  }

  /* =========================================================
     Code blocks: copy buttons
     ========================================================= */
  function copyText(text, btn) {
    function ok() {
      btn.classList.add("is-copied");
      btn.innerHTML = ICON.check + "<span>Copied</span>";
      setTimeout(function () { btn.classList.remove("is-copied"); btn.innerHTML = ICON.copy + "<span>Copy</span>"; }, 1600);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(ok, function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      var ta = el("textarea"); ta.value = text; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); ok(); } catch (e) { /* ignore */ }
      document.body.removeChild(ta);
    }
  }

  function initCode(block) {
    var pre = block.querySelector(":scope > pre");
    if (!pre) return;
    var head = block.querySelector(":scope > .code-head");
    if (!head) return;
    var actions = head.querySelector(".code-actions");
    if (!actions) { actions = el("div", "code-actions"); head.appendChild(actions); }
    if (!actions.querySelector("[data-copy]") && !block.hasAttribute("data-no-copy")) {
      var b = el("button", "code-btn", ICON.copy + "<span>Copy</span>");
      b.type = "button"; b.setAttribute("data-copy", ""); b.setAttribute("aria-label", "Copy code");
      b.addEventListener("click", function () {
        var t = pre.textContent;
        if (langOf(pre.querySelector("code") || pre) === "sh") {
          // copy only the commands, not the prompts or output
          t = t.split("\n").filter(function (l) { return /^\$ /.test(l); }).map(function (l) { return l.slice(2); }).join("\n") || t;
        }
        copyText(t, b);
      });
      actions.appendChild(b);
    }
  }

  /* =========================================================
     Stepper (step-by-step carousel)
     ========================================================= */
  function initStepper(root) {
    if (root.__stepper) return root.__stepper;
    var steps = $$(":scope > .step", root);
    if (!steps.length) return null;
    var title = root.getAttribute("data-title");
    var index = 0;

    var head = null;
    if (title) {
      head = el("div", "stepper-head", '<span class="stepper-title">' + title + '</span><span class="stepper-count" aria-live="polite"></span>');
    }
    var viewport = el("div", "stepper-viewport");
    var track = el("div", "stepper-track");
    steps.forEach(function (s, k) {
      s.setAttribute("role", "group");
      s.setAttribute("aria-roledescription", "step");
      s.setAttribute("aria-label", (k + 1) + " of " + steps.length);
      track.appendChild(s);
    });
    viewport.appendChild(track);

    var controls = el("div", "stepper-controls");
    var prev = el("button", "stepper-btn prev", ICON.left); prev.type = "button"; prev.setAttribute("aria-label", "Previous step");
    var next = el("button", "stepper-btn next", ICON.right); next.type = "button"; next.setAttribute("aria-label", "Next step");
    var dots = el("div", "stepper-dots");
    steps.forEach(function (s, k) {
      var d = el("button", "stepper-dot"); d.type = "button";
      d.setAttribute("aria-label", "Go to step " + (k + 1));
      d.addEventListener("click", function () { stop(); go(k); });
      dots.appendChild(d);
    });
    controls.appendChild(prev); controls.appendChild(dots); controls.appendChild(next);

    root.innerHTML = "";
    if (head) root.appendChild(head);
    root.appendChild(viewport);
    root.appendChild(controls);
    root.setAttribute("tabindex", "0");
    root.setAttribute("role", "region");
    root.setAttribute("aria-roledescription", "carousel");
    if (title) root.setAttribute("aria-label", title.replace(/<[^>]+>/g, ""));

    function go(k) {
      index = Math.max(0, Math.min(steps.length - 1, k));
      track.style.transform = "translateX(" + (-100 * index) + "%)";
      steps.forEach(function (s, q) {
        s.classList.toggle("is-active", q === index);
        s.setAttribute("aria-hidden", q === index ? "false" : "true");
        $$("a, button, input, [tabindex]", s).forEach(function (f) { if (q === index) f.removeAttribute("tabindex"); else f.setAttribute("tabindex", "-1"); });
      });
      $$(".stepper-dot", dots).forEach(function (d, q) { d.classList.toggle("is-active", q === index); });
      prev.disabled = index === 0;
      next.disabled = index === steps.length - 1;
      var c = head && head.querySelector(".stepper-count");
      if (c) c.textContent = "Step " + (index + 1) + " of " + steps.length;
      var ev;
      try { ev = new CustomEvent("stepchange", { detail: { index: index, step: steps[index] } }); }
      catch (e) { ev = document.createEvent("CustomEvent"); ev.initCustomEvent("stepchange", false, false, { index: index, step: steps[index] }); }
      root.dispatchEvent(ev);
    }

    prev.addEventListener("click", function () { stop(); go(index - 1); });
    next.addEventListener("click", function () { stop(); go(index + 1); });
    root.addEventListener("keydown", function (e) {
      if (e.target.closest && e.target.closest("input, textarea, select")) return;
      if (e.key === "ArrowRight") { stop(); go(index + 1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { stop(); go(index - 1); e.preventDefault(); }
    });

    // swipe
    var sx = null, sy = null;
    viewport.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    viewport.addEventListener("touchend", function (e) {
      if (sx == null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { stop(); go(index + (dx < 0 ? 1 : -1)); }
      sx = null;
    });

    // optional autoplay (only while visible, stops on any interaction)
    var timer = null, auto = parseInt(root.getAttribute("data-autoplay"), 10);
    function stop() { if (timer) { clearInterval(timer); timer = null; } auto = 0; }
    if (auto && !reduced && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && auto && !timer) {
            timer = setInterval(function () { go(index === steps.length - 1 ? 0 : index + 1); }, auto);
          } else if (!en.isIntersecting && timer) { clearInterval(timer); timer = null; }
        });
      }, { threshold: 0.5 });
      io.observe(root);
      root.addEventListener("pointerdown", stop);
      root.addEventListener("focusin", stop);
    }

    go(0);
    root.__stepper = { go: go, get index() { return index; }, count: steps.length, stop: stop };
    return root.__stepper;
  }

  /* =========================================================
     Tabs  (data-tabs, optional data-tabs-sync="name")
     ========================================================= */
  function detectOS() {
    var ua = navigator.userAgent || "";
    if (/Windows/i.test(ua)) return "windows";
    if (/Mac OS X|Macintosh/i.test(ua) && !/iPhone|iPad/i.test(ua)) return "macos";
    if (/Linux|X11/i.test(ua) && !/Android/i.test(ua)) return "linux";
    return null;
  }

  function initTabs(root) {
    var tabs = $$(".tab", root);
    var panels = $$(".tab-panel", root);
    var sync = root.getAttribute("data-tabs-sync");
    var list = $(".tab-list", root);
    if (list) list.setAttribute("role", "tablist");

    function select(key, focus, animate) {
      var found = false;
      tabs.forEach(function (t) {
        var on = t.getAttribute("data-tab") === key;
        if (on) found = true;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.setAttribute("tabindex", on ? "0" : "-1");
        if (on && focus) t.focus();
      });
      if (!found) return false;
      panels.forEach(function (p) {
        var on = p.getAttribute("data-panel") === key;
        p.hidden = !on;
        if (on && animate) { p.classList.remove("is-entering"); void p.offsetWidth; p.classList.add("is-entering"); }
      });
      return true;
    }

    tabs.forEach(function (t, k) {
      t.setAttribute("role", "tab");
      t.type = "button";
      t.addEventListener("click", function () {
        var key = t.getAttribute("data-tab");
        select(key, false, true);
        if (sync) {
          try { localStorage.setItem("lgv-tabs-" + sync, key); } catch (e) { /* ignore */ }
          $$('[data-tabs-sync="' + sync + '"]').forEach(function (other) { if (other !== root && other.__select) other.__select(key, false, false); });
        }
      });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        var nt = tabs[(k + d + tabs.length) % tabs.length];
        nt.click(); nt.focus(); e.preventDefault();
      });
    });
    panels.forEach(function (p) { p.setAttribute("role", "tabpanel"); });
    root.__select = select;

    var initial = null;
    if (sync) {
      try { initial = localStorage.getItem("lgv-tabs-" + sync); } catch (e) { /* ignore */ }
      if (!initial && sync === "os") initial = detectOS();
    }
    if (!initial || !select(initial)) {
      var pre = tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0] || tabs[0];
      if (pre) select(pre.getAttribute("data-tab"));
    }
  }

  /* =========================================================
     Quiz  (data-quiz) & predict-the-output (data-predict)
     ========================================================= */
  function initQuiz(root) {
    var opts = $$(".quiz-option", root);
    var fb = $(".quiz-feedback", root);
    var explain = fb ? fb.innerHTML : "";
    var keys = "ABCDEFG";
    opts.forEach(function (o, k) {
      o.type = "button";
      if (!o.querySelector(".qo-key")) {
        var txt = el("span", "qo-text");
        while (o.firstChild) txt.appendChild(o.firstChild);
        o.appendChild(txt);
        o.insertAdjacentHTML("afterbegin", '<span class="qo-key">' + keys[k] + "</span>");
      }
      o.addEventListener("click", function () {
        if (!fb) return;
        var right = o.hasAttribute("data-correct");
        fb.hidden = false;
        fb.classList.remove("is-right", "is-wrong");
        void fb.offsetWidth;
        if (right) {
          o.classList.add("is-right");
          opts.forEach(function (x) { x.disabled = true; });
          fb.classList.add("is-right");
          fb.innerHTML = "<strong>Correct!</strong> " + explain;
        } else {
          o.classList.add("is-wrong");
          o.disabled = true;
          fb.classList.add("is-wrong");
          fb.innerHTML = "<strong>Not quite.</strong> " + (o.getAttribute("data-why") || "Have another look and try again.");
        }
      });
    });
    if (fb) { fb.hidden = true; fb.setAttribute("aria-live", "polite"); }
  }

  function initPredict(root) {
    var out = $(".code-out", root);
    var btn = $("[data-reveal]", root);
    if (!out || !btn) return;
    out.hidden = true;
    btn.type = "button";
    btn.addEventListener("click", function () {
      out.hidden = !out.hidden;
      btn.textContent = out.hidden ? "Show output" : "Hide output";
    });
  }

  /* =========================================================
     Annotated code (data-annotate)
     <div class="viz" data-annotate>
       <div class="viz-head">…</div>
       <div class="annotated-body">
         <pre class="annotated-code"><code class="language-go">plain code with
           <span class="anno" data-title="optional" data-note="HTML">part</span></code></pre>
         <div class="annotated-note"></div>
       </div>
     </div>
     Plain text is syntax-highlighted automatically; prev/next controls are added.
     ========================================================= */
  function initAnnotate(root) {
    var code = $(".annotated-code code", root);
    var note = $(".annotated-note", root);
    if (!code || !note) return;
    var lang = langOf(code);
    Array.prototype.slice.call(code.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var span = el("span", null, toLines(tokenize(node.textContent, lang)).join("\n"));
        code.replaceChild(span, node);
      } else if (node.classList && node.classList.contains("anno")) {
        node.innerHTML = toLines(tokenize(node.textContent, lang)).join("\n");
      }
    });
    code.setAttribute("data-hl-done", "1");
    var annos = $$(".anno", code);
    var idx = 0;
    annos.forEach(function (a, k) {
      a.setAttribute("tabindex", "0");
      a.setAttribute("role", "button");
      a.insertAdjacentHTML("afterbegin", '<span class="anno-num" aria-hidden="true">' + (k + 1) + "</span>");
      a.addEventListener("click", function () { show(k); });
      a.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { show(k); e.preventDefault(); } });
    });
    var controls = el("div", "viz-controls");
    var prev = el("button", "btn btn-sm", ICON.left + "<span>Back</span>"); prev.type = "button";
    var next = el("button", "btn btn-sm btn-primary", "<span>Next part</span>" + ICON.right); next.type = "button";
    var count = el("span", "muted small");
    var spacer = el("span", "spacer");
    controls.appendChild(count); controls.appendChild(spacer); controls.appendChild(prev); controls.appendChild(next);
    root.appendChild(controls);
    prev.addEventListener("click", function () { show(idx - 1); });
    next.addEventListener("click", function () { show(idx + 1); });

    function show(k) {
      idx = Math.max(0, Math.min(annos.length - 1, k));
      annos.forEach(function (a, q) { a.classList.toggle("is-active", q === idx); });
      var a = annos[idx];
      var title = a.getAttribute("data-title") || a.textContent.replace(/^\d+/, "").trim();
      note.innerHTML = '<div class="an-body"><span class="an-num">Part ' + (idx + 1) + " of " + annos.length + "</span><h4>" + esc(title) + "</h4><p>" + (a.getAttribute("data-note") || "") + "</p></div>";
      count.textContent = "Click any numbered part of the code";
      prev.disabled = idx === 0;
      next.disabled = idx === annos.length - 1;
    }
    note.setAttribute("aria-live", "polite");
    show(0);
  }

  /* =========================================================
     Layout: sidebar, TOC, pager, progress, header state
     ========================================================= */
  function renderSidebar() {
    var host = $("[data-sidebar]");
    if (!host) return;
    var done = getDone();
    var html = '<div class="sidebar-head"><a class="brand" href="index.html"><span class="brand-mark">Go</span><span class="brand-name">Learn Go, <span>Visually</span></span></a>' +
      '<button class="icon-btn sidebar-close" type="button" data-menu-close aria-label="Close menu">' + ICON.close + "</button></div>";
    var num = 0;
    COURSE.forEach(function (t) {
      html += '<div class="side-track"><p class="side-track-title">' + esc(t.track) + '</p><ul class="side-list">';
      t.lessons.forEach(function (l) {
        num++;
        var cur = l.slug === currentSlug;
        var cls = "side-link" + (cur ? " is-current" : "") + (done.indexOf(l.slug) >= 0 ? " is-done" : "");
        html += '<li><a class="' + cls + '" href="' + l.url + '"' + (cur ? ' aria-current="page"' : "") + ">" +
          '<span class="side-num"><span>' + num + "</span></span><span>" + esc(l.title) + "</span></a>";
        if (cur) {
          var secs = $$(".lesson-section > h2[id]");
          if (secs.length) {
            html += '<ul class="side-sections">';
            secs.forEach(function (h) {
              html += '<li><a href="#' + h.id + '" data-sec="' + h.id + '">' + esc(cleanText(h)) + "</a></li>";
            });
            html += "</ul>";
          }
        }
        html += "</li>";
      });
      html += "</ul></div>";
    });
    host.innerHTML = html;
    host.setAttribute("aria-label", "Course lessons");
    var c = $(".side-link.is-current", host);
    if (c && c.scrollIntoView && host.scrollHeight > host.clientHeight) {
      host.scrollTop = Math.max(0, c.offsetTop - 120);
    }
  }

  function cleanText(h) {
    var c = h.cloneNode(true);
    $$(".anchor, .section-kicker", c).forEach(function (a) { a.remove(); });
    return c.textContent.trim();
  }

  function ensureHeadingIds() {
    var seen = {};
    $$(".lesson-section h2, .lesson-section h3").forEach(function (h) {
      if (!h.id) {
        var base = slugify(h.textContent) || "section";
        var id = base, k = 2;
        while (document.getElementById(id) || seen[id]) { id = base + "-" + k++; }
        h.id = id;
      }
      seen[h.id] = true;
      if (!h.querySelector(".anchor") && !h.closest(".viz, .stepper, .quiz, .recap, .card, details")) {
        var a = el("a", "anchor", "#");
        a.href = "#" + h.id;
        a.setAttribute("aria-label", "Link to this section");
        h.appendChild(a);
      }
    });
  }

  function renderToc() {
    var host = $("[data-toc]");
    if (!host) return;
    var hs = $$(".lesson-section > h2[id], .lesson-section > h3[id]");
    if (!hs.length) { host.remove(); return; }
    var page = (location.pathname.split("/").pop() || "index.html");
    var html = '<p class="toc-title">On this page</p><ol>';
    hs.forEach(function (h) {
      html += '<li class="lvl-' + h.tagName.charAt(1) + '"><a href="#' + h.id + '" data-sec="' + h.id + '">' + esc(cleanText(h)) + "</a></li>";
    });
    html += '</ol><div class="toc-actions"><button type="button" data-top>' + ICON.up + " Back to top</button>" +
      '<a href="' + REPO + "/blob/main/" + page + '" target="_blank" rel="noopener">' + ICON.edit + " Suggest an edit</a></div>";
    host.innerHTML = html;
    var top = $("[data-top]", host);
    if (top) top.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); });
  }

  function renderPager() {
    var host = $("[data-pager]");
    if (!host || !currentSlug) return;
    var list = allLessons();
    var idx = -1;
    list.forEach(function (l, k) { if (l.slug === currentSlug) idx = k; });
    if (idx < 0) return;
    var prev = list[idx - 1], next = list[idx + 1];
    var isDone = getDone().indexOf(currentSlug) >= 0;
    var html = '<div class="lesson-complete"><p><strong>Finished this lesson?</strong>Mark it complete to track your progress in the sidebar.</p>' +
      '<button class="btn' + (isDone ? " is-done" : " btn-primary") + '" type="button" data-complete>' + (isDone ? ICON.check + " Completed" : "Mark as complete") + "</button></div>";
    html += '<nav class="pager" aria-label="Lesson navigation">';
    if (prev) html += '<a class="prev" href="' + prev.url + '"><span class="pager-dir">← Previous</span><span class="pager-title">' + esc(prev.title) + "</span></a>";
    if (next) html += '<a class="next" href="' + next.url + '"><span class="pager-dir">Next lesson →</span><span class="pager-title">' + esc(next.title) + "</span></a>";
    html += "</nav>";
    host.innerHTML = html;
    var b = $("[data-complete]", host);
    b.addEventListener("click", function () {
      var on = getDone().indexOf(currentSlug) < 0;
      setDone(currentSlug, on);
      b.className = "btn" + (on ? " is-done" : " btn-primary");
      b.innerHTML = on ? ICON.check + " Completed" : "Mark as complete";
      renderSidebar();
      bindSidebarLinks();
    });
  }

  function bindSidebarLinks() {
    $$("[data-sidebar] a").forEach(function (a) {
      a.addEventListener("click", function () { document.body.classList.remove("nav-open"); });
    });
    var close = $("[data-menu-close]");
    if (close) close.addEventListener("click", function () { setNav(false); });
  }

  function setNav(open) {
    document.body.classList.toggle("nav-open", open);
    var t = $("[data-menu-toggle]");
    if (t) t.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function initMenu() {
    var t = $("[data-menu-toggle]");
    if (t) t.addEventListener("click", function () { setNav(!document.body.classList.contains("nav-open")); });
    if ($("[data-sidebar]") && !$(".scrim")) {
      var s = el("div", "scrim");
      s.addEventListener("click", function () { setNav(false); });
      document.body.appendChild(s);
    }
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setNav(false); });
  }

  function initScrollWatch() {
    var header = $(".site-header");
    var bar = header && $(".progress-bar", header);
    var article = $(".lesson") || $("main");
    var links = $$("[data-sec]");
    var heads = $$(".lesson-section > h2[id], .lesson-section > h3[id]");
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset;
      if (header) header.classList.toggle("is-scrolled", y > 4);
      if (bar && article) {
        var start = article.offsetTop, end = start + article.offsetHeight - window.innerHeight;
        var p = end > start ? (y - start) / (end - start) : 0;
        bar.style.transform = "scaleX(" + Math.max(0, Math.min(1, p)) + ")";
      }
      if (heads.length && links.length) {
        var line = 120, active = null;
        for (var k = 0; k < heads.length; k++) {
          if (heads[k].getBoundingClientRect().top - line <= 0) active = heads[k]; else break;
        }
        var activeH2 = null;
        if (active) {
          if (active.tagName === "H2") activeH2 = active;
          else { for (var q = heads.indexOf(active); q >= 0; q--) { if (heads[q].tagName === "H2") { activeH2 = heads[q]; break; } } }
        }
        links.forEach(function (a) {
          var id = a.getAttribute("data-sec");
          var inToc = !!a.closest("[data-toc]");
          var on = inToc ? (active && id === active.id) : (activeH2 && id === activeH2.id);
          a.classList.toggle("is-active", !!on);
        });
      }
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  function initReveal() {
    var sel = ".reveal, .lesson-section > .viz, .lesson-section > .stepper, .lesson-section > .tabs, .lesson-section > .quiz, " +
      ".lesson-section > .figure, .lesson-section > .grid-2 > *, .lesson-section > .grid-3 > *, .recap, [data-reveal-group] > *";
    var items = $$(sel);
    if (reduced || !("IntersectionObserver" in window)) { items.forEach(function (i) { i.classList.add("is-in"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.04 });
    items.forEach(function (i, k) {
      i.classList.add("reveal");
      var parent = i.parentNode;
      if (parent && (parent.classList.contains("grid-2") || parent.classList.contains("grid-3") || parent.hasAttribute("data-reveal-group"))) {
        var pos = Array.prototype.indexOf.call(parent.children, i);
        i.style.transitionDelay = Math.min(pos, 6) * 70 + "ms";
      }
      io.observe(i);
    });
  }

  /* =========================================================
     Command palette (search lessons & sections)
     ========================================================= */
  function initPalette() {
    var triggers = $$("[data-search]");
    var pal = el("div", "palette");
    pal.hidden = true;
    pal.setAttribute("role", "dialog");
    pal.setAttribute("aria-modal", "true");
    pal.setAttribute("aria-label", "Search lessons");
    pal.innerHTML = '<div class="palette-box"><div class="palette-input-wrap">' + ICON.search +
      '<input class="palette-input" type="text" placeholder="Search lessons and topics… (try “slice” or “channel”)" aria-label="Search" autocomplete="off" spellcheck="false">' +
      '<span class="kbd">Esc</span></div><ul class="palette-results" role="listbox"></ul>' +
      '<div class="palette-foot"><span><span class="kbd">↑</span> <span class="kbd">↓</span> to move</span><span><span class="kbd">Enter</span> to open</span></div></div>';
    document.body.appendChild(pal);
    var input = $(".palette-input", pal), results = $(".palette-results", pal);
    var items = [], active = 0, lastFocus = null;

    var lessons = allLessons();
    var index = lessons.map(function (l, k) {
      return { title: l.title, sub: "Lesson " + (k + 1) + " · " + l.blurb, url: l.url, hay: (l.title + " " + l.blurb + " " + l.topics).toLowerCase() };
    });
    $$(".lesson-section > h2[id], .lesson-section > h3[id]").forEach(function (h) {
      var t = cleanText(h);
      index.push({ title: t, sub: "On this page", url: "#" + h.id, hay: t.toLowerCase(), local: true });
    });

    function search(q) {
      q = q.trim().toLowerCase();
      var terms = q.split(/\s+/).filter(Boolean);
      var res = index.map(function (it) {
        if (!terms.length) return { it: it, score: it.local ? 1 : 2 };
        var score = 0;
        for (var k = 0; k < terms.length; k++) {
          var p = it.hay.indexOf(terms[k]);
          if (p < 0) return null;
          score += (it.title.toLowerCase().indexOf(terms[k]) >= 0 ? 5 : 1) + (p === 0 ? 2 : 0);
        }
        if (it.local) score += 0.5;
        return { it: it, score: score };
      }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 12);
      items = res.map(function (r) { return r.it; });
      active = 0;
      results.innerHTML = items.length ? items.map(function (it, k) {
        return '<li><a href="' + it.url + '" role="option" data-k="' + k + '"' + (k === 0 ? ' class="is-active"' : "") + ">" + esc(it.title) + "<small>" + esc(it.sub) + "</small></a></li>";
      }).join("") : '<li class="palette-empty">No matches. Try a different word.</li>';
    }
    function setActive(k) {
      var links = $$("a", results);
      if (!links.length) return;
      active = (k + links.length) % links.length;
      links.forEach(function (a, q) { a.classList.toggle("is-active", q === active); });
      links[active].scrollIntoView({ block: "nearest" });
    }
    function open() {
      lastFocus = document.activeElement;
      pal.hidden = false; input.value = ""; search("");
      setTimeout(function () { input.focus(); }, 10);
    }
    function close() { pal.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }

    input.addEventListener("input", function () { search(input.value); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { setActive(active + 1); e.preventDefault(); }
      else if (e.key === "ArrowUp") { setActive(active - 1); e.preventDefault(); }
      else if (e.key === "Enter") { var a = $$("a", results)[active]; if (a) { close(); location.href = a.getAttribute("href"); } }
      else if (e.key === "Escape") { close(); }
    });
    results.addEventListener("click", function (e) { if (e.target.closest("a")) close(); });
    pal.addEventListener("mousedown", function (e) { if (e.target === pal) close(); });
    triggers.forEach(function (t) { t.addEventListener("click", function (e) { e.preventDefault(); open(); }); });
    document.addEventListener("keydown", function (e) {
      var typing = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); pal.hidden ? open() : close(); }
      else if (e.key === "/" && !typing && pal.hidden) { e.preventDefault(); open(); }
    });
  }

  /* =========================================================
     Boot
     ========================================================= */
  function boot() {
    currentSlug = document.body.getAttribute("data-lesson");
    ensureHeadingIds();
    renderSidebar();
    bindSidebarLinks();
    renderToc();
    renderPager();
    initMenu();
    $$("[data-annotate]").forEach(initAnnotate);
    $$("pre > code").forEach(function (c) { if (!c.closest(".code-out")) highlight(c); });
    $$(".code").forEach(initCode);
    $$("[data-stepper]").forEach(initStepper);
    $$("[data-tabs]").forEach(initTabs);
    $$("[data-quiz]").forEach(initQuiz);
    $$("[data-predict]").forEach(initPredict);
    initScrollWatch();
    initPalette();
    initReveal();
    // year in footer
    $$("[data-year]").forEach(function (y) { y.textContent = new Date().getFullYear(); });
  }

  window.LGV = {
    course: COURSE,
    lessons: allLessons,
    reduced: reduced,
    $: $, $$: $$, el: el, esc: esc,
    highlight: highlight,
    stepper: initStepper,
    tabs: initTabs,
    quiz: initQuiz
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
