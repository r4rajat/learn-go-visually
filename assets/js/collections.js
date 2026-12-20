/* Arrays, Slices & Maps — page visuals */

function clReduced() { return !!(window.LGV && window.LGV.reduced); }

function clEsc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function clCell(val, idx, extra) {
  return '<div class="cell' + (extra ? " " + extra : "") + '"><span class="cell-val">' + clEsc(val) +
    '</span><span class="cell-idx">' + idx + "</span></div>";
}

/* Split a JS string into runes with their UTF-8 bytes (same rules as Go). */
function clRunes(str) {
  var out = [], i = 0, off = 0;
  while (i < str.length) {
    var c = str.charCodeAt(i), cp = c, len = 1;
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
      var d = str.charCodeAt(i + 1);
      if (d >= 0xDC00 && d <= 0xDFFF) { cp = (c - 0xD800) * 0x400 + (d - 0xDC00) + 0x10000; len = 2; }
    }
    if (cp >= 0xD800 && cp <= 0xDFFF) cp = 0xFFFD; // lone surrogate: Go uses the replacement character
    var b;
    if (cp < 0x80) b = [cp];
    else if (cp < 0x800) b = [0xC0 | (cp >> 6), 0x80 | (cp & 63)];
    else if (cp < 0x10000) b = [0xE0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63)];
    else b = [0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63)];
    var hex = cp.toString(16).toUpperCase();
    while (hex.length < 4) hex = "0" + hex;
    out.push({ ch: str.substr(i, len), cp: "U+" + hex, bytes: b, start: off });
    off += b.length;
    i += len;
  }
  return out;
}

