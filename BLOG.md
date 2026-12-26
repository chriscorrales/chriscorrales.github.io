# Blog e vídeos

O site continua estático: não tem servidor, banco de dados nem painel de admin para invadir. Os posts são arquivos Markdown no git, o GitHub Actions monta o site e publica no GitHub Pages. A ideia é a mesma do akitaonrails.com (Markdown no repositório, tradução num arquivo irmão, build no CI), adaptada a este site, que é HTML feito à mão.

## Escrever um post

```bash
npm install          # uma vez
npm run new -- "Título do post"
npm run dev          # http://localhost:4000, mostra rascunhos e recarrega ao salvar
```

Isso cria `content/blog/titulo-do-post/index.pt.md`:

```markdown
---
title: "Título do post"
description: "Resumo de uma ou duas frases (lista do blog, Google, link compartilhado)."
date: 2026-12-25T10:30:00-03:00
tags: [ia, claude]
draft: true
cover: ./capa.png    # opcional: imagem do link compartilhado
---

Texto em Markdown.
```

Para publicar: `draft: false`, commit e push na `main`. Um post com data no futuro só entra no ar nesse dia (o site é reconstruído todo dia às 09:00).

Para escrever o original em inglês: `npm run new -- "Post title" --en` (cria `index.en.md` e a tradução vai para português).

### Imagens

Coloque o arquivo na pasta do post e use caminho relativo:

```markdown
![descrição da imagem](./foto.jpg "legenda opcional")
```

No build, toda imagem é recodificada: o EXIF sai (localização GPS, modelo da câmera), a rotação do celular é aplicada e a largura fica em no máximo 1600 px. Formatos: PNG, JPG, WebP, GIF, AVIF. SVG é recusado (um SVG pode carregar script). Imagem de outro site também é recusada: baixe e coloque na pasta. Nome de arquivo sem espaço nem acento.

### Vídeo do YouTube dentro do post

Um link sozinho no parágrafo vira player:

```markdown
https://www.youtube.com/watch?v=ID
```

Nada do YouTube carrega até a pessoa apertar play, e aí carrega de `youtube-nocookie.com`.

## Tradução automática

No push, o GitHub Actions roda `scripts/translate.mjs`, que escreve `index.en.md` ao lado do `index.pt.md` usando o Claude (Opus 5.5) e faz commit do arquivo gerado. O post em inglês mostra um aviso de que foi traduzido com IA, com link para o original.

- Só traduz de novo quando título, resumo ou texto do original mudam (compara um hash). Mudar data, tags, `draft` ou `cover` só copia o campo, sem chamar a API.
- Rascunhos não são traduzidos no CI. Localmente: `npm run translate -- --drafts`.
- Antes de gravar, o script confere que a tradução manteve os mesmos blocos de código, imagens e links. Se algo mudou, ou o modelo recusar, o post vai ao ar só no idioma original e o aviso aparece no log do Actions.
- Para corrigir a tradução à mão e não perder a correção: edite o `index.en.md` e coloque `translation: manual` no front matter.
- Forçar de novo: `npm run translate -- --force slug-do-post`. Ver o que seria traduzido: `npm run translate -- --dry-run`.
- Custo: algo como US$ 0,10 a 0,30 por post longo. Cada push que muda o texto do original traduz o post inteiro de novo.

Para rodar localmente: `ant auth login` (ou `ANTHROPIC_API_KEY` no ambiente).

## Vídeos do YouTube

A cada hora o Actions lê o feed RSS público do canal (sem chave de API nem cota), grava os vídeos novos em `data/youtube.json` e, se houver novidade, reconstrói o site. Os títulos são traduzidos para inglês no mesmo passo. Shorts ficam de fora (`includeShorts` em `site.config.json`).

O canal é configurado em `site.config.json` → `youtube.channelId`. Para descobrir o id: `npm run youtube -- --resolve @seuhandle`.

## Configuração do GitHub (uma vez)

1. **Settings → Pages → Build and deployment → Source: GitHub Actions** (hoje está em "Deploy from a branch").
2. **Settings → Secrets and variables → Actions → New repository secret**: `ANTHROPIC_API_KEY`. De preferência uma chave só para isso, num workspace com limite de gasto no Console da Anthropic.
3. Opcional, recomendado: **Settings → Rules** protegendo a `main` contra force push e exclusão. O workflow precisa conseguir dar push na `main` para gravar traduções; se a regra exigir PR, libere o `github-actions[bot]`.

## O que deixa isso seguro

- Sem servidor, sem banco, sem login: não existe painel para invadir. Publicar exige push no repositório.
- Todo HTML dos posts passa por um sanitizador com lista do que é permitido: `<script>`, `<iframe>`, `style`, `onclick`, `javascript:` são removidos, inclusive se vierem da tradução.
- As páginas do blog têm Content Security Policy que só aceita scripts do próprio site, imagens do próprio site e do YouTube, e iframe só do `youtube-nocookie.com`. Nenhum script inline.
- Títulos de vídeo vindos do YouTube são tratados como texto, nunca como HTML.
- No Actions: actions fixadas por SHA de commit, token só leitura por padrão, a chave da Anthropic visível para um único passo, `npm ci --ignore-scripts` (nenhum pacote roda código na instalação) e nada roda em pull request, então um fork nunca vê o segredo.
- O build só publica uma lista fechada de arquivos (`index.html`, `journey/`, `pt/`, `assets/`, ícones, imagens dos posts…). Scripts, config e o Markdown-fonte não vão para o site.

Limite do GitHub Pages: ele não deixa configurar cabeçalhos HTTP, então `frame-ancestors` (impedir o site de ser embutido em outro) e HSTS ficam de fora. Se um dia o domínio passar pelo Cloudflare, dá para adicionar.

## Estrutura

```
content/blog/<slug>/index.pt.md   post (original)
content/blog/<slug>/index.en.md   tradução (gerada)
content/blog/<slug>/*.png         imagens do post
data/youtube.json                 vídeos (gerado)
site.config.json                  URL, canal, modelo da tradução
scripts/                          build, dev, new-post, translate, youtube
assets/blog.css, blog.js, boot.js estilo e scripts das páginas do blog
static/                           arquivos soltos que vão para a raiz do site (PDF, CNAME…)
.github/workflows/site.yml        CI: YouTube → tradução → build → deploy
```

As páginas `index.html`, `pt/index.html` e as da trajetória (`journey/index.html` e `pt/trajetoria/index.html`) continuam escritas à mão. O build só injeta o link "blog" no menu (marcador `<!-- @nav-blog -->`) e, na home, a seção "textos e vídeos" logo abaixo do topo (marcador `<!-- @latest -->`), e só quando já existe post ou vídeo. Os números das seções da home (01, 02…) são refeitos no build, então não precisa renumerar à mão.
