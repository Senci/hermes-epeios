---
name: design-system
description: "Shape tokens and components with shadcn-svelte."
license: MIT
metadata:
  author: Senad Ličina
  kind: engineering
---

# Design system

Gives an app its own look through tokens, and keeps components consistent and accessible.

## When to use

- The app looks like a template, needs a brand, or its components drifted apart.
- A new shared component is needed.

## Where things are

- `src/app.css`: tokens as CSS variables, light and dark, mapped to Tailwind in `@theme inline`.
- `src/lib/components/ui/`: shadcn-svelte components. They are copied source; edit them.
- `components.json`: settings for the shadcn-svelte CLI.

## Procedure

1. Collect what exists: logo, colours, typefaces, one or two references the user likes. Name the character in three
   words.
2. Change tokens first: primary colour, neutrals, radius, font. Most of the look comes from these.
3. Set a type scale and spacing rhythm on one real page. Then apply it to the rest.
4. Add components from a clean git tree: `bunx shadcn-svelte@latest add <name> --yes --overwrite`. Without `--overwrite`
   it stops at a prompt when a dependency such as `button` exists. `git diff` shows existing components and version pins
   it replaced: restore those, keep the new files, then `bun install && bun run format`. If none fits, build on Bits UI,
   which brings keyboard and screen reader behaviour.
5. Look at screenshots at 360 and 1280 pixels, light and dark. Done when they hold together and `bun run verify` passes.

## Rules

- Use semantic classes (`bg-card`, `text-muted-foreground`), never raw colours in components.
- Contrast: 4.5:1 for text, 3:1 for large text, icons and field borders. The page tests check text on
  every listed page in light mode, but only on the first one in dark mode.
- Hover, focus-visible, disabled, invalid and busy states are part of a component.
- One icon set: Lucide, imported singly: `import Check from '@lucide/svelte/icons/check'`.
- Motion explains a change of state, stays under about 200 ms and respects reduced motion (already in `app.css`).

## Pitfalls

- Dark mode follows the system through a media query. A manual switch needs a cookie read on the server, or on
  prerendered pages a small blocking script file from `static/`; otherwise the page flashes. Inline scripts are blocked.
- The CLI adds `.js` to the utils alias itself: `components.json` must say `#lib/utils`.
- Self-host fonts as `woff2` in `src/lib/assets`. The content security policy blocks font services.
- shadcn's default destructive and muted colours are close to the contrast limit. Recheck after changing backgrounds.
