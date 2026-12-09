-- A push to the owner's phone whenever something is reported, so reports are seen within the 24 hours the app
-- stores expect. See supabase/SQL_CHANGES.md.

-- Who gets the alert. Rows are added by hand (SQL editor); nothing in the app can read or write this table.
create table if not exists private.moderators (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
revoke all on private.moderators from public, anon, authenticated;

-- The owner's own account is the one with testing unlocks.
insert into private.moderators (user_id)
select distinct user_id from public.account_unlocks
on conflict do nothing;

create or replace function private.alert_moderators_of_report()
returns trigger language plpgsql security definer set search_path = '' as $$
declare messages jsonb;
begin
  select jsonb_agg(jsonb_build_object(
    'to', t.token,
    'title', 'New report',
    'body', 'A ' || replace(new.content_type, '_', ' ') || ' was reported'
      || coalesce(' (' || nullif(left(new.reason, 60), '') || ')', '') || '. Open reports are in private.open_reports.',
    'sound', 'default'
  ))
  into messages
  from private.moderators m
  join public.push_tokens t on t.user_id = m.user_id
  where t.token like 'ExponentPushToken[%' or t.token like 'ExpoPushToken[%';

  if messages is not null then
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json'),
      body := messages,
      timeout_milliseconds := 15000
    );
  end if;
  return new;
exception when others then
  -- an alert that can't be sent must never stop the report itself from being saved
  return new;
end;
$$;
revoke all on function private.alert_moderators_of_report() from public, anon, authenticated;

drop trigger if exists alert_moderators_of_report on public.content_reports;
create trigger alert_moderators_of_report after insert on public.content_reports
  for each row execute function private.alert_moderators_of_report();

-- what it will reach: how many moderators, and how many phones of theirs can get a push
select (select count(*) from private.moderators) as moderators,
       (select count(*) from private.moderators m join public.push_tokens t on t.user_id = m.user_id) as phones;
