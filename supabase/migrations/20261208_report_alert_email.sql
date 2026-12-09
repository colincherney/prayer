-- Report alerts also go out by email (through Resend), next to the push. See supabase/SQL_CHANGES.md.
-- The key and the addresses are not in this file or the repo: they are Vault secrets the owner adds in the dashboard
-- (Project Settings > Vault):
--   resend_api_key        the Resend API key
--   report_alert_emails   who gets the alerts, comma-separated
--   report_alert_from     optional; the sender, once a domain is verified in Resend
-- Until the first two exist, no email is sent. The email carries no user content: only what kind of thing was reported
-- and the reason picked.
create or replace function private.alert_moderators_of_report()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  messages jsonb;
  api_key text;
  recipients text;
  sender text;
  what text := replace(new.content_type, '_', ' ');
  times int;
begin
  begin
    select jsonb_agg(jsonb_build_object(
      'to', t.token,
      'title', 'New report',
      'body', 'A ' || what || ' was reported'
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
  exception when others then null;
  end;

  begin
    select decrypted_secret into api_key from vault.decrypted_secrets where name = 'resend_api_key';
    select decrypted_secret into recipients from vault.decrypted_secrets where name = 'report_alert_emails';
    select decrypted_secret into sender from vault.decrypted_secrets where name = 'report_alert_from';
    if coalesce(trim(api_key), '') <> '' and coalesce(trim(recipients), '') <> '' then
      select count(distinct reporter_id) into times from public.content_reports
      where content_type = new.content_type and content_id = new.content_id and status = 'open';
      perform net.http_post(
        url := 'https://api.resend.com/emails',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || trim(api_key)),
        body := jsonb_build_object(
          'from', coalesce(nullif(trim(sender), ''), 'Saint Central reports <onboarding@resend.dev>'),
          'to', (select jsonb_agg(trim(e)) from unnest(string_to_array(recipients, ',')) e where trim(e) <> ''),
          'subject', 'Saint Central: a ' || what || ' was reported' || case when times >= 3 then ' (taken down, 3 reports)' else '' end,
          'text', 'A ' || what || ' was reported in Saint Central.' || chr(10) || chr(10)
            || 'Reason: ' || coalesce(nullif(new.reason, ''), 'none given') || chr(10)
            || 'People who have reported it: ' || times
            || case when times >= 3 then ' (it has been taken down automatically until you review it)' else '' end || chr(10) || chr(10)
            || 'To see it, run this in the Supabase SQL editor:' || chr(10)
            || '  select * from private.open_reports;' || chr(10) || chr(10)
            || 'Reports should be handled within 24 hours.'
        ),
        timeout_milliseconds := 15000
      );
    end if;
  exception when others then null;
  end;

  return new;
end;
$$;
revoke all on function private.alert_moderators_of_report() from public, anon, authenticated;

select (select count(*) from vault.decrypted_secrets where name in ('resend_api_key', 'report_alert_emails')) as secrets_found;
