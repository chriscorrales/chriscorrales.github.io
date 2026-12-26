// Builds the whole site into _site/: the hand-written pages are copied as they are,
// posts and videos are generated, and the home pages get the "latest" section.
//   node scripts/build.mjs            published posts only (what goes live)
//   node scripts/build.mjs --drafts   also drafts and future-dated posts (local preview)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
import { ROOT, CONFIG, LANGS, otherLang, loadPosts, loadVideos, rel } from "./lib/content.mjs";
import { renderMarkdown, readingMinutes } from "./lib/markdown.mjs";
import * as tpl from "./lib/templates.mjs";

const OUT = path.join(ROOT, "_site");
const CACHE = path.join(ROOT, "node_modules/.cache/site-images");
const DRAFTS = process.argv.includes("--drafts");
const NOW = new Date();

// Only these leave the repo. Anything else (scripts, content sources, config, dotfiles) is never published.
const STATIC = ["index.html", "journey", "pt", "assets", "favicon.svg", "favicon-48.png", "apple-touch-icon.png", "og.png", "og-pt.png", "robots.txt", "static"];

const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"]);
const MAX_WIDTH = 1600;

function write(p, content) {
  const file = path.join(OUT, p);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function copyStatic() {
  for (const name of STATIC) {
    const src = path.join(ROOT, name);
    if (!fs.existsSync(src)) continue;
    // static/ is for loose files (a PDF, a CNAME, a verification file): its contents go to the site root
    const dest = name === "static" ? OUT : path.join(OUT, name);
    fs.cpSync(src, dest, { recursive: true, filter: (s) => !path.basename(s).startsWith(".") || s === src });
  }
}

// Re-encodes every image: strips EXIF (GPS, camera serial…), applies rotation, caps the width.
// The result is cached by content hash so rebuilds stay fast.
async function processImage(src, destRel) {
  const ext = path.extname(src).toLowerCase();
  const buf = fs.readFileSync(src);
  const key = crypto.createHash("sha256").update(buf).update(String(MAX_WIDTH)).digest("hex").slice(0, 24) + ext;
  const cached = path.join(CACHE, key);
  const meta = cached + ".json";
  let info;
  if (fs.existsSync(cached) && fs.existsSync(meta)) {
    info = JSON.parse(fs.readFileSync(meta, "utf8"));
  } else {
    const animated = ext === ".gif" || ext === ".webp";
    let img = sharp(buf, { animated, limitInputPixels: 100e6 }).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true });
    if (ext === ".png") img = img.png({ compressionLevel: 9, palette: false });
    else if (ext === ".jpg" || ext === ".jpeg") img = img.jpeg({ quality: 82, mozjpeg: true });
    else if (ext === ".webp") img = img.webp({ quality: 82 });
    else if (ext === ".gif") img = img.gif();
    else if (ext === ".avif") img = img.avif({ quality: 60 });
    const { data, info: i } = await img.toBuffer({ resolveWithObject: true });
    info = { width: i.width, height: i.pageHeight ?? i.height };
    fs.mkdirSync(CACHE, { recursive: true });
    fs.writeFileSync(cached, data);
    fs.writeFileSync(meta, JSON.stringify(info));
  }
  const dest = path.join(OUT, destRel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(cached, dest);
  return info;
}

async function postAssets(post) {
  const assets = new Map(); // "foto.png" or "img/foto.png" -> { url, width, height }
  const walk = async (dir) => {
    for (const name of fs.readdirSync(dir).sort()) {
      if (name.startsWith(".")) continue;
      const full = path.join(dir, name);
      const relName = path.relative(post.dir, full).split(path.sep).join("/");
      if (fs.statSync(full).isDirectory()) {
        await walk(full);
        continue;
      }
      const ext = path.extname(name).toLowerCase();
      if (name.endsWith(".md")) continue;
      if (ext === ".svg") throw new Error(`${rel(full)}: SVG is not allowed in posts (an SVG can carry scripts). Export it as PNG or WebP.`);
      if (!IMAGE_EXT.has(ext)) {
        console.warn(`  ! ${rel(full)}: ignored (only images are published from a post folder; put other files in static/)`);
        continue;
      }
      if (!/^[A-Za-z0-9._/-]+$/.test(relName)) throw new Error(`${rel(full)}: rename the file without spaces or accents (e.g. minha-foto.png)`);
      const info = await processImage(full, `blog/${post.slug}/${relName}`);
      assets.set(relName, { url: `/blog/${post.slug}/${relName}`, ...info });
    }
  };
  await walk(post.dir);
  return assets;
}

