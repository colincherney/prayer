-- New puzzles for the games on Prayer Island, written every night by a very cheap AI and kept for good. 1 Jan 2027.
-- See supabase/SQL_CHANGES.md for what this does, how to apply it, how to fill the shelves, and how to take it back.
--
-- Every night the Edge Function `generate-games` (supabase/functions/generate-games) writes the puzzles of the next few days
-- and more of every other kind, checks each one, and adds them here. A phone (src/games/content/store.ts) asks once a day for a
-- small, fresh mix of them: never for the whole collection.
-- Nothing that is there already is changed, and the Bible gets an index. Safe to run more than once.

-- The function reads whole chapters of the Bible, and until now each one meant going through all of the table. (This comes
-- first, so that nobody who signs in has to wait for it.)
do $$
begin
  if to_regclass('public."KJV"') is not null then
    create index if not exists kjv_book_chapter_idx on public."KJV" (book, chapter);
  end if;
end$$;

-- 1. The puzzles ---------------------------------------------------------------------------------------------------------

create schema if not exists private;

create table if not exists public.game_content (
  -- its number: what a phone and the owner know it by
  n bigint generated always as identity primary key,
  kind text not null check (kind in ('word', 'clue', 'cross', 'who', 'fact', 'emoji', 'baskets', 'potline', 'potcard', 'road')),
  -- the day a daily puzzle is for. The others are for no day in particular. (A person can be either.)
  day date,
  -- what makes two of a kind the same one, letter for letter (see keyOf() in the function)
  key text not null check (char_length(key) between 1 and 600),
  -- the puzzle, in the shape that src/games/types.ts gives its kind
  body jsonb not null check (jsonb_typeof(body) = 'object' and pg_column_size(body) < 12000),
  -- where it is in the Bible and the words that say what it is about: how the same thing in new words is found (see sameThing())
  marks text[] not null default '{}' check (cardinality(marks) <= 80),
  -- its place in the pile, by chance. Every phone walks through the pile from a place of its own.
  mix double precision not null default random(),
  -- The first day it may be shown: the day of a daily puzzle, and two days after the night it was written for the others.
  -- So there are always two days to read it first.
  live_on date not null,
  -- To pull a puzzle, set this to false. Do not delete the row: phones are told about a puzzle that is switched off and
  -- drop it, but they cannot be told about a row that is gone. (A day whose puzzle is switched off gets a built-in one.)
  live boolean not null default true,
  -- when it was switched off (kept by itself), and when somebody has looked at what people said of it: see section 5
  off_at timestamptz,
  looked_at timestamptz,
  -- which model wrote it, or 'code' when no AI had a hand in it
  model text,
  made_at timestamptz not null default now(),
  constraint game_content_day_check check (case when kind in ('word', 'cross') then day is not null when kind = 'who' then true else day is null end),
  -- the puzzle of a day goes out on that day, so nobody can see it before the day is near
  constraint game_content_early_check check (day is null or live_on = day)
);
-- one puzzle of a kind for each day, and no puzzle twice
create unique index if not exists game_content_day_idx on public.game_content (kind, day);
create unique index if not exists game_content_key_idx on public.game_content (kind, key);
-- what a phone asks for: the newest of a kind, and the next ones in the pile
create index if not exists game_content_new_idx on public.game_content (kind, n desc) where live;
create index if not exists game_content_mix_idx on public.game_content (kind, mix) where live;
create index if not exists game_content_off_idx on public.game_content (off_at) where not live;
-- what the function asks for: lines about the same thing
create index if not exists game_content_marks_idx on public.game_content using gin (marks);

create or replace function private.game_content_switched()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.off_at := case when new.live then null when old.live then now() else old.off_at end;
  return new;
end;
$$;
drop trigger if exists game_content_switched on public.game_content;
create trigger game_content_switched before update of live on public.game_content for each row execute function private.game_content_switched();

