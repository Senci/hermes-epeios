# Update or remove the plugin

```sh
hermes plugins update epeios
hermes plugins disable epeios
hermes plugins remove epeios
```

Generated projects do not depend on the plugin. An update does not change them either. After an update, `add` compares
with the new templates, so it may report files as changed that you never touched. Merge those by hand.
