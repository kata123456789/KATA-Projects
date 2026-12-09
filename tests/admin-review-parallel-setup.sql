-- Disposable archive only; remove with admin-review-parallel-cleanup.sql.
insert into auth.users (id,instance_id,aud,role,email,encrypted_password,email_confirmed_at,created_at,updated_at) values
('84111111-1111-4111-8111-111111111111','00000000-0000-0000-0000-000000000000','authenticated','authenticated','parallel-review-student@example.invalid','x',now(),now(),now()),
('84222222-2222-4222-8222-222222222222','00000000-0000-0000-0000-000000000000','authenticated','authenticated','parallel-review-admin-a@example.invalid','x',now(),now(),now()),
('84333333-3333-4333-8333-333333333333','00000000-0000-0000-0000-000000000000','authenticated','authenticated','parallel-review-admin-b@example.invalid','x',now(),now(),now());
update public.profiles set role='admin' where id in ('84222222-2222-4222-8222-222222222222','84333333-3333-4333-8333-333333333333');
insert into public.projects (id,owner_id,slug) values
('84444444-4444-4444-8444-444444444444','84111111-1111-4111-8111-111111111111','parallel-review-fixture');
insert into public.project_revisions (id,project_id,revision_no,status,title,category_id,
 project_year,summary,problem_statement,objectives,methodology,results,conclusion,
 author_byline,submitted_at,originality_attested_at) values
('84555555-5555-4555-8555-555555555555','84444444-4444-4444-8444-444444444444',1,'pending_review','Parallel review fixture',(select id from public.categories where slug='engineering'),
 2026,repeat('This is a measured science project summary. ',2),repeat('The problem is documented. ',2),repeat('The objectives are documented. ',2),repeat('The method is documented. ',2),repeat('The results are documented. ',2),repeat('The conclusion is documented. ',2),'Test Author',now(),now());
