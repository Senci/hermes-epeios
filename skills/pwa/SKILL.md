---
name: pwa
description: "Build an installable, offline-first Svelte web app."
license: MIT
compatibility: Needs Node.js 22.17 or newer and Bun.
metadata:
  author: Senad Ličina
  kind: scenario
---

# Progressive web app

An installable app that keeps its data in IndexedDB and works without a connection.

## When to use

- Field work, checklists, notes, trackers: people use it on a phone or with poor reception.
- To make an existing app installable: `node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" add pwa --dir <project>`, and `offline` for local data. Ask before you run its code, as
  described under "Extend" in `scaffold`: an existing project is no permission for that.

## Create

1. Read the user's defaults: `hermes config get plugins.entries.epeios.settings`. What the user asks for wins. Where
   neither says anything, or the command fails, use the current folder and `en,de`.
2. Create the project inside `projects_dir` (write `~` out as the home folder), with `locales` as its languages, base
   language first:

   ```sh
   node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" create "<dir>" --preset pwa-app --locales <locales> &&
     cd "<dir>" && git init && bun install && bun run verify
   ```

   If `create` fails, stop: install and run nothing in that folder. "Not empty" means that something is already there,
   perhaps a project whose scripts nobody has read. Ask the user for another folder, or extend it with `scaffold`.
   If it refused a value from the settings, use the default and tell the user which setting to correct.
3. Commit the green result before you change it. Unless English comes first and German is included, the sample browser
   tests are skipped: adapt them and remove `testIgnore` from `playwright.config.ts`.

## What you get

- `src/service-worker/index.ts`: saves the app and its prerendered pages, and shows `/offline` for others.
- `src/lib/components/update-prompt.svelte`: offers a reload when a new version is ready.
- `src/lib/db.ts`: a typed Dexie database.
- `static/manifest.webmanifest` and icons.

## Make it theirs

1. Decide with the user what must work offline, and whether data ever leaves the device.
2. Model the tables in `db.ts`. For every later change add a new `version()`; never edit a released one.
3. Replace the icons and the manifest's names and colours.
4. Test the production build (`bun run build && bun run preview`). The service worker does not run in development.
5. Done when the app reloads offline with its data, and `bun run verify` passes.

## Pitfalls

- Browser storage can be cleared. Call `requestPersistence()` from `db.ts` after the first save, and offer an export if
  the data matters.
- Syncing is a design task (conflicts, deletions, identity). Do not add it silently.
- Never cache responses that belong to a signed-in user.
