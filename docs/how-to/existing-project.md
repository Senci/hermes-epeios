# Extend an existing project

The last command installs packages and runs the project's code, so do this only in a project you trust. From a clean git
tree:

```sh
node <plugin>/skills/scaffold/scripts/epeios.mjs add charts table --dir . --dry-run
node <plugin>/skills/scaffold/scripts/epeios.mjs add charts table --dir .
bun install
```

`<plugin>` is `~/.hermes/plugins/epeios` after an installation through Hermes.

**The project was created by Epeios** (it has `epeios.json`). Files you did not touch are updated. For each file you
changed you get a diff to apply under `MERGE BY HAND`. Run the same command again to see which merges are still open.

**The project has another origin.** It must use SvelteKit 3 and `#lib` imports. You get the capability's own files, the
components and packages they import. Packages you already have keep their version. Changes to your own files, such as
`src/hooks.server.ts`, are printed as a diff under `MERGE BY HAND`. What the project lacks altogether, for example
Paraglide or the theme colours, is listed under `SET UP BY HAND`. A page is not written if you already have one at the
same address.

If the project is older, [modernize it first](modernize.md).
