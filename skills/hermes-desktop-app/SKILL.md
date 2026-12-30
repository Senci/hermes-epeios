---
name: hermes-desktop-app
description: "Build a Hermes Desktop plugin with a Svelte interface."
license: MIT
compatibility: Needs Node.js 22.17 or newer and Bun.
metadata:
  author: Senad Ličina
  kind: scenario
---

# Hermes Desktop app

A page inside Hermes Desktop, written in Svelte and built into the single file Hermes loads.

## When to use

- A tool, panel or view that belongs inside Hermes Desktop.
- For a stand-alone window use `desktop-app`. For a small status item, a plain
  `~/.hermes/desktop-plugins/<id>/plugin.js` without a build is simpler.

## Create

1. Unless the user names a folder, use the one that `hermes config get plugins.entries.epeios.settings.projects_dir`
   prints. If it fails or prints nothing, use the current folder.
2. Create the project there (write `~` out as the home folder):

   ```sh
   node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" create "<dir>" --preset hermes-desktop-app &&
     cd "<dir>" && git init && bun install && bun run verify
   ```

   If `create` fails, stop: install and run nothing in that folder. "Not empty" means that something is already there,
   perhaps a project whose scripts nobody has read. Ask the user for another folder, or extend it with `scaffold`.

3. Commit the green result before you change it.

## What you get

- `src/App.svelte`: the interface. `src/plugin.ts`: what it registers. `src/mount.ts`: the bridge to the host's React.
- `src/sdk.d.ts`: types for the parts of the SDK in use. `src/dev/`: a stand-in, so `bun run dev` works in a browser.
- `desktop/plugin.js`: the build. It is committed, because Hermes loads it unmodified.
- This is Svelte with Vite, not SvelteKit: no routes, no server, no Tailwind reset leaking into the host.

## Make it theirs

1. Read the current SDK page: <https://hermes-agent.nousresearch.com/docs/developer-guide/desktop-plugin-sdk>. Pick the
   contribution area (page, pane, status bar, palette) and add the types you need to `src/sdk.d.ts`.
2. Build the interface against the stand-in. Use only `--ui-*` variables for colour.
3. If the agent side needs tools, extend `plugin.yaml` and `__init__.py`. Backend routes go into
   `dashboard/manifest.json` and `dashboard/plugin_api.py`.
4. Run `bun run verify` and `hermes plugins validate .`. Done when both pass and every warning is explained.
5. Try it in the real app, if the user agrees: the plugin then runs inside their Hermes.
   `ln -s "$PWD" ~/.hermes/plugins/<name>`, `hermes plugins enable <name>`, then switch it on under Plugins, which is in Hermes Market or, in the classic interface, in Capabilities. A linked folder reloads after each build.

## Pitfalls

- Only `@hermes/plugin-sdk` (and its `/status`), `react` and its JSX runtimes can be imported. Bundle everything else.
- Stay inside the shadow root. Reaching into Hermes' own markup is refused by the catalog.
- `$gateway` works because Hermes' atoms follow the Svelte store contract.
- The validator may report `md_link_exfil` in the bundle. It matches an error link in Svelte's runtime; confirm the
  line.
