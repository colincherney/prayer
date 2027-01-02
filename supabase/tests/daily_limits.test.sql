-- Test for the daily limits (supabase/migrations/20270103_daily_limits.sql): what a person can still do, where it stops, and
-- what stays as it was. Always ends by raising an exception, so every test row is rolled back.
do $test$
declare
  me uuid := gen_random_uuid(); other uuid := gen_random_uuid(); p1 uuid := gen_random_uuid(); p2 uuid := gen_random_uuid();
  j uuid; n int; fails text[] := '{}'; checks int := 0;
begin
  insert into auth.users (id, instance_id, aud, role, created_at, updated_at, is_anonymous)
  select x, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', now(), now(), true from unnest(array[me, other]) x;
  insert into public.prayers (id, user_id, body) values (p1, me, 'test'), (p2, me, 'test');

  -- the time zone: known names as they are, anything else the one of New York
  checks := checks + 1; if private.safe_tz('Europe/Amsterdam') <> 'Europe/Amsterdam' or private.safe_tz('Nowhere/Town') <> 'America/New_York' or private.safe_tz(null) <> 'America/New_York' then fails := fails || 'time zones'::text; end if;
  checks := checks + 1; if (select count(*) from private.tz_names) < (select count(distinct name) from pg_catalog.pg_timezone_names) then fails := fails || 'time zones are missing'::text; end if;

  -- 298 rows that are there already (written by the server: nothing is counted or changed)
  insert into public.prayer_interactions (prayer_id, user_id, action, created_at) select p1, me, 'praying', now() - interval '1 hour' from generate_series(1, 298);
  insert into public.prayer_interactions (prayer_id, user_id, action, created_at) select p1, me, 'praying', now() - interval '3 days' from generate_series(1, 50);
  checks := checks + 1; if (select count(*) from public.prayer_interactions where user_id = me and created_at = now() - interval '3 days') <> 50 then fails := fails || 'the server''s own dates were changed'::text; end if;
  insert into public.biography_entries (user_id, title, body) select me, 'x', 'y' from generate_series(1, 98);

  -- a person, with the app's own role
  perform set_config('request.jwt.claims', jsonb_build_object('sub', me, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', me::text, true);
  set local role authenticated;
  insert into public.prayer_interactions (prayer_id, user_id, action) values (p1, me, 'prayed');
  insert into public.prayer_interactions (prayer_id, user_id, action, created_at) values (p2, me, 'prayed', now() + interval '9 days');
  checks := checks + 1; if (select count(*) from public.prayer_interactions where user_id = me and action = 'prayed' and created_at = now()) <> 2 then fails := fails || 'a prayer is counted, at the time of the server'::text; end if;
  checks := checks + 1; begin insert into public.prayer_interactions (prayer_id, user_id, action) values (p1, me, 'prayed'); fails := fails || 'the 301st prayer'::text; exception when raise_exception then if sqlerrm <> 'too_many' then raise; end if; end;
  checks := checks + 1; begin insert into public.prayer_interactions (prayer_id, user_id, action) values (p1, other, 'prayed'); fails := fails || 'in the name of somebody else'::text; exception when insufficient_privilege then null; end;
  checks := checks + 1; begin update public.prayer_interactions set action = 'saved' where user_id = me; fails := fails || 'a prayer was changed'::text; exception when insufficient_privilege then null; end;
  checks := checks + 1; begin delete from public.prayer_interactions where user_id = me; fails := fails || 'a prayer was taken back'::text; exception when insufficient_privilege then null; end;

  -- the journal: written, changed (the date stays), and deleted as before
  insert into public.biography_entries (user_id, title, body, theme, verse_ref, shared) values (me, 'Untitled entry', 'Hello', 'other', null, false) returning id into j;
  update public.biography_entries set title = 'New', created_at = '2020-01-01' where id = j;
  checks := checks + 1; if (select title || (created_at = now()) from public.biography_entries where id = j) is distinct from 'Newtrue' then fails := fails || 'an entry was not changed as it should'::text; end if;
  checks := checks + 1; begin insert into public.biography_entries (user_id, title, body) values (me, 'x', repeat('a', 100001)); fails := fails || 'an entry without end'::text; exception when check_violation then null; end;
  insert into public.biography_entries (user_id, title, body) values (me, 'x', repeat('a', 100000));
  checks := checks + 1; begin insert into public.biography_entries (user_id, title, body) values (me, 'x', 'y'); fails := fails || 'the 101st entry'::text; exception when raise_exception then if sqlerrm <> 'too_many' then raise; end if; end;
  delete from public.biography_entries where id = j;
  checks := checks + 1; if exists (select 1 from public.biography_entries where id = j) then fails := fails || 'an entry can not be deleted'::text; end if;

  -- the Bible: as the app does it
  insert into public.bible_notes (book, chapter, verse, version, body) values ('John', 3, 16, 'KJV', 'a note');
  insert into public.bible_highlights (book, chapter, verse, color) values ('John', 3, 16, 'gold') on conflict (user_id, book, chapter, verse) do update set color = excluded.color;
  insert into public.bible_highlights (book, chapter, verse, color) values ('John', 3, 16, 'rose') on conflict (user_id, book, chapter, verse) do update set color = excluded.color;
  insert into public.bible_reads (book, chapter) values ('John', 3) on conflict (user_id, book, chapter, read_on) do nothing;
  insert into public.bible_reads (book, chapter) values ('John', 3) on conflict (user_id, book, chapter, read_on) do nothing;
  checks := checks + 1; if (select count(*) from public.bible_notes) <> 1 or (select string_agg(color, ',') from public.bible_highlights) <> 'rose' or (select count(*) from public.bible_reads) <> 1 then fails := fails || 'a note, a colour and a chapter'::text; end if;
  reset role;

  -- nobody reaches what is behind it, and everything goes with the account
  checks := checks + 1; if has_table_privilege('authenticated', 'private.tz_names', 'select') or has_table_privilege('anon', 'private.tz_names', 'select') or has_function_privilege('authenticated', 'private.daily_limit()', 'execute') or has_function_privilege('anon', 'private.daily_limit()', 'execute') then fails := fails || 'somebody may do too much'::text; end if;
  delete from auth.users where id = me;
  select (select count(*) from public.prayer_interactions where user_id = me) + (select count(*) from public.biography_entries where user_id = me) + (select count(*) from public.bible_notes where user_id = me) into n;
  checks := checks + 1; if n <> 0 then fails := fails || 'something outlives the account'::text; end if;

  if array_length(fails, 1) > 0 then raise exception 'DAILY LIMIT TESTS FAILED (% of % checks): %', array_length(fails, 1), checks, array_to_string(fails, ' | '); end if;
  raise exception 'DAILY LIMIT TESTS PASSED (% checks)', checks;
end
$test$;