alter table public.game_content enable row level security;
drop policy if exists "game content readable once due" on public.game_content;
-- A day ahead of the server's date, for phones east of it. (The date is UTC whatever the caller says: current_date would
-- follow the time zone that a request may ask for, and give away one more day.)
create policy "game content readable once due"
  on public.game_content for select
  to anon, authenticated
  using (live_on <= (now() at time zone 'utc')::date + 1);
-- The app can only read, and only these columns. There is no policy for writing and no grant for it either: rows are
-- written by the Edge Function with the service key.
revoke all on public.game_content from public, anon, authenticated;
grant select (n, kind, day, body, mix, live_on, live, off_at) on public.game_content to anon, authenticated;
grant select, insert, update, delete on public.game_content to service_role;

-- 2. What a phone gets ----------------------------------------------------------------------------------------------------
-- One question a day, and a few kilobytes for an answer: the puzzles of the days around today, a few of the very newest, and the
-- next ones from the phone's own place in the pile. `p_top`: the highest number it has heard of. `p_edge`: the latest day it
-- has. `p_at`: where it is in the pile, for each kind. `p_since`: when it asked last, to hear what was switched off since.
-- It runs with the rights of whoever asks, so the rule above decides what can be seen. Nothing in it can be used as a filter,
-- and it never gives more than 400 rows.

create or replace function public.game_mix(p_top bigint default 0, p_edge date default null, p_at jsonb default '{}'::jsonb, p_since date default null)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with today as (select (now() at time zone 'utc')::date as d),
  -- for each kind: how many a day, how many of those may be new ones, and how many the first time
  wanted (kind, daily, fresh, first) as (values
    ('word', 1, 0, 10), ('clue', 24, 12, 100), ('who', 2, 1, 10), ('fact', 24, 12, 80), ('emoji', 4, 2, 20),
    ('baskets', 2, 1, 12), ('potline', 4, 2, 24), ('potcard', 10, 5, 60), ('road', 1, 1, 6)),
  w as (
    select kind, case when coalesce(p_top, 0) > 0 then daily else first end as most, case when coalesce(p_top, 0) > 0 then fresh else 0 end as fresh,
      -- (anything but a number between 0 and 1 is the start of the pile)
      case when jsonb_typeof(p_at -> kind) = 'number' and (p_at ->> kind) ~ '^0(\.\d{1,20})?$' then (p_at ->> kind)::double precision else 0 end as at
    from wanted),
  -- (only the columns that a phone may read are named: with a star nobody would get anything)
  days as (
    select g.n, g.kind, g.day, g.live_on, g.body, g.mix from public.game_content g, today
    where g.live and g.kind in ('word', 'cross', 'who') and g.day between today.d - 1 and today.d + 1
      and (p_edge is null or g.day > p_edge or g.n > coalesce(p_top, 0))
    limit 12),
  fresh as (
    select g.* from w cross join lateral (
      select c.n, c.kind, c.day, c.live_on, c.body, c.mix from public.game_content c where c.kind = w.kind and c.live and c.n > p_top and c.day is null order by c.n desc limit w.fresh) g),
  -- the next ones in the pile. At its end it goes round, back to the start.
  later as (
    select g.* from w cross join lateral (
      select c.n, c.kind, c.day, c.live_on, c.body, c.mix from public.game_content c, today where c.kind = w.kind and c.live and c.mix > w.at and (c.day is null or c.day < today.d - 1)
      order by c.mix limit w.most - (select count(*) from fresh f where f.kind = w.kind)) g),
  round as (
    select g.* from w cross join lateral (
      select c.n, c.kind, c.day, c.live_on, c.body, c.mix from public.game_content c, today where c.kind = w.kind and c.live and c.mix <= w.at and (c.day is null or c.day < today.d - 1)
      order by c.mix limit w.most - (select count(*) from fresh f where f.kind = w.kind) - (select count(*) from later l where l.kind = w.kind)) g),
  rows as (
    select distinct on (n) n, kind, day, live_on, body from (select * from days union all select * from fresh union all select * from later union all select * from round) x order by n)
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('n', n, 'kind', kind, 'day', day, 'live_on', live_on, 'body', body)) order by n) from rows), '[]'::jsonb),
    'at', (select jsonb_object_agg(w.kind, coalesce((select max(r.mix) from round r where r.kind = w.kind), (select max(l.mix) from later l where l.kind = w.kind), w.at)) from w),
    'top', greatest(coalesce(p_top, 0), coalesce((select max(g.n) from public.game_content g), 0)),
    'off', coalesce((select jsonb_agg(o.n) from (
      select g.n from public.game_content g where not g.live and p_since is not null and g.off_at >= p_since - 1 order by g.off_at desc limit 300) o), '[]'::jsonb))
