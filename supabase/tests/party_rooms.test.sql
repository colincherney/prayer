-- Test for the party rooms (supabase/migrations/20270103_party_rooms.sql): letters, channels, limits, and who may join.
-- Always ends by raising an exception, so every test row is rolled back.
do $test$
declare
  host uuid := gen_random_uuid(); guest uuid := gen_random_uuid(); other uuid := gen_random_uuid();
  a text; b text; c text; n int; fails text[] := '{}'; checks int := 0;
begin
  insert into auth.users (id, instance_id, aud, role, created_at, updated_at, is_anonymous)
  select x, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', now(), now(), true from unnest(array[host, guest, other]) x;

  -- a room is opened and found, and the letters are not its name
  perform set_config('request.jwt.claims', jsonb_build_object('sub', host, 'role', 'authenticated')::text, true);
  a := public.open_party('BDTZ');
  checks := checks + 1; if a is null or a !~ '^party:[0-9a-f-]{36}$' or a like '%BDTZ%' then fails := fails || format('opened: %s', a); end if;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', guest, 'role', 'authenticated')::text, true);
  checks := checks + 1; if public.find_party('BDTZ') is distinct from a then fails := fails || 'the guest finds the same channel'::text; end if;
  checks := checks + 1; if public.find_party('BDTX') is not null then fails := fails || 'nobody lives at other letters'::text; end if;
  checks := checks + 1; if public.find_party('bdtz') is not null or public.find_party('BDTA') is not null or public.find_party(null) is not null or public.find_party(repeat('B', 5000)) is not null then fails := fails || 'odd letters'::text; end if;

  -- letters that are taken are not given twice, and the room behind them stays as it was
  perform set_config('request.jwt.claims', jsonb_build_object('sub', other, 'role', 'authenticated')::text, true);
  checks := checks + 1; if public.open_party('BDTZ') is not null then fails := fails || 'taken letters were given again'::text; end if;
  checks := checks + 1; if public.find_party('BDTZ') is distinct from a then fails := fails || 'the first room was touched'::text; end if;

  -- a person has one room at a time
  perform set_config('request.jwt.claims', jsonb_build_object('sub', host, 'role', 'authenticated')::text, true);
  b := public.open_party('WXZT');
  checks := checks + 1; if b is null or b = a or public.party_is_open(a) or not public.party_is_open(b) then fails := fails || 'the second room takes the place of the first'::text; end if;

  -- twelve hours, and the letters are free again
  update private.party_room_codes set opened_at = now() - interval '13 hours' where code = 'WXZT';
  checks := checks + 1; if public.party_is_open(b) or public.find_party('WXZT') is not null then fails := fails || 'an old room is still open'::text; end if;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', other, 'role', 'authenticated')::text, true);
  c := public.open_party('WXZT');
  checks := checks + 1; if c is null or c = b then fails := fails || 'old letters are not free again'::text; end if;

  -- thirty wrong ones in an hour, and then not even the right one
  perform set_config('request.jwt.claims', jsonb_build_object('sub', guest, 'role', 'authenticated')::text, true);
  for n in 1..40 loop perform public.find_party('BBBB'); end loop;
  checks := checks + 1; if public.find_party('WXZT') is not null then fails := fails || 'wrong letters are not counted'::text; end if;
  checks := checks + 1; if (select count(*) from private.rate_events where user_id = guest and kind = 'room_miss') <> 30 then fails := fails || 'the count goes on for ever'::text; end if;
  update private.rate_events set at = at - interval '61 minutes' where user_id = guest;
  checks := checks + 1; if public.find_party('WXZT') is distinct from c then fails := fails || 'an hour later it is not forgiven'::text; end if;
  -- and so many rooms in an hour
  perform set_config('request.jwt.claims', jsonb_build_object('sub', host, 'role', 'authenticated')::text, true);
  for n in 1..70 loop perform public.open_party('CCCC'); end loop;
  checks := checks + 1; if public.open_party('DDDD') is not null then fails := fails || 'rooms are not counted'::text; end if;

  -- nobody who is not signed in
  perform set_config('request.jwt.claims', '{}', true);
  checks := checks + 1;
  begin perform public.open_party('FFFF'); fails := fails || 'signed out, a room was opened'::text; exception when raise_exception then null; end;
  begin perform public.find_party('WXZT'); fails := fails || 'signed out, a room was found'::text; exception when raise_exception then null; end;
  checks := checks + 1; if has_function_privilege('anon', 'public.open_party(text)', 'execute') or has_function_privilege('anon', 'public.find_party(text)', 'execute') or has_function_privilege('anon', 'public.party_is_open(text)', 'execute')
    or has_table_privilege('authenticated', 'private.party_room_codes', 'select') or has_table_privilege('anon', 'private.party_room_codes', 'select') then fails := fails || 'somebody may do too much'::text; end if;

  -- a call that is not able to write gets no channel out of it
  perform set_config('request.jwt.claims', jsonb_build_object('sub', guest, 'role', 'authenticated')::text, true);
  checks := checks + 1;
  begin perform set_config('transaction_read_only', 'on', true); perform public.find_party('WXZT'); fails := fails || 'found without being counted'::text; exception when read_only_sql_transaction then null; end;

  -- the two rules on realtime.messages, as the app's own role meets them. (On a project that nobody has connected to for some
  -- days that table has no parts to put a row in. Then these five are left out: open a room in the app first, and run it again.)
  if (select relkind from pg_class where oid = 'realtime.messages'::regclass) <> 'p' or exists (select 1 from pg_inherits where inhparent = 'realtime.messages'::regclass) then
    perform set_config('request.jwt.claims', jsonb_build_object('sub', guest, 'role', 'authenticated')::text, true);
    perform set_config('realtime.topic', c, true);
    set local role authenticated;
    checks := checks + 1;
    begin insert into realtime.messages (topic, extension) values (c, 'broadcast'); exception when insufficient_privilege then fails := fails || 'nobody can speak in an open room'::text; end;
    checks := checks + 1; if (select count(*) from realtime.messages where topic = c) <> 1 then fails := fails || 'nobody can listen in an open room'::text; end if;
    checks := checks + 1;
    begin insert into realtime.messages (topic, extension) values (c, 'presence'); fails := fails || 'more than broadcasts'::text; exception when insufficient_privilege then null; end;
    perform set_config('realtime.topic', 'party:' || gen_random_uuid(), true);
    checks := checks + 1;
    begin insert into realtime.messages (topic, extension) values ('x', 'broadcast'); fails := fails || 'a channel with no room'::text; exception when insufficient_privilege then null; end;
    checks := checks + 1; if (select count(*) from realtime.messages) <> 0 then fails := fails || 'listening with no room'::text; end if;
    reset role;
  end if;

  -- the room goes when the account goes
  delete from auth.users where id = other;
  checks := checks + 1; if public.party_is_open(c) then fails := fails || 'the room outlives its host'::text; end if;

  if array_length(fails, 1) > 0 then raise exception 'PARTY ROOM TESTS FAILED (% of % checks): %', array_length(fails, 1), checks, array_to_string(fails, ' | '); end if;
  raise exception 'PARTY ROOM TESTS PASSED (% checks)', checks;
end
$test$;
