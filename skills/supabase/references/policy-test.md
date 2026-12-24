# Test a policy with pgTAP

Save as `supabase/tests/database/notes.test.sql`. It tests the `notes` table from the skill.

```sql
begin;
create extension if not exists pgtap with schema extensions;
-- New functions are closed to the API roles, and the assertions run as those roles.
set local client_min_messages = error;
grant execute on all functions in schema extensions to anon, authenticated;
select plan(5);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@example.com'),
  ('00000000-0000-4000-8000-00000000000b', 'b@example.com');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
select lives_ok($$insert into public.notes (body) values ('Note of A')$$, 'A can create a note');
select results_eq('select body from public.notes', $$values ('Note of A')$$, 'A sees the own note');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-00000000000b", "role": "authenticated"}';
select is_empty('select id from public.notes', 'B does not see the note of A');
select throws_ok(
  $$insert into public.notes (user_id, body) values ('00000000-0000-4000-8000-00000000000a', 'Forged')$$,
  '42501', null, 'B cannot create a note for A'
);

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select throws_ok('select id from public.notes', '42501', null, 'anon cannot read notes');

select * from finish();
rollback;
```

An update or delete that a policy blocks raises no error. Run it as B, then check as A that the row is unchanged.
