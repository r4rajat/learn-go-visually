/* Getting Started — page visuals */

function initRunBuildViz(root) {
  var mode = "run";
  var timers = [];
  var nodes = root.querySelectorAll(".flow-node");
  var links = root.querySelectorAll(".flow-link");
  var caption = root.querySelector('[data-role="caption"]');
  var where = root.querySelector('[data-role="where"]');
  var when = root.querySelector('[data-role="when"]');
  var cmd = root.querySelector('[data-role="cmd"]');
  var out = root.querySelector('[data-role="out"]');
  var bin = root.querySelector('[data-f="bin"]');
  var src = root.querySelector('[data-f="src"]');
  var playBtn = root.querySelector('[data-act="play"]');

  function later(ms, fn) { timers.push(setTimeout(fn, window.LGV && LGV.reduced ? 0 : ms)); }

  function reset() {
    timers.forEach(clearTimeout);
    timers = [];
    nodes.forEach(function (n) { n.classList.remove("is-hot", "is-gone"); });
    links.forEach(function (l) { l.classList.remove("is-hot"); });
    bin.hidden = true;
    bin.firstElementChild.classList.remove("is-new");
    src.classList.remove("is-hot");
    out.innerHTML = "";
    cmd.textContent = mode === "run" ? "go run ." : "go build";
    where.textContent = mode === "run" ? "kept out of sight" : "saved in your folder";
    when.textContent = mode === "run" ? "immediately" : "whenever you like";
    caption.innerHTML = "Press <strong>Play</strong> to see what <code>" + (mode === "run" ? "go run ." : "go build") + "</code> does.";
    playBtn.disabled = false;
  }

  function hot(i) { nodes[i].classList.add("is-hot"); if (i > 0) links[i - 1].classList.add("is-hot"); }

  function play() {
    reset();
    playBtn.disabled = true;
    out.innerHTML = '<span class="cursor"></span>';
    hot(0); src.classList.add("is-hot");
    caption.innerHTML = "Go finds the <code>main</code> package in this folder: <code>main.go</code>.";
    later(1100, function () {
      hot(1);
      caption.innerHTML = "The <strong>compiler</strong> checks the code and translates it into machine code.";
    });
    later(2300, function () {
      hot(2);
      if (mode === "run") {
        caption.innerHTML = "<code>go run</code> builds the program somewhere out of sight, in Go's own cache. Nothing is added to your folder.";
      } else {
        bin.hidden = false;
        bin.firstElementChild.classList.add("is-new");
        out.innerHTML = "";
        caption.innerHTML = "<code>go build</code> saves the program in your folder as <code>hello</code> (<code>hello.exe</code> on Windows). It prints nothing when it succeeds.";
      }
    });
    later(3700, function () {
      if (mode === "run") {
        hot(3);
        out.textContent = "Hello, Go!";
        caption.innerHTML = "&hellip;and runs it <strong>straight away</strong>. Great for trying things out: edit, <code>go run .</code>, repeat.";
      } else {
        out.innerHTML = '<span class="tok-prompt">$</span> ./hello<br>Hello, Go!';
        hot(3);
        caption.innerHTML = "The program is a normal file now. Run it with <code>./hello</code> today, tomorrow, or on another machine, with no Go install needed.";
      }
      playBtn.disabled = false;
    });
  }

  root.querySelectorAll("[data-mode]").forEach(function (b) {
    b.addEventListener("click", function () {
      mode = b.getAttribute("data-mode");
      root.querySelectorAll("[data-mode]").forEach(function (o) {
        var on = o === b;
        o.classList.toggle("is-on", on);
        o.setAttribute("aria-pressed", on ? "true" : "false");
      });
      reset();
    });
  });
  playBtn.addEventListener("click", play);
  root.querySelector('[data-act="reset"]').addEventListener("click", reset);
  reset();
}

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll('[data-viz="run-build"]').forEach(initRunBuildViz);
});
