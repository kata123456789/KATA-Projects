-- Owner decision (20 December 2026): the archive uses fourteen categories.
-- Existing categories keep their ids and slugs (slugs are immutable) and are
-- renamed; Biology is replaced by Animal, Plant and Biomedical & Medical
-- Sciences and is deactivated, which keeps its submitted history intact.
-- Admin edits made through manage_category are audited there; this one-off
-- vocabulary change records its own audit events.

with wanted(slug, name, display_order) as (values
  ('agricultural-science', 'Agricultural Sciences', 10),
  ('animal-sciences', 'Animal Sciences', 20),
  ('biomedical-sciences', 'Biomedical & Medical Sciences', 30),
  ('chemistry', 'Chemistry & Biochemistry', 40),
  ('computer-science', 'Computer Science & Software Development', 50),
  ('earth-sciences', 'Earth Sciences', 60),
  ('energy', 'Energy', 70),
  ('engineering', 'Engineering', 80),
  ('environmental-science', 'Environmental Sciences', 90),
  ('mathematics', 'Mathematics', 100),
  ('plant-sciences', 'Plant Sciences', 110),
  ('physics', 'Physics', 120),
  ('astronomy-space-sciences', 'Astronomy & Space Sciences', 130),
  ('social-sciences', 'Social Sciences', 140)
), upserted as (
  insert into public.categories (slug, name, display_order, is_active)
    select slug, name, display_order, true from wanted
  on conflict (slug) do update
    set name = excluded.name, display_order = excluded.display_order, is_active = true
  returning id, slug, name
)
insert into public.audit_events (actor_id, action, subject_type, subject_id, metadata)
  select null, 'category.vocabulary_updated', 'category', id,
    jsonb_build_object('slug', slug, 'name', name, 'source', '20261220110000_expanded_categories')
  from upserted;

with retired as (
  update public.categories set is_active = false
    where slug = 'biology' and is_active
  returning id
)
insert into public.audit_events (actor_id, action, subject_type, subject_id, metadata)
  select null, 'category.deactivated', 'category', id,
    jsonb_build_object('slug', 'biology', 'source', '20261220110000_expanded_categories')
  from retired;
