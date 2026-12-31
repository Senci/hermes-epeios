# Upgrade an old Svelte app

```sh
node <plugin>/skills/scaffold/scripts/epeios.mjs inspect .
node <plugin>/skills/scaffold/scripts/epeios.mjs audit . --topic modernization
```

`<plugin>` is `~/.hermes/plugins/epeios` after an installation through Hermes. The first command shows the versions in
use, the second lists legacy code with file and line. Then ask Hermes:

> Use epeios:modernization to upgrade this app step by step. One commit per step.

The skill uses the official migrations of the Svelte team and keeps the app working between steps. Without tests, it
adds browser tests for the main journeys first. Hermes asks before it runs a project you did not write or run before.
