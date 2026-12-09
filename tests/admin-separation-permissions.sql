-- Run only against a confirmed disposable Supabase database after applying
-- 20261130090000_student_only_writes.sql. Every fixture is rolled back.
-- Proves an administrator account cannot act as a student through the Data API,
-- while a student still can.
begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at) values
('51111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'sep-student@example.invalid', 'x', now(), now(), now()),
('53333333-3333-4333-8333-333333333333', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'sep-admin@example.invalid', 'x', now(), now(), now());
update public.profiles set role = 'admin' where id = '53333333-3333-4333-8333-333333333333';

-- A published project to try bookmarking, and an admin-owned draft created by
-- privileged setup only (as if from before this migration).
insert into public.projects (id, owner_id, slug) values
('5aaaaaaa-0000-4000-8000-000000000001', '51111111-1111-4111-8111-111111111111', 'sep-published'),
('5aaaaaaa-0000-4000-8000-000000000002', '53333333-3333-4333-8333-333333333333', 'sep-admin-legacy');
insert into public.project_revisions (id, project_id, revision_no, title, category_id,
  project_year, summary, problem_statement, objectives, methodology, results,
  conclusion, originality_attested_at, submitted_at) values
('5bbbbbbb-0000-4000-8000-000000000001', '5aaaaaaa-0000-4000-8000-000000000001', 1,
 'Separation published', (select id from public.categories where slug = 'biology'),
 2026, repeat('Separation summary text. ', 3), 'Problem', 'Objectives', 'Method',
 'Results', 'Conclusion', now(), now());
insert into public.project_revisions (id, project_id, revision_no, title) values
('5bbbbbbb-0000-4000-8000-000000000002', '5aaaaaaa-0000-4000-8000-000000000002', 1, 'Admin legacy draft');
update public.project_revisions set status = 'pending_review' where id = '5bbbbbbb-0000-4000-8000-000000000001';
update public.project_revisions set status = 'approved' where id = '5bbbbbbb-0000-4000-8000-000000000001';
insert into public.moderation_reviews (revision_id, admin_id, decision)
values ('5bbbbbbb-0000-4000-8000-000000000001', '53333333-3333-4333-8333-333333333333', 'approved');
update public.projects set publication_state = 'published',
  published_revision_id = '5bbbbbbb-0000-4000-8000-000000000001',
  first_published_at = now(), last_published_at = now()
where id = '5aaaaaaa-0000-4000-8000-000000000001';

set local role authenticated;

-- Administrator: no student writes.
select set_config('request.jwt.claim.sub', '53333333-3333-4333-8333-333333333333', true);
do $$
declare affected integer;
begin
  begin
    insert into public.projects (owner_id, slug)
      values ('53333333-3333-4333-8333-333333333333', 'sep-admin-new');
    raise exception 'admin created a project';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.project_revisions (project_id, revision_no, title)
      values ('5aaaaaaa-0000-4000-8000-000000000002', 2, 'Admin new draft');
    raise exception 'admin created a revision';
  exception when insufficient_privilege then null; end;
  update public.project_revisions set title = 'Admin edited'
    where id = '5bbbbbbb-0000-4000-8000-000000000002';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'admin edited a draft revision'; end if;
  delete from public.project_revisions where id = '5bbbbbbb-0000-4000-8000-000000000002';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'admin deleted a draft revision'; end if;
  begin
    insert into public.saved_projects (user_id, project_id)
      values ('53333333-3333-4333-8333-333333333333', '5aaaaaaa-0000-4000-8000-000000000001');
    raise exception 'admin bookmarked a project';
  exception when insufficient_privilege then null; end;
  -- Moderation reads still work.
  if (select count(*) from public.project_revisions where id = '5bbbbbbb-0000-4000-8000-000000000001') <> 1 then
    raise exception 'admin lost moderation read access';
  end if;
end $$;

-- Student: student writes still work.
select set_config('request.jwt.claim.sub', '51111111-1111-4111-8111-111111111111', true);
do $$ begin
  insert into public.projects (owner_id, slug)
    values ('51111111-1111-4111-8111-111111111111', 'sep-student-new');
  insert into public.saved_projects (user_id, project_id)
    values ('51111111-1111-4111-8111-111111111111', '5aaaaaaa-0000-4000-8000-000000000001');
  if (select count(*) from public.content_reports) <> 0 then
    raise exception 'student saw admin reports';
  end if;
end $$;

rollback;
