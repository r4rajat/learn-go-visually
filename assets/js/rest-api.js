/* Build a REST API — page visuals */

/* Shared helper: run timed steps, honouring reduced motion. */
function restTimeline() {
  var timers = [];
  return {
    later: function (ms, fn) {
      timers.push(setTimeout(fn, window.LGV && LGV.reduced ? 0 : ms));
    },
    clear: function () {
      timers.forEach(clearTimeout);
      timers = [];
    }
  };
}

function restSetPressed(buttons, on) {
  buttons.forEach(function (b) {
    var yes = b === on;
    b.classList.toggle("is-on", yes);
    b.setAttribute("aria-pressed", yes ? "true" : "false");
  });
}

function restEsc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/* ---------------------------------------------------------------
   1. One request, one response
   --------------------------------------------------------------- */
function initHttpExchangeViz(root) {
  var SCENARIOS = {
    list: {
      method: "GET", path: "/todos", tone: "green",
      reqHeaders: ["Host: localhost:8080"], reqBody: null,
      code: "200 OK", codeTone: "green",
      resHeaders: ["Content-Type: application/json"],
      resBody: '[{"id":"1","title":"Buy milk","done":false}]',
      intro: "A <strong>GET</strong> request asks the server for something. This one asks for the list of todos. Press <strong>Send</strong>.",
      done: "<strong>200 OK</strong>: here's the list. The body is a JSON array with one todo in it."
    },
    create: {
      method: "POST", path: "/todos", tone: "amber",
      reqHeaders: ["Host: localhost:8080", "Content-Type: application/json"], reqBody: '{"title": "Walk the dog"}',
      code: "201 Created", codeTone: "green",
      resHeaders: ["Content-Type: application/json", "Location: /todos/2"],
      resBody: '{"id":"2","title":"Walk the dog","done":false}',
      intro: "A <strong>POST</strong> request sends data in its <strong>body</strong> to create something new. Press <strong>Send</strong>.",
      done: "<strong>201 Created</strong>: the server saved the todo, gave it the ID <code>\"2\"</code>, and the <code>Location</code> header says where it lives now."
    },
    missing: {
      method: "GET", path: "/todos/42", tone: "green",
      reqHeaders: ["Host: localhost:8080"], reqBody: null,
      code: "404 Not Found", codeTone: "amber",
      resHeaders: ["Content-Type: application/json"],
      resBody: '{"error":"todo not found"}',
      intro: "This asks for the todo with ID 42, which doesn't exist. Press <strong>Send</strong>.",
      done: "<strong>404 Not Found</strong>: a 4xx code means the <em>client</em> asked for something wrong. The body explains what happened."
    },
    bad: {
      method: "POST", path: "/todos", tone: "amber",
      reqHeaders: ["Host: localhost:8080", "Content-Type: application/json"], reqBody: '{"title": ""}',
      code: "400 Bad Request", codeTone: "amber",
      resHeaders: ["Content-Type: application/json"],
      resBody: '{"error":"title is required"}',
      intro: "This tries to create a todo with an empty title. Press <strong>Send</strong>.",
      done: "<strong>400 Bad Request</strong>: the server checked the input, refused it, and said why. Nothing was saved."
    },
    "delete": {
      method: "DELETE", path: "/todos/1", tone: "coral",
      reqHeaders: ["Host: localhost:8080"], reqBody: null,
      code: "204 No Content", codeTone: "green",
      resHeaders: [], resBody: null,
      intro: "A <strong>DELETE</strong> request removes the todo at that path. Press <strong>Send</strong>.",
      done: "<strong>204 No Content</strong>: it worked, and there's nothing to send back, so the response has no body at all."
    }
  };

  var picks = Array.prototype.slice.call(root.querySelectorAll("[data-pick]"));
  var wire = root.querySelector('[data-role="wire"]');
  var packet = root.querySelector('[data-role="packet"]');
  var client = root.querySelector('[data-role="client"]');
  var server = root.querySelector('[data-role="server"]');
  var reqBox = root.querySelector('[data-role="req"]');
  var resBox = root.querySelector('[data-role="res"]');
  var reqText = root.querySelector('[data-role="req-text"]');
  var resText = root.querySelector('[data-role="res-text"]');
  var caption = root.querySelector('[data-role="caption"]');
  var sendBtn = root.querySelector('[data-act="send"]');
  var tl = restTimeline();
  var current = "list";

  function setTone(el, tone) {
    el.className = el.className.replace(/\btone-\w+/g, "").trim() + " tone-" + tone;
  }

  function renderRequest(s) {
    var html = '<span class="hx-line1">' + s.method + " " + s.path + " HTTP/1.1</span>\n";
    s.reqHeaders.forEach(function (h) {
      var i = h.indexOf(":");
      html += '<span class="hx-h">' + restEsc(h.slice(0, i + 1)) + "</span>" + restEsc(h.slice(i + 1)) + "\n";
    });
    html += s.reqBody ? '<span class="hx-body">' + restEsc(s.reqBody) + "</span>" : '<span class="hx-none">(no body)</span>';
    reqText.innerHTML = html;
  }

  function renderResponse(s) {
    var html = '<span class="hx-line1">HTTP/1.1 <span class="hx-code">' + s.code + "</span></span>\n";
    s.resHeaders.forEach(function (h) {
      var i = h.indexOf(":");
      html += '<span class="hx-h">' + restEsc(h.slice(0, i + 1)) + "</span>" + restEsc(h.slice(i + 1)) + "\n";
    });
    html += s.resBody ? '<span class="hx-body">' + restEsc(s.resBody) + "</span>" : '<span class="hx-none">(no body)</span>';
    resText.innerHTML = html;
  }

  function reset() {
    tl.clear();
    var s = SCENARIOS[current];
    wire.className = "hx-wire is-idle";
    client.classList.remove("is-hot");
    server.classList.remove("is-hot");
    reqBox.classList.remove("is-hot");
    resBox.classList.remove("is-hot");
    resBox.classList.add("is-dim");
    setTone(resBox, "slate");
    renderRequest(s);
    resText.innerHTML = '<span class="hx-none">Nothing yet. Press Send.</span>';
    caption.innerHTML = s.intro;
    sendBtn.disabled = false;
  }

  function send() {
    reset();
    var s = SCENARIOS[current];
    sendBtn.disabled = true;
    client.classList.add("is-hot");
    reqBox.classList.add("is-hot");
    packet.textContent = s.method + " " + s.path;
    setTone(packet, "cyan");
    caption.innerHTML = "The client sends the request: the <strong>method</strong> and <strong>path</strong> on the first line, then headers" + (s.reqBody ? ", then the JSON <strong>body</strong>." : ". There's no body this time.");
    tl.later(500, function () { wire.className = "hx-wire is-going"; });
    tl.later(1500, function () {
      client.classList.remove("is-hot");
      server.classList.add("is-hot");
      caption.innerHTML = "The Go server finds the handler for <code>" + s.method + " " + restEsc(s.path.replace(/\/(42|1)$/, "/{id}")) + "</code>, runs it, and builds a response.";
    });
    tl.later(2700, function () {
      wire.className = "hx-wire is-idle";
      packet.textContent = s.code;
      setTone(packet, s.codeTone);
    });
    tl.later(2800, function () { wire.className = "hx-wire is-back"; });
    tl.later(3800, function () {
      server.classList.remove("is-hot");
      reqBox.classList.remove("is-hot");
      setTone(resBox, s.codeTone);
      resBox.classList.remove("is-dim");
      resBox.classList.add("is-hot");
      renderResponse(s);
      caption.innerHTML = s.done;
      sendBtn.disabled = false;
    });
    tl.later(4300, function () { wire.className = "hx-wire is-idle"; });
  }

  picks.forEach(function (b) {
    b.addEventListener("click", function () {
      current = b.getAttribute("data-pick");
      restSetPressed(picks, b);
      reset();
    });
  });
  sendBtn.addEventListener("click", send);
  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

/* ---------------------------------------------------------------
   2. Which handler runs? (outcomes checked against net/http's ServeMux)
   --------------------------------------------------------------- */
function initRouterViz(root) {
  // rows: 0 GET /todos, 1 POST /todos, 2 GET /todos/{id}, 3 PUT /todos/{id}, 4 DELETE /todos/{id}
  var REQUESTS = [
    { match: 2, near: [], result: "ok",
      html: '<span class="m tone-green">GET</span><code>/todos/{id}</code> → <code>getTodo</code>, and <code>r.PathValue("id")</code> is <code>"7"</code>',
      caption: "The method is GET and the path has two segments, <code>todos</code> and <code>7</code>. The wildcard <code>{id}</code> matches any single segment, so <code>getTodo</code> runs." },
    { match: 1, near: [], result: "ok",
      html: '<span class="m tone-amber">POST</span><code>/todos</code> → <code>createTodo</code>',
      caption: "Same path as <code>GET /todos</code>, different method. The method is part of the pattern, so each one gets its own handler." },
    { match: 0, near: [], result: "ok",
      html: '<span class="m tone-green">GET</span><code>/todos</code> → <code>listTodos</code>, which can read <code>r.URL.Query().Get("done")</code>',
      caption: "Everything after <code>?</code> is the <strong>query string</strong>. It's not part of the path, so it doesn't affect routing. The handler can read it if it wants to filter." },
    { match: -1, near: [0, 1], result: "warn",
      html: "<strong>405 Method Not Allowed</strong> · <code>Allow: GET, HEAD, POST</code>",
      caption: "The path <code>/todos</code> exists, but nothing handles DELETE on it. Go answers <strong>405</strong> and lists the methods that would work in the <code>Allow</code> header." },
    { match: -1, near: [2, 3, 4], result: "warn",
      html: "<strong>405 Method Not Allowed</strong> · <code>Allow: DELETE, GET, HEAD, PUT</code>",
      caption: "Three patterns match the path <code>/todos/7</code>, but none of them is PATCH. HEAD appears in the list because every GET pattern also answers HEAD requests." },
    { match: -1, near: [], result: "bad",
      html: "<strong>404 page not found</strong>",
      caption: "<code>{id}</code> matches exactly one segment, and this path has three. No pattern fits at all, so Go answers <strong>404</strong>." }
  ];
  var picks = Array.prototype.slice.call(root.querySelectorAll("[data-req]"));
  var rows = Array.prototype.slice.call(root.querySelectorAll("[data-row]"));
  var result = root.querySelector('[data-role="result"]');
  var caption = root.querySelector('[data-role="caption"]');
  var tl = restTimeline();

  function show(k) {
    tl.clear();
    var r = REQUESTS[k];
    rows.forEach(function (row) { row.classList.remove("is-scan", "is-match", "is-near", "is-dim"); });
    result.className = "rt-result";
    result.innerHTML = "Checking the patterns…";
    caption.innerHTML = "The router compares the request with every registered pattern.";
    rows.forEach(function (row, i) {
      tl.later(i * 140, function () {
        rows.forEach(function (o) { o.classList.remove("is-scan"); });
        row.classList.add("is-scan");
      });
    });
    tl.later(rows.length * 140 + 120, function () {
      rows.forEach(function (row, i) {
        row.classList.remove("is-scan");
        if (i === r.match) row.classList.add("is-match");
        else if (r.near.indexOf(i) >= 0) row.classList.add("is-near");
        else row.classList.add("is-dim");
      });
      result.className = "rt-result is-" + r.result;
      result.innerHTML = r.html;
      caption.innerHTML = r.caption;
    });
  }

  picks.forEach(function (b) {
    b.addEventListener("click", function () {
      restSetPressed(picks, b);
      show(parseInt(b.getAttribute("data-req"), 10));
    });
  });
  show(0);
}

/* ---------------------------------------------------------------
   3. Two requests, one store: with and without a mutex
   --------------------------------------------------------------- */
function initMutexRaceViz(root) {
  var STEPS = {
    race: [
      { who: "A", text: "reads <code>nextID</code> → 0", next: 0 },
      { who: "B", text: "reads <code>nextID</code> → 0, at the same moment", next: 0 },
      { who: "A", text: "writes <code>nextID</code> = 1, saves \"Buy milk\" as ID <code>\"1\"</code>", next: 1, todo: ["1", "Buy milk"] },
      { who: "B", text: "writes <code>nextID</code> = 1, saves \"Walk the dog\" as ID <code>\"1\"</code>", next: 1, todo: ["1", "Walk the dog"], bad: true }
    ],
    mutex: [
      { who: "A", text: "<code>mu.Lock()</code>: gets the lock", lock: "A" },
      { who: "B", text: "<code>mu.Lock()</code>: the lock is taken, so B waits", wait: true },
      { who: "A", text: "<code>nextID++</code> → 1, saves \"Buy milk\" as ID <code>\"1\"</code>", next: 1, todo: ["1", "Buy milk"] },
      { who: "A", text: "<code>mu.Unlock()</code>", lock: "" },
      { who: "B", text: "gets the lock at last", lock: "B" },
      { who: "B", text: "<code>nextID++</code> → 2, saves \"Walk the dog\" as ID <code>\"2\"</code>", next: 2, todo: ["2", "Walk the dog"] },
      { who: "B", text: "<code>mu.Unlock()</code>", lock: "" }
    ]
  };
  var mode = "race";
  var modeBtns = Array.prototype.slice.call(root.querySelectorAll("[data-mode]"));
  var log = root.querySelector('[data-role="log"]');
  var next = root.querySelector('[data-role="next"]');
  var counter = root.querySelector('[data-role="counter"]');
  var todos = root.querySelector('[data-role="todos"]');
  var lock = root.querySelector('[data-role="lock"]');
  var lockText = root.querySelector('[data-role="lock-text"]');
  var caption = root.querySelector('[data-role="caption"]');
  var playBtn = root.querySelector('[data-act="play"]');
  var tl = restTimeline();

  function reset() {
    tl.clear();
    log.innerHTML = '<li class="race-empty">Nothing has happened yet.</li>';
    next.textContent = "0";
    todos.innerHTML = "";
    lock.hidden = mode !== "mutex";
    lock.classList.remove("is-held");
    lockText.textContent = "mu: unlocked";
    counter.classList.remove("is-hot");
    caption.innerHTML = mode === "race" ?
      "Request <strong>A</strong> adds \"Buy milk\" and request <strong>B</strong> adds \"Walk the dog\". Each runs <code>nextID++</code>, which is really three steps: read, add one, write back. Press <strong>Play</strong>." :
      "Same two requests, but now each method starts with <code>s.mu.Lock()</code> and ends with <code>s.mu.Unlock()</code>. Press <strong>Play</strong>.";
    playBtn.disabled = false;
  }

  function addLine(step) {
    var empty = log.querySelector(".race-empty");
    if (empty) empty.remove();
    var li = document.createElement("li");
    if (step.bad) li.className = "is-bad";
    if (step.wait) li.className = "is-wait";
    li.innerHTML = '<span class="chip solid ' + (step.who === "A" ? "tone-cyan" : "tone-violet") + '">' + step.who + "</span><span>" + step.text + "</span>";
    log.appendChild(li);
  }

  function apply(step) {
    addLine(step);
    if (step.next !== undefined) {
      next.textContent = String(step.next);
      counter.classList.remove("is-hot");
      void counter.offsetWidth;
      counter.classList.add("is-hot");
    }
    if (step.todo) {
      var d = document.createElement("div");
      d.className = "race-todo" + (step.bad ? " is-bad" : "");
      d.innerHTML = "<b>" + restEsc(step.todo[0]) + "</b> " + restEsc(step.todo[1]);
      todos.appendChild(d);
      if (step.bad) {
        var first = todos.querySelector(".race-todo");
        if (first) first.classList.add("is-bad");
      }
    }
    if (step.lock !== undefined) {
      lock.classList.toggle("is-held", !!step.lock);
      lockText.textContent = step.lock ? "mu: held by " + step.lock : "mu: unlocked";
    }
  }

  function play() {
    reset();
    playBtn.disabled = true;
    var steps = STEPS[mode];
    steps.forEach(function (s, i) {
      tl.later(400 + i * 1000, function () { apply(s); });
    });
    tl.later(400 + steps.length * 1000, function () {
      counter.classList.remove("is-hot");
      caption.innerHTML = mode === "race" ?
        "Both todos got the ID <strong>\"1\"</strong>, and one request's update to <code>nextID</code> was lost. This is just one possible interleaving: a data race depends on timing, so the bug might show up once in a thousand requests, which is what makes it so hard to find." :
        "B waited for A to finish, so each todo got its own ID. The lock turns the read-add-write into one step that no other goroutine can interrupt.";
      playBtn.disabled = false;
    });
  }

  modeBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      mode = b.getAttribute("data-mode");
      restSetPressed(modeBtns, b);
      reset();
    });
  });
  playBtn.addEventListener("click", play);
  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

