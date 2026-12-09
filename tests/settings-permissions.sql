-- Run only against the owner-designated disposable archive. All fixtures roll back.
begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at) values
('77777777-7777-4777-8777-777777777771', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'settings-a@example.invalid', 'x', now(), now(), now()),
('77777777-7777-4777-8777-777777777772', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'settings-b@example.invalid', 'x', now(), now(), now()),
('77777777-7777-4777-8777-777777777773', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'settings-admin@example.invalid', 'x', now(), now(), now());
update public.profiles set role = 'admin' where id = '77777777-7777-4777-8777-777777777773';

insert into public.projects (id, owner_id, slug) values
('77777777-0000-4000-8000-000000000001', '77777777-7777-4777-8777-777777777771', 'settings-byline-test');
insert into public.project_revisions (id, project_id, revision_no, title, category_id,
  project_year, summary, problem_statement, objectives, methodology, results,
  conclusion, author_byline, originality_attested_at, submitted_at) values
('77777777-0000-4000-8000-000000000002', '77777777-0000-4000-8000-000000000001', 1,
 'Published settings test', (select id from public.categories where slug = 'biology'),
 2026, repeat('Published project summary. ', 3), 'Problem', 'Objectives', 'Method',
 'Results', 'Conclusion', 'Approved author', now(), now());
update public.project_revisions set status = 'pending_review'
where id = '77777777-0000-4000-8000-000000000002';
update public.project_revisions set status = 'approved'
where id = '77777777-0000-4000-8000-000000000002';
insert into public.moderation_reviews (revision_id, admin_id, decision) values
('77777777-0000-4000-8000-000000000002', '77777777-7777-4777-8777-777777777773', 'approved');
update public.projects set publication_state = 'published',
  published_revision_id = '77777777-0000-4000-8000-000000000002',
  first_published_at = now(), last_published_at = now()
where id = '77777777-0000-4000-8000-000000000001';

set local role authenticated;
select set_config('request.jwt.claim.sub', '77777777-7777-4777-8777-777777777771', true);
update public.profiles set display_name = 'New pseudonym'
where id = '77777777-7777-4777-8777-777777777771';
do $$ begin
  if (select display_name from public.profiles where id =
      '77777777-7777-4777-8777-777777777771') <> 'New pseudonym' then
    raise exception 'own profile update did not persist';
  end if;
  if (select author_byline from public.public_project_content where slug =
      'settings-byline-test') <> 'Approved author' then
    raise exception 'published byline changed with profile';
  end if;
  update public.profiles set display_name = 'Cross-user change'
  where id = '77777777-7777-4777-8777-777777777772';
  if found then raise exception 'cross-user profile changed'; end if;
  begin
    update public.profiles set role = 'admin'
    where id = '77777777-7777-4777-8777-777777777771';
    raise exception 'student changed role';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
do $$ begin
  if (select display_name from public.profiles where id =
      '77777777-7777-4777-8777-777777777772') is not null then
    raise exception 'cross-user name changed';
  end if;
  if (select role from public.profiles where id =
      '77777777-7777-4777-8777-777777777771') <> 'student' then
    raise exception 'role changed';
  end if;
end $$;
set constraints all immediate;
rollback;
