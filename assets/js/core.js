/* Interactive visuals for the Core page (Structs, Slices, Interfaces). */

function initStructViz(root) {
  var original = root.querySelector('[data-role="original"]');
  var ghost = root.querySelector('[data-role="ghost"]');
  var btnValue = root.querySelector('[data-role="call-value"]');
  var btnPointer = root.querySelector('[data-role="call-pointer"]');
  var resetBtn = root.querySelector('[data-role="reset"]');
  var caption = root.querySelector('[data-role="caption"]');
  var count = 0;

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      count = 0;
      original.textContent = "Counter{count: 0}";
      ghost.textContent = "Counter{count: 0}";
      original.classList.remove("changed");
      ghost.classList.remove("changed");
      caption.innerHTML = "Try both buttons and watch which box actually changes.";
    });
  }

  if (btnValue) {
    btnValue.addEventListener("click", function () {
      var previewCount = count + 1;
      ghost.textContent = "Counter{count: " + previewCount + "}";
      ghost.classList.add("changed");
      setTimeout(function () {
        ghost.classList.remove("changed");
        ghost.textContent = "Counter{count: " + count + "}";
      }, window.LGV && window.LGV.reduced ? 0 : 950);
      caption.innerHTML =
        "<code>IncByValue()</code> created a <strong>shallow copy</strong> of the struct on its local stack frame. " +
        "The copy changed, but when the method returned, that copy was destroyed. The original is untouched.";
    });
  }

  if (btnPointer) {
    btnPointer.addEventListener("click", function () {
      count++;
      original.textContent = "Counter{count: " + count + "}";
      original.classList.add("changed");
      setTimeout(function () {
        original.classList.remove("changed");
      }, window.LGV && window.LGV.reduced ? 0 : 950);
      caption.innerHTML =
        "<code>IncByPointer()</code> passed the <strong>memory address</strong> (pointer) of the original struct. " +
        "The method dereferenced the pointer and mutated the original memory directly. The change persists.";
    });
  }
}

function initSliceViz(root) {
  var cells = Array.prototype.slice.call(root.querySelectorAll(".array-cell"));
  var btn = root.querySelector('[data-role="mutate"]');
  var resetBtn = root.querySelector('[data-role="reset-slice"]');
  var caption = root.querySelector('[data-role="caption"]');
  var mutated = false;

  function render() {
    if (cells.length) {
      cells[0].textContent = mutated ? "99" : "1";
    }
    cells.forEach(function (c, i) {
      c.classList.toggle("touched", mutated && i === 0);
    });
    if (btn) btn.disabled = mutated;
    if (resetBtn) resetBtn.hidden = !mutated;

    caption.innerHTML = mutated
      ? "<code>b[0] = 99</code> mutated the shared backing array in heap memory &mdash; so <code>a[0]</code> immediately reads <code>99</code> too, even though we only touched <code>b</code>."
      : "<code>a := []int{1, 2, 3}</code>, then <code>b := a[:2]</code>. Both slices hold pointers to the <em>same</em> contiguous backing array.";
  }

  if (btn) {
    btn.addEventListener("click", function () {
      mutated = true;
      render();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      mutated = false;
      render();
    });
  }

  render();
}

function initNilIfaceViz(root) {
  var typeBox = root.querySelector('[data-role="type-box"]');
  var valueBox = root.querySelector('[data-role="value-box"]');
  var result = root.querySelector('[data-role="result"]');
  var btn = root.querySelector('[data-role="run"]');
  var resetBtn = root.querySelector('[data-role="reset-iface"]');
  var caption = root.querySelector('[data-role="caption"]');

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      typeBox.classList.remove("set");
      typeBox.textContent = "nil";
      valueBox.textContent = "nil";
      result.textContent = "err == nil: (not run yet)";
      if (btn) btn.disabled = false;
      resetBtn.hidden = true;
      caption.innerHTML = "An interface is nil only when both its type and value are unset.";
    });
  }

  if (btn) {
    btn.addEventListener("click", function () {
      typeBox.classList.add("set");
      typeBox.textContent = "*MyError";
      valueBox.textContent = "nil";
      result.innerHTML = '<span class="tv-result-false">err == nil: FALSE</span> (panic trap!)';
      btn.disabled = true;
      if (resetBtn) resetBtn.hidden = false;

      caption.innerHTML =
        "The interface has a non-nil concrete <strong>type</strong> (<code>*MyError</code>) even though its " +
        "<strong>value</strong> is nil. For <code>err == nil</code> to be true, <em>both</em> the type pointer " +
        "and the data pointer must be 0x0 &mdash; so the check evaluates to false.";
    });
  }
}

document.addEventListener("DOMContentLoaded", function () {
  Array.prototype.slice.call(document.querySelectorAll('[data-viz="struct-receiver"]')).forEach(initStructViz);
  Array.prototype.slice.call(document.querySelectorAll('[data-viz="slice-header"]')).forEach(initSliceViz);
  Array.prototype.slice.call(document.querySelectorAll('[data-viz="interface-nil"]')).forEach(initNilIfaceViz);
});
