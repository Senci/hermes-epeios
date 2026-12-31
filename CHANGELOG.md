# Changelog

## 0.2.2

- `ai-app` and `pwa` also ask before they run the code of an existing app they are added to.

## 0.2.1

- Skills that create a project stop if that fails. Before, the next command could install and run whatever project was
  already in the folder.
- All skills ask before the first command that runs the code of an existing project, not only some of them.
- Browser downloads use the project's pinned Playwright: `bun run playwright install`. `bunx playwright` could fetch the
  newest version instead.
- Test servers of generated projects listen on 127.0.0.1 only, by configuration instead of by default.
- `bun run db:start` publishes the local Supabase stack on 127.0.0.1 only. Before, other computers in the network could
  reach the database with its publicly known password. If a stack from an older project runs, stop it once.
- The setup instructions keep an existing `.env` file.
- `bun run db:types` keeps the old types if the command fails. Before, it left an empty file.
- Desktop apps no longer load another server that happens to use port 5173 during development.

## 0.2.0

- Settings: languages of new projects and the folder for them, in Hermes Desktop or with `hermes plugins config epeios`.
- Guides for settings and troubleshooting, and a note after the installation.
- Browser tests of generated projects stop if their port is in use. Before, they tested whatever answered there.
- `~` at the start of a directory is the home folder, also inside quotes.
- Generated web projects run below a path such as `https://example.org/some/path/`: build with `BASE_PATH=/some/path`.
- `ai-app` together with `pwa` passes its type check.
- Security: error messages, JSON output and quoted scripts can no longer carry line breaks or escape sequences from a
  project. `add` and `audit` finish on more files made to be slow, and `add` no longer waits for a pipe.
- Skills ask before they run the code of a project the user does not know.
- `add` brings back base files and packages that new files need, and names exports an older or changed file lacks.
- In a project of another origin, new files carry that project's name instead of `app`. Local Supabase stacks of two such
  projects no longer share one database.
- `website` refuses `tauri`: the result failed its own tests. `interactive-tool` with `tauri` passes them now.

## 0.1.0

First release: 21 skills, a module composer with presets and capabilities for Svelte 5 and SvelteKit 3, a static audit,
and the official Svelte MCP server.
