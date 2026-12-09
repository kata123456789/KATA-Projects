-- Run only against a confirmed disposable Supabase database. This suite leaves
-- no users or projects behind: every fixture and decision is rolled back.
begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at) values
('11111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'rls-a@example.invalid', 'x', now(), now(), now()),
('22222222-2222-4222-8222-222222222222', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'rls-b@example.invalid', 'x', now(), now(), now()),
('33333333-3333-4333-8333-333333333333', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'rls-admin@example.invalid', 'x', now(), now(), now());
-- Privileged test setup only; there is deliberately no client role UPDATE grant.
update public.profiles set role = 'admin'
where id = '33333333-3333-4333-8333-333333333333';
insert into public.categories (id, name, slug, is_active) values
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Inactive test category', 'rls-inactive-test', false);
insert into public.projects (id, owner_id, slug) values
('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'rls-published-test'),
('aaaaaaaa-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'rls-draft-test'),
('aaaaaaaa-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222', 'rls-pending-test');
insert into public.project_revisions (id, project_id, revision_no, title, category_id,
  project_year, summary, problem_statement, objectives, methodology, results,
  conclusion, originality_attested_at, submitted_at) values
('bbbbbbbb-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 1,
 'Published test project', (select id from public.categories where slug = 'biology'),
 2026, repeat('Published project summary. ', 3), 'Problem', 'Objectives', 'Method',
 'Results', 'Conclusion', now(), now()),
('bbbbbbbb-0000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000003', 1,
 'Pending test project', (select id from public.categories where slug = 'biology'),
 2026, repeat('Pending project summary. ', 3), 'Problem', 'Objectives', 'Method',
 'Results', 'Conclusion', now(), now());
insert into public.project_revisions (id, project_id, revision_no, title) values
('bbbbbbbb-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000002', 1, 'Private draft');
insert into public.project_media (id, revision_id, media_type, storage_key,
  original_filename, mime_type, size_bytes, validation_status) values
('cccccccc-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000001',
 'image', 'rls-test/published.png', 'published.png', 'image/png', 100, 'accepted'),
('cccccccc-0000-4000-8000-000000000002', 'bbbbbbbb-0000-4000-8000-000000000002',
 'image', 'rls-test/draft.png', 'draft.png', 'image/png', 100, 'pending');
update public.project_revisions set status = 'pending_review'
where id in ('bbbbbbbb-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000003');
update public.project_revisions set status = 'approved'
where id = 'bbbbbbbb-0000-4000-8000-000000000001';
insert into public.moderation_reviews (revision_id, admin_id, decision)
values ('bbbbbbbb-0000-4000-8000-000000000001',
  '33333333-3333-4333-8333-333333333333', 'approved');
update public.projects set publication_state = 'published',
  published_revision_id = 'bbbbbbbb-0000-4000-8000-000000000001',
  first_published_at = now(), last_published_at = now()
where id = 'aaaaaaaa-0000-4000-8000-000000000001';
insert into public.saved_projects (user_id, project_id)
values ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-0000-4000-8000-000000000001');
insert into public.content_reports (project_id, reason)
values ('aaaaaaaa-0000-4000-8000-000000000001', 'other');

set local role anon;
do $$ begin
  if (select count(*) from public.public_project_cards where slug like 'rls-%') <> 1 then
    raise exception 'anon DTO did not contain only current publication';
  end if;
  if (select count(*) from public.categories where slug = 'rls-inactive-test') <> 0 then
    raise exception 'anon saw inactive category';
  end if;
  if (select count(*) from public.project_revisions where title = 'Private draft') <> 0 then
    raise exception 'anon saw private draft';
  end if;
  if (select count(*) from public.project_revisions where title = 'Pending test project') <> 0 then
    raise exception 'anon saw pending revision';
  end if;
  begin
    perform 1 from public.profiles;
    raise exception 'anon could read profiles';
  exception when insufficient_privilege then null; end;
  if (select count(*) from public.project_media) <> 1 then
    raise exception 'anon media metadata was not limited to accepted publication';
  end if;
  begin
    perform 1 from public.saved_projects;
    raise exception 'anon could read bookmarks';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from public.content_reports;
    raise exception 'anon could read reports';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from public.audit_events;
    raise exception 'anon could read audit events';
  exception when insufficient_privilege then null; end;
  begin
    perform storage_key from public.project_media;
    raise exception 'anon could read storage key';
  exception when insufficient_privilege then null; end;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
do $$ begin
  if (select count(*) from public.projects where slug like 'rls-%') <> 2 then
    raise exception 'student A project visibility incorrect';
  end if;
  if (select count(*) from public.project_revisions where title = 'Pending test project') <> 0 then
    raise exception 'student A saw student B pending revision';
  end if;
  if (select count(*) from public.moderation_reviews where revision_id =
      'bbbbbbbb-0000-4000-8000-000000000001') <> 1 then
    raise exception 'student A could not see own review';
  end if;
  if (select count(*) from public.content_reports) <> 0 then
    raise exception 'student A saw admin reports';
  end if;
  if (select count(*) from public.project_media where id in
      ('cccccccc-0000-4000-8000-000000000001',
       'cccccccc-0000-4000-8000-000000000002')) <> 2 then
    raise exception 'student A could not see own media metadata';
  end if;
  begin
    update public.profiles set role = 'admin' where id =
      '11111111-1111-4111-8111-111111111111';
    raise exception 'student A self-promoted';
  exception when insufficient_privilege then null; end;
  begin
    update public.profiles set account_status = 'active' where id =
      '11111111-1111-4111-8111-111111111111';
    raise exception 'student A changed account status';
  exception when insufficient_privilege then null; end;
  begin
    update public.projects set owner_id = '22222222-2222-4222-8222-222222222222'
      where id = 'aaaaaaaa-0000-4000-8000-000000000002';
    raise exception 'student A changed project owner';
  exception when insufficient_privilege then null; end;
  begin
    update public.projects set publication_state = 'published'
      where id = 'aaaaaaaa-0000-4000-8000-000000000002';
    raise exception 'student A changed publication state';
  exception when insufficient_privilege then null; end;
  begin
    update public.project_revisions set status = 'approved'
      where id = 'bbbbbbbb-0000-4000-8000-000000000002';
    raise exception 'student A changed review status';
  exception when insufficient_privilege then null; end;
  begin
    update public.project_revisions set title = 'Tampered approved snapshot'
      where id = 'bbbbbbbb-0000-4000-8000-000000000001';
    if found then raise exception 'student A edited own approved revision'; end if;
  exception when insufficient_privilege then null; end;
  begin
    insert into public.projects (owner_id, slug) values
      ('22222222-2222-4222-8222-222222222222', 'rls-cross-owner-insert');
    raise exception 'student A inserted student B project';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.project_revisions (project_id, revision_no, title) values
      ('aaaaaaaa-0000-4000-8000-000000000003', 2, 'Cross-owner draft');
    raise exception 'student A inserted student B revision';
  exception when insufficient_privilege then null; end;
  begin
    perform storage_key from public.project_media;
    raise exception 'student A could read storage key';
  exception when insufficient_privilege then null; end;
  begin
    perform public.unpublish_project('aaaaaaaa-0000-4000-8000-000000000001');
    raise exception 'student A unpublished a project';
  exception when insufficient_privilege then null; end;
  begin
    perform public.review_revision('bbbbbbbb-0000-4000-8000-000000000003', 'approved');
    raise exception 'student A reviewed a project';
  exception when insufficient_privilege then null; end;
end $$;
insert into public.projects (owner_id, slug) values
  ('11111111-1111-4111-8111-111111111111', 'rls-created-by-a');
insert into public.project_revisions (project_id, revision_no, title)
  select id, 1, 'New own draft' from public.projects where slug = 'rls-created-by-a';
update public.profiles set display_name = 'Student A'
  where id = '11111111-1111-4111-8111-111111111111';
update public.project_revisions set title = 'My revised private draft'
where id = 'bbbbbbbb-0000-4000-8000-000000000002';
do $$ begin
  if (select title from public.project_revisions where id =
      'bbbbbbbb-0000-4000-8000-000000000002') <> 'My revised private draft' then
    raise exception 'student A could not edit own draft';
  end if;
  if (select count(*) from public.saved_projects) <> 1 then
    raise exception 'student A could not see own bookmark';
  end if;
  if (select count(*) from public.project_revisions r
      join public.projects p on p.id = r.project_id
      where p.slug = 'rls-created-by-a' and r.title = 'New own draft') <> 1 then
    raise exception 'student A could not create own project and draft';
  end if;
  if (select display_name from public.profiles where id =
      '11111111-1111-4111-8111-111111111111') <> 'Student A' then
    raise exception 'student A could not update own display name';
  end if;
  begin
    insert into public.saved_projects (user_id, project_id) values
      ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-0000-4000-8000-000000000002');
    raise exception 'student A saved unpublished project';
  exception when insufficient_privilege then null; end;
end $$;

select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
do $$ begin
  if (select count(*) from public.projects where slug = 'rls-draft-test') <> 0 then
    raise exception 'student B saw student A private project';
  end if;
  if (select count(*) from public.saved_projects) <> 0 then
    raise exception 'student B saw student A bookmark';
  end if;
  if (select count(*) from public.moderation_reviews where revision_id =
      'bbbbbbbb-0000-4000-8000-000000000001') <> 0 then
    raise exception 'student B saw student A review';
  end if;
  if (select count(*) from public.project_media where id in
      ('cccccccc-0000-4000-8000-000000000001',
       'cccccccc-0000-4000-8000-000000000002')) <> 1 then
    raise exception 'student B media metadata was not limited to accepted publication';
  end if;
  begin
    update public.project_revisions set title = 'Cross-owner tampering'
      where id = 'bbbbbbbb-0000-4000-8000-000000000002';
    if found then raise exception 'student B edited student A draft'; end if;
  exception when insufficient_privilege then null; end;
  begin
    update public.project_revisions set title = 'Tampered submission'
      where id = 'bbbbbbbb-0000-4000-8000-000000000003';
    if found then raise exception 'student B edited submitted revision'; end if;
  exception when insufficient_privilege then null; end;
  begin
    update public.project_revisions set title = 'Tampered publication'
      where id = 'bbbbbbbb-0000-4000-8000-000000000001';
    if found then raise exception 'student B edited approved revision'; end if;
  exception when insufficient_privilege then null; end;
  begin
    insert into public.saved_projects (user_id, project_id) values
      ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-0000-4000-8000-000000000001');
    raise exception 'student B inserted student A bookmark';
  exception when insufficient_privilege then null; end;
end $$;
insert into public.saved_projects (user_id, project_id)
values ('22222222-2222-4222-8222-222222222222', 'aaaaaaaa-0000-4000-8000-000000000001');

select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
do $$ begin
  if (select count(*) from public.project_revisions where status = 'pending_review'
    and id = 'bbbbbbbb-0000-4000-8000-000000000003') <> 1 then
    raise exception 'admin could not read review queue';
  end if;
  if (select count(*) from public.content_reports where project_id =
    'aaaaaaaa-0000-4000-8000-000000000001') <> 1 then
    raise exception 'admin could not read reports';
  end if;
  if (select count(*) from public.categories where slug = 'rls-inactive-test') <> 1 then
    raise exception 'admin could not read inactive category';
  end if;
  if (select count(*) from public.saved_projects) <> 0 then
    raise exception 'admin gained general bookmark access';
  end if;
  if (select count(*) from public.project_media where id in
      ('cccccccc-0000-4000-8000-000000000001',
       'cccccccc-0000-4000-8000-000000000002')) <> 2 then
    raise exception 'admin could not inspect review media metadata';
  end if;
  begin
    update public.profiles set role = 'admin' where id =
      '22222222-2222-4222-8222-222222222222';
    raise exception 'admin could promote through client role';
  exception when insufficient_privilege then null; end;
end $$;
select public.review_revision('bbbbbbbb-0000-4000-8000-000000000003', 'approved');
do $$ begin
  if (select count(*) from public.public_project_cards where slug like 'rls-%') <> 2 then
    raise exception 'approved decision did not publish';
  end if;
  if (select count(*) from public.audit_events where action = 'revision_reviewed'
    and subject_id = 'bbbbbbbb-0000-4000-8000-000000000003') <> 1 then
    raise exception 'approval was not audited';
  end if;
end $$;
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
insert into public.saved_projects (user_id, project_id)
values ('22222222-2222-4222-8222-222222222222', 'aaaaaaaa-0000-4000-8000-000000000003');
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
select public.unpublish_project('aaaaaaaa-0000-4000-8000-000000000003');
do $$ begin
  if (select count(*) from public.public_project_cards where slug like 'rls-%') <> 1 then
    raise exception 'unpublication did not remove public DTO';
  end if;
  if (select count(*) from public.audit_events where action = 'project_unpublished'
    and subject_id = 'aaaaaaaa-0000-4000-8000-000000000003') <> 1 then
    raise exception 'unpublication was not audited';
  end if;
end $$;
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
do $$ begin
  if (select count(*) from public.saved_projects) <> 1 then
    raise exception 'unpublished bookmark was still visible';
  end if;
  delete from public.saved_projects where project_id =
    'aaaaaaaa-0000-4000-8000-000000000003';
  if found then raise exception 'unpublished bookmark was directly mutable'; end if;
end $$;

-- Prompt 09 added one narrow authenticated Storage read policy.
reset role;
do $$ begin
  if (select count(*) from pg_policies where schemaname = 'storage'
    and tablename = 'objects' and policyname like 'zsa_%') <> 1 then
    raise exception 'project-media Storage policy count changed';
  end if;
  if (select public from storage.buckets where id = 'project-media') then
    raise exception 'project-media bucket became public';
  end if;
end $$;
-- Force deferred publication/review integrity checks before rolling fixtures back.
set constraints all immediate;
rollback;
