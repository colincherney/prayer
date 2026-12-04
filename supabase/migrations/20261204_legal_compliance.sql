-- Legal compliance pass (2026-12-04). Idempotent.
--  1. Report + hide-the-author for prayers, encouragement notes, paired intentions and groups (App Store 1.2; the
--     content policy already promises reporting, and a promise without the feature is a UCL/FTC risk).
--  2. Proof of age band, Terms acceptance and consumer-health-data consent (COPPA, CA AB 1043, WA MHMDA, NV SB 370).
--  3. Annual subscription reminder bookkeeping (CA automatic renewal law, as amended by AB 2863).
--  4. Reset the Swamp King community counter that still holds test-mode lights.

-- 1. Reports and hidden authors ---------------------------------------------------------------------------------

alter table public.content_reports drop constraint if exists content_reports_content_type_check;
alter table public.content_reports add constraint content_reports_content_type_check
  check (content_type = any (array['prayer', 'note', 'pair_intent', 'group']));

-- Reports are only ever written by report_content(), which checks the reporter can actually see the content.
revoke insert, update, delete on public.content_reports from anon, authenticated;

-- Who hid whom. The author's id never leaves the database: clients can't read this table, only count their own rows.
create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.user_blocks enable row level security;
revoke all on public.user_blocks from anon, authenticated;

