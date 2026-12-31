---
name: deployment
description: "Ship a Svelte app safely and prove that it runs."
license: MIT
metadata:
  author: Senad Ličina
  kind: engineering
---

# Deployment

From a green commit to a running, observable app, with a way back.

## When to use

- First deployment, a new target, or a release that needs care.

## Before

1. Ask where it should run if that is not clear. Prefer what the user already operates.
2. Installing, building and testing run the project's code. An existing project is no permission for that: if the user
   did not write or already run it, ask before the first command, or use a container without credentials.
3. `bun install --frozen-lockfile && bun run verify` on a clean checkout.
4. List the variables from `src/env.ts` and where each value comes from. The app refuses to start if one is invalid.
5. Get explicit approval before anything that costs money, changes DNS or touches production data.

## Targets

| Target | How |
| --- | --- |
| Container, own server | node adapter, bundled `Dockerfile`, port 3000, health check `/healthz` |
| Static host, CDN | static adapter, upload `build/`, serve `404.html` for unknown paths |
| GitHub Pages, any address with a path | build with `BASE_PATH=/some/path`, see `references/sub-path.md` |
| Vercel, Netlify, Cloudflare | `bunx sv@1.10.0 add sveltekit-adapter="adapter:vercel"` (or `netlify`, `cloudflare`), `bun install`, provider's guide |
| Desktop | `bun run desktop:build` on each operating system |

For the node adapter set `ORIGIN=https://example.org`. Without it the app assumes `https` and the `Host` header, so
forms fail over plain HTTP or behind a proxy that changes the host. Trust `ADDRESS_HEADER` or `PROTOCOL_HEADER` only if
the proxy always overwrites them. See `references/self-hosting.md` for headers, containers and Supabase.

## Order of a release

1. Back up the database. Apply migrations that the old version tolerates.
2. Deploy one immutable version, tagged with the commit.
3. Prove it: `/healthz`, the main journey in a browser, response headers, logs.
4. Remove old columns in a later release.

Done when the public address serves the new version, step 3 is on record, and you know how to roll back.

## Pitfalls

- "Cross-site POST form submissions are forbidden" means that `ORIGIN` does not match the address in the
  browser. With the `seo` capability, `SITE_URL` at build time takes precedence over `ORIGIN`.
- Never bake secrets into an image or a build argument.
- Do not put pages of signed-in users behind a shared cache.
- A static host ignores `hooks.server.ts`; set the security headers in its own configuration.
- HSTS is hard to undo. Add it at the proxy once HTTPS is stable.
