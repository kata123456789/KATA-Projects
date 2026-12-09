-- Run only on the designated disposable project after media_editor_mutations.
-- All fixtures and changes roll back.
begin;
do $$ begin
  if has_function_privilege('anon', 'public.archive_update_draft_media(uuid,text,uuid,text,uuid[])', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.archive_update_draft_media(uuid,text,uuid,text,uuid[])', 'EXECUTE')
    or has_function_privilege('anon', 'public.archive_replace_draft_media(uuid,uuid,uuid,text,text,text,bigint,public.media_validation_status)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.archive_replace_draft_media(uuid,uuid,uuid,text,text,text,bigint,public.media_validation_status)', 'EXECUTE') then
    raise exception 'browser role can invoke a media mutation';
  end if;
end $$;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at) values
('44444444-4444-4444-8444-444444444451', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'media-editor@example.invalid', 'x', now(), now(), now());
insert into public.projects (id, owner_id, slug) values
('55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444451', 'media-editor-test');
insert into public.project_revisions (id, project_id, revision_no, title) values
('66666666-6666-4666-8666-666666666651', '55555555-5555-4555-8555-555555555551', 1, 'Media editor test');
insert into public.project_media (id, revision_id, media_type, storage_key,
  original_filename, mime_type, size_bytes, validation_status, sort_order) values
('77777777-7777-4777-8777-777777777751', '66666666-6666-4666-8666-666666666651',
 'image', 'test/cover.jpg', 'cover.jpg', 'image/jpeg', 100, 'accepted', 0),
('77777777-7777-4777-8777-777777777752', '66666666-6666-4666-8666-666666666651',
 'image', 'test/apparatus.png', 'apparatus.png', 'image/png', 200, 'accepted', 1);

set local role service_role;
select public.archive_update_draft_media('66666666-6666-4666-8666-666666666651', 'cover',
  '77777777-7777-4777-8777-777777777751', null, null);
select public.archive_update_draft_media('66666666-6666-4666-8666-666666666651', 'alt',
  '77777777-7777-4777-8777-777777777751', '  Prototype  ', null);
select public.archive_update_draft_media('66666666-6666-4666-8666-666666666651', 'order',
  null, null, array['77777777-7777-4777-8777-777777777752', '77777777-7777-4777-8777-777777777751']::uuid[]);
do $$ begin
  if not exists (select 1 from public.project_media where id = '77777777-7777-4777-8777-777777777751'
    and is_cover and sort_order = 1 and alt_text = 'Prototype') then
    raise exception 'cover, order or alt update failed';
  end if;
end $$;
select public.archive_replace_draft_media(
  '66666666-6666-4666-8666-666666666651', '77777777-7777-4777-8777-777777777751',
  '77777777-7777-4777-8777-777777777753', 'test/new-cover.webp', 'new-cover.webp',
  'image/webp', 150, 'accepted');
do $$ begin
  if exists (select 1 from public.project_media where id = '77777777-7777-4777-8777-777777777751')
    or not exists (select 1 from public.project_media where id = '77777777-7777-4777-8777-777777777753'
      and is_cover and sort_order = 1 and alt_text = 'Prototype') then
    raise exception 'atomic replacement did not preserve metadata';
  end if;
end $$;
reset role;
rollback;
