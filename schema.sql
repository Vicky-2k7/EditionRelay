create table public.review_snapshots (
 id uuid primary key, app text not null check (length(app) between 3 and 40),
 cipher text not null check (length(cipher) between 38 and 180000),
 hash text not null check(length(hash)=64), created_at timestamptz default now() not null
);
alter table public.review_snapshots enable row level security;
revoke all on public.review_snapshots from public,anon,authenticated;
grant select,insert,delete on public.review_snapshots to anon;
create policy snapshot_gate on public.review_snapshots for all to anon using (
 (select encode(sha256(convert_to(current_setting('request.headers',true)::json->>'x-workspace-key','UTF8')),'hex'))='YOUR_SERVER_SECRET_SHA256'
 and hash=(select encode(sha256(convert_to(current_setting('request.headers',true)::json->>'x-snapshot-token','UTF8')),'hex'))
);
