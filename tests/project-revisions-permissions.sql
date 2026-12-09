-- Run only on the designated disposable archive. All rows roll back.
begin;

do $$ begin
  if has_function_privilege('anon', 'public.archive_start_updated_revision(uuid,uuid,uuid,uuid,jsonb)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.archive_start_updated_revision(uuid,uuid,uuid,uuid,jsonb)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.archive_start_updated_revision(uuid,uuid,uuid,uuid,jsonb)', 'EXECUTE') then
    raise exception 'revision RPC privileges are unsafe';
  end if;
end $$;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at) values
('81818181-8181-4181-8181-818181818181', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'revision-owner@example.invalid', 'x', now(), now(), now()),
('82828282-8282-4282-8282-828282828282', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'revision-other@example.invalid', 'x', now(), now(), now()),
('83838383-8383-4383-8383-838383838383', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'revision-admin@example.invalid', 'x', now(), now(), now());
update public.profiles set role = 'admin' where id = '83838383-8383-4383-8383-838383838383';

insert into public.projects (id,owner_id,slug) values
('84848484-8484-4484-8484-848484848484','81818181-8181-4181-8181-818181818181','revision-published-test'),
('85858585-8585-4585-8585-858585858585','81818181-8181-4181-8181-818181818181','revision-feedback-test');
insert into public.project_revisions (id,project_id,revision_no,title,category_id,
  project_year,summary,problem_statement,objectives,methodology,results,conclusion,
  author_byline,originality_attested_at,submitted_at,status) values
('86868686-8686-4686-8686-868686868686','84848484-8484-4484-8484-848484848484',1,
 'Original approved text',(select id from public.categories where slug='biology'),2026,
 repeat('An approved project summary. ',3),repeat('Original problem details. ',2),
 repeat('Original objective details. ',2),repeat('Original method details. ',2),
 repeat('Original result details. ',2),repeat('Original conclusion details. ',2),
 'Test Author',now(),now(),'draft'),
('87878787-8787-4787-8787-878787878787','85858585-8585-4585-8585-858585858585',1,
 'Returned research version',(select id from public.categories where slug='biology'),2026,
 repeat('A returned project summary. ',3),repeat('Original problem details. ',2),
 repeat('Original objective details. ',2),repeat('Original method details. ',2),
 repeat('Original result details. ',2),repeat('Original conclusion details. ',2),
 'Test Author',now(),now(),'draft');
insert into public.project_media (id,revision_id,media_type,storage_key,original_filename,
  mime_type,size_bytes,alt_text,is_cover,sort_order,validation_status) values
('88888888-8888-4888-8888-888888888888','86868686-8686-4686-8686-868686868686',
 'image','original/private/approved.jpg','approved.jpg','image/jpeg',100,
 'Original image',true,0,'accepted');
update public.project_revisions set status='pending_review' where id in
  ('86868686-8686-4686-8686-868686868686','87878787-8787-4787-8787-878787878787');
update public.project_revisions set status='approved' where id='86868686-8686-4686-8686-868686868686';
update public.project_revisions set status='changes_requested' where id='87878787-8787-4787-8787-878787878787';
insert into public.moderation_reviews (revision_id,admin_id,decision,feedback) values
('86868686-8686-4686-8686-868686868686','83838383-8383-4383-8383-838383838383','approved',null),
('87878787-8787-4787-8787-878787878787','83838383-8383-4383-8383-838383838383',
 'changes_requested','Clarify the measurement method.');
update public.projects set publication_state='published',
  published_revision_id='86868686-8686-4686-8686-868686868686',
  first_published_at=now(),last_published_at=now()
  where id='84848484-8484-4484-8484-848484848484';

set local role service_role;
do $$ declare result jsonb; copied jsonb := jsonb_build_array(jsonb_build_object(
  'source_id','88888888-8888-4888-8888-888888888888',
  'id','89898989-8989-4989-8989-898989898989',
  'storage_key','81818181-8181-4181-8181-818181818181/84848484-8484-4484-8484-848484848484/90909090-9090-4090-8090-909090909090/89898989-8989-4989-8989-898989898989.jpg')); begin
  select public.archive_start_updated_revision(
    '84848484-8484-4484-8484-848484848484','82828282-8282-4282-8282-828282828282',
    '86868686-8686-4686-8686-868686868686','90909090-9090-4090-8090-909090909090',copied) into result;
  if result->>'code' <> 'not_found' then raise exception 'foreign user could create version: %',result; end if;
  select public.archive_start_updated_revision(
    '84848484-8484-4484-8484-848484848484','81818181-8181-4181-8181-818181818181',
    '86868686-8686-4686-8686-868686868686','90909090-9090-4090-8090-909090909090','[]') into result;
  if result->>'code' <> 'invalid_media' then raise exception 'missing media copy was accepted: %',result; end if;
  select public.archive_start_updated_revision(
    '84848484-8484-4484-8484-848484848484','81818181-8181-4181-8181-818181818181',
    '86868686-8686-4686-8686-868686868686','90909090-9090-4090-8090-909090909090',copied) into result;
  if result->>'ok' <> 'true' or result->>'created' <> 'true' then raise exception 'updated draft failed: %',result; end if;
  select public.archive_start_updated_revision(
    '84848484-8484-4484-8484-848484848484','81818181-8181-4181-8181-818181818181',
    '86868686-8686-4686-8686-868686868686','91919191-9191-4191-8191-919191919191','[]') into result;
  if result->>'revision_id' <> '90909090-9090-4090-8090-909090909090'
    or result->>'created' <> 'false' then raise exception 'retry created duplicate: %',result; end if;
  select public.archive_start_updated_revision(
    '85858585-8585-4585-8585-858585858585','81818181-8181-4181-8181-818181818181',
    '87878787-8787-4787-8787-878787878787','92929292-9292-4292-8292-929292929292','[]') into result;
  if result->>'ok' <> 'true' then raise exception 'feedback revision failed: %',result; end if;
