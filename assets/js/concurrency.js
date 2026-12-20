/* Goroutines & Channels — page visuals
   Every visual is a function initXxx(root) wired up on DOMContentLoaded. */

/* ---------- small shared helpers ---------- */
function ccReduced() { return !!(window.LGV && LGV.reduced); }

// Timers that can all be cancelled at once (used by every animated visual).
function ccTimers() {
  var list = [];
  return {
    later: function (ms, fn) { list.push(setTimeout(fn, ccReduced() ? 0 : ms)); },
    clear: function () { list.forEach(clearTimeout); list = []; }
  };
}

// Runs onTick(t) for t from 0 to total (in "model" units) over durationMs, then onDone().
// Returns a function that stops it.
function ccClock(total, durationMs, onTick, onDone) {
  var start = null, raf = null, stopped = false;
  if (ccReduced()) { onTick(total); if (onDone) onDone(); return function () {}; }
  function frame(now) {
    if (stopped) return;
    if (start === null) start = now;
    var t = Math.min(total, (now - start) / durationMs * total);
    onTick(t);
    if (t >= total) { if (onDone) onDone(); return; }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return function () { stopped = true; if (raf) cancelAnimationFrame(raf); };
}

// Segmented control: buttons with attribute attr; calls onPick(value).
function ccSeg(root, attr, onPick) {
  var btns = root.querySelectorAll("[" + attr + "]");
  btns.forEach(function (b) {
    b.addEventListener("click", function () {
      btns.forEach(function (o) {
        var on = o === b;
        o.classList.toggle("is-on", on);
        o.setAttribute("aria-pressed", on ? "true" : "false");
      });
      onPick(b.getAttribute(attr));
    });
  });
}

function ccEl(tag, cls, html) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

// Restart a CSS animation class on an element.
function ccPop(el, cls) {
  cls = cls || "is-pop";
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

function ccSetCard(card, state, text) {
  ["is-running", "is-waiting", "is-done", "is-stopped", "is-active", "is-ok", "is-empty"].forEach(function (c) {
    card.classList.remove(c);
  });
  if (state) state.split(" ").forEach(function (c) { if (c) card.classList.add("is-" + c); });
  var s = card.querySelector('[data-role="state"]');
  if (s && text != null) s.innerHTML = text;
}

/* ---------- Timeline (used by the kitchen and the WaitGroup visuals) ----------
   lanes: [{label, tone}]  scale: model units across the full width
   ticks: [{at, text}] */
function ccTimeline(host, lanes, scale, ticks, wide) {
  var body = ccEl("div", "tl-body" + (wide ? " is-wide" : ""));
  var labels = ccEl("div", "tl-labels");
  var wrap = ccEl("div", "tl-wrap");
  var tracksBox = ccEl("div", "tl-tracks");
  var tracks = [], labelEls = [];
  lanes.forEach(function (l) {
    var lab = ccEl("div", "tl-label", '<span class="tl-check" aria-hidden="true">✓</span><span>' + l.label + "</span>");
    labels.appendChild(lab);
    labelEls.push(lab);
    var tr = ccEl("div", "tl-track");
    tracksBox.appendChild(tr);
    tracks.push(tr);
  });
  var head = ccEl("div", "tl-playhead");
  var ruler = ccEl("div", "tl-ruler");
  ticks.forEach(function (tk) {
    var s = ccEl("span", null, tk.text);
    s.style.left = (tk.at / scale * 100) + "%";
    ruler.appendChild(s);
  });
  wrap.appendChild(tracksBox);
  wrap.appendChild(head);
  wrap.appendChild(ruler);
  body.appendChild(labels);
  body.appendChild(wrap);
  host.appendChild(body);

  var segs = [];
  return {
    labels: labelEls,
    plan: function (list) {
      tracks.forEach(function (t) { t.innerHTML = ""; });
      segs = list.map(function (sg) {
        var tone = sg.tone ? " tone-" + sg.tone : "";
        var g = ccEl("div", "tl-ghost" + (sg.wait ? " is-wait" : "") + tone);
        g.style.left = (sg.s / scale * 100) + "%";
        g.style.width = ((sg.e - sg.s) / scale * 100) + "%";
        var f = ccEl("div", "tl-seg" + (sg.wait ? " is-wait" : "") + tone, sg.text || "");
        f.style.left = g.style.left;
        f.setAttribute("title", sg.text || "");
        tracks[sg.lane].appendChild(g);
        tracks[sg.lane].appendChild(f);
        return { d: sg, el: f };
      });
      labelEls.forEach(function (l) { l.classList.remove("is-ready"); });
      head.classList.remove("is-on");
    },
    render: function (t, showHead) {
      segs.forEach(function (sg) {
        var w = Math.max(0, Math.min(t, sg.d.e) - sg.d.s);
        sg.el.style.width = (w / scale * 100) + "%";
      });
      head.style.left = (Math.min(t, scale) / scale * 100) + "%";
      head.classList.toggle("is-on", !!showHead);
    }
  };
}

/* =========================================================
   1. Kitchen: one dish at a time vs concurrent vs parallel
   ========================================================= */
function initKitchenViz(root) {
  var host = root.querySelector('[data-role="kt"]');
  var caption = root.querySelector('[data-role="caption"]');
  var playBtn = root.querySelector('[data-act="play"]');
  var SCALE = 14, MS_PER_MIN = 340;
  var DISHES = ["Pasta", "Salad", "Bread"];

  function w(lane, s, e, cook, text, verb) { return { lane: lane, s: s, e: e, cook: cook, tone: cook === 2 ? "violet" : "cyan", text: text, verb: verb }; }
  function wait(lane, s, e, text) { return { lane: lane, s: s, e: e, wait: true, text: text }; }
  var PLANS = {
    seq: { total: 14, cooks: 1, segs: [
      w(0, 0, 1, 1, "fill pot", "filling the pasta pot"), wait(0, 1, 5, "boiling"), w(0, 5, 6, 1, "drain", "draining the pasta"),
      w(1, 6, 8, 1, "chop", "chopping the salad"),
      w(2, 8, 10, 1, "knead", "kneading the bread"), wait(2, 10, 14, "baking")
    ] },
    conc: { total: 7, cooks: 1, segs: [
      w(0, 0, 1, 1, "fill pot", "filling the pasta pot"), wait(0, 1, 5, "boiling"), w(0, 5, 6, 1, "drain", "draining the pasta"),
      w(2, 1, 3, 1, "knead", "kneading the bread"), wait(2, 3, 7, "baking"),
      w(1, 3, 5, 1, "chop", "chopping the salad")
    ] },
    par: { total: 6, cooks: 2, segs: [
      w(0, 0, 1, 1, "fill pot", "filling the pasta pot"), wait(0, 1, 5, "boiling"), w(0, 5, 6, 1, "drain", "draining the pasta"),
      w(2, 0, 2, 2, "knead", "kneading the bread"), wait(2, 2, 6, "baking"),
      w(1, 1, 3, 1, "chop", "chopping the salad")
    ] }
  };
  var INTRO = {
    seq: "<strong>One dish at a time:</strong> the cook finishes the pasta completely before starting the salad, then finishes the salad before starting the bread. Press <strong>Play</strong>.",
    conc: "<strong>Concurrent:</strong> still one cook, but whenever a dish is only waiting (boiling or baking), the cook moves on to another dish. Press <strong>Play</strong>.",
    par: "<strong>Parallel:</strong> two cooks, each working on a different dish at the same time. Press <strong>Play</strong>."
  };
  var DONE = {
    seq: "Everything is ready after <strong>14 minutes</strong>. For 8 of those minutes the cook just stood there, waiting for water to boil and bread to bake.",
    conc: "Ready after <strong>7 minutes</strong>, with the same single cook. Only one dish is ever being worked on at once, but the waiting now overlaps with real work. That's <strong>concurrency</strong>.",
    par: "Ready after <strong>6 minutes</strong>. In the first two minutes both cooks really are working at the same moment: that's <strong>parallelism</strong>. It saved only one more minute, because most of the time was waiting, and concurrency had already filled those gaps."
  };

  host.innerHTML = "";
  var top = ccEl("div", "kt-top");
  var cooksBox = ccEl("div", "kt-cooks");
  var cookEls = [1, 2].map(function (n) {
    var c = ccEl("span", "kt-cook " + (n === 1 ? "tone-cyan" : "tone-violet"), "<i></i>Cook " + n + ": <b>ready</b>");
    cooksBox.appendChild(c);
    return c;
  });
  var clock = ccEl("span", "tl-clock", "0 min");
  clock.setAttribute("aria-live", "off");
  top.appendChild(cooksBox);
  top.appendChild(clock);
  host.appendChild(top);
  var ticks = [];
  for (var m = 0; m <= SCALE; m += 2) ticks.push({ at: m, text: m + (m === SCALE ? " min" : "") });
  var tl = ccTimeline(host, DISHES.map(function (d) { return { label: d }; }), SCALE, ticks, false);

  var mode = "seq", stop = null;

  function cookStatus(plan, t) {
    for (var n = 1; n <= 2; n++) {
      var el = cookEls[n - 1];
      el.hidden = n > plan.cooks;
      var busy = null;
      plan.segs.forEach(function (s) { if (!s.wait && s.cook === n && t >= s.s && t < s.e) busy = s; });
      el.classList.toggle("is-busy", !!busy);
      el.classList.toggle("is-idle", !busy);
      var txt = busy ? busy.verb : t <= 0 ? "ready" : t >= plan.total ? "finished" : "waiting";
      el.querySelector("b").textContent = txt;
    }
  }

  function readyDishes(plan, t) {
    DISHES.forEach(function (d, i) {
      var end = 0;
      plan.segs.forEach(function (s) { if (s.lane === i) end = Math.max(end, s.e); });
      tl.labels[i].classList.toggle("is-ready", t >= end);
    });
  }

  function draw(t, head) {
    var plan = PLANS[mode];
    tl.render(t, head);
    cookStatus(plan, t);
    readyDishes(plan, t);
    clock.textContent = Math.floor(t + 1e-6) + " min";
  }

  function reset() {
    if (stop) { stop(); stop = null; }
    tl.plan(PLANS[mode].segs);
    draw(0, false);
    caption.innerHTML = INTRO[mode];
    playBtn.disabled = false;
  }

  function play() {
    reset();
    playBtn.disabled = true;
    var plan = PLANS[mode];
    stop = ccClock(plan.total, plan.total * MS_PER_MIN, function (t) { draw(t, true); }, function () {
      draw(plan.total, false);
      clock.textContent = plan.total + " min";
      caption.innerHTML = DONE[mode];
      playBtn.disabled = false;
      stop = null;
    });
  }

  ccSeg(root, "data-mode", function (v) { mode = v; reset(); });
  playBtn.addEventListener("click", play);
  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

/* =========================================================
   2. WaitGroup timeline: one at a time vs goroutines
   ========================================================= */
function initWaitGroupViz(root) {
  var host = root.querySelector('[data-role="wt"]');
  var caption = root.querySelector('[data-role="caption"]');
  var playBtn = root.querySelector('[data-act="play"]');
  var SCALE = 600, SLOW = 5;
  var LANES = [
    { label: "main" }, { label: "photo.jpg" }, { label: "song.mp3" }, { label: "notes.txt" }
  ];
  var PLANS = {
    seq: {
      total: 600,
      segs: [
        { lane: 0, s: 0, e: 600, tone: "cyan", text: "calls download() three times" },
        { lane: 1, s: 0, e: 300, tone: "violet", text: "downloading" },
        { lane: 2, s: 300, e: 500, tone: "amber", text: "downloading" },
        { lane: 3, s: 500, e: 600, tone: "green", text: "downloading" }
      ],
      events: [
        { at: 300, out: "downloaded photo.jpg", say: "<code>photo.jpg</code> is done after 300ms. Only now can <code>main</code> start the next download." },
        { at: 500, out: "downloaded song.mp3", say: "<code>song.mp3</code> is done. One file still to go." },
        { at: 600, out: "downloaded notes.txt" },
        { at: 600, out: "one at a time: 600ms" }
      ],
      intro: "Without goroutines, <code>main</code> calls <code>download</code> three times in a row. Each call must finish before the next one starts. Press <strong>Play</strong>.",
      done: "Total: <strong>600ms</strong>, the <em>sum</em> of all three downloads. Everything ran in the main goroutine, so the <code>WaitGroup</code> wasn't needed."
    },
    go: {
      total: 300,
      segs: [
        { lane: 0, s: 0, e: 14, tone: "cyan", text: "" },
        { lane: 0, s: 14, e: 300, wait: true, text: "wg.Wait()" },
        { lane: 1, s: 0, e: 300, tone: "violet", text: "downloading" },
        { lane: 2, s: 0, e: 200, tone: "amber", text: "downloading" },
        { lane: 3, s: 0, e: 100, tone: "green", text: "downloading" }
      ],
      events: [
        { at: 0, count: 3, say: "<code>main</code> starts three goroutines with <code>wg.Go</code>, so the counter is 3. Then it blocks in <code>wg.Wait()</code>." },
        { at: 100, count: 2, out: "downloaded notes.txt", say: "<code>notes.txt</code> is done: its goroutine returns and the counter drops to 2. <code>main</code> keeps waiting." },
        { at: 200, count: 1, out: "downloaded song.mp3", say: "<code>song.mp3</code> is done: the counter drops to 1." },
        { at: 300, count: 0, out: "downloaded photo.jpg" },
        { at: 300, out: "with goroutines: 300ms" }
      ],
      intro: "<code>main</code> starts each download in its own goroutine with <code>wg.Go</code>, then waits. Watch the <code>WaitGroup</code> counter. Press <strong>Play</strong>.",
      done: "Total: <strong>300ms</strong>, the time of the <em>slowest</em> download. When the counter reached 0, <code>wg.Wait()</code> returned and <code>main</code> printed the total."
    }
  };

  host.innerHTML = "";
  var main = ccEl("div", "wt-main");
  var side = ccEl("div", "wt-side");
  host.appendChild(main);
  host.appendChild(side);
  var ticks = [];
  for (var ms = 0; ms <= SCALE; ms += 100) ticks.push({ at: ms, text: ms + (ms === SCALE ? " ms" : "") });
  var tl = ccTimeline(main, LANES, SCALE, ticks, true);
  var counter = ccEl("div", "box tone-green wt-counter", '<div class="box-name"><span>wg counter</span></div><div class="box-val">0</div>');
  var cval = counter.querySelector(".box-val");
  var term = ccEl("div", "cc-term");
  side.appendChild(counter);
  side.appendChild(term);

  var mode = "seq", stop = null, fired = 0;

  function reset() {
    if (stop) { stop(); stop = null; }
    fired = 0;
    var p = PLANS[mode];
    tl.plan(p.segs);
    tl.render(0, false);
    counter.classList.toggle("is-off", mode === "seq");
    cval.textContent = mode === "seq" ? "not used" : "0";
    term.innerHTML = '<span class="cc-prompt">$</span> go run .';
    caption.innerHTML = p.intro;
    playBtn.disabled = false;
  }

  function fire(ev) {
    if (ev.count != null) { cval.textContent = ev.count; ccPop(counter); }
    if (ev.out) term.appendChild(ccEl("div", null, LGV.esc(ev.out)));
    if (ev.say) caption.innerHTML = ev.say;
    if (ev.lane != null) tl.labels[ev.lane].classList.add("is-ready");
  }

  function play() {
    reset();
    playBtn.disabled = true;
    var p = PLANS[mode];
    stop = ccClock(p.total, p.total * SLOW, function (t) {
      tl.render(t, true);
      while (fired < p.events.length && p.events[fired].at <= t) { fire(p.events[fired]); fired++; }
      p.segs.forEach(function (s) { if (s.lane > 0 && t >= s.e) tl.labels[s.lane].classList.add("is-ready"); });
    }, function () {
      while (fired < p.events.length) { fire(p.events[fired]); fired++; }
      tl.render(p.total, false);
      p.segs.forEach(function (s) { if (s.lane > 0) tl.labels[s.lane].classList.add("is-ready"); });
      caption.innerHTML = p.done;
      playBtn.disabled = false;
      stop = null;
    });
  }

  ccSeg(root, "data-mode", function (v) { mode = v; reset(); });
  playBtn.addEventListener("click", play);
  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

/* =========================================================
   3. Unbuffered channel: a hand-to-hand handoff
   ========================================================= */
function initHandoffViz(root) {
  var chef = root.querySelector('[data-g="chef"]');
  var waiter = root.querySelector('[data-g="waiter"]');
  var track = root.querySelector(".ho-track");
  var caption = root.querySelector('[data-role="caption"]');
  var playBtn = root.querySelector('[data-act="play"]');
  var mode = "chef";
  var timers = ccTimers();

  function setTrack(cls) {
    ["is-ready", "is-moving", "is-taken", "is-meet"].forEach(function (c) { track.classList.remove(c); });
    if (cls) cls.split(" ").forEach(function (c) { track.classList.add(c); });
  }

  function reset() {
    timers.clear();
    ccSetCard(chef, "running", "cooking…");
    ccSetCard(waiter, "running", "taking an order at table 4…");
    setTrack("");
    caption.innerHTML = mode === "chef"
      ? "This time the chef reaches the channel first. Press <strong>Play</strong>."
      : "This time the waiter reaches the channel first. Press <strong>Play</strong>.";
    playBtn.disabled = false;
  }

  function play() {
    reset();
    playBtn.disabled = true;
    caption.innerHTML = "Both goroutines are busy with their own work.";
    timers.later(900, function () {
      if (mode === "chef") {
        ccSetCard(chef, "waiting", "blocked at <code>orders &lt;- \"pizza\"</code>: nobody to take it");
        setTrack("is-ready");
        caption.innerHTML = "The chef reaches <code>orders &lt;- \"pizza\"</code>. Nobody is receiving yet, and the channel can't hold the plate, so the chef <strong>blocks</strong>: it simply stops and waits.";
      } else {
        ccSetCard(waiter, "waiting", "blocked at <code>&lt;-orders</code>: nothing to take yet");
        caption.innerHTML = "The waiter reaches <code>dish := &lt;-orders</code>. Nothing has been sent yet, so the waiter <strong>blocks</strong> until the chef sends something.";
      }
    });
    timers.later(3100, function () {
      if (mode === "chef") {
        ccSetCard(waiter, "running active", "reached <code>&lt;-orders</code>");
        caption.innerHTML = "The waiter reaches <code>dish := &lt;-orders</code>. Now both sides are ready at the same time…";
      } else {
        ccSetCard(chef, "running active", "reached <code>orders &lt;- \"pizza\"</code>");
        setTrack("is-ready");
        caption.innerHTML = "The chef reaches <code>orders &lt;- \"pizza\"</code>. Now both sides are ready at the same time…";
      }
      setTrack("is-ready is-meet");
    });
    timers.later(3700, function () {
      setTrack("is-moving is-meet");
      caption.innerHTML = "…so the value passes <strong>directly</strong> from one goroutine to the other. It never sits in the channel.";
    });
    timers.later(4800, function () {
      setTrack("is-taken");
      ccSetCard(chef, "running", "free again: starts the next dish");
      ccSetCard(waiter, "running", "got <code>\"pizza\"</code>: serving it");
      caption.innerHTML = "Handoff complete, and both goroutines carry on. Whoever arrived first had to wait for the other: an unbuffered channel is a <strong>meeting point</strong> as well as a pipe.";
      playBtn.disabled = false;
    });
  }

  ccSeg(root, "data-mode", function (v) { mode = v; reset(); });
  playBtn.addEventListener("click", play);
  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

/* =========================================================
   4. Buffered channel: a shelf with 3 spaces (optionally closable)
   ========================================================= */
function initBufferViz(root) {
  var CAP = 3;
  var DISHES = ["pizza", "salad", "soup", "pasta", "cake", "tea", "pie", "rice"];
  var closable = root.hasAttribute("data-closable");
  var host = root.querySelector('[data-role="bf"]');
  var caption = root.querySelector('[data-role="caption"]');
  var sendBtn = root.querySelector('[data-act="send"]');
  var recvBtn = root.querySelector('[data-act="recv"]');
  var closeBtn = root.querySelector('[data-act="close"]');

  host.innerHTML =
    '<div class="bf-grid">' +
      '<div class="gcard tone-amber" data-g="chef"><div class="gcard-head"><span class="gcard-dot"></span><span class="gcard-name">chef</span><span class="gcard-tag">sender</span></div><div class="gcard-state" data-role="state"></div></div>' +
      '<div class="bf-chan"><div class="bf-label"><code>orders</code><span class="badge tone-coral bf-closed">closed</span></div>' +
        '<div class="cells bf-cells"></div>' +
        '<div class="bf-meta">len = <b data-role="len">0</b> · cap = ' + CAP + "</div></div>" +
      '<div class="gcard tone-cyan" data-g="waiter"><div class="gcard-head"><span class="gcard-dot"></span><span class="gcard-name">waiter</span><span class="gcard-tag">receiver</span></div><div class="gcard-state" data-role="state"></div></div>' +
    "</div>";
  var chef = host.querySelector('[data-g="chef"]');
  var waiter = host.querySelector('[data-g="waiter"]');
  var chan = host.querySelector(".bf-chan");
  var cellsBox = host.querySelector(".bf-cells");
  var lenEl = host.querySelector('[data-role="len"]');
  var cells = [];
  for (var i = 0; i < CAP; i++) {
    var c = ccEl("div", "cell is-empty tone-amber", '<span class="cell-val">·</span><span class="cell-idx"></span>');
    cellsBox.appendChild(c);
    cells.push(c);
  }

  var buf, next, closed, chefBlocked, pending, waiterBlocked, broken;

  function render(popIndex) {
    cells.forEach(function (cell, k) {
      var has = k < buf.length;
      cell.className = "cell tone-amber" + (has ? " is-on" : " is-empty");
      cell.querySelector(".cell-val").textContent = has ? buf[k] : "·";
      cell.querySelector(".cell-idx").textContent = has && k === 0 ? "next out" : "";
    });
    if (popIndex != null && cells[popIndex]) ccPop(cells[popIndex]);
    lenEl.textContent = buf.length;
    chan.classList.toggle("is-closed", closed);
    sendBtn.disabled = chefBlocked || broken;
    recvBtn.disabled = waiterBlocked || broken;
    if (closeBtn) closeBtn.disabled = chefBlocked || broken;
    caption.classList.remove("is-bad", "is-ok");
  }

  function dish() { var d = DISHES[next % DISHES.length]; next++; return d; }

  function reset() {
    buf = []; next = 0; closed = false; chefBlocked = false; pending = null; waiterBlocked = false; broken = false;
    ccSetCard(chef, "running", "cooking");
    ccSetCard(waiter, "running", "serving tables");
    render();
    caption.innerHTML = closable
      ? "Send two dishes, press <strong>Chef: close</strong>, then receive three times."
      : "Press <strong>Chef: send</strong> a few times, then try sending a fourth dish.";
  }

  function send() {
    if (closed) {
      broken = true;
      ccSetCard(chef, "stopped", "<code>panic: send on closed channel</code>");
      render();
      caption.innerHTML = "The chef sent on a <strong>closed</strong> channel, so the program panics: <code>panic: send on closed channel</code>. Once you close a channel, nobody may send on it again. Press <strong>Reset</strong> to start over.";
      caption.classList.add("is-bad");
      return;
    }
    var d = dish();
    if (waiterBlocked) {
      waiterBlocked = false;
      ccSetCard(chef, "running", 'sent "' + d + '", carried on');
      ccSetCard(waiter, "running active", 'got "' + d + '"');
      render();
      caption.innerHTML = "The waiter was already waiting, so <code>\"" + d + "\"</code> went straight to the waiter and both carried on.";
      return;
    }
    if (buf.length < CAP) {
      buf.push(d);
      ccSetCard(chef, "running", 'sent "' + d + '", back to cooking');
      render(buf.length - 1);
      caption.innerHTML = buf.length === CAP
        ? "The shelf is now <strong>full</strong> (len = cap = 3). The chef didn't have to wait for these sends. What happens on the next one?"
        : "<code>orders &lt;- \"" + d + "\"</code> didn't wait: there was a free space on the shelf, so the chef went straight back to cooking.";
      return;
    }
    chefBlocked = true;
    pending = d;
    ccSetCard(chef, "waiting", 'blocked: holding "' + d + '", no space');
    render();
    caption.innerHTML = "The shelf is full, so <code>orders &lt;- \"" + d + "\"</code> <strong>blocks</strong>. The chef waits, holding the plate, until the waiter takes one. Press <strong>Waiter: receive</strong>.";
  }

  function recv() {
    if (buf.length) {
      var d = buf.shift();
      ccSetCard(waiter, "running active", 'got "' + d + '"');
      if (chefBlocked) {
        buf.push(pending);
        chefBlocked = false;
        ccSetCard(chef, "running", 'sent "' + pending + '", back to cooking');
        render(buf.length - 1);
        caption.innerHTML = "The waiter took <code>\"" + d + "\"</code>, the oldest dish. That freed a space, so the chef's waiting send finished and <code>\"" + pending + "\"</code> went onto the shelf.";
        pending = null;
        return;
      }
      render();
      caption.innerHTML = closed
        ? "Even though the channel is closed, the dishes already on the shelf still come out first: <code>\"" + d + "\"</code>, with <code>ok == true</code>."
        : "The waiter took <code>\"" + d + "\"</code>, the dish that was put down first. Values come out in the order they went in.";
      return;
    }
    if (closed) {
      ccSetCard(waiter, "running active", 'got "" with ok == false');
      render();
      caption.innerHTML = "The channel is closed <em>and</em> empty, so the receive doesn't wait: it returns the zero value <code>\"\"</code> straight away, and <code>ok</code> is <code>false</code>. A <code>range</code> loop would stop here.";
      caption.classList.add("is-ok");
      return;
    }
    waiterBlocked = true;
    ccSetCard(waiter, "waiting", "blocked: nothing on the shelf");
    render();
    caption.innerHTML = "The shelf is empty, so <code>&lt;-orders</code> <strong>blocks</strong>. The waiter waits until the chef sends something. Press <strong>Chef: send</strong>.";
  }

  function close() {
    if (closed) {
      broken = true;
      ccSetCard(chef, "stopped", "<code>panic: close of closed channel</code>");
      render();
      caption.innerHTML = "Closing a channel twice panics: <code>panic: close of closed channel</code>. Press <strong>Reset</strong> to start over.";
      caption.classList.add("is-bad");
      return;
    }
    closed = true;
    ccSetCard(chef, "done", "closed the channel: no more dishes");
    if (waiterBlocked) {
      waiterBlocked = false;
      ccSetCard(waiter, "running active", 'got "" with ok == false');
      render();
      caption.innerHTML = "The waiter was waiting on an empty channel. Closing it wakes the waiter up with the zero value <code>\"\"</code> and <code>ok == false</code>.";
      return;
    }
    render();
    caption.innerHTML = buf.length
      ? "The channel is now <strong>closed</strong>. The " + buf.length + " dish" + (buf.length === 1 ? "" : "es") + " already on the shelf can still be received. Keep pressing <strong>Waiter: receive</strong>."
      : "The channel is now <strong>closed</strong> and empty. Try receiving, and try sending.";
  }

  sendBtn.addEventListener("click", send);
  recvBtn.addEventListener("click", recv);
  if (closeBtn) closeBtn.addEventListener("click", close);
  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

/* =========================================================
   5. select: several cases, random choice, timeout, default
   ========================================================= */
function initSelectViz(root) {
  var WAIT_MS = 3000;
  var caption = root.querySelector('[data-role="caption"]');
  var runBtn = root.querySelector('[data-act="run"]');
  var defBtn = root.querySelector('[data-act="default"]');
  var code = root.querySelector(".sl-code");
  var timerBar = root.querySelector('[data-role="timer"]');
  var srcs = {}, cases = {};
  root.querySelectorAll("[data-src]").forEach(function (s) { srcs[s.getAttribute("data-src")] = s; });
  root.querySelectorAll("[data-case]").forEach(function (c) { cases[c.getAttribute("data-case")] = c; });
  var VALUES = { orders: '"soup for table 4"', payments: '"$18 from table 2"' };
  var full = { orders: false, payments: false };
  var useDefault = false, waiting = false, stopTimer = null, picks = { orders: 0, payments: 0 };

  function slot(name, text) { srcs[name].querySelector('[data-role="slot"]').innerHTML = text; }

  function clearPicked() {
    Object.keys(cases).forEach(function (k) { cases[k].classList.remove("is-picked"); });
    Object.keys(srcs).forEach(function (k) { srcs[k].classList.remove("is-picked"); });
  }

  function renderSources() {
    ["orders", "payments"].forEach(function (n) {
      srcs[n].classList.toggle("is-full", full[n]);
      slot(n, full[n] ? "has a value" : "empty");
      srcs[n].querySelector("[data-fill]").disabled = full[n];
    });
    cases["default"].classList.toggle("is-off", !useDefault);
    defBtn.setAttribute("aria-pressed", useDefault ? "true" : "false");
  }

  function stopWaiting() {
    if (stopTimer) { stopTimer(); stopTimer = null; }
    waiting = false;
    code.classList.remove("is-waiting");
  }

  function reset() {
    stopWaiting();
    full = { orders: false, payments: false };
    picks = { orders: 0, payments: 0 };
    clearPicked();
    timerBar.style.width = "0%";
    slot("timer", "starts when select runs");
    renderSources();
    runBtn.disabled = false;
    caption.innerHTML = "Both channels are empty. Send something, or just press <strong>Run select</strong> and see what happens.";
  }

  function choose(name, why) {
    stopWaiting();
    clearPicked();
    cases[name].classList.add("is-picked");
    if (srcs[name]) srcs[name].classList.add("is-picked");
    var what;
    if (name === "orders" || name === "payments") {
      full[name] = false;
      picks[name]++;
      what = "<code>case " + (name === "orders" ? "o := &lt;-orders" : "p := &lt;-payments") + "</code> ran and received " + VALUES[name] + ".";
    } else if (name === "timer") {
      slot("timer", "fired");
      what = "<code>time.After</code> fired, so the timeout case ran: <code>timed out</code>.";
    } else {
      what = "<code>default</code> ran.";
    }
    renderSources();
    caption.innerHTML = why + " " + what;
    runBtn.disabled = false;
  }

  function run() {
    if (waiting) return;
    clearPicked();
    timerBar.style.width = "0%";
    var ready = ["orders", "payments"].filter(function (n) { return full[n]; });
    if (ready.length === 2) {
      var pick = Math.random() < 0.5 ? "orders" : "payments";
      choose(pick, "Both channels were ready, so <code>select</code> picked one <strong>at random</strong>" +
        (useDefault ? " (<code>default</code> is ignored when a case is ready)" : "") + ".");
      caption.innerHTML += " Fill both again and run a few more times: so far orders " + picks.orders + ", payments " + picks.payments + ".";
      return;
    }
    if (ready.length === 1) {
      choose(ready[0], "Only one case was ready, so <code>select</code> ran it straight away" +
        (useDefault ? " (<code>default</code> is ignored when a case is ready)" : "") + ".");
      return;
    }
    if (useDefault) {
      slot("timer", "never started");
      choose("default", "Nothing was ready, and there is a <code>default</code> case, so <code>select</code> didn't wait at all.");
      return;
    }
    waiting = true;
    runBtn.disabled = true;
    code.classList.add("is-waiting");
    slot("timer", "counting…");
    caption.innerHTML = "Nothing is ready and there's no <code>default</code>, so <code>select</code> <strong>waits</strong>. Send an order or a payment now, or let the 3-second timer run out.";
    stopTimer = ccClock(1, WAIT_MS, function (t) { timerBar.style.width = (t * 100) + "%"; }, function () {
      stopTimer = null;
      choose("timer", "Nothing arrived within 3 seconds.");
    });
  }

  root.querySelectorAll("[data-fill]").forEach(function (b) {
    b.addEventListener("click", function () {
      var n = b.getAttribute("data-fill");
      full[n] = true;
      clearPicked();
      renderSources();
      if (waiting) {
        choose(n, "A value arrived while <code>select</code> was waiting, so that case ran immediately.");
        return;
      }
      caption.innerHTML = "<code>" + n + "</code> now has a value waiting. Press <strong>Run select</strong>" +
        (full.orders && full.payments ? ". Both channels are ready: which case will run?" : ", or fill the other channel too.");
    });
  });
  defBtn.addEventListener("click", function () {
    if (waiting) return;
    useDefault = !useDefault;
    renderSources();
    caption.innerHTML = useDefault
      ? "<code>default</code> is on: if no channel is ready, <code>select</code> runs <code>default</code> instead of waiting."
      : "<code>default</code> is off: if no channel is ready, <code>select</code> waits.";
  });
  runBtn.addEventListener("click", run);
  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

/* =========================================================
   6. Data race vs mutex (step through)
   ========================================================= */
function initRaceViz(root) {
  var rc = root.querySelector(".rc");
  var caption = root.querySelector('[data-role="caption"]');
  var count = root.querySelector('[data-role="count"]');
  var nextBtn = root.querySelector('[data-act="next"]');
  var shared = root.querySelector(".rc-shared");
  var sharedVal = root.querySelector('[data-role="shared"]');
  var lock = root.querySelector('[data-role="lock"]');
  var lockText = root.querySelector('[data-role="lock-text"]');
  var G = { a: root.querySelector('[data-g="a"]'), b: root.querySelector('[data-g="b"]') };
  var ORDER = ["lock", "read", "add", "write", "unlock"];

  // One step = one thing a goroutine does. "on" lists the operations it performs in that step.
  function S(g, on, local, sh, lk, cardState, cardText, cap, tone) {
    return { g: g, on: on, local: local, shared: sh, lock: lk, state: cardState, text: cardText, cap: cap, tone: tone };
  }
  var STEPS = {
    race: [
      S("a", ["read"], "5", "5", null, "running active", "read <code>visits</code>: 5", "<strong>A reads</strong> <code>visits</code> and gets 5."),
      S("b", ["read"], "5", "5", null, "running active", "read <code>visits</code>: 5", "Before A writes anything back, <strong>B reads</strong> <code>visits</code> too. It also gets 5."),
      S("a", ["add"], "6", "5", null, "running active", "added 1 to its copy: 6", "A adds 1 to its own copy: 6. <code>visits</code> itself is still 5."),
      S("b", ["add"], "6", "5", null, "running active", "added 1 to its copy: 6", "B adds 1 to <em>its</em> copy: also 6."),
      S("a", ["write"], "6", "6", null, "done", "wrote 6. Finished.", "<strong>A writes</strong> 6 into <code>visits</code>."),
      S("b", ["write"], "6", "6", null, "done", "wrote 6. Finished.", "<strong>B writes</strong> 6 too, over A's result. Two goroutines ran <code>visits++</code>, but <code>visits</code> only went from 5 to 6: <strong>one update was lost</strong>. That's a data race.", "bad")
    ],
    mutex: [
      S("a", ["lock"], "–", "5", "a", "running active", "has the lock", "<strong>A calls <code>mu.Lock()</code></strong>. The mutex was free, so A gets it."),
      S("b", ["lock"], "–", "5", "a", "waiting", "blocked in <code>mu.Lock()</code>: A has it", "<strong>B calls <code>mu.Lock()</code></strong>, but A holds the lock, so B has to <strong>wait</strong>."),
      S("a", ["read", "add"], "6", "5", "a", "running active", "read 5, added 1: 6", "A reads <code>visits</code> (5) and adds 1 to its copy: 6. B can't interfere: it's still waiting for the lock."),
      S("a", ["write"], "6", "6", "a", "running active", "wrote 6", "A writes 6 into <code>visits</code>."),
      S("a", ["unlock"], "6", "6", "b", "done", "unlocked. Finished.", "<strong>A calls <code>mu.Unlock()</code></strong>. The lock is free again, so the waiting B gets it and continues."),
      S("b", ["read", "add"], "7", "6", "b", "running active", "read 6, added 1: 7", "B reads <code>visits</code>, which is now <strong>6</strong>, and adds 1: 7."),
      S("b", ["write", "unlock"], "7", "7", null, "done", "wrote 7, unlocked. Finished.", "B writes 7 and unlocks. Two increments, and <code>visits</code> went from 5 to <strong>7</strong>. Correct!", "ok")
    ]
  };
  var mode = "race", idx = 0;

  function resetCard(card) {
    ccSetCard(card, "running", "about to run <code>visits++</code>");
    card.querySelector('[data-role="local"]').textContent = "–";
    card.querySelectorAll("[data-op]").forEach(function (o) { o.classList.remove("is-on", "is-past"); });
  }

  function markOps(card, on) {
    var minK = 99;
    on.forEach(function (o) { minK = Math.min(minK, ORDER.indexOf(o)); });
    card.querySelectorAll("[data-op]").forEach(function (o) {
      var name = o.getAttribute("data-op");
      var isOn = on.indexOf(name) >= 0;
      o.classList.toggle("is-on", isOn);
      if (isOn) o.classList.remove("is-past");
      else if (ORDER.indexOf(name) < minK) o.classList.add("is-past");
    });
  }

  function apply(n) {
    // replay steps 0..n-1 from the start so Back/Start over are simple
    resetCard(G.a); resetCard(G.b);
    shared.classList.remove("is-hot", "is-bad");
    sharedVal.textContent = "5";
    lock.classList.remove("is-held");
    lockText.textContent = "mutex: free";
    caption.classList.remove("is-bad", "is-ok");
    var steps = STEPS[mode];
    var last = null, changed = false;
    for (var i = 0; i < n; i++) {
      var s = steps[i];
      var card = G[s.g];
      // the other goroutine stops being "active" when this one acts
      var other = card === G.a ? G.b : G.a;
      other.classList.remove("is-active");
      ccSetCard(card, s.state, s.text);
      card.querySelector('[data-role="local"]').textContent = s.local;
      markOps(card, s.on);
      changed = sharedVal.textContent !== s.shared;
      sharedVal.textContent = s.shared;
      lock.classList.toggle("is-held", !!s.lock);
      lockText.textContent = s.lock ? "mutex: held by " + s.lock.toUpperCase() : "mutex: free";
      if (s.lock === "b" && G.b.classList.contains("is-waiting")) ccSetCard(G.b, "running", "got the lock");
      last = s;
    }
    if (last) {
      var loc = G[last.g].querySelector('[data-role="local"]');
      ccPop(loc);
      if (changed) shared.classList.add("is-hot");
      if (last.tone === "bad") { shared.classList.add("is-bad"); caption.classList.add("is-bad"); }
      if (last.tone === "ok") caption.classList.add("is-ok");
      caption.innerHTML = last.cap;
    } else {
      caption.innerHTML = mode === "race"
        ? "Two goroutines are about to run <code>visits++</code> at the same moment. <code>visits</code> is 5, so afterwards it should be <strong>7</strong>. Press <strong>Next step</strong>."
        : "Same start: <code>visits</code> is 5 and two goroutines want to add 1. This time each one locks the mutex before touching <code>visits</code>. Press <strong>Next step</strong>.";
    }
    count.textContent = "Step " + n + " of " + steps.length;
    nextBtn.disabled = n >= steps.length;
  }

  function setMode(m) {
    mode = m;
    rc.classList.toggle("is-race", m === "race");
    idx = 0;
    apply(0);
  }

  ccSeg(root, "data-mode", setMode);
  nextBtn.addEventListener("click", function () { idx = Math.min(idx + 1, STEPS[mode].length); apply(idx); });
  root.querySelector('[data-act="reset"]').addEventListener("click", function () { idx = 0; apply(0); });
  setMode("race");
}

/* =========================================================
   7. Worker pool
   ========================================================= */
function initPoolViz(root) {
  var DUR = [3, 1, 2, 2, 1, 3, 1, 2, 1]; // seconds of (pretend) work per photo
  var MS_PER_SEC = 520;
  var TONES = ["cyan", "violet", "green"];
  var queue = root.querySelector('[data-role="queue"]');
  var workersBox = root.querySelector('[data-role="workers"]');
  var doneBox = root.querySelector('[data-role="done"]');
  var clock = root.querySelector('[data-role="clock"]');
  var caption = root.querySelector('[data-role="caption"]');
  var playBtn = root.querySelector('[data-act="play"]');
  var n = 3, stop = null, sched = [], total = 0, jobEls = [], workerEls = [], shown = {};

  function plan(workers) {
    var free = []; for (var w = 0; w < workers; w++) free.push(0);
    var out = [];
    DUR.forEach(function (d, j) {
      var best = 0;
      for (var k = 1; k < workers; k++) if (free[k] < free[best]) best = k;
      out.push({ job: j, w: best, s: free[best], e: free[best] + d });
      free[best] += d;
    });
    return out;
  }

  function chip(j) {
    return ccEl("span", "chip tone-amber pl-job", "photo " + (j + 1) + " <small>· " + DUR[j] + "s</small>");
  }

  function reset() {
    if (stop) { stop(); stop = null; }
    sched = plan(n);
    total = 0; sched.forEach(function (a) { total = Math.max(total, a.e); });
    queue.innerHTML = ""; doneBox.innerHTML = ""; workersBox.innerHTML = "";
    jobEls = DUR.map(function (d, j) { var c = chip(j); queue.appendChild(c); return c; });
    doneBox.appendChild(ccEl("span", "pl-empty", "nothing yet"));
    workerEls = [];
    for (var w = 0; w < n; w++) {
      var card = ccEl("div", "gcard pl-worker tone-" + TONES[w],
        '<div class="gcard-head"><span class="gcard-dot"></span><span class="gcard-name">worker ' + (w + 1) + '</span><span class="gcard-tag">goroutine</span></div>' +
        '<div class="gcard-state" data-role="state">waiting for a job</div><div class="pl-bar"><i></i></div>');
      workersBox.appendChild(card);
      workerEls.push(card);
    }
    shown = {};
    clock.textContent = "0 s";
    caption.innerHTML = "Nine photos are waiting in the <code>jobs</code> channel. Bigger photos take longer. Press <strong>Play</strong> to start " + n + " worker" + (n > 1 ? "s" : "") + ".";
    playBtn.disabled = false;
  }

  function draw(t) {
    clock.textContent = (Math.floor(t * 10 + 1e-6) / 10).toFixed(1) + " s";
    var busy = {};
    sched.forEach(function (a) {
      if (t >= a.s && !shown["s" + a.job]) {
        shown["s" + a.job] = true;
        if (jobEls[a.job].parentNode) jobEls[a.job].parentNode.removeChild(jobEls[a.job]);
        caption.innerHTML = "<strong>Worker " + (a.w + 1) + "</strong> was free, so it took <strong>photo " + (a.job + 1) + "</strong> from the channel. No one assigns jobs: whichever worker is free receives the next one.";
      }
      if (t >= a.s && t < a.e) busy[a.w] = a;
      if (t >= a.e && !shown["e" + a.job]) {
        shown["e" + a.job] = true;
        var empty = doneBox.querySelector(".pl-empty");
        if (empty) doneBox.removeChild(empty);
        var c = ccEl("span", "chip solid tone-" + TONES[a.w] + " pl-job is-in", "photo " + (a.job + 1));
        doneBox.appendChild(c);
      }
    });
    workerEls.forEach(function (card, w) {
      var a = busy[w];
      var bar = card.querySelector(".pl-bar i");
      if (a) {
        ccSetCard(card, "running", "resizing <strong>photo " + (a.job + 1) + "</strong>");
        bar.style.width = ((t - a.s) / (a.e - a.s) * 100) + "%";
      } else {
        var left = sched.some(function (x) { return x.w === w && x.s >= t; });
        ccSetCard(card, left ? "running" : (t > 0 ? "done" : ""), t > 0 && !left ? "<code>jobs</code> is closed and empty: finished" : "waiting for a job");
        bar.style.width = "0%";
      }
    });
  }

  function play() {
    reset();
    playBtn.disabled = true;
    stop = ccClock(total, total * MS_PER_SEC, draw, function () {
      draw(total);
      clock.textContent = total + " s";
      caption.innerHTML = "All 9 photos done in <strong>" + total + " seconds</strong> with " + n + " worker" + (n > 1 ? "s" : "") + "." +
        (n < 3 ? " Try more workers." : " With 1 worker it takes 16 seconds: the same code, just more goroutines receiving from the same channel.");
      playBtn.disabled = false;
      stop = null;
    });
  }

  ccSeg(root, "data-workers", function (v) { n = parseInt(v, 10); reset(); });
  playBtn.addEventListener("click", play);
  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

/* =========================================================
   8. Pipeline: generate -> square -> print
   ========================================================= */
function initPipelineViz(root) {
  var caption = root.querySelector('[data-role="caption"]');
  var playBtn = root.querySelector('[data-act="play"]');
  var out = root.querySelector('[data-role="out"]');
  var vals = root.querySelectorAll('.pp-stage [data-role="val"]');
  var links = root.querySelectorAll(".pp-link");
  var timers = ccTimers();
  var N = 5, TICK = 1000;

  function setVal(i, v, closed) {
    var el = vals[i];
    el.textContent = v;
    el.classList.toggle("is-closed", !!closed);
    if (!closed && v !== "–") ccPop(el);
  }

  function reset() {
    timers.clear();
    for (var i = 0; i < 3; i++) setVal(i, "–", false);
    out.innerHTML = '<span class="cc-prompt">$</span> go run .';
    caption.innerHTML = "Press <strong>Play</strong> to send the numbers 1 to 5 through the pipeline.";
    playBtn.disabled = false;
  }

  function tick(k) {
    // generate holds k, square holds (k-1)^2, main prints (k-2)^2
    var g = k, s = k - 1, p = k - 2;
    if (g >= 1 && g <= N) setVal(0, g); else if (g > N) setVal(0, "closed", true);
    if (s >= 1 && s <= N) { setVal(1, s * s); ccPop(links[0], "is-hot"); } else if (s > N) setVal(1, "closed", true);
    if (p >= 1 && p <= N) {
      setVal(2, p * p); ccPop(links[1], "is-hot");
      out.appendChild(ccEl("div", null, String(p * p)));
    } else if (p > N) setVal(2, "done", true);
    if (k === 1) caption.innerHTML = "<code>generate</code> sends 1 into its channel.";
    else if (k === 2) caption.innerHTML = "<code>square</code> receives 1 and sends 1 × 1 = 1 on. Meanwhile <code>generate</code> has already moved on to 2.";
    else if (k === 3) caption.innerHTML = "Now all three stages are busy at once, each with a different number: that's what makes a pipeline efficient.";
    else if (k === N + 1) caption.innerHTML = "<code>generate</code> has sent all five numbers, so it <strong>closes</strong> its channel. That will end <code>square</code>'s <code>range</code> loop.";
    else if (k === N + 2) {
      caption.innerHTML = "<code>square</code>'s loop ended, so it closed <em>its</em> channel, which ended the loop in <code>main</code>. Every goroutine finished cleanly.";
      playBtn.disabled = false;
    }
  }

  function play() {
    reset();
    playBtn.disabled = true;
    for (var k = 1; k <= N + 2; k++) {
      (function (k) { timers.later(k === 1 ? 150 : (k - 1) * TICK + 150, function () { tick(k); }); })(k);
    }
  }

  playBtn.addEventListener("click", play);
  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

/* =========================================================
   9. Scheduler stepper (G, M, P): render each step from data-gmp
   ========================================================= */
function initGmpSteps(stepper) {
  var THREAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7c4 0 4 10 8 10s4-10 8-10"/></svg>';
  stepper.querySelectorAll("[data-gmp]").forEach(function (step) {
    var st;
    try { st = JSON.parse(step.getAttribute("data-gmp")); } catch (e) { return; }
    var hot = {};
    (st.hot || []).forEach(function (h) { hot[h] = true; });
    function g(name, run) {
      return '<span class="gchip' + (run ? " is-run" : "") + (hot[name] ? " is-hot" : "") + '">' + name + "</span>";
    }
    var html = '<div class="gmp"><div class="gmp-ps">';
    st.p.forEach(function (p, i) {
      var pn = "P" + (i + 1);
      html += '<div class="gmp-p' + (hot[pn] ? " is-hot" : "") + '">' +
        '<div class="gmp-p-head"><span class="gmp-tag">' + pn + "</span></div>" +
        '<div><span class="gmp-label">running now</span><div class="gmp-row">' + (p.run ? g(p.run, true) : '<span class="gmp-none">nothing</span>') + "</div></div>" +
        '<div><span class="gmp-label">run queue</span><div class="gmp-row">' + (p.q.length ? p.q.map(function (x) { return g(x); }).join("") : '<span class="gmp-none">empty</span>') + "</div></div>" +
        '<div class="gmp-m' + (hot[p.m] ? " is-hot" : "") + '">' + THREAD + p.m + " · OS thread</div>" +
        "</div>";
    });
    html += '</div><div class="gmp-side">' +
      '<div class="gmp-area"><span class="gmp-label">waiting (channel, timer…)</span><div class="gmp-row">' +
        ((st.wait && st.wait.length) ? st.wait.map(function (x) { return g(x); }).join("") : '<span class="gmp-none">none</span>') + "</div></div>" +
      '<div class="gmp-area"><span class="gmp-label">stuck in a system call</span><div class="gmp-row">' +
        (st.sys ? g(st.sys.g) + '<span class="gmp-m' + (hot[st.sys.m] ? " is-hot" : "") + '">' + THREAD + st.sys.m + "</span>" : '<span class="gmp-none">none</span>') + "</div></div>" +
      "</div>" +
      '<div class="gmp-legend"><span><span class="gchip">G</span>goroutine</span><span><span class="gmp-m">M</span>OS thread</span><span><span class="gmp-tag">P</span>processor: runs one G at a time</span></div>' +
      "</div>";
    var vis = step.querySelector(".step-visual");
    if (vis) vis.innerHTML = html;
  });
}

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll('[data-viz="kitchen"]').forEach(initKitchenViz);
  document.querySelectorAll('[data-viz="wg-timeline"]').forEach(initWaitGroupViz);
  document.querySelectorAll('[data-viz="handoff"]').forEach(initHandoffViz);
  document.querySelectorAll('[data-viz="buffer"]').forEach(initBufferViz);
  document.querySelectorAll('[data-viz="select"]').forEach(initSelectViz);
  document.querySelectorAll('[data-viz="race"]').forEach(initRaceViz);
  document.querySelectorAll('[data-viz="pool"]').forEach(initPoolViz);
  document.querySelectorAll('[data-viz="pipeline"]').forEach(initPipelineViz);
  document.querySelectorAll(".stepper").forEach(function (s) { if (s.querySelector("[data-gmp]")) initGmpSteps(s); });
});