$$;
revoke all on function public.game_mix(bigint, date, jsonb, date) from public;
grant execute on function public.game_mix(bigint, date, jsonb, date) to anon, authenticated, service_role;

-- 3. The log, and the purse -------------------------------------------------------------------------------------------------
-- One row for each call of the function: what was added, what was not good enough and why, what it cost, and how far it has got on
-- its way through the Bible. Nobody reads it through the app: row level security is on with no policy, and no grants. (It is in
-- `public` only because the function can write nowhere else.)

create table if not exists public.game_runs (
  n bigint generated always as identity primary key,
  day date not null,
  -- which purse it was paid from: the day, or 'first fill'
  purse text not null default '',
  -- {"word": 1, "clue": 41}
  added jsonb not null default '{}'::jsonb,
  -- [{"kind": "fact", "why": "a repeat", "what": "..."}]
  dropped jsonb not null default '[]'::jsonb,
  errors jsonb not null default '[]'::jsonb,
  -- how far it has come: {"fact": 120} is the 120th place on the road for cards
  walked jsonb not null default '{}'::jsonb,
  -- how many lines were asked for, and how many were good
  asked jsonb not null default '{}'::jsonb,
  kept jsonb not null default '{}'::jsonb,
  calls integer not null default 0,
  tokens_read integer not null default 0,
  tokens_written integer not null default 0,
  -- in dollars; empty when the price of the model is not known
  cost_usd numeric(12, 9),
  -- the same for each kind of puzzle
  spent jsonb not null default '{}'::jsonb,
  half_price boolean,
  model text,
  made_at timestamptz not null default now()
);
create index if not exists game_runs_day_idx on public.game_runs (day);
alter table public.game_runs enable row level security;
revoke all on public.game_runs from public, anon, authenticated;
grant select, insert on public.game_runs to service_role;

-- The money. One purse for each night and one for the first fill, each with a ceiling. Before a question goes to OpenAI its price is
-- taken out of the purse, as dear as it can get, and what was not needed is put back after the answer. So however often the
-- function is called, by whomever, and however badly it ends, no more can go out than the ceiling says.
create table if not exists private.game_purses (
  name text primary key,
  most_usd numeric(12, 9) not null check (most_usd between 0 and 5),
  spent_usd numeric(12, 9) not null default 0 check (spent_usd >= 0 and spent_usd <= most_usd),
  -- full: all is done. empty: the money is gone. stopped: by hand.
  state text not null default 'open' check (state in ('open', 'full', 'empty', 'stopped')),
  -- what it is for: {"fact": 2000}
  wanted jsonb not null default '{}'::jsonb,
  -- only one call at a time is at work. One that broke off without a word is given up after three minutes.
  busy_until timestamptz,
  calls integer not null default 0,
  made_at timestamptz not null default now()
);
alter table private.game_purses enable row level security;
revoke all on private.game_purses from public, anon, authenticated, service_role;

