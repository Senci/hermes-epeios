begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

select is_empty(
  $$
    select oid::regclass from pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity
  $$,
  'every table in public has row level security enabled'
);

select is_empty(
  $$
    select oid::regclass from pg_class
    where relnamespace = 'public'::regnamespace and relkind = 'v'
      and not coalesce(reloptions::text[] && array['security_invoker=true', 'security_invoker=on'], false)
  $$,
  'every view in public runs with the rights of the caller (security_invoker)'
);

create table public.privilege_probe (id bigint generated always as identity);
create function public.privilege_probe() returns int language sql return 1;

select table_privs_are('public', 'privilege_probe', 'anon', '{}', 'anon gets nothing on a new table');
select table_privs_are(
  'public', 'privilege_probe', 'authenticated', '{}', 'authenticated gets nothing on a new table'
);
select ok(
  not has_function_privilege('anon', 'public.privilege_probe()', 'execute')
    and not has_function_privilege('authenticated', 'public.privilege_probe()', 'execute'),
  'API roles cannot execute a new function'
);

select * from finish();
rollback;
