-- Withdraw and delete (migration 20261220090000). Run only on the designated
-- disposable archive. All rows roll back.
begin;

do $$ begin
  if has_function_privilege('anon', 'public.archive_withdraw_project(uuid,uuid)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.archive_withdraw_project(uuid,uuid)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.archive_withdraw_project(uuid,uuid)', 'EXECUTE')
    or has_function_privilege('anon', 'public.archive_delete_project(uuid,uuid)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.archive_delete_project(uuid,uuid)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.archive_delete_project(uuid,uuid)', 'EXECUTE') then
    raise exception 'withdraw/delete RPC privileges are unsafe';
  end if;
end $$;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at) values
('71717171-7171-4171-8171-717171717171', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'lifecycle-owner@example.invalid', 'x', now(), now(), now()),
('72727272-7272-4272-8272-727272727272', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'lifecycle-other@example.invalid', 'x', now(), now(), now()),
('73737373-7373-4373-8373-737373737373', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'lifecycle-admin@example.invalid', 'x', now(), now(), now());
update public.profiles set role = 'admin' where id = '73737373-7373-4373-8373-737373737373';

-- P1 published (rev 1 approved, with a saved bookmark), P2 a never-submitted
-- draft with a file, P3 unpublished by an administrator.
insert into public.projects (id,owner_id,slug) values
('74747474-7474-4474-8474-747474747401','71717171-7171-4171-8171-717171717171','lifecycle-published-test'),
('74747474-7474-4474-8474-747474747402','71717171-7171-4171-8171-717171717171','lifecycle-draft-test'),
('74747474-7474-4474-8474-747474747403','71717171-7171-4171-8171-717171717171','lifecycle-unpublished-test');
insert into public.project_revisions (id,project_id,revision_no,title,category_id,
  project_year,summary,problem_statement,objectives,methodology,results,conclusion,
  author_byline,originality_attested_at,submitted_at,status) values
('75757575-7575-4575-8575-757575757501','74747474-7474-4474-8474-747474747401',1,
 'Lifecycle approved text',(select id from public.categories where slug='biology'),2026,
 repeat('An approved project summary. ',3),repeat('Problem details. ',2),
 repeat('Objective details. ',2),repeat('Method details. ',2),
 repeat('Result details. ',2),repeat('Conclusion details. ',2),
 'Test Author',now(),now(),'draft'),
('75757575-7575-4575-8575-757575757503','74747474-7474-4474-8474-747474747403',1,
 'Lifecycle unpublished text',(select id from public.categories where slug='biology'),2026,
 repeat('An approved project summary. ',3),repeat('Problem details. ',2),
 repeat('Objective details. ',2),repeat('Method details. ',2),
 repeat('Result details. ',2),repeat('Conclusion details. ',2),
 'Test Author',now(),now(),'draft');
insert into public.project_revisions (id,project_id,revision_no,title) values
('75757575-7575-4575-8575-757575757502','74747474-7474-4474-8474-747474747402',1,'Draft only');
insert into public.project_media (id,revision_id,media_type,storage_key,original_filename,
  mime_type,size_bytes,validation_status) values
('76767676-7676-4676-8676-767676767602','75757575-7575-4575-8575-757575757502',
 'image','lifecycle/private/draft.jpg','draft.jpg','image/jpeg',100,'accepted');
update public.project_revisions set status='pending_review' where id in
  ('75757575-7575-4575-8575-757575757501','75757575-7575-4575-8575-757575757503');
update public.project_revisions set status='approved' where id in
  ('75757575-7575-4575-8575-757575757501','75757575-7575-4575-8575-757575757503');
insert into public.moderation_reviews (revision_id,admin_id,decision) values
('75757575-7575-4575-8575-757575757501','73737373-7373-4373-8373-737373737373','approved'),
('75757575-7575-4575-8575-757575757503','73737373-7373-4373-8373-737373737373','approved');
update public.projects set publication_state='published',
  published_revision_id=case id when '74747474-7474-4474-8474-747474747401' then '75757575-7575-4575-8575-757575757501'::uuid
    else '75757575-7575-4575-8575-757575757503'::uuid end,
  first_published_at=now(),last_published_at=now()
  where id in ('74747474-7474-4474-8474-747474747401','74747474-7474-4474-8474-747474747403');
update public.projects set publication_state='unpublished' where id='74747474-7474-4474-8474-747474747403';
insert into public.saved_projects (user_id,project_id) values
('72727272-7272-4272-8272-727272727272','74747474-7474-4474-8474-747474747401');

