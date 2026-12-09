-- Owner decision (1 December 2026): admin-authored editorial content.
--   * Competing opportunities (science fairs and competitions students can enter)
--   * Blog posts (research guides: writing a paper, researching, finding ideas)
-- One table holds both kinds. Only administrators write; the public reads only
-- published rows. Every write is audited atomically by trigger. Cover images
-- live in a private bucket and are readable only while their post is published
-- (or by an administrator).

create type public.editorial_kind as enum ('opportunity', 'blog_post');

create table public.editorial_posts (
  id uuid primary key default gen_random_uuid(),
  kind public.editorial_kind not null,
  slug varchar(120) not null,
  title varchar(140) not null,
  summary varchar(320) not null,
  body text not null default '',
  cover_image_key text,
  cover_alt varchar(200),
  byline varchar(80),
  organizer varchar(120),
  external_url varchar(500),
  deadline date,
  event_starts_on date,
  event_ends_on date,
  is_published boolean not null default false,
  published_at timestamptz,
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint editorial_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint editorial_title_not_blank check (length(btrim(title)) > 0),
  constraint editorial_summary_not_blank check (length(btrim(summary)) > 0),
  constraint editorial_body_length check (char_length(body) <= 30000),
  constraint editorial_cover_key_format check (cover_image_key is null or cover_image_key ~ '^posts/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  constraint editorial_cover_alt check (cover_image_key is null or length(btrim(coalesce(cover_alt, ''))) > 0),
  constraint editorial_external_https check (external_url is null or external_url ~ '^https://[^\s]+$'),
  constraint editorial_event_order check (event_ends_on is null or event_starts_on is null or event_ends_on >= event_starts_on),
  constraint editorial_opportunity_fields check (kind = 'opportunity' or
    (organizer is null and external_url is null and deadline is null and event_starts_on is null and event_ends_on is null)),
  constraint editorial_published_has_date check (not is_published or published_at is not null),
  constraint editorial_kind_slug_unique unique (kind, slug)
);
create index editorial_posts_public_idx on public.editorial_posts (kind, is_published, published_at desc);

create function archive_internal.prepare_editorial_post()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.title := btrim(new.title);
  new.summary := btrim(new.summary);
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := now();
  elsif new.kind is distinct from old.kind then
    raise exception 'editorial kind is immutable' using errcode = '23514';
  end if;
  -- The first publication date is kept when a post is unpublished and republished.
  if new.is_published and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;
create trigger editorial_posts_prepare before insert or update on public.editorial_posts
  for each row execute function archive_internal.prepare_editorial_post();

create function archive_internal.audit_editorial_post()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  action_name text;
  row_data public.editorial_posts%rowtype;
begin
  if tg_op = 'DELETE' then
    row_data := old;
    action_name := 'editorial.deleted';
  else
    row_data := new;
    action_name := case
      when tg_op = 'INSERT' then 'editorial.created'
      when new.is_published and not old.is_published then 'editorial.published'
      when old.is_published and not new.is_published then 'editorial.unpublished'
      else 'editorial.updated' end;
  end if;
  insert into public.audit_events (actor_id, action, subject_type, subject_id, metadata)
    values ((select auth.uid()), action_name, 'editorial_post', row_data.id,
      jsonb_build_object('kind', row_data.kind, 'slug', row_data.slug,
        'title', row_data.title, 'is_published', row_data.is_published));
  return null;
end;
$$;
revoke all on function archive_internal.audit_editorial_post() from public, anon, authenticated;
create trigger editorial_posts_audit after insert or update or delete on public.editorial_posts
  for each row execute function archive_internal.audit_editorial_post();

alter table public.editorial_posts enable row level security;
revoke all on public.editorial_posts from public, anon, authenticated;

-- Public: published rows only, and no audit columns. cover_image_key is readable
-- for published rows so the server's cover route can stream it; it only names an
-- object the storage policy below already lets the public read, and the app never
-- places it in page data (pages use /api/editorial/[id]/cover).
create policy editorial_select_published on public.editorial_posts
  for select to anon using (is_published);
create policy editorial_select_published_or_admin on public.editorial_posts
  for select to authenticated using (is_published or (select archive_internal.is_admin()));
grant select (id, kind, slug, title, summary, body, cover_image_key, cover_alt, byline, organizer,
  external_url, deadline, event_starts_on, event_ends_on, is_published,
  published_at, updated_at) on public.editorial_posts to anon;
grant select on public.editorial_posts to authenticated;

-- Administrators only. Students hold no write path.
create policy editorial_admin_insert on public.editorial_posts
  for insert to authenticated with check ((select archive_internal.is_admin()));
create policy editorial_admin_update on public.editorial_posts
  for update to authenticated
  using ((select archive_internal.is_admin()))
  with check ((select archive_internal.is_admin()));
create policy editorial_admin_delete on public.editorial_posts
  for delete to authenticated using ((select archive_internal.is_admin()));
grant insert (kind, slug, title, summary, body, cover_image_key, cover_alt, byline,
  organizer, external_url, deadline, event_starts_on, event_ends_on, is_published)
  on public.editorial_posts to authenticated;
grant update (slug, title, summary, body, cover_image_key, cover_alt, byline,
  organizer, external_url, deadline, event_starts_on, event_ends_on, is_published)
  on public.editorial_posts to authenticated;
grant delete on public.editorial_posts to authenticated;

-- Private bucket for editorial cover images (validated and re-encoded by the server).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('editorial-media', 'editorial-media', false, 5242880,
  array['image/jpeg', 'image/png', 'image/webp']);

-- A dedicated schema holding only this check, so anon gains no access to the
-- other archive_internal routines. Storage policies run as the caller, who cannot
-- read cover_image_key directly, hence a definer function.
create schema editorial_access;
revoke all on schema editorial_access from public;
grant usage on schema editorial_access to anon, authenticated;

create function editorial_access.can_read_object(object_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select (select archive_internal.is_admin()) or exists (
    select 1 from public.editorial_posts p
    where p.cover_image_key = object_name and p.is_published
  );
$$;
revoke all on function editorial_access.can_read_object(text) from public;
grant execute on function editorial_access.can_read_object(text) to anon, authenticated;

create policy zsa_editorial_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'editorial-media' and (select editorial_access.can_read_object(name)));
create policy zsa_editorial_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'editorial-media' and (select archive_internal.is_admin())
    and name ~ '^posts/[0-9a-f-]{36}\.(jpg|png|webp)$');
create policy zsa_editorial_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'editorial-media' and (select archive_internal.is_admin()));
