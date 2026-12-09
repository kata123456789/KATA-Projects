-- Replace the initial review routine with a project-first lock order shared by
-- submission and update creation. The public wrapper retains its admin-only
-- database check; every invocation is one PostgreSQL transaction.
create or replace function archive_internal.review_revision(
  target_revision uuid, requested_decision public.moderation_decision,
  review_feedback text default null
) returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  target_project_id uuid;
  project_row public.projects%rowtype;
  revision_row public.project_revisions%rowtype;
  feedback_text text := nullif(btrim(coalesce(review_feedback, '')), '');
  decision_time timestamptz;
begin
  if actor is null or not (select archive_internal.is_admin()) then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  if requested_decision is null then
    raise exception 'Choose a review decision.' using errcode = '22023';
  end if;
  if requested_decision <> 'approved' and (
    feedback_text is null or char_length(feedback_text) < 10
    or feedback_text !~ '[[:alpha:]].*[[:alpha:]].*[[:alpha:]]'
  ) then
    raise exception 'Give an actionable reason of at least 10 characters.' using errcode = '22023';
  end if;
  if feedback_text is not null and char_length(feedback_text) > 4000 then
    raise exception 'Feedback must be 4000 characters or fewer.' using errcode = '22023';
  end if;

  select project_id into target_project_id from public.project_revisions where id = target_revision;
  if target_project_id is null then
    raise exception 'Review submission was not found.' using errcode = 'P0002';
  end if;
  select * into project_row from public.projects where id = target_project_id for update;
  if not found then
    raise exception 'Review submission was not found.' using errcode = 'P0002';
  end if;
  select * into revision_row from public.project_revisions
    where id = target_revision and project_id = project_row.id for update;
  if not found or revision_row.status <> 'pending_review'
    or exists (select 1 from public.moderation_reviews m where m.revision_id = target_revision) then
    raise exception 'This submission has already been decided or is no longer pending.' using errcode = '40001';
  end if;

  if requested_decision = 'approved' then
    if project_row.publication_state = 'unpublished' then
      raise exception 'This project was unpublished. Resolve that state before approval.' using errcode = '40001';
    end if;
    if project_row.published_revision_id is not null and not exists (
      select 1 from public.project_revisions prior
      join public.moderation_reviews review on review.revision_id = prior.id
        and review.decision = 'approved'
      where prior.id = project_row.published_revision_id
        and prior.project_id = project_row.id and prior.status = 'approved'
    ) then
      raise exception 'The existing public revision pointer is invalid.' using errcode = '40001';
    end if;
    if project_row.publication_state = 'published' and project_row.published_revision_id is null then
      raise exception 'The existing public revision pointer is missing.' using errcode = '40001';
    end if;
    if (char_length(btrim(revision_row.title)) not between 8 and 120
      or char_length(btrim(revision_row.summary)) not between 50 and 600
      or revision_row.project_year is null
      or revision_row.project_year not between 2000 and extract(year from current_date)::int
      or revision_row.submitted_at is null or revision_row.originality_attested_at is null
      or char_length(btrim(coalesce(revision_row.author_byline, ''))) not between 1 and 80
      or char_length(btrim(revision_row.problem_statement)) < 20
      or char_length(btrim(revision_row.objectives)) < 20
      or char_length(btrim(revision_row.methodology)) < 20
      or char_length(btrim(revision_row.results)) < 20
      or char_length(btrim(revision_row.conclusion)) < 20
      or not exists (select 1 from public.categories c
        where c.id = revision_row.category_id and c.is_active)
    ) then
      raise exception 'Submission content is no longer valid for publication.' using errcode = '23514';
    end if;
    if exists (select 1 from public.project_media m
      where m.revision_id = target_revision and m.validation_status <> 'accepted') then
      raise exception 'All attached files must be accepted before approval.' using errcode = '23514';
    end if;
  end if;

  decision_time := clock_timestamp();
  insert into public.moderation_reviews (revision_id, admin_id, decision, feedback, reviewed_at)
    values (revision_row.id, actor, requested_decision, feedback_text, decision_time);
  update public.project_revisions set status = requested_decision::text::public.revision_status
    where id = revision_row.id and status = 'pending_review';
  if requested_decision = 'approved' then
    update public.projects set published_revision_id = revision_row.id,
      publication_state = 'published',
      first_published_at = coalesce(first_published_at, decision_time),
      last_published_at = greatest(decision_time, coalesce(first_published_at, decision_time))
      where id = project_row.id;
  end if;
  insert into public.audit_events (actor_id, action, subject_type, subject_id, metadata)
    values (actor, 'revision_reviewed', 'project_revision', revision_row.id,
      jsonb_build_object('decision', requested_decision::text, 'project_id', project_row.id));
end;
$$;
