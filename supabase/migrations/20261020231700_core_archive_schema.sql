-- Zim Science Projects Archive: exactly nine public application tables.
-- Supabase-managed auth.users is the only identity source. This migration is
-- intentionally fail-closed: Prompt 07 adds reviewed grants and RLS policies.

create type public.user_role as enum ('student', 'admin');
create type public.account_status as enum ('active', 'suspended');
create type public.publication_state as enum ('not_published', 'published', 'unpublished');
create type public.revision_status as enum ('draft', 'pending_review', 'changes_requested', 'approved', 'rejected');
create type public.media_type as enum ('image', 'report_pdf');
create type public.media_validation_status as enum ('pending', 'accepted', 'blocked');
create type public.moderation_decision as enum ('approved', 'changes_requested', 'rejected');
create type public.report_reason as enum ('privacy', 'copyright', 'unsafe', 'spam', 'other');
create type public.report_status as enum ('open', 'resolved', 'dismissed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name varchar(60),
  role public.user_role not null default 'student',
  account_status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_not_blank check (display_name is null or length(btrim(display_name)) > 0)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name varchar(80) not null,
  slug varchar(100) not null unique,
  description text,
  icon_name varchar(60),
  display_order smallint not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_name_not_blank check (length(btrim(name)) > 0),
  constraint categories_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
create unique index categories_name_ci_key on public.categories (lower(name));
create index categories_active_order_idx on public.categories (display_order, name) where is_active;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  slug varchar(180) not null unique,
  publication_state public.publication_state not null default 'not_published',
  published_revision_id uuid,
  first_published_at timestamptz,
  last_published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint projects_published_pointer_required check (publication_state <> 'published' or published_revision_id is not null),
  constraint projects_published_dates_required check (publication_state <> 'published' or (first_published_at is not null and last_published_at is not null)),
  constraint projects_publication_dates_order check (first_published_at is null or last_published_at is null or last_published_at >= first_published_at)
);
create index projects_owner_updated_idx on public.projects (owner_id, updated_at desc);
create index projects_public_latest_idx on public.projects (last_published_at desc, id) where publication_state = 'published';
create index projects_published_revision_idx on public.projects (published_revision_id) where published_revision_id is not null;

create table public.project_revisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id),
  revision_no integer not null,
  status public.revision_status not null default 'draft',
  title varchar(120) not null default '',
  category_id uuid references public.categories(id),
  project_year smallint,
  summary text not null default '',
  problem_statement text not null default '',
  objectives text not null default '',
  methodology text not null default '',
  results text not null default '',
  conclusion text not null default '',
  references_text text,
  tags text[] not null default '{}',
  author_byline varchar(80),
  originality_attested_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_revisions_number_positive check (revision_no > 0),
  constraint project_revisions_year_range check (project_year is null or project_year between 2000 and 2100),
  constraint project_revisions_tags_limit check (cardinality(tags) <= 5 and array_ndims(tags) <= 1 and array_position(tags, null) is null),
  constraint project_revisions_title_draft_length check (char_length(title) <= 120),
  constraint project_revisions_submitted_content check (
    status = 'draft' or (
      char_length(btrim(title)) between 8 and 120
      and category_id is not null
      and project_year is not null
      and char_length(btrim(summary)) between 50 and 600
      and length(btrim(problem_statement)) > 0
      and length(btrim(objectives)) > 0
      and length(btrim(methodology)) > 0
      and length(btrim(results)) > 0
      and length(btrim(conclusion)) > 0
      and originality_attested_at is not null
      and submitted_at is not null
    )
  ),
  constraint project_revisions_project_revision_key unique (project_id, revision_no),
  -- Redundant with the PK logically; needed as a composite FK target below.
  constraint project_revisions_id_project_key unique (id, project_id)
);
create unique index project_revisions_one_pending_idx on public.project_revisions (project_id) where status = 'pending_review';
create index project_revisions_queue_idx on public.project_revisions (submitted_at, id) where status = 'pending_review';
create index project_revisions_category_year_idx on public.project_revisions (category_id, project_year);
create index project_revisions_year_idx on public.project_revisions (project_year);
create index project_revisions_search_idx on public.project_revisions
  using gin (to_tsvector('english'::regconfig, title || ' ' || summary));
