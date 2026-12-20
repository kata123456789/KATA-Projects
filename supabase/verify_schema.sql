-- Read-only smoke checks. Run ONLY against a confirmed disposable local DB:
-- npx supabase db query --local --file supabase/verify_schema.sql

select count(*) as application_table_count
from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE'
  and table_name in (
    'profiles', 'categories', 'projects', 'project_revisions', 'project_media',
    'saved_projects', 'moderation_reviews', 'content_reports', 'audit_events'
  );

select count(*) as default_category_count,
       array_agg(name order by display_order) as default_categories
from public.categories
where is_active and slug in (
  'agricultural-science', 'animal-sciences', 'biomedical-sciences', 'chemistry',
  'computer-science', 'earth-sciences', 'energy', 'engineering', 'environmental-science',
  'mathematics', 'plant-sciences', 'physics', 'astronomy-space-sciences', 'social-sciences'
);

select count(*) as rls_enabled_table_count
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
  and c.relname in (
    'profiles', 'categories', 'projects', 'project_revisions', 'project_media',
    'saved_projects', 'moderation_reviews', 'content_reports', 'audit_events'
  );

select conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.projects'::regclass
  and conname in ('projects_published_revision_fkey', 'projects_published_pointer_required')
order by conname;

select indexname, indexdef
from pg_indexes
where schemaname = 'public' and indexname in (
  'project_media_one_cover_idx', 'project_media_one_pdf_idx',
  'project_revisions_one_pending_idx', 'project_revisions_search_idx'
)
order by indexname;

select column_default as new_user_role_default
from information_schema.columns
where table_schema = 'public' and table_name = 'profiles' and column_name = 'role';

select count(*) as unexpected_sensitive_columns
from information_schema.columns
where table_schema = 'public'
  and table_name in (
    'profiles', 'categories', 'projects', 'project_revisions', 'project_media',
    'saved_projects', 'moderation_reviews', 'content_reports', 'audit_events'
  )
  and column_name ~* '(^|_)(location|province|district|school|age|birth|guardian|latitude|longitude)($|_)';

select table_name, privilege_type, grantee
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon', 'authenticated')
  and table_name in (
    'profiles', 'categories', 'projects', 'project_revisions', 'project_media',
    'saved_projects', 'moderation_reviews', 'content_reports', 'audit_events'
  )
order by table_name, grantee, privilege_type;
