-- Prompt 10: public reads are tied to the current approved pointer. These
-- invoker views apply the caller's base-table RLS and project only safe data.

alter table public.project_revisions
  add column search_document tsvector not null default ''::tsvector;

create function archive_internal.update_revision_search_document()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.search_document :=
    setweight(to_tsvector('english'::regconfig, coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('english'::regconfig, coalesce(new.summary, '')), 'B') ||
    setweight(to_tsvector('english'::regconfig, coalesce(array_to_string(new.tags, ' '), '')), 'C');
  return new;
end;
$$;

create trigger revision_search_document_before_write
  before insert or update of title, summary, tags on public.project_revisions
  for each row execute function archive_internal.update_revision_search_document();

-- A controlled migration backfill also covers already approved snapshots.
-- The derived index column changes, not their reviewed content.
alter table public.project_revisions disable trigger project_revisions_guard_update;
update public.project_revisions set title = title;
alter table public.project_revisions enable trigger project_revisions_guard_update;
drop index public.project_revisions_search_idx;
create index project_revisions_search_document_idx
  on public.project_revisions using gin (search_document);
grant select (search_document) on public.project_revisions to anon;

-- The direct media table remains column restricted; storage_key is never
-- granted to anon or authenticated. This policy lets invoker views project
-- accepted media from the currently published approved revision only.
create policy media_select_published on public.project_media
  for select to anon
  using (
    validation_status = 'accepted' and exists (
      select 1 from public.project_revisions r
      join public.projects p on p.id = r.project_id
      where r.id = revision_id and r.status = 'approved'
        and p.publication_state = 'published'
        and p.published_revision_id = r.id
    )
  );

drop policy media_select_owner_admin on public.project_media;
create policy media_select_authenticated on public.project_media
  for select to authenticated
  using (
    (validation_status = 'accepted' and exists (
      select 1 from public.project_revisions r
      join public.projects p on p.id = r.project_id
      where r.id = revision_id and r.status = 'approved'
        and p.publication_state = 'published'
        and p.published_revision_id = r.id
    ))
    or exists (
      select 1 from public.project_revisions r
      join public.projects p on p.id = r.project_id
      where r.id = revision_id and p.owner_id = (select auth.uid())
    )
    or (select archive_internal.is_admin())
  );
grant select (id, revision_id, media_type, mime_type, alt_text,
  is_cover, sort_order, validation_status) on public.project_media to anon;

create view public.public_project_content with (security_invoker = true) as
  select p.id, p.slug, r.id as revision_id, r.title, r.summary,
    r.project_year, c.slug as category_slug, c.name as category_name,
    p.last_published_at as published_at, r.author_byline,
    r.problem_statement, r.objectives, r.methodology, r.results,
    r.conclusion, r.references_text, r.tags, r.search_document
  from public.projects p
  join public.project_revisions r on r.id = p.published_revision_id
    and r.project_id = p.id and r.status = 'approved'
  join public.categories c on c.id = r.category_id and c.is_active
  where p.publication_state = 'published';

create view public.public_project_media with (security_invoker = true) as
  select m.id, m.revision_id, m.media_type, m.mime_type,
    m.alt_text, m.is_cover, m.sort_order
  from public.project_media m
  join public.project_revisions r on r.id = m.revision_id
    and r.status = 'approved'
  join public.projects p on p.id = r.project_id
    and p.published_revision_id = r.id
    and p.publication_state = 'published'
  join public.categories c on c.id = r.category_id and c.is_active
  where m.validation_status = 'accepted';

revoke all on public.public_project_content, public.public_project_media
  from public, anon, authenticated;
grant select on public.public_project_content, public.public_project_media
  to anon, authenticated;

create function public.public_category_counts()
returns table (
  id uuid, slug varchar, name varchar, description text,
  icon_name varchar, display_order smallint, project_count bigint
) language sql stable security invoker set search_path = '' as $$
  select c.id, c.slug, c.name, c.description, c.icon_name, c.display_order,
    count(pc.id)::bigint as project_count
  from public.categories c
  left join public.public_project_content pc on pc.category_slug = c.slug
  where c.is_active
  group by c.id
  order by c.display_order, c.name, c.id;
$$;
revoke all on function public.public_category_counts() from public, anon, authenticated;
grant execute on function public.public_category_counts() to anon, authenticated;
