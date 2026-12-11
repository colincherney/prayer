-- Security pass, 2026-12-08. Closes four gaps found by reading every table, policy, grant, function and bucket.

-- 1. Prayers, notes, prayer updates and the users row are only ever written through the edge functions (which
--    moderate the text). The app never inserts or updates them directly, but the grants and policies let a signed-in
--    user do it with the public key: re-approve their own held prayer, rewrite a prayer or a note after moderation,
--    move a note onto someone else's prayer, or post into a group they are not in. Deleting your own stays allowed.
revoke insert, update on public.prayers, public.reflections, public.prayer_updates, public.users from anon, authenticated;

-- 2. Nobody using the app needs these. TRUNCATE in particular is not checked by row level security.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

-- 3. Signed-out callers only read (Bible text, the event calendar). Guests are signed in, so this does not touch them.
revoke insert, update, delete on all tables in schema public from anon;

-- 4. A prayer that is held, rejected or not yet approved was still readable by anyone signed in who asked the API
--    for it directly. Only its author sees it now.
alter policy "group prayers members only" on public.prayers
  using (
    (approved = 'y' or user_id = auth.uid())
    and (group_id is null or user_id = auth.uid() or is_group_member(group_id))
    and not is_hidden_author(user_id)
  );
