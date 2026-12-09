-- Covers the composite same-project publication FK and pointer join.
drop index public.projects_published_revision_idx;
create index projects_published_revision_project_idx
  on public.projects (published_revision_id, id)
  where published_revision_id is not null;
