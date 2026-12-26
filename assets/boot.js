// Runs in <head> on blog/video pages, before the first paint: saved theme, and the EN index pages
// follow the visitor's language like the home page does (posts never redirect: a shared link opens what was shared).
(function () {
  try {
    var d = document.documentElement;
    if (localStorage.getItem("tema") === "claro") d.dataset.theme = "light";
    var pt = d.getAttribute("data-pt");
    if (pt) {
      var s = localStorage.getItem("lang"),
        l = ((navigator.languages && navigator.languages[0]) || navigator.language || "").toLowerCase();
      if (s === "pt" || (!s && l.slice(0, 2) === "pt")) location.replace(pt);
    }
  } catch (e) {}
})();
