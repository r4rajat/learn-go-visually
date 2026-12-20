/* Interactive visuals for Practice Problems & Concurrency-Safe LRU Cache.
   Tabs in the Problem Catalog are powered natively by assets/js/ui.js ([data-tabs]).
   Runs after ui.js so syntax-highlighted lines in lru_cache.go can be wrapped for stepping. */
(function () {
  "use strict";

  function wrapCodeLines(codeEl) {
    if (!codeEl || codeEl.querySelector("[data-line]")) return;
    var lines = codeEl.innerHTML.split("\n");
    codeEl.innerHTML = lines.map(function (line, idx) {
      return '<span class="lru-code-line" data-line="' + (idx + 1) + '">' + (line || " ") + "</span>";
    }).join("\n");
  }

  function initLRUCacheVisualizer() {
    var root = document.querySelector('[data-viz="lru-visualizer"]');
    if (!root) return;

    var codeEl = root.querySelector(".lru-code pre code");
    wrapCodeLines(codeEl);

    var stepCounter = root.querySelector('[data-role="lru-step-name"]');
    var nextBtn = root.querySelector('[data-role="lru-next"]');
    var prevBtn = root.querySelector('[data-role="lru-prev"]');
    var resetBtn = root.querySelector('[data-role="lru-reset"]');
    var chainList = root.querySelector('[data-role="lru-nodes-list"]');
    var mapList = root.querySelector('[data-role="lru-map-list"]');
    var codeLines = root.querySelectorAll("[data-line]");
    var capText = root.querySelector('[data-role="lru-cap"]');
    var hitRatio = root.querySelector('[data-role="lru-hit-ratio"]');
    var evictionCount = root.querySelector('[data-role="lru-evictions"]');
    var memUsage = root.querySelector('[data-role="lru-mem"]');

    var currentStep = 0;
    var steps = [
      {
        name: "Initial State: Cache Full (3/3)",
        highlightLines: [2, 3],
        cap: "3 / 3 (100%)",
        hit: "82%",
        evictions: "12",
        mem: "144 Bytes",
        nodes: [
          { key: "user:101", ptr: "0x1040", mru: true, evict: false, desc: "MRU (Head)" },
          { key: "user:102", ptr: "0x1080", mru: false, evict: false, desc: "Middle" },
          { key: "user:103", ptr: "0x1120", mru: false, evict: true, desc: "LRU (Tail candidate)" }
        ],
        map: [
          { key: '"user:101"', ptr: "0x1040" },
          { key: '"user:102"', ptr: "0x1080" },
          { key: '"user:103"', ptr: "0x1120" }
        ]
      },
      {
        name: 'Step 1: Get("user:103") -> Promoted to MRU Head',
        highlightLines: [11, 12, 13],
        cap: "3 / 3 (100%)",
        hit: "85% (+3%)",
        evictions: "12",
        mem: "144 Bytes",
        nodes: [
          { key: "user:103", ptr: "0x1120", mru: true, evict: false, desc: "MRU (Promoted from tail)" },
          { key: "user:101", ptr: "0x1040", mru: false, evict: false, desc: "Shifted down" },
          { key: "user:102", ptr: "0x1080", mru: false, evict: true, desc: "New LRU (Tail candidate)" }
        ],
        map: [
          { key: '"user:103"', ptr: "0x1120" },
          { key: '"user:101"', ptr: "0x1040" },
          { key: '"user:102"', ptr: "0x1080" }
        ]
      },
      {
        name: 'Step 2: Put("user:104") -> Evict LRU "user:102" & Insert',
        highlightLines: [23, 24, 25, 26],
        cap: "3 / 3 (100%)",
        hit: "87%",
        evictions: "13 (+1)",
        mem: "144 Bytes",
        nodes: [
          { key: "user:104", ptr: "0x1160", mru: true, evict: false, desc: "MRU (Newly inserted)" },
          { key: "user:103", ptr: "0x1120", mru: false, evict: false, desc: "Shifted" },
          { key: "user:101", ptr: "0x1040", mru: false, evict: true, desc: "New LRU (Oldest)" }
        ],
        map: [
          { key: '"user:104"', ptr: "0x1160" },
          { key: '"user:103"', ptr: "0x1120" },
          { key: '"user:101"', ptr: "0x1040" }
        ]
      },
      {
        name: 'Step 3: Get("user:999") -> Cache Miss (No Mutation)',
        highlightLines: [8, 9],
        cap: "3 / 3 (100%)",
        hit: "84%",
        evictions: "13",
        mem: "144 Bytes",
        nodes: [
          { key: "user:104", ptr: "0x1160", mru: true, evict: false, desc: "MRU (Unchanged)" },
          { key: "user:103", ptr: "0x1120", mru: false, evict: false, desc: "Middle" },
          { key: "user:101", ptr: "0x1040", mru: false, evict: true, desc: "LRU" }
        ],
        map: [
          { key: '"user:104"', ptr: "0x1160" },
          { key: '"user:103"', ptr: "0x1120" },
          { key: '"user:101"', ptr: "0x1040" }
        ]
      }
    ];

    function renderStep(idx) {
      var s = steps[idx];
      if (stepCounter) stepCounter.textContent = s.name;
      if (capText) capText.textContent = s.cap;
      if (hitRatio) hitRatio.textContent = s.hit;
      if (evictionCount) evictionCount.textContent = s.evictions;
      if (memUsage) memUsage.textContent = s.mem;

      if (codeLines) {
        Array.prototype.forEach.call(codeLines, function (line) {
          var num = parseInt(line.getAttribute("data-line"), 10);
          line.classList.toggle("is-active", s.highlightLines.indexOf(num) !== -1);
        });
      }

      if (chainList) {
        var html = '<div class="lru-node-card sentinel"><span class="lru-node-key">HEAD (DUMMY SENTINEL)</span><span class="lru-node-ptr">ptr: 0x0000</span></div>';
        s.nodes.forEach(function (n) {
          var cls = "lru-node-card" + (n.mru ? " mru mutated" : "") + (n.evict ? " lru-evict" : "");
          html += '<div class="' + cls + '"><div><span class="lru-node-key">' + n.key + '</span> <span class="lru-node-desc">(' + n.desc + ')</span></div><span class="lru-node-ptr">' + n.ptr + "</span></div>";
        });
        html += '<div class="lru-node-card sentinel"><span class="lru-node-key">TAIL (DUMMY SENTINEL)</span><span class="lru-node-ptr">ptr: 0xFFFF</span></div>';
        chainList.innerHTML = html;
      }

      if (mapList) {
        var mapHtml = "";
        s.map.forEach(function (m) {
          mapHtml += '<div class="lru-map-entry"><span class="lru-map-key">' + m.key + '</span><span class="lru-map-arrow">&rarr;</span><span class="lru-map-ptr">' + m.ptr + "</span></div>";
        });
        mapList.innerHTML = mapHtml;
      }
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        currentStep = (currentStep + 1) % steps.length;
        renderStep(currentStep);
      });
    }
    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        currentStep = (currentStep - 1 + steps.length) % steps.length;
        renderStep(currentStep);
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        currentStep = 0;
        renderStep(0);
      });
    }

    renderStep(0);
  }

  function initLRUIncidentQuiz() {
    var root = document.querySelector('[data-role="lru-incident-quiz"]');
    if (!root) return;

    var optBtns = root.querySelectorAll(".incident-opt-btn");
    var checkBtn = root.querySelector('[data-role="check-lru-incident"]');
    var feedbackBox = root.querySelector('[data-role="lru-incident-feedback"]');
    var selectedIndex = null;
    var isChecked = false;

    Array.prototype.forEach.call(optBtns, function (btn, idx) {
      btn.addEventListener("click", function () {
        if (isChecked) return;
        selectedIndex = idx;
        Array.prototype.forEach.call(optBtns, function (b) {
          b.classList.remove("selected");
        });
        btn.classList.add("selected");
      });
    });

    if (checkBtn) {
      checkBtn.addEventListener("click", function () {
        if (selectedIndex === null || isChecked) return;
        isChecked = true;
        var isCorrect = selectedIndex === 1;

        Array.prototype.forEach.call(optBtns, function (btn, idx) {
          btn.classList.remove("selected");
          if (idx === 1) {
            btn.classList.add("correct");
          } else if (idx === selectedIndex) {
            btn.classList.add("wrong");
          }
        });

        if (feedbackBox) {
          if (isCorrect) {
            feedbackBox.className = "quiz-feedback-box correct";
            feedbackBox.innerHTML = "<strong>✔ Senior Systems Design Verified!</strong> In an LRU cache, every <code>Get()</code> mutates the doubly-linked list pointers to promote accessed keys to the MRU head. A single <code>sync.RWMutex</code> forces full write-lock acquisition across all threads, collapsing under 200,000+ RPS. Partitioning the cache into 16 or 32 independent shards based on <code>hash(key) % shards</code> spreads mutex lock contention across cores, eliminating the bottleneck.";
          } else {
            feedbackBox.className = "quiz-feedback-box wrong";
            feedbackBox.innerHTML = "<strong>✖ Contention Pitfall.</strong> Simply changing lock types or buffer sizes does not solve write-lock serialization when every Get() mutates the list. Sharding the cache (hash striping) is the proven production fix.";
          }
        }
        checkBtn.style.display = "none";
      });
    }
  }

  function boot() {
    initLRUCacheVisualizer();
    initLRUIncidentQuiz();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
