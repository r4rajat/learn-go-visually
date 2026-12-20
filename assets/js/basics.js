/* Variables, Types & Control Flow — page visuals
   zero-values · fmt-verbs · if-branch · switch-day · loop-step · scope-shadow */

/* ---------- small helpers ---------- */
function bxEsc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Highlight a fragment of Go with the site's highlighter, keeping its surrounding whitespace.
function bxHl(text) {
  var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  if (!m[2]) return text;
  var pre = document.createElement("pre");
  var code = document.createElement("code");
  code.className = "language-go";
  code.textContent = m[2];
  pre.appendChild(code);
  if (window.LGV && window.LGV.highlight) window.LGV.highlight(code);
  return m[1] + code.innerHTML + m[3];
}

// Re-render a <code> element as one <span class="tl"> per line, so lines can be highlighted.
// parts: { lineNumber: [[exactText, key], ...] } wraps pieces of a line in <span class="tseg" data-seg="key">.
function bxLines(code, text, parts) {
  code.innerHTML = text.split("\n").map(function (line, k) {
    var segs = (parts && parts[k + 1]) || [];
    var html = "", rest = line;
    segs.forEach(function (sg) {
      var p = rest.indexOf(sg[0]);
      if (p < 0) return;
      html += bxHl(rest.slice(0, p)) + '<span class="tseg" data-seg="' + sg[1] + '">' + bxHl(sg[0]) + "</span>";
      rest = rest.slice(p + sg[0].length);
    });
    html += bxHl(rest);
    return '<span class="tl" data-ln="' + (k + 1) + '">' + (html || " ") + "</span>";
  }).join("");
  code.setAttribute("data-hl-done", "1");
  return Array.prototype.slice.call(code.querySelectorAll(".tl"));
}

function bxBox(name, type, val, tone, extraClass, tag) {
  return '<div class="box sm ' + tone + (extraClass ? " " + extraClass : "") + '">' +
    '<div class="box-name">' + name + ' <span class="box-type">' + type + "</span></div>" +
    '<div class="box-val">' + bxEsc(val) + "</div>" +
    (tag ? '<span class="box-tag">' + tag + "</span>" : "") + "</div>";
}

function bxOut(el, lines, animateLast) {
  if (!lines.length) { el.innerHTML = '<div class="out-empty">Nothing printed yet</div>'; return; }
  el.innerHTML = lines.map(function (t, q) {
    return '<div class="out-line' + (animateLast && q === lines.length - 1 ? " is-new" : "") + '">' + bxEsc(t) + "</div>";
  }).join("");
}

function bxSeg(group, onPick) {
  var buttons = Array.prototype.slice.call(group.querySelectorAll("button"));
  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      buttons.forEach(function (o) {
        o.classList.toggle("is-on", o === b);
        o.setAttribute("aria-pressed", o === b ? "true" : "false");
      });
      onPick(b);
    });
  });
}

// Back / Next / Play / Reset controls for a step-by-step trace.
function bxPlayer(root, opts) {
  var idx = 0, timer = null;
  var back = root.querySelector('[data-act="back"]');
  var next = root.querySelector('[data-act="next"]');
  var play = root.querySelector('[data-act="play"]');
  var reset = root.querySelector('[data-act="reset"]');
  var counter = root.querySelector('[data-role="count"]');

  function update() {
    var n = opts.count();
    back.disabled = idx === 0;
    next.disabled = idx >= n - 1;
    counter.textContent = idx === 0 ? "" : "Step " + idx + " of " + (n - 1);
  }
  function go(k, forward) {
    idx = Math.max(0, Math.min(opts.count() - 1, k));
    opts.render(idx, !!forward);
    update();
  }
  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    play.textContent = "Play";
  }
  function start() {
    if (idx >= opts.count() - 1) go(0);
    play.textContent = "Pause";
    go(idx + 1, true);
    timer = setInterval(function () {
      if (idx >= opts.count() - 1) { stop(); return; }
      go(idx + 1, true);
    }, opts.delay || 1500);
  }
  back.addEventListener("click", function () { stop(); go(idx - 1); });
  next.addEventListener("click", function () { stop(); go(idx + 1, true); });
  play.addEventListener("click", function () { if (timer) stop(); else start(); });
  reset.addEventListener("click", function () { stop(); go(0); });
  go(0);
  return { go: go, stop: stop, index: function () { return idx; } };
}

