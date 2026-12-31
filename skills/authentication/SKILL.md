---
name: authentication
description: "Add sign-in, sessions and access control to SvelteKit."
license: MIT
metadata:
  author: Senad Ličina
  kind: engineering
---

# Authentication

Email and password sign-in with Supabase Auth, sessions in `httpOnly` cookies, and routes that are closed by default.

## When to use

- An app needs accounts, protected pages, roles or another sign-in method.

## Procedure

Installing, building and testing run the project's code. An existing project is no permission for that: if the user
did not write or already run it, ask before the first command, or use a container without credentials.

1. If the project has none: `node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" add auth --dir <project>`. It brings the `supabase` capability along.
2. Put protected pages into the route group `src/routes/(app)/`. The hook redirects anonymous visitors.
3. Protect endpoints outside the group yourself: `if (!locals.claims) error(401)`.
4. Express permissions as database policies (skill `supabase`). Checks in SvelteKit are for navigation and messages.
5. Test: anonymous, wrong password, right password, sign-out, and another user's record by URL. Done when all behave and
   `bun run verify` passes.

## Rules

- Decide with `getClaims()`, which verifies the token. `getSession()` only reads the cookie; never trust it on the
  server. `getUser()` asks the auth server and also notices deleted or banned users: use it before critical actions.
- Do not reveal whether an address has an account: same message, same status.
- Redirect after sign-in only to paths inside the app. Use `safeNext` from `src/lib/server/safe-next.ts`.
- Roles belong in `app_metadata` or a table. Users can edit `user_metadata`.
- Sign-out is a `POST`. A link can be preloaded, or triggered by another site.

## More methods

- **OAuth:** an action calls `signInWithOAuth` with `redirectTo` set to a callback route, then
  `redirect(303, data.url, { external: true })`; without `external` SvelteKit 3 throws. The callback is a `+server.ts`
  outside `(app)` that calls `exchangeCodeForSession(code)`. Add the origins of Supabase and the provider to
  `form-action` in `vite.config.ts`, or Chrome blocks the redirect of a form without `use:enhance`. Add the provider to
  `supabase/config.toml` and to the hosted project.
- **Magic link:** `signInWithOtp`, plus an `[auth.email.template.magic_link]` like the confirmation template. The
  existing confirm route handles its link. A typed code needs its own form and
  `verifyOtp({ email, token, type: 'email' })`.
- **Second factor:** `supabase.auth.mfa`; require `aal2` in the claims and in the policies.

## Pitfalls

- The mail templates must link to the confirm route with `token_hash`. In the hosted project, copy them to the
  dashboard, or change `site_url` in `supabase/config.toml` and run `supabase config push`, which sends every
  setting the file declares.
- Pages of signed-in users must not reach a shared cache. The hook marks them `private, no-store`; keep that.
- The Supabase client works in the background, where an error ends a Node.js server: one damaged session cookie is
  enough. `src/lib/server/supabase.ts` handles that; add the same `unhandledRejection` handler to foreign projects.
- Rate limits, leaked-password protection and an own mail server are settings of the hosted project. List them for the
  user before launch.
