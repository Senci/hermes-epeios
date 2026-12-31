# Getting started

You will build a small dashboard, look at it, and change it. It takes about ten minutes. You need Hermes Agent 1.0.8 or
newer, Node.js 22.17 or newer, and Bun.

## 1. Install the plugin

```sh
hermes plugins install Senci/hermes-epeios --enable
```

Start a new Hermes session. Ask "Which epeios skills do you have?" and you should get 21 names.

## 2. Ask for an app

> Use epeios to build a dashboard for my bookshop in ~/dev/bookshop. Sample data is fine for now.

Hermes loads the skill `epeios:dashboard` and runs the generator. It writes the project, installs the packages and runs
`bun run verify`: types, linting, tests in a real browser, and the build.

If the tests complain about a missing browser, run `bun run playwright install chromium` in the project.

## 3. Look at it

```sh
cd ~/dev/bookshop
bun run dev
```

Open `http://localhost:5173`. Switch the language at the top right. Make the window narrow. Sort the table with the
keyboard.

## 4. Make it yours

> Replace the sample metrics with revenue per genre. Show the best-selling genre as a key figure.

The numbers come from one file, `src/lib/server/metrics.ts`. Hermes changes that, the page and the texts in `messages/`,
then runs the checks again.

## 5. Add a capability

> Add sign-in, so that only my staff can see it.

This adds Supabase and the sign-in pages. The dashboard is already in the protected part of the app. Files you changed in
the meantime are not overwritten: Hermes merges those by hand.

## Next

- [Extend a project that Epeios did not create](../how-to/existing-project.md)
- [All presets and capabilities](../reference/README.md)
