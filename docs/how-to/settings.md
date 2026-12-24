# Change the settings

Epeios works without any settings. They only save you from repeating yourself.

| Setting | Meaning | Default |
|---|---|---|
| `locales` | languages of new projects, separated by commas; the first one is the base language | `en,de` |
| `projects_dir` | absolute path of the folder for new projects; `~` stands for your home folder | empty: the folder Hermes is working in |

What you ask for in a conversation wins over a setting. Existing projects never change.

## In Hermes Desktop

Open the settings, then Plugins, then Epeios.

## In a terminal

```sh
hermes plugins config epeios
```

This opens an editor. Without a terminal, for example in a script, it prints the current values. To set one directly:

```sh
hermes config set plugins.entries.epeios.settings.locales de,en
hermes config set plugins.entries.epeios.settings.projects_dir "$HOME/dev"
```

To go back to the default:

```sh
hermes config unset plugins.entries.epeios.settings.locales
```

## Good to know

- Hermes stores the values in its `config.yaml`. Epeios has no secrets, so none of them belong there.
- The skills read them when they create a project. The generator itself does not: if you run it by hand, pass `--locales`
  and the directory.
- Hermes does not check the values when you set them. Epeios does when it creates a project, and names a wrong one.
- Write languages as tags such as `de`, `fr` or `pt-BR`. For Norwegian use `nb`: Hermes stores `no` alone as `false`.
- Languages other than English and German start with English texts, which Hermes translates or you do.
- If Hermes runs its commands in a container, the skills may not reach the settings and use the defaults. Name the
  languages and the folder in your request then.
