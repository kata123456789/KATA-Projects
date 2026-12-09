-- Prompt 07: Data API grants and row policies. The project-media Storage bucket
-- remains private and closed until validated upload/delivery code is installed.
-- No authorization decision reads user-editable JWT metadata.

create function archive_internal.active_user()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.account_status = 'active'
  );
$$;

create function archive_internal.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin' and p.account_status = 'active'
  );
$$;

revoke all on function archive_internal.active_user(), archive_internal.is_admin()
  from public, anon, authenticated;
grant usage on schema archive_internal to authenticated;
grant execute on function archive_internal.active_user(), archive_internal.is_admin() to authenticated;

-- Existing tables were RLS enabled and client grants revoked by the core migration.
-- Revoke again to make the boundary explicit even if project defaults change.
revoke all on public.profiles, public.categories, public.projects,
  public.project_revisions, public.project_media, public.saved_projects,
  public.moderation_reviews, public.content_reports, public.audit_events
  from public, anon, authenticated;

create policy profiles_select_own_or_admin on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select archive_internal.is_admin()));
create policy profiles_update_own_name on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) and (select archive_internal.active_user()))
  with check (id = (select auth.uid()) and (select archive_internal.active_user()));
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

create policy categories_select_active on public.categories
  for select to anon, authenticated
  using (is_active);
create policy categories_select_admin on public.categories
  for select to authenticated
  using ((select archive_internal.is_admin()));
create policy categories_admin_insert on public.categories
  for insert to authenticated
  with check ((select archive_internal.is_admin()));
create policy categories_admin_update on public.categories
  for update to authenticated
  using ((select archive_internal.is_admin()))
  with check ((select archive_internal.is_admin()));
grant select on public.categories to anon, authenticated;
grant insert (name, slug, description, icon_name, display_order, is_active)
  on public.categories to authenticated;
grant update (name, slug, description, icon_name, display_order, is_active)
  on public.categories to authenticated;

create policy projects_select_published on public.projects
  for select to anon, authenticated
  using (publication_state = 'published');
create policy projects_select_owner_admin on public.projects
  for select to authenticated
  using (owner_id = (select auth.uid()) or (select archive_internal.is_admin()));
create policy projects_insert_own_unpublished on public.projects
  for insert to authenticated
  with check (
    owner_id = (select auth.uid()) and (select archive_internal.active_user())
    and publication_state = 'not_published'
    and published_revision_id is null
    and first_published_at is null and last_published_at is null
  );
-- No client UPDATE/DELETE on projects. Publication is a private transaction below.
grant select (id, owner_id, slug, publication_state, published_revision_id,
  first_published_at, last_published_at, created_at, updated_at)
  on public.projects to authenticated;
grant select (id, slug, publication_state, published_revision_id, last_published_at)
  on public.projects to anon;
grant insert (owner_id, slug) on public.projects to authenticated;

create policy revisions_select_published on public.project_revisions
  for select to anon, authenticated
  using (
    status = 'approved' and exists (
      select 1 from public.projects p
      where p.id = project_id and p.publication_state = 'published'
        and p.published_revision_id = public.project_revisions.id
    )
  );
create policy revisions_select_owner_admin on public.project_revisions
  for select to authenticated
  using (
    exists (select 1 from public.projects p
      where p.id = project_id and p.owner_id = (select auth.uid()))
    or (select archive_internal.is_admin())
  );
create policy revisions_insert_own_draft on public.project_revisions
  for insert to authenticated
  with check (
    status = 'draft' and (select archive_internal.active_user())
    and exists (select 1 from public.projects p
      where p.id = project_id and p.owner_id = (select auth.uid()))
  );
create policy revisions_update_own_draft on public.project_revisions
  for update to authenticated
  using (
    status = 'draft' and (select archive_internal.active_user())
    and exists (select 1 from public.projects p
      where p.id = project_id and p.owner_id = (select auth.uid()))
  )
  with check (
    status = 'draft' and (select archive_internal.active_user())
    and exists (select 1 from public.projects p
      where p.id = project_id and p.owner_id = (select auth.uid()))
  );
create policy revisions_delete_own_draft on public.project_revisions
  for delete to authenticated
  using (
    status = 'draft' and (select archive_internal.active_user())
    and exists (select 1 from public.projects p
      where p.id = project_id and p.owner_id = (select auth.uid()))
  );
-- Public columns are the reviewed snapshot fields. The owner/admin SELECT policy
-- controls row access; raw media paths are never part of this table.
grant select (id, project_id, status, title, category_id, project_year, summary,
  problem_statement, objectives, methodology, results, conclusion,
  references_text, tags, author_byline) on public.project_revisions to anon;
grant select on public.project_revisions to authenticated;
grant insert (project_id, revision_no, title, category_id, project_year,
  summary, problem_statement, objectives, methodology, results, conclusion,
  references_text, tags, author_byline, originality_attested_at)
  on public.project_revisions to authenticated;
grant update (title, category_id, project_year, summary, problem_statement,
  objectives, methodology, results, conclusion, references_text, tags,
  author_byline, originality_attested_at)
  on public.project_revisions to authenticated;
grant delete on public.project_revisions to authenticated;

-- Media metadata stays owner/admin only here. Public signed delivery will be
-- installed with the validated Storage flow; never grant storage_key to API roles.
create policy media_select_owner_admin on public.project_media
  for select to authenticated
  using (
    exists (select 1 from public.project_revisions r
      join public.projects p on p.id = r.project_id
      where r.id = revision_id and p.owner_id = (select auth.uid()))
    or (select archive_internal.is_admin())
  );
