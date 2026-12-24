# Supabase in the browser

The generated app has no browser client. Session cookies are `httpOnly`, so a script injected into the page cannot read
the tokens. Realtime, presence and large direct uploads need one. Prefer these, in order:

1. **Signed upload URLs.** The server calls `createSignedUploadUrl`, the browser sends the file with `fetch` and
   `PUT`. No session needed.
2. **Server-sent events** from a `+server.ts` endpoint for simple live updates.
3. **A browser client.** Then the trade-off below applies.

For 1 and 3, add the project's `https://` origin to `connect-src` in `vite.config.ts`, and turn on `[storage]` or
`[realtime]` in `supabase/config.toml`: the generated file disables both.

## Adding a browser client

- In `src/env.ts` mark the URL and the publishable key `public: true`. Never the secret key.
- Remove `httpOnly` from the cookie options in `src/lib/server/supabase.ts`; the client must read them.
- Create it once with `createBrowserClient` from `@supabase/ssr`, only in the browser.
- Add the `wss://` origin to `connect-src` too.
- For database changes, add each table in a migration: `alter publication supabase_realtime add table public.notes;`
- Subscribe in `$effect` or `{@attach}` and remove the channel in the cleanup.

Consequences: any cross-site scripting bug can now steal sessions, and every table reachable with the publishable key is
exposed to whatever its policies allow. Run the pgTAP tests for each such table, and tell the user about the change.
