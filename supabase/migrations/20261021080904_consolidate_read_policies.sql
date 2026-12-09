-- Keep one SELECT policy per role/action while preserving the same visibility.
drop policy categories_select_active on public.categories;
drop policy categories_select_admin on public.categories;
create policy categories_select_active on public.categories
  for select to anon using (is_active);
create policy categories_select_authenticated on public.categories
  for select to authenticated
  using (is_active or (select archive_internal.is_admin()));

drop policy projects_select_published on public.projects;
drop policy projects_select_owner_admin on public.projects;
create policy projects_select_published on public.projects
  for select to anon using (publication_state = 'published');
create policy projects_select_authenticated on public.projects
  for select to authenticated
  using (
    publication_state = 'published'
    or owner_id = (select auth.uid())
    or (select archive_internal.is_admin())
  );

drop policy revisions_select_published on public.project_revisions;
drop policy revisions_select_owner_admin on public.project_revisions;
create policy revisions_select_published on public.project_revisions
  for select to anon
  using (
    status = 'approved' and exists (
      select 1 from public.projects p
      where p.id = project_id and p.publication_state = 'published'
        and p.published_revision_id = public.project_revisions.id
    )
  );
create policy revisions_select_authenticated on public.project_revisions
  for select to authenticated
  using (
    (status = 'approved' and exists (
      select 1 from public.projects p
      where p.id = project_id and p.publication_state = 'published'
        and p.published_revision_id = public.project_revisions.id
    ))
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.owner_id = (select auth.uid())
    )
    or (select archive_internal.is_admin())
  );
