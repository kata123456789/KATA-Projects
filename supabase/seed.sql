-- Local db reset runs this after the migrations. It is deliberately idempotent
-- because the category migration already installs the same base vocabulary.
insert into public.categories (name, slug, display_order) values
  ('Agricultural Sciences', 'agricultural-science', 10),
  ('Animal Sciences', 'animal-sciences', 20),
  ('Biomedical & Medical Sciences', 'biomedical-sciences', 30),
  ('Chemistry & Biochemistry', 'chemistry', 40),
  ('Computer Science & Software Development', 'computer-science', 50),
  ('Earth Sciences', 'earth-sciences', 60),
  ('Energy', 'energy', 70),
  ('Engineering', 'engineering', 80),
  ('Environmental Sciences', 'environmental-science', 90),
  ('Mathematics', 'mathematics', 100),
  ('Plant Sciences', 'plant-sciences', 110),
  ('Physics', 'physics', 120),
  ('Astronomy & Space Sciences', 'astronomy-space-sciences', 130),
  ('Social Sciences', 'social-sciences', 140)
on conflict do nothing;