/* ---------------------------------------------------------------
   4. Middleware layers (log lines are from real runs of this lesson's server)
   --------------------------------------------------------------- */
function initMiddlewareViz(root) {
  var mode = "ok";
  var modeBtns = Array.prototype.slice.call(root.querySelectorAll("[data-mode]"));
  var L = {
    log: root.querySelector('[data-l="log"]'),
    rec: root.querySelector('[data-l="rec"]'),
    mux: root.querySelector('[data-l="mux"]'),
    h: root.querySelector('[data-l="h"]')
  };
  var out = root.querySelector('[data-role="out"]');
  var term = root.querySelector('[data-role="term"]');
  var caption = root.querySelector('[data-role="caption"]');
  var playBtn = root.querySelector('[data-act="play"]');
  var tl = restTimeline();

  function only(key) {
    Object.keys(L).forEach(function (k) { if (k !== "h") L[k].classList.toggle("is-hot", k === key); });
  }

  function line(text, err) {
    var d = document.createElement("div");
    d.textContent = text;
    if (err) d.className = "is-err";
    term.appendChild(d);
  }

  function reset() {
    tl.clear();
    only(null);
    L.h.classList.remove("is-hot", "is-bad");
    L.h.textContent = mode === "ok" ? "listTodos" : "boom handler";
    out.className = "mw-out";
    out.textContent = "Response: not sent yet";
    term.innerHTML = "";
    var path = mode === "ok" ? "GET /todos" : "GET /boom";
    caption.innerHTML = "Press <strong>Play</strong> to send <code>" + path + "</code> through the middleware.";
    playBtn.disabled = false;
  }

  function play() {
    reset();
    playBtn.disabled = true;
    var ok = mode === "ok";
    only("log");
    caption.innerHTML = "<strong>logRequests</strong> runs first. It notes the start time, wraps <code>w</code> in a <code>statusRecorder</code>, and calls <code>next.ServeHTTP</code>.";
    tl.later(1300, function () {
      only("rec");
      caption.innerHTML = "<strong>recoverPanics</strong> sets up its deferred <code>recover()</code>, then calls <code>next.ServeHTTP</code>.";
    });
    tl.later(2600, function () {
      only("mux");
      caption.innerHTML = "The <strong>ServeMux</strong> matches the pattern and calls the handler.";
    });
    tl.later(3900, function () {
      only(null);
      if (ok) {
        L.h.classList.add("is-hot");
        out.className = "mw-out is-ok";
        out.innerHTML = "Response: <strong>200 OK</strong> with the JSON list";
        caption.innerHTML = "The handler writes a <code>200</code> response. Then each function returns, so control flows back <em>out</em> through the layers.";
      } else {
        L.h.classList.add("is-bad");
        L.h.textContent = "panic!";
        caption.innerHTML = "The handler <strong>panics</strong>. Go stops running it and starts unwinding the call stack, looking for a <code>recover</code>.";
      }
    });
    tl.later(5200, function () {
      only("rec");
      if (ok) {
        caption.innerHTML = "<strong>recoverPanics</strong>: nothing went wrong, so its deferred function finds nothing to recover.";
      } else {
        line("2026/12/16 09:47:32 panic: something went badly wrong", true);
        out.className = "mw-out is-bad";
        out.innerHTML = "Response: <strong>500</strong> <code>{\"error\":\"internal server error\"}</code>";
        caption.innerHTML = "<strong>recoverPanics</strong> catches the panic in its deferred function, logs it, and writes a <code>500</code> JSON error. The panic stops here.";
      }
    });
    tl.later(6500, function () {
      only("log");
      if (ok) line("2026/12/16 06:30:55 GET /todos 200 51.76µs");
      else line("2026/12/16 09:47:32 GET /boom 500 1.525651ms");
      caption.innerHTML = "Back in <strong>logRequests</strong>, <code>next.ServeHTTP</code> returns. It reads the status from the recorder and logs the request" +
        (ok ? "." : ", <strong>including the 500</strong>, because the recovery happened inside it.") + " (These log lines are from real runs; your times will differ.)";
    });
    tl.later(7600, function () { only(null); playBtn.disabled = false; });
  }

  modeBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      mode = b.getAttribute("data-mode");
      restSetPressed(modeBtns, b);
      reset();
    });
  });
  playBtn.addEventListener("click", play);
  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

