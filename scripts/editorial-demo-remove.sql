-- PRE-LAUNCH CLEANUP: delete every demo opportunity and blog post.
-- Demo rows have a `demo-` slug AND a "Demo:" title; real content is untouched.
-- Afterwards remove their cover images:
--   node --env-file=.env.local scripts/editorial-demo.mjs --remove-images
begin;
delete from public.editorial_posts where slug like 'demo-%' and title like 'Demo:%';
commit;
select count(*) as remaining_demo_posts from public.editorial_posts where slug like 'demo-%' or title like 'Demo:%';
