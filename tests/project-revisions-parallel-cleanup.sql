-- Remove only the disposable parallel fixture and its audit rows.
begin;
delete from public.project_media where revision_id in
  (select id from public.project_revisions where project_id='96969696-9696-4696-8696-969696969696');
alter table public.audit_events disable trigger audit_events_append_only;
delete from public.audit_events where subject_id in
  (select id from public.project_revisions where project_id='96969696-9696-4696-8696-969696969696');
alter table public.audit_events enable trigger audit_events_append_only;
update public.projects set publication_state='unpublished'
  where id='96969696-9696-4696-8696-969696969696';
update public.projects set published_revision_id=null
  where id='96969696-9696-4696-8696-969696969696';
alter table public.moderation_reviews disable trigger moderation_reviews_append_only;
delete from public.moderation_reviews where revision_id='97979797-9797-4797-8797-979797979797';
alter table public.moderation_reviews enable trigger moderation_reviews_append_only;
delete from public.project_revisions where project_id='96969696-9696-4696-8696-969696969696';
delete from public.projects where id='96969696-9696-4696-8696-969696969696';
delete from auth.users where id in
  ('94949494-9494-4494-8494-949494949494','95959595-9595-4595-8595-959595959595');
commit;