/* ---------- Copying an array ---------- */
function initArrayCopyViz(root) {
  var A = [90, 75, 88];
  var aRow = root.querySelector('[data-role="a"]');
  var bRow = root.querySelector('[data-role="b"]');
  var bWrap = root.querySelector('[data-role="b-row"]');
  var caption = root.querySelector('[data-role="caption"]');
  var copyBtn = root.querySelector('[data-act="copy"]');
  var changeBtn = root.querySelector('[data-act="change"]');
  var timers = [];

  function reset() {
    timers.forEach(clearTimeout); timers = [];
    aRow.innerHTML = A.map(function (v, i) { return clCell(v, i, "is-on"); }).join("");
    bRow.innerHTML = A.map(function (v, i) { return clCell("", i, "is-empty"); }).join("");
    bWrap.classList.add("is-hidden");
    copyBtn.disabled = false;
    changeBtn.disabled = true;
    caption.innerHTML = "<code>scores</code> is an array of three numbers. Press <strong>backup := scores</strong>.";
  }

  copyBtn.addEventListener("click", function () {
    copyBtn.disabled = true;
    bWrap.classList.remove("is-hidden");
    var cells = bRow.querySelectorAll(".cell");
    A.forEach(function (v, i) {
      timers.push(setTimeout(function () {
        cells[i].className = "cell is-on is-pop";
        cells[i].querySelector(".cell-val").textContent = v;
      }, clReduced() ? 0 : 180 * (i + 1)));
    });
    timers.push(setTimeout(function () { changeBtn.disabled = false; }, clReduced() ? 0 : 700));
    caption.innerHTML = "Go copied <strong>all three numbers</strong> into a new array called <code>backup</code>. It has its own memory. Now press <strong>backup[0] = 100</strong>.";
  });

  changeBtn.addEventListener("click", function () {
    changeBtn.disabled = true;
    var c = bRow.querySelectorAll(".cell")[0];
    c.querySelector(".cell-val").textContent = "100";
    c.className = "cell is-on is-hot";
    caption.innerHTML = "Only <code>backup</code> changed. <code>scores[0]</code> is still <strong>90</strong>, because the two arrays don't share anything.";
  });

  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

/* ---------- Slicing: two slices, one array ---------- */
function initSliceWindowViz(root) {
  var START = [10, 20, 30, 40, 50, 60];
  var N = START.length;
  var arr, low, high, wrote;
  var grid = root.querySelector('[data-role="grid"]');
  var code = root.querySelector('[data-role="code"]');
  var plen = root.querySelector('[data-role="plen"]');
  var pcap = root.querySelector('[data-role="pcap"]');
  var caption = root.querySelector('[data-role="caption"]');
  var btn = {};
  ["low-", "low+", "high-", "high+", "write", "reset"].forEach(function (k) { btn[k] = root.querySelector('[data-act="' + k + '"]'); });

  function render() {
    var len = high - low, cap = N - low;
    code.textContent = "part := nums[" + low + ":" + high + "]";
    plen.textContent = len;
    pcap.textContent = cap;
    var h = '<span class="sw-lab">nums</span>';
    for (var i = 0; i < N; i++) h += '<span class="sw-idx tone-cyan' + (wrote === i ? " is-hot" : "") + '">' + i + "</span>";
    h += '<span class="sw-lab"></span>';
    for (i = 0; i < N; i++) {
      var cls = i >= low && i < high ? "is-on tone-violet" : i >= high ? "is-cap tone-violet" : "tone-cyan";
      if (wrote === i) cls += " is-hot";
      h += '<div class="cell ' + cls + '"><span class="cell-val">' + arr[i] + "</span></div>";
    }
    h += '<span class="sw-lab tone-violet">part</span>';
    for (i = 0; i < N; i++) {
      var inPart = i >= low && i < high;
      h += '<span class="sw-idx tone-violet' + (inPart ? " is-part" : "") + (wrote === i && inPart ? " is-hot" : "") + '">' + (inPart ? i - low : "") + "</span>";
    }
    grid.innerHTML = h;

    btn["low-"].disabled = low === 0;
    btn["low+"].disabled = low === high;
    btn["high-"].disabled = high === low;
    btn["high+"].disabled = high === N;
    btn.write.disabled = len === 0;

    if (wrote !== null && wrote === low && len > 0) {
      caption.innerHTML = "<code>part[0] = 99</code> wrote into the shared array, so <code>nums[" + low + "]</code> is now <strong>99</strong> too. There is only one array; both slices look at it.";
    } else if (len === 0) {
      caption.innerHTML = "<code>part</code> is empty: length " + high + " − " + low + " = <strong>0</strong>. Its capacity is still " + N + " − " + low + " = <strong>" + cap + "</strong>, so an <code>append</code> would write into <code>nums[" + low + "]</code>.";
    } else {
      caption.innerHTML = "<code>part</code> has length " + high + " − " + low + " = <strong>" + len + "</strong> and capacity " + N + " − " + low + " = <strong>" + cap +
        "</strong>. <code>part[0]</code> is the very same element as <code>nums[" + low + "]</code>." + (wrote !== null ? "" : " Press <strong>part[0] = 99</strong>.");
    }
  }

  function reset() { arr = START.slice(); low = 1; high = 4; wrote = null; render(); }
  function move(fn) { return function () { fn(); if (wrote !== null && wrote !== low) wrote = null; render(); }; }

  btn["low-"].addEventListener("click", move(function () { low = Math.max(0, low - 1); }));
  btn["low+"].addEventListener("click", move(function () { low = Math.min(high, low + 1); }));
  btn["high-"].addEventListener("click", move(function () { high = Math.max(low, high - 1); }));
  btn["high+"].addEventListener("click", move(function () { high = Math.min(N, high + 1); }));
  btn.write.addEventListener("click", function () { arr[low] = 99; wrote = low; render(); });
  btn.reset.addEventListener("click", reset);
  reset();
}

/* ---------- Working with a map ---------- */
function initMapOpsViz(root) {
  var START = [["apple", 5], ["banana", 12], ["pear", 0]];
  var entries;
  var rows = root.querySelector('[data-role="rows"]');
  var outCode = root.querySelector('[data-role="out-code"]');
  var outVal = root.querySelector('[data-role="out-val"]');
  var caption = root.querySelector('[data-role="caption"]');
  var timers = [];

  function find(k) { for (var i = 0; i < entries.length; i++) if (entries[i][0] === k) return i; return -1; }
  function rowHtml(e, cls) {
    return '<div class="mo-row' + (cls ? " " + cls : "") + '" data-k="' + e[0] + '"><span class="mo-key">"' + e[0] +
      '"</span><span class="mo-arrow">→</span><span class="mo-val">' + e[1] + "</span></div>";
  }
  function render(mark, cls) {
    rows.innerHTML = entries.map(function (e) { return rowHtml(e, e[0] === mark ? cls : ""); }).join("");
  }
  function ghost(k) {
    rows.insertAdjacentHTML("beforeend", rowHtml([k, "?"], "is-ghost"));
  }
  function show(codeTxt, val) {
    outCode.textContent = codeTxt;
    outVal.textContent = val;
    outVal.classList.remove("is-fresh"); void outVal.offsetWidth; outVal.classList.add("is-fresh");
  }
  function clear() { timers.forEach(clearTimeout); timers = []; }

  function run(op) {
    clear();
    var p = op.split(":"), kind = p[0], k = p[1], i = k ? find(k) : -1;
    if (kind === "get") {
      render(k, "is-hot");
      if (i >= 0) {
        show('stock["' + k + '"]', String(entries[i][1]));
        caption.innerHTML = 'Found <code>"' + k + '"</code>. Its value is <strong>' + entries[i][1] + "</strong>.";
      } else {
        ghost(k);
        show('stock["' + k + '"]', "0");
        caption.innerHTML = '<code>"' + k + '"</code> is not in the map, so you get the zero value of <code>int</code>: <strong>0</strong>. No error and no panic.';
      }
    } else if (kind === "ok") {
      render(k, "is-hot");
      if (i >= 0) {
        show('n, ok := stock["' + k + '"]', "n = " + entries[i][1] + ", ok = true");
        caption.innerHTML = '<code>"' + k + '"</code> is in the map' + (entries[i][1] === 0 ? " (its value just happens to be 0)" : "") + ", so <code>ok</code> is <strong>true</strong>.";
      } else {
        ghost(k);
        show('n, ok := stock["' + k + '"]', "n = 0, ok = false");
        caption.innerHTML = '<code>ok</code> is <strong>false</strong>: <code>"' + k + '"</code> really is missing. Without <code>ok</code> you couldn\'t tell this 0 apart from a key whose value is 0.';
      }
    } else if (kind === "set") {
      var v = parseInt(p[2], 10);
      if (i >= 0) {
        entries[i][1] = v;
        render(k, "is-hot");
        caption.innerHTML = 'The key <code>"' + k + '"</code> already existed, so its value was <strong>replaced</strong>. A map never holds the same key twice.';
      } else {
        entries.push([k, v]);
        render(k, "is-new");
        caption.innerHTML = 'Assigning to a key that isn\'t there <strong>adds</strong> it. The map now has ' + entries.length + " entries.";
      }
      show('stock["' + k + '"] = ' + v, "(no result: this is a statement)");
    } else if (kind === "del") {
      show('delete(stock, "' + k + '")', "(no result: this is a statement)");
      if (i >= 0) {
        render();
        var row = rows.querySelector('[data-k="' + k + '"]');
        if (row) row.classList.add("is-gone");
        entries.splice(i, 1);
        timers.push(setTimeout(render, clReduced() ? 0 : 380));
        caption.innerHTML = '<code>delete</code> removed <code>"' + k + '"</code> and its value.';
      } else {
        render();
        caption.innerHTML = '<code>"' + k + '"</code> isn\'t in the map. Deleting a missing key does nothing, and it isn\'t an error.';
      }
    } else if (kind === "len") {
      render();
      show("len(stock)", String(entries.length));
      caption.innerHTML = "<code>len</code> on a map counts its key–value pairs: <strong>" + entries.length + "</strong>.";
    }
  }

  function reset() {
    clear();
    entries = START.map(function (e) { return e.slice(); });
    render();
    outCode.innerHTML = "&nbsp;";
    outVal.textContent = "Pick an operation below.";
    caption.innerHTML = 'The map starts with three entries. Pears are sold out, so <code>"pear"</code> is in the map with the value 0.';
  }

  root.querySelectorAll("[data-op]").forEach(function (b) {
    b.addEventListener("click", function () { run(b.getAttribute("data-op")); });
  });
  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

/* ---------- Characters vs bytes ---------- */
function initUtf8Viz(root) {
  var grid = root.querySelector('[data-role="grid"]');
  var nbytes = root.querySelector('[data-role="nbytes"]');
  var nrunes = root.querySelector('[data-role="nrunes"]');
  var caption = root.querySelector('[data-role="caption"]');
  var input = root.querySelector('[data-role="input"]');
  var segBtns = root.querySelectorAll("[data-word]");
  var runes = [], word = "";

  function draw(w) {
    word = w;
    runes = clRunes(w);
    var h = "", col = 1, total = 0;
    runes.forEach(function (r, ri) {
      h += '<button type="button" class="u8-rune" data-r="' + ri + '" style="grid-column:' + col + " / span " + r.bytes.length + '">' +
        '<span class="u8-ch">' + clEsc(r.ch === " " ? "␣" : r.ch) + '</span><span class="u8-cp">' + r.cp + "</span></button>";
      r.bytes.forEach(function (b, k) {
        h += '<button type="button" class="u8-byte' + (r.bytes.length > 1 ? " is-multi" : "") + '" data-b="' + (r.start + k) + '" data-r="' + ri +
          '" style="grid-column:' + (col + k) + '"><span class="u8-b">' + b + '</span><span class="u8-i">' + (r.start + k) + "</span></button>";
      });
      col += r.bytes.length;
      total += r.bytes.length;
    });
    grid.innerHTML = h;
    nbytes.textContent = total;
    nrunes.textContent = runes.length;
    if (!runes.length) {
      caption.innerHTML = "An empty string has length 0.";
      return;
    }
    var multi = runes.filter(function (r) { return r.bytes.length > 1; });
    caption.innerHTML = "<code>\"" + clEsc(w) + "\"</code> has <strong>" + runes.length + "</strong> characters stored in <strong>" + total + "</strong> bytes. " +
      (multi.length ? "Characters outlined in amber below need more than one byte. Click one to see its bytes." : "Every character here is plain ASCII, so each one is exactly one byte.");
  }

  function pick(ri, byteIdx) {
    grid.querySelectorAll(".is-hot").forEach(function (e) { e.classList.remove("is-hot"); });
    var r = runes[ri];
    var re = grid.querySelector('.u8-rune[data-r="' + ri + '"]');
    if (re) re.classList.add("is-hot");
    grid.querySelectorAll('.u8-byte[data-r="' + ri + '"]').forEach(function (b) {
      if (byteIdx == null || +b.getAttribute("data-b") === byteIdx) b.classList.add("is-hot");
    });
    var nb = r.bytes.length;
    if (byteIdx == null) {
      caption.innerHTML = "<code>'" + clEsc(r.ch) + "'</code> is one rune (" + r.cp + "). In UTF-8 it takes <strong>" + nb + (nb === 1 ? " byte" : " bytes") +
        "</strong>: " + r.bytes.join(", ") + ". It starts at byte index <strong>" + r.start + "</strong>, so <code>range</code> gives <code>i = " + r.start + "</code> for it.";
    } else if (nb === 1) {
      caption.innerHTML = "<code>s[" + byteIdx + "]</code> is the byte <strong>" + r.bytes[0] + "</strong>. A plain ASCII character fits in a single byte, so here the byte and the character match.";
    } else {
      var pos = byteIdx - r.start + 1;
      caption.innerHTML = "<code>s[" + byteIdx + "]</code> is the byte <strong>" + r.bytes[pos - 1] + "</strong>. On its own it isn't a character: it's byte " + pos + " of the " + nb +
        " bytes that make up <code>'" + clEsc(r.ch) + "'</code>.";
    }
  }

  grid.addEventListener("click", function (e) {
    var t = e.target.closest(".u8-rune, .u8-byte");
    if (!t) return;
    var ri = +t.getAttribute("data-r");
    pick(ri, t.classList.contains("u8-byte") ? +t.getAttribute("data-b") : null);
  });

  function setSeg(w) {
    segBtns.forEach(function (b) {
      var on = b.getAttribute("data-word") === w;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  segBtns.forEach(function (b) {
    b.addEventListener("click", function () { var w = b.getAttribute("data-word"); input.value = ""; setSeg(w); draw(w); });
  });
  input.addEventListener("input", function () {
    setSeg(null);
    if (input.value) draw(input.value); else { setSeg("crème"); draw("crème"); }
  });
  draw("crème");
}

/* ---------- for … range, one iteration at a time ---------- */
var CL_RANGE = {
  slice: {
    code: ['fruits := []string{"apple", "banana", "cherry"}', "for i, fruit := range fruits {", "\tfmt.Println(i, fruit)", "}"],
    vars: ["i", "int", "fruit", "string"],
    items: function () { return [[0, '"apple"', "0 apple"], [1, '"banana"', "1 banana"], [2, '"cherry"', "2 cherry"]]; }
  },
  map: {
    code: ['for country, city := range capitals {', '\tfmt.Println(country, "→", city)', "}"],
    vars: ["country", "string", "city", "string"],
    keys: [["France", "Paris"], ["Japan", "Tokyo"], ["Kenya", "Nairobi"], ["Peru", "Lima"]],
    items: function () {
      var k = this.keys, start = Math.floor(Math.random() * k.length), out = [];
      for (var j = 0; j < k.length; j++) {
        var e = k[(start + j) % k.length];
        out.push(['"' + e[0] + '"', '"' + e[1] + '"', e[0] + " → " + e[1], e[0]]);
      }
      return out;
    }
  },
  string: {
    code: ['word := "crème"', "for i, r := range word {", '\tfmt.Printf("byte %d: %c\\n", i, r)', "}"],
    vars: ["i", "int", "r", "rune"],
    word: "crème",
    items: function () {
      return clRunes(this.word).map(function (r, ri) { return [r.start, "'" + r.ch + "'", "byte " + r.start + ": " + r.ch, ri, r.bytes.length]; });
    }
  }
};

function initRangeStepViz(root) {
  var kind = root.getAttribute("data-kind") || "slice";
  var cfg = CL_RANGE[kind];
  var stage = root.querySelector(".viz-stage");
  var caption = root.querySelector('[data-role="caption"]');
  var nextBtn = root.querySelector('[data-act="next"]');
  var allBtn = root.querySelector('[data-act="all"]');
  var items, pos, timers = [];
  var bodyLine = kind === "map" ? 1 : 2, headLine = kind === "map" ? 0 : 1;

  var codeHtml = '<pre class="rs-code">' + cfg.code.map(function (l, n) {
    return '<code data-line="' + n + '">' + clEsc(l.replace("\t", "    ")) + "</code>";
  }).join("") + "</pre>";
  var dataHtml = "";
  if (kind === "slice") {
    dataHtml = '<div class="rs-data"><div class="cells tone-cyan">' +
      cfg.items().map(function (it) { return clCell(it[1].replace(/"/g, ""), it[0]); }).join("") + "</div></div>";
  } else if (kind === "map") {
    dataHtml = '<div class="rs-data"><div class="rs-map">' + cfg.keys.map(function (e) {
      return '<div class="mo-row" data-k="' + e[0] + '"><span class="mo-key">"' + e[0] + '"</span><span class="mo-arrow">→</span><span class="mo-val">"' + e[1] + '"</span></div>';
    }).join("") + "</div></div>";
  } else {
    var rs = clRunes(cfg.word), col = 1, g = "";
    rs.forEach(function (r, ri) {
      g += '<div class="u8-rune" data-r="' + ri + '" style="grid-column:' + col + " / span " + r.bytes.length + '"><span class="u8-ch">' + clEsc(r.ch) + "</span></div>";
      r.bytes.forEach(function (b, k) {
        g += '<div class="u8-byte' + (r.bytes.length > 1 ? " is-multi" : "") + '" data-r="' + ri + '" style="grid-column:' + (col + k) + '"><span class="u8-b">' + b + '</span><span class="u8-i">' + (r.start + k) + "</span></div>";
      });
      col += r.bytes.length;
    });
    dataHtml = '<div class="rs-data"><div class="u8-grid">' + g + "</div></div>";
  }
  var v = cfg.vars;
  stage.innerHTML = '<div class="rs">' + codeHtml + dataHtml +
    '<div class="rs-low"><div class="rs-vars">' +
    '<div class="box tone-violet"><div class="box-name">' + v[0] + ' <span class="box-type">' + v[1] + '</span></div><div class="box-val" data-role="v0">–</div></div>' +
    '<div class="box tone-cyan"><div class="box-name">' + v[2] + ' <span class="box-type">' + v[3] + '</span></div><div class="box-val" data-role="v1">–</div></div>' +
    '</div><div class="rs-out" aria-live="polite"><span class="rs-out-label">Output</span><div data-role="out"></div></div></div></div>';

  var lines = stage.querySelectorAll(".rs-code code");
  if (window.LGV && LGV.highlight) lines.forEach(function (l) { LGV.highlight(l); });
  var v0 = stage.querySelector('[data-role="v0"]');
  var v1 = stage.querySelector('[data-role="v1"]');
  var out = stage.querySelector('[data-role="out"]');
  var boxes = stage.querySelectorAll(".rs-vars .box");

  function line(n) { lines.forEach(function (l, k) { l.classList.toggle("is-on", k === n); }); }
  function pop(el) { el.classList.remove("is-pop"); void el.offsetWidth; el.classList.add("is-pop"); }

  function mark() {
    if (kind === "slice") {
      stage.querySelectorAll(".rs-data .cell").forEach(function (c, k) {
        c.className = "cell" + (k < pos ? " is-on" : "") + (k === pos - 1 ? " is-hot" : "");
      });
    } else if (kind === "map") {
      var cur = pos > 0 ? items[pos - 1][3] : null;
      var seen = items.slice(0, pos).map(function (it) { return it[3]; });
      stage.querySelectorAll(".rs-map .mo-row").forEach(function (r) {
        var k = r.getAttribute("data-k");
        r.className = "mo-row" + (k === cur ? " is-hot" : seen.indexOf(k) >= 0 ? " is-done" : "");
      });
    } else {
      var curR = pos > 0 ? items[pos - 1][3] : -1;
      stage.querySelectorAll(".u8-rune, .u8-byte").forEach(function (e) {
        var ri = +e.getAttribute("data-r");
        e.classList.toggle("is-hot", ri === curR);
      });
    }
  }

  function describe() {
    var it = items[pos - 1];
    if (kind === "slice") {
      return "Iteration " + pos + ": <code>i</code> is <strong>" + it[0] + "</strong> and <code>fruit</code> is a copy of <strong>" + it[1] + "</strong>.";
    }
    if (kind === "map") {
      return "Iteration " + pos + ": <code>country</code> is <strong>" + it[0] + "</strong> and <code>city</code> is <strong>" + it[1] + "</strong>.";
    }
    var nb = it[4];
    return "Iteration " + pos + ": <code>i</code> is <strong>" + it[0] + "</strong> and <code>r</code> is <strong>" + clEsc(it[1]) + "</strong>. " +
      (nb > 1 ? "This rune takes " + nb + " bytes, so the next <code>i</code> will be <strong>" + (it[0] + nb) + "</strong>, not " + (it[0] + 1) + "." :
        "It takes 1 byte" + (pos < items.length ? ", so the next <code>i</code> is " + (it[0] + 1) + "." : "."));
  }

  function finish() {
    line(-1);
    nextBtn.disabled = true; allBtn.disabled = true;
    if (kind === "slice") {
      caption.innerHTML = "Done. <code>range</code> visited all " + items.length + " elements, in order from index 0.";
    } else if (kind === "map") {
      caption.innerHTML = "Done. This time the order was <strong>" + items.map(function (it) { return it[3]; }).join(", ") +
        "</strong>. Press <strong>Reset</strong> to run it again: the order may be different. Your code must not depend on it.";
    } else {
      caption.innerHTML = "Done: <strong>" + items.length + "</strong> iterations for <strong>" + clRunes(cfg.word).reduce(function (n, r) { return n + r.bytes.length; }, 0) +
        "</strong> bytes. <code>range</code> moved one character at a time, so <code>i</code> went 0, 1, 2, 4, 5.";
    }
  }

  function step() {
    if (pos >= items.length) { finish(); return; }
    pos++;
    var it = items[pos - 1];
    line(bodyLine);
    v0.textContent = it[0];
    v1.textContent = it[1];
    pop(boxes[0]); pop(boxes[1]);
    out.insertAdjacentHTML("beforeend", "<span>" + clEsc(it[2]) + "</span>");
    mark();
    caption.innerHTML = describe();
    if (pos >= items.length) {
      allBtn.disabled = true;
      nextBtn.textContent = "Finish loop";
    }
  }

  function reset() {
    timers.forEach(clearTimeout); timers = [];
    items = cfg.items();
    pos = 0;
    out.innerHTML = "";
    v0.textContent = "–"; v1.textContent = "–";
    nextBtn.disabled = false; allBtn.disabled = false;
    nextBtn.textContent = "Next iteration";
    line(headLine);
    mark();
    caption.innerHTML = kind === "map" ?
      "A map with four countries. Press <strong>Next iteration</strong> and watch which key comes out first." :
      kind === "string" ? "<code>word</code> has 5 characters in 6 bytes, because <em>è</em> takes two. Press <strong>Next iteration</strong>." :
      "Press <strong>Next iteration</strong> to run the loop body once.";
  }

  nextBtn.addEventListener("click", step);
  allBtn.addEventListener("click", function () {
    allBtn.disabled = true; nextBtn.disabled = true;
    var left = items.length - pos;
    for (var k = 0; k <= left; k++) {
      timers.push(setTimeout(function () { if (pos < items.length) step(); else finish(); }, clReduced() ? 0 : 450 * k));
    }
  });
  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll('[data-viz="array-copy"]').forEach(initArrayCopyViz);
  document.querySelectorAll('[data-viz="slice-window"]').forEach(initSliceWindowViz);
  document.querySelectorAll('[data-viz="map-ops"]').forEach(initMapOpsViz);
  document.querySelectorAll('[data-viz="utf8"]').forEach(initUtf8Viz);
  document.querySelectorAll('[data-viz="range-step"]').forEach(initRangeStepViz);
});
