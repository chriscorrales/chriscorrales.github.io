// HTML for the generated pages. Every value that comes from a post or from YouTube goes through esc().
import { esc } from "./markdown.mjs";
import { CONFIG } from "./content.mjs";

const SITE = CONFIG.url.replace(/\/$/, "");
const abs = (p) => SITE + p;

export const T = {
  en: {
    htmlLang: "en", ogLocale: "en_US", home: "home", blog: "blog", videos: "videos", nav: "Sections", langLabel: "Language",
    themeToLight: "Switch to light theme",
    blogTitle: "Blog · Christian Corrales",
    blogDesc: "Christian Corrales writes about AI in production, LLMs, MCP, Claude automations and the back-end that holds it all up.",
    videosTitle: "Videos · Christian Corrales",
    videosDesc: "Christian Corrales's YouTube videos on AI, LLMs, MCP, Claude and software engineering.",
    minRead: (n) => `${n} min read`,
    translatedFrom: "Translated from Portuguese with AI.",
    readOriginal: "Read the original",
    onlyIn: "in Portuguese",
    back: "all posts",
    newer: "newer", older: "older",
    noPosts: "No posts yet.", noVideos: "No videos yet.",
    subscribe: "subscribe on YouTube",
    latest: "writing & videos", latestSr: " · latest posts and videos",
    allPosts: "all posts →", allVideos: "all videos →",
    rss: "RSS feed",
    updated: "updated",
    top: "top ↑",
    watch: "Watch on YouTube",
    short: "short",
  },
  pt: {
    htmlLang: "pt-BR", ogLocale: "pt_BR", home: "início", blog: "blog", videos: "vídeos", nav: "Seções", langLabel: "Idioma",
    themeToLight: "Mudar para o tema claro",
    blogTitle: "Blog · Christian Corrales",
    blogDesc: "Christian Corrales escreve sobre IA em produção, LLMs, MCP, automações com Claude e o back-end que sustenta tudo isso.",
    videosTitle: "Vídeos · Christian Corrales",
    videosDesc: "Vídeos de Christian Corrales no YouTube sobre IA, LLMs, MCP, Claude e engenharia de software.",
    minRead: (n) => `${n} min de leitura`,
    translatedFrom: "Traduzido do inglês com IA.",
    readOriginal: "Ler o original",
    onlyIn: "em inglês",
    back: "todos os posts",
    newer: "mais novo", older: "mais antigo",
    noPosts: "Nenhum post ainda.", noVideos: "Nenhum vídeo ainda.",
    subscribe: "inscreva-se no YouTube",
    latest: "textos e vídeos", latestSr: " · últimos posts e vídeos",
    allPosts: "todos os posts →", allVideos: "todos os vídeos →",
    rss: "feed RSS",
    updated: "atualizado em",
    top: "topo ↑",
    watch: "Assistir no YouTube",
    short: "short",
  },
};

// /blog/... for English (the default language), /pt/blog/... for Portuguese
export const prefix = (lang) => (lang === CONFIG.defaultLanguage ? "" : `/${lang}`);
export const homeUrl = (lang) => `${prefix(lang)}/`;
export const blogUrl = (lang) => `${prefix(lang)}/blog/`;
export const postUrl = (lang, slug) => `${prefix(lang)}/blog/${slug}/`;
export const videosUrl = (lang) => `${prefix(lang)}/videos/`;
export const feedUrl = (lang) => `${prefix(lang)}/blog/feed.xml`;

const TZ = "America/Sao_Paulo";
export const fmtDate = (d, lang) =>
  new Intl.DateTimeFormat(lang === "pt" ? "pt-BR" : "en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: TZ })
    .format(d)
    .replace(/\./g, "")
    .replace(/ de /g, " ");
export const isoDay = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d); // YYYY-MM-DD

