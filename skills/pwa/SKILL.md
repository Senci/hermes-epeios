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
- To make an existing app installable, run `epeios add pwa` (and `offline` for local data) instead.

## Create

```sh
node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" create <dir> --preset pwa-app
cd <dir> && git init && bun install && bun run verify
```

Commit the green result before you change it.

## What you get

- `src/service-worker/index.ts`: precaches the app, falls back offline, shows an update prompt.
- `src/lib/db.ts`: a typed Dexie database.
- Manifest and icons in `static/`.

## Make it theirs

1. Decide with the user what must work offline, and whether data ever leaves the device.
2. Model the tables in `db.ts`. For every later change add a new `version()`; never edit a released one.
3. Replace the icons and the manifest's names and colours.
4. Test the production build (`bun run build && bun run preview`). The service worker does not run in development.
5. Done when the app reloads offline with its data, and `bun run verify` passes.

## Pitfalls

- Browser storage can be cleared. Request persistent storage and offer an export if the data matters.
- Syncing is a design task (conflicts, deletions, identity). Do not add it silently.
- Never cache responses that belong to a signed-in user.
