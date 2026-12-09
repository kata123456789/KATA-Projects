-- Local db reset runs this after the migrations. It is deliberately idempotent
-- because the category migration already installs the same base vocabulary.
insert into public.categories (name, slug, display_order) values
  ('Biology', 'biology', 10),
  ('Chemistry', 'chemistry', 20),
  ('Physics', 'physics', 30),
  ('Computer Science', 'computer-science', 40),
  ('Engineering', 'engineering', 50),
  ('Agricultural Science', 'agricultural-science', 60),
  ('Environmental Science', 'environmental-science', 70),
  ('Mathematics', 'mathematics', 80)
on conflict do nothing;
