---
name: fullstack
description: "Build a full-stack Svelte app with Supabase and auth."
license: MIT
compatibility: Needs Node.js 22.17 or newer and Bun.
metadata:
  author: Senad Ličina
  kind: scenario
---

# Full-stack app

SvelteKit on Node.js with Supabase Postgres, email sign-in and row level security.

## When to use

- Users sign in and own data: SaaS, internal tools, CRUD, client portals.
- Not for public content without accounts (`website`) or read-only metrics (`dashboard`).

## Create

1. Read the user's defaults: `hermes config get plugins.entries.epeios.settings`. What the user asks for wins. Where
   neither says anything, or the command fails, use the current folder and `en,de`.
2. Create the project inside `projects_dir` (write `~` out as the home folder), with `locales` as its languages, base
   language first:

   ```sh
   node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" create "<dir>" --preset fullstack --locales <locales> &&
     cd "<dir>" && git init && bun install && bun run verify
   ```

   If `create` fails, stop: install and run nothing in that folder. "Not empty" means that something is already there,
   perhaps a project whose scripts nobody has read. Ask the user for another folder, or extend it with `scaffold`.
   If it refused a value from the settings, use the default and tell the user which setting to correct.
3. Commit the green result before you change it. Unless English comes first and German is included, the sample browser
   tests are skipped: adapt them and remove `testIgnore` from `playwright.config.ts`.

## What you get

- `src/routes/(app)/`: everything in this group requires a signed-in user.
- `src/routes/(app)/projects/`: a complete example (list, create, delete) to copy and then remove.
- `supabase/migrations/`, `supabase/tests/database/`: schema, policies and pgTAP tests.
- The browser never talks to Supabase. The server does, with the user's own token, so policies always apply.

To run it: `[ -e .env ] || cp .env.example .env`, which keeps an existing file, then `bun run db:start`, `bun run dev`. The local stack does not send mail; read it at
<http://localhost:54324>.

## Make it theirs

1. Write down the entities, who owns each row, and who may read or change it. Confirm this with the user: it decides the
   policies.
2. For each entity follow the skill `supabase`: migration, policies, pgTAP test, regenerated types.
3. Build the pages with the skill `feature`.
4. Delete the projects example: route, tests, texts, its entry in `src/lib/navigation.ts`, and its migration if it was
   never deployed. Point `src/lib/after-login.ts` and the start page to your own page.
5. Done when `bun run db:test` and `bun run verify` pass and a second user cannot see the first user's rows.

## Pitfalls

- The end-to-end tests use a stand-in for Supabase. It knows nothing about policies; only `db:test` proves those.
- `bun run db:start` needs Docker or a compatible engine.
- Set `ORIGIN` to the public address in production, or forms can be rejected (skill `deployment`).
