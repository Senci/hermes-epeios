---
name: accessibility
description: "Check and fix accessibility in Svelte interfaces."
license: MIT
metadata:
  author: Senad Ličina
  kind: engineering
---

# Accessibility

Target: WCAG 2.2 level AA. Automated checks miss many barriers, so test by hand too.

## When to use

- Before a release, for any new interactive component, or when someone reports a barrier.

## Procedure

1. Installing, building and testing run the project's code. An existing project is no permission for that: if the user
   did not write or already run it, ask before the first command, or use a container without credentials.
2. Automated: `bun run check` (Svelte's own warnings), `bun run build && bun run test:e2e` (axe on the pages in
   `tests/e2e/pages.e2e.ts`),
   `node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" audit <dir> --topic accessibility`.
3. Keyboard, on the running app: everything reachable with Tab, in a sensible order, visibly focused, usable with Enter,
   Space, arrows and Escape. Focus moves into dialogs and back out.
4. Structure: one `h1`, no skipped levels, landmarks, a name for every control. Read the accessibility tree.
5. Set the window to 320 pixels, which equals 400 percent zoom at 1280: nothing cut off, no sideways scrolling.
6. Dynamic changes: errors, results and progress are announced.
7. Fix, add a regression test, repeat. Done when each step passes; report what you could not test, such as a real screen
   reader.

## Fixes in order of preference

1. A native element: `button`, `a`, `dialog`, `details`, `fieldset`, `output`.
2. A Bits UI component.
3. ARIA, following the matching pattern of the ARIA Authoring Practices, with all its keyboard behaviour.

## Common cases

- Form errors: `aria-invalid`, `aria-describedby` to the message, focus on the first invalid field after submit.
- Status: a `role="status"` element that exists before its text changes.
- Icon buttons: an `aria-label` that names the action. Decorative icons: `aria-hidden="true"`.
- Charts: a text summary or data table. Never colour alone.
- Touch targets: at least 24 by 24 pixels, better 44.
- Navigation: SvelteKit announces the page title, so every page needs a unique one.

## Pitfalls

- Do not silence a Svelte `a11y_` warning without a written reason.
- `role="alert"` interrupts. shadcn's `Alert` sets it; use `role="status"` for harmless messages.
- Placeholder text is not a label.
