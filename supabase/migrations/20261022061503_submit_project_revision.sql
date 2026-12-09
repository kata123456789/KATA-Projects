-- A server-only transaction. The caller supplies the verified Auth user ID;
-- the function rechecks ownership, student status, content, and media while
-- holding the draft row lock shared by all draft media mutations.
create function public.archive_submit_project_revision(
  p_project_id uuid, p_revision_id uuid, p_actor_id uuid,
  p_author_byline text, p_originality_attested boolean
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  project_row public.projects%rowtype;
  revision_row public.project_revisions%rowtype;
  issues jsonb := '{}'::jsonb;
  submitted_time timestamptz := now();
  byline text := btrim(coalesce(p_author_byline, ''));
begin
  if p_actor_id is null or not exists (
    select 1 from public.profiles profile
    where profile.id = p_actor_id and profile.role = 'student'
      and profile.account_status = 'active'
  ) then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;

  select * into project_row from public.projects
    where id = p_project_id and owner_id = p_actor_id for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  select * into revision_row from public.project_revisions
    where id = p_revision_id and project_id = p_project_id for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if revision_row.status <> 'draft' then
    return jsonb_build_object('ok', false, 'code', 'already_submitted');
  end if;
  if exists (select 1 from public.project_revisions other
    where other.project_id = p_project_id and other.id <> p_revision_id
      and other.status = 'pending_review') then
    return jsonb_build_object('ok', false, 'code', 'in_review');
  end if;

  if char_length(btrim(revision_row.title)) not between 8 and 120 then
    issues := issues || jsonb_build_object('title', 'Title must be 8–120 characters.'); end if;
  if not exists (select 1 from public.categories category
    where category.id = revision_row.category_id and category.is_active) then
    issues := issues || jsonb_build_object('category_id', 'Choose an active category.'); end if;
  if revision_row.project_year is null or revision_row.project_year not between 2000 and extract(year from current_date)::int then
    issues := issues || jsonb_build_object('project_year', 'Enter a valid completion year.'); end if;
  if char_length(btrim(revision_row.summary)) not between 50 and 600 then
    issues := issues || jsonb_build_object('summary', 'Summary must be 50–600 characters.'); end if;
  if char_length(btrim(revision_row.problem_statement)) < 20 then
    issues := issues || jsonb_build_object('problem_statement', 'Write at least 20 meaningful characters in this research section.'); end if;
  if char_length(btrim(revision_row.objectives)) < 20 then
    issues := issues || jsonb_build_object('objectives', 'Write at least 20 meaningful characters in this research section.'); end if;
  if char_length(btrim(revision_row.methodology)) < 20 then
    issues := issues || jsonb_build_object('methodology', 'Write at least 20 meaningful characters in this research section.'); end if;
  if char_length(btrim(revision_row.results)) < 20 then
    issues := issues || jsonb_build_object('results', 'Write at least 20 meaningful characters in this research section.'); end if;
  if char_length(btrim(revision_row.conclusion)) < 20 then
    issues := issues || jsonb_build_object('conclusion', 'Write at least 20 meaningful characters in this research section.'); end if;
  if byline = '' or char_length(byline) > 80 then
    issues := issues || jsonb_build_object('author_byline', 'Choose a public author name of 1–80 characters.'); end if;
  if p_originality_attested is distinct from true then
    issues := issues || jsonb_build_object('originality', 'Confirm originality and credit before submission.'); end if;
  if exists (select 1 from public.project_media media
    where media.revision_id = p_revision_id and media.validation_status <> 'accepted') then
    issues := issues || jsonb_build_object('media', 'Remove or resolve media still awaiting validation.'); end if;
  if issues <> '{}'::jsonb then
    return jsonb_build_object('ok', false, 'code', 'validation', 'errors', issues);
  end if;

  update public.project_revisions set status = 'pending_review',
    submitted_at = submitted_time, originality_attested_at = submitted_time,
    author_byline = byline
    where id = p_revision_id and status = 'draft';
  insert into public.audit_events (actor_id, action, subject_type, subject_id, metadata)
    values (p_actor_id, 'revision.submitted', 'project_revision', p_revision_id,
      jsonb_build_object('project_id', p_project_id, 'revision_no', revision_row.revision_no));
  -- Deliberately do not update projects.published_revision_id or publication_state.
  return jsonb_build_object('ok', true, 'submitted_at', submitted_time);
end;
$$;

revoke all on function public.archive_submit_project_revision(uuid,uuid,uuid,text,boolean)
  from public, anon, authenticated;
grant execute on function public.archive_submit_project_revision(uuid,uuid,uuid,text,boolean)
  to service_role;
