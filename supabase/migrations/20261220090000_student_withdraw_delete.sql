-- Students can withdraw their own published project (it leaves the public
-- archive and returns to a private draft) and delete a project that is not
-- public. A published project must be withdrawn before it can be deleted.
--
-- Deletion has two forms:
--   * erased:   the project was never submitted and was never reported, so it
--               has no review or report history. Every row is removed.
--   * retained: the project has submitted history. The mutable draft and its
--               files are removed and the project is tombstoned (deleted_at).
--               Submitted snapshots, moderation reviews, reports and audit rows
--               are append-only records and stay private to administrators.
-- Both routines are service-role only. The application verifies the student
-- session and passes the actor id, as for archive_start_updated_revision.

alter table public.projects add column deleted_at timestamptz;
alter table public.projects add constraint projects_deleted_not_published
  check (deleted_at is null or publication_state <> 'published');

-- Withdrawal moves published -> not_published; deletion is one-way.
create or replace function archive_internal.guard_project_identity()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.id is distinct from old.id or new.owner_id is distinct from old.owner_id or new.slug is distinct from old.slug then
    raise exception 'project identity, owner, and slug are immutable';
  end if;
  if (old.publication_state = 'not_published' and new.publication_state = 'unpublished')
    or (old.publication_state = 'unpublished' and new.publication_state = 'not_published') then
    raise exception 'invalid publication transition';
  end if;
  if old.deleted_at is not null and new.deleted_at is distinct from old.deleted_at then
    raise exception 'project deletion is final';
  end if;
  if old.deleted_at is not null and new.publication_state = 'published' then
    raise exception 'a deleted project cannot be published';
  end if;
  return new;
end;
$$;

-- No new versions for a deleted project, whichever path inserts them. Security
-- definer so the check sees the tombstone that RLS hides from its owner.
create function archive_internal.guard_revision_project_live()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.projects p where p.id = new.project_id and p.deleted_at is not null) then
    raise exception 'project has been deleted';
  end if;
  return new;
end;
$$;
create trigger project_revisions_project_live before insert on public.project_revisions
  for each row execute function archive_internal.guard_revision_project_live();

-- Owners stop seeing a deleted project (and, through the policies that join it,
-- its revisions, media and reviews). Administrators keep the full history.
drop policy projects_select_authenticated on public.projects;
create policy projects_select_authenticated on public.projects
  for select to authenticated
  using (
    publication_state = 'published'
    or (owner_id = (select auth.uid()) and deleted_at is null)
    or (select archive_internal.is_admin())
  );
grant select (deleted_at) on public.projects to authenticated;

create function public.archive_withdraw_project(p_project_id uuid, p_actor_id uuid)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare project_row public.projects%rowtype;
begin
  if p_actor_id is null or not exists (
    select 1 from public.profiles p where p.id = p_actor_id
      and p.role = 'student' and p.account_status = 'active'
  ) then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select * into project_row from public.projects
    where id = p_project_id and owner_id = p_actor_id and deleted_at is null for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if project_row.publication_state = 'unpublished' then
    return jsonb_build_object('ok', false, 'code', 'unpublished');
  end if;
  -- A retry after a committed withdrawal is a success, not an error.
  if project_row.publication_state = 'not_published' then
    return jsonb_build_object('ok', true, 'withdrawn', false);
  end if;
  -- An approval would republish the project the moment it is withdrawn.
  if exists (select 1 from public.project_revisions r
    where r.project_id = p_project_id and r.status = 'pending_review') then
    return jsonb_build_object('ok', false, 'code', 'in_review');
  end if;
  update public.projects set publication_state = 'not_published', published_revision_id = null
    where id = p_project_id;
  insert into public.audit_events (actor_id, action, subject_type, subject_id, metadata)
    values (p_actor_id, 'project.withdrawn', 'project', p_project_id,
      jsonb_build_object('published_revision_id', project_row.published_revision_id));
  return jsonb_build_object('ok', true, 'withdrawn', true);
end;
$$;

create function public.archive_delete_project(p_project_id uuid, p_actor_id uuid)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  project_row public.projects%rowtype;
  keys jsonb;
  erase boolean;
begin
  if p_actor_id is null or not exists (
    select 1 from public.profiles p where p.id = p_actor_id
      and p.role = 'student' and p.account_status = 'active'
  ) then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select * into project_row from public.projects
    where id = p_project_id and owner_id = p_actor_id and deleted_at is null for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if project_row.publication_state = 'published' then
    return jsonb_build_object('ok', false, 'code', 'published');
  end if;
  if project_row.publication_state = 'unpublished' then
    return jsonb_build_object('ok', false, 'code', 'unpublished');
  end if;
  if exists (select 1 from public.project_revisions r
    where r.project_id = p_project_id and r.status = 'pending_review') then
    return jsonb_build_object('ok', false, 'code', 'in_review');
  end if;

  erase := not exists (select 1 from public.project_revisions r
      where r.project_id = p_project_id and r.status <> 'draft')
    and not exists (select 1 from public.content_reports c where c.project_id = p_project_id);

  -- Only draft files are removed. Submitted snapshots keep theirs when retained.
  select coalesce(jsonb_agg(m.storage_key), '[]'::jsonb) into keys
    from public.project_media m
    join public.project_revisions r on r.id = m.revision_id
    where r.project_id = p_project_id and r.status = 'draft';
  delete from public.project_media m using public.project_revisions r
    where r.id = m.revision_id and r.project_id = p_project_id and r.status = 'draft';
  delete from public.project_revisions where project_id = p_project_id and status = 'draft';
  delete from public.saved_projects where project_id = p_project_id;

  if erase then
    delete from public.projects where id = p_project_id;
  else
    update public.projects set deleted_at = clock_timestamp() where id = p_project_id;
  end if;
  insert into public.audit_events (actor_id, action, subject_type, subject_id, metadata)
    values (p_actor_id, 'project.deleted', 'project', p_project_id,
      jsonb_build_object('mode', case when erase then 'erased' else 'retained' end,
        'slug', project_row.slug));
  return jsonb_build_object('ok', true, 'mode', case when erase then 'erased' else 'retained' end,
    'storage_keys', keys);
end;
$$;

revoke all on function public.archive_withdraw_project(uuid, uuid),
  public.archive_delete_project(uuid, uuid) from public, anon, authenticated;
grant execute on function public.archive_withdraw_project(uuid, uuid),
  public.archive_delete_project(uuid, uuid) to service_role;
