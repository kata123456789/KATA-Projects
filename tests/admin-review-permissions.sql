-- Disposable archive only. The entire fixture and every decision roll back.
begin;

do $$ begin
  if not has_function_privilege('authenticated', 'public.review_revision(uuid,public.moderation_decision,text)', 'EXECUTE')
    or has_function_privilege('anon', 'public.review_revision(uuid,public.moderation_decision,text)', 'EXECUTE') then
    raise exception 'review RPC grants are incorrect';
  end if;
end $$;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at) values
('80111111-1111-4111-8111-111111111111','00000000-0000-0000-0000-000000000000','authenticated','authenticated','review-student@example.invalid','x',now(),now(),now()),
('80222222-2222-4222-8222-222222222222','00000000-0000-0000-0000-000000000000','authenticated','authenticated','review-admin-a@example.invalid','x',now(),now(),now()),
('80333333-3333-4333-8333-333333333333','00000000-0000-0000-0000-000000000000','authenticated','authenticated','review-admin-b@example.invalid','x',now(),now(),now());
update public.profiles set role='admin' where id in ('80222222-2222-4222-8222-222222222222','80333333-3333-4333-8333-333333333333');

insert into public.projects (id,owner_id,slug) values
('81111111-1111-4111-8111-111111111111','80111111-1111-4111-8111-111111111111','review-new-fixture'),
('81222222-2222-4222-8222-222222222222','80111111-1111-4111-8111-111111111111','review-update-fixture'),
('81333333-3333-4333-8333-333333333333','80111111-1111-4111-8111-111111111111','review-invalid-media-fixture');

insert into public.project_revisions (id,project_id,revision_no,status,title,category_id,
  project_year,summary,problem_statement,objectives,methodology,results,conclusion,
  author_byline,submitted_at,originality_attested_at) values
('82111111-1111-4111-8111-111111111111','81111111-1111-4111-8111-111111111111',1,'pending_review','New review fixture',(select id from public.categories where slug='engineering'),
 2026,repeat('This is a measured new project summary. ',2),repeat('The problem is documented. ',2),repeat('The objectives are documented. ',2),repeat('The method is documented. ',2),repeat('The results are documented. ',2),repeat('The conclusion is documented. ',2),'Test Author',now(),now()),
('82222222-2222-4222-8222-222222222221','81222222-2222-4222-8222-222222222222',1,'approved','Prior public review fixture',(select id from public.categories where slug='biology'),
 2026,repeat('This is the earlier public project summary. ',2),repeat('The problem is documented. ',2),repeat('The objectives are documented. ',2),repeat('The method is documented. ',2),repeat('The results are documented. ',2),repeat('The conclusion is documented. ',2),'Test Author',now(),now()),
('82222222-2222-4222-8222-222222222222','81222222-2222-4222-8222-222222222222',2,'pending_review','Pending updated review fixture',(select id from public.categories where slug='engineering'),
 2026,repeat('This is the pending updated project summary. ',2),repeat('The problem is documented. ',2),repeat('The objectives are documented. ',2),repeat('The method is documented. ',2),repeat('The results are documented. ',2),repeat('The conclusion is documented. ',2),'Test Author',now(),now()),
('82333333-3333-4333-8333-333333333333','81333333-3333-4333-8333-333333333333',1,'pending_review','Invalid media review fixture',(select id from public.categories where slug='engineering'),
 2026,repeat('This is a project with invalid attachment. ',2),repeat('The problem is documented. ',2),repeat('The objectives are documented. ',2),repeat('The method is documented. ',2),repeat('The results are documented. ',2),repeat('The conclusion is documented. ',2),'Test Author',now(),now());

insert into public.moderation_reviews (revision_id,admin_id,decision) values
('82222222-2222-4222-8222-222222222221','80222222-2222-4222-8222-222222222222','approved');
update public.projects set publication_state='published',
 published_revision_id='82222222-2222-4222-8222-222222222221',
 first_published_at='2026-10-20T12:00:00Z',last_published_at='2026-10-20T12:00:00Z'
 where id='81222222-2222-4222-8222-222222222222';

-- Corrupt a submitted attachment status to prove approval rechecks it.
alter table public.project_media disable trigger project_media_guard_change;
insert into public.project_media (id,revision_id,media_type,storage_key,original_filename,mime_type,size_bytes,validation_status)
 values ('83111111-1111-4111-8111-111111111111','82333333-3333-4333-8333-333333333333',
 'report_pdf','review-fixture/quarantined.pdf','quarantined.pdf','application/pdf',100,'pending');
alter table public.project_media enable trigger project_media_guard_change;

create temp table review_baseline as select
 (select count(*) from public.public_project_content) as total,
 (select project_count from public.public_category_counts() where slug='engineering') as engineering,
 (select project_count from public.public_category_counts() where slug='biology') as biology;

set local role authenticated;
select set_config('request.jwt.claim.sub','80111111-1111-4111-8111-111111111111',true);
do $$ begin
  begin
    perform public.review_revision('82111111-1111-4111-8111-111111111111','approved');
    raise exception 'student approved a revision';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select set_config('request.jwt.claim.sub','80222222-2222-4222-8222-222222222222',true);
set local role authenticated;
do $$ begin
  begin
    perform public.review_revision('82222222-2222-4222-8222-222222222222','changes_requested','   ');
    raise exception 'blank feedback was accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.review_revision('82333333-3333-4333-8333-333333333333','approved');
    raise exception 'pending media was approved';
  exception when check_violation then null; end;
