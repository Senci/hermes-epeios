# An app below a path

For an address such as `https://example.org/some/path/`. The path is part of the build:

```sh
BASE_PATH=/some/path SITE_URL=https://example.org bun run build
```

`BASE_PATH` starts with a slash and does not end with one. `SITE_URL` is the origin alone. Test the same way:
`BASE_PATH=/some/path bun run verify`. Tauri projects have no base path.

## Static files

Publish the contents of `build/` at that path. The host must

- answer `/some/path/de` with `de.html`,
- answer unknown addresses below the path with `404.html` and status 404.

Search engines read `robots.txt` only at the root of a host. Below a path, submit `sitemap.xml` to them yourself.

## GitHub Pages

A project site lives at `https://<user>.github.io/<repository>/`, and Pages serves files as described above. In a
workflow, `actions/configure-pages` returns both values:

```yaml
- id: pages
  uses: actions/configure-pages@<commit>
- run: bun run build
  env:
    BASE_PATH: ${{ steps.pages.outputs.base_path }}
    SITE_URL: ${{ steps.pages.outputs.origin }}
```

Upload `build/` with `actions/upload-pages-artifact`. If Pages publishes a branch instead, add an empty
`static/.nojekyll`: Jekyll drops `_app`, and with it all scripts and styles. With a domain of its own the path is empty,
and so is `base_path`.

All project sites of a user share one origin, and therefore cookies, `localStorage` and IndexedDB. Give databases
different names. The service worker keeps the caches of different paths apart.

Pages cannot send the headers listed in `self-hosting.md`.

## Node server

- The proxy passes the full path on, without removing the prefix. `ORIGIN` stays the origin alone.
- The health check is `/some/path/healthz`. The image takes the path as `docker build --build-arg BASE_PATH=/some/path`.
- Supabase: the site URL is `https://example.org/some/path`, because the links in emails begin with it.
