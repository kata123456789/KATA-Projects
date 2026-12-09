-- Run only on the designated disposable archive. Every fixture is rolled back.
begin;

do $$ begin
  if has_function_privilege('anon', 'public.archive_submit_project_revision(uuid,uuid,uuid,text,boolean)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.archive_submit_project_revision(uuid,uuid,uuid,text,boolean)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.archive_submit_project_revision(uuid,uuid,uuid,text,boolean)', 'EXECUTE') then
    raise exception 'submission RPC privileges are unsafe';
  end if;
end $$;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at) values
('41414141-4141-4141-8141-414141414141', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'submit-a@example.invalid', 'x', now(), now(), now()),
('42424242-4242-4242-8242-424242424242', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'submit-b@example.invalid', 'x', now(), now(), now()),
('43434343-4343-4343-8343-434343434343', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'submit-admin@example.invalid', 'x', now(), now(), now());
update public.profiles set role = 'admin' where id = '43434343-4343-4343-8343-434343434343';

insert into public.projects (id, owner_id, slug) values
('51515151-5151-4151-8151-515151515151', '41414141-4141-4141-8141-414141414141', 'submission-incomplete-test'),
('52525252-5252-4252-8252-525252525252', '41414141-4141-4141-8141-414141414141', 'submission-complete-test'),
('53535353-5353-4353-8353-535353535353', '41414141-4141-4141-8141-414141414141', 'submission-media-test'),
('54545454-5454-4454-8454-545454545454', '41414141-4141-4141-8141-414141414141', 'submission-pointer-test');

insert into public.project_revisions (id, project_id, revision_no) values
('61616161-6161-4161-8161-616161616161', '51515151-5151-4151-8151-515151515151', 1);
insert into public.project_revisions (id, project_id, revision_no, title, category_id,
  project_year, summary, problem_statement, objectives, methodology, results, conclusion) values
('62626262-6262-4262-8262-626262626262', '52525252-5252-4252-8252-525252525252', 1,
 'Submission complete test', (select id from public.categories where slug = 'biology'),
 2026, repeat('A measured science project summary. ', 2),
 'This is a meaningful problem statement.', 'The project has specific objectives.',
 'We used a documented experimental method.', 'The measurements gave clear results.',
 'These results support a careful conclusion.'),
('63636363-6363-4363-8363-636363636363', '53535353-5353-4353-8353-535353535353', 1,
 'Submission media test', (select id from public.categories where slug = 'biology'),
 2026, repeat('A measured science project summary. ', 2),
 'This is a meaningful problem statement.', 'The project has specific objectives.',
 'We used a documented experimental method.', 'The measurements gave clear results.',
 'These results support a careful conclusion.'),
('64646464-6464-4464-8464-646464646461', '54545454-5454-4454-8454-545454545454', 1,
 'Prior approved version', (select id from public.categories where slug = 'biology'),
 2026, repeat('Previously approved project summary. ', 2),
 'This is a meaningful problem statement.', 'The project has specific objectives.',
 'We used a documented experimental method.', 'The measurements gave clear results.',
 'These results support a careful conclusion.');
insert into public.project_media (id, revision_id, media_type, storage_key,
  original_filename, mime_type, size_bytes, validation_status) values
('71717171-7171-4171-8171-717171717171', '63636363-6363-4363-8363-636363636363',
 'report_pdf', 'submit-test/quarantined.pdf', 'quarantined.pdf', 'application/pdf', 100, 'pending');

set local role service_role;
do $$ declare result jsonb; begin
  select public.archive_submit_project_revision(
    '51515151-5151-4151-8151-515151515151', '61616161-6161-4161-8161-616161616161',
    '41414141-4141-4141-8141-414141414141', 'Student Author', true) into result;
  if result->>'code' <> 'validation' or not result->'errors' ? 'title' then
    raise exception 'incomplete draft was not rejected: %', result; end if;
  select public.archive_submit_project_revision(
    '52525252-5252-4252-8252-525252525252', '62626262-6262-4262-8262-626262626262',
    '42424242-4242-4242-8242-424242424242', 'Other student', true) into result;
  if result->>'code' <> 'not_found' then raise exception 'foreign actor could submit: %', result; end if;
  select public.archive_submit_project_revision(
    '53535353-5353-4353-8353-535353535353', '63636363-6363-4363-8363-636363636363',
    '41414141-4141-4141-8141-414141414141', 'Student Author', true) into result;
  if result->>'code' <> 'validation' or not result->'errors' ? 'media' then
    raise exception 'pending attached media was not rejected: %', result; end if;
  select public.archive_submit_project_revision(
    '52525252-5252-4252-8252-525252525252', '62626262-6262-4262-8262-626262626262',
    '41414141-4141-4141-8141-414141414141', 'Test Pseudonym', false) into result;
  if result->>'code' <> 'validation' or not result->'errors' ? 'originality' then
    raise exception 'missing originality assertion was accepted: %', result; end if;
  select public.archive_submit_project_revision(
    '52525252-5252-4252-8252-525252525252', '62626262-6262-4262-8262-626262626262',
    '41414141-4141-4141-8141-414141414141', 'Test Pseudonym', true) into result;
  if result->>'ok' <> 'true' then raise exception 'valid no-media draft failed: %', result; end if;
  select public.archive_submit_project_revision(
    '52525252-5252-4252-8252-525252525252', '62626262-6262-4262-8262-626262626262',
    '41414141-4141-4141-8141-414141414141', 'Test Pseudonym', true) into result;
  if result->>'code' <> 'already_submitted' then raise exception 'repeat submission did not conflict: %', result; end if;
