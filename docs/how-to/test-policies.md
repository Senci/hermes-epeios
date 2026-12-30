# Test Supabase policies

The browser tests of a generated project use a stand-in for Supabase, so they run anywhere. The stand-in knows nothing
about row level security. The pgTAP tests in `supabase/tests/database/` check that, against a real database:

```sh
bun run db:start   # needs Docker or a compatible engine
bun run db:test
bun run db:stop
```

The local database has a publicly known password. `db:start` publishes it on 127.0.0.1 only, through a Docker network of
its own. If you started the stack before version 0.2.1, run `bun run db:stop` once and start it again, and add the new
`db:*` scripts to `package.json`.

Without Docker on your machine, let the project's GitHub workflow do it: it starts the database and runs the same tests.