end $$;
reset role;

do $$ begin
  if (select count(*) from public.project_revisions where project_id='84848484-8484-4484-8484-848484848484') <> 2
    or (select revision_no from public.project_revisions where id='90909090-9090-4090-8090-909090909090') <> 2
    or (select title from public.project_revisions where id='90909090-9090-4090-8090-909090909090') <> 'Original approved text'
    or (select count(*) from public.project_media where revision_id='90909090-9090-4090-8090-909090909090') <> 1
    or (select storage_key from public.project_media where id='88888888-8888-4888-8888-888888888888') <> 'original/private/approved.jpg'
    or (select title from public.public_project_content where slug='revision-published-test') <> 'Original approved text'
    or (select count(*) from public.audit_events where subject_id='90909090-9090-4090-8090-909090909090') <> 1 then
    raise exception 'draft or public snapshot was altered incorrectly';
  end if;
  if (select feedback from public.moderation_reviews where revision_id='87878787-8787-4787-8787-878787878787')
    <> 'Clarify the measurement method.' then raise exception 'feedback changed'; end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','81818181-8181-4181-8181-818181818181',true);
do $$ begin
  if (select count(*) from public.moderation_reviews where revision_id='87878787-8787-4787-8787-878787878787') <> 1 then
    raise exception 'owner cannot read review feedback'; end if;
end $$;
select set_config('request.jwt.claim.sub','82828282-8282-4282-8282-828282828282',true);
do $$ begin
  if (select count(*) from public.moderation_reviews where revision_id='87878787-8787-4787-8787-878787878787') <> 0 then
    raise exception 'other student read private feedback'; end if;
end $$;
select set_config('request.jwt.claim.sub','83838383-8383-4383-8383-838383838383',true);
do $$ begin
  if (select count(*) from public.moderation_reviews where revision_id='87878787-8787-4787-8787-878787878787') <> 1 then
    raise exception 'admin cannot read feedback'; end if;
end $$;
reset role;

-- After a new draft is submitted, the previous approved text and media still
-- sit behind the public pointer until an administrator approves a successor.
update public.project_revisions set title='Updated approved text'
  where id='90909090-9090-4090-8090-909090909090';
set local role service_role;
do $$ declare result jsonb; begin
  select public.archive_submit_project_revision(
    '84848484-8484-4484-8484-848484848484','90909090-9090-4090-8090-909090909090',
    '81818181-8181-4181-8181-818181818181','New Author',true) into result;
  if result->>'ok' <> 'true' then raise exception 'updated draft did not submit: %',result; end if;
  select public.archive_start_updated_revision(
    '84848484-8484-4484-8484-848484848484','81818181-8181-4181-8181-818181818181',
    '90909090-9090-4090-8090-909090909090','93939393-9393-4393-8393-939393939393','[]') into result;
  if result->>'code' <> 'in_review' then raise exception 'second in-review version allowed: %',result; end if;
end $$;
reset role;
do $$ begin
  if (select title from public.public_project_content where slug='revision-published-test') <> 'Original approved text'
    or (select published_revision_id from public.projects where slug='revision-published-test')
      <> '86868686-8686-4686-8686-868686868686'
    or (select id from public.public_project_media where revision_id='86868686-8686-4686-8686-868686868686')
      <> '88888888-8888-4888-8888-888888888888' then
    raise exception 'pending update leaked into public content or media';
  end if;
end $$;

-- Approval is the only point at which the public pointer may move.
update public.project_revisions set status='approved'
  where id='90909090-9090-4090-8090-909090909090';
insert into public.moderation_reviews (revision_id,admin_id,decision) values
('90909090-9090-4090-8090-909090909090','83838383-8383-4383-8383-838383838383','approved');
update public.projects set published_revision_id='90909090-9090-4090-8090-909090909090',
  last_published_at=now() where id='84848484-8484-4484-8484-848484848484';
do $$ begin
  if (select title from public.public_project_content where slug='revision-published-test') <> 'Updated approved text'
    or (select id from public.public_project_media where revision_id='90909090-9090-4090-8090-909090909090')
      <> '89898989-8989-4989-8989-898989898989'
    or (select title from public.project_revisions where id='86868686-8686-4686-8686-868686868686')
      <> 'Original approved text' then
    raise exception 'approval did not switch exactly to the new immutable snapshot';
  end if;
end $$;

rollback;
