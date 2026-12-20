/* Theme: light / dark with localStorage persistence.
   Loaded in <head> (not deferred) so the right theme is applied before first paint. */
(function () {
  var KEY = "lgv-theme";
  var root = document.documentElement;
  root.classList.add("js");

  function stored() {
    try { return localStorage.getItem(KEY) || localStorage.getItem("gv-theme"); } catch (e) { return null; }
  }
  function system() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  var initial = stored();
  root.setAttribute("data-theme", initial === "dark" || initial === "light" ? initial : system());

  function current() { return root.getAttribute("data-theme"); }

  function label() {
    var dark = current() === "dark";
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
      btn.setAttribute("title", dark ? "Light theme" : "Dark theme");
    });
  }

  function apply(theme) {
    root.classList.add("theme-anim");
    root.setAttribute("data-theme", theme);
    try { localStorage.setItem(KEY, theme); } catch (e) { /* private mode */ }
    label();
    setTimeout(function () { root.classList.remove("theme-anim"); }, 350);
  }

  // Follow the OS setting until the reader picks a theme themselves.
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onChange = function (e) { if (!stored()) { root.setAttribute("data-theme", e.matches ? "dark" : "light"); label(); } };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
  }

  document.addEventListener("DOMContentLoaded", function () {
    label();
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        apply(current() === "dark" ? "light" : "dark");
      });
    });
  });
})();
