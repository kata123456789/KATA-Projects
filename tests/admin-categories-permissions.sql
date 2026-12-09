-- Run only on the designated disposable archive. Every fixture and change rolls back.
begin;

do $$ begin
  if has_function_privilege('anon', 'public.manage_category(uuid,text,text,text,integer,boolean)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.manage_category(uuid,text,text,text,integer,boolean)', 'EXECUTE')
    or has_table_privilege('authenticated', 'public.categories', 'INSERT')
    or has_table_privilege('authenticated', 'public.categories', 'UPDATE')
    or has_table_privilege('authenticated', 'public.categories', 'DELETE') then
    raise exception 'category grants are incorrect';
  end if;
end $$;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at) values
('91111111-1111-4111-8111-111111111111','00000000-0000-0000-0000-000000000000','authenticated','authenticated','category-student@example.invalid','x',now(),now(),now()),
('92222222-2222-4222-8222-222222222222','00000000-0000-0000-0000-000000000000','authenticated','authenticated','category-admin@example.invalid','x',now(),now(),now());
update public.profiles set role = 'admin' where id = '92222222-2222-4222-8222-222222222222';

set local role authenticated;
select set_config('request.jwt.claim.sub','91111111-1111-4111-8111-111111111111',true);
do $$ begin
  begin
    perform public.manage_category(null,'Student Category','student-category',null,5,true);
    raise exception 'student created category';
  exception when insufficient_privilege then null; end;
  begin
    perform public.admin_category_counts();
    raise exception 'student read admin category counts';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.categories (name,slug) values ('Direct Write','direct-write');
    raise exception 'student wrote category directly';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','92222222-2222-4222-8222-222222222222',true);
select public.manage_category(null,' Test Category ','test-category',' A test description ',15,true);
do $$ begin
  begin
    perform public.manage_category(null,'test category','test-category-2',null,16,true);
    raise exception 'case-insensitive duplicate name accepted';
  exception when unique_violation then null; end;
  begin
    perform public.manage_category(null,'Different Name','test-category',null,16,true);
    raise exception 'duplicate slug accepted';
  exception when unique_violation then null; end;
  begin
    perform public.manage_category((select id from public.categories where slug='test-category'),
      'Test Category','changed-test-category',null,16,true);
    raise exception 'slug change accepted';
  exception when invalid_parameter_value then null; end;
end $$;
select public.manage_category((select id from public.categories where slug='test-category'),
  'Renamed Category','test-category','Updated description',25,true);
reset role;

do $$ begin
  if (select name from public.categories where slug='test-category') <> 'Renamed Category'
    or (select display_order from public.categories where slug='test-category') <> 25
    or (select count(*) from public.audit_events where subject_id =
      (select id from public.categories where slug='test-category')) <> 2 then
    raise exception 'category changes or audit events missing';
  end if;
end $$;

insert into public.projects (id,owner_id,slug) values
('93333333-3333-4333-8333-333333333333','91111111-1111-4111-8111-111111111111','category-reference-fixture');
insert into public.project_revisions (id,project_id,revision_no,status,title,category_id,
  project_year,summary,problem_statement,objectives,methodology,results,conclusion,
  author_byline,submitted_at,originality_attested_at) values
('94444444-4444-4444-8444-444444444444','93333333-3333-4333-8333-333333333333',1,'approved','Category reference fixture',
 (select id from public.categories where slug='test-category'),2026,
 repeat('A test project summary with enough words. ',2),
 'A documented research problem.', 'Documented research objectives.',
 'A documented research method.', 'Documented observations.',
 'A documented conclusion.', 'Fixture Author',now(),now());
insert into public.moderation_reviews (revision_id,admin_id,decision) values
('94444444-4444-4444-8444-444444444444','92222222-2222-4222-8222-222222222222','approved');
update public.projects set publication_state='published',
  published_revision_id='94444444-4444-4444-8444-444444444444',
  first_published_at=now(),last_published_at=now()
  where id='93333333-3333-4333-8333-333333333333';

-- A submitted update exists, but the count and public text stay on revision 1.
insert into public.project_revisions (id,project_id,revision_no,status,title,category_id,
  project_year,summary,problem_statement,objectives,methodology,results,conclusion,
  author_byline,submitted_at,originality_attested_at) values
('95555555-5555-4555-8555-555555555555','93333333-3333-4333-8333-333333333333',2,'pending_review','Unpublished category update',
 (select id from public.categories where slug='biology'),2026,
 repeat('A pending update summary with enough words. ',2),
 'A documented research problem.', 'Documented research objectives.',
 'A documented research method.', 'Documented observations.',
 'A documented conclusion.', 'Fixture Author',now(),now());

set local role authenticated;
select set_config('request.jwt.claim.sub','92222222-2222-4222-8222-222222222222',true);
do $$ begin
  if (select project_count from public.admin_category_counts() where slug='test-category') <> 1
    or (select project_count from public.public_category_counts() where slug='test-category') <> 1
    or (select category_slug from public.public_project_content where slug='category-reference-fixture') <> 'test-category' then
    raise exception 'published count did not use approved pointer';
  end if;
end $$;
select public.manage_category((select id from public.categories where slug='test-category'),
  'Renamed Category','test-category','Updated description',25,false);
reset role;

set local role anon;
do $$ begin
  if exists (select 1 from public.public_category_counts() where slug='test-category')
    or (select count(*) from public.public_project_content where slug='category-reference-fixture') <> 1
    or (select category_name from public.public_project_content where slug='category-reference-fixture') <> 'Renamed Category'
    or (select count(*) from public.project_revisions where id='94444444-4444-4444-8444-444444444444') <> 1 then
    raise exception 'deactivation broke public history or category browsing';
  end if;
end $$;
reset role;

rollback;
