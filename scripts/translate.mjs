// Writes the missing language of each post with Claude, as a sibling file you can read, edit and commit:
//   content/blog/<slug>/index.pt.md  (you wrote it)  ->  content/blog/<slug>/index.en.md  (generated)
// It also translates YouTube video titles in data/youtube.json.
//
// A generated file carries translated_from + source_hash in its front matter. When the original's title,
// description or text changes, the hash changes and the post is translated again. Date, tags, draft and
// cover are copied over without calling the API. To fix a translation by hand and keep it, set
// `translation: manual` in its front matter: it is never overwritten again.
//
//   node scripts/translate.mjs              translate what's missing or outdated (skips drafts)
//   node scripts/translate.mjs --drafts     include drafts
//   node scripts/translate.mjs --dry-run    only list what would be translated
//   node scripts/translate.mjs --force <slug>   translate this post again even if it's up to date
import fs from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { CONFIG, LANGS, otherLang, loadPosts, loadVideos, parseFile, serialize, sourceHash, rel, writeJSONIfChanged, YT_ID_RE } from "./lib/content.mjs";

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const DRAFTS = args.includes("--drafts");
const FORCE = args.includes("--force") ? args[args.indexOf("--force") + 1] : null;
const MODEL = process.env.TRANSLATE_MODEL || CONFIG.translation.model;
const EFFORT = CONFIG.translation.effort || "medium";

const NAMES = { pt: "Brazilian Portuguese", en: "English" };
// fields copied from the original as they are
const SYNCED = ["date", "updated", "tags", "draft", "cover"];

const gh = (level, msg) => console.log(process.env.GITHUB_ACTIONS ? `::${level}::${msg}` : `${level === "error" ? "✗" : "!"} ${msg}`);

function systemPrompt(from, to) {
  return `You translate posts for Christian Corrales's personal blog, from ${NAMES[from]} to ${NAMES[to]}. Christian is a Brazilian senior software engineer who writes about AI in production, LLMs, MCP, Claude automations, back-end engineering and his startup.

Write the way Christian would if he had written the post in ${NAMES[to]}: first person, the same tone and register (often informal and direct), natural and idiomatic, never word-for-word. ${
    to === "en"
      ? "Use US English. When a Brazil-specific term would lose a foreign reader (Pix, CLT, CNPJ, a Brazilian company), keep the term and, the first time only, add a short explanation in parentheses unless the text already explains it."
      : "Use Brazilian Portuguese. Keep the English tech terms Brazilian developers actually use (deploy, pull request, commit, feature flag, prompt, fallback), and translate the rest."
  }

The body is Markdown and must come back with exactly the same structure: the same headings at the same levels, lists, tables, blockquotes, emphasis, line breaks between blocks and horizontal rules.
Keep exactly as they are: fenced code blocks and their contents, inline code, URLs and link targets, image paths, raw HTML tags and attributes, YouTube links, numbers, and names of people, products and companies.
Translate: prose, link text, image alt text, the quoted image titles (they are captions), table cells and text inside HTML tags.
Do not add, drop, summarize or reorder anything, and do not add translator notes.

Return the translated title, description and body.`;
}

const SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    description: { type: "string" },
    body: { type: "string" },
  },
  required: ["title", "description", "body"],
  additionalProperties: false,
};

let client;
const api = () => (client ??= new Anthropic());

// Claude Opus 5.5 with the server-side fallback: if a safety classifier declines a post
// (it happens with quotes and political texts), the API retries it on a fallback model in the same call.
async function ask({ system, user, schema, maxTokens = 64000 }) {
  const stream = api().beta.messages.stream({
    model: MODEL,
    max_tokens: maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: EFFORT, format: { type: "json_schema", schema } },
    system,
    messages: [{ role: "user", content: user }],
  });
  const msg = await stream.finalMessage();
  if (msg.stop_reason === "refusal") {
    const why = msg.stop_details?.explanation || msg.stop_details?.category || "no details";
    throw new Error(`the model declined (${why})`);
  }
  if (msg.stop_reason === "max_tokens") throw new Error("the answer hit max_tokens; the post is too long for one call");
  const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  let out;
  try {
    out = JSON.parse(text);
  } catch {
    throw new Error("the answer was not valid JSON");
  }
  return { out, model: msg.model, usage: msg.usage };
}

