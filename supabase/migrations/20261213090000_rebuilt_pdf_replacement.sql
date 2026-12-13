-- Rebuilt PDF reports (lib/media/pdf-rebuild.ts) are stored as 'accepted' because the
-- server produced every byte. Replacing an existing report must accept that status too.
-- 'pending' stays allowed so the existing scanner hook keeps working; 'blocked' never is.
create or replace function public.archive_replace_draft_media(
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
    or (previous.media_type = 'report_pdf' and (p_mime_type <> 'application/pdf' or p_validation_status not in ('pending', 'accepted'))) then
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

revoke all on function public.archive_replace_draft_media(uuid,uuid,uuid,text,text,text,bigint,public.media_validation_status) from public, anon, authenticated;
grant execute on function public.archive_replace_draft_media(uuid,uuid,uuid,text,text,text,bigint,public.media_validation_status) to service_role;
