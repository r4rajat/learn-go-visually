/* Interfaces — page visuals
   - payer-socket: plug different types into checkout(p Payer, 30)
   - type-switch:  watch which case of a type switch matches a value
   - iface-box:    the two parts (type, value) of an interface value */

/* ---------- Plug a type into checkout ---------- */
function initPayerSocketViz(root) {
  var reduced = !!(window.LGV && window.LGV.reduced);
  var timers = [];
  var slot = root.querySelector('[data-role="slot"]');
  var slotVal = root.querySelector('[data-role="slot-val"]');
  var check = root.querySelector('[data-role="check"]');
  var out = root.querySelector('[data-role="out"]');
  var caption = root.querySelector('[data-role="caption"]');
  var buttons = root.querySelectorAll("[data-type]");

  // Outputs and compiler messages are copied from real runs (see verify/interfaces/socket, missing, wrongsig).
  var TYPES = {
    card: {
      value: 'Card{Last4: "4242"}', fits: true,
      check: "<code>Card</code> has <code>Pay(amount int) string</code>",
      out: "Paid $30 with card ending 4242",
      caption: "<code>Card</code> has the method <code>Payer</code> asks for, so it fits. Inside <code>checkout</code>, <code>p.Pay(30)</code> runs <strong>Card's</strong> <code>Pay</code> method."
    },
    paypal: {
      value: 'PayPal{Email: "ana@example.com"}', fits: true,
      check: "<code>PayPal</code> has <code>Pay(amount int) string</code>",
      out: "Paid $30 via PayPal (ana@example.com)",
      caption: "<code>PayPal</code> fits too. The <code>checkout</code> code is exactly the same, but this time <code>p.Pay(30)</code> runs <strong>PayPal's</strong> <code>Pay</code> method."
    },
    cash: {
      value: "Cash{}", fits: true,
      check: "<code>Cash</code> has <code>Pay(amount int) string</code>",
      out: "Paid $30 in cash",
      caption: "<code>Cash</code> is an empty struct with no fields at all. It has the right method, and that's the only thing an interface checks."
    },
    coupon: {
      value: 'Coupon{Code: "SAVE5"}', fits: false,
      check: "<code>Coupon</code> has no <code>Pay</code> method",
      out: "cannot use Coupon{…} (value of struct type Coupon) as Payer value in argument to checkout: Coupon does not implement Payer (missing method Pay)",
      caption: "<code>Coupon</code> has a method, but not the one <code>Payer</code> needs. The compiler refuses to build the program, so this mistake can never reach your users."
    },
    voucher: {
      value: "Voucher{}", fits: false,
      check: "<code>Voucher</code>'s <code>Pay</code> takes a <code>float64</code>, not an <code>int</code>",
      out: "cannot use Voucher{} (value of struct type Voucher) as Payer value in argument to checkout: Voucher does not implement Payer (wrong type for method Pay)\n\t\thave Pay(float64) string\n\t\twant Pay(int) string",
      caption: "Close, but not close enough. The method name matches, but the parameter type doesn't. Names, parameters and results must <strong>all</strong> match exactly."
    }
  };

  function later(ms, fn) { timers.push(setTimeout(fn, reduced ? 0 : ms)); }

  function pick(key) {
    var t = TYPES[key];
    timers.forEach(clearTimeout);
    timers = [];
    buttons.forEach(function (b) {
      var on = b.getAttribute("data-type") === key;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    slot.classList.remove("is-fit", "is-nofit", "is-pop");
    slot.classList.add("is-busy");
    slotVal.textContent = t.value;
    check.className = "";
    check.querySelector(".sock-mark").textContent = "?";
    check.lastElementChild.innerHTML = "checking for <code>Pay(amount int) string</code>…";
    out.textContent = "";
    out.classList.remove("is-error");
    caption.innerHTML = "The compiler looks for every method <code>Payer</code> lists on <code>" + t.value.split("{")[0] + "</code>…";

    later(550, function () {
      slot.classList.remove("is-busy");
      void slot.offsetWidth;
      slot.classList.add(t.fits ? "is-fit" : "is-nofit", "is-pop");
      check.className = t.fits ? "is-ok" : "is-bad";
      check.querySelector(".sock-mark").textContent = t.fits ? "✓" : "✗";
      check.lastElementChild.innerHTML = t.check;
    });
    later(1050, function () {
      out.classList.toggle("is-error", !t.fits);
      out.textContent = t.out;
      caption.innerHTML = t.caption;
    });
  }

  buttons.forEach(function (b) {
    b.addEventListener("click", function () { pick(b.getAttribute("data-type")); });
  });
}

/* Wrap each line of an already-highlighted <code> in <span class="ln"> so lines can be lit up. */
function ifcWrapLines(code) {
  var lines = code.innerHTML.split("\n");
  code.innerHTML = lines.map(function (l) { return '<span class="ln">' + (l || " ") + "</span>"; }).join("");
  return code.querySelectorAll(".ln");
}

/* ---------- Type switch ---------- */
function initTypeSwitchViz(root) {
  var reduced = !!(window.LGV && window.LGV.reduced);
  var timers = [];
  var code = root.querySelector('[data-role="code"] code');
  if (window.LGV && !code.getAttribute("data-hl-done")) window.LGV.highlight(code);
  var lines = ifcWrapLines(code);
  var xtype = root.querySelector('[data-role="xtype"]');
  var ret = root.querySelector('[data-role="ret"]');
  var caption = root.querySelector('[data-role="caption"]');
  var buttons = root.querySelectorAll("[data-v]");

  // line numbers inside the snippet (0-based): case lines and the return under each
  var CASES = [2, 4, 6, 8, 10];
  // Results copied from a real run (verify/interfaces/typeswitch).
  var VALUES = [
    { hit: 0, xtype: "int", ret: "int 21, doubled is 42",
      caption: "<code>21</code> is an <code>int</code>, so the very first case matches. Inside it, <code>x</code> is an <code>int</code>, which is why <code>x*2</code> works." },
    { hit: 1, xtype: "string", ret: 'string "Gopher" with 6 letters',
      caption: "Not an <code>int</code>, so Go moves on. <code>case string</code> matches, and there <code>x</code> is a <code>string</code>, so <code>len(x)</code> works." },
    { hit: 2, xtype: "bool", ret: "bool true",
      caption: "<code>true</code> skips the first two cases and matches <code>case bool</code>. Only the first matching case runs." },
    { hit: 3, xtype: "any", ret: "nil, nothing inside",
      caption: "<code>case nil</code> matches when the interface is empty: no type and no value. Here <code>x</code> keeps the type <code>any</code>." },
    { hit: 4, xtype: "any", ret: "some other type: float64",
      caption: "<code>4.5</code> is a <code>float64</code>, and no case lists that type, so <code>default</code> runs. <code>x</code> is still an <code>any</code>, and <code>%T</code> prints the type inside it." }
  ];

  function later(ms, fn) { timers.push(setTimeout(fn, reduced ? 0 : ms)); }

  function clear() {
    timers.forEach(clearTimeout);
    timers = [];
    lines.forEach(function (l) { l.classList.remove("is-run", "is-check", "is-miss", "is-hit"); });
  }

  function setResult(el, text) {
    el.textContent = text;
    el.classList.remove("is-pop");
    void el.offsetWidth;
    el.classList.add("is-pop");
  }

  function run(k) {
    var v = VALUES[k];
    clear();
    buttons.forEach(function (b, q) {
      b.classList.toggle("is-on", q === k);
      b.setAttribute("aria-pressed", q === k ? "true" : "false");
    });
    xtype.textContent = "…";
    ret.textContent = "…";
    caption.innerHTML = "Go checks the type inside <code>v</code> against each <code>case</code>, top to bottom…";
    lines[1].classList.add("is-run");
    var t = 400;
    CASES.forEach(function (lineNo, c) {
      if (c > v.hit) return;
      later(t, function () { lines[lineNo].classList.add("is-check"); });
      t += 420;
      later(t, function () {
        lines[lineNo].classList.remove("is-check");
        if (c === v.hit) {
          lines[lineNo].classList.add("is-hit");
          lines[lineNo + 1].classList.add("is-run");
          setResult(xtype, v.xtype);
          setResult(ret, v.ret);
          caption.innerHTML = v.caption;
        } else {
          lines[lineNo].classList.add("is-miss");
          lines[lineNo + 1].classList.add("is-miss");
        }
      });
    });
  }

  buttons.forEach(function (b, k) {
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", function () { run(k); });
  });
}

/* ---------- Inside an interface value ---------- */
function initIfaceBoxViz(root) {
  var code = root.querySelector('[data-role="code"]');
  var typeSlot = root.querySelector('[data-role="type"]');
  var valSlot = root.querySelector('[data-role="value"]');
  var result = root.querySelector('[data-role="result"]');
  var caption = root.querySelector('[data-role="caption"]');
  var buttons = root.querySelectorAll("[data-s]");

  // Types and values as printed by %T and %v in a real run (verify/interfaces/twoparts).
  var SCENES = [
    { code: "var p Payer", type: null, typeNote: "no label", val: null, valNote: "nothing inside", eq: true,
      caption: "A freshly declared interface variable has no type and no value, so <code>p == nil</code> is <strong>true</strong>." },
    { code: 'p = Card{Last4: "4242"}', type: "main.Card", typeNote: "the label", val: "{4242}", valNote: "a copy of the card", eq: false,
      caption: "Now the box is labelled <code>main.Card</code> and holds a copy of the card. <code>p</code> is not nil, and <code>p.Pay(30)</code> would run Card's method." },
    { code: "p = &GiftCard{Balance: 10}", type: "*main.GiftCard", typeNote: "the label", val: "&{10}", valNote: "points to a gift card", eq: false,
      caption: "A pointer works the same way. The type is <code>*main.GiftCard</code> and the value points to a gift card with a balance of 10." },
    { code: "var g *GiftCard // a nil pointer\np = g", type: "*main.GiftCard", typeNote: "the label is set", val: "nil", valNote: "a nil pointer", eq: false, trap: true,
      caption: "<strong>The trap.</strong> The pointer is nil, but the box still has a label: <code>*main.GiftCard</code>. Because the type part is set, <code>p == nil</code> is <strong>false</strong>." }
  ];

  function fill(slot, text, note, tone) {
    var on = text !== null;
    slot.classList.remove("is-set", "is-pop", "tone-cyan", "tone-violet", "tone-amber", "tone-coral");
    slot.querySelector(".ib-val").textContent = on ? text : "nil";
    slot.querySelector(".ib-note").textContent = note;
    if (on) {
      slot.classList.add("is-set", tone);
      void slot.offsetWidth;
      slot.classList.add("is-pop");
    }
  }

  function show(k) {
    var s = SCENES[k];
    buttons.forEach(function (b, q) {
      b.classList.toggle("is-on", q === k);
      b.setAttribute("aria-pressed", q === k ? "true" : "false");
    });
    code.textContent = s.code;
    code.removeAttribute("data-hl-done");
    if (window.LGV) window.LGV.highlight(code);
    fill(typeSlot, s.type, s.typeNote, "tone-violet");
    fill(valSlot, s.val, s.valNote, s.trap ? "tone-coral" : "tone-cyan");
    result.classList.remove("is-true", "is-false", "is-trap");
    result.classList.add(s.eq ? "is-true" : s.trap ? "is-trap" : "is-false");
    result.querySelector("strong").textContent = s.eq ? "true" : "false";
    caption.innerHTML = s.caption;
  }

  buttons.forEach(function (b, k) {
    b.addEventListener("click", function () { show(k); });
  });
  show(0);
}

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll('[data-viz="payer-socket"]').forEach(initPayerSocketViz);
  document.querySelectorAll('[data-viz="type-switch"]').forEach(initTypeSwitchViz);
  document.querySelectorAll('[data-viz="iface-box"]').forEach(initIfaceBoxViz);
});
