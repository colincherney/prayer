-- Security pass, part 2 (2026-12-08).

-- 1. Posting limits per person. The posting functions call take_rate_limit before they pay for moderation, so one
--    account (a guest included) cannot flood the wall or run up the moderation bill. Attempts count, not just posts
--    that got through. Limits are far above normal use: change them in the values list below.
create table if not exists private.rate_events (
  user_id uuid not null,
  kind text not null,
  at timestamptz not null default now()
);
create index if not exists rate_events_user_kind_at on private.rate_events (user_id, kind, at desc);
alter table private.rate_events enable row level security;

create or replace function public.take_rate_limit(p_kind text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  per_hour int;
  per_day int;
  in_hour int;
  in_day int;
begin
  if me is null then return false; end if;
  select x.h, x.d into per_hour, per_day
    from (values ('prayer', 10, 30), ('note', 60, 200), ('update', 15, 40), ('pair', 10, 30), ('group', 5, 10)) as x(k, h, d)
   where x.k = p_kind;
  if per_hour is null then return false; end if;
  select count(*) filter (where e.at > now() - interval '1 hour'), count(*) into in_hour, in_day
    from private.rate_events e
   where e.user_id = me and e.kind = p_kind and e.at > now() - interval '1 day';
  if in_hour >= per_hour or in_day >= per_day then return false; end if;
  insert into private.rate_events (user_id, kind) values (me, p_kind);
  delete from private.rate_events e where e.user_id = me and e.at < now() - interval '2 days';
  return true;
end;
$$;
revoke all on function public.take_rate_limit(text) from public, anon;
grant execute on function public.take_rate_limit(text) to authenticated;

-- 2. Signed-out callers have no use for these helpers.
revoke execute on function public.is_hidden_author(uuid) from public, anon;
grant execute on function public.is_hidden_author(uuid) to authenticated, service_role;
revoke execute on function public.generate_invite_code() from public, anon;
grant execute on function public.generate_invite_code() to authenticated, service_role;

-- 3. The old image bucket is public, so its files load by URL without this policy. All the policy added was letting
--    anyone list every file in it.
drop policy if exists "Public read-only access" on storage.objects;

-- 4. The app never uses the GraphQL API. Removing it takes away a second way into the same tables.
drop extension if exists pg_graphql;