create index project_revisions_tags_idx on public.project_revisions using gin (tags);

-- Add after project_revisions exists to break the projects <-> revisions cycle.
-- The two-column FK rejects a revision owned by another project.
alter table public.projects add constraint projects_published_revision_fkey
  foreign key (published_revision_id, id)
  references public.project_revisions(id, project_id)
  deferrable initially deferred;

create table public.project_media (
  id uuid primary key default gen_random_uuid(),
  revision_id uuid not null references public.project_revisions(id),
  media_type public.media_type not null,
  storage_key text not null unique,
  original_filename text not null,
  mime_type varchar(100) not null,
  size_bytes bigint not null,
  alt_text text,
  is_cover boolean not null default false,
  sort_order smallint not null default 0,
  validation_status public.media_validation_status not null default 'pending',
  created_at timestamptz not null default now(),
  constraint project_media_storage_key_not_blank check (length(btrim(storage_key)) > 0),
  constraint project_media_filename_not_blank check (length(btrim(original_filename)) > 0),
  constraint project_media_cover_image_only check (not is_cover or media_type = 'image'),
  constraint project_media_type_size check (
    (media_type = 'image' and mime_type in ('image/jpeg', 'image/png', 'image/webp') and size_bytes between 1 and 5242880)
    or (media_type = 'report_pdf' and mime_type = 'application/pdf' and size_bytes between 1 and 15728640)
  )
);
create index project_media_revision_order_idx on public.project_media (revision_id, sort_order);
create unique index project_media_one_cover_idx on public.project_media (revision_id)
  where media_type = 'image' and is_cover;
create unique index project_media_one_pdf_idx on public.project_media (revision_id)
  where media_type = 'report_pdf';

create table public.saved_projects (
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, project_id)
);
create index saved_projects_user_latest_idx on public.saved_projects (user_id, created_at desc);
create index saved_projects_project_idx on public.saved_projects (project_id);

create table public.moderation_reviews (
  id uuid primary key default gen_random_uuid(),
  revision_id uuid not null unique references public.project_revisions(id),
  admin_id uuid not null references public.profiles(id),
  decision public.moderation_decision not null,
  feedback text,
  reviewed_at timestamptz not null default now(),
  constraint moderation_feedback_required check (
    decision = 'approved' or length(btrim(coalesce(feedback, ''))) > 0
  )
);
create index moderation_reviews_admin_date_idx on public.moderation_reviews (admin_id, reviewed_at desc);

create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id),
  reporter_id uuid references public.profiles(id) on delete set null,
  reason public.report_reason not null,
  details text,
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  constraint content_reports_details_limit check (details is null or char_length(details) <= 4000),
  constraint content_reports_resolution_pair check (
    (status = 'open' and resolved_by is null and resolved_at is null)
    or (status <> 'open' and resolved_by is not null and resolved_at is not null)
  )
);
create index content_reports_status_date_idx on public.content_reports (status, created_at);
create index content_reports_project_idx on public.content_reports (project_id);
create index content_reports_reporter_idx on public.content_reports (reporter_id) where reporter_id is not null;
create index content_reports_resolver_idx on public.content_reports (resolved_by) where resolved_by is not null;

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action varchar(80) not null,
  subject_type varchar(50) not null,
  subject_id uuid not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint audit_action_not_blank check (length(btrim(action)) > 0),
  constraint audit_subject_type_not_blank check (length(btrim(subject_type)) > 0),
  constraint audit_metadata_object check (jsonb_typeof(metadata) = 'object')
);
create index audit_events_actor_date_idx on public.audit_events (actor_id, created_at desc);
create index audit_events_subject_date_idx on public.audit_events (subject_type, subject_id, created_at desc);

-- Internal trigger functions are not in the exposed public API schema.
create schema archive_internal;
revoke all on schema archive_internal from public, anon, authenticated;

