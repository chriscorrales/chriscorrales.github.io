// Pulls the channel's public RSS feed (no API key, no quota) and merges new videos into data/youtube.json.
// The feed lists the 15 latest videos; the JSON keeps every video seen, so older ones are never lost.
// GitHub Actions runs this every hour; when the file changes, the site is rebuilt.
//
//   node scripts/youtube.mjs                 uses youtube.channelId from site.config.json
//   node scripts/youtube.mjs --resolve @handle   prints the channel id of a handle (to fill in the config)
import { XMLParser } from "fast-xml-parser";
import { CONFIG, loadVideos, writeJSONIfChanged, YT_ID_RE } from "./lib/content.mjs";

const CHANNEL_RE = /^UC[A-Za-z0-9_-]{22}$/;
const UA = { "user-agent": "Mozilla/5.0 (compatible; site-builder)", "accept-language": "en" };

async function get(url) {
  const res = await fetch(url, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
}

async function resolve(handle) {
  const h = handle.replace(/^@/, "");
  if (!/^[A-Za-z0-9._-]{3,30}$/.test(h)) throw new Error(`"${handle}" doesn't look like a YouTube handle`);
  const html = await get(`https://www.youtube.com/@${h}`);
  const id = html.match(/"(?:channelId|externalId)":"(UC[A-Za-z0-9_-]{22})"/)?.[1] || html.match(/channel\/(UC[A-Za-z0-9_-]{22})/)?.[1];
  if (!id) throw new Error(`couldn't find the channel id on youtube.com/@${h}`);
  return id;
}

const text = (v) => (typeof v === "string" ? v : v?.["#text"] ?? "").toString().trim();

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--resolve") {
    const id = await resolve(args[1] || CONFIG.youtube.handle || "");
    console.log(id);
    return;
  }
  const channelId = CONFIG.youtube.channelId;
  if (!channelId) {
    console.log("youtube.channelId is empty in site.config.json: skipping (run `npm run youtube -- --resolve @yourhandle` to find it)");
    return;
  }
  if (!CHANNEL_RE.test(channelId)) throw new Error(`youtube.channelId "${channelId}" is not a channel id (UC + 22 characters)`);

  const xml = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`);
  const feed = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", processEntities: true, htmlEntities: true }).parse(xml);
  let entries = feed?.feed?.entry ?? [];
  if (!Array.isArray(entries)) entries = [entries];

  const { file, videos } = loadVideos();
  const byId = new Map(videos.map((v) => [v.id, v]));
  let added = 0;
  for (const e of entries) {
    const id = text(e["yt:videoId"]);
    if (!YT_ID_RE.test(id)) continue;
    const link = [].concat(e.link ?? []).map((l) => l?.["@href"] ?? "").find(Boolean) || "";
    const published = new Date(text(e.published));
    if (Number.isNaN(published.getTime())) continue;
    const title = text(e.title).slice(0, 200);
    const description = text(e["media:group"]?.["media:description"]).replace(/\s+/g, " ").slice(0, 300);
    const prev = byId.get(id);
    const v = {
      id,
      title,
      published: published.toISOString(),
      description,
      short: link.includes("/shorts/"),
      // a renamed video loses its old translation so the new title gets translated
      ...(prev?.titles && prev.title === title ? { titles: prev.titles } : {}),
    };
    if (!prev) added++;
    byId.set(id, v);
  }
  const merged = [...byId.values()].sort((a, b) => b.published.localeCompare(a.published));
  const changed = writeJSONIfChanged(file, { videos: merged });
  console.log(changed ? `data/youtube.json updated (${added} new, ${merged.length} total)` : "no new videos");
}

main().catch((e) => {
  console.error(`✗ youtube: ${e.message}`);
  process.exit(1);
});