set local role service_role;
do $$ declare result jsonb; begin
  select public.archive_withdraw_project('74747474-7474-4474-8474-747474747401','72727272-7272-4272-8272-727272727272') into result;
  if result->>'code' <> 'not_found' then raise exception 'another student withdrew: %', result; end if;
  select public.archive_delete_project('74747474-7474-4474-8474-747474747402','72727272-7272-4272-8272-727272727272') into result;
  if result->>'code' <> 'not_found' then raise exception 'another student deleted: %', result; end if;
  select public.archive_withdraw_project('74747474-7474-4474-8474-747474747401','73737373-7373-4373-8373-737373737373') into result;
  if result->>'code' <> 'unauthorized' then raise exception 'an admin used the student routine: %', result; end if;
  select public.archive_delete_project('74747474-7474-4474-8474-747474747401','71717171-7171-4171-8171-717171717171') into result;
  if result->>'code' <> 'published' then raise exception 'published project deleted before withdrawal: %', result; end if;
  select public.archive_withdraw_project('74747474-7474-4474-8474-747474747403','71717171-7171-4171-8171-717171717171') into result;
  if result->>'code' <> 'unpublished' then raise exception 'unpublished project withdrawn: %', result; end if;
  select public.archive_delete_project('74747474-7474-4474-8474-747474747403','71717171-7171-4171-8171-717171717171') into result;
  if result->>'code' <> 'unpublished' then raise exception 'unpublished project deleted: %', result; end if;
end $$;
reset role;

-- A pending update blocks withdrawal (an approval would republish it).
insert into public.project_revisions (id,project_id,revision_no,title,category_id,
  project_year,summary,problem_statement,objectives,methodology,results,conclusion,
  author_byline,originality_attested_at,submitted_at,status) values
('75757575-7575-4575-8575-757575757504','74747474-7474-4474-8474-747474747401',2,
 'Lifecycle pending update',(select id from public.categories where slug='biology'),2026,
 repeat('An approved project summary. ',3),repeat('Problem details. ',2),
 repeat('Objective details. ',2),repeat('Method details. ',2),
 repeat('Result details. ',2),repeat('Conclusion details. ',2),
 'Test Author',now(),now(),'draft');
update public.project_revisions set status='pending_review' where id='75757575-7575-4575-8575-757575757504';
set local role service_role;
do $$ declare result jsonb; begin
  select public.archive_withdraw_project('74747474-7474-4474-8474-747474747401','71717171-7171-4171-8171-717171717171') into result;
  if result->>'code' <> 'in_review' then raise exception 'withdrawn during review: %', result; end if;
end $$;
reset role;
update public.project_revisions set status='rejected' where id='75757575-7575-4575-8575-757575757504';
insert into public.moderation_reviews (revision_id,admin_id,decision,feedback) values
('75757575-7575-4575-8575-757575757504','73737373-7373-4373-8373-737373737373','rejected','Not suitable as written.');

set local role service_role;
do $$ declare result jsonb; begin
  select public.archive_withdraw_project('74747474-7474-4474-8474-747474747401','71717171-7171-4171-8171-717171717171') into result;
  if result->>'ok' <> 'true' or result->>'withdrawn' <> 'true' then raise exception 'withdraw failed: %', result; end if;
  select public.archive_withdraw_project('74747474-7474-4474-8474-747474747401','71717171-7171-4171-8171-717171717171') into result;
  if result->>'ok' <> 'true' or result->>'withdrawn' <> 'false' then raise exception 'withdraw retry not idempotent: %', result; end if;
end $$;
reset role;
do $$ begin
  if (select publication_state::text from public.projects where id='74747474-7474-4474-8474-747474747401') <> 'not_published'
    or (select published_revision_id from public.projects where id='74747474-7474-4474-8474-747474747401') is not null
    or exists (select 1 from public.public_project_content where slug='lifecycle-published-test')
    or (select count(*) from public.audit_events where subject_id='74747474-7474-4474-8474-747474747401' and action='project.withdrawn') <> 1 then
    raise exception 'withdrawal left the project public or unaudited';
  end if;
end $$;
set local role anon;
do $$ begin
  if exists (select 1 from public.projects where id='74747474-7474-4474-8474-747474747401') then
    raise exception 'anonymous visitor still sees a withdrawn project'; end if;
end $$;
reset role;