create function archive_internal.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger profiles_touch_updated_at before update on public.profiles
  for each row execute function archive_internal.touch_updated_at();
create trigger categories_touch_updated_at before update on public.categories
  for each row execute function archive_internal.touch_updated_at();
create trigger projects_touch_updated_at before update on public.projects
  for each row execute function archive_internal.touch_updated_at();
create trigger project_revisions_touch_updated_at before update on public.project_revisions
  for each row execute function archive_internal.touch_updated_at();

create function archive_internal.guard_project_identity()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.id is distinct from old.id or new.owner_id is distinct from old.owner_id or new.slug is distinct from old.slug then
    raise exception 'project identity, owner, and slug are immutable';
  end if;
  if (old.publication_state = 'not_published' and new.publication_state = 'unpublished')
    or (old.publication_state = 'published' and new.publication_state = 'not_published')
    or (old.publication_state = 'unpublished' and new.publication_state = 'not_published') then
    raise exception 'invalid publication transition';
  end if;
  return new;
end;
$$;
create trigger projects_guard_identity before update on public.projects
  for each row execute function archive_internal.guard_project_identity();

-- Only a new, separately numbered draft can replace a submitted snapshot.
create function archive_internal.guard_revision_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.id is distinct from old.id or new.project_id is distinct from old.project_id or new.revision_no is distinct from old.revision_no then
    raise exception 'revision identity, project, and number are immutable';
  end if;
  if old.status = 'draft' and new.status not in ('draft', 'pending_review') then
    raise exception 'invalid revision transition';
  elsif old.status = 'pending_review' and new.status not in ('pending_review', 'approved', 'changes_requested', 'rejected') then
    raise exception 'invalid revision transition';
  elsif old.status in ('approved', 'changes_requested', 'rejected') and new.status <> old.status then
    raise exception 'submitted revision status is final';
  end if;
  if old.status <> 'draft' and (to_jsonb(new) - 'status' - 'updated_at') is distinct from
    (to_jsonb(old) - 'status' - 'updated_at') then
    raise exception 'submitted revision content is immutable';
  end if;
  if old.status = 'draft' and new.status = 'pending_review' then
    if new.project_year > extract(year from current_date)::int then
      raise exception 'project year cannot be in the future';
    end if;
    if not exists (select 1 from public.categories c where c.id = new.category_id and c.is_active) then
      raise exception 'submitted category must be active';
    end if;
    if exists (select 1 from public.project_media m where m.revision_id = new.id and m.validation_status <> 'accepted') then
      raise exception 'all submitted media must be accepted';
    end if;
  end if;
  return new;
end;
$$;
create trigger project_revisions_guard_update before update on public.project_revisions
  for each row execute function archive_internal.guard_revision_update();

create function archive_internal.guard_media_change()
returns trigger language plpgsql set search_path = '' as $$
declare revision_id_to_check uuid;
begin
  revision_id_to_check := case when tg_op = 'DELETE' then old.revision_id else new.revision_id end;
  -- Serialize concurrent uploads against the parent revision before counting.
  perform 1 from public.project_revisions where id = revision_id_to_check and status = 'draft' for update;
  if not found then raise exception 'media changes require a draft revision'; end if;
  if tg_op = 'DELETE' then return old; end if;
  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id or new.revision_id is distinct from old.revision_id then
      raise exception 'media identity and revision are immutable';
    end if;
    if new.media_type = 'image' and
      (select count(*) from public.project_media where revision_id = revision_id_to_check and media_type = 'image' and id <> old.id) >= 6 then
      raise exception 'a revision can have at most six images';
    end if;
  elsif new.media_type = 'image' then
    if (select count(*) from public.project_media where revision_id = revision_id_to_check and media_type = 'image') >= 6 then
      raise exception 'a revision can have at most six images';
    end if;
  end if;
  return new;
end;
$$;
create trigger project_media_guard_change before insert or update or delete on public.project_media
  for each row execute function archive_internal.guard_media_change();

create function archive_internal.guard_append_only()
returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception '% rows are append-only', tg_table_name;
end;
$$;
create trigger moderation_reviews_append_only before update or delete on public.moderation_reviews
  for each row execute function archive_internal.guard_append_only();
