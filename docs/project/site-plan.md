# Plan: website

A static site at <https://senci.github.io/hermes-epeios/> that shows what Epeios builds, documents it, and lets people
try its components. State: published. Progress is recorded in the [project status](README.md).

## Decisions

- **Built with Epeios itself**, from the preset `website` with the capability `content`, in `site/`. If the generator
  cannot produce this site well, that is a defect of the generator.
- **Fully static.** GitHub Pages serves files; there is no backend, no analytics and no external request.
- **A small explorer of our own instead of Storybook.** It needs routes, controls and a props table, all of which
  SvelteKit already offers. Storybook would add a second build and a large dependency tree.
- **One source for everything.** The explorer imports the components from `factory/`, and the documentation pages come
  from `docs/`. Nothing is copied by hand, so nothing can drift.
- **Generated files are not committed.** Everybody who installs the plugin downloads this repository. Screenshots and
  demos are therefore made in the workflow.
- **English first.** Documentation is in English only. The interface and the start page also come in German.

## Contents

| Part | Content |
|---|---|
| Start page | what Epeios is, how to install it, the nine scenarios |
| Showcase | one page per preset: screenshots in light and dark, contents, the command that creates it |
| Live demos | the presets that need no server: `website`, `knowledge-base`, `interactive-tool`, `pwa-app` |
| Documentation | tutorial, how-to guides, reference, explanation, with search |
| Components | the explorer, see below |

`fullstack`, `dashboard` and `ai-app` need a server, `desktop-app` and `hermes-desktop-app` a desktop. They are shown with
screenshots and say why there is no live demo.

### Component explorer

17 entries:

- **Interface:** alert, badge, button, card, input, label, table, textarea
- **Building blocks:** area chart, chat, colour field, data table, documentation search, flow canvas, form field, SEO
  tags, update prompt

Each page has examples, controls for the properties, a width switch, light and dark, the props table, the source, the
accessibility behaviour, and the capability that brings the component. The state of the controls is in the URL, so an
example can be shared. Components that need a server get a stand-in in the browser; the page says so.

## Steps

| | Step | Done when | State |
|---|---|---|---|
| 1 | Base path support in the templates | a generated project works under `/some/path`: links, languages, 404, sitemap, search, service worker; a new `verify-apps` case proves it | done |
| 2 | Site skeleton | `site/` builds, the documents from `docs/` appear with working links and search | done |
| 3 | Component explorer | all 17 entries have examples, controls and props; a test fails if a component in `factory/` has no entry or its props table is outdated | done |
| 4 | Showcase and demos | all presets have pages; the four demos run under their own path | done |
| 5 | Deployment | a workflow with pinned actions and the least permissions publishes from `main`; pull requests only build | done |
| 6 | Audit | axe finds nothing on any page in light and dark, keyboard and 320 pixels are checked, links are complete, Lighthouse is at least 95 in each category, and the published address was opened | done, except speed on slow phones |

## Not part of this

- A backend, accounts, comments or tracking
- Sending code from the explorer anywhere, or editing code in the browser
- Documentation for several versions, before there is a second one
- Publishing the components as a package. Projects own their copies; that is the point of shadcn-svelte.
