-- Inspect outcome first, then remove every parallel fixture row.
begin;
alter table public.audit_events disable trigger audit_events_append_only;
alter table public.moderation_reviews disable trigger moderation_reviews_append_only;
delete from public.audit_events where subject_id='84555555-5555-4555-8555-555555555555';
delete from public.moderation_reviews where revision_id='84555555-5555-4555-8555-555555555555';
alter table public.audit_events enable trigger audit_events_append_only;
alter table public.moderation_reviews enable trigger moderation_reviews_append_only;
update public.projects set publication_state='unpublished',published_revision_id=null
 where id='84444444-4444-4444-8444-444444444444';
delete from public.project_revisions where id='84555555-5555-4555-8555-555555555555';
delete from public.projects where id='84444444-4444-4444-8444-444444444444';
delete from auth.users where id in ('84111111-1111-4111-8111-111111111111','84222222-2222-4222-8222-222222222222','84333333-3333-4333-8333-333333333333');
commit;
