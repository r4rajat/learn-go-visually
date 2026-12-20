/* Interactive visuals for the Generics, Context & Testing lesson. */

function popNode(el) {
  if (!el) return;
  el.classList.remove("is-pop");
  void el.offsetWidth;
  el.classList.add("is-pop");
}

function initGenericsViz(root) {
  var badge = root.querySelector('[data-role="type-badge"]');
  var call = root.querySelector('[data-role="call"]');
  var result = root.querySelector('[data-role="result"]');
  var btnInt = root.querySelector('[data-role="use-int"]');
  var btnFloat = root.querySelector('[data-role="use-float"]');
  var btnReset = root.querySelector('[data-role="reset"]');
  var caption = root.querySelector('[data-role="caption"]');

  if (!badge || !call || !result || !btnInt || !btnFloat || !caption) return;

  function applyState(mode) {
    var isInt = mode === "int";
    var isFloat = mode === "float";
    var active = isInt || isFloat;

    btnInt.classList.toggle("is-on", isInt);
    btnInt.setAttribute("aria-pressed", isInt ? "true" : "false");
    btnFloat.classList.toggle("is-on", isFloat);
    btnFloat.setAttribute("aria-pressed", isFloat ? "true" : "false");

    if (btnReset) btnReset.disabled = !active;

    badge.classList.toggle("is-active", active);
    call.classList.toggle("is-active", active);
    result.classList.toggle("is-active", active);

    if (isInt) {
      badge.textContent = "T = int";
      call.textContent = "Max(3, 7)";
      result.textContent = "7";
      caption.innerHTML = "Same function, instantiated with <code>int</code>.";
    } else if (isFloat) {
      badge.textContent = "T = float64";
      call.textContent = "Max(2.5, 1.1)";
      result.textContent = "2.5";
      caption.innerHTML = "Same function, instantiated with <code>float64</code> &mdash; no separate <code>MaxInt</code>/<code>MaxFloat64</code> needed.";
    } else {
      badge.textContent = "T = ?";
      call.textContent = "Max(a, b)";
      result.textContent = "?";
      caption.innerHTML = "Pick a type to call <code>Max</code> with.";
    }

    if (active) {
      popNode(badge);
      popNode(call);
      popNode(result);
    }
  }

  btnInt.addEventListener("click", function () { applyState("int"); });
  btnFloat.addEventListener("click", function () { applyState("float"); });
  if (btnReset) {
    btnReset.addEventListener("click", function () { applyState("idle"); });
  }
  applyState("idle");
}

function initCtxViz(root) {
  var parent = root.querySelector('[data-role="parent"]');
  var parentLine = root.querySelector('[data-role="parent-line"]');
  var childrenWrap = root.querySelector('[data-role="children"]');
  var childLines = root.querySelectorAll('[data-role="child-line"]');
  var children = root.querySelectorAll('[data-role="child"]');
  var btn = root.querySelector('[data-role="cancel"]');
  var resetBtn = root.querySelector('[data-role="reset"]');
  var caption = root.querySelector('[data-role="caption"]');
  var timers = [];

  if (!parent || !btn || !caption) return;

  function later(ms, fn) {
    var delay = window.LGV && window.LGV.reduced ? 0 : ms;
    timers.push(setTimeout(fn, delay));
  }

  function resetTree() {
    timers.forEach(clearTimeout);
    timers = [];
    parent.classList.remove("cancelled");
    if (parentLine) parentLine.classList.remove("cancelled");
    if (childrenWrap) childrenWrap.classList.remove("cancelled");
    Array.prototype.forEach.call(childLines, function (line) { line.classList.remove("cancelled"); });
    Array.prototype.forEach.call(children, function (child) { child.classList.remove("cancelled"); });
    btn.disabled = false;
    if (resetBtn) resetBtn.disabled = true;
    caption.innerHTML = "Click <strong>Cancel parent</strong> to watch cancellation propagate down.";
  }

  btn.addEventListener("click", function () {
    timers.forEach(clearTimeout);
    timers = [];
    btn.disabled = true;
    if (resetBtn) resetBtn.disabled = false;
    parent.classList.add("cancelled");
    caption.textContent = "Cancelling the parent immediately begins cancelling everything derived from it...";

    later(180, function () {
      if (parentLine) parentLine.classList.add("cancelled");
      if (childrenWrap) childrenWrap.classList.add("cancelled");
    });

    Array.prototype.forEach.call(children, function (child, i) {
      later(320 + i * 240, function () {
        if (childLines[i]) childLines[i].classList.add("cancelled");
        child.classList.add("cancelled");
        if (i === children.length - 1) {
          caption.innerHTML =
            "All derived contexts are now cancelled. Each one's <code>Done()</code> channel is closed " +
            "and <code>Err()</code> returns <code>context.Canceled</code>.";
        }
      });
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", resetTree);
  }
  resetTree();
}

function bootAdvancedViz() {
  Array.prototype.forEach.call(document.querySelectorAll('[data-viz="generics-sub"]'), initGenericsViz);
  Array.prototype.forEach.call(document.querySelectorAll('[data-viz="ctx-tree"]'), initCtxViz);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootAdvancedViz);
} else {
  bootAdvancedViz();
}
