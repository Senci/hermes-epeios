---
name: desktop-app
description: "Build a native desktop app with Svelte and Tauri."
license: MIT
compatibility: Needs Node.js 22.17 or newer and Bun. Building the app needs Rust and the Tauri system packages.
metadata:
  author: Senad Ličina
  kind: scenario
---

# Desktop app

A small native app for Linux, macOS and Windows: Svelte in the system webview, Rust behind it.

## When to use

- Local files, system integration, or an installable app without a server.
- For something inside Hermes use `hermes-desktop-app`. If a browser is enough, `pwa` is far less work.

## Create

```sh
node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" create <dir> --preset desktop-app
cd <dir> && git init && bun install && bun run verify
```

First read the user's defaults: `hermes config get plugins.entries.epeios.settings`. Create `<dir>` inside `projects_dir`
and pass `locales` as `--locales`, base language first. What the user asks for wins. If the command fails or a value is
missing, use the current folder, English and German. Commit the green result before you change it.

## What you get

- `src/lib/desktop.ts`: the only file that calls Rust. It falls back to browser storage, so tests need no window.
- `src-tauri/src/lib.rs`: the commands. `src-tauri/capabilities/default.json`: what the window may call.
- `bun run desktop:dev`: the app in its own window, with reload.
- Routes render only in the webview (`ssr = false`).

## Make it theirs

1. Check the toolchain: `bun run tauri info`. Install what it reports missing with the user's consent.
2. For each native feature write a Rust command that validates its input, list it in `build.rs`, allow it in
   `capabilities/default.json` (`save_note` becomes `allow-save-note`), and wrap it in `desktop.ts` with a Zod schema.
3. Choose the final `identifier` now. Changing it later moves the user's data folder.
4. Replace `src-tauri/icons/icon.png`, then `bun run tauri icon src-tauri/icons/icon.png`.
5. Done when `bun run verify`, `cargo test` in `src-tauri` and `bun run desktop:build` pass, and you started the result.

## Pitfalls

- Treat the webview as untrusted: check paths and sizes in Rust.
- Allow single commands. Do not add broad file system or shell permissions for convenience.
- Build installers on their own operating system, in a CI matrix. Cross-compiling works only for some formats.
- Unsigned apps show warnings on macOS and Windows. Tell the user before release day.
