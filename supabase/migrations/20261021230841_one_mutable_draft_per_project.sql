-- A project can have only one mutable draft at a time. Submitted snapshots
-- retain their independent revision numbers and cannot be edited in place.
create unique index project_revisions_one_draft_idx
  on public.project_revisions (project_id) where status = 'draft';
