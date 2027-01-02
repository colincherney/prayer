-- Daily limits, sizes, and a quicker look at the time zone.
-- What it is for, and how to look at it and take it back: supabase/SQL_CHANGES.md

-- Run it as one piece. If it says "could not obtain lock", a table was busy and nothing at all was changed: run it again.

-- ============ 1. The time zone names, kept in a small table ============
-- pg_timezone_names opens every zone file on the disk each time it is read, and it was read for every prayer in an event.
-- (After an upgrade of Postgres, or in a copy made without its rows, fill it again with the insert below. Whoever has a time
-- zone that is not in it is on New York time.)
create table if not exists private.tz_names (name text primary key);
alter table private.tz_names enable row level security;
revoke all on private.tz_names from public, anon, authenticated;
insert into private.tz_names select distinct name from pg_catalog.pg_timezone_names on conflict do nothing;

create or replace function private.safe_tz(p text) returns text language sql stable set search_path to '' as $$
  select coalesce((select t.name from private.tz_names t where t.name = p), 'America/New_York');
$$;

-- ============ 2. How much one person can add in a day: far above what anybody does by hand ============
-- (For one account. At the limit a new colour for an old highlight has to wait as well: the app saves it as an insert.)
create or replace function private.daily_limit() returns trigger language plpgsql security definer set search_path to pg_catalog, pg_temp as $$
declare
  me uuid := auth.uid();
  n int;
begin
  if me is null then return new; end if;                            -- the scheduled jobs and the server's own functions
  if new.user_id is distinct from me then return new; end if;       -- (row security refuses it)
  if tg_op = 'UPDATE' then new.created_at := old.created_at; return new; end if;
  new.created_at := now();                                          -- the server's clock, not the phone's
  perform pg_advisory_xact_lock(hashtextextended(tg_table_name || ' ' || me::text, 0));
  execute format('select count(*) from %I.%I where user_id = $1 and created_at > now() - interval ''1 day''', tg_table_schema, tg_table_name) into n using me;
  if n >= tg_argv[0]::int then raise exception 'too_many' using hint = 'too_many'; end if;
  return new;
end $$;
revoke all on function private.daily_limit() from public, anon, authenticated;

-- all five at once or none, so that the app never waits for one table while another is being changed
lock table public.prayer_interactions, public.biography_entries, public.bible_notes, public.bible_highlights, public.bible_reads in access exclusive mode nowait;

create index if not exists biography_entries_user_created on public.biography_entries (user_id, created_at);

create or replace trigger daily_limit before insert on public.prayer_interactions for each row execute function private.daily_limit('300');
create or replace trigger daily_limit before insert or update on public.biography_entries for each row execute function private.daily_limit('100');
create or replace trigger daily_limit before insert or update on public.bible_notes for each row execute function private.daily_limit('200');
create or replace trigger daily_limit before insert or update on public.bible_highlights for each row execute function private.daily_limit('1000');
create or replace trigger daily_limit before insert on public.bible_reads for each row execute function private.daily_limit('400');

-- ============ 3. A prayer that was prayed stays as it is. (The app never changed one or took one back.) ============
revoke delete, update on public.prayer_interactions from authenticated;

-- ============ 4. Sizes. Not valid: what is already there is left alone ============
alter table public.prayer_interactions drop constraint if exists prayer_interactions_action_short;
alter table public.prayer_interactions add constraint prayer_interactions_action_short check (char_length(action) <= 20) not valid;
alter table public.bible_notes drop constraint if exists bible_notes_body_size;
alter table public.bible_notes add constraint bible_notes_body_size check (char_length(body) <= 4000) not valid;
alter table public.biography_entries drop constraint if exists biography_entries_size;
alter table public.biography_entries add constraint biography_entries_size check (
  char_length(title) <= 1000 and char_length(body) <= 100000
  and char_length(coalesce(theme, '')) <= 200 and char_length(coalesce(verse_ref, '')) <= 200) not valid;
