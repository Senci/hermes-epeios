# Epeios for Hermes

![Epeios, the craftsman of the Greek myth, draws an app and a wooden horse on a blueprint; layers join into finished apps](docs/assets/cover.jpg)

Turns an idea into a working Svelte application. Epeios gives [Hermes](https://github.com/NousResearch/hermes-agent) 21
skills, a generator with tested presets, and the official Svelte MCP server.

In the Greek myth Odysseus had the idea, and the craftsman Epeios built the horse. That horse hid what was inside. This
one does the opposite: every file is readable source, and [Security](#security) lists what it does on your machine.

## What it does

- **Creates** apps from nine scenarios. Every web preset passes type checks, linting, unit, browser and accessibility
  tests and its build before you change a line.
- **Extends** existing SvelteKit 3 projects with single capabilities. Files you changed are never overwritten.
- **Audits and modernizes** Svelte 4 and SvelteKit 2 code.
- **Stays small in context.** Hermes sees one short line per skill and loads the rest when it is needed.

## Install

You need Hermes Agent 1.0.8 or newer, Node.js 22.17 or newer, and [Bun](https://bun.sh).

```sh
hermes plugins install Senci/hermes-epeios --enable
```

Start a new session, then ask:

> Build me a dashboard for my solar panels, with sign-in, in German and English.

The [tutorial](docs/tutorial/getting-started.md) walks through a first app.

## Settings

Optional. Change them in Hermes Desktop, or with `hermes plugins config epeios`:

| Setting | Meaning | Default |
|---|---|---|
| `locales` | languages of new projects, the base language first | `en,de` |
| `projects_dir` | folder for new projects | where Hermes is working |

What you ask for wins over a setting. More in [Change the settings](docs/how-to/settings.md).

## Skills

Hermes picks them by itself. To choose one, name it: `epeios:dashboard`.

| Build | |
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

| Engineer | |
|---|---|
| `scaffold`, `feature` | start or extend a project, build one change |
| `design-system`, `responsive-design`, `accessibility`, `i18n` | the interface |
| `supabase`, `authentication` | data and access |
| `testing`, `auditing`, `modernization`, `deployment` | quality and operation |

## Stack

Svelte 5, SvelteKit 3, Vite 8, TypeScript 6, Tailwind CSS 4, shadcn-svelte, Bits UI, Lucide, Zod 4, Paraglide, ESLint,
Prettier, svelte-check, Vitest and Playwright are in every web preset. Supabase with pgTAP, LayerChart, TanStack Table,
Svelte Flow, Dexie, the AI SDK, mdsvex and Tauri come only with the capability that needs them. Experimental Svelte
features are off unless you ask for them.

## Without Hermes

The generator is a plain Node.js program without dependencies:

```sh
git clone https://github.com/Senci/hermes-epeios && cd hermes-epeios
node skills/scaffold/scripts/epeios.mjs list
node skills/scaffold/scripts/epeios.mjs create ../my-app --preset dashboard --with auth
```

The package follows [Agent Plugins 1.0](https://agent-plugins.org/specification), so other compatible agents can load
it.

## Security

- The generator writes only in the project directory you name, and refuses to write through symbolic links that lead out
  of it. It reads that directory and its own templates, and looks for the name of a lockfile in parent folders up to
  the repository root. It starts no programs, uses no network and collects no data.
- `audit` never opens `.env` files, only `.env.example`. It reports file, line and rule, never a value.
- The skills tell Hermes to run commands in your project, through Hermes' normal approvals: `bun install`, tests, builds
  and local servers. These download packages from the npm registry. Some tasks fetch more: `bunx` runs pinned
  versions of the Svelte, shadcn-svelte, Tailwind CSS upgrade and Supabase command-line tools, Playwright downloads a
  browser, the local Supabase stack downloads container images, and Tauri downloads Rust crates.
- While the plugin is enabled, Hermes starts the Svelte MCP server with `npx -y --ignore-scripts @sveltejs/mcp@0.1.31`.
  npm downloads that exact version on first use, and its dependencies. It fetches documentation from svelte.dev and checks code on
  your machine. Its `playground-link` tool puts code you give it into a link.
- Generated projects pin exact versions, and their `bunfig.toml` makes Bun refuse packages younger than three days
  when it resolves them. That does not cover `bunx`, or versions already in a lockfile.

Report problems as described in [SECURITY.md](SECURITY.md).

## Documentation

Also on the [website](https://senci.github.io/hermes-epeios/), with a showcase, live demos and a component explorer.

| Kind | Read this when you want to |
|---|---|
| [Tutorial](docs/tutorial/getting-started.md) | build a first app |
| [How-to guides](docs/how-to/README.md) | change settings, solve problems, extend an existing project |
| [Reference](docs/reference/README.md) | look up commands, presets, capabilities, audit rules |
| [Explanation](docs/explanation/decisions.md) | understand why it is built this way |

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [project status](docs/project/README.md). MIT licensed; third-party notices are in [NOTICE.md](NOTICE.md).
