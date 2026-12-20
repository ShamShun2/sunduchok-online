create table if not exists public.rooms (
  code text primary key,
  state jsonb not null,
  version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists rooms_updated_at_idx on public.rooms (updated_at);
alter table public.rooms enable row level security;
revoke all on public.rooms from anon, authenticated;