/* ---------- Zero values ---------- */
function initZeroViz(root) {
  var items = root.querySelectorAll(".zv-item");
  var caption = root.querySelector('[data-role="caption"]');
  var CAPS = {
    value: "Each variable was given a starting value, so that's what it holds.",
    zero: "No values given, so Go fills in each type's <strong>zero value</strong>: <code>0</code> for numbers, " +
      "<code>\"\"</code> (an empty string) for text, and <code>false</code> for bools. The variables are ready to use straight away."
  };
  function render(mode) {
    var zero = mode === "zero";
    items.forEach(function (it) {
      var decl = it.querySelector(".zv-decl");
      var val = it.querySelector(".box-val");
      var note = it.querySelector(".zv-note");
      var box = it.querySelector(".box");
      decl.textContent = decl.getAttribute(zero ? "data-without" : "data-with");
      val.textContent = val.getAttribute(zero ? "data-without" : "data-with");
      note.textContent = zero ? note.getAttribute("data-without") : " ";
      it.classList.toggle("is-zero", zero);
      box.classList.remove("is-pop");
      void box.offsetWidth;
      box.classList.add("is-pop");
    });
    caption.innerHTML = CAPS[mode];
  }
  bxSeg(root.querySelector(".seg"), function (b) { render(b.getAttribute("data-mode")); });
}

/* ---------- Format verb explorer (every output below was captured from a real run) ---------- */
function initFmtViz(root) {
  var VALUES = [
    { src: "42", kind: "num", type: "int" },
    { src: "3.14159", kind: "num", type: "float64" },
    { src: "\"Gopher\"", kind: "str", type: "string" },
    { src: "true", kind: "builtin", type: "bool" }
  ];
  var VERBS = ["%v", "%d", "%.2f", "%s", "%q", "%T"];
  var OUT = [
    ["42", "42", "%!f(int=42)", "%!s(int=42)", "'*'", "int"],
    ["3.14159", "%!d(float64=3.14159)", "3.14", "%!s(float64=3.14159)", "%!q(float64=3.14159)", "float64"],
    ["Gopher", "%!d(string=Gopher)", "%!f(string=Go)", "Gopher", "\"Gopher\"", "string"],
    ["true", "%!d(bool=true)", "%!f(bool=true)", "%!s(bool=true)", "%!q(bool=true)", "bool"]
  ];
  var ABOUT = [
    "<code>%v</code> prints any value in its default format. When you're not sure which verb to use, <code>%v</code> works.",
    "<code>%d</code> prints a whole number.",
    "<code>%.2f</code> prints a float rounded to 2 decimal places. Change the 2 for more or fewer places.",
    "<code>%s</code> prints a string as plain text.",
    "<code>%q</code> prints a string wrapped in double quotes, which makes empty strings and stray spaces easy to spot.",
    "<code>%T</code> prints the <em>type</em> of the value instead of the value itself."
  ];
  var v = 0, k = 0;
  var line = root.querySelector('[data-role="line"]');
  var out = root.querySelector('[data-role="out"]');
  var caption = root.querySelector('[data-role="caption"]');

  function render() {
    var val = VALUES[v], verb = VERBS[k], res = OUT[v][k];
    line.innerHTML = 'fmt.<span class="tok-fn">Printf</span>(<span class="tok-str">"</span><span class="fmt-verb">' + verb +
      '</span><span class="tok-str">\\n"</span>, <span class="fmt-arg"><span class="tok-' + val.kind + '">' + bxEsc(val.src) + "</span></span>)";
    var bad = res.indexOf("%!") === 0;
    out.innerHTML = '<div class="out-line is-new' + (bad ? " is-bad" : "") + '">' + bxEsc(res) + "</div>";
    var cap = ABOUT[k];
    if (bad) {
      cap = "<code>" + verb + "</code> doesn't fit a " + val.type + ", so instead of crashing, fmt prints <code>%!" +
        verb.slice(-1) + "(" + val.type + "=…)</code>: the verb that went wrong, and the value it got.";
      if (v === 2 && k === 2) cap += " The <code>.2</code> still applied, and cut the text down to 2 characters.";
    } else if (v === 0 && k === 4) {
      cap = "A surprise: <code>%q</code> on a whole number prints the <em>character</em> with that code, in single quotes. Character 42 is <code>*</code>.";
    } else if (v === 1 && k === 0) {
      cap = "<code>%v</code> prints every digit. To show money or measurements neatly, use <code>%.2f</code> instead.";
    } else if (v === 1 && k === 2) {
      cap = "<code>%.2f</code> rounds to 2 decimal places: 3.14159 becomes <code>3.14</code>.";
    } else if (v === 2 && k === 4) {
      cap = "<code>%q</code> wraps the string in double quotes. Handy for seeing exactly where a string starts and ends.";
    }
    caption.innerHTML = cap;
  }
  bxSeg(root.querySelector('[data-pick="value"]'), function (b) { v = +b.getAttribute("data-k"); render(); });
  bxSeg(root.querySelector('[data-pick="verb"]'), function (b) { k = +b.getAttribute("data-k"); render(); });
  render();
}

