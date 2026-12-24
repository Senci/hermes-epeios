create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);

create index projects_user_id_idx on public.projects (user_id);

alter table public.projects enable row level security;

-- `(select auth.uid())` is evaluated once per query instead of once per row.
create policy "Users read their own projects" on public.projects
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users create their own projects" on public.projects
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users change their own projects" on public.projects
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users delete their own projects" on public.projects
  for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.projects to authenticated;
