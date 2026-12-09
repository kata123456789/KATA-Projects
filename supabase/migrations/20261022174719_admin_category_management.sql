-- Prompt 25. Category identity survives changes to labels, order and availability.
-- Keep the published pointer as the only source of public project content.

create function archive_internal.guard_category_identity()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.id is distinct from old.id or new.slug is distinct from old.slug then
    raise exception 'category identity and slug are immutable' using errcode = '23514';
  end if;
  new.name := btrim(new.name);
  return new;
end;
$$;
create trigger categories_guard_identity before update on public.categories
  for each row execute function archive_internal.guard_category_identity();

-- A published project keeps its approved content and category label when the
-- category is deactivated. Only active categories appear in the category API.
drop policy categories_select_active on public.categories;
drop policy categories_select_authenticated on public.categories;
create policy categories_select_public_or_referenced on public.categories
  for select to anon using (
    is_active or exists (
      select 1 from public.project_revisions r
      join public.projects p on p.published_revision_id = r.id
        and p.id = r.project_id and p.publication_state = 'published'
      where r.category_id = public.categories.id and r.status = 'approved'
    )
  );
create policy categories_select_authenticated on public.categories
  for select to authenticated using (
    is_active or (select archive_internal.is_admin()) or exists (
      select 1 from public.project_revisions r
      join public.projects p on p.published_revision_id = r.id
        and p.id = r.project_id and p.publication_state = 'published'
      where r.category_id = public.categories.id and r.status = 'approved'
    )
  );

create or replace view public.public_project_content with (security_invoker = true) as
  select p.id, p.slug, r.id as revision_id, r.title, r.summary,
    r.project_year, c.slug as category_slug, c.name as category_name,
    p.last_published_at as published_at, r.author_byline,
    r.problem_statement, r.objectives, r.methodology, r.results,
    r.conclusion, r.references_text, r.tags, r.search_document
  from public.projects p
  join public.project_revisions r on r.id = p.published_revision_id
    and r.project_id = p.id and r.status = 'approved'
  join public.categories c on c.id = r.category_id
  where p.publication_state = 'published';

create or replace view public.public_project_media with (security_invoker = true) as
  select m.id, m.revision_id, m.media_type, m.mime_type,
    m.alt_text, m.is_cover, m.sort_order
  from public.project_media m
  join public.project_revisions r on r.id = m.revision_id and r.status = 'approved'
  join public.projects p on p.id = r.project_id
    and p.published_revision_id = r.id and p.publication_state = 'published'
  join public.categories c on c.id = r.category_id
  where m.validation_status = 'accepted';

create or replace view public.public_project_cards with (security_invoker = true) as
  select p.id, p.slug, r.title, r.summary, r.project_year,
    c.slug as category_slug, c.name as category_name,
    p.last_published_at as published_at
  from public.projects p
  join public.project_revisions r on r.id = p.published_revision_id
    and r.project_id = p.id and r.status = 'approved'
  join public.categories c on c.id = r.category_id
  where p.publication_state = 'published';

-- Direct Data API writes cannot bypass the transactional audit routine.
revoke insert, update on public.categories from authenticated;
drop policy categories_admin_insert on public.categories;
drop policy categories_admin_update on public.categories;

create function archive_internal.manage_category(
  target_id uuid, requested_name text, requested_slug text,
  requested_description text, requested_display_order integer,
  requested_active boolean
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  old_row public.categories%rowtype;
  new_row public.categories%rowtype;
  clean_name text := btrim(coalesce(requested_name, ''));
  clean_slug text := btrim(coalesce(requested_slug, ''));
  clean_description text := nullif(btrim(coalesce(requested_description, '')), '');
  action_name text;
begin
  if actor is null or not (select archive_internal.is_admin()) then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  if char_length(clean_name) not between 1 and 80
    or clean_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    or char_length(clean_slug) not between 1 and 100
    or char_length(coalesce(clean_description, '')) > 500
    or requested_display_order is null or requested_display_order not between 0 and 32767
    or requested_active is null then
    raise exception 'Invalid category fields.' using errcode = '22023';
  end if;

  if target_id is null then
    if not requested_active then
      raise exception 'New categories must start active.' using errcode = '22023';
    end if;
    insert into public.categories (name, slug, description, display_order, is_active)
      values (clean_name, clean_slug, clean_description, requested_display_order, true)
      returning * into new_row;
    action_name := 'category.created';
  else
    select * into old_row from public.categories where id = target_id for update;
    if not found then
      raise exception 'Category was not found.' using errcode = 'P0002';
    end if;
    if clean_slug <> old_row.slug then
      raise exception 'Category slug cannot change.' using errcode = '22023';
    end if;
    if (old_row.name, old_row.description, old_row.display_order, old_row.is_active)
      is not distinct from (clean_name, clean_description, requested_display_order::smallint, requested_active) then
      return old_row.id;
    end if;
    update public.categories set name = clean_name, description = clean_description,
      display_order = requested_display_order, is_active = requested_active
      where id = target_id returning * into new_row;
    action_name := case when old_row.is_active and not new_row.is_active then 'category.deactivated'
      when not old_row.is_active and new_row.is_active then 'category.reactivated'
      else 'category.updated' end;
  end if;

  insert into public.audit_events (actor_id, action, subject_type, subject_id, metadata)
    values (actor, action_name, 'category', new_row.id,
      jsonb_build_object('before', case when target_id is null then null else
        jsonb_build_object('name', old_row.name, 'slug', old_row.slug,
          'description', old_row.description, 'display_order', old_row.display_order,
          'is_active', old_row.is_active) end,
        'after', jsonb_build_object('name', new_row.name, 'slug', new_row.slug,
          'description', new_row.description, 'display_order', new_row.display_order,
          'is_active', new_row.is_active)));
  return new_row.id;
end;
$$;
revoke all on function archive_internal.manage_category(uuid,text,text,text,integer,boolean)
  from public, anon, authenticated;

create function public.manage_category(
  target_id uuid, requested_name text, requested_slug text,
  requested_description text, requested_display_order integer,
  requested_active boolean
) returns uuid language sql security invoker set search_path = '' as $$
  select archive_internal.manage_category(target_id, requested_name, requested_slug,
    requested_description, requested_display_order, requested_active);
$$;
revoke all on function public.manage_category(uuid,text,text,text,integer,boolean)
  from public, anon, authenticated;
grant execute on function public.manage_category(uuid,text,text,text,integer,boolean)
  to authenticated;
grant execute on function archive_internal.manage_category(uuid,text,text,text,integer,boolean)
  to authenticated;

create function public.admin_category_counts()
returns table (id uuid, name varchar, slug varchar, description text,
  display_order smallint, is_active boolean, project_count bigint)
language plpgsql stable security invoker set search_path = '' as $$
begin
  if not (select archive_internal.is_admin()) then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  return query
    select c.id, c.name, c.slug, c.description, c.display_order, c.is_active,
      count(p.id)::bigint as project_count
    from public.categories c
    left join public.project_revisions r on r.category_id = c.id and r.status = 'approved'
    left join public.projects p on p.published_revision_id = r.id
      and p.id = r.project_id and p.publication_state = 'published'
    group by c.id
    order by c.display_order, c.name, c.id;
end;
$$;
revoke all on function public.admin_category_counts() from public, anon, authenticated;
grant execute on function public.admin_category_counts() to authenticated;
