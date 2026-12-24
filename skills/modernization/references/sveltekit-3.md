# SvelteKit 2 to 3

Source: <https://svelte.dev/docs/kit/migrating-to-sveltekit-3>. Check it for changes. `sv migrate sveltekit-3` handles
much of this; verify each line. `$env/*`, `json`, `pushState`, `replaceState` and `invalidateAll` still work but are
deprecated.

| Before | After |
| --- | --- |
| `svelte.config.js` (now a build error) | options of the `sveltekit()` plugin in `vite.config.ts`; `kit.*` moves to the top level |
| `$lib/x` | `#lib/x.js`, with extension, plus `"imports": { "#lib/*": "./src/lib/*" }` in `package.json` |
| `$app/environment` | `$app/env` |
| `$env/static/*`, `$env/dynamic/*` | declare in `src/env.ts`, import from `$app/env/private` or `$app/env/public` |
| `$app/stores`, `$page` | `$app/state`, `page` |
| `$navigating` | `navigating.to`; the object `navigating` itself is always truthy |
| `json(data)` | `Response.json(data)` |
| `alias` in the configuration | `imports` in `package.json` |
| `data-sveltekit-noscroll`, `data-sveltekit-keepfocus` | `data-sveltekit-reset="false"` |
| `$service-worker` | `$app/env` (`version`), `$app/manifest`, `$app/paths` |
| `base`, `assets`, `resolveRoute` | `resolve()`, `asset('x.png')` without leading slash |
| `pushState`, `replaceState` | `goto(url, { shallow: true, state })`, `replace: true` |
| `invalidateAll()` | `refreshAll()` |
| `goto` with `keepFocus`, `noScroll` | `reset: false` |
| `redirect(303, 'https://...')` | `redirect(303, 'https://...', { external: true })`, or a list of origins |
| `data-sveltekit-*="off"` | `data-sveltekit-*="false"` |
| `csrf.checkOrigin: false` | `csrf.trustedOrigins` with explicit origins |
| `prerender.origin` | `paths.origin` |
| `extends: './.svelte-kit/tsconfig.json'` | `extends: '$app/tsconfig'`, with your own `include` and `exclude` |

## Behaviour that changes without an error

- `redirect()` to a computed external address throws at runtime. Check every redirect whose target is a variable.
- `goto()` rejects for addresses outside the app. Use `window.location.href` for those.
- `page.url` is read-only. Copy it with `new URL(page.url)` first.
- `event.request` is read-only. Pass `{ ...event, request }` to `resolve`.
- The app checks for new deployments every hour. Set `version.pollInterval` if that is unwanted.
- An enhanced form with an `action` on another page now navigates there.
- `preloadData` can return `{ type: 'error' }`.

## Minimum versions

Node.js 22.17, TypeScript 6, Svelte 5.57.1, Vite 8.0.12, `@sveltejs/vite-plugin-svelte` 7. Adapters need the major
version made for SvelteKit 3: node 6, static 4, auto 8 or newer.
