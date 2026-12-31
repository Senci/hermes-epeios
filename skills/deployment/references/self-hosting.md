# Self-hosting

## Container

```sh
docker build -t registry.example.org/app:$(git rev-parse --short HEAD) .
docker run --rm --read-only --cap-drop ALL --security-opt no-new-privileges --env-file production.env \
  -p 127.0.0.1:3000:3000 <image>
```

This publishes the port to a reverse proxy on the same host. `-p 3000:3000` would open it to the whole network, without TLS.

The image runs as the user `node`. In Kubernetes set `runAsNonRoot` with `runAsUser: 1000` (it cannot check a user name),
`readOnlyRootFilesystem` and resource limits, and use `/healthz` for readiness and liveness. On `SIGTERM` the node adapter finishes open requests; keep the grace period above
`SHUTDOWN_TIMEOUT` (30 seconds by default).

With the `seo` capability, `SITE_URL` must reach the build stage, or prerendered pages name a placeholder address:
`ARG SITE_URL` before `bun run build` in the `Dockerfile`, and `docker build --build-arg SITE_URL=https://example.org`.

`BODY_SIZE_LIMIT` is 512 KB by default. Raise it only for routes that need it, in the proxy as well.

## Headers for static hosting

SvelteKit writes the content security policy into prerendered pages, but a `<meta>` tag cannot carry `frame-ancestors`.
Send these from the server:

```text
Content-Security-Policy: frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), geolocation=(), microphone=()
```

Cache `/_app/immutable/*` for a year with `immutable`. Everything else, and the service worker above all, needs
`no-cache`.

## Supabase

- Hosted: `supabase link`, `supabase db push --remote --dry-run`, then the same without `--dry-run`. Without `--remote`,
  version 3 of the CLI changes the local database. Use the version pinned in `package.json`.
- Set the site URL and the redirect addresses, copy the mail templates, and use your own mail server.
- Self-hosted: replace every default key and password, do not expose Studio or Postgres, and test restoring a backup.
