---
name: testing
description: "Write unit, component, browser and database tests."
license: MIT
metadata:
  author: Senad Ličina
  kind: engineering
---

# Testing

The cheapest test that would catch the bug, at the level where the bug lives.

## When to use

- New behaviour, a bug to reproduce, or a project without a safety net.

| What | Tool | Location |
| --- | --- | --- |
| Pure logic, server code | Vitest, Node | `src/**/*.spec.ts` |
| Component behaviour | Vitest in Chromium | `src/**/*.svelte.spec.ts` |
| User journeys, accessibility | Playwright, production build | `tests/e2e/*.e2e.ts` |
| Policies, constraints | pgTAP | `supabase/tests/database/*.test.sql` |

## Procedure

1. Installing, building and testing run the project's code. An existing project is no permission for that: if the user
   did not write or already run it, ask before the first command, or use a container without credentials.
2. Name the behaviour in the test title, as a user would say it.
3. See the test fail for the right reason. A test that never failed proves nothing.
4. Make it pass, then run the whole suite: `bun run verify`, and `bun run db:test` for the database.
5. Done when everything passes twice in a row. Flaky means broken.

## Rules

- Find elements by role and name: `getByRole('button', { name: 'Save' })`. If you cannot, fix the markup.
- Wait for a state with `await expect(locator)...`. Never wait for a number of milliseconds.
- Replace only what you do not own: network, clock, chance. Do not mock Svelte or your own modules.
- Each test creates its own data. Tests run in parallel, on two viewports.
- A bug fix starts with a test that shows the bug.

## Pitfalls

- `playwright test` serves the last build. Run `bun run build` first, or use `verify`.
- `render()` from `vitest-browser-svelte` is asynchronous: `await` it.
- Runes in tests need a `.svelte.spec.ts` file name.
- No Chromium: `bun run playwright install chromium`, or `CHROMIUM_PATH=/path/to/chrome`. Not `bunx playwright`: without
  a local copy it downloads whatever version is newest.
- Never weaken an assertion or raise a timeout to get to green without finding the cause.
