---
name: knowledge-base
description: "Build a searchable documentation site from Markdown."
license: MIT
compatibility: Needs Node.js 22.17 or newer and Bun.
metadata:
  author: Senad Ličina
  kind: scenario
---

# Knowledge base

Markdown documents with navigation and full-text search, prerendered.

## When to use

- Documentation, handbooks, wikis, help centres.
- For a few marketing pages use `website`.

## Create

```sh
node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" create <dir> --preset knowledge-base
cd <dir> && git init && bun install && bun run verify
```

First read the user's defaults: `hermes config get plugins.entries.epeios.settings`. Create `<dir>` inside `projects_dir`
and pass `locales` as `--locales`, base language first. What the user asks for wins. If the command fails or a value is
missing, use the current folder, English and German. Commit the green result before you change it.

## What you get

- `src/content/`: Markdown with validated frontmatter.
- `/docs/...`: the reader, with sidebar and search.
- Search runs in the browser over a prerendered index. No service is involved.

## Make it theirs

1. Sort the content by what the reader wants: learn, do, look up, understand.
2. Move documents into `src/content/<locale>/`. Each needs `title` and `description` in its frontmatter, `order` is
   optional, and other keys stop the build. A folder is a group and needs an `index.md`.
3. Fix links: the build fails on dead internal ones. Keep that check.
4. Delete the sample documents, and adapt `pages.e2e.ts`, `docs.e2e.ts` and `search.e2e.ts`, which visit them.
5. Done when the five most likely questions each find the right page as first or second result.

## Pitfalls

- mdsvex compiles Markdown as Svelte. Treat it like code and never build documents from strangers.
- mdsvex 1.x is a Vite plugin. Older guides configure a preprocessor; ignore them.
- Readers download the whole index with their first search. Above roughly a thousand documents consider a search
  service.