create or replace function public.game_desk(p_do text, p_purse text, p_usd numeric default 0, p_more jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  p private.game_purses%rowtype;
begin
  -- one at a time at the desk
  perform pg_advisory_xact_lock(hashtext('game_desk'));
  -- (less than nothing can only come back: an answer that cost more than was put aside for it)
  if p_usd is null or p_usd > 5 or p_usd < -5 or (p_usd < 0 and p_do is distinct from 'back') then
    return '{"go": false, "why": "an odd sum"}';
  end if;
  if p_do = 'begin' then
    -- (the purse of the first fill is only made by private.fill_the_shelves())
    if p_purse ~ '^\d{4}-\d{2}-\d{2}$' then
      insert into private.game_purses (name, most_usd) values (p_purse, p_usd) on conflict (name) do nothing;
    end if;
    select * into p from private.game_purses where name = p_purse;
    if not found then
      return '{"go": false, "why": "nobody has asked for the shelves to be filled"}';
    elsif p.state <> 'open' then
      return jsonb_build_object('go', false, 'why', 'this purse is ' || p.state);
    elsif exists (select 1 from private.game_purses where busy_until > now()) then
      return '{"go": false, "why": "another call is at work"}';
    end if;
    update private.game_purses set busy_until = now() + interval '3 minutes', calls = calls + 1, wanted = coalesce(p_more, wanted) where name = p_purse;
  elsif p_do = 'take' then
    update private.game_purses set spent_usd = spent_usd + p_usd where name = p_purse and state = 'open' and spent_usd + p_usd <= most_usd;
    if not found then
      return '{"go": false, "why": "the money is used up"}';
    end if;
  elsif p_do = 'back' then
    update private.game_purses set spent_usd = least(most_usd, greatest(0, spent_usd - p_usd)) where name = p_purse;
  elsif p_do = 'end' then
    -- (one that was stopped by hand meanwhile stays stopped)
    update private.game_purses set busy_until = null, state = case when state = 'open' and p_more ->> 'state' in ('full', 'empty') then p_more ->> 'state' else state end where name = p_purse;
  else
    return '{"go": false, "why": "an odd wish"}';
  end if;
  return '{"go": true}';
end;
$$;

-- 4. What the function asks about the collection, so that it never has to read all of it ------------------------------------

create or replace function public.game_shelves(p_day date)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    -- how many of each kind there are, and how many came today
    'there', coalesce((select jsonb_object_agg(kind, n) from (select kind, count(*) as n from public.game_content where live group by kind) t), '{}'::jsonb),
    'tonight', coalesce((select jsonb_object_agg(kind, n) from (select kind, count(*) as n from public.game_content where made_at >= p_day::timestamp at time zone 'utc' group by kind) t), '{}'::jsonb),
    -- how many clues each answer has
    'answers', coalesce((select jsonb_object_agg(answer, n) from (select lower(body ->> 'answer') as answer, count(*) as n from public.game_content where kind = 'clue' and body ? 'answer' group by 1) t), '{}'::jsonb),
    -- true ones and tall tales, by level
    'facts', coalesce((select jsonb_object_agg(level, jsonb_build_object('yes', yes, 'no', no)) from (
      select coalesce(body ->> 'level', '2') as level, count(*) filter (where (body -> 'yes') = 'true'::jsonb) as yes, count(*) filter (where (body -> 'yes') = 'false'::jsonb) as no
      from public.game_content where kind = 'fact' and live group by 1) t), '{}'::jsonb))
$$;

