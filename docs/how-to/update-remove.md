# Update or remove the plugin

```sh
hermes plugins update epeios    # newest version
hermes plugins disable epeios   # keep it, but hide its skills and stop the Svelte MCP server
hermes plugins remove epeios    # delete it
```

`remove` also deletes your [settings](settings.md).

An installation follows the `main` branch. While a Hermes gateway runs, it installs updates by itself; `hermes plugins
auto-update off` stops that for all plugins. To stay on one version, install the full commit SHA of a release:

```sh
hermes plugins install Senci/hermes-epeios --enable --force --ref <40-character SHA>
```

`update` then leaves the plugin alone. To follow `main` again, remove the plugin and install it once more. That deletes
your settings.

Start a new session afterwards. If a Hermes gateway is running, restart it as the command output says.

Generated projects do not depend on the plugin. An update does not change them either.
After an update, `add` compares with the new templates, so it may report files as changed that you never touched, and
functions that new files need from your older ones. Merge those by hand.
