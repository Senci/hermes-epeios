---
name: dashboard
description: "Build a Svelte dashboard with charts and data tables."
license: MIT
compatibility: Needs Node.js 22.17 or newer and Bun.
metadata:
  author: Senad Ličina
  kind: scenario
---

# Dashboard

A server-rendered dashboard with key figures, a chart and a sortable, searchable table.

## When to use

- Metrics, reports, admin overviews, monitoring views.
- Add `--with auth` when the numbers are not public. The dashboard is already in the protected `(app)` group.

## Create

1. Read the user's defaults: `hermes config get plugins.entries.epeios.settings`. What the user asks for wins. Where
   neither says anything, or the command fails, use the current folder and `en,de`.
2. Create the project inside `projects_dir` (write `~` out as the home folder), with `locales` as its languages, base
   language first:

   ```sh
   node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" create "<dir>" --preset dashboard --locales <locales> &&
     cd "<dir>" && git init && bun install && bun run verify
   ```

   If `create` fails, stop: install and run nothing in that folder. "Not empty" means that something is already there,
   perhaps a project whose scripts nobody has read. Ask the user for another folder, or extend it with `scaffold`.
   If it refused a value from the settings, use the default and tell the user which setting to correct.
3. Commit the green result before you change it. Unless English comes first and German is included, the sample browser
   tests are skipped: adapt them and remove `testIgnore` from `playwright.config.ts`.

## What you get

- `src/lib/server/metrics.ts`: sample data. It is the only file that has to know the real source.
- `src/routes/(app)/dashboard/`: the page. Filters live in the URL, so views can be shared.
- `src/lib/components/charts/` and `src/lib/components/data-table.svelte`: reusable building blocks.

## Make it theirs

1. Ask which decision each number supports. Drop figures nobody acts on.
2. Real source, same kind of numbers: replace the body of `metrics.ts` and validate what it reads with Zod.
   Another domain: change the types in `metrics.ts` first, then follow the type errors through the page, its components
   and `format.ts`, and adapt `messages/`, `metrics.spec.ts` and `dashboard.e2e.ts`.
3. Let the database aggregate. Send the browser the points it draws, not raw rows.
4. Give every chart a title that says what it shows, a unit, and keep its data table for screen readers.
5. Done when no sample data is left, empty and failed states look right, and `bun run verify` passes.

## Pitfalls

- Above a few hundred rows, sort and page on the server through URL parameters.
- The chart draws values over time. Compare categories in the table.
- TanStack Table 9 differs from 8. Read `node_modules/@tanstack/svelte-table/skills/` before changing the table.
- Do not use colour as the only difference between series.
