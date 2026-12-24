# Website

The site at <https://senci.github.io/hermes-epeios/>, built with Epeios itself: preset `website` with the capability
`content`. The [plan](../docs/project/site-plan.md) says what belongs here and why.

```sh
bun install
bun run dev
bun run verify   # types, linting, unit tests, build, browser tests with axe
```

Set `CHROMIUM_PATH` to use an installed browser, and `E2E_PORT` for another port than 4173.

`bun run showcase` generates all nine apps, takes their pictures and builds the four live demos. It takes a few minutes and
needs to run only once: `dev` and `build` pick up the results. Without it, the showcase has no pictures and no demos.

`.github/workflows/site.yml` publishes from `main`. It sets `BASE_PATH` and `SITE_URL`.

## Where things come from

`generate.mjs` runs before every check and build. It writes `generated/`, which is never edited or committed:

| In `generated/`   | Made from                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------- |
| `lib/`            | the components in `factory/`, composed by the generator's own `compose()`                    |
| `app.css`         | the theme of the templates, changed so that a preview can be switched to light or dark       |
| `components.json` | props, source and origin of each component, read from its types                              |
| `docs/`           | `docs/` and the section "Documentation" of the main README, with frontmatter and links added |
| `messages/`       | the texts of the components                                                                  |

After a change in `factory/` or `docs/`, start `bun run dev` again.

## Add a component

A component in `factory/` without an entry fails the unit tests. It needs two things:

1. An entry in `src/explorer/interface.ts` or `src/explorer/blocks.ts`: names, drawing, controls, examples, notes.
2. A demo in `src/explorer/demos/<id>.svelte`, which receives the values of the controls.

The demo runs in a frame at `/preview/<id>` with the theme of a generated project. Replace a server there, not in the
component, and say so in `standIn`.

## Add a document

Put it in `docs/tutorial`, `docs/how-to`, `docs/reference` or `docs/explanation`, begin with a `# ` heading, and link it
from the README of that folder or the main README. The order of those links is the order in the menu.

## Font

Headings use Piazzolla, self-hosted in `src/fonts/` under the SIL Open Font License.
