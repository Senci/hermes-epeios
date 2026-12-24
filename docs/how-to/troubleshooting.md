# Solve common problems

| What you see | Why | What to do |
|---|---|---|
| Hermes does not know the skills | the session is older than the installation, or the plugin is disabled | `hermes plugins enable epeios`, then start a new session. If a gateway runs, restart it |
| `plugin.json not found` | only a skill folder was copied | install the whole plugin |
| The Svelte MCP server does not connect | `npx` is missing, or npm cannot be reached at the first start | install Node.js 22.17 or newer and check the connection. The skills work without the server, but cannot look up the documentation |
| `bun: command not found` | Bun is missing | [install Bun](https://bun.sh) |
| The browser tests find no browser | Playwright has not downloaded one, or it does not start on your system | [use an installed browser](browser.md) |
| The browser tests stop because port 4173 is already used | another server runs there, perhaps the preview of another project | `E2E_PORT=4300 bun run verify` |
| `MERGE BY HAND` after `add` | the file differs from the template, so Epeios left it alone | [merge the printed lines](existing-project.md), or let Hermes do it |
| `add` refuses a SvelteKit 2 project | capabilities are written for SvelteKit 3 | [upgrade first](modernize.md) |
| `cannot be combined` | two parts exclude each other, for example sign-in and a site without a server | the message names the reason; the [reference](../reference/README.md) lists all conflicts |
| Your settings are ignored | the request names something else, or Hermes runs commands in a container | see [settings](settings.md) |

To check the plugin itself:

```sh
hermes plugins show epeios
hermes plugins doctor epeios
```

`show` tells you whether the plugin is enabled. `doctor` checks its files, also while it is disabled.

Still stuck? [Open an issue](https://github.com/Senci/hermes-epeios/issues) with the command, its output and the versions
of Hermes, Node.js and Bun. Report security problems [privately](https://github.com/Senci/hermes-epeios/security/advisories/new).