-- For each set of marks: the lines of a kind that share at least so many of them, the nearest first.
create or replace function public.game_seen(p_kind text, p_sets jsonb, p_least integer default 1)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(coalesce(found.lines, '[]'::jsonb) order by s.place), '[]'::jsonb)
  from (select place, array(select distinct jsonb_array_elements_text(marks)) as marks
        from jsonb_array_elements(p_sets) with ordinality e(marks, place) where jsonb_typeof(marks) = 'array') s
  left join lateral (
    select jsonb_agg(jsonb_build_object('text', coalesce(t.body ->> 'say', t.body ->> 'clue', t.body ->> 'line', t.body ->> 'card'), 'ref', t.body ->> 'ref', 'answer', t.body ->> 'answer') order by t.shared desc, t.n) as lines
    from (
      select g.n, g.body, (select count(*) from unnest(g.marks) m where m = any (s.marks)) as shared
      from public.game_content g where g.kind = p_kind and g.marks && s.marks
      order by 3 desc, 1 limit 40) t
    where t.shared >= p_least) found on true
$$;

-- Clues for the little crossword of a day: those that have had their two days, from any place in the pile on.
create or replace function public.game_clues(p_from double precision, p_most integer)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(body), '[]'::jsonb) from (
    (select body from public.game_content where kind = 'clue' and live and live_on <= (now() at time zone 'utc')::date and mix > p_from order by mix limit least(p_most, 1000))
    union all
    (select body from public.game_content where kind = 'clue' and live and live_on <= (now() at time zone 'utc')::date and mix <= p_from order by mix limit least(p_most, 1000))
    limit least(p_most, 1000)) t
$$;

