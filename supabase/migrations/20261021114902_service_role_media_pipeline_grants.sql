-- The core migration revoked PUBLIC's implicit grants. BYPASSRLS does not
-- supply SQL table privileges, so trusted server-only clients need explicit
-- grants for the nine application tables. Never expose the secret key to UI.
grant usage on schema public to service_role;
grant select, insert, update, delete on
  public.profiles, public.categories, public.projects,
  public.project_revisions, public.project_media, public.saved_projects,
  public.moderation_reviews, public.content_reports, public.audit_events
  to service_role;