grant select (id, revision_id, media_type, original_filename, mime_type,
  size_bytes, alt_text, is_cover, sort_order, validation_status, created_at)
  on public.project_media to authenticated;

create policy saved_select_own_published on public.saved_projects
  for select to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.projects p where p.id = project_id
      and p.publication_state = 'published'
  ));
create policy saved_insert_own_published on public.saved_projects
  for insert to authenticated
  with check (
    user_id = (select auth.uid()) and (select archive_internal.active_user())
    and exists (select 1 from public.projects p where p.id = project_id
      and p.publication_state = 'published')
  );
create policy saved_delete_own_published on public.saved_projects
  for delete to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.projects p where p.id = project_id
      and p.publication_state = 'published'
  ));
grant select, delete on public.saved_projects to authenticated;
grant insert (user_id, project_id) on public.saved_projects to authenticated;

create policy reviews_select_owner_admin on public.moderation_reviews
  for select to authenticated
  using (
    exists (select 1 from public.project_revisions r
      join public.projects p on p.id = r.project_id
      where r.id = revision_id and p.owner_id = (select auth.uid()))
    or (select archive_internal.is_admin())
  );
grant select (id, revision_id, decision, feedback, reviewed_at)
  on public.moderation_reviews to authenticated;

create policy reports_admin_select on public.content_reports
  for select to authenticated using ((select archive_internal.is_admin()));
create policy reports_admin_update on public.content_reports
  for update to authenticated
  using ((select archive_internal.is_admin()))
  with check ((select archive_internal.is_admin()));
grant select on public.content_reports to authenticated;
grant update (status, resolved_by, resolved_at) on public.content_reports to authenticated;

create policy audit_admin_select on public.audit_events
  for select to authenticated using ((select archive_internal.is_admin()));
grant select on public.audit_events to authenticated;

-- The view is invoker-secured: its joins use the caller's base-table RLS.
-- It projects no profile, report, raw media path, moderation or audit columns.
create view public.public_project_cards with (security_invoker = true) as
  select p.id, p.slug, r.title, r.summary, r.project_year,
    c.slug as category_slug, c.name as category_name,
    p.last_published_at as published_at
  from public.projects p
  join public.project_revisions r on r.id = p.published_revision_id
    and r.project_id = p.id and r.status = 'approved'
  join public.categories c on c.id = r.category_id
  where p.publication_state = 'published' and c.is_active;
revoke all on public.public_project_cards from public, anon, authenticated;
grant select on public.public_project_cards to anon, authenticated;

-- A decision must be one locked, auditable transaction. The internal routine
-- checks the live profile, not JWT metadata; its wrapper exposes one action.
create function archive_internal.review_revision(
  target_revision uuid, requested_decision public.moderation_decision,
  review_feedback text default null
) returns void language plpgsql security definer set search_path = '' as $$
declare r public.project_revisions%rowtype;
declare actor uuid := (select auth.uid());
begin
  if actor is null or not (select archive_internal.is_admin()) then
    raise exception 'admin access required' using errcode = '42501';
  end if;
  if requested_decision <> 'approved' and length(btrim(coalesce(review_feedback, ''))) = 0 then
    raise exception 'feedback required';
  end if;
  select * into r from public.project_revisions where id = target_revision for update;
  if not found or r.status <> 'pending_review' then
    raise exception 'revision is not pending review';
  end if;
  perform 1 from public.projects where id = r.project_id for update;
  if exists (select 1 from public.project_media m
      where m.revision_id = r.id and m.validation_status <> 'accepted') then
    raise exception 'all media must be accepted before review';
  end if;
  update public.project_revisions set status = requested_decision::text::public.revision_status
    where id = r.id;
  insert into public.moderation_reviews (revision_id, admin_id, decision, feedback)
    values (r.id, actor, requested_decision, review_feedback);
  if requested_decision = 'approved' then
    update public.projects set published_revision_id = r.id,
      publication_state = 'published',
      first_published_at = coalesce(first_published_at, now()),
      last_published_at = now()
    where id = r.project_id;
  end if;
  insert into public.audit_events (actor_id, action, subject_type, subject_id, metadata)
    values (actor, 'revision_reviewed', 'project_revision', r.id,
      jsonb_build_object('decision', requested_decision::text));
end;
$$;

create function public.review_revision(
  target_revision uuid, requested_decision public.moderation_decision,
  review_feedback text default null
) returns void language sql security invoker set search_path = '' as $$
  select archive_internal.review_revision(target_revision, requested_decision, review_feedback);
$$;

create function archive_internal.unpublish_project(target_project uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid());
begin
  if actor is null or not (select archive_internal.is_admin()) then
    raise exception 'admin access required' using errcode = '42501';
  end if;
  update public.projects set publication_state = 'unpublished'
    where id = target_project and publication_state = 'published';
  if not found then raise exception 'project is not published'; end if;
  insert into public.audit_events (actor_id, action, subject_type, subject_id)
    values (actor, 'project_unpublished', 'project', target_project);
end;
$$;

create function public.unpublish_project(target_project uuid)
returns void language sql security invoker set search_path = '' as $$
  select archive_internal.unpublish_project(target_project);
$$;

revoke all on function archive_internal.review_revision(uuid, public.moderation_decision, text),
  archive_internal.unpublish_project(uuid),
  public.review_revision(uuid, public.moderation_decision, text),
  public.unpublish_project(uuid) from public, anon, authenticated;
grant execute on function archive_internal.review_revision(uuid, public.moderation_decision, text),
  archive_internal.unpublish_project(uuid),
  public.review_revision(uuid, public.moderation_decision, text),
  public.unpublish_project(uuid) to authenticated;
