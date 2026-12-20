/* Home page: animated hero demo + course progress */

function initHeroDemo(root) {
  var STEP = 2300, HOLD = 2900;
  var reduced = window.LGV && LGV.reduced;
  var tabs = root.querySelectorAll(".demo-tab");
  var stages = root.querySelectorAll("[data-scene-stage]");
  var codeEl = root.querySelector('[data-role="code"]');
  var cap = root.querySelector('[data-role="caption"]');
  var cur = 0, timers = [], running = false;

  function q(sel) { return root.querySelector(sel); }
  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  // ---- scene 0: variables
  var nameBox = q('[data-k="name"]'), scoreBox = q('[data-k="score"]'), scoreVal = q('[data-role="score"]');
  // ---- scene 1: slices
  var win = q('[data-role="window"]'), c1 = q('[data-role="c1"]');
  var cells = stages[1].querySelectorAll(".cell");
  var numsLabel = q('[data-role="nums-label"]'), partLabel = q('[data-role="part-label"]');
  // ---- scene 2: channels
  var pipe = q('[data-role="pipe"]'), g1 = q('[data-role="g1"]'), g2 = q('[data-role="g2"]');
  var msg = q('[data-role="msg"]'), note = q('[data-role="main-note"]');

  function placeWindow() {
    var a = cells[1], b = cells[2];
    win.style.left = (a.offsetLeft - 7) + "px";
    win.style.width = (b.offsetLeft + b.offsetWidth - a.offsetLeft + 14) + "px";
  }

  var scenes = [
    {
      code: ['name := "Gopher"', "score := 10", "score = score + 5"],
      reset: function () {
        nameBox.classList.remove("is-in"); scoreBox.classList.remove("is-in", "is-hot", "is-pop");
        scoreVal.textContent = "10";
      },
      steps: [
        { run: function () { nameBox.classList.add("is-in"); },
          caption: "A <strong>variable</strong> is a labelled box that holds a value. Go works out from the value that <code>name</code> holds text, a <code>string</code>." },
        { run: function () { scoreBox.classList.add("is-in"); },
          caption: "<code>:=</code> creates a new variable. <code>score</code> holds the whole number 10, so its type is <code>int</code>." },
        { run: function () { scoreVal.textContent = "15"; scoreBox.classList.add("is-hot", "is-pop"); },
          caption: "A plain <code>=</code> updates an existing variable. The box keeps its name and type, and only the value changes." }
      ]
    },
    {
      code: ["nums := []int{1, 2, 3, 4}", "part := nums[1:3]", "part[0] = 99"],
      reset: function () {
        win.classList.remove("is-in"); partLabel.classList.remove("is-in"); numsLabel.classList.remove("is-in");
        c1.textContent = "2";
        cells.forEach(function (c) { c.classList.remove("is-on", "is-hot"); });
        placeWindow();
      },
      steps: [
        { run: function () { numsLabel.classList.add("is-in"); cells.forEach(function (c) { c.classList.add("is-on"); }); },
          caption: "A <strong>slice</strong> is a view onto an array that sits in memory behind it. <code>nums</code> sees all four numbers." },
        { run: function () { placeWindow(); win.classList.add("is-in"); partLabel.classList.add("is-in"); },
          caption: "<code>nums[1:3]</code> copies nothing. <code>part</code> is a window onto elements 1 and 2 of the <em>same</em> array." },
        { run: function () { c1.textContent = "99"; cells[1].classList.add("is-hot"); },
          caption: "Writing <code>part[0]</code> changes the shared array, so <code>nums</code> is now <code>[1 99 3 4]</code> as well." }
      ]
    },
    {
      code: ["ch := make(chan string)", 'go func() { ch <- "ping" }()', "msg := <-ch"],
      reset: function () {
        pipe.classList.remove("is-in"); g1.classList.remove("is-in", "is-hot"); g2.classList.remove("is-in", "is-hot");
        msg.classList.remove("go", "done"); note.textContent = "waiting…";
      },
      steps: [
        { run: function () { pipe.classList.add("is-in"); g2.classList.add("is-in"); },
          caption: "A <strong>channel</strong> is a pipe that lets two pieces of code that run at the same time pass values to each other safely." },
        { run: function () { g1.classList.add("is-in", "is-hot"); msg.classList.add("go"); },
          caption: "<code>go</code> starts a <strong>goroutine</strong>: a function that runs at the same time as <code>main</code>. It sends <code>\"ping\"</code> into the channel." },
        { run: function () { g1.classList.remove("is-hot"); msg.classList.remove("go"); msg.classList.add("done"); g2.classList.add("is-hot"); note.textContent = 'msg = "ping"'; },
          caption: "<code>main</code> waits at <code>&lt;-ch</code> until the value arrives. The two sides meet, and <code>msg</code> receives <code>\"ping\"</code>." }
      ]
    }
  ];

  function renderCode(lines) {
    var pre = document.createElement("pre");
    var c = document.createElement("code");
    c.className = "language-go";
    c.textContent = lines.join("\n");
    pre.appendChild(c);
    if (window.LGV) LGV.highlight(c);
    codeEl.innerHTML = c.innerHTML.split("\n").map(function (l) {
      return '<span class="demo-line">' + (l || " ") + "</span>";
    }).join("");
  }

  function markLine(k) {
    codeEl.querySelectorAll(".demo-line").forEach(function (l, i) {
      l.classList.toggle("is-now", i === k);
      l.classList.toggle("is-done", i < k);
    });
  }

  function progress(ms) {
    tabs.forEach(function (t, i) {
      var bar = t.querySelector(".demo-prog");
      bar.style.transition = "none";
      bar.style.transform = "scaleX(0)";
      if (i === cur && ms) {
        void bar.offsetWidth;
        bar.style.transition = "transform " + ms + "ms linear";
        bar.style.transform = "scaleX(1)";
      }
    });
  }

  function show(i, auto) {
    clearTimers();
    cur = i;
    var s = scenes[i];
    tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); });
    stages.forEach(function (st, k) { st.classList.toggle("is-on", k === i); });
    renderCode(s.code);
    s.reset();
    if (reduced) {
      s.steps.forEach(function (st) { st.run(); });
      markLine(s.steps.length - 1);
      cap.innerHTML = s.steps[s.steps.length - 1].caption;
      return;
    }
    cap.innerHTML = "&nbsp;";
    markLine(-1);
    s.steps.forEach(function (st, k) {
      later(500 + k * STEP, function () { markLine(k); st.run(); cap.innerHTML = st.caption; });
    });
    var total = 500 + s.steps.length * STEP + HOLD;
    progress(auto === false ? 0 : total);
    if (auto !== false) later(total, function () { show((cur + 1) % scenes.length, true); });
  }

  tabs.forEach(function (t, k) {
    t.addEventListener("click", function () { show(k, true); });
    t.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      var n = (k + d + tabs.length) % tabs.length;
      tabs[n].focus(); show(n, true); e.preventDefault();
    });
  });

  function start() { if (!running) { running = true; show(cur, true); } }
  function stop() { if (running) { running = false; clearTimers(); progress(0); } }
  if (reduced) {
    show(0, false);
  } else {
    // Cheap to run (one small DOM update every couple of seconds); pause only while the tab is hidden.
    start();
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
  }
  window.addEventListener("resize", function () { if (cur === 1 && win.classList.contains("is-in")) placeWindow(); });
}

