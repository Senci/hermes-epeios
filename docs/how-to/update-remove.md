# Update or remove the plugin

```sh
hermes plugins update epeios    # newest version
hermes plugins disable epeios   # keep it, but hide its skills and stop the Svelte MCP server
hermes plugins remove epeios    # delete it
```

Start a new session afterwards. If a Hermes gateway is running, restart it as the command output says.

Generated projects do not depend on the plugin. An update does not change them either.
After an update, `add` compares with the new templates, so it may report files as changed that you never touched. Merge
those by hand.
