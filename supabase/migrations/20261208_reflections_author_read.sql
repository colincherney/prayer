-- A person can read the notes of encouragement they wrote themselves, so the prayer calendar can show every note
-- they have sent. (Until now only the owner of the prayer could read a note.) See supabase/SQL_CHANGES.md.
drop policy if exists "reflections author can read own" on public.reflections;
create policy "reflections author can read own"
  on public.reflections for select
  to authenticated
  using (user_id = auth.uid());