end $$;
reset role;
do $$ begin
  if (select count(*) from public.public_project_content) <> (select total from review_baseline)
    or (select project_count from public.public_category_counts() where slug='engineering') <> (select engineering from review_baseline)
    or exists (select 1 from public.public_project_content where slug in ('review-new-fixture','review-invalid-media-fixture')) then
    raise exception 'failed reviews changed public archive';
  end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','80222222-2222-4222-8222-222222222222',true);
select public.review_revision('82222222-2222-4222-8222-222222222222','changes_requested','Please explain the measured results in detail.');
reset role;
do $$ begin
  if (select published_revision_id from public.projects where id='81222222-2222-4222-8222-222222222222') <> '82222222-2222-4222-8222-222222222221'
    or (select title from public.public_project_content where slug='review-update-fixture') <> 'Prior public review fixture'
    or (select feedback from public.moderation_reviews where revision_id='82222222-2222-4222-8222-222222222222') <> 'Please explain the measured results in detail.'
    or (select project_count from public.public_category_counts() where slug='engineering') <> (select engineering from review_baseline) then
    raise exception 'request changes replaced the public revision';
  end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','80333333-3333-4333-8333-333333333333',true);
do $$ begin
  begin
    perform public.review_revision('82222222-2222-4222-8222-222222222222','approved');
    raise exception 'duplicate decision was accepted';
  exception when serialization_failure then null; end;
end $$;
select public.review_revision('82333333-3333-4333-8333-333333333333','rejected','The attached report needs a verified clean file.');
reset role;
do $$ begin
  if exists (select 1 from public.public_project_content where slug='review-invalid-media-fixture')
    or (select count(*) from public.moderation_reviews where revision_id='82222222-2222-4222-8222-222222222222') <> 1 then
    raise exception 'rejection or duplicate decision changed public archive';
  end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','80222222-2222-4222-8222-222222222222',true);
select public.review_revision('82111111-1111-4111-8111-111111111111','approved');
reset role;
do $$ begin
  if (select count(*) from public.public_project_content) <> (select total+1 from review_baseline)
    or (select project_count from public.public_category_counts() where slug='engineering') <> (select engineering+1 from review_baseline)
    or (select title from public.public_project_content where slug='review-new-fixture') <> 'New review fixture'
    or not exists (select 1 from public.public_project_cards where slug='review-new-fixture')
    or (select count(*) from public.audit_events where subject_id='82111111-1111-4111-8111-111111111111' and action='revision_reviewed') <> 1 then
    raise exception 'approval did not update public archive/counts/audit';
  end if;
end $$;

-- A new version of the returned project must preserve its first publication date.
insert into public.project_revisions (id,project_id,revision_no,status,title,category_id,
  project_year,summary,problem_statement,objectives,methodology,results,conclusion,
  author_byline,submitted_at,originality_attested_at) values
('82222222-2222-4222-8222-222222222223','81222222-2222-4222-8222-222222222222',3,'pending_review','Approved updated review fixture',(select id from public.categories where slug='engineering'),
 2026,repeat('This is the approved updated project summary. ',2),repeat('The problem is documented. ',2),repeat('The objectives are documented. ',2),repeat('The method is documented. ',2),repeat('The results are documented. ',2),repeat('The conclusion is documented. ',2),'Test Author',now(),now());
set local role authenticated;
select set_config('request.jwt.claim.sub','80333333-3333-4333-8333-333333333333',true);
select public.review_revision('82222222-2222-4222-8222-222222222223','approved');
reset role;
do $$ begin
  if (select first_published_at from public.projects where id='81222222-2222-4222-8222-222222222222') <> '2026-10-20T12:00:00Z'::timestamptz
    or (select last_published_at from public.projects where id='81222222-2222-4222-8222-222222222222') <= '2026-10-20T12:00:00Z'::timestamptz
    or (select published_revision_id from public.projects where id='81222222-2222-4222-8222-222222222222') <> '82222222-2222-4222-8222-222222222223'
    or (select title from public.public_project_content where slug='review-update-fixture') <> 'Approved updated review fixture'
    or (select project_count from public.public_category_counts() where slug='engineering') <> (select engineering+2 from review_baseline)
    or (select project_count from public.public_category_counts() where slug='biology') <> (select biology-1 from review_baseline) then
    raise exception 'updated approval pointer/timestamps/category counts incorrect';
  end if;
end $$;

insert into public.project_revisions (id,project_id,revision_no,status,title,category_id,
  project_year,summary,problem_statement,objectives,methodology,results,conclusion,
  author_byline,submitted_at,originality_attested_at) values
('82222222-2222-4222-8222-222222222224','81222222-2222-4222-8222-222222222222',4,'pending_review','Rejected later review fixture',(select id from public.categories where slug='biology'),
 2026,repeat('This is a later rejected project summary. ',2),repeat('The problem is documented. ',2),repeat('The objectives are documented. ',2),repeat('The method is documented. ',2),repeat('The results are documented. ',2),repeat('The conclusion is documented. ',2),'Test Author',now(),now());
set local role authenticated;
select set_config('request.jwt.claim.sub','80222222-2222-4222-8222-222222222222',true);
select public.review_revision('82222222-2222-4222-8222-222222222224','rejected','The conclusions do not match the recorded results.');
reset role;
do $$ begin
  if (select published_revision_id from public.projects where id='81222222-2222-4222-8222-222222222222') <> '82222222-2222-4222-8222-222222222223'
    or (select title from public.public_project_content where slug='review-update-fixture') <> 'Approved updated review fixture'
    or (select project_count from public.public_category_counts() where slug='engineering') <> (select engineering+2 from review_baseline)
    or (select feedback from public.moderation_reviews where revision_id='82222222-2222-4222-8222-222222222224') <> 'The conclusions do not match the recorded results.' then
    raise exception 'rejection replaced a public revision or lost feedback';
  end if;
end $$;

rollback;
