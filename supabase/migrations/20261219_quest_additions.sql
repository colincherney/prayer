-- Quests written by the app's AI, added to the ones built into the app. 19 Dec 2026.
-- See supabase/SQL_CHANGES.md for what this does and how to revert it.
--
-- Once a day the Edge Function `generate-quests` (supabase/functions/generate-quests) asks the OpenAI model that
-- already screens prayer requests for new daily quests in the style of the built-in ones, checks each one, and adds
-- up to 30 here. The app (src/lib/quests.ts) hands them out alongside the built-in quests.
-- Safe to run more than once.

-- 1. The added quests ---------------------------------------------------------------------------------------------------

create table if not exists public.quest_additions (
  -- its number: the app knows the quest as 'g:<n>'
  n bigint generated always as identity primary key,
  category text not null check (category in ('prayer', 'scripture', 'service', 'daily')),
  text text not null check (char_length(text) between 12 and 120),
  -- the words only, in lower case: two quests with the same words are the same quest
  norm text not null,
  -- the first day it may be handed out: two days after it was written, so there is time to read it first
  live_on date not null,
  -- To pull a quest, set this to false (do not delete the row: phones are told about a switched-off quest and drop
  -- it, but they cannot be told about a row that is gone).
  live boolean not null default true,
  model text,
  made_at timestamptz not null default now()
);
create unique index if not exists quest_additions_norm_idx on public.quest_additions (norm);
create index if not exists quest_additions_made_idx on public.quest_additions (made_at);

alter table public.quest_additions enable row level security;
drop policy if exists "quest additions readable once due" on public.quest_additions;
-- (a day ahead of the server's date, for phones east of it)
create policy "quest additions readable once due"
  on public.quest_additions for select
  to anon, authenticated
  using (live_on <= current_date + 1);
-- The app can only read, and only these columns. Rows are written by the Edge Function with the service key.
revoke all on public.quest_additions from anon, authenticated;
grant select (n, category, text, live_on, live) on public.quest_additions to anon, authenticated;

-- 2. Finishing an added quest ------------------------------------------------------------------------------------------
-- complete_quest() only knew the built-in ids ('p:12'). It now also takes an added quest's id ('g:345'). Only that one
-- line of the live function is changed, whatever else it holds today.

do $$
declare
  def text;
begin
  select pg_get_functiondef('public.complete_quest(text, text, text, date)'::regprocedure) into def;
  if position('g:[0-9]' in def) > 0 then
    return; -- already done
  end if;
  if position('''^[psfl]:[0-9]{1,3}$''' in def) = 0 then
    raise exception 'complete_quest() no longer has the id check this migration changes: look at it by hand';
  end if;
  execute replace(def, '''^[psfl]:[0-9]{1,3}$''', '''^([psfl]:[0-9]{1,3}|g:[0-9]{1,9})$''');
end$$;

-- 3. Where the function finds the built-in quests ----------------------------------------------------------------------
-- A private bucket for data the server reads: `quest-reference.json` (every built-in quest, written by
-- scripts/build-quest-reference.js and uploaded by hand) and the files `review-content` reads.

insert into storage.buckets (id, name, public) values ('app-data', 'app-data', false) on conflict (id) do nothing;

-- 4. The daily run ------------------------------------------------------------------------------------------------------
-- Calls the Edge Function with the scheduler's key, the same way the notification jobs are called.

create schema if not exists private;

create or replace function private.dispatch_generate_quests()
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
    url := rtrim(cfg.supabase_url, '/') || '/functions/v1/generate-quests',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || cfg.service_role_key),
    body := '{}'::jsonb, timeout_milliseconds := 120000
  ) into req_id;
  return req_id;
end;
$$;
revoke all on function private.dispatch_generate_quests() from public;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'generate_quests_daily') then
    perform cron.unschedule('generate_quests_daily');
  end if;
end$$;
-- 03:20 UTC every day
select cron.schedule('generate_quests_daily', '20 3 * * *', $$select private.dispatch_generate_quests();$$);
