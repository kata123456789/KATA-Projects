-- Owner decision (30 November 2026): administrators are a separate class of
-- account. They use a separate admin session and portal and never act as
-- students. Student write paths therefore require an active *student* profile,
-- not merely an active user. Admin moderation paths are unchanged.
-- (Submission/start-revision RPCs and private media access already require
-- role = 'student' for student actions.)

create function archive_internal.active_student()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'student' and p.account_status = 'active'
  );
$$;

revoke all on function archive_internal.active_student() from public, anon, authenticated;
grant execute on function archive_internal.active_student() to authenticated;

drop policy projects_insert_own_unpublished on public.projects;
create policy projects_insert_own_unpublished on public.projects
  for insert to authenticated
  with check (
    owner_id = (select auth.uid()) and (select archive_internal.active_student())
    and publication_state = 'not_published'
    and published_revision_id is null
    and first_published_at is null and last_published_at is null
  );

drop policy revisions_insert_own_draft on public.project_revisions;
create policy revisions_insert_own_draft on public.project_revisions
  for insert to authenticated
  with check (
    status = 'draft' and (select archive_internal.active_student())
    and exists (select 1 from public.projects p
      where p.id = project_id and p.owner_id = (select auth.uid()))
  );

drop policy revisions_update_own_draft on public.project_revisions;
create policy revisions_update_own_draft on public.project_revisions
  for update to authenticated
  using (
    status = 'draft' and (select archive_internal.active_student())
    and exists (select 1 from public.projects p
      where p.id = project_id and p.owner_id = (select auth.uid()))
  )
  with check (
    status = 'draft' and (select archive_internal.active_student())
    and exists (select 1 from public.projects p
      where p.id = project_id and p.owner_id = (select auth.uid()))
  );

drop policy revisions_delete_own_draft on public.project_revisions;
create policy revisions_delete_own_draft on public.project_revisions
  for delete to authenticated
  using (
    status = 'draft' and (select archive_internal.active_student())
    and exists (select 1 from public.projects p
      where p.id = project_id and p.owner_id = (select auth.uid()))
  );

drop policy saved_insert_own_published on public.saved_projects;
create policy saved_insert_own_published on public.saved_projects
  for insert to authenticated
  with check (
    user_id = (select auth.uid()) and (select archive_internal.active_student())
    and exists (select 1 from public.projects p where p.id = project_id
      and p.publication_state = 'published')
  );