// A translation must keep the skeleton of the original: same code fences, images and links.
function checkSkeleton(src, dst) {
  const fences = (s) => (s.match(/^\s*(```|~~~)/gm) || []).length;
  const images = (s) => [...s.matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)/g)].map((m) => m[1]).sort().join("\n");
  const links = (s) => [...new Set([...s.replace(/```[\s\S]*?```/g, "").matchAll(/\]\(\s*([^)\s]+)/g)].map((m) => m[1]))].sort().join("\n");
  const problems = [];
  if (!dst.trim()) problems.push("empty body");
  if (fences(src) !== fences(dst)) problems.push(`code fences ${fences(src)} -> ${fences(dst)}`);
  if (images(src) !== images(dst)) problems.push("image paths changed");
  if (links(src) !== links(dst)) problems.push("link targets changed");
  return problems;
}

function plan() {
  const jobs = [];
  for (const post of loadPosts()) {
    const originals = LANGS.filter((l) => post.files[l] && !post.files[l].data.translated_from);
    if (originals.length !== 1) continue; // nothing written yet, or both languages written by hand
    const from = originals[0];
    const to = otherLang(from);
    const src = post.files[from];
    const dst = post.files[to];
    if (dst?.data.translation === "manual") continue;
    if (src.data.draft === true && !DRAFTS) continue;
    const hash = sourceHash(src.data, src.body);
    const stale = !dst || dst.data.source_hash !== hash || FORCE === post.slug;
    const target = `${post.dir}/index.${to}.md`;
    if (stale) jobs.push({ kind: "translate", post, from, to, src, target, hash });
    else {
      // only metadata changed: copy it over, no API call
      const next = { ...dst.data };
      let changed = false;
      for (const k of SYNCED) {
        const a = JSON.stringify(src.data[k] ?? null), b = JSON.stringify(dst.data[k] ?? null);
        if (a !== b) {
          changed = true;
          if (src.data[k] === undefined) delete next[k];
          else next[k] = src.data[k];
        }
      }
      if (changed) jobs.push({ kind: "sync", post, target, data: next, body: parseFile(target).body });
    }
  }
  return jobs;
}

async function translatePost(job) {
  const { src, from, to } = job;
  const user = `<title>${src.data.title}</title>\n<description>${src.data.description ?? ""}</description>\n<body>\n${src.body}\n</body>`;
  const { out, model, usage } = await ask({ system: systemPrompt(from, to), user, schema: SCHEMA });
  for (const k of ["title", "body"]) if (typeof out[k] !== "string" || !out[k].trim()) throw new Error(`the answer has no ${k}`);
  const problems = checkSkeleton(src.body, out.body);
  if (problems.length) throw new Error(`the translation changed the post's structure (${problems.join("; ")})`);

  const data = {};
  data.title = out.title.trim();
  if (src.data.description) data.description = out.description.trim();
  for (const k of SYNCED) if (src.data[k] !== undefined) data[k] = src.data[k];
  // copy any other field you add to the original (except translation bookkeeping)
  for (const [k, v] of Object.entries(src.data)) if (!(k in data) && !["title", "description", "translation"].includes(k)) data[k] = v;
  Object.assign(data, { translated_from: from, source_hash: job.hash, translated_by: model, translated_at: new Date().toISOString().slice(0, 10) });
  fs.writeFileSync(job.target, serialize(data, out.body));
  return usage;
}

async function translateVideoTitles() {
  const { file, videos } = loadVideos();
  const from = CONFIG.youtube.language || "pt";
  const to = otherLang(from);
  const todo = videos.filter((v) => !v.titles?.[to]);
  if (!todo.length) return 0;
  if (DRY) {
    console.log(`would translate ${todo.length} video title(s) ${from} -> ${to}`);
    return 0;
  }
  const schema = {
    type: "object",
    properties: { items: { type: "array", items: { type: "object", properties: { id: { type: "string" }, title: { type: "string" } }, required: ["id", "title"], additionalProperties: false } } },
    required: ["items"],
    additionalProperties: false,
  };
  const { out } = await ask({
    system: `Translate YouTube video titles from ${NAMES[from]} to ${NAMES[to]} for Christian Corrales's channel (AI, LLMs, MCP, Claude, software engineering). Keep each title short and natural, as a YouTube title in ${NAMES[to]} would read. Keep names of people, products and companies, and English tech terms that developers use as they are. Return one item per input id.`,
    user: JSON.stringify(todo.map((v) => ({ id: v.id, title: v.title }))),
    schema,
    maxTokens: 16000,
  });
  const map = new Map((out.items || []).filter((i) => YT_ID_RE.test(i.id) && i.title?.trim()).map((i) => [i.id, i.title.trim().slice(0, 200)]));
  let n = 0;
  for (const v of videos) {
    if (v.titles?.[to] || !map.has(v.id)) continue;
    v.titles = { ...(v.titles || {}), [from]: v.title, [to]: map.get(v.id) };
    n++;
  }
  writeJSONIfChanged(file, { videos });
  return n;
}

async function main() {
  const jobs = plan();
  const translations = jobs.filter((j) => j.kind === "translate");
  for (const j of jobs.filter((j) => j.kind === "sync")) {
    if (!DRY) fs.writeFileSync(j.target, serialize(j.data, j.body));
    console.log(`${DRY ? "would sync" : "synced"} metadata  ${rel(j.target)}`);
  }

  const needsApi = translations.length || loadVideos().videos.some((v) => !v.titles?.[otherLang(CONFIG.youtube.language || "pt")]);
  if (!needsApi) {
    console.log("translations are up to date");
    return;
  }
  if (DRY) {
    for (const j of translations) console.log(`would translate   ${rel(j.src.file)} -> ${rel(j.target)}`);
    await translateVideoTitles();
    return;
  }
  if (process.env.CI && !process.env.ANTHROPIC_API_KEY) {
    gh("warning", "ANTHROPIC_API_KEY is not set: skipping translations. Add it under Settings → Secrets and variables → Actions.");
    return;
  }

  let failed = 0;
  for (const j of translations) {
    const t0 = Date.now();
    try {
      const u = await translatePost(j);
      console.log(`translated ${rel(j.src.file)} -> ${rel(j.target)} (${((Date.now() - t0) / 1000).toFixed(0)} s, ${u.input_tokens} in / ${u.output_tokens} out)`);
    } catch (e) {
      failed++;
      if (e instanceof Anthropic.AuthenticationError) {
        gh("error", "Anthropic API: authentication failed. Locally run `ant auth login` (or set ANTHROPIC_API_KEY); in CI check the ANTHROPIC_API_KEY secret.");
        process.exit(1);
      }
      // the post still goes live in its original language; the next run tries again
      gh("warning", `${rel(j.src.file)}: not translated: ${e.message}`);
    }
  }
  try {
    const n = await translateVideoTitles();
    if (n) console.log(`translated ${n} video title(s)`);
  } catch (e) {
    gh("warning", `video titles not translated: ${e.message}`);
  }
  if (failed) console.log(`${failed} post(s) left untranslated; they are published in their original language only`);
}

main().catch((e) => {
  gh("error", e.message);
  process.exit(1);
});
