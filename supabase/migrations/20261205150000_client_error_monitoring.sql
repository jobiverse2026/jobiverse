create table if not exists public.client_error_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  message text not null,
  path text not null,
  source text,
  line_number integer,
  column_number integer,
  stack text,
  user_agent text,
  created_at timestamptz not null default now()
);
alter table public.client_error_events enable row level security;
revoke all on table public.client_error_events from anon, authenticated;
create index if not exists client_error_events_created_at_idx on public.client_error_events(created_at desc);
create index if not exists client_error_events_path_idx on public.client_error_events(path, created_at desc);
