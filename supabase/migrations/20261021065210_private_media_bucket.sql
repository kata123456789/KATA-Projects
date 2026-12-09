-- The previous project's temporary cleanup policies must never survive reset.
drop policy if exists zsa_temporary_reset_delete on storage.objects;
drop policy if exists zsa_temporary_reset_select on storage.objects;
drop policy if exists zsa_temporary_bucket_select on storage.buckets;
drop policy if exists zsa_temporary_bucket_delete on storage.buckets;

-- All media remains private until Prompt 09 adds reviewed upload and delivery flows.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-media',
  'project-media',
  false,
  15728640,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
);
