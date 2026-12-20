-- Run only against the designated disposable test project. All fixtures roll back.
begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at)
values ('88888888-8888-4888-8888-888888888888',
  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'public-query-fixture@example.invalid', 'x', now(), now(), now());
update public.profiles set role = 'admin'
where id = '88888888-8888-4888-8888-888888888888';

insert into public.projects (id, owner_id, slug)
select md5('public-project-' || n)::uuid,
  '88888888-8888-4888-8888-888888888888', 'public-query-fixture-' || n
from generate_series(1, 17) n;

insert into public.project_revisions (
  id, project_id, revision_no, title, category_id, project_year, summary,
  problem_statement, objectives, methodology, results, conclusion,
  tags, author_byline, originality_attested_at, submitted_at
)
select md5('public-revision-' || n)::uuid,
  md5('public-project-' || n)::uuid, 1,
  case when n = 1 then 'Solar published title' else 'Published project ' || n end,
  (select id from public.categories where slug = case when n = 14 then 'chemistry' else 'social-sciences' end),
  case when n % 2 = 1 then 2025 else 2026 end,
  case when n = 2 then repeat('Water summary for search. ', 3)
    else repeat('Approved science summary. ', 3) end,
  'Approved problem', 'Approved objectives', 'Approved method',
  'Approved results', 'Approved conclusion',
  case when n = 1 then array['tagonly']::text[] else '{}'::text[] end,
  'Public Byline', now(), now()
from generate_series(1, 16) n;

-- The seventeenth project is only a private draft.
insert into public.project_revisions (id, project_id, revision_no, title)
values (md5('public-revision-17')::uuid, md5('public-project-17')::uuid,
  1, 'Private-only title');

insert into public.project_media (id, revision_id, media_type, storage_key,
  original_filename, mime_type, size_bytes, is_cover, validation_status)
values (md5('public-media-1')::uuid, md5('public-revision-1')::uuid,
  'image', 'test/private/public-media-1.jpg', 'cover.jpg', 'image/jpeg', 100, true, 'accepted');

update public.project_revisions set status = 'pending_review'
where project_id in (select md5('public-project-' || n)::uuid from generate_series(1, 16) n);
update public.project_revisions set status = 'approved'
where project_id in (select md5('public-project-' || n)::uuid from generate_series(1, 15) n);
update public.project_revisions set status = 'rejected'
where id = md5('public-revision-16')::uuid;

insert into public.moderation_reviews (revision_id, admin_id, decision, feedback)
select md5('public-revision-' || n)::uuid,
  '88888888-8888-4888-8888-888888888888',
  case when n = 16 then 'rejected'::public.moderation_decision
    else 'approved'::public.moderation_decision end,
  case when n = 16 then 'Test rejection' else null end
from generate_series(1, 16) n;

update public.projects p set publication_state = 'published',
  published_revision_id = md5('public-revision-' || split_part(p.slug, '-', 4))::uuid,
  first_published_at = '2026-01-01'::timestamptz,
  last_published_at = '2026-01-01'::timestamptz
    + (split_part(p.slug, '-', 4)::int * interval '1 day')
where slug ~ '^public-query-fixture-([1-9]|1[0-5])$';

-- A newer draft must never replace revision 1 in a public read.
insert into public.project_revisions (id, project_id, revision_no, title, tags)
values (md5('public-newer-draft')::uuid, md5('public-project-1')::uuid,
  2, 'Leaking newer draft', array['leakonly']);
insert into public.project_media (id, revision_id, media_type, storage_key,
  original_filename, mime_type, size_bytes, is_cover, validation_status)
values (md5('public-draft-media')::uuid, md5('public-newer-draft')::uuid,
  'image', 'test/private/public-draft-media.jpg', 'draft.jpg', 'image/jpeg', 100, true, 'accepted');

-- Project 15 has an approved pointer but is now unpublished.
update public.projects set publication_state = 'unpublished'
where id = md5('public-project-15')::uuid;