create trigger audit_events_append_only before update or delete on public.audit_events
  for each row execute function archive_internal.guard_append_only();

create function archive_internal.guard_review_insert()
returns trigger language plpgsql set search_path = '' as $$
declare revision_state public.revision_status;
begin
  if not exists (select 1 from public.profiles p where p.id = new.admin_id and p.role = 'admin' and p.account_status = 'active') then
    raise exception 'reviewer must be an active admin';
  end if;
  select status into revision_state from public.project_revisions where id = new.revision_id;
  if revision_state is null or revision_state = 'draft' then
    raise exception 'only a submitted revision can be reviewed';
  end if;
  if revision_state <> 'pending_review' and revision_state::text <> new.decision::text then
    raise exception 'review decision does not match revision status';
  end if;
  return new;
end;
$$;
create trigger moderation_reviews_guard_insert before insert on public.moderation_reviews
  for each row execute function archive_internal.guard_review_insert();

-- A decision and its final revision status must commit together. The unique
-- revision_id on moderation_reviews makes retries conflict instead of duplicating.
create function archive_internal.validate_revision_decision()
returns trigger language plpgsql security definer set search_path = '' as $$
declare current_revision public.project_revisions%rowtype;
begin
  select * into current_revision from public.project_revisions where id = new.id;
  if current_revision.status in ('approved', 'changes_requested', 'rejected') and not exists (
    select 1 from public.moderation_reviews m
    where m.revision_id = current_revision.id
      and m.decision::text = current_revision.status::text
  ) then
    raise exception 'final revision status requires a matching moderation decision';
  end if;
  return null;
end;
$$;
create constraint trigger project_revisions_decision_required
  after insert or update of status on public.project_revisions
  deferrable initially deferred for each row
  execute function archive_internal.validate_revision_decision();

-- Deferred because approval, review insert, audit insert, and pointer change
-- must occur in one transaction. It checks the final project row at commit.
create function archive_internal.validate_published_revision()
returns trigger language plpgsql security definer set search_path = '' as $$
declare current_project public.projects%rowtype;
begin
  select * into current_project from public.projects where id = new.id;
  if current_project.published_revision_id is not null and not exists (
    select 1 from public.project_revisions r
    join public.moderation_reviews m on m.revision_id = r.id and m.decision = 'approved'
    where r.id = current_project.published_revision_id
      and r.project_id = current_project.id
      and r.status = 'approved'
  ) then
    raise exception 'published revision must be approved, reviewed, and belong to its project';
  end if;
  return null;
end;
$$;
create constraint trigger projects_approved_pointer
  after insert or update of published_revision_id, publication_state on public.projects
  deferrable initially deferred for each row
  execute function archive_internal.validate_published_revision();

-- Auth's privileged trigger inserts only the ID. Metadata cannot set role.
create function archive_internal.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function archive_internal.handle_new_user();
insert into public.profiles (id)
select id from auth.users on conflict (id) do nothing;

-- No direct Data API access until the ownership/publication RLS policies and
-- matching narrow grants are added in Prompt 07. Revoke legacy auto-grants.
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.projects enable row level security;
alter table public.project_revisions enable row level security;
alter table public.project_media enable row level security;
alter table public.saved_projects enable row level security;
alter table public.moderation_reviews enable row level security;
alter table public.content_reports enable row level security;
alter table public.audit_events enable row level security;

revoke all on public.profiles, public.categories, public.projects,
  public.project_revisions, public.project_media, public.saved_projects,
  public.moderation_reviews, public.content_reports, public.audit_events
  from public, anon, authenticated;
revoke all on function archive_internal.touch_updated_at(),
  archive_internal.guard_project_identity(), archive_internal.guard_revision_update(),
  archive_internal.guard_media_change(), archive_internal.guard_review_insert(),
  archive_internal.guard_append_only(), archive_internal.validate_revision_decision(),
  archive_internal.validate_published_revision(),
  archive_internal.handle_new_user() from public, anon, authenticated;