// No inline script or style on generated pages, so the policy can stay strict.
// (GitHub Pages can't send headers: frame-ancestors and HSTS need a proxy like Cloudflare in front.)
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "img-src 'self' https://i.ytimg.com",
  "frame-src https://www.youtube-nocookie.com",
  "connect-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const SUN = `<svg class="sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.2M12 19.8V22M2 12h2.2M19.8 12H22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>`;
const MOON = `<svg class="lua" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>`;

const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;

/**
 * @param {object} p
 * @param {"en"|"pt"} p.lang
 * @param {string} p.path          this page's path, e.g. /blog/my-post/
 * @param {string} p.title
 * @param {string} p.description
 * @param {{en?: string, pt?: string}} p.alternates  same page in each language
 * @param {string} p.navPath       shown after cc@portfolio:
 * @param {"blog"|"videos"} p.section
 * @param {string} p.main
 * @param {string} [p.ogType]
 * @param {string} [p.ogImage]     absolute URL
 * @param {object[]} [p.ld]        JSON-LD nodes
 * @param {string} [p.head]        extra head tags
 * @param {string} [p.langSwitch]  href of the other language (defaults to the alternate, or its section index)
 * @param {boolean} [p.redirectPt] EN index pages follow the visitor's saved language, like the home page
 */
export function layout(p) {
  const t = T[p.lang];
  const other = p.lang === "en" ? "pt" : "en";
  const switchHref = p.langSwitch ?? p.alternates[other] ?? (p.section === "videos" ? videosUrl(other) : blogUrl(other));
  const og = p.ogImage ?? abs(p.lang === "pt" ? "/og-pt.png" : "/og.png");
  const alt = Object.entries(p.alternates)
    .map(([l, href]) => `<link rel="alternate" hreflang="${T[l].htmlLang}" href="${abs(href)}">`)
    .join("\n");
  const xdef = p.alternates[CONFIG.defaultLanguage] ?? p.alternates[p.lang];
  const langLinks =
    p.lang === "en"
      ? `<span aria-current="true">en</span><a href="${switchHref}" hreflang="pt-BR" lang="pt-BR" data-lang="pt">pt</a>`
      : `<a href="${switchHref}" hreflang="en" lang="en" data-lang="en">en</a><span aria-current="true">pt</span>`;
  const navItem = (key, href) => `<li class="keep"><a href="${href}"${p.section === key ? ' class="on" aria-current="page"' : ""}>${t[key]}</a></li>`;
  return `<!DOCTYPE html>
<html lang="${t.htmlLang}"${p.redirectPt ? ` data-pt="${esc(p.alternates.pt ?? "")}"` : ""}>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<script src="/assets/boot.js"></script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta name="author" content="${esc(CONFIG.author)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
<link rel="canonical" href="${abs(p.path)}">
${alt}
${xdef ? `<link rel="alternate" hreflang="x-default" href="${abs(xdef)}">` : ""}
<link rel="alternate" type="application/rss+xml" title="${esc(t.blogTitle)}" href="${abs(feedUrl(p.lang))}">
<meta property="og:type" content="${p.ogType ?? "website"}">
<meta property="og:site_name" content="${esc(CONFIG.author)}">
<meta property="og:locale" content="${t.ogLocale}">
<meta property="og:url" content="${abs(p.path)}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:image" content="${esc(og)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.title)}">
<meta name="twitter:description" content="${esc(p.description)}">
<meta name="twitter:image" content="${esc(og)}">
${p.head ?? ""}
<meta name="theme-color" content="#111111">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${p.ld?.length ? jsonLd({ "@context": "https://schema.org", "@graph": p.ld }) : ""}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:ital,wght@0,300;0,400;0,500;0,600;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/assets/blog.css">
</head>
<body class="pg" id="top">
<div class="scan" aria-hidden="true"></div>
<div class="vig" aria-hidden="true"></div>
<header class="nav">
  <a class="brand" href="${homeUrl(p.lang)}"><span class="host">cc@portfolio:</span><span class="path">${esc(p.navPath)}</span><span class="cur"></span></a>
  <nav aria-label="${t.nav}">
    <ul>
      <li><a href="${homeUrl(p.lang)}">${t.home}</a></li>
      ${navItem("blog", blogUrl(p.lang))}
      ${navItem("videos", videosUrl(p.lang))}
    </ul>
    <div class="lang" role="group" aria-label="${t.langLabel}">${langLinks}</div><button class="tema" type="button" aria-label="${t.themeToLight}">${SUN}${MOON}</button>
  </nav>
