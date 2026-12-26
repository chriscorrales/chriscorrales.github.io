// npm run new -- "Título do post"           creates content/blog/titulo-do-post/index.pt.md as a draft
// npm run new -- "Post title" --en          writes the original in English instead
import fs from "node:fs";
import path from "node:path";
import { BLOG_DIR, slugify, rel } from "./lib/content.mjs";

const args = process.argv.slice(2);
const lang = args.includes("--en") ? "en" : "pt";
const title = args.filter((a) => !a.startsWith("--")).join(" ").trim();
if (!title) {
  console.error('usage: npm run new -- "Título do post" [--en]');
  process.exit(1);
}
const slug = slugify(title);
const dir = path.join(BLOG_DIR, slug);
const file = path.join(dir, `index.${lang}.md`);
if (fs.existsSync(dir)) {
  console.error(`${rel(dir)} already exists`);
  process.exit(1);
}

// local time with the Brazil offset, e.g. 2026-12-25T10:30:00-03:00
const now = new Date();
const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
  .formatToParts(now)
  .reduce((o, x) => ((o[x.type] = x.value), o), {});
const date = `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00-03:00`;

const pt = lang === "pt";
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(
  file,
  `---
title: ${JSON.stringify(title)}
description: ${JSON.stringify(pt ? "Resumo de uma ou duas frases: aparece na lista do blog, no Google e quando o link é compartilhado." : "One or two sentence summary: shown in the blog list, on Google and when the link is shared.")}
date: ${date}
tags: []
draft: true
---

${pt ? "Escreva aqui em Markdown." : "Write here in Markdown."}

${pt ? "Imagem: coloque o arquivo nesta pasta e use" : "Image: put the file in this folder and use"} ![${pt ? "descrição da imagem" : "image description"}](./${pt ? "imagem" : "image"}.png "${pt ? "legenda opcional" : "optional caption"}")

${pt ? "Vídeo do YouTube: um link sozinho no parágrafo vira player." : "YouTube video: a link alone in its paragraph becomes a player."}
`,
);
console.log(`created ${rel(file)}\n\n  npm run dev      ${pt ? "para ver o rascunho em" : "to preview it at"} http://localhost:4000${pt ? "/pt" : ""}/blog/${slug}/\n  draft: false     ${pt ? "quando for publicar" : "when it's ready to publish"}`);
