# Project status

What is done, what is next, and what nobody has tested yet. Reasons for technical choices are in
[Design decisions](../explanation/decisions.md), released changes in the [changelog](../../CHANGELOG.md).

Last updated: 2026-12-24

## Milestones

| | Milestone | State |
|---|---|---|
| 1 | Generator, 10 presets, 12 capabilities, 21 skills | done |
| 2 | Independent review and a trial by an agent that knew only the skills | done, findings fixed |
| 3 | Audit of generator, templates, skills and documentation | done, findings fixed |
| 4 | Security audit of the plugin; defensive review of the generated apps | done, findings fixed |
| 5 | Public repository, first run of the GitHub checks, tag `v0.1.0` | done |
| 6 | [Website with documentation and component explorer](site-plan.md) | done |
| 7 | Second security audit, architecture audit, settings, comparison with other plugins | done, findings fixed; exceptions under known limits |
| 8 | Entry in the Hermes plugin catalog | [under review](https://github.com/NousResearch/hermes-agent/pull/175845) |

A milestone is done when its checks passed on the committed version, not when the code is written.

## Log

### 2026-12-24

- Built the composer, the presets and capabilities, the skills, the audit command and the tests.
- Review: no way around the sign-in. Two serious defects, both fixed: builds fetched code from a CDN, and `add` left
  foreign projects unable to compile.
- Trial: a calculator, an upgrade from SvelteKit 2 and a dashboard for another subject were finished with the skills
  alone. The upgrade order in `modernization` was wrong and is corrected.
- Audit: about 60 defects fixed. The plugin's own tests grew from 62 to 90.
- Security audit of the plugin: nothing critical. Fixed: a hostile project could forge output of the generator, small
  files could stall `audit`, some skills ran unpinned tools.
- Review of the generated apps: a visitor could end the server with one damaged session cookie, because the
  Supabase client fails in the background. Fixed, and tested with 16 kinds of damaged cookies. The planned audit
  from an attacker's view was not completed: the model provider refused it.
- Published. The first run of the GitHub checks passed: the plugin's tests on Linux, Windows and macOS, all 19 projects,
  the access rules on a real Supabase database, the Rust checks, and Hermes 1.0.8.
- Generated projects now run below a path such as `/some/path`, as GitHub Pages needs it. All 21 test projects pass, two
  of them below a path.
- Site: start page, documentation, component explorer, showcase and four live demos are built, with a workflow that
  publishes them.
- Site published and checked at its address: all 78 pages load, and languages, search, explorer, the four demos and the
  offline mode work. Lighthouse: 100 for accessibility and best practices on the seven pages measured, and 100 for speed
  on a computer. On a simulated slow phone, speed is 92 to 100 on most pages, but about 87 in the documentation and
  about 82 on component pages, which run the example as a second app. The planned 95 is missed there.
- Second security audit of plugin and website: 8 findings, none critical or high. Architecture audit: 7 findings. The
  serious ones were in `add`: it could leave a project with type errors without a word, and named every foreign project
  `app`, so that two of them could share one local database.
- Settings for languages and project folder, guides for settings and troubleshooting. An agent that knew only the texts
  tried them and found 13 mistakes, all fixed. The worst: browser tests ran against any server that was already on their
  port.
- Compared with 13 other plugin repositories. Adopted: a check that a changed plugin has a new version, checks against
  Hermes 1.0.8 and 1.1.0, a note after the installation, a bug form, updates for the workflows.

## Not tested yet

- The settings form in Hermes Desktop, and updates that a gateway installs by itself.
- The generated apps in a full penetration test (see the log).
- Generated projects on Windows and macOS. The generator itself is tested there.
- Sign-in against a real Supabase, hosted Supabase, real mail and OAuth. Only the access rules ran on a real one.
- The container image, a real AI provider, and Tauri builds for macOS and Windows.
- Browsers other than Chromium, screen readers, and installing the PWA on a device.
- The German texts, by a native speaker.

## Known limits

- Svelte 5.63 deprecates `use:`. The pinned versions do not warn yet. Raising them means replacing `use:enhance`.
- TypeScript stays below 6.1 until typescript-eslint supports newer versions.
- The AI endpoint has no rate limit of its own.
- `audit` takes about 6 seconds for an SQL file of 250 KB made to be slow. A tighter limit could hide real findings.
- The live demos are built without a lockfile. Only the minimum age of three days protects their indirect packages.
- Other sites can embed the website: GitHub Pages cannot send the header that forbids it.
