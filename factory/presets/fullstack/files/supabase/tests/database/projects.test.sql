begin;
create extension if not exists pgtap with schema extensions;
-- The assertions also run as the API roles, which may not execute new functions by default.
-- Where they already may, PostgreSQL would warn about every single function.
set local client_min_messages = error;
grant execute on all functions in schema extensions to anon, authenticated;
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@example.com'),
  ('00000000-0000-4000-8000-00000000000b', 'b@example.com');
insert into public.projects (id, user_id, name) values
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-00000000000b', 'Project of B');

select table_privs_are('public', 'projects', 'anon', '{}', 'anon has no privileges');
select table_privs_are(
  'public', 'projects', 'authenticated', '{SELECT,INSERT,UPDATE,DELETE}',
  'authenticated has only the privileges the app needs'
);

-- User A
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}';

select lives_ok(
  $$insert into public.projects (name) values ('Project of A')$$,
  'A can create a project'
);
select results_eq(
  'select user_id, name from public.projects',
  $$values ('00000000-0000-4000-8000-00000000000a'::uuid, 'Project of A')$$,
  'A sees the own project, owned by A, and not the one of B'
);
select throws_ok(
  $$
    insert into public.projects (user_id, name)
    values ('00000000-0000-4000-8000-00000000000b', 'Forged')
  $$,
  '42501', 'new row violates row-level security policy for table "projects"',
  'A cannot create a project for B'
);
select throws_ok(
  $$update public.projects set user_id = '00000000-0000-4000-8000-00000000000b'$$,
  '42501', 'new row violates row-level security policy for table "projects"',
  'A cannot give a project to B'
);
select throws_ok(
  $$insert into public.projects (name) values (repeat('x', 81))$$,
  '23514', null, 'a name has at most 80 characters'
);
-- Without a condition on purpose: a filter would also apply the select policy and hide a gap in these two.
select lives_ok(
  $$update public.projects set name = 'Changed by A'$$,
  'A can change every project within reach'
);
select results_eq(
  'select name from public.projects',
  $$values ('Changed by A')$$,
  'the own project has changed'
);
select lives_ok('delete from public.projects', 'A can delete every project within reach');
select is_empty('select id from public.projects', 'the own project is gone');

-- Signed out
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok(
  'select * from public.projects',
  '42501', 'permission denied for table projects',
  'anon cannot read projects'
);
select throws_ok(
  $$insert into public.projects (name) values ('Anonymous')$$,
  '42501', 'permission denied for table projects',
  'anon cannot create projects'
);

reset role;
select results_eq(
  'select name from public.projects',
  $$values ('Project of B')$$,
  'A could neither change nor delete the project of B'
);

select * from finish();
rollback;
