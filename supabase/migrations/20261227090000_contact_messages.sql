-- Contact us (owner decision, 27 December 2026): visitors send a message from
-- /contact to a private administrator inbox at /admin/messages.
--
-- * Messages hold personal data (name, email), so only active administrators
--   can read them. No client role can insert directly: the server route calls
--   submit_contact_message with the service role after validation, a honeypot
--   check and a same-origin check.
-- * Submissions are limited per hashed client address (3 an hour). Raw
--   addresses are never stored.
-- * Status changes and deletions go through audited routines. Audit metadata
--   never copies the sender's name, email or message.

create type public.contact_topic as enum ('general', 'project_help', 'account', 'privacy', 'partnership', 'other');
create type public.contact_status as enum ('open', 'handled');

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null,
  sender_email text not null,
  topic public.contact_topic not null,
  message text not null,
  status public.contact_status not null default 'open',
  handled_by uuid references public.profiles(id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  constraint contact_name_length check (char_length(btrim(sender_name)) between 1 and 100),
  constraint contact_email_shape check (
    char_length(sender_email) between 3 and 254
    and sender_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ),
  constraint contact_message_length check (char_length(btrim(message)) between 20 and 5000),
  constraint contact_handled_pair check (
    (status = 'open' and handled_at is null)
    or (status = 'handled' and handled_at is not null)
  )
);
create index contact_messages_status_date_idx on public.contact_messages (status, created_at desc);
create index contact_messages_handler_idx on public.contact_messages (handled_by) where handled_by is not null;

alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from public, anon, authenticated;
create policy contact_admin_select on public.contact_messages
  for select to authenticated using ((select archive_internal.is_admin()));
grant select on public.contact_messages to authenticated;
grant select, insert, update, delete on public.contact_messages to service_role;

-- Private hourly counters, pruned after 48 hours like the report counters.
create table archive_internal.contact_rate_limits (
  rate_key text not null,
  hour_start timestamptz not null,
  attempts integer not null default 1,
  primary key (rate_key, hour_start),
  constraint contact_attempts_positive check (attempts between 1 and 3)
);
create index contact_rate_limits_hour_idx on archive_internal.contact_rate_limits (hour_start);
revoke all on archive_internal.contact_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on archive_internal.contact_rate_limits to service_role;

create function archive_internal.prune_contact_rate_limits()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from archive_internal.contact_rate_limits
    where hour_start < clock_timestamp() - interval '48 hours';
  return null;
end;
$$;
revoke all on function archive_internal.prune_contact_rate_limits() from public, anon, authenticated;
create trigger contact_rate_limits_prune after insert on archive_internal.contact_rate_limits
  for each statement execute function archive_internal.prune_contact_rate_limits();

create function public.submit_contact_message(
  contact_name text, contact_email text, message_topic public.contact_topic, contact_body text, request_rate_key text
) returns void language plpgsql security invoker set search_path = '' as $$
declare
  cleaned_name text := btrim(coalesce(contact_name, ''));
  cleaned_email text := lower(btrim(coalesce(contact_email, '')));
  cleaned_body text := btrim(coalesce(contact_body, ''));
begin
  if request_rate_key !~ '^[0-9a-f]{64}$' or message_topic is null
    or char_length(cleaned_name) not between 1 and 100
    or char_length(cleaned_email) not between 3 and 254
    or cleaned_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or char_length(cleaned_body) not between 20 and 5000 then
    raise exception 'Invalid contact message.' using errcode = '22023';
  end if;
  insert into archive_internal.contact_rate_limits(rate_key, hour_start, attempts)
    values (request_rate_key, date_trunc('hour', clock_timestamp()), 1)
    on conflict (rate_key, hour_start) do update
      set attempts = archive_internal.contact_rate_limits.attempts + 1
      where archive_internal.contact_rate_limits.attempts < 3;
  if not found then
    raise exception 'Contact limit reached.' using errcode = 'P0003';
  end if;
  insert into public.contact_messages(sender_name, sender_email, topic, message)
    values (cleaned_name, cleaned_email, message_topic, cleaned_body);
end;
$$;
revoke all on function public.submit_contact_message(text, text, public.contact_topic, text, text) from public, anon, authenticated;
grant execute on function public.submit_contact_message(text, text, public.contact_topic, text, text) to service_role;

-- Administrator actions: mark handled / reopen, and delete (spam, or a
-- sender's request to remove their data). Both are audited atomically.
create function archive_internal.set_contact_message_status(target_message uuid, new_status public.contact_status)
returns void language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid());
begin
  if actor is null or not (select archive_internal.is_admin()) then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  if new_status is null then
    raise exception 'Invalid status.' using errcode = '22023';
  end if;
  update public.contact_messages
    set status = new_status,
        handled_by = case when new_status = 'handled' then actor else null end,
        handled_at = case when new_status = 'handled' then clock_timestamp() else null end
    where id = target_message and status <> new_status;
  if not found then
    if exists (select 1 from public.contact_messages where id = target_message) then
      raise exception 'Message already has that status.' using errcode = '40001';
    end if;
    raise exception 'Message not found.' using errcode = 'P0002';
  end if;
  insert into public.audit_events(actor_id, action, subject_type, subject_id, metadata)
    values (actor, 'contact_message_status', 'contact_message', target_message,
      jsonb_build_object('status', new_status::text));
end;
$$;
create function public.set_contact_message_status(target_message uuid, new_status public.contact_status)
returns void language sql security invoker set search_path = '' as $$
  select archive_internal.set_contact_message_status(target_message, new_status);
$$;

create function archive_internal.delete_contact_message(target_message uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  deleted_topic public.contact_topic;
begin
  if actor is null or not (select archive_internal.is_admin()) then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  delete from public.contact_messages where id = target_message returning topic into deleted_topic;
  if not found then
    raise exception 'Message not found.' using errcode = 'P0002';
  end if;
  insert into public.audit_events(actor_id, action, subject_type, subject_id, metadata)
    values (actor, 'contact_message_deleted', 'contact_message', target_message,
      jsonb_build_object('topic', deleted_topic::text));
end;
$$;
create function public.delete_contact_message(target_message uuid)
returns void language sql security invoker set search_path = '' as $$
  select archive_internal.delete_contact_message(target_message);
$$;

revoke all on function archive_internal.set_contact_message_status(uuid, public.contact_status),
  public.set_contact_message_status(uuid, public.contact_status),
  archive_internal.delete_contact_message(uuid),
  public.delete_contact_message(uuid) from public, anon, authenticated;
grant execute on function archive_internal.set_contact_message_status(uuid, public.contact_status),
  public.set_contact_message_status(uuid, public.contact_status),
  archive_internal.delete_contact_message(uuid),
  public.delete_contact_message(uuid) to authenticated;
