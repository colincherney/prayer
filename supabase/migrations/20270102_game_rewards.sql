-- Finishing a daily puzzle feeds your pal. Written 1 Jan 2027.
-- See supabase/SQL_CHANGES.md for what this does, how to apply it, and how to take it back.
--
-- Manna, Crosswords and Who Am I? give 5 XP each, once a day each, 15 a day at most, whether the puzzle was solved or
-- not: showing up is what counts. The app (src/games/reward.ts) only says "this one is finished". Whether that earns
-- anything, and how much, is decided here.
-- Safe to run more than once. If it stops with an error, nobody can earn anything yet and nothing else has changed.

-- 1. What has been finished ------------------------------------------------------------------------------------------------
-- One row for each person, day and game. Every row is worth 5 XP, for as long as it is there.

create table if not exists public.game_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null,
  -- the day the puzzle was for, by the phone's own calendar
  day date not null,
  solved boolean not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day, game),
  -- Only games that earn may stand here, because every row earns. (A new daily game goes here and in complete_game().)
  constraint game_completions_game_check check (game in ('manna', 'crossword', 'whoami'))
);

alter table public.game_completions enable row level security;
drop policy if exists "own finished games readable" on public.game_completions;
create policy "own finished games readable"
  on public.game_completions for select
  to authenticated
  using (user_id = (select auth.uid()));
-- The app can only read, and only its own person's rows. There is no policy for writing and no grant for it: a row is only
-- ever written by complete_game(), and never changed or taken back by the app.
revoke all on public.game_completions from public, anon, authenticated;
grant select on public.game_completions to authenticated;

-- 2. They count toward the pal's level -------------------------------------------------------------------------------------
-- account_xp() adds up everything a person has ever earned; switch_pet() goes by it when somebody changes pals. Only one
-- line is added to the live function, after the line for the highlights, whatever else it holds today.
-- Keep in step with xpFromCounts() in src/lib/pet.ts, which adds up the same things for the level ring.

do $$
declare
  def text;
  known constant text := '(select count(*) from bible_highlights where user_id = uid) * 2';
begin
  select pg_get_functiondef('public.account_xp(uuid)'::regprocedure) into def;
  if position('game_completions' in def) > 0 then
    return; -- already done
  end if;
  if length(def) - length(replace(def, known, '')) <> length(known) then
    raise exception 'account_xp() no longer has the one line this migration adds to: look at it by hand';
  end if;
  execute replace(def, known, known || E'\n    + (select count(*) from game_completions where user_id = uid) * 5');
end$$;

-- 3. Saying that a puzzle is finished --------------------------------------------------------------------------------------

/*
  Records that the signed-in person has finished a day's puzzle, and returns the XP it gave: 5 the first time, and 0 when
  that puzzle was counted already. Guests count: they are signed in too, anonymously.
  `p_day` is the phone's own date. It is taken only within a day of the server's date, because of time zones.
  The server's date is UTC whatever the caller says: current_date would follow the time zone that a request may ask for.
*/
create or replace function public.complete_game(p_game text, p_day date, p_solved boolean)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'utc')::date;
begin
  if uid is null then
    raise exception 'not_signed_in';
  end if;
  if p_game is null or p_game not in ('manna', 'crossword', 'whoami') then
    raise exception 'bad_game';
  end if;
  if p_day is null or p_day < today - 1 or p_day > today + 1 then
    raise exception 'bad_day';
  end if;

  -- One call at a time for each person, so that two in the same moment cannot both slip in under the limit.
  perform pg_advisory_xact_lock(hashtextextended('complete_game ' || uid::text, 0));
  -- Three a day, which is 15 XP. (That is every game there is now. It holds when there are more.)
  if (select count(*) from public.game_completions c where c.user_id = uid and c.day = p_day) >= 3 then
    return 0;
  end if;

  insert into public.game_completions (user_id, game, day, solved)
  values (uid, p_game, p_day, coalesce(p_solved, false))
  on conflict do nothing;
  return case when found then 5 else 0 end;
end;
$$;

revoke all on function public.complete_game(text, date, boolean) from public, anon, authenticated;
grant execute on function public.complete_game(text, date, boolean) to authenticated;
