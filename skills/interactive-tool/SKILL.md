---
name: interactive-tool
description: "Build a focused calculator or browser tool in Svelte."
license: MIT
compatibility: Needs Node.js 22.17 or newer and Bun.
metadata:
  author: Senad Ličina
  kind: scenario
---

# Interactive tool

A single-purpose tool that runs entirely in the browser and keeps its state in the URL.

## When to use

- Calculators, converters, generators, checkers, configurators.
- If it needs accounts or stored data, start with `fullstack` or `pwa`.

## Create

```sh
node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" create <dir> --preset interactive-tool
cd <dir> && git init && bun install && bun run verify
```

First read the user's defaults: `hermes config get plugins.entries.epeios.settings`. Create `<dir>` inside `projects_dir`
and pass `locales` as `--locales`, base language first. What the user asks for wins. If the command fails or a value is
missing, use the current folder, English and German. Commit the green result before you change it.

## What you get

- `src/lib/contrast.ts`: the sample logic, pure and unit tested.
- `src/routes/+page.svelte`: inputs, result and a shareable link.

## Make it theirs

1. Write the logic as pure functions in `src/lib/<tool>.ts`, tests first. Use known reference values and edge cases.
2. Replace the whole sample: `contrast*.ts`, `color-field.svelte`, `tests/e2e/contrast.e2e.ts` and the `tool_*` texts.
   Validate input in one function. Explain an invalid value next to its field, and keep what the user typed.
3. Keep the state in URL parameters so a result can be shared.
4. Announce results with `<output>`. Update while typing unless the calculation is slow.
5. Done when results match an independent reference and `bun run verify` passes.

## Pitfalls

- Pages are prerendered: read `page.url.searchParams` only in the browser.
- Do not put private input into the URL. It ends up in history and logs.
- Read numbers as people type them in the page's language (`3,5` in German). Write them to the URL with a point.
- Beware of rounding: calculate with full precision and round only for display.
