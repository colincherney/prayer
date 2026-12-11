-- In-app reports of objectionable prayers and encouragement notes (Google Play and App Store UGC policies).
-- Anyone signed in, guests included, can report; nobody but the service role can read reports, so a report never
-- reveals who made it. Review open reports in the dashboard:
--   select r.created_at, r.content_type, r.content_id, r.reason, count(*) over (partition by r.content_type, r.content_id) as reports
--   from public.content_reports r where r.status = 'open' order by reports desc, r.created_at;
-- then unapprove or delete the content and set status to 'actioned' (or 'dismissed').
create table if not exists public.content_reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  content_type text not null check (content_type in ('prayer', 'note')),
  content_id text not null check (char_length(content_id) between 1 and 64),
  reason text not null check (reason in ('harassment', 'hate', 'sexual', 'self_harm', 'spam', 'other')),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  created_at timestamptz not null default now(),
  unique (reporter_id, content_type, content_id)
);
create index if not exists content_reports_open_idx
  on public.content_reports (content_type, content_id) where status = 'open';

alter table public.content_reports enable row level security;
revoke all on public.content_reports from public, anon, authenticated;
grant select, insert, update, delete on public.content_reports to service_role;

-- The only way in for the app: records one report per person per item; repeats are ignored.
create or replace function public.report_content(p_type text, p_id text, p_reason text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  insert into public.content_reports (reporter_id, content_type, content_id, reason)
  values ((select auth.uid()), p_type, p_id, p_reason)
  on conflict (reporter_id, content_type, content_id) do nothing;
end;
$$;
revoke all on function public.report_content(text, text, text) from public, anon;
grant execute on function public.report_content(text, text, text) to authenticated;

-- Rollback:
--   drop function if exists public.report_content(text, text, text);
--   drop table if exists public.content_reports;