const isPublished = (entry) => DRAFTS || (entry.data.draft !== true && entry.date <= NOW);

// The hand-written pages get the blog link in their nav once there is something to show,
// and the home pages also get the "latest" section right below the hero.
const PAGES = {
  en: [{ file: "index.html", home: true, blog: "blog/" }, { file: "journey/index.html", blog: "../blog/" }],
  pt: [{ file: "pt/index.html", home: true, blog: "blog/" }, { file: "pt/trajetoria/index.html", blog: "../blog/" }],
};

function injectPages(lang, latestHtml) {
  const t = tpl.T[lang];
  for (const page of PAGES[lang]) {
    let html = fs.readFileSync(path.join(ROOT, page.file), "utf8");
    if (!html.includes("<!-- @nav-blog -->")) throw new Error(`${page.file}: the <!-- @nav-blog --> marker is missing`);
    if (page.home && !html.includes("<!-- @latest -->")) throw new Error(`${page.file}: the <!-- @latest --> marker is missing`);
    if (latestHtml) {
      html = html.replace("<!-- @nav-blog -->", `<li class="keep"><a href="${page.blog}">${t.blog}</a></li>`);
      if (page.home) {
        html = html
          .replace("<!-- @latest -->", latestHtml)
          .replace("</head>", `<link rel="stylesheet" href="${lang === CONFIG.defaultLanguage ? "" : "../"}assets/blog.css">\n</head>`);
      }
    } else {
      html = html.replace(/[ \t]*<!-- @nav-blog -->\n?/, "");
    }
    if (page.home) {
      html = html.replace(/<!-- @latest -->\n?/, "");
      // number the sections in page order (01, 02…), with or without the "latest" section
      let i = 0;
      html = html.replace(/(<span class="n">)\d\d(<\/span>)/g, (_, a, b) => a + String(++i).padStart(2, "0") + b);
    }
    write(page.file, html);
  }
}