/* ---------- Which branch runs? (shared by if and switch) ---------- */
function bxMark(lines, branches, hit) {
  lines.forEach(function (l) {
    l.classList.remove("is-run", "is-skip");
    var old = l.querySelector(".tl-badge");
    if (old) old.parentNode.removeChild(old);
  });
  branches.forEach(function (b, k) {
    var cond = lines[b.cond - 1], body = lines[b.body - 1];
    var state = k < hit ? "false" : k === hit ? "true" : "skip";
    var label = state === "false" ? b.no : state === "true" ? b.yes : "not checked";
    cond.insertAdjacentHTML("beforeend", '<span class="tl-badge is-' + state + '">' + label + "</span>");
    if (state === "true") body.classList.add("is-run");
    else body.classList.add("is-skip");
    if (state === "skip") cond.classList.add("is-skip");
  });
}

function initIfViz(root) {
  var code = root.querySelector(".tcode code");
  var lines = bxLines(code, code.textContent);
  var input = root.querySelector('[data-role="input"]');
  var shown = root.querySelector('[data-role="val"]');
  var out = root.querySelector('[data-role="out"]');
  var caption = root.querySelector('[data-role="caption"]');
  var B = [
    { cond: 1, body: 2, max: 0, yes: "true", no: "false", say: "Freezing! Wear a heavy coat." },
    { cond: 3, body: 4, max: 15, yes: "true", no: "false", say: "Chilly. Take a jacket." },
    { cond: 5, body: 6, max: 25, yes: "true", no: "false", say: "Nice weather. Enjoy it!" },
    { cond: 7, body: 8, max: null, yes: "runs", no: "", say: "Hot! Drink plenty of water." }
  ];
  function test(t, k) { return "<code>" + t + " &lt; " + B[k].max + "</code>"; }
  var last = -1;
  function render() {
    var t = parseInt(input.value, 10);
    shown.textContent = t;
    var hit = 0;
    while (B[hit].max !== null && !(t < B[hit].max)) hit++;
    bxMark(lines, B, hit);
    bxOut(out, [B[hit].say], hit !== last);
    last = hit;
    var falses = [];
    for (var k = 0; k < hit; k++) falses.push(test(t, k));
    var cap;
    if (hit === 0) {
      cap = test(t, 0) + " is true, so the first block runs. Go doesn't even look at the other conditions.";
    } else if (B[hit].max === null) {
      cap = "All three conditions are false (" + falses.join(", ") + "), so the <code>else</code> block runs.";
    } else {
      cap = falses.join(" and ") + (falses.length > 1 ? " are" : " is") + " false, so Go checks the next condition. " +
        test(t, hit) + " is true, so that block runs and the rest are skipped.";
    }
    caption.innerHTML = cap;
  }
  input.addEventListener("input", render);
  render();
}

function initSwitchViz(root) {
  var code = root.querySelector(".tcode code");
  var lines = bxLines(code, code.textContent);
  var shown = root.querySelector('[data-role="val"]');
  var out = root.querySelector('[data-role="out"]');
  var caption = root.querySelector('[data-role="caption"]');
  var B = [
    { cond: 2, body: 3, vals: ["Saturday", "Sunday"], yes: "match", no: "no match", say: "Weekend! Sleep in." },
    { cond: 4, body: 5, vals: ["Friday"], yes: "match", no: "no match", say: "Almost the weekend." },
    { cond: 6, body: 7, vals: null, yes: "runs", no: "", say: "Work day. Set an alarm." }
  ];
  function render(day, animate) {
    shown.textContent = '"' + day + '"';
    var hit = 0;
    while (B[hit].vals && B[hit].vals.indexOf(day) < 0) hit++;
    bxMark(lines, B, hit);
    bxOut(out, [B[hit].say], animate);
    var d = "<code>\"" + day + "\"</code>";
    if (hit === 0) {
      caption.innerHTML = d + " matches the first case, so Go runs it and leaves the switch. The other cases aren't checked.";
    } else if (hit === 1) {
      caption.innerHTML = d + " doesn't match the first case, but it matches the second, so that one runs. <code>default</code> is never reached.";
    } else {
      caption.innerHTML = d + " doesn't match any case, so the <code>default</code> case runs.";
    }
  }
  bxSeg(root.querySelector('[data-role="days"]'), function (b) { render(b.getAttribute("data-day"), true); });
  render("Saturday", false);
}

