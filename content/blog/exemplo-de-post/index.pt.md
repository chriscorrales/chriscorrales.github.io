---
title: "Post de exemplo: como fica um texto no blog"
description: "Rascunho de demonstração com imagem, código, tabela e vídeo do YouTube, só para ver o visual."
date: 2026-12-26T10:00:00-03:00
tags: [exemplo, markdown]
draft: true
---

Este é um **rascunho de demonstração**. Como está com `draft: true`, ele só aparece no `npm run dev` e nunca vai para o site publicado.

## Imagem

![Terminal com o comando para criar um post](./terminal.png "A imagem é reprocessada no build: sem EXIF, no máximo 1600px.")

## Código

```js
const posts = loadPosts().filter(isPublished);
console.log(`${posts.length} posts publicados`);
```

## Tabela

| Arquivo | Quem escreve |
| --- | --- |
| `index.pt.md` | você |
| `index.en.md` | o Claude, no CI |

## Lista de tarefas

- [x] Escrever em Markdown
- [ ] Dar push

## Vídeo

https://www.youtube.com/watch?v=aqz-KE-bpKQ

> Citação também funciona.