async function main() {
  const t0 = Date.now();
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  copyStatic();

  const posts = loadPosts();
  const { videos: allVideos } = loadVideos();
  const videos = allVideos.filter((v) => CONFIG.youtube.includeShorts || !v.short);

  // render every published entry
  const rendered = []; // { lang, slug, post, entry, html, title, description, date, tags, ogImage }
  for (const post of posts) {
    const live = LANGS.filter((l) => post.files[l] && isPublished(post.files[l]));
    if (!live.length) continue;
    const assets = await postAssets(post);
    for (const lang of live) {
      const entry = post.files[lang];
      const where = rel(entry.file);
      const image = (href) => {
        const clean = decodeURI(href).replace(/^\.\//, "");
        if (clean.includes("..") || clean.startsWith("/")) throw new Error(`${where}: image "${href}" must be a file inside the post folder`);
        const a = assets.get(clean);
        if (!a) throw new Error(`${where}: image "${href}" not found in ${rel(post.dir)}/`);
        return a;
      };
      const html = renderMarkdown(entry.body, { where, lang, image });
      let ogImage;
      if (entry.data.cover) ogImage = CONFIG.url.replace(/\/$/, "") + image(String(entry.data.cover)).url;
      rendered.push({
        lang, slug: post.slug, post, entry, html, ogImage,
        title: entry.data.title, description: entry.data.description || "", date: entry.date, tags: entry.data.tags || [],
        minutes: readingMinutes(entry.body),
        translatedFrom: entry.data.translated_from && live.includes(entry.data.translated_from) ? entry.data.translated_from : null,
        alternates: Object.fromEntries(live.map((l) => [l, tpl.postUrl(l, post.slug)])),
      });
    }
  }
  const byDate = (a, b) => b.date - a.date;

  const sitemapUrls = [
    { loc: "/", alternates: { en: "/", pt: "/pt/" } },
    { loc: "/pt/", alternates: { en: "/", pt: "/pt/" } },
    { loc: "/journey/", alternates: { en: "/journey/", pt: "/pt/trajetoria/" } },
    { loc: "/pt/trajetoria/", alternates: { en: "/journey/", pt: "/pt/trajetoria/" } },
  ];
  const llms = [];

  for (const lang of LANGS) {
    const native = rendered.filter((r) => r.lang === lang).sort(byDate);
    // posts that exist only in the other language still show up, marked with their language
    const foreign = rendered.filter((r) => r.lang === otherLang(lang) && !r.alternates[lang]);
    const listed = [...native, ...foreign].sort(byDate);

    native.forEach((r, i) => {
      const next = native[i - 1]; // newer
      const prev = native[i + 1]; // older
      write(
        `${tpl.postUrl(lang, r.slug)}index.html`,
        tpl.postPage({
          lang, post: r.post, entry: r.entry, html: r.html, minutes: r.minutes, alternates: r.alternates, translatedFrom: r.translatedFrom, ogImage: r.ogImage,
          prev: prev && { lang, slug: prev.slug, title: prev.title },
          next: next && { lang, slug: next.slug, title: next.title },
        }),
      );
      sitemapUrls.push({ loc: tpl.postUrl(lang, r.slug), lastmod: tpl.isoDay(r.entry.data.updated ? new Date(r.entry.data.updated) : r.date), alternates: r.alternates });
      if (lang === "en") llms.push(`- [${r.title}](${CONFIG.url}${tpl.postUrl(lang, r.slug)})${r.description ? `: ${r.description}` : ""}`);
    });

    write(`${tpl.blogUrl(lang)}index.html`, tpl.blogIndex({ lang, items: listed }));
    write(`${tpl.videosUrl(lang)}index.html`, tpl.videosPage({ lang, videos }));
    write(tpl.feedUrl(lang), tpl.feed({ lang, items: native, lastBuild: native[0]?.date ?? NOW }));
    sitemapUrls.push({ loc: tpl.blogUrl(lang), alternates: { en: tpl.blogUrl("en"), pt: tpl.blogUrl("pt") } });
    if (videos.length) sitemapUrls.push({ loc: tpl.videosUrl(lang), alternates: { en: tpl.videosUrl("en"), pt: tpl.videosUrl("pt") } });

    const latest = listed.length || videos.length ? tpl.homeLatest({ lang, posts: listed.slice(0, 4), videos: videos.slice(0, 2), n: "00" }) : "";
    injectPages(lang, latest);
  }

  write("sitemap.xml", tpl.sitemap(sitemapUrls));
  let llmsTxt = fs.readFileSync(path.join(ROOT, "llms.txt"), "utf8");
  if (llms.length) llmsTxt = llmsTxt.trimEnd() + `\n\n## Blog\n\n${llms.join("\n")}\n`;
  write("llms.txt", llmsTxt);
  write(".nojekyll", "");

  const n = rendered.length;
  console.log(`built _site/ in ${Date.now() - t0} ms · ${n} post page${n === 1 ? "" : "s"} · ${videos.length} video${videos.length === 1 ? "" : "s"}${DRAFTS ? " · drafts included" : ""}`);
}

main().catch((e) => {
  // marked appends a "please report this" line to errors thrown from our renderer hooks
  console.error(`\n✗ build failed: ${e.message.replace(/\s*Please report this to https:\/\/github.com\/markedjs\/marked\.?\s*$/, "")}`);
  process.exit(1);
});
