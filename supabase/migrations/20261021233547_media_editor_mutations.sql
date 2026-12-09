-- Server-only, invoker-rights transactions. These are never granted to browser roles.
create function public.archive_update_draft_media(
  p_revision_id uuid, p_action text, p_media_id uuid default null,
  p_alt_text text default null, p_order uuid[] default null
) returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.project_revisions where id = p_revision_id and status = 'draft' for update;
  if not found then raise exception 'draft revision not found'; end if;

  if p_action = 'cover' then
    if p_media_id is not null and not exists (
      select 1 from public.project_media where id = p_media_id and revision_id = p_revision_id and media_type = 'image'
    ) then raise exception 'image not attached to draft'; end if;
    update public.project_media set is_cover = false
      where revision_id = p_revision_id and is_cover;
    if p_media_id is not null then
      update public.project_media set is_cover = true where id = p_media_id and revision_id = p_revision_id;
    end if;
  elsif p_action = 'alt' then
    if p_media_id is null or char_length(coalesce(p_alt_text, '')) > 200 then raise exception 'invalid description'; end if;
    update public.project_media set alt_text = nullif(btrim(p_alt_text), '')
      where id = p_media_id and revision_id = p_revision_id and media_type = 'image';
    if not found then raise exception 'image not attached to draft'; end if;
  elsif p_action = 'order' then
    if p_order is null or cardinality(p_order) > 6
      or cardinality(p_order) <> (select count(*) from public.project_media where revision_id = p_revision_id and media_type = 'image')
      or (select count(distinct item.id) from unnest(p_order) as item(id)) <> cardinality(p_order)
      or exists (select 1 from unnest(p_order) as item(id) where not exists (
        select 1 from public.project_media m where m.revision_id = p_revision_id and m.media_type = 'image' and m.id = item.id
      )) then raise exception 'invalid image order'; end if;
    update public.project_media set sort_order = array_position(p_order, id) - 1
      where revision_id = p_revision_id and media_type = 'image';
  else
    raise exception 'invalid media action';
  end if;
end;
$$;

create function public.archive_replace_draft_media(
  p_revision_id uuid, p_replace_id uuid, p_new_id uuid, p_storage_key text,
  p_original_filename text, p_mime_type text, p_size_bytes bigint,
  p_validation_status public.media_validation_status
) returns text language plpgsql security invoker set search_path = '' as $$
declare previous public.project_media%rowtype;
begin
  perform 1 from public.project_revisions where id = p_revision_id and status = 'draft' for update;
  if not found then raise exception 'draft revision not found'; end if;
  select * into previous from public.project_media
    where id = p_replace_id and revision_id = p_revision_id for update;
  if not found then raise exception 'media not attached to draft'; end if;
  if (previous.media_type = 'image' and (p_mime_type not in ('image/jpeg', 'image/png', 'image/webp') or p_validation_status <> 'accepted'))
    or (previous.media_type = 'report_pdf' and (p_mime_type <> 'application/pdf' or p_validation_status <> 'pending')) then
    raise exception 'replacement type mismatch';
  end if;
  delete from public.project_media where id = previous.id;
  insert into public.project_media (
    id, revision_id, media_type, storage_key, original_filename, mime_type,
    size_bytes, validation_status, alt_text, is_cover, sort_order
  ) values (
    p_new_id, p_revision_id, previous.media_type, p_storage_key, p_original_filename,
    p_mime_type, p_size_bytes, p_validation_status,
    previous.alt_text, previous.is_cover, previous.sort_order
  );
  return previous.storage_key;
end;
$$;

revoke all on function public.archive_update_draft_media(uuid,text,uuid,text,uuid[]) from public, anon, authenticated;
revoke all on function public.archive_replace_draft_media(uuid,uuid,uuid,text,text,text,bigint,public.media_validation_status) from public, anon, authenticated;
grant execute on function public.archive_update_draft_media(uuid,text,uuid,text,uuid[]) to service_role;
grant execute on function public.archive_replace_draft_media(uuid,uuid,uuid,text,text,text,bigint,public.media_validation_status) to service_role;