create or replace function public.is_hidden_author(p_author uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (
    select 1 from public.user_blocks b where b.blocker_id = auth.uid() and b.blocked_id = p_author
  );
$$;
revoke all on function public.is_hidden_author(uuid) from public;
grant execute on function public.is_hidden_author(uuid) to anon, authenticated;

-- Hidden authors' prayers, notes and updates disappear for the person who hid them.
drop policy if exists "group prayers members only" on public.prayers;
create policy "group prayers members only" on public.prayers for select using (
  ((group_id is null) or (user_id = auth.uid()) or public.is_group_member(group_id))
  and not public.is_hidden_author(user_id)
);

drop policy if exists "reflections owner of prayer can read" on public.reflections;
create policy "reflections owner of prayer can read" on public.reflections for select using (
  exists (select 1 from public.prayers p where p.id = reflections.prayer_id and p.user_id = auth.uid())
  and not public.is_hidden_author(reflections.user_id)
);

drop policy if exists prayer_updates_supporter_select on public.prayer_updates;
create policy prayer_updates_supporter_select on public.prayer_updates for select using (
  visibility = 'public'
  and exists (
    select 1 from public.prayer_interactions pi
    where pi.prayer_id = prayer_updates.prayer_id and pi.user_id = auth.uid() and pi.action = 'prayed'
  )
  and not public.is_hidden_author(user_id)
);

-- Report something (p_reason) and/or hide everything from its author (p_hide_author). Pass p_reason null to only hide.
-- Three separate reports pull a prayer, paired intention or public group from view until someone reviews it.
create or replace function public.report_content(
  p_type text, p_id text, p_reason text default null, p_hide_author boolean default false
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  cid uuid;
  author uuid;
  reports int;
  held boolean := false;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if p_reason is null and not p_hide_author then raise exception 'nothing_to_do'; end if;
  if p_reason is not null and p_reason not in ('harassment', 'hate', 'sexual', 'self_harm', 'spam', 'other') then
    raise exception 'bad_reason';
  end if;
  begin
    cid := p_id::uuid;
  exception when others then
    raise exception 'not_found';
  end;

  -- The author, but only for content the reporter is allowed to see.
  if p_type = 'prayer' then
    select p.user_id into author from public.prayers p
    where p.id = cid and (p.group_id is null or public.is_group_member(p.group_id));
  elsif p_type = 'note' then
    select r.user_id into author from public.reflections r
    join public.prayers p on p.id = r.prayer_id
    where r.id = cid and p.user_id = me;
  elsif p_type = 'pair_intent' then
    select i.user_id into author from public.pair_intents i
    where i.id = cid and exists (select 1 from public.pair_matches m where m.user_id = me and m.pair_intent_id = cid);
  elsif p_type = 'group' then
    select g.created_by into author from public.groups g
    where g.id = cid and (g.is_public or public.is_group_member(g.id));
  else
    raise exception 'bad_type';
  end if;

  if author is null then raise exception 'not_found'; end if;
  if author = me then raise exception 'own_content'; end if;

  if p_reason is not null then
    if (select count(*) from public.content_reports where reporter_id = me and created_at > now() - interval '1 day') >= 30 then
      raise exception 'too_many_reports';
    end if;
    insert into public.content_reports (reporter_id, content_type, content_id, reason)
    values (me, p_type, cid::text, p_reason)
    on conflict (reporter_id, content_type, content_id) do nothing;

    select count(distinct reporter_id) into reports from public.content_reports
    where content_type = p_type and content_id = cid::text and status = 'open';
    if reports >= 3 then
      held := true;
      if p_type = 'prayer' then update public.prayers set approved = 'held' where id = cid and approved is distinct from 'held';
      elsif p_type = 'pair_intent' then update public.pair_intents set approved = false where id = cid;
      elsif p_type = 'group' then update public.groups set is_public = false where id = cid;
      end if;
    end if;
  end if;

  if p_hide_author then
    insert into public.user_blocks (blocker_id, blocked_id) values (me, author) on conflict do nothing;
  end if;

  return jsonb_build_object('ok', true, 'held', held);
end;
$$;
revoke all on function public.report_content(text, text, text, boolean) from public, anon;
grant execute on function public.report_content(text, text, text, boolean) to authenticated;

create or replace function public.hidden_author_count()
returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.user_blocks where blocker_id = auth.uid();
$$;
revoke all on function public.hidden_author_count() from public, anon;
grant execute on function public.hidden_author_count() to authenticated;

create or replace function public.unhide_all_authors()
returns void
language sql security definer set search_path = public as $$
  delete from public.user_blocks where blocker_id = auth.uid();
$$;
revoke all on function public.unhide_all_authors() from public, anon;
grant execute on function public.unhide_all_authors() to authenticated;

-- Moderator queue (dashboard only; the private schema isn't exposed through the API).
create or replace view private.open_reports as
select
  r.content_type,
  r.content_id,
  count(*) as reports,
  array_agg(distinct r.reason) as reasons,
  min(r.created_at) as first_reported,
  coalesce(p.body, n.content, i.body, g.name || coalesce(' — ' || g.description, '')) as content,
  coalesce(p.user_id, n.user_id, i.user_id, g.created_by) as author_id
from public.content_reports r
left join public.prayers p on r.content_type = 'prayer' and p.id::text = r.content_id
left join public.reflections n on r.content_type = 'note' and n.id::text = r.content_id
left join public.pair_intents i on r.content_type = 'pair_intent' and i.id::text = r.content_id
left join public.groups g on r.content_type = 'group' and g.id::text = r.content_id
where r.status = 'open'
group by r.content_type, r.content_id, p.body, n.content, i.body, g.name, g.description, p.user_id, n.user_id, i.user_id, g.created_by
order by reports desc, first_reported;
revoke all on private.open_reports from public, anon, authenticated;

-- 2. Age band, Terms and health-data consent ----------------------------------------------------------------------

create table if not exists public.user_legal (
  user_id uuid primary key references auth.users (id) on delete cascade,
  age_band text not null check (age_band in ('13_17', '18_plus')),
  age_source text not null check (age_source in ('self', 'apple', 'google')),
  terms_version text not null,
  terms_accepted_at timestamptz not null,
  health_consent_version text not null,
  health_consent_at timestamptz not null,
  updated_at timestamptz not null default now()
);
alter table public.user_legal enable row level security;
revoke all on public.user_legal from anon, authenticated;
grant select on public.user_legal to authenticated;
drop policy if exists "user_legal own row" on public.user_legal;
create policy "user_legal own row" on public.user_legal for select using (user_id = auth.uid());

-- Timestamps come from the server so the record can't be backdated.
create or replace function public.record_legal_acceptance(
  p_age_band text, p_age_source text, p_terms_version text, p_health_version text
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if char_length(coalesce(p_terms_version, '')) not between 1 and 32
    or char_length(coalesce(p_health_version, '')) not between 1 and 32 then
    raise exception 'bad_version';
  end if;
  insert into public.user_legal as l (user_id, age_band, age_source, terms_version, terms_accepted_at,
    health_consent_version, health_consent_at, updated_at)
  values (auth.uid(), p_age_band, p_age_source, p_terms_version, now(), p_health_version, now(), now())
  on conflict (user_id) do update set
    age_band = excluded.age_band,
    age_source = excluded.age_source,
    terms_accepted_at = case when l.terms_version = excluded.terms_version then l.terms_accepted_at else now() end,
    terms_version = excluded.terms_version,
    health_consent_at = case when l.health_consent_version = excluded.health_consent_version then l.health_consent_at else now() end,
    health_consent_version = excluded.health_consent_version,
    updated_at = now();
end;
$$;
revoke all on function public.record_legal_acceptance(text, text, text, text) from public, anon;
grant execute on function public.record_legal_acceptance(text, text, text, text) to authenticated;

-- 3. Annual subscription reminder ---------------------------------------------------------------------------------

create table if not exists public.subscription_reminders (
  user_id uuid primary key references auth.users (id) on delete cascade,
  last_sent_at timestamptz not null
);
alter table public.subscription_reminders enable row level security;
revoke all on public.subscription_reminders from anon, authenticated;

-- Subscribers who've had Saint Central+ for a year since it started (or since the last reminder). Marks them as sent.
create or replace function public.claim_subscription_reminders(p_limit integer default 200)
returns setof uuid
language sql security definer set search_path = public as $$
  with due as (
    select uc.user_id
    from public.user_cosmetics uc
    left join public.subscription_reminders sr on sr.user_id = uc.user_id
    where uc.product_id = 'plus'
      and uc.expires_at > now()
      and coalesce(sr.last_sent_at, uc.created_at) <= now() - interval '1 year'
    limit p_limit
  )
  insert into public.subscription_reminders (user_id, last_sent_at)
  select user_id, now() from due
  on conflict (user_id) do update set last_sent_at = excluded.last_sent_at
  returning user_id;
$$;
revoke all on function public.claim_subscription_reminders(integer) from public, anon, authenticated;
grant execute on function public.claim_subscription_reminders(integer) to service_role;

-- 4. Swamp King counter still held test-mode lights from before its real Mar 1 start ------------------------------

update public.community_counters set value = 0, updated_at = now()
where key = 'fen_lights' and event_id = 'swamp-king-2027'
  and current_date < (select starts_on from public.events where id = 'swamp-king-2027');
