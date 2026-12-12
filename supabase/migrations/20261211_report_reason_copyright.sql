-- A seventh reason for a report: 'copyright' ("Uses my work without permission").
-- The app offers it from src/lib/safety.ts REPORT_REASONS. Until this has been
-- run, report_content answers bad_reason for it and the app sends the report
-- again as 'other', so nothing is lost but the label. Safe to run more than once.
--
-- A report made this way is a flag for the team, like the others. It is not the
-- formal notice the Terms describe (section 10): that still comes by email.

-- 1. the table's own rule
alter table public.content_reports drop constraint if exists content_reports_reason_check;
alter table public.content_reports add constraint content_reports_reason_check
  check (reason in ('harassment', 'hate', 'sexual', 'self_harm', 'spam', 'copyright', 'other'));

-- 2. report_content checks the reason itself before it writes. Its definition
--    is long and has been replaced since it was first written, so the one line
--    is changed in whatever is live now, and nothing else in it is touched.
do $$
declare
  def text;
begin
  select pg_get_functiondef('public.report_content(text, text, text, boolean)'::regprocedure) into def;
  if position('''copyright''' in def) > 0 then return; end if;
  if position('''spam'', ''other'')' in def) = 0 then
    raise exception 'report_content no longer lists its reasons the way this file expects: add ''copyright'' to it by hand';
  end if;
  execute replace(def, '''spam'', ''other'')', '''spam'', ''copyright'', ''other'')');
end $$;
