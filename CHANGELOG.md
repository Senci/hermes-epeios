# Changelog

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
