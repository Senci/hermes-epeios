---
name: modernization
description: "Upgrade Svelte 4 or SvelteKit 2 apps step by step."
license: MIT
metadata:
  author: Senad Ličina
  kind: engineering
---

# Modernization

Moves an existing app to Svelte 5, SvelteKit 3, Vite 8 and Tailwind CSS 4 in small, working steps.

## When to use

- `node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" inspect <dir>` shows older major versions, or `node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" audit <dir> --topic modernization` lists legacy code.

## Procedure

1. Make a branch. Get the current state green, or write down what already fails. Without tests, first add browser tests
   for the main journeys (skill `testing`).
2. One step per commit, in this order, with all checks after each:
   1. Newest SvelteKit 2 and its deprecation warnings
   2. Svelte 5, still with legacy syntax: `bunx sv migrate svelte-5`
   3. Vite 8, TypeScript 6 and Node.js 22.17 or newer
   4. SvelteKit 3: `bunx sv migrate sveltekit-3`, then `references/sveltekit-3.md`
   5. Tailwind CSS 4: `bunx @tailwindcss/upgrade`
   6. Other libraries, one at a time, each with its own migration guide
3. Convert components to runes when you touch them, or folder by folder. Both styles work side by side.
4. Compare screenshots before and after. Done when all checks pass, the audit topic is empty or every remaining entry has
   a reason, and the user knows what changed in behaviour.

## Rules

- Do not mix upgrades with redesigns or refactoring.
- Keep the package manager and structure unless changing them is part of the request.
- Read the migrated code. The tools leave `@migration-task` comments, and turn some `$:` into `$effect` or `run()` where
  `$derived` is right.

## Pitfalls

- `export let` becomes `$props()`, and bound props need `$bindable()`. Events become callback props.
- A Svelte 4 store still works. Replace it when it gets in the way.
- TypeScript 7 is supported by SvelteKit but not by typescript-eslint yet. Stay on 6.0 while you lint with it.
- A lockfile change alone can alter behaviour. Commit it separately.