/* ---------- for loop, step by step ---------- */
function initLoopViz(root) {
  var code = root.querySelector(".tcode code");
  var lines = bxLines(code, code.textContent, { 1: [["i := 1", "init"], ["i <= 3", "cond"], ["i++", "post"]] });
  var segs = {};
  code.querySelectorAll(".tseg").forEach(function (s) { segs[s.getAttribute("data-seg")] = s; });
  var phases = root.querySelectorAll("[data-phase]");
  var vars = root.querySelector('[data-role="vars"]');
  var out = root.querySelector('[data-role="out"]');
  var caption = root.querySelector('[data-role="caption"]');

  // Build the steps by simulating the loop (the output matches the verified program below the visual).
  var steps = [{ out: [], cap: "The loop hasn't started yet. Press <strong>Next step</strong>, or <strong>Play</strong> to watch it run." }];
  var i = 1, printed = [];
  steps.push({ seg: "init", line: 1, phase: 0, i: 1, pop: true, out: [],
    cap: "<strong>Start.</strong> <code>i := 1</code> runs once, before anything else. It creates the variable <code>i</code>." });
  for (;;) {
    var ok = i <= 3;
    steps.push({ seg: "cond", line: 1, phase: 1, i: i, check: [i + " <= 3", ok], out: printed.slice(),
      cap: ok ? "<strong>Check.</strong> Is <code>i &lt;= 3</code>? " + i + " is, so the check is <strong>true</strong> and the body runs."
              : "<strong>Check.</strong> Is <code>i &lt;= 3</code>? 4 isn't, so the check is <strong>false</strong> and the loop stops." });
    if (!ok) break;
    printed = printed.concat(["Lap " + i]);
    steps.push({ line: 2, phase: 2, i: i, out: printed.slice(), fresh: true,
      cap: "<strong>Body.</strong> The code between the braces runs and prints <code>Lap " + i + "</code>." });
    i++;
    steps.push({ seg: "post", line: 1, phase: 3, i: i, pop: true, out: printed.slice(),
      cap: "<strong>Step.</strong> <code>i++</code> adds one, so <code>i</code> is now " + i + ". Then it's back to the check." });
  }
  steps.push({ line: 4, phase: -1, gone: true, out: printed.concat(["Finished!"]), fresh: true,
    cap: "The loop is over, so the program carries on after the closing brace and prints <code>Finished!</code>. <code>i</code> belonged to the loop, so it no longer exists." });

  function render(k, forward) {
    var s = steps[k];
    lines.forEach(function (l, q) { l.classList.toggle("is-cur", s.line === q + 1); });
    Object.keys(segs).forEach(function (key) { segs[key].classList.toggle("is-hot", s.seg === key); });
    phases.forEach(function (p) { p.classList.toggle("is-on", +p.getAttribute("data-phase") === s.phase); });
    var h;
    if (s.i != null) h = bxBox("i", "int", s.i, "tone-cyan", forward && s.pop ? "is-pop" : "");
    else h = '<span class="trace-empty">' + (s.gone ? "<code>i</code> no longer exists" : "No variables yet") + "</span>";
    if (s.check) {
      h += '<span class="check-chip ' + (s.check[1] ? "is-true" : "is-false") + '"><code>' + bxEsc(s.check[0]) + "</code> is " +
        (s.check[1] ? "true" : "false") + "</span>";
    }
    vars.innerHTML = h;
    bxOut(out, s.out, forward && s.fresh);
    caption.innerHTML = s.cap;
  }
  bxPlayer(root, { count: function () { return steps.length; }, render: render, delay: 1500 });
}

