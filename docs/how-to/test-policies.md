# Test Supabase policies

The browser tests of a generated project use a stand-in for Supabase, so they run anywhere. The stand-in knows nothing
about row level security. The pgTAP tests in `supabase/tests/database/` check that, against a real database:

```sh
bun run db:start   # needs Docker or a compatible engine
bun run db:test
```

Without Docker on your machine, let the project's GitHub workflow do it: it starts the database and runs the same tests.