-- Nobody but the function itself, with the service key, may call these four.
do $$
declare f text;
begin
  foreach f in array array['public.game_desk(text, text, numeric, jsonb)', 'public.game_shelves(date)', 'public.game_seen(text, jsonb, integer)', 'public.game_clues(double precision, integer)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
    execute 'grant execute on function ' || f || ' to service_role';
  end loop;
end$$;

-- 5. "This is wrong" ---------------------------------------------------------------------------------------------------------
-- Somebody who sees a mistake can say so with one tap. There are no words in it, and nobody can see who it was: the account is only
-- kept so that one person counts once, where nothing but these functions reads it, and goes when the account goes.
-- When three people say so, the puzzle is switched off until somebody has looked at it. So that nobody can empty the games
-- with a handful of guest accounts: an account has to be a day old to count, no more than five puzzles in a day are switched off
-- like that, never one that is today's for everybody, and never one that somebody has looked at and found good.

create table if not exists private.game_reports (
  n bigint not null references public.game_content (n) on delete cascade,
  who uuid not null references auth.users (id) on delete cascade,
  made_at timestamptz not null default now(),
  primary key (n, who)
);
create index if not exists game_reports_who_idx on private.game_reports (who, made_at desc);
alter table private.game_reports enable row level security;
revoke all on private.game_reports from public, anon, authenticated, service_role;

create or replace function public.report_puzzle(p_n bigint)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  due date := (now() at time zone 'utc')::date;
  g record;
begin
  if me is null or p_n is null then
    return false;
  end if;
  -- one report at a time, or many sent in the same moment would all pass the two limits below
  perform pg_advisory_xact_lock(hashtext('report_puzzle'));
  -- only a puzzle that people can see, and no more than twenty a day from one person
  select n, day, looked_at into g from public.game_content where n = p_n and live and live_on <= due + 1;
  if not found or (select count(*) from private.game_reports r where r.who = me and r.made_at > now() - interval '1 day') >= 20 then
    return false;
  end if;
  insert into private.game_reports (n, who) values (p_n, me) on conflict do nothing;
  if g.looked_at is null and (g.day is null or g.day < due - 1)
     and (select count(*) from private.game_reports r join auth.users u on u.id = r.who where r.n = p_n and u.created_at < now() - interval '1 day') >= 3
     and (select count(*) from public.game_content c where not c.live and c.looked_at is null and c.off_at > now() - interval '1 day' and exists (select 1 from private.game_reports r where r.n = c.n)) < 5 then
    update public.game_content set live = false where n = p_n;
  end if;
  return true;
end;
$$;
revoke all on function public.report_puzzle(bigint) from public, anon;
grant execute on function public.report_puzzle(bigint) to authenticated;

-- For the owner: "I have looked at number 123". true: it is fine, back it goes, and no report can take it away again. false: it
-- was wrong, and stays away.
create or replace function private.looked_at(p_n bigint, p_fine boolean)
returns text language plpgsql set search_path = '' as $$
begin
  update public.game_content set looked_at = now(), live = p_fine where n = p_n;
  return case when not found then 'there is no number ' || p_n when p_fine then p_n || ' is back in the games' else p_n || ' stays away' end;
end;
$$;
revoke all on function private.looked_at(bigint, boolean) from public, anon, authenticated;

-- 6. What the owner can look at ------------------------------------------------------------------------------------------------

-- What was reported, what was written last night, and what was thrown away and why, in one list: select * from private.game_news;
create or replace view private.game_news as
  select 'reported' as what, g.n, g.kind, g.live, count(*) || ' people say that this is wrong' || case when g.looked_at is not null then ' (you have looked at it)' when not g.live then ' (switched off until you have looked)' else '' end as why,
    g.body::text as puzzle, max(r.made_at) as at
  from private.game_reports r join public.game_content g using (n) group by g.n
  union all
  select 'written', g.n, g.kind, g.live, case when g.live_on > (now() at time zone 'utc')::date then 'goes out on ' || g.live_on else 'is out' end, g.body::text, g.made_at
  from public.game_content g where g.made_at > now() - interval '24 hours'
  union all
  select 'thrown away', null, d ->> 'kind', null, d ->> 'why', d ->> 'what', r.made_at
  from public.game_runs r cross join lateral jsonb_array_elements(r.dropped) d where r.made_at > now() - interval '24 hours'
  order by what, at desc;

-- How full the shelves are: select * from private.shelves;
create or replace view private.shelves as
  select k.kind,
    (select count(*) from public.game_content g where g.kind = k.kind and g.live) as there,
    (select (p.wanted ->> k.kind)::int from private.game_purses p where p.name = 'first fill') as wanted,
    (select count(*) from public.game_content g where g.kind = k.kind and g.made_at > now() - interval '24 hours') as in_the_last_day
  from unnest(array['fact', 'clue', 'who', 'emoji', 'baskets', 'potline', 'potcard', 'road', 'word', 'cross']) with ordinality k(kind, place)
  order by k.place;

revoke all on private.game_news, private.shelves from public, anon, authenticated, service_role;

-- 7. Where the function finds the built-in puzzles ------------------------------------------------------------------------------
-- The same private bucket that `generate-quests` reads. `game-clues.json` goes in by hand (SQL_CHANGES.md).

insert into storage.buckets (id, name, public) values ('app-data', 'app-data', false) on conflict (id) do nothing;

-- 8. The nightly run, and the first fill ----------------------------------------------------------------------------------------
-- Both call the Edge Function with the scheduler's key, the same way the quests are called.

drop function if exists private.dispatch_generate_games();
create or replace function private.dispatch_generate_games(p_body jsonb default '{}'::jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  cfg record;
  req_id bigint;
begin
  select supabase_url, service_role_key into cfg from public.notifications_config where id = 1;
  if cfg.supabase_url is null or cfg.service_role_key is null then
    return null;
  end if;
  select net.http_post(
    url := rtrim(cfg.supabase_url, '/') || '/functions/v1/generate-games',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || cfg.service_role_key),
    body := coalesce(p_body, '{}'::jsonb), timeout_milliseconds := 140000
  ) into req_id;
  return req_id;
end;
$$;
revoke all on function private.dispatch_generate_games(jsonb) from public, anon, authenticated;

-- "Fill the shelves": select private.fill_the_shelves();
-- Calls the writer every two minutes until there is enough of every kind, or until the money is gone, and then stops by itself. It
-- can be stopped (select private.stop_filling();) and started again at any time: it goes on where it was, out of the same purse.
-- The sum is the ceiling for all of it, in cents, however often this is run. To allow more: select private.fill_the_shelves(80);
create or replace function private.fill_the_shelves(p_cents numeric default 50)
returns text language plpgsql security definer set search_path = '' as $$
declare
  p private.game_purses%rowtype;
begin
  if p_cents is null or p_cents <= 0 or p_cents > 200 then
    raise exception 'between 1 and 200 cents, please';
  end if;
  insert into private.game_purses (name, most_usd) values ('first fill', p_cents / 100) on conflict (name) do nothing;
  update private.game_purses set state = 'open', most_usd = greatest(most_usd, p_cents / 100), calls = 0, made_at = now() where name = 'first fill' returning * into p;
  if exists (select 1 from cron.job where jobname = 'fill_the_shelves') then
    perform cron.unschedule('fill_the_shelves');
  end if;
  perform cron.schedule('fill_the_shelves', '*/2 * * * *', $c$select private.go_on_filling();$c$);
  return 'Filling. ' || round(p.spent_usd * 100, 1) || ' of ' || round(p.most_usd * 100) || ' cents spent so far. To see how far it is: select * from private.filling; To stop: select private.stop_filling();';
end;
$$;

create or replace function private.go_on_filling()
returns text language plpgsql security definer set search_path = '' as $$
declare
  p private.game_purses%rowtype;
begin
  select * into p from private.game_purses where name = 'first fill';
  -- done, out of money, or still going after two days (then something is wrong): no more calls
  if not found or p.state <> 'open' or p.calls > 1000 or p.made_at < now() - interval '2 days' then
    update private.game_purses set state = 'stopped' where name = 'first fill' and state = 'open';
    if exists (select 1 from cron.job where jobname = 'fill_the_shelves') then
      perform cron.unschedule('fill_the_shelves');
    end if;
    return 'the filling has stopped';
  end if;
  if p.busy_until > now() then
    return 'a call is at work';
  end if;
  perform private.dispatch_generate_games('{"fill": true}'::jsonb);
  return 'called';
end;
$$;

create or replace function private.stop_filling()
returns text language plpgsql security definer set search_path = '' as $$
begin
  update private.game_purses set state = 'stopped' where name = 'first fill' and state = 'open';
  if exists (select 1 from cron.job where jobname = 'fill_the_shelves') then
    perform cron.unschedule('fill_the_shelves');
  end if;
  return 'Stopped. To go on: select private.fill_the_shelves();';
end;
$$;
revoke all on function private.fill_the_shelves(numeric), private.go_on_filling(), private.stop_filling() from public, anon, authenticated;

-- The line that shows how far it is: select * from private.filling;
create or replace view private.filling as
  select case p.state when 'open' then 'filling' when 'full' then 'done: the shelves are full' when 'empty' then 'stopped: the money is used up' else 'stopped' end as state,
    (select round(100 * sum(least(s.there, s.wanted)) / nullif(sum(s.wanted), 0)) || ' %' from private.shelves s where s.wanted is not null) as full_so_far,
    round(p.spent_usd * 100, 1) as cents_spent, round(p.most_usd * 100) as cents_at_most, p.calls,
    (select string_agg(s.kind || ' ' || s.there || ' of ' || s.wanted, ', ') from private.shelves s where s.wanted is not null) as shelves,
    (select r.errors::text from public.game_runs r where r.purse = 'first fill' order by r.n desc limit 1) as last_trouble
  from private.game_purses p where p.name = 'first fill';
revoke all on private.filling from public, anon, authenticated, service_role;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'generate_games_daily') then
    perform cron.unschedule('generate_games_daily');
  end if;
end$$;
-- From 04:00 UTC, every twelve minutes, five times. Mostly the first does all of it, and the others find nothing left to do. They are
-- there for a night on which OpenAI is busy.
select cron.schedule('generate_games_daily', '*/12 4 * * *', $$select private.dispatch_generate_games();$$);