/* ---------- Scope & shadowing ---------- */
function initScopeViz(root) {
  var code = root.querySelector(".tcode code");
  var base = code.textContent;
  var scopes = root.querySelector('[data-role="scopes"]');
  var out = root.querySelector('[data-role="out"]');
  var caption = root.querySelector('[data-role="caption"]');
  var mode = "shadow", lines = [], steps = [];

  function build() {
    var sh = mode === "shadow";
    lines = bxLines(code, sh ? base : base.replace("price := price - 20", "price = price - 20"));
    var P = function (v, st) { return { n: "price", t: "int", v: v, tone: "tone-cyan", st: st }; };
    var M = function (st) { return { n: "member", t: "bool", v: "true", tone: "tone-green", st: st }; };
    var after = sh ? 100 : 80;
    steps = [
      { outer: [], inner: null, out: [], cap: "Press <strong>Next step</strong> to run the code one line at a time." },
      { line: 1, outer: [P(100, "new")], inner: null, out: [],
        cap: "<code>price := 100</code> creates <code>price</code> in the function's block." },
      { line: 2, outer: [P(100), M("new")], inner: null, out: [],
        cap: "<code>member := true</code> creates a second variable in the same block." },
      { line: 4, outer: [P(100), M()], inner: [], innerNew: true, out: [],
        cap: "<code>member</code> is true, so Go enters the <code>if</code> block. The block is a new, inner scope, and it can see the variables outside it." },
      sh ? { line: 5, outer: [P(100, "hidden"), M()], inner: [{ n: "price", t: "int", v: 80, tone: "tone-amber", st: "new" }], out: [],
             cap: "<code>:=</code> creates a <strong>new</strong> <code>price</code> inside the block, worth the outer price minus 20. Until the closing brace, the name <code>price</code> means this new one. The outer <code>price</code> is hidden, and still 100." }
         : { line: 5, outer: [P(80, "changed"), M()], inner: [], out: [],
             cap: "<code>=</code> doesn't create anything. It changes the <code>price</code> that already exists outside the block: 100 − 20 = 80." },
      { line: 6, outer: sh ? [P(100, "hidden"), M()] : [P(80), M()], inner: sh ? [{ n: "price", t: "int", v: 80, tone: "tone-amber" }] : [],
        out: ["inside: 80"], fresh: true,
        cap: sh ? "Inside the block, <code>price</code> means the inner variable, so this prints 80." : "There's only one <code>price</code>, and it's 80." },
      { line: 7, outer: [P(after), M()], inner: null, out: ["inside: 80"],
        cap: sh ? "The block ends, and everything declared inside it disappears, including the inner <code>price</code>. The outer one was never touched."
                : "The block ends. It didn't declare anything, so nothing disappears." },
      { line: 8, outer: [P(after), M()], inner: null, out: ["inside: 80", "outside: " + after], fresh: true,
        cap: sh ? "<code>outside: 100</code>: the member discount was lost. This is the shadowing bug. Switch to <strong>price = …</strong> to see the fix."
                : "<code>outside: 80</code>: the discount stuck, because there was only ever one <code>price</code>." }
    ];
  }

  function boxes(list, forward) {
    if (!list.length) return '<span class="trace-empty">No variables in this block</span>';
    return list.map(function (b) {
      var cls = b.st === "hidden" ? "is-shadowed" : (forward && (b.st === "new" || b.st === "changed")) ? "is-pop" : "";
      if (b.st === "changed") cls += " is-hot";
      return bxBox(b.n, b.t, b.v, b.tone, cls, b.st === "hidden" ? "hidden" : "");
    }).join("");
  }

  function render(k, forward) {
    var s = steps[k];
    lines.forEach(function (l, q) { l.classList.toggle("is-cur", s.line === q + 1); });
    var h = '<div class="scope tone-slate"><span class="scope-label">func main() { … }</span><div class="scope-vars">' + boxes(s.outer, forward) + "</div>";
    if (s.inner) {
      h += '<div class="scope tone-violet' + (forward && s.innerNew ? " is-new" : "") + '"><span class="scope-label">if member { … }</span>' +
        '<div class="scope-vars">' + boxes(s.inner, forward) + "</div></div>";
    }
    scopes.innerHTML = h + "</div>";
    bxOut(out, s.out, forward && s.fresh);
    caption.innerHTML = s.cap;
  }

  build();
  var player = bxPlayer(root, { count: function () { return steps.length; }, render: render, delay: 1700 });
  bxSeg(root.querySelector(".seg"), function (b) {
    mode = b.getAttribute("data-mode");
    player.stop();
    build();
    player.go(player.index());
  });
}

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll('[data-viz="zero-values"]').forEach(initZeroViz);
  document.querySelectorAll('[data-viz="fmt-verbs"]').forEach(initFmtViz);
  document.querySelectorAll('[data-viz="if-branch"]').forEach(initIfViz);
  document.querySelectorAll('[data-viz="switch-day"]').forEach(initSwitchViz);
  document.querySelectorAll('[data-viz="loop-step"]').forEach(initLoopViz);
  document.querySelectorAll('[data-viz="scope-shadow"]').forEach(initScopeViz);
});

