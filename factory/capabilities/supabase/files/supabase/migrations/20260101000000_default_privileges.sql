-- Nothing in `public` is reachable through the API until a migration grants it.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated;

-- PostgreSQL lets everyone execute new functions. That default can only be revoked for all schemas at once.
alter default privileges for role postgres
  revoke execute on functions from public;
