# Extend an existing project

From a clean git tree:

```sh
node <plugin>/skills/scaffold/scripts/epeios.mjs add charts table --dir . --dry-run
node <plugin>/skills/scaffold/scripts/epeios.mjs add charts table --dir .
bun install
```

`<plugin>` is `~/.hermes/plugins/epeios` after an installation through Hermes.

**The project was created by Epeios** (it has `epeios.json`). Files you did not touch are updated. For each file you
changed you get the lines to add under `MERGE BY HAND`.

**The project has another origin.** It must use SvelteKit 3 and `#lib` imports. You get the capability's own files, the
components they need and the dependencies. Packages you already have keep their version. Everything that belongs into
existing files, such as `src/hooks.server.ts`, is listed for you.

If the project is older, [modernize it first](modernize.md).
