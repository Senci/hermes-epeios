# Epeios for Hermes

![Epeios, the craftsman of the Greek myth, draws an app and a wooden horse on a blueprint; layers join into finished apps](docs/assets/cover.jpg)

[![Release](https://img.shields.io/github/v/release/Senci/hermes-epeios?labelColor=1e1033&color=8b5cf6&style=flat-square)](https://github.com/Senci/hermes-epeios/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/Senci/hermes-epeios/check.yml?branch=main&label=CI&labelColor=1e1033&style=flat-square)](https://github.com/Senci/hermes-epeios/actions/workflows/check.yml)
[![Hermes 1.0.8 or newer](https://img.shields.io/badge/Hermes-%3E=_1.0.8-8b5cf6?labelColor=1e1033&style=flat-square)](https://github.com/NousResearch/hermes-agent)
[![MIT license](https://img.shields.io/badge/license-MIT-8b5cf6?labelColor=1e1033&style=flat-square)](LICENSE)
[![Stars](https://img.shields.io/github/stars/Senci/hermes-epeios?labelColor=1e1033&color=8b5cf6&style=flat-square)](#star-history)

**Turns an idea into a working Svelte application: 21 skills, a generator with tested presets, and the official Svelte MCP server.**

> Odysseus had the idea, the craftsman Epeios built the horse. That horse hid what was inside. In this one, every file is readable source.

[Install](#install) | [Use](#use) | [Settings](#settings) | [How it works](#how-it-works) | [Safety](#safety-and-privacy) | [Troubleshooting](#limits-and-troubleshooting) | [Docs](#documentation) | [Development](#development)

## What it does

- **Creates** apps from nine scenarios. Every web preset passes type checks, linting, unit, browser and accessibility
  tests and its build before you change a line.
- **Extends** existing SvelteKit 3 projects with single capabilities. Files you changed are never overwritten.
- **Audits and modernizes** Svelte 4 and SvelteKit 2 code.
- **Stays small in context.** Hermes sees one short line per skill and loads the rest when it is needed.

See the results in the [showcase](https://senci.github.io/hermes-epeios/), with live demos and a component explorer.

## Install

Needs Hermes Agent 1.0.8 or newer, Node.js 22.17 or newer, and [Bun](https://bun.sh).

```sh
hermes plugins install Senci/hermes-epeios --enable
```

Start a new session afterwards, so that Hermes sees the skills.

Later: `hermes plugins update epeios` updates it, `hermes plugins remove epeios` removes it. More in
[Update or remove](docs/how-to/update-remove.md).

## Use

Say what you want:

> Build me a dashboard for my solar panels, with sign-in, in German and English.

Hermes picks the skills by itself. To choose one, name it: `epeios:dashboard`. The
[tutorial](docs/tutorial/getting-started.md) walks through a first app in about ten minutes.

| Skills that build | Result |
|---|---|
| `fullstack` | accounts and data with Supabase, row level security |
| `dashboard` | key figures, charts, data table |
| `website` | prerendered, multilingual, search engine metadata |
| `pwa` | installable and offline-first |
| `interactive-tool` | calculators and other single-purpose tools |
| `ai-app` | streaming chat on any OpenAI-compatible endpoint |
| `knowledge-base` | Markdown documentation with search |
| `hermes-desktop-app` | a Svelte page inside Hermes Desktop |
| `desktop-app` | native app with Tauri |

| Skills that engineer | Purpose |
|---|---|
| `scaffold`, `feature` | start or extend a project, build one change |
| `design-system`, `responsive-design`, `accessibility`, `i18n` | the interface |
| `supabase`, `authentication` | data and access |
| `testing`, `auditing`, `modernization`, `deployment` | quality and operation |

### Without Hermes

The generator is a plain Node.js program without dependencies:

```sh
git clone https://github.com/Senci/hermes-epeios && cd hermes-epeios
node skills/scaffold/scripts/epeios.mjs list
node skills/scaffold/scripts/epeios.mjs create ../my-app --preset dashboard --with auth
```

The package follows [Agent Plugins 1.0](https://agent-plugins.org/specification), so other compatible agents can load it.

## Settings

Optional. Change them in Hermes Desktop, or with `hermes plugins config epeios`:

| Key | Default | Meaning |
|---|---|---|
| `locales` | `en,de` | languages of new projects, the base language first |
| `projects_dir` | empty | folder for new projects. Empty means where Hermes is working |

What you ask for wins over a setting. More in [Change the settings](docs/how-to/settings.md).

## How it works

```mermaid
flowchart LR
  I["Your idea"] --> S["Skills<br/>choose preset and parts"]
  S --> C["Generator"]
  B["Base"] --> C
  A["Adapter<br/>node or static"] --> C
  K["Capabilities<br/>auth, charts, pwa, ..."] --> C
  C --> P["Your project"]
  P --> V["bun run verify"]
```

A project is composed from 10 presets, 12 capabilities and 2 adapters, listed in the
[reference](docs/reference/README.md).

- **In every web preset:** Svelte 5, SvelteKit 3, Vite 8, TypeScript 6, Tailwind CSS 4, shadcn-svelte, Bits UI, Lucide,
  Zod 4, Paraglide, ESLint, Prettier, svelte-check, Vitest and Playwright.
- **Only with the capability that needs it:** Supabase with pgTAP, LayerChart, TanStack Table, Svelte Flow, Dexie, the
  AI SDK, mdsvex and Tauri.
- **Off unless you ask:** experimental Svelte features.

## Safety and privacy

- The generator writes only in the project directory you name, and refuses to write through symbolic links that lead out
  of it. It reads that directory and its own templates, and looks for the name of a lockfile in parent folders up to
  the repository root. It starts no programs, uses no network and collects no data.
- Generated projects start servers for their own tests: a preview on port 4173 (`E2E_PORT` changes it), stand-ins for
  Supabase and the AI model on ports derived from it, and Vitest's browser and API servers. They listen on 127.0.0.1
  and stop with the tests. The local Supabase stack keeps running until `bun run db:stop`. Its database has a publicly
  known password, so `bun run db:start` publishes its ports on 127.0.0.1 only.
- Skills stop if a project cannot be created, ask before they run the code of an existing project, and never replace an
  `.env` file.
- `audit` never opens `.env` files, only `.env.example`. It reports file, line and rule, never a value.
- The skills tell Hermes to run commands in your project, through Hermes' normal approvals: `bun install`, tests, builds
  and local servers. These download packages from the npm registry. Some tasks fetch more: `bunx` runs pinned
  versions of the Svelte, shadcn-svelte, Tailwind CSS upgrade and Supabase command-line tools, Playwright downloads a
  browser, the local Supabase stack downloads container images, and Tauri downloads Rust crates.
- While the plugin is enabled, Hermes starts the Svelte MCP server with `npx -y --ignore-scripts @sveltejs/mcp@0.1.31`.
  npm downloads that exact version on first use, and its dependencies. It fetches documentation from svelte.dev and
  checks code on your machine. Its `playground-link` tool puts code you give it into a link.
- Generated projects pin exact versions, and their `bunfig.toml` makes Bun refuse packages younger than three days
  when it resolves them. That does not cover `bunx`, or versions already in a lockfile.

Report security problems as described in [SECURITY.md](SECURITY.md).

## Limits and troubleshooting

| What you see | Why | What to do |
|---|---|---|
| Hermes does not know the skills | the session is older than the installation | start a new session |
| The Svelte MCP server does not connect | `npx` is missing, or npm cannot be reached | check Node.js and the connection. The skills work without it |
| `MERGE BY HAND` after `add` | you changed that file, so Epeios left it alone | [merge the printed lines](docs/how-to/existing-project.md) |
| `add` refuses a SvelteKit 2 project | capabilities are written for SvelteKit 3 | [upgrade first](docs/how-to/modernize.md) |

More under [Solve common problems](docs/how-to/troubleshooting.md).

## Documentation

Also on the [website](https://senci.github.io/hermes-epeios/), with a showcase, live demos and a component explorer.

| Kind | Read this when you want to |
|---|---|
| [Tutorial](docs/tutorial/getting-started.md) | build a first app |
| [How-to guides](docs/how-to/README.md) | change settings, solve problems, extend an existing project |
| [Reference](docs/reference/README.md) | look up commands, presets, capabilities, audit rules |
| [Explanation](docs/explanation/decisions.md) | understand why it is built this way |

## Development

Needs Node.js 22.17 or newer, Bun, and Chromium or Chrome.

```sh
node --test tests/*.test.mjs             # composer, CLI, audit rules, skills, docs
node scripts/verify-apps.mjs dashboard   # generate one preset and run all its checks
node scripts/build-reference.mjs         # rewrite docs/reference after changing modules
```

[CONTRIBUTING.md](CONTRIBUTING.md) explains the modules, the [project status](docs/project/README.md) what is done and
untested, and the [changelog](CHANGELOG.md) what changed.

## The family

Seven projects for [Hermes Agent](https://github.com/NousResearch/hermes-agent), one purple aesthetic.

| Project | What it does |
|---|---|
| [Kanban Graph](https://github.com/Senci/hermes-kanban-graph) | Live dependency graph of your kanban boards |
| [Logbuch](https://github.com/Senci/hermes-logbuch) | Your sessions, ranked by value, with a weekly digest |
| [Mergeable](https://github.com/Senci/hermes-mergeable) | GitLab merge requests and Renovate audits |
| [Lavish Status](https://github.com/Senci/hermes-lavish-status) | Status bar badge for reviews that wait on you |
| **Epeios** (you are here) | Turns ideas into tested Svelte apps |
| [Pyrakmon](https://github.com/Senci/pyrakmon) | SVG drawing and laser preparation |
| [Hygieia](https://github.com/Senci/hygieia) | Audits and trims a Hermes setup |

## Star history

<a href="https://star-history.com/#Senci/hermes-epeios&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=Senci/hermes-epeios&type=Date&theme=dark">
    <img alt="Star history of Epeios" src="https://api.star-history.com/svg?repos=Senci/hermes-epeios&type=Date">
  </picture>
</a>

## License

[MIT](LICENSE). Third-party notices are in [NOTICE.md](NOTICE.md).