set local role anon;
do $$
declare biology_count bigint;
declare chemistry_count bigint;
begin
  if (select count(*) from public.public_project_content
      where slug like 'public-query-fixture-%') <> 14 then
    raise exception 'public list included a draft, rejected, or unpublished project';
  end if;
  if (select title from public.public_project_content
      where slug = 'public-query-fixture-1') <> 'Solar published title' then
    raise exception 'newer draft replaced approved pointer';
  end if;
  if (select author_byline from public.public_project_content
      where slug = 'public-query-fixture-1') <> 'Public Byline' then
    raise exception 'approved byline snapshot missing';
  end if;
  if (select problem_statement from public.public_project_content
      where slug = 'public-query-fixture-1') <> 'Approved problem' then
    raise exception 'detail sections did not use the approved revision';
  end if;
  if (select count(*) from public.public_project_content
      where search_document @@ websearch_to_tsquery('english', 'solar')) <> 1
    or (select count(*) from public.public_project_content
      where search_document @@ websearch_to_tsquery('english', 'water')) <> 1
    or (select count(*) from public.public_project_content
      where search_document @@ websearch_to_tsquery('english', 'tagonly')) <> 1
    or (select count(*) from public.public_project_content
      where search_document @@ websearch_to_tsquery('english', 'leakonly')) <> 0 then
    raise exception 'title, summary, tag, or draft search was incorrect';
  end if;
  select project_count into biology_count from public.public_category_counts()
    where slug = 'physics';
  select project_count into chemistry_count from public.public_category_counts()
    where slug = 'chemistry';
  if biology_count <> 13 or chemistry_count <> 1 then
    raise exception 'category counts included wrong revisions: %, %', biology_count, chemistry_count;
  end if;
  if (select count(*) from public.public_project_content
      where category_slug in ('social-sciences', 'chemistry')
        and project_year in (2025, 2026)) <> 14
    or (select count(*) from public.public_project_content
      where search_document @@ websearch_to_tsquery('english', 'tagonly')
        and category_slug in ('social-sciences', 'chemistry')
        and project_year in (2025, 2026)) <> 1
    or (select count(*) from public.public_project_content
      where search_document @@ websearch_to_tsquery('english', 'tagonly')
        and category_slug in ('chemistry') and project_year in (2025, 2026)) <> 0 then
    raise exception 'combined AND/OR filter semantics incorrect';
  end if;
  if (select count(*) from (
      select id from public.public_project_content
      where slug like 'public-query-fixture-%'
      order by published_at desc, id asc limit 12 offset 0
    ) first_page) <> 12
    or (select count(*) from (
      select id from public.public_project_content
      where slug like 'public-query-fixture-%'
      order by published_at desc, id asc limit 12 offset 12
    ) second_page) <> 2 then
    raise exception '12-item pagination incorrect';
  end if;
  if (select count(*) from public.public_project_media) <> 1
    or (select id from public.public_project_media) <> md5('public-media-1')::uuid then
    raise exception 'public media exposed a draft or wrong revision';
  end if;
  if exists (select 1 from public.public_project_media m
    where to_jsonb(m) ? 'storage_key') then
    raise exception 'public media DTO exposed a raw storage key';
  end if;
  begin
    perform storage_key from public.project_media;
    raise exception 'raw storage key was readable';
  exception when insufficient_privilege then null; end;
  begin
    perform email from public.profiles;
    raise exception 'private profile data was readable';
  exception when insufficient_privilege or undefined_column then null; end;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '88888888-8888-4888-8888-888888888888', true);
do $$ begin
  if (select count(*) from public.public_project_content
      where slug like 'public-query-fixture-%') <> 14
    or (select count(*) from public.public_project_media) <> 1 then
    raise exception 'owner privileges leaked a draft through the public views';
  end if;
end $$;

reset role;
-- Structural evidence for the query plan's indexed search and latest path.
do $$ begin
  if not exists (select 1 from pg_indexes where schemaname = 'public'
    and indexname = 'project_revisions_search_document_idx')
    or not exists (select 1 from pg_indexes where schemaname = 'public'
    and indexname = 'projects_public_latest_idx')
    or not exists (select 1 from pg_indexes where schemaname = 'public'
    and indexname = 'projects_published_revision_project_idx') then
    raise exception 'required public query indexes missing';
  end if;
end $$;

rollback;