</header>
<main class="page">
${p.main}
</main>
<footer class="page-foot">
  <span>${esc(CONFIG.author.toLowerCase())} · <a href="${feedUrl(p.lang)}">${t.rss}</a></span>
  <a href="#top" class="totop">${t.top}</a>
</footer>
<script src="/assets/blog.js" defer></script>
</body>
</html>
`;
}

const tagList = (tags) =>
  Array.isArray(tags) && tags.length ? `<span class="tags">${tags.map((x) => `<span>${esc(x)}</span>`).join("")}</span>` : "";

export function postPage({ lang, post, entry, html, minutes, alternates, prev, next, translatedFrom, ogImage }) {
  const t = T[lang];
  const d = entry.data;
  const url = postUrl(lang, post.slug);
  const notice = translatedFrom
    ? `<p class="xlat">${t.translatedFrom} <a href="${postUrl(translatedFrom, post.slug)}" hreflang="${T[translatedFrom].htmlLang}">${t.readOriginal} →</a></p>`
    : "";
  const pager = (p, label, cls) =>
    p ? `<a class="${cls}" href="${postUrl(p.lang, p.slug)}"><span>${label}</span>${esc(p.title)}</a>` : `<span class="${cls}"></span>`;
  const main = `<article class="post">
  <header class="post-head">
    <p class="cmd"><a href="${blogUrl(lang)}">~/blog</a> $ cat ${esc(post.slug)}.md</p>
    <h1>${esc(d.title)}</h1>
    ${d.description ? `<p class="dek">${esc(d.description)}</p>` : ""}
    <p class="post-meta"><time datetime="${entry.date.toISOString()}">${fmtDate(entry.date, lang)}</time><span>${t.minRead(minutes)}</span>${tagList(d.tags)}</p>
    ${notice}
  </header>
  <div class="prose post-body">
${html}
  </div>
  <nav class="pager" aria-label="${t.blog}">
    ${pager(next, t.newer, "newer")}
    ${pager(prev, t.older, "older")}
  </nav>
  <p class="back"><a href="${blogUrl(lang)}">← ${t.back}</a></p>