/* ---------- Preserved visuals: for-range & Functions ---------- */
function initRangeDecompViz(root) {
  var MODES = {
    slice: {
      expr: 'for i, v := range []string{"a", "b", "c"}',
      kLabel: "index", vLabel: "element",
      kType: "int", vType: "string",
      pairs: [["0", '"a"'], ["1", '"b"'], ["2", '"c"']],
      cap: "Type: <strong>slice</strong>. <code>range</code> yields the <strong>index</strong> and a copy of the <strong>element</strong>, in order from 0 to 2."
    },
    map: {
      expr: 'for k, v := range map[string]int{"x": 1, "y": 2}',
      kLabel: "key", vLabel: "value",
      kType: "string", vType: "int",
      pairs: [['"x"', "1"], ['"y"', "2"]],
      cap: "Type: <strong>map</strong>. <code>range</code> yields each <strong>key</strong> and <strong>value</strong>. Go deliberately randomizes map iteration order — don't rely on getting <code>\"x\"</code> before <code>\"y\"</code>."
    },
    string: {
      expr: 'for pos, r := range "Hi"',
      kLabel: "byte offset", vLabel: "rune",
      kType: "int", vType: "rune",
      pairs: [["0", "'H' (72)"], ["1", "'i' (105)"]],
      cap: "Type: <strong>string</strong>. <code>range</code> decodes UTF-8 and yields the starting <strong>byte offset</strong> and the Unicode code point (<strong>rune</strong>). For multi-byte characters, the byte offset jumps by more than 1."
    }
  };
  var exprEl = root.querySelector('[data-role="expr"]');
  var pairsEl = root.querySelector('[data-role="pairs"]');
  var caption = root.querySelector('[data-role="caption"]');

  function render(mode) {
    var m = MODES[mode];
    exprEl.textContent = m.expr;
    pairsEl.innerHTML = m.pairs.map(function (p) {
      return '<div class="rd-pair">' +
        bxBox(m.kLabel, m.kType, p[0], "tone-cyan") +
        bxBox(m.vLabel, m.vType, p[1], "tone-amber") +
        "</div>";
    }).join("");
    caption.innerHTML = m.cap;
  }
  bxSeg(root.querySelector(".seg"), function (b) { render(b.getAttribute("data-mode")); });
  render("slice");
}

function initFnFlowViz(root) {
  var inA = root.querySelector('[data-role="in-a"]');
  var inB = root.querySelector('[data-role="in-b"]');
  var arrowIn = root.querySelector('[data-role="arrow-in"]');
  var core = root.querySelector('[data-role="core"]');
  var coreSub = root.querySelector('[data-role="core-sub"]');
  var arrowOut = root.querySelector('[data-role="arrow-out"]');
  var outQ = root.querySelector('[data-role="out-q"]');
  var outR = root.querySelector('[data-role="out-r"]');
  var caption = root.querySelector('[data-role="caption"]');

  var steps = [
    { a: "17", b: "5", sub: "ready to run", q: "?", r: "?", dimOut: true,
      cap: "Press <strong>Next step</strong> or <strong>Play</strong> to call <code>q, r := divmod(17, 5)</code>." },
    { a: "17", b: "5", sub: "receiving a, b", q: "?", r: "?", hotIn: true, dimOut: true,
      cap: "The arguments <code>17</code> and <code>5</code> are copied into the parameters <code>a</code> and <code>b</code>." },
    { a: "17", b: "5", sub: "17 / 5 = 3, 17 % 5 = 2", q: "?", r: "?", hotCore: true, dimOut: true,
      cap: "Inside <code>divmod</code>, integer division gives quotient <code>3</code> and the remainder operator <code>%</code> gives <code>2</code>." },
    { a: "17", b: "5", sub: "returns (int, int)", q: "3", r: "2", hotOut: true,
      cap: "<code>return a / b, a % b</code> sends <strong>both values</strong> back at once: <code>q</code> gets <code>3</code> and <code>r</code> gets <code>2</code>." }
  ];

  function render(k, forward) {
    var s = steps[k];
    inA.querySelector(".box-val").textContent = s.a;
    inB.querySelector(".box-val").textContent = s.b;
    outQ.querySelector(".box-val").textContent = s.q;
    outR.querySelector(".box-val").textContent = s.r;
    coreSub.textContent = s.sub;
    inA.classList.toggle("is-hot", !!s.hotIn);
    inB.classList.toggle("is-hot", !!s.hotIn);
    arrowIn.classList.toggle("is-hot", !!s.hotIn);
    core.classList.toggle("is-hot", !!s.hotCore);
    arrowOut.classList.toggle("is-hot", !!s.hotOut);
    outQ.classList.toggle("is-dim", !!s.dimOut);
    outR.classList.toggle("is-dim", !!s.dimOut);
    outQ.classList.toggle("is-hot", !!s.hotOut);
    outR.classList.toggle("is-hot", !!s.hotOut);
    if (forward && s.hotOut) {
      outQ.classList.remove("is-pop");
      outR.classList.remove("is-pop");
      void outQ.offsetWidth;
      outQ.classList.add("is-pop");
      outR.classList.add("is-pop");
    }
    caption.innerHTML = s.cap;
  }
  bxPlayer(root, { count: function () { return steps.length; }, render: render, delay: 1400 });
}

