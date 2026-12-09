-- Disposable fixture for project-revisions-parallel.mjs on the designated test archive.
begin;
insert into auth.users (id,instance_id,aud,role,email,encrypted_password,
  email_confirmed_at,created_at,updated_at) values
('94949494-9494-4494-8494-949494949494','00000000-0000-0000-0000-000000000000',
 'authenticated','authenticated','parallel-revision-owner@example.invalid','x',now(),now(),now()),
('95959595-9595-4595-8595-959595959595','00000000-0000-0000-0000-000000000000',
 'authenticated','authenticated','parallel-revision-admin@example.invalid','x',now(),now(),now());
update public.profiles set role='admin' where id='95959595-9595-4595-8595-959595959595';
insert into public.projects (id,owner_id,slug) values
('96969696-9696-4696-8696-969696969696','94949494-9494-4494-8494-949494949494','parallel-revision-test');
insert into public.project_revisions (id,project_id,revision_no,title,category_id,
  project_year,summary,problem_statement,objectives,methodology,results,conclusion,
  author_byline,originality_attested_at,submitted_at) values
('97979797-9797-4797-8797-979797979797','96969696-9696-4696-8696-969696969696',1,
 'Parallel revision source',(select id from public.categories where slug='biology'),2026,
 repeat('A measured project summary. ',3),repeat('The original problem statement. ',2),
 repeat('The project objectives. ',2),repeat('The research methodology. ',2),
 repeat('The research results. ',2),repeat('The research conclusion. ',2),
 'Parallel Author',now(),now());
update public.project_revisions set status='pending_review'
  where id='97979797-9797-4797-8797-979797979797';
update public.project_revisions set status='approved'
  where id='97979797-9797-4797-8797-979797979797';
insert into public.moderation_reviews (revision_id,admin_id,decision) values
('97979797-9797-4797-8797-979797979797','95959595-9595-4595-8595-959595959595','approved');
update public.projects set publication_state='published',
  published_revision_id='97979797-9797-4797-8797-979797979797',
  first_published_at=now(),last_published_at=now()
  where id='96969696-9696-4696-8696-969696969696';
commit;