</article>`;
  return layout({
    lang,
    path: url,
    title: `${d.title} · ${CONFIG.author}`,
    description: d.description || "",
    alternates,
    navPath: `~/blog/${post.slug}`,
    section: "blog",
    main,
    ogType: "article",
    ogImage,
    head: [
      `<meta property="article:published_time" content="${entry.date.toISOString()}">`,
      `<meta property="article:author" content="${esc(CONFIG.author)}">`,
      ...(Array.isArray(d.tags) ? d.tags.map((x) => `<meta property="article:tag" content="${esc(x)}">`) : []),
    ].join("\n"),
    ld: [
      {
        "@type": "BlogPosting",
        "@id": abs(url) + "#post",
        mainEntityOfPage: abs(url),
        url: abs(url),
        headline: d.title,
        description: d.description || undefined,
        inLanguage: t.htmlLang,
        datePublished: entry.date.toISOString(),
        dateModified: (d.updated ? new Date(d.updated) : entry.date).toISOString(),
        image: ogImage ?? abs(lang === "pt" ? "/og-pt.png" : "/og.png"),
        keywords: Array.isArray(d.tags) ? d.tags.join(", ") : undefined,
        author: { "@id": abs("/#person"), "@type": "Person", name: CONFIG.author, url: abs("/") },
        publisher: { "@id": abs("/#person") },
        isPartOf: { "@type": "Blog", "@id": abs(blogUrl(lang)) + "#blog", url: abs(blogUrl(lang)) },
        ...(translatedFrom ? { translationOfWork: { "@id": abs(postUrl(translatedFrom, post.slug)) + "#post" } } : {}),
      },
    ],
  });
}

// one row per post; a post that only exists in the other language links there, marked with its language
export function postRow(lang, item) {
  const t = T[lang];
  const foreign = item.lang !== lang;
  return `<li class="row-post">
      <time datetime="${item.date.toISOString()}">${fmtDate(item.date, lang)}</time>
      <div>
        <a href="${postUrl(item.lang, item.slug)}"${foreign ? ` hreflang="${T[item.lang].htmlLang}"` : ""}>${esc(item.title)}</a>${foreign ? ` <span class="only">[${t.onlyIn}]</span>` : ""}
        ${item.description ? `<p>${esc(item.description)}</p>` : ""}
      </div>
    </li>`;
}

export function blogIndex({ lang, items }) {
  const t = T[lang];
  const byYear = new Map();
  for (const it of items) {
    const y = isoDay(it.date).slice(0, 4);
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y).push(it);
  }
  const list = items.length
    ? [...byYear].map(([y, rows]) => `<section class="year"><h2 class="yr">${y}</h2><ol class="posts">${rows.map((r) => postRow(lang, r)).join("")}</ol></section>`).join("\n")
    : `<p class="empty">${t.noPosts}</p>`;
  const main = `<header class="idx-head">
  <h1 class="h2"><span class="n">$</span> <span class="t">ls ~/blog</span></h1>
  <p class="lead">${esc(t.blogDesc)}</p>
  <p class="feed"><a href="${feedUrl(lang)}">${t.rss} ↗</a></p>
</header>
${list}`;
  return layout({
    lang,
    path: blogUrl(lang),
    title: t.blogTitle,
    description: t.blogDesc,
    alternates: { en: blogUrl("en"), pt: blogUrl("pt") },
    navPath: "~/blog",
    section: "blog",
    main,
    redirectPt: lang === "en",
    ld: [{ "@type": "Blog", "@id": abs(blogUrl(lang)) + "#blog", url: abs(blogUrl(lang)), name: t.blogTitle, inLanguage: t.htmlLang, author: { "@id": abs("/#person") } }],
  });
}

export const videoTitle = (v, lang) => (v.titles && v.titles[lang]) || v.title;

export function videoCard(v, lang) {
  const t = T[lang];
  const title = videoTitle(v, lang);
  return `<li class="vid">
      <a href="https://www.youtube.com/watch?v=${v.id}" rel="noopener noreferrer" data-yt="${v.id}">
        <span class="thumb"><img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy" decoding="async"><span class="yt-btn" aria-hidden="true">▶</span></span>
        <span class="vt">${esc(title)}</span>
      </a>
      <span class="vm"><time datetime="${esc(v.published)}">${fmtDate(new Date(v.published), lang)}</time>${v.short ? ` · ${t.short}` : ""}</span>
    </li>`;
}

export function videosPage({ lang, videos }) {
  const t = T[lang];
  const yt = CONFIG.youtube;
  const channel = yt.handle ? `https://www.youtube.com/@${encodeURIComponent(yt.handle.replace(/^@/, ""))}` : yt.channelId ? `https://www.youtube.com/channel/${encodeURIComponent(yt.channelId)}` : "";
  const main = `<header class="idx-head">
  <h1 class="h2"><span class="n">$</span> <span class="t">ls ~/videos</span></h1>
  <p class="lead">${esc(t.videosDesc)}</p>
  ${channel ? `<p class="feed"><a href="${channel}?sub_confirmation=1" rel="noopener noreferrer">${t.subscribe} ↗</a></p>` : ""}
</header>
${videos.length ? `<ol class="vids">${videos.map((v) => videoCard(v, lang)).join("")}</ol>` : `<p class="empty">${t.noVideos}</p>`}`;
  return layout({
    lang,
    path: videosUrl(lang),
    title: t.videosTitle,
    description: t.videosDesc,
    alternates: { en: videosUrl("en"), pt: videosUrl("pt") },
    navPath: "~/videos",
    section: "videos",
    main,
    redirectPt: lang === "en",
    ld: videos.slice(0, 30).map((v) => ({
      "@type": "VideoObject",
      name: videoTitle(v, lang),
      description: v.description || videoTitle(v, lang),
      thumbnailUrl: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
      uploadDate: v.published,
      contentUrl: `https://www.youtube.com/watch?v=${v.id}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${v.id}`,
    })),
  });
}