function initCourseProgress() {
  var done = [];
  try { done = JSON.parse(localStorage.getItem("lgv-done") || "[]"); } catch (e) { done = []; }
  var cards = document.querySelectorAll(".lesson-card[data-slug]");
  var next = null, count = 0;
  cards.forEach(function (c) {
    if (done.indexOf(c.getAttribute("data-slug")) >= 0) { c.classList.add("is-done"); count++; }
    else if (!next) next = c;
  });
  if (!count) return;
  var box = document.querySelector("[data-progress]");
  if (box) {
    box.hidden = false;
    box.querySelector('[data-role="progress-text"]').textContent = count + " of " + cards.length + " lessons complete";
    setTimeout(function () { box.querySelector('[data-role="progress-fill"]').style.width = (100 * count / cards.length) + "%"; }, 200);
  }
  var start = document.querySelector("[data-start-link]");
  var all = document.querySelector("[data-curriculum-link]");
  if (next && start) {
    next.classList.add("is-next");
    var title = next.querySelector("h4").textContent;
    start.setAttribute("href", next.getAttribute("href"));
    start.firstChild.nodeValue = "Continue: " + title + " ";
    if (all) all.hidden = true;
  } else if (!next && start) {
    start.firstChild.nodeValue = "Review the lessons ";
    start.setAttribute("href", "#curriculum");
  }
}

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll('[data-viz="hero-demo"]').forEach(initHeroDemo);
  initCourseProgress();
});
