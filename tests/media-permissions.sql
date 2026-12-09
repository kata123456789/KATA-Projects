-- Run only on a confirmed disposable project. All fixtures roll back.
begin;
insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at) values
('44444444-4444-4444-8444-444444444441', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'media-a@example.invalid', 'x', now(), now(), now()),
('44444444-4444-4444-8444-444444444442', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'media-b@example.invalid', 'x', now(), now(), now()),
('44444444-4444-4444-8444-444444444443', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'media-admin@example.invalid', 'x', now(), now(), now());
update public.profiles set role = 'admin' where id = '44444444-4444-4444-8444-444444444443';
insert into public.projects (id, owner_id, slug) values
('55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444441', 'media-draft-test'),
('55555555-5555-4555-8555-555555555552', '44444444-4444-4444-8444-444444444441', 'media-pending-test');
insert into public.project_revisions (id, project_id, revision_no, title) values
('66666666-6666-4666-8666-666666666661', '55555555-5555-4555-8555-555555555551', 1, 'Media draft');
insert into public.project_revisions (id, project_id, revision_no, title, category_id,
  project_year, summary, problem_statement, objectives, methodology, results,
  conclusion, originality_attested_at, submitted_at) values
('66666666-6666-4666-8666-666666666662', '55555555-5555-4555-8555-555555555552', 1,
 'Media pending test', (select id from public.categories where slug = 'biology'),
 2026, repeat('Pending media summary. ', 3), 'Problem', 'Objectives', 'Method',
 'Results', 'Conclusion', now(), now());
insert into public.project_media (id, revision_id, media_type, storage_key,
  original_filename, mime_type, size_bytes, validation_status) values
('77777777-7777-4777-8777-777777777771', '66666666-6666-4666-8666-666666666661',
 'image', '44444444-4444-4444-8444-444444444441/55555555-5555-4555-8555-555555555551/66666666-6666-4666-8666-666666666661/77777777-7777-4777-8777-777777777771.jpg',
 'draft.jpg', 'image/jpeg', 100, 'accepted'),
('77777777-7777-4777-8777-777777777772', '66666666-6666-4666-8666-666666666662',
 'image', '44444444-4444-4444-8444-444444444441/55555555-5555-4555-8555-555555555552/66666666-6666-4666-8666-666666666662/77777777-7777-4777-8777-777777777772.jpg',
 'pending.jpg', 'image/jpeg', 100, 'accepted');
update public.project_revisions set status = 'pending_review'
where id = '66666666-6666-4666-8666-666666666662';

-- Anonymous cannot invoke the internal checker or read pending Storage objects.
set local role anon;
do $$ begin
  begin
    perform archive_internal.can_read_media_object(
      '44444444-4444-4444-8444-444444444441/55555555-5555-4555-8555-555555555552/66666666-6666-4666-8666-666666666662/77777777-7777-4777-8777-777777777772.jpg');
    raise exception 'guest could invoke private Storage checker';
  exception when insufficient_privilege then null; end;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '44444444-4444-4444-8444-444444444442', true);
do $$ begin
  if archive_internal.can_read_media_object(
      '44444444-4444-4444-8444-444444444441/55555555-5555-4555-8555-555555555551/66666666-6666-4666-8666-666666666661/77777777-7777-4777-8777-777777777771.jpg')
    or archive_internal.can_read_media_object(
      '44444444-4444-4444-8444-444444444441/55555555-5555-4555-8555-555555555552/66666666-6666-4666-8666-666666666662/77777777-7777-4777-8777-777777777772.jpg') then
    raise exception 'other student could read private draft or pending media';
  end if;
end $$;
select set_config('request.jwt.claim.sub', '44444444-4444-4444-8444-444444444441', true);
do $$ begin
  if not archive_internal.can_read_media_object(
      '44444444-4444-4444-8444-444444444441/55555555-5555-4555-8555-555555555551/66666666-6666-4666-8666-666666666661/77777777-7777-4777-8777-777777777771.jpg') then
    raise exception 'owner could not read own draft';
  end if;
end $$;
select set_config('request.jwt.claim.sub', '44444444-4444-4444-8444-444444444443', true);
do $$ begin
  if archive_internal.can_read_media_object(
      '44444444-4444-4444-8444-444444444441/55555555-5555-4555-8555-555555555551/66666666-6666-4666-8666-666666666661/77777777-7777-4777-8777-777777777771.jpg')
    or not archive_internal.can_read_media_object(
      '44444444-4444-4444-8444-444444444441/55555555-5555-4555-8555-555555555552/66666666-6666-4666-8666-666666666662/77777777-7777-4777-8777-777777777772.jpg') then
    raise exception 'admin review read scope incorrect';
  end if;
end $$;
reset role;
do $$ begin
  if (select public from storage.buckets where id = 'project-media') then
    raise exception 'media bucket is public';
  end if;
  if exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
    and cmd in ('INSERT', 'UPDATE', 'DELETE') and roles && array['authenticated']::name[]
    and policyname like 'zsa_media%') then
    raise exception 'client Storage write policy exists';
  end if;
end $$;
rollback;