// the section injected into the hand-written home pages (index.html, pt/index.html)
export function homeLatest({ lang, posts, videos, n }) {
  const t = T[lang];
  // home pages use relative links (they also open from file://)
  const r = (p) => (lang === "pt" ? ".." + p : "." + p);
  const postsHtml = posts.length
    ? `<div class="latest-col"><h3 class="latest-h">~/blog</h3><ol class="posts">${posts
        .map((it) => postRow(lang, it).replace(/href="\//g, `href="${r("/")}`))
        .join("")}</ol><a class="more" href="${r(blogUrl(lang))}">${t.allPosts}</a></div>`
    : "";
  const vidsHtml = videos.length
    ? `<div class="latest-col"><h3 class="latest-h">~/videos</h3><ol class="vids">${videos.map((v) => videoCard(v, lang)).join("")}</ol><a class="more" href="${r(videosUrl(lang))}">${t.allVideos}</a></div>`
    : "";
  return `<section id="blog" class="block latest" data-path="~/blog">
  <h2 class="h2" data-scramble><span class="n">${n}</span> <span class="t">${esc(t.latest)}</span><span class="sr">${t.latestSr}</span></h2>
  <div class="latest-grid reveal${posts.length && videos.length ? "" : " one"}">${postsHtml}${vidsHtml}</div>
</section>
`;
}

const xml = (s) => esc(s);

export function feed({ lang, items, lastBuild }) {
  const t = T[lang];
  const self = abs(feedUrl(lang));
  const entries = items
    .slice(0, 30)
    .map(
      (it) => `  <item>
    <title>${xml(it.title)}</title>
    <link>${abs(postUrl(lang, it.slug))}</link>
    <guid isPermaLink="true">${abs(postUrl(lang, it.slug))}</guid>
    <pubDate>${it.date.toUTCString()}</pubDate>
    ${it.description ? `<description>${xml(it.description)}</description>` : ""}
    ${(it.tags || []).map((x) => `<category>${xml(x)}</category>`).join("")}
    <content:encoded><![CDATA[${it.html.replace(/]]>/g, "]]]]><![CDATA[>").replace(/(src|href)="\//g, `$1="${SITE}/`)}]]></content:encoded>
  </item>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel>
  <title>${xml(t.blogTitle)}</title>
  <link>${abs(blogUrl(lang))}</link>
  <atom:link href="${self}" rel="self" type="application/rss+xml"/>
  <description>${xml(t.blogDesc)}</description>
  <language>${t.htmlLang}</language>
  <lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>
${entries}
</channel>
</rss>
`;
}

export function sitemap(urls) {
  const body = urls
    .map(
      (u) => `  <url>
    <loc>${abs(u.loc)}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ""}
${Object.entries(u.alternates || {})
  .map(([l, href]) => `    <xhtml:link rel="alternate" hreflang="${T[l].htmlLang}" href="${abs(href)}"/>`)
  .join("\n")}${u.alternates?.[CONFIG.defaultLanguage] ? `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(u.alternates[CONFIG.defaultLanguage])}"/>` : ""}
  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>
`;
}
