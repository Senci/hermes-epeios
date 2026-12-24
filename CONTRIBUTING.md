# Contributing

You need Node.js 22.17 or newer, Bun, Hermes Agent for the last command, and a Chromium or Chrome (`CHROMIUM_PATH`
points at an installed one).

```sh
node --test tests/*.test.mjs                 # composer, CLI, audit rules, skills
node scripts/verify-apps.mjs dashboard       # generate one preset and run its full `verify`
BASE_PATH=/x node scripts/verify-apps.mjs ai-app   # the same below a path; `base-path` and `base-path-server` always do
node scripts/verify-apps.mjs                 # all presets and extra combinations (slow)
node scripts/build-reference.mjs             # rewrite docs/reference after changing modules or audit rules
sh tests/hermes/check.sh                     # install the last commit into a throwaway Hermes home
```

## Modules

A generated project is composed from modules. `factory/base`, `factory/adapters`, `factory/capabilities` and
`factory/presets` all hold the same thing: a directory named after the module, with `module.json` and an optional
`files/` tree that is copied into the project.

Order is base, adapter, capabilities (requirements first), preset. A later module replaces a file of an earlier one.

| Key in `module.json` | Meaning |
| --- | --- |
| `summary` | one line for `epeios list` |
| `dependencies`, `devDependencies` | package **names**; versions come from `factory/versions.json` |
| `scripts` | added to `package.json` |
| `merge` | JSON patches by file: objects merge, arrays are united (`messages/en.json`, `tsconfig.json`, ...) |
| `slots` | text for `@@slot@@` lines in any template; a string or an array of lines |
| `when`, `unless` | the keys from `dependencies` to here again, applied if another module is or is not selected |
| `requires` | capabilities only: other capabilities that come along |
| `conflicts`, `conflictReason` | modules that cannot be selected together, named by one of the two, and why |
| `experimental` | marks an opt-in capability that depends on unstable upstream features |
| `capabilities`, `required`, `adapter`, `base` | presets only; `required` ones cannot be removed with `--without` |

Template files may use `{{name}}`, `{{title}}`, `{{crate}}`, `{{baseLocale}}` and the other variables in
`compose.mjs`. Dotfiles are stored as `_dot_name`. A slot without a place in any file is an error, and
`tests/compose.test.mjs` refuses unknown keys and module names.

### Slots

These are the slots capabilities use most. `grep -rho '@@[a-z0-9.-]*@@' factory | sort -u` lists all of them.

| Slot | File |
| --- | --- |
| `vite.imports`, `vite.setup`, `vite.options`, `vite.plugins`, `kit.adapter`, `kit.options`, `kit.compiler`, `csp` | `vite.config.ts` |
| `env.imports`, `env.variables` | `src/env.ts` |
| `types.imports`, `types.app` | `src/app.d.ts` |
| `hooks.imports`, `hooks.sequence` | `src/hooks.server.ts` |
| `nav.imports`, `nav.items` | `src/lib/navigation.ts` |
| `layout.imports`, `layout.runtime`, `layout.script`, `layout.actions`, `layout.language`, `layout.footer` | `src/routes/+layout.svelte` |
| `app.head`, `css.imports` | `src/app.html`, `src/app.css` |
| `e2e.pages`, `e2e.servers`, `e2e.env` | `tests/e2e/pages.e2e.ts` (paths without locale), `playwright.config.ts` |
| `supabase.config`, `docker.build` | `supabase/config.toml`, `Dockerfile` |
| `sitemap.imports`, `sitemap.paths`, `docs.e2e` | `src/lib/sitemap.ts`, `tests/e2e/docs.e2e.ts`: only with `seo` or `content` |
| `gitignore`, `prettierignore`, `eslint.config`, `prettier.plugins`, `prettier.options` | tooling |
| `readme.setup`, `readme.commands`, `readme.sections`, `ci.steps` | `README.md`, CI workflow |

### Rules

- Untouched output must pass Prettier, ESLint, `svelte-check` without warnings, all tests and the build. `add` compares
  files byte for byte, so formatting drift would look like a user edit.
- Text people read goes through Paraglide messages, in English and German.
- Every page is listed in `e2e.pages`, which checks accessibility, console errors and a 320 pixel viewport.
- Every app must also work below a path (`BASE_PATH`). Links go through `resolve(localized('/path'))`, redirects and
  absolute URLs through `address('/path')`, and `delocalized()` turns an address back into a path. Browser tests name
  pages relative to the base, `./docs` instead of `/docs`.
- Prefer the platform, then SvelteKit, then a package. Adding a package needs a reason in the pull request.
- End every line of a list or object slot with a comma. The composer removes the last one, and duplicate imports.
- Unstable upstream features stay in capabilities marked `experimental`.

## Versions

`node scripts/update-versions.mjs` moves the pins to the newest stable releases that are at least seven days old.
`ceilings` in `factory/versions.json` records why a package is held back. Run all presets afterwards.
The site uses the same pins: change them in `site/package.json` and run `bun install` there, or its unit tests fail. The
Svelte MCP server is pinned by hand in `mcp.json`, and named in `README.md` and `docs/catalog-entry.yaml`.

## Releases

Hermes installs and updates from `main`, so every change to the plugin there needs its own version; CI checks that.
Bump `version` in `plugin.json`, add a `CHANGELOG.md` entry, commit as `...; release x.y.z`, tag `vx.y.z`. The plugin
catalog pins a commit, so a listed release also needs a pull request that moves the pin.
