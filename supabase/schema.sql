create table if not exists public.todo_lists (
  code_hash text primary key,
  revision integer not null default 1,
  categories jsonb not null
);
alter table public.todo_lists enable row level security;
revoke all on public.todo_lists from public, anon, authenticated;
grant select, insert, update on public.todo_lists to service_role;