function initClosureCapViz(root) {
  var outerBox = root.querySelector('[data-role="outer"]');
  var outerLabel = root.querySelector('[data-role="outer-label"]');
  var outerVars = root.querySelector('[data-role="outer-vars"]');
  var linkArrow = root.querySelector('[data-role="link-arrow"]');
  var linkText = root.querySelector('[data-role="link-text"]');
  var closureBox = root.querySelector('[data-role="closure"]');
  var closureBody = root.querySelector('[data-role="closure-body"]');
  var out = root.querySelector('[data-role="out"]');
  var caption = root.querySelector('[data-role="caption"]');

  var steps = [
    { outerLabel: "makeTripler()", vars: [], outerDim: false, link: false, linkTxt: "waiting",
      fnText: "not returned yet", out: [],
      cap: "Press <strong>Next step</strong> to call <code>triple := makeTripler()</code>." },
    { outerLabel: "makeTripler() — running", vars: [{ n: "multiplier", t: "int", v: "3", tone: "tone-amber", pop: true }],
      outerHot: true, link: false, linkTxt: "creates",
      fnText: "func(x int) int { return multiplier * x }", out: [],
      cap: "<code>makeTripler()</code> creates a local variable <code>multiplier</code> set to <code>3</code>." },
    { outerLabel: "captured env (outer returned!)", vars: [{ n: "multiplier", t: "int", v: "3", tone: "tone-amber" }],
      outerDim: false, link: true, linkTxt: "keeps ref", closureHot: true,
      fnText: "triple := func(x int) int { return multiplier * x }", out: [],
      cap: "<code>makeTripler()</code> returns, yet <code>multiplier</code> stays alive because the returned function <strong>closes over</strong> it." },
    { outerLabel: "captured env (still alive)", vars: [{ n: "multiplier", t: "int", v: "3", tone: "tone-amber", hot: true }],
      link: true, linkTxt: "reads 3", closureHot: true,
      fnText: "triple(7) → 3 * 7 = 21", out: ["21"], fresh: true,
      cap: "Calling <code>triple(7)</code> reads the captured <code>multiplier</code> (<code>3</code>) and prints <code>21</code>." },
    { outerLabel: "captured env (still alive)", vars: [{ n: "multiplier", t: "int", v: "3", tone: "tone-amber", hot: true }],
      link: true, linkTxt: "reads 3", closureHot: true,
      fnText: "triple(3) → 3 * 3 = 9", out: ["21", "9"], fresh: true,
      cap: "Calling <code>triple(3)</code> uses that exact same captured <code>multiplier</code> and prints <code>9</code>." }
  ];

  function render(k, forward) {
    var s = steps[k];
    outerLabel.textContent = s.outerLabel;
    outerVars.innerHTML = s.vars.length
      ? s.vars.map(function (v) {
          var cls = (v.hot ? "is-hot" : "") + (forward && v.pop ? " is-pop" : "");
          return bxBox(v.n, v.t, v.v, v.tone, cls.trim());
        }).join("")
      : '<span class="trace-empty">Not called yet</span>';
    outerBox.classList.toggle("is-hot", !!s.outerHot);
    outerBox.classList.toggle("is-dim", !!s.outerDim);
    linkArrow.classList.toggle("is-hot", !!s.link);
    linkText.textContent = s.linkTxt;
    closureBox.classList.toggle("is-hot", !!s.closureHot);
    closureBody.textContent = s.fnText;
    bxOut(out, s.out, forward && s.fresh);
    caption.innerHTML = s.cap;
  }
  bxPlayer(root, { count: function () { return steps.length; }, render: render, delay: 1600 });
}

