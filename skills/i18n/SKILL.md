---
name: i18n
description: "Translate and localize Svelte apps with Paraglide."
license: MIT
metadata:
  author: Senad Ličina
  kind: engineering
---

# Internationalization

Typed messages with Paraglide, localized URLs, and correct formats for numbers and dates.

## When to use

- Text is added, a language is added, or an app has hard-coded text.

Installing, building and testing run the project's code. An existing project is no permission for that: if the user
did not write or already run it, ask before the first command, or use a container without credentials.

## Procedure for text

1. Add a key to every file in `messages/`: `"cart_items": "{count} items"`.
2. Use it: `import { m } from '#lib/paraglide/messages.js'`, then `{m.cart_items({ count })}`.
3. Run `bun run check`. It compiles the messages first; a missing parameter is a type error.

## Procedure for a language

1. Add the tag to `locales` in `project.inlang/settings.json` and create `messages/<tag>.json` with every key.
2. Add the tag to `locales` in `tests/e2e/pages.e2e.ts`. That covers every page listed there.
3. Check the longest texts on a narrow screen. For Arabic or Hebrew use logical classes (`ms-`, `pe-`, `text-start`).
4. Done when no file lacks a key, `bun run verify` passes and a speaker of the language has read it, or the user knows
   that nobody did.

## Rules

- Build links with `resolve(localized('/path'))`, or visitors fall back to the base language. For
  redirects and absolute URLs use `address('/path')`, which includes the base path.
- Whole sentences as messages. Do not glue fragments; word order differs.
- Plurals through message variants, never `count === 1`. Several languages have more than two forms:
  `"results": [{ "declarations": ["input count", "local n = count: plural"], "selectors": ["n"],
  "match": { "n=one": "{count} result", "n=other": "{count} results" } }]`
- Dates, numbers, currency, lists: `Intl` with `getLocale()`. Pass a fixed time zone on the server, or server and
  browser render different texts.
- Name languages in themselves: Deutsch, not German.

## Pitfalls

- Call `m.x()` when rendering, not at module level. On the server that would freeze the first visitor's language.
- `src/lib/paraglide/` is generated. If imports from it fail in a fresh clone, run `bun install` or `bun run prepare`.
- Error messages from Zod and Supabase are English by default. Map codes to your own messages.
- The Tauri preset has no localized URLs. It stores the choice with `setLocale`.
