-- The doors of the party rooms: how friends find each other by four letters. Written 1 Jan 2027.
-- See supabase/SQL_CHANGES.md for what this does, how to apply it, and how to take it back.
--
-- A room is played over a Realtime channel (src/games/party/wire.ts), and nothing that is said in one is kept anywhere. All
-- that is kept here is which letters lead to which channel, for as long as an evening lasts. The channel has a long name
-- made by chance, and the letters are only the way to hear it: open_party() gives one to whoever opens a room, and
-- find_party() tells it to whoever comes with the right letters.
-- Nothing that is there already is changed. Safe to run more than once.

-- 1. Which letters lead where ----------------------------------------------------------------------------------------------
-- One row for each room that is open. A person has one room at a time: opening another takes the last one's place. Nobody
-- reads this through the app: row level security is on with no policy, and there are no grants.

create schema if not exists private;

create table if not exists private.party_room_codes (
  -- the same letters as CODE_LETTERS in src/games/party/messages.ts
  code text primary key check (code ~ '^[BCDFGHJKLMNPRSTWXZ]{4}$'),
  channel text not null unique default 'party:' || gen_random_uuid(),
  host uuid not null unique references auth.users (id) on delete cascade,
  opened_at timestamptz not null default now()
);
create index if not exists party_room_codes_opened_idx on private.party_room_codes (opened_at);
alter table private.party_room_codes enable row level security;
revoke all on private.party_room_codes from public, anon, authenticated, service_role;

-- 2. Opening a room, and finding one ---------------------------------------------------------------------------------------

/*
  Opens a room under these letters, and returns the name of its channel. Null when another room has them (the phone then
  draws others), and when somebody has opened more rooms in an hour than anybody plays in.
  A room is there for twelve hours. The phones close it long before that: this is for the ones that never said goodbye.
*/
create or replace function public.open_party(p_code text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  mine text;
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;
  if p_code is null or p_code !~ '^[BCDFGHJKLMNPRSTWXZ]{4}$' then
    return null;
  end if;
  -- one call at a time for each person, so that two in the same moment cannot both slip in under the limit
  perform pg_advisory_xact_lock(hashtextextended('party ' || me::text, 0));
  delete from private.rate_events e where e.user_id = me and e.kind in ('room', 'room_miss') and e.at < now() - interval '1 day';
  if (select count(*) from private.rate_events e where e.user_id = me and e.kind = 'room' and e.at > now() - interval '1 hour') >= 20 then
    return null;
  end if;
  insert into private.rate_events (user_id, kind) values (me, 'room');

  delete from private.party_room_codes r where r.host = me;
  -- (old ones that somebody else is clearing away at this moment are left to them)
  delete from private.party_room_codes r where r.code in (
    select o.code from private.party_room_codes o where o.opened_at < now() - interval '12 hours' for update skip locked);
  insert into private.party_room_codes (code, host) values (p_code, me) on conflict do nothing returning channel into mine;
  return mine;
end;
$$;

/*
  The name of the channel behind these letters, or null when no room has them. Wrong letters are counted: after thirty in
  an hour the answer is null whatever somebody asks for, until the hour has gone by.
*/
create or replace function public.find_party(p_code text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  found_one text;
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;
  if p_code is null or p_code !~ '^[BCDFGHJKLMNPRSTWXZ]{4}$' then
    return null;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('party ' || me::text, 0));
  -- (This stays in front of the look below. Besides clearing up it makes sure that the call is one that can write, and so
  -- that wrong letters are counted.)
  delete from private.rate_events e where e.user_id = me and e.kind in ('room', 'room_miss') and e.at < now() - interval '1 day';
  if (select count(*) from private.rate_events e where e.user_id = me and e.kind = 'room_miss' and e.at > now() - interval '1 hour') >= 30 then
    return null;
  end if;
  select r.channel into found_one from private.party_room_codes r where r.code = p_code and r.opened_at > now() - interval '12 hours';
  if found_one is null then
    insert into private.rate_events (user_id, kind) values (me, 'room_miss');
  end if;
  return found_one;
end;
$$;

-- 3. Who may listen and speak on a channel ---------------------------------------------------------------------------------
-- Realtime asks these two rules when somebody joins a private channel. It has to be a room that is open, and broadcasts only.
-- (The app's own role cannot look into the table, so the rules ask this. Whoever calls it has to know the long name already,
-- and hears no more than that the room is there.)

create or replace function public.party_is_open(p_channel text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.party_room_codes r where r.channel = p_channel and r.opened_at > now() - interval '12 hours')
$$;

do $$
declare f text;
begin
  foreach f in array array['public.open_party(text)', 'public.find_party(text)', 'public.party_is_open(text)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end$$;

drop policy if exists "listen in an open party room" on realtime.messages;
create policy "listen in an open party room"
  on realtime.messages for select
  to authenticated
  using (extension = 'broadcast' and public.party_is_open((select realtime.topic())));

drop policy if exists "speak in an open party room" on realtime.messages;
create policy "speak in an open party room"
  on realtime.messages for insert
  to authenticated
  with check (extension = 'broadcast' and public.party_is_open((select realtime.topic())));
