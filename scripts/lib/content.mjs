// Reads posts from content/blog/<slug>/index.<lang>.md and the video list from data/youtube.json.
// Shared by build.mjs, translate.mjs and new-post.mjs.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const BLOG_DIR = path.join(ROOT, "content/blog");
export const DATA_DIR = path.join(ROOT, "data");
export const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, "site.config.json"), "utf8"));
export const LANGS = CONFIG.languages; // ["en", "pt"]
export const otherLang = (l) => LANGS.find((x) => x !== l);

// a slug is the folder name: lowercase ascii, digits and dashes. It ends up in URLs and paths, so be strict.
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugify(s) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

const FM_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

export function parseFile(file) {
  const raw = fs.readFileSync(file, "utf8");
  const m = raw.match(FM_RE);
  if (!m) throw new Error(`${rel(file)}: missing front matter (--- ... ---) at the top`);
  let data;
  try {
    data = YAML.parse(m[1], { schema: "core" }) ?? {};
  } catch (e) {
    throw new Error(`${rel(file)}: invalid YAML front matter: ${e.message}`);
  }
  return { data, body: m[2].replace(/^\s+/, ""), raw };
}

export function serialize(data, body) {
  const fm = YAML.stringify(data, { lineWidth: 0 }).trimEnd();
  return `---\n${fm}\n---\n\n${body.trim()}\n`;
}

// What the translation depends on. Changing date/tags/draft doesn't trigger a new (paid) translation.
export function sourceHash(data, body) {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify([data.title ?? "", data.description ?? "", body.trim()]))
    .digest("hex")
    .slice(0, 16);
}

export const rel = (p) => path.relative(ROOT, p);

export function toDate(v, where) {
  const d = v instanceof Date ? v : new Date(String(v));
  if (Number.isNaN(d.getTime())) throw new Error(`${where}: invalid date "${v}"`);
  return d;
}

/**
 * Every post folder, with one entry per language file found.
 * Returns [{ slug, dir, files: { pt?: {...}, en?: {...} } }]
 */
export function loadPosts() {
  if (!fs.existsSync(BLOG_DIR)) return [];
  const out = [];
  for (const slug of fs.readdirSync(BLOG_DIR).sort()) {
    const dir = path.join(BLOG_DIR, slug);
    if (!fs.statSync(dir).isDirectory() || slug.startsWith("_") || slug.startsWith(".")) continue;
    if (!SLUG_RE.test(slug)) throw new Error(`content/blog/${slug}: folder name must be lowercase letters, digits and dashes (e.g. meu-primeiro-post)`);
    const files = {};
    for (const lang of LANGS) {
      const file = path.join(dir, `index.${lang}.md`);
      if (!fs.existsSync(file)) continue;
      const { data, body } = parseFile(file);
      if (!data.title) throw new Error(`${rel(file)}: front matter needs a title`);
      if (data.date == null) throw new Error(`${rel(file)}: front matter needs a date`);
      files[lang] = { lang, file, data, body, date: toDate(data.date, rel(file)) };
    }
    if (!Object.keys(files).length) continue;
    out.push({ slug, dir, files });
  }
  return out;
}

export function loadVideos() {
  const file = path.join(DATA_DIR, "youtube.json");
  if (!fs.existsSync(file)) return { file, videos: [] };
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  return { file, videos: Array.isArray(json.videos) ? json.videos : [] };
}

export function writeJSONIfChanged(file, value) {
  const next = JSON.stringify(value, null, 2) + "\n";
  const prev = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  if (prev === next) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, next);
  return true;
}

export const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;
