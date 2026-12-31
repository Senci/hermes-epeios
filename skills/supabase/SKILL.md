---
name: supabase
description: "Design Postgres schemas, policies and tests in Supabase."
license: MIT
metadata:
  author: Senad Ličina
  kind: engineering
---

# Supabase

Schema, row level security and typed access for a SvelteKit app. The database decides who sees what.

## When to use

- Tables, policies, functions or queries are added or changed.
- The app has no Supabase yet: `node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" add supabase --dir <project>`, or `add auth` for sign-in too.

## Procedure

Installing, building and testing run the project's code. An existing project is no permission for that: if the user
did not write or already run it, ask before the first command, or use a container without credentials.

1. For each table answer: who may select, insert, update, delete? If you cannot, ask.
2. `bunx supabase@<version> migration new <name>`, with the version from the `db:*` scripts, and write the SQL. Follow
   the pattern below.
3. Write the pgTAP test: the owner can, another user cannot, an anonymous visitor cannot. Start from
   `references/policy-test.md`; without its `grant execute` line every assertion under an API role fails.
4. `bun run db:start` once, then `bun run db:reset && bun run db:test && bun run db:types`. Done when the tests pass and
   the types are committed. `db:reset` deletes all local data: ask first if the database holds more than seeds.
5. Query with `event.locals.supabase` in `load`, actions or endpoints. Handle `error` on every call.

```sql
create table public.notes (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index notes_user_id_idx on public.notes (user_id);
alter table public.notes enable row level security;
grant select, insert, delete on public.notes to authenticated;

create policy "Owners read" on public.notes for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Owners insert" on public.notes for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Owners delete" on public.notes for delete to authenticated
  using ((select auth.uid()) = user_id);
```

## Rules

- New tables start without privileges: grant what is needed, per operation. An update policy needs `using` and
  `with check`.
- Wrap `auth.uid()` in `(select ...)`, so Postgres evaluates it once per query. Index the columns policies use.
- `security definer` functions live in a private schema with `set search_path = ''` and check the caller themselves.
- Never edit a migration that was deployed. Add a new one, and make destructive steps a separate release.
- The secret key bypasses every policy. Keep it out of the app; use it only in isolated server jobs.

## Pitfalls

- A query blocked by a policy returns no rows, not an error.
- Views bypass policies unless created with `security_invoker = true`.
- CLI commands act on the local database. The hosted one needs `--remote`: `supabase db push --remote`.
  Show the user its `--dry-run` and get approval first.
- `db:start` needs Docker or a compatible engine. Without one, say that the policies were not tested.
- Realtime and direct uploads need a browser client. Read `references/browser-client.md` first; it weakens cookie
  safety.
