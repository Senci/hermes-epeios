# Design decisions

## A portable plugin without Python

Everything here is instructions, files and one command. Hermes loads those from an Agent Plugins 1.0 package, without
running any plugin code in its own process. Other agents can use the same package. Two consequences:

- The format allows only a flat map of strings under `metadata` in a skill. Hermes' own nested `metadata.hermes` block
  would make it skip the skill, so tags and related skills are left out.
- `plugin.json` cannot state a minimum Hermes version. The catalog entry does.

## One generator, many skills

Shared templates live outside the skills. Hermes lists all files in a skill's directories when it loads the skill; several
hundred templates would fill the context for nothing. Every skill calls the same command instead.

## Modules instead of finished templates

Nine complete templates would drift apart. Base, adapter, capability and preset are the same kind of module, combined by a
small composer. It is a pure function: the same input gives the same files. This is what makes `add` safe. It composes the
project as it was and as it should be, and touches only files that still equal the old version.

Templates have named slots instead of code transformations. What a slot produces can be read in one file, and the result
has no markers left in it.

## Why not wrap `sv create`?

`sv` is the official tool and its output was the starting point for the base. But it always installs the newest versions,
so the result cannot be tested in advance, and its add-ons do not cover tested combinations such as protected dashboards.
Skills still use `sv` for migrations and for adapters outside this repository.

## Choices in the stack

- **TypeScript 6.** SvelteKit accepts 7, typescript-eslint does not yet. The ceiling is recorded in
  `factory/versions.json`.
- **Exact versions, at least seven days old.** Many malicious releases are found within days. Several packages in this
  stack release daily.
- **Form actions, not remote functions.** Remote functions are still experimental. The capability `experimental` turns
  them on.
- **Supabase only on the server.** Session cookies can then be `httpOnly`. The price is that realtime needs extra work,
  described in the skill.
- **`getClaims()`** to identify users, as Supabase now recommends. It verifies the token, `getSession()` does not.
- **`clsx` and `tailwind-merge`** instead of the young `cn` package that shadcn's generator now writes.
- **System colour scheme with CSS only.** No script, no flash, nothing for the content security policy to allow.
- **Local MCP server.** The remote one needs no download, but would receive the code it checks. The local one checks it on
  your machine.

## The Hermes Desktop preset is not SvelteKit

Hermes Desktop loads one JavaScript module into its own React page. There is no router and no server, and a global style
reset would damage the host. So this preset shares only the tooling, builds with Vite, and mounts Svelte in a shadow root.
