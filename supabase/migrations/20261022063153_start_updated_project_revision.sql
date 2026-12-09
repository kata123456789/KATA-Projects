-- Start a successor snapshot without changing any submitted or public revision.
-- The application stages private Storage copies under p_new_revision_id first.
-- This service-only transaction verifies the complete mapping before committing.
create function public.archive_start_updated_revision(
  p_project_id uuid, p_actor_id uuid, p_source_revision_id uuid,
  p_new_revision_id uuid, p_copied_media jsonb
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  project_row public.projects%rowtype;
  source_row public.project_revisions%rowtype;
  latest_row public.project_revisions%rowtype;
  item record;
  source_media public.project_media%rowtype;
  media_count integer;
begin
  if p_actor_id is null or not exists (
    select 1 from public.profiles p where p.id = p_actor_id
      and p.role = 'student' and p.account_status = 'active'
  ) then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select * into project_row from public.projects
    where id = p_project_id and owner_id = p_actor_id for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if project_row.publication_state = 'unpublished' then
    return jsonb_build_object('ok', false, 'code', 'unpublished');
  end if;
  select * into latest_row from public.project_revisions
    where project_id = p_project_id order by revision_no desc limit 1;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if latest_row.status = 'draft' then
    return jsonb_build_object('ok', true, 'created', false, 'revision_id', latest_row.id);
  end if;
  if latest_row.status = 'pending_review' or exists (
    select 1 from public.project_revisions r
    where r.project_id = p_project_id and r.status = 'pending_review'
  ) then return jsonb_build_object('ok', false, 'code', 'in_review'); end if;
  if latest_row.id <> p_source_revision_id or latest_row.status not in
    ('approved', 'changes_requested', 'rejected') then
    return jsonb_build_object('ok', false, 'code', 'changed');
  end if;
  source_row := latest_row;
  if p_copied_media is null or jsonb_typeof(p_copied_media) <> 'array' then
    return jsonb_build_object('ok', false, 'code', 'invalid_media');
  end if;
  select count(*) into media_count from public.project_media where revision_id = source_row.id;
  if jsonb_array_length(p_copied_media) <> media_count or media_count > 7 then
    return jsonb_build_object('ok', false, 'code', 'invalid_media');
  end if;
  if (select count(distinct x.source_id) from jsonb_to_recordset(p_copied_media)
      as x(source_id uuid, id uuid, storage_key text)) <> media_count then
    return jsonb_build_object('ok', false, 'code', 'invalid_media');
  end if;
  for item in select * from jsonb_to_recordset(p_copied_media)
    as x(source_id uuid, id uuid, storage_key text)
  loop
    select * into source_media from public.project_media
      where id = item.source_id and revision_id = source_row.id;
    if not found or source_media.validation_status <> 'accepted'
      or item.id is null or item.storage_key is null
      or item.storage_key !~ ('^' || p_actor_id::text || '/' || p_project_id::text || '/'
        || p_new_revision_id::text || '/' || item.id::text || '\.(jpg|png|webp|pdf)$') then
      return jsonb_build_object('ok', false, 'code', 'invalid_media');
    end if;
  end loop;
  insert into public.project_revisions (
    id, project_id, revision_no, title, category_id, project_year, summary,
    problem_statement, objectives, methodology, results, conclusion,
    references_text, tags
  ) values (
    p_new_revision_id, p_project_id, source_row.revision_no + 1,
    source_row.title, source_row.category_id, source_row.project_year,
    source_row.summary, source_row.problem_statement, source_row.objectives,
    source_row.methodology, source_row.results, source_row.conclusion,
    source_row.references_text, source_row.tags
  );
  insert into public.project_media (
    id, revision_id, media_type, storage_key, original_filename, mime_type,
    size_bytes, alt_text, is_cover, sort_order, validation_status
  ) select copy.id, p_new_revision_id, m.media_type, copy.storage_key,
    m.original_filename, m.mime_type, m.size_bytes, m.alt_text, m.is_cover,
    m.sort_order, m.validation_status
    from jsonb_to_recordset(p_copied_media)
      as copy(source_id uuid, id uuid, storage_key text)
    join public.project_media m on m.id = copy.source_id
    order by m.sort_order, m.created_at;
  insert into public.audit_events (actor_id, action, subject_type, subject_id, metadata)
    values (p_actor_id, 'revision.draft_created', 'project_revision', p_new_revision_id,
      jsonb_build_object('project_id', p_project_id, 'revision_no', source_row.revision_no + 1,
        'source_revision_id', source_row.id));
  return jsonb_build_object('ok', true, 'created', true, 'revision_id', p_new_revision_id);
end;
$$;

revoke all on function public.archive_start_updated_revision(uuid,uuid,uuid,uuid,jsonb)
  from public, anon, authenticated;
grant execute on function public.archive_start_updated_revision(uuid,uuid,uuid,uuid,jsonb)
  to service_role;
