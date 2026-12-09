-- Server-mediated uploads/deletes only. The private bucket has no anonymous
-- read or authenticated write policy. This read policy is defense in depth.
update storage.buckets
set public = false,
    file_size_limit = 15728640,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
where id = 'project-media';

-- The API role has no grant on project_media.storage_key. This non-exposed,
-- narrowly scoped function returns a boolean, never a private object path.
create function archive_internal.can_read_media_object(object_name text)
returns boolean language sql stable security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and exists (
      select 1 from public.project_media m
      join public.project_revisions r on r.id = m.revision_id
      join public.projects p on p.id = r.project_id
      join public.profiles actor on actor.id = (select auth.uid())
      where m.storage_key = object_name
        and object_name ~
          '^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/){3}[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|png|webp|pdf)$'
        and split_part(object_name, '/', 1) = p.owner_id::text
        and split_part(object_name, '/', 2) = p.id::text
        and split_part(object_name, '/', 3) = r.id::text
        and actor.account_status = 'active'
        and (
          (actor.role = 'student' and p.owner_id = actor.id and m.validation_status <> 'blocked')
          or (actor.role = 'admin' and r.status <> 'draft')
        )
    );
$$;
revoke all on function archive_internal.can_read_media_object(text) from public;
grant execute on function archive_internal.can_read_media_object(text) to authenticated;

drop policy if exists zsa_media_owner_admin_read on storage.objects;
create policy zsa_media_owner_admin_read on storage.objects
for select to authenticated
using (
  bucket_id = 'project-media'
  and (select archive_internal.can_read_media_object(name))
);