function initDeferStackViz(root) {
  var code = root.querySelector(".tcode code");
  var lines = bxLines(code, code.textContent);
  var stackEl = root.querySelector('[data-role="stack"]');
  var labelEl = root.querySelector('[data-role="label"]');
  var out = root.querySelector('[data-role="out"]');
  var caption = root.querySelector('[data-role="caption"]');

  var frames = [
    { txt: 'fmt.Println("cleanup file")', tone: "tone-coral", tag: "push 1" },
    { txt: 'fmt.Println("release lock")', tone: "tone-amber", tag: "push 2" },
    { txt: 'fmt.Println("close connection")', tone: "tone-cyan", tag: "push 3" }
  ];

  var steps = [
    { line: 1, stack: [], label: "0 deferred", out: [],
      cap: "<code>main()</code> starts. Press <strong>Next step</strong> or <strong>Play</strong> to watch calls get pushed and popped." },
    { line: 2, stack: [0], hot: 0, label: "pushing (1 / 3)", out: [],
      cap: "<code>defer</code> saves <code>cleanup file</code> onto the bottom of the stack. It does not run yet." },
    { line: 3, stack: [0, 1], hot: 1, label: "pushing (2 / 3)", out: [],
      cap: "<code>release lock</code> is pushed on top of <code>cleanup file</code>." },
    { line: 4, stack: [0, 1, 2], hot: 2, label: "pushing (3 / 3)", out: [],
      cap: "<code>close connection</code> is pushed on top. Now the stack holds 3 deferred calls." },
    { line: 6, stack: [0, 1, 2], label: "main body runs", out: ["main work"], fresh: true,
      cap: "Normal code runs first, so <code>main work</code> is printed while all three defers wait." },
    { line: 7, stack: [0, 1], popTxt: "pop 3rd", label: "returning (2 left)", out: ["main work", "close connection"], fresh: true,
      cap: "<code>main()</code> is returning. Go pops the <strong>top</strong> call first (last in, first out): <code>close connection</code>." },
    { line: 7, stack: [0], label: "returning (1 left)", out: ["main work", "close connection", "release lock"], fresh: true,
      cap: "Next off the top of the stack: <code>release lock</code>." },
    { line: 7, stack: [], label: "stack empty — done", out: ["main work", "close connection", "release lock", "cleanup file"], fresh: true,
      cap: "Finally the bottom call runs: <code>cleanup file</code>. Now the stack is empty and <code>main()</code> exits." }
  ];

  function render(k, forward) {
    var s = steps[k];
    lines.forEach(function (l, q) { l.classList.toggle("is-cur", s.line === q + 1); });
    labelEl.textContent = s.label;
    if (!s.stack.length) {
      stackEl.innerHTML = '<span class="trace-empty">' + (k >= 7 ? "All deferred calls have run" : "Stack is empty") + "</span>";
    } else {
      stackEl.innerHTML = s.stack.map(function (idx) {
        var f = frames[idx];
        var cls = "frame " + f.tone + (s.hot === idx ? " is-hot" : "");
        return '<div class="' + cls + '"><span class="df-frame-tag">' + f.tag + "</span>" + bxEsc(f.txt) + "</div>";
      }).join("");
    }
    bxOut(out, s.out, forward && s.fresh);
    caption.innerHTML = s.cap;
  }
  bxPlayer(root, { count: function () { return steps.length; }, render: render, delay: 1500 });
}

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll('[data-viz="range-decomp"]').forEach(initRangeDecompViz);
  document.querySelectorAll('[data-viz="fn-flow"]').forEach(initFnFlowViz);
  document.querySelectorAll('[data-viz="closure-cap"]').forEach(initClosureCapViz);
  document.querySelectorAll('[data-viz="defer-stack"]').forEach(initDeferStackViz);
});
