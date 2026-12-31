---
name: website
description: "Build a fast multilingual website with Svelte."
license: MIT
compatibility: Needs Node.js 22.17 or newer and Bun.
metadata:
  author: Senad Ličina
  kind: scenario
---

# Website

Prerendered pages with metadata, sitemap and language alternates. Runs on any static host.

## When to use

- Company, product, portfolio and event sites; landing pages.
- For many Markdown documents use `knowledge-base`.

## Create

1. Read the user's defaults: `hermes config get plugins.entries.epeios.settings`. What the user asks for wins. Where
   neither says anything, or the command fails, use the current folder and `en,de`.
2. Create the project inside `projects_dir` (write `~` out as the home folder), with `locales` as its languages, base
   language first:

   ```sh
   node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" create "<dir>" --preset website --locales <locales> &&
     cd "<dir>" && git init && bun install && bun run verify
   ```

   If `create` fails, stop: install and run nothing in that folder. "Not empty" means that something is already there,
   perhaps a project whose scripts nobody has read. Ask the user for another folder, or extend it with `scaffold`.
   If it refused a value from the settings, use the default and tell the user which setting to correct.
3. Commit the green result before you change it. Unless English comes first and German is included, the sample browser
   tests are skipped: adapt them and remove `testIgnore` from `playwright.config.ts`.

## What you get

- `src/lib/components/seo.svelte`: title, description, canonical URL, `hreflang`, Open Graph.
- `sitemap.xml` from the list in `src/lib/sitemap.ts`, and `robots.txt`.
- All text in `messages/<locale>.json`.

## Make it theirs

1. Get the real content first: purpose, audience, one main action per page. Never invent testimonials, figures or legal
   text. Mark what is missing and tell the user.
2. Set `SITE_URL` for the build. Canonical links and the sitemap depend on it.
3. Shape the look with the skill `design-system`. Change the tokens before the components.
4. Every page: one `h1`, a unique title and description, real `alt` texts, images with `width` and `height`.
5. Done when `bun run verify` passes, `build/sitemap.xml` shows the real domain and no placeholder is left.

## Pitfalls

- A static host does not run `src/hooks.server.ts`. Configure the security headers there (skill `deployment`).
- A contact form needs a server or a form service. Say so instead of building a form that goes nowhere.
- A new page must be reachable by a link, or listed in `prerender.entries`, to be prerendered. Also add it to
  `src/lib/sitemap.ts` and `tests/e2e/pages.e2e.ts`; nothing does that for you.
