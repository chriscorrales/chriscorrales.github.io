// Blog and video pages: theme switch, language choice, click-to-load YouTube, copy buttons on code.
(() => {
  "use strict";
  const root = document.documentElement;
  const PT = root.lang.toLowerCase().startsWith("pt");
  const tr = (p, e) => (PT ? p : e);
  const $$ = (s, e = document) => [...e.querySelectorAll(s)];

  /* theme */
  const meta = document.querySelector('meta[name="theme-color"]');
  function syncTheme() {
    const light = root.dataset.theme === "light";
    if (meta) meta.content = light ? "#f3f3f3" : "#111111";
    $$(".tema").forEach((b) => b.setAttribute("aria-label", light ? tr("Mudar para o tema escuro", "Switch to dark theme") : tr("Mudar para o tema claro", "Switch to light theme")));
  }
  $$(".tema").forEach((b) =>
    b.addEventListener("click", () => {
      if (root.dataset.theme === "light") delete root.dataset.theme;
      else root.dataset.theme = "light";
      try {
        localStorage.setItem("tema", root.dataset.theme === "light" ? "claro" : "escuro");
      } catch (_) {}
      syncTheme();
    }),
  );
  syncTheme();

  /* language: remember the choice (the home page reads it too) */
  $$(".lang a").forEach((a) =>
    a.addEventListener("click", () => {
      try {
        localStorage.setItem("lang", a.dataset.lang);
      } catch (_) {}
    }),
  );

  /* YouTube: nothing loads from YouTube until the reader presses play, and then from youtube-nocookie.com */
  const ID = /^[A-Za-z0-9_-]{11}$/;
  function play(box, id, title) {
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    f.title = title || "YouTube";
    f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.className = "yt-frame";
    box.replaceChildren(f);
    f.focus();
  }
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest(".yt-play, .vid a[data-yt]");
    if (!a) return;
    const fig = a.closest(".yt");
    const id = fig ? fig.dataset.yt : a.dataset.yt;
    if (!ID.test(id || "")) return;
    if (fig) {
      e.preventDefault();
      play(wrap(a), id, fig.querySelector("figcaption")?.textContent);
      return;
    }
    // video card: the player goes above the link, and the title keeps linking to YouTube
    const thumb = a.querySelector(".thumb");
    if (!thumb) return;
    e.preventDefault();
    const box = document.createElement("div");
    box.className = "yt-box";
    a.before(box);
    thumb.remove();
    play(box, id, a.querySelector(".vt")?.textContent);
  });
  // swap the thumbnail for a 16:9 box that holds the player
  function wrap(el) {
    const box = document.createElement("div");
    box.className = "yt-box";
    el.replaceWith(box);
    return box;
  }

  /* copy button on code blocks */
  if (navigator.clipboard)
    $$(".post-body pre").forEach((pre) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "copy";
      b.textContent = tr("copiar", "copy");
      b.addEventListener("click", () => {
        navigator.clipboard.writeText(pre.querySelector("code")?.innerText ?? pre.innerText).then(() => {
          b.textContent = tr("copiado ✓", "copied ✓");
          setTimeout(() => (b.textContent = tr("copiar", "copy")), 1600);
        });
      });
      pre.append(b);
    });
})();
