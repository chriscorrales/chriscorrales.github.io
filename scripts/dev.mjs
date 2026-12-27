// npm run dev: builds with drafts, serves _site/ on http://localhost:4000 and rebuilds when something changes.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { ROOT } from "./lib/content.mjs";

const OUT = path.join(ROOT, "_site");
const PORT = Number(process.env.PORT) || 4000;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".avif": "image/avif", ".ico": "image/x-icon", ".woff2": "font/woff2" };

let building = null, again = false;
function build() {
  if (building) return (again = true);
  building = spawn(process.execPath, [path.join(ROOT, "scripts/build.mjs"), "--drafts"], { stdio: "inherit" });
  building.on("exit", () => {
    building = null;
    if (again) (again = false), build();
  });
}

let timer;
for (const w of ["content", "data", "assets", "scripts", "journey", "pt", "static", "index.html", "llms.txt", "site.config.json"]) {
  const p = path.join(ROOT, w);
  if (!fs.existsSync(p)) continue;
  fs.watch(p, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(build, 150);
  });
}
build();

http
  .createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = path.join(OUT, p);
    if (!file.startsWith(OUT)) return res.writeHead(403).end();
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (!p.endsWith("/")) return res.writeHead(301, { location: p + "/" }).end();
      file = path.join(file, "index.html");
    }
    if (!fs.existsSync(file)) return res.writeHead(404, { "content-type": "text/plain" }).end("404");
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, "127.0.0.1", () => console.log(`\n  http://localhost:${PORT}  (drafts included, rebuilds on save)\n`));