-- The application then prepares a draft from the approved version.
insert into public.project_revisions (id,project_id,revision_no,title)
  values ('75757575-7575-4575-8575-757575757505','74747474-7474-4474-8474-747474747401',3,'Lifecycle approved text');

-- Deleting a project with history keeps the submitted record, removes the draft.
set local role service_role;
do $$ declare result jsonb; begin
  select public.archive_delete_project('74747474-7474-4474-8474-747474747401','71717171-7171-4171-8171-717171717171') into result;
  if result->>'ok' <> 'true' or result->>'mode' <> 'retained' then raise exception 'retained delete failed: %', result; end if;
  select public.archive_delete_project('74747474-7474-4474-8474-747474747401','71717171-7171-4171-8171-717171717171') into result;
  if result->>'code' <> 'not_found' then raise exception 'deleted project deleted twice: %', result; end if;
  select public.archive_withdraw_project('74747474-7474-4474-8474-747474747401','71717171-7171-4171-8171-717171717171') into result;
  if result->>'code' <> 'not_found' then raise exception 'deleted project withdrawn: %', result; end if;
  select public.archive_delete_project('74747474-7474-4474-8474-747474747402','71717171-7171-4171-8171-717171717171') into result;
  if result->>'ok' <> 'true' or result->>'mode' <> 'erased'
    or result->'storage_keys' <> '["lifecycle/private/draft.jpg"]'::jsonb then raise exception 'draft erase failed: %', result; end if;
end $$;
reset role;
do $$ begin
  if (select deleted_at from public.projects where id='74747474-7474-4474-8474-747474747401') is null
    or exists (select 1 from public.project_revisions where id='75757575-7575-4575-8575-757575757505')
    or (select count(*) from public.project_revisions where project_id='74747474-7474-4474-8474-747474747401') <> 2
    or (select count(*) from public.moderation_reviews where revision_id in
      ('75757575-7575-4575-8575-757575757501','75757575-7575-4575-8575-757575757504')) <> 2
    or exists (select 1 from public.saved_projects where project_id='74747474-7474-4474-8474-747474747401') then
    raise exception 'retained delete changed history or kept the draft/bookmarks';
  end if;
  if exists (select 1 from public.projects where id='74747474-7474-4474-8474-747474747402')
    or exists (select 1 from public.project_revisions where project_id='74747474-7474-4474-8474-747474747402')
    or exists (select 1 from public.project_media where id='76767676-7676-4676-8676-767676767602')
    or (select count(*) from public.audit_events where action='project.deleted' and subject_id in
      ('74747474-7474-4474-8474-747474747401','74747474-7474-4474-8474-747474747402')) <> 2 then
    raise exception 'draft erase left rows or no audit event';
  end if;
end $$;

-- Deletion is final and cannot be republished.
do $$ begin
  begin
    update public.projects set deleted_at = null where id='74747474-7474-4474-8474-747474747401';
    raise exception 'undelete allowed';
  exception when raise_exception then
    if sqlerrm = 'undelete allowed' then raise; end if;
  end;
  begin
    insert into public.project_revisions (project_id,revision_no,title)
      values ('74747474-7474-4474-8474-747474747401',9,'After deletion');
    raise exception 'revision added to deleted project';
  exception when raise_exception then
    if sqlerrm = 'revision added to deleted project' then raise; end if;
  end;
end $$;

-- The owner no longer sees the deleted project or its history; an admin does.
set local role authenticated;
select set_config('request.jwt.claim.sub','71717171-7171-4171-8171-717171717171',true);
do $$ begin
  if exists (select 1 from public.projects where id='74747474-7474-4474-8474-747474747401')
    or exists (select 1 from public.project_revisions where project_id='74747474-7474-4474-8474-747474747401')
    or exists (select 1 from public.moderation_reviews where revision_id='75757575-7575-4575-8575-757575757501') then
    raise exception 'owner still sees a deleted project';
  end if;
  if not exists (select 1 from public.projects where id='74747474-7474-4474-8474-747474747403') then
    raise exception 'owner lost an unrelated project';
  end if;
end $$;
select set_config('request.jwt.claim.sub','73737373-7373-4373-8373-737373737373',true);
do $$ begin
  if not exists (select 1 from public.projects where id='74747474-7474-4474-8474-747474747401')
    or (select count(*) from public.project_revisions where project_id='74747474-7474-4474-8474-747474747401') <> 2 then
    raise exception 'admin lost the retained history';
  end if;
end $$;
reset role;

rollback;
