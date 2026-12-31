---
name: responsive-design
description: "Make Svelte layouts work from phone to wide screen."
license: MIT
metadata:
  author: Senad Ličina
  kind: engineering
---

# Responsive design

One layout that adapts, from 320 pixels to wide screens, by touch, mouse and keyboard.

## When to use

- A page breaks, overflows or wastes space at some width. A new layout is designed.

## Procedure

Installing, building and testing run the project's code. An existing project is no permission for that: if the user
did not write or already run it, ask before the first command, or use a container without credentials.

1. See it first: screenshots at 320, 768, 1280 and 1920 pixels, with the longest real content and in German, whose words
   are long.
2. Order the content for the narrowest screen. That is also the reading order.
3. Let layout flow before adding breakpoints: `flex-wrap`, `grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]`, `min-w-0`,
   `clamp()`.
4. Use container queries (`@container`, `@md:`) for components and viewport breakpoints for the page frame.
5. Take the screenshots again. Done when nothing overflows, text stays between about 45 and 80 characters per line, and
   the 320 pixel test in `pages.e2e.ts` passes.

## Rules

- Styles without prefix are for the smallest screen; `sm:`, `md:`, `lg:` add to them.
- Relative units for text. Never block zooming.
- `h-dvh` or `min-h-dvh` instead of `h-screen`, which hides content behind mobile browser bars.
- Hover is a bonus. Every action must work by touch.
- Images: `width`, `height`, `loading="lazy"` below the fold, `srcset` for large ones.
- Wide tables scroll inside their own labelled, focusable container, or turn into lists.

## Pitfalls

- `overflow-x: hidden` on the page hides the bug and breaks `position: sticky`. Find the wide element.
- Flex and grid children refuse to shrink below their content without `min-w-0`.
- Do not choose layouts in JavaScript by window width. The server does not know it, so the page jumps.
- Input text under 16 pixels makes iOS zoom in on focus.
