create table if not exists public.review_snapshots (
 id uuid primary key, app text not null, cipher text not null, hash text not null,
 created_at timestamptz not null default now()
);
alter table public.review_snapshots enable row level security;
revoke all on public.review_snapshots from anon, authenticated;
grant select,insert,delete on public.review_snapshots to service_role;