end $$;
reset role;

do $$ begin
  if not exists (select 1 from public.project_revisions where id = '62626262-6262-4262-8262-626262626262'
    and status = 'pending_review' and submitted_at is not null and originality_attested_at is not null
    and author_byline = 'Test Pseudonym') then raise exception 'successful transition missing fields'; end if;
  if (select count(*) from public.audit_events where subject_id = '62626262-6262-4262-8262-626262626262'
    and action = 'revision.submitted') <> 1 then raise exception 'submission audit count incorrect'; end if;
  if exists (select 1 from public.projects where id = '52525252-5252-4252-8252-525252525252'
    and published_revision_id is not null) then raise exception 'submission published a project'; end if;
  if exists (select 1 from public.public_project_content where slug = 'submission-complete-test') then
    raise exception 'pending revision is publicly visible'; end if;
  if exists (select 1 from public.project_revisions where id in (
    '61616161-6161-4161-8161-616161616161', '63636363-6363-4363-8363-636363636363')
    and status <> 'draft') then raise exception 'rejected draft changed status'; end if;
  begin
    update public.project_revisions set title = 'Tampered version'
      where id = '62626262-6262-4262-8262-626262626262';
    raise exception 'submitted snapshot was mutable';
  exception when raise_exception then
    if sqlerrm <> 'submitted revision content is immutable' then raise; end if;
  end;
  begin
    insert into public.project_media (id,revision_id,media_type,storage_key,
      original_filename,mime_type,size_bytes,validation_status) values
    ('72727272-7272-4272-8272-727272727272','62626262-6262-4262-8262-626262626262',
     'image','submit-test/late.png','late.png','image/png',100,'accepted');
    raise exception 'submitted media was mutable';
  exception when raise_exception then
    if sqlerrm <> 'media changes require a draft revision' then raise; end if;
  end;
end $$;

-- Build a previously published snapshot, then submit its new draft. The
-- publication pointer must remain on revision 1 throughout review.
update public.project_revisions set status = 'pending_review', submitted_at = now(),
  originality_attested_at = now(), author_byline = 'Prior Author'
  where id = '64646464-6464-4464-8464-646464646461';
update public.project_revisions set status = 'approved'
  where id = '64646464-6464-4464-8464-646464646461';
insert into public.moderation_reviews (revision_id, admin_id, decision) values
('64646464-6464-4464-8464-646464646461', '43434343-4343-4343-8343-434343434343', 'approved');
update public.projects set publication_state = 'published',
  published_revision_id = '64646464-6464-4464-8464-646464646461',
  first_published_at = now(), last_published_at = now()
  where id = '54545454-5454-4454-8454-545454545454';
insert into public.project_revisions (id, project_id, revision_no, title, category_id,
  project_year, summary, problem_statement, objectives, methodology, results, conclusion) values
('64646464-6464-4464-8464-646464646462', '54545454-5454-4454-8454-545454545454', 2,
 'Pending updated version', (select id from public.categories where slug = 'biology'),
 2026, repeat('A newly updated project summary. ', 2),
 'This is a meaningful problem statement.', 'The project has specific objectives.',
 'We used a documented experimental method.', 'The measurements gave clear results.',
 'These results support a careful conclusion.');
set local role service_role;
do $$ declare result jsonb; begin
  select public.archive_submit_project_revision(
    '54545454-5454-4454-8454-545454545454', '64646464-6464-4464-8464-646464646462',
    '41414141-4141-4141-8141-414141414141', 'Update Author', true) into result;
  if result->>'ok' <> 'true' then raise exception 'update submission failed: %', result; end if;
end $$;
reset role;
do $$ begin
  if (select published_revision_id from public.projects where id = '54545454-5454-4454-8454-545454545454')
    <> '64646464-6464-4464-8464-646464646461' then raise exception 'public pointer changed on submission'; end if;
  if (select title from public.public_project_content where slug = 'submission-pointer-test')
    <> 'Prior approved version' then raise exception 'public view exposed pending update'; end if;
end $$;

rollback;
