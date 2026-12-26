// Markdown -> HTML for posts. The output always goes through an allowlist sanitizer:
// raw HTML in a post (or anything a translation brings back) can't add scripts, iframes, styles or event handlers.
import { Marked, Renderer } from "marked";
import { markedHighlight } from "marked-highlight";
import hljs from "highlight.js";
import sanitizeHtml from "sanitize-html";
import { slugify, YT_ID_RE } from "./content.mjs";

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// https://www.youtube.com/watch?v=ID, https://youtu.be/ID, /shorts/ID, /live/ID, /embed/ID
export function youtubeId(href) {
  let u;
  try {
    u = new URL(href);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let id = null;
  if (host === "youtu.be") id = u.pathname.slice(1);
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else id = u.pathname.match(/^\/(?:shorts|live|embed)\/([^/?#]+)/)?.[1] ?? null;
  }
  return id && YT_ID_RE.test(id) ? id : null;
}

// the click-to-load player: nothing from YouTube loads (no cookies, no tracking) until the reader presses play
export function youtubeFacade(id, title, lang) {
  const label = lang === "pt" ? "Assistir no YouTube" : "Watch on YouTube";
  const t = title ? esc(title) : "";
  return (
    `<figure class="yt" data-yt="${id}">` +
    `<a class="yt-play" href="https://www.youtube.com/watch?v=${id}" aria-label="${esc(label)}${t ? `: ${t}` : ""}">` +
    `<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy" decoding="async">` +
    `<span class="yt-btn" aria-hidden="true">▶</span></a>` +
    (title ? `<figcaption>${t}</figcaption>` : "") +
    `</figure>`
  );
}

const SANITIZE = {
  allowedTags: [
    "h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "blockquote", "pre", "code", "span", "div",
    "ul", "ol", "li", "dl", "dt", "dd", "strong", "b", "em", "i", "del", "s", "ins", "mark", "sup", "sub", "kbd", "abbr", "small",
    "a", "img", "figure", "figcaption", "table", "thead", "tbody", "tr", "th", "td", "details", "summary", "input",
  ],
  allowedAttributes: {
    a: ["href", "title", "rel", "class", "aria-label", "aria-hidden"],
    img: ["src", "alt", "title", "width", "height", "loading", "decoding"],
    h2: ["id"], h3: ["id"], h4: ["id"], h5: ["id"], h6: ["id"],
    code: ["class"], span: ["class"], pre: ["class"], div: ["class"],
    th: ["align"], td: ["align"], ol: ["start"], abbr: ["title"],
    input: ["type", "checked", "disabled"],
  },
  allowedClasses: {
    code: ["hljs", "language-*"],
    span: ["hljs-*"],
    pre: ["code"],
    a: ["anchor"],
    div: ["table-wrap"],
  },
  allowedSchemes: ["https", "http", "mailto"],
  allowedSchemesByTag: { img: [] }, // images come only from this site (/blog/<slug>/...)
  allowProtocolRelative: false,
  disallowedTagsMode: "discard",
  // only images processed by the build (raw HTML <img> pointing anywhere else is dropped)
  exclusiveFilter: (frame) => frame.tag === "img" && !/^\/blog\/[a-z0-9-]+\//.test(frame.attribs.src || ""),
  transformTags: {
    a: (tag, attribs) => {
      const href = attribs.href || "";
      if (/^https?:\/\//i.test(href)) attribs.rel = "noopener noreferrer";
      return { tagName: "a", attribs };
    },
    input: (tag, attribs) => (attribs.type === "checkbox" ? { tagName: "input", attribs: { ...attribs, disabled: "" } } : { tagName: "span", attribs: {} }),
  },
};

/**
 * @param {string} md          post body
 * @param {object} opts
 * @param {string} opts.where  file path, for error messages
 * @param {string} opts.lang   "en" | "pt"
 * @param {(src: string) => {url: string, width: number, height: number}} opts.image  resolves a relative image path
 */
export function renderMarkdown(md, { where, lang, image }) {
  const ids = new Set();
  const marked = new Marked(
    markedHighlight({
      emptyLangClass: "hljs",
      langPrefix: "hljs language-",
      highlight(code, lang) {
        const language = hljs.getLanguage(lang) ? lang : "plaintext";
        return hljs.highlight(code, { language }).value;
      },
    }),
  );
  marked.use({
    gfm: true,
    renderer: {
      heading({ tokens, depth, text }) {
        const level = Math.min(Math.max(depth, 2), 6); // the post title is the page's only <h1>
        let id = slugify(text.replace(/<[^>]+>/g, "")) || "section";
        for (let n = 2; ids.has(id); n++) id = `${id.replace(/-\d+$/, "")}-${n}`;
        ids.add(id);
        return `<h${level} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true">#</a>${this.parser.parseInline(tokens)}</h${level}>\n`;
      },
      image({ href, title, text }) {
        const img = image(href);
        return `<img src="${esc(img.url)}" alt="${esc(text)}"${title ? ` title="${esc(title)}"` : ""} width="${img.width}" height="${img.height}" loading="lazy" decoding="async">`;
      },
      paragraph(token) {
        const t = token.tokens ?? [];
        const only = t.length === 1 ? t[0] : null;
        // a paragraph that is just a YouTube link becomes a player
        if (only && only.type === "link" && youtubeId(only.href)) {
          const label = only.text && only.text !== only.href ? only.text : "";
          return `<p>@@YT:${youtubeId(only.href)}:${Buffer.from(label).toString("base64url")}@@</p>\n`;
        }
        // a paragraph that is just an image becomes a figure; the image title becomes the caption
        if (only && only.type === "image") {
          const cap = only.title ? `<figcaption>${esc(only.title)}</figcaption>` : "";
          return `<figure>${this.parser.parseInline(t)}${cap}</figure>\n`;
        }
        return `<p>${this.parser.parseInline(t)}</p>\n`;
      },
      table(token) {
        // keep marked's table markup, just make it scroll on small screens
        return `<div class="table-wrap">${Renderer.prototype.table.call(this, token)}</div>\n`;
      },
    },
  });

  // check every image before rendering so the error names the file
  marked.use({
    walkTokens(tok) {
      if (tok.type !== "image") return;
      const href = tok.href || "";
      if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("//")) {
        throw new Error(`${where}: image "${href}" is external. Download it into the post folder and use a relative path (./image.png): the site only serves its own images.`);
      }
    },
  });

  let html = marked.parse(md);
  html = sanitizeHtml(html, SANITIZE);
  html = html.replace(/<p>@@YT:([A-Za-z0-9_-]{11}):([A-Za-z0-9_-]*)@@<\/p>/g, (_, id, b64) =>
    youtubeFacade(id, Buffer.from(b64, "base64url").toString("utf8"), lang),
  );
  return html;
}

export function plainText(md) {
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#>*_`~|-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const readingMinutes = (md) => Math.max(1, Math.round(plainText(md).split(" ").length / 220));