/* ---------------------------------------------------------------
   5. Swap the store behind the interface
   --------------------------------------------------------------- */
function initStoreSwapViz(root) {
  var CAPTIONS = {
    memory: "<strong>*MemoryStore</strong> is plugged in. It's fast and needs no setup, which makes it perfect for tests, but every todo is lost when the server stops.",
    mongo: "<strong>*MongoStore</strong> is plugged in. Todos live in MongoDB and survive restarts. The handlers are exactly the same code: they only ever talk to <code>TodoStore</code>."
  };
  var btns = Array.prototype.slice.call(root.querySelectorAll("[data-mode]"));
  var impls = Array.prototype.slice.call(root.querySelectorAll("[data-impl]"));
  var caption = root.querySelector('[data-role="caption"]');

  function show(mode) {
    impls.forEach(function (el) {
      var on = el.getAttribute("data-impl") === mode;
      el.classList.toggle("is-hot", on);
      el.classList.toggle("is-dim", !on);
    });
    caption.innerHTML = CAPTIONS[mode];
  }
  btns.forEach(function (b) {
    b.addEventListener("click", function () {
      restSetPressed(btns, b);
      show(b.getAttribute("data-mode"));
    });
  });
  show("memory");
}

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll('[data-viz="http-exchange"]').forEach(initHttpExchangeViz);
  document.querySelectorAll('[data-viz="router"]').forEach(initRouterViz);
  document.querySelectorAll('[data-viz="mutex-race"]').forEach(initMutexRaceViz);
  document.querySelectorAll('[data-viz="middleware"]').forEach(initMiddlewareViz);
  document.querySelectorAll('[data-viz="store-swap"]').forEach(initStoreSwapViz);
});
