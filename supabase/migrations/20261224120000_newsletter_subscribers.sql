-- Newsletter subscribers (owner approval in principle 1 December 2026; built 24 December 2026).
-- Only the server (service role) reads or writes this table, through the two functions below.
-- Browsers, students and administrators get no direct access.
create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  unsubscribe_token uuid not null default gen_random_uuid(),
  source text not null default 'homepage',
  created_at timestamptz not null default now(),
  constraint newsletter_email_normalised check (email = lower(btrim(email))),
  constraint newsletter_email_length check (char_length(email) between 3 and 254),
  constraint newsletter_email_shape check (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint newsletter_source_known check (source in ('homepage'))
);
create unique index newsletter_subscribers_email_key on public.newsletter_subscribers(email);
create unique index newsletter_subscribers_token_key on public.newsletter_subscribers(unsubscribe_token);
alter table public.newsletter_subscribers enable row level security;
revoke all on public.newsletter_subscribers from public, anon, authenticated;
grant select, insert, delete on public.newsletter_subscribers to service_role;

-- Hourly sign-up counters keyed by an HMAC of the client address (raw addresses are never stored).
create table archive_internal.newsletter_rate_limits (
  rate_key text not null,
  hour_start timestamptz not null,
  attempts integer not null default 1,
  primary key (rate_key, hour_start),
  constraint newsletter_attempts_range check (attempts between 1 and 5)
);
create index newsletter_rate_limits_hour_idx on archive_internal.newsletter_rate_limits(hour_start);
revoke all on archive_internal.newsletter_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on archive_internal.newsletter_rate_limits to service_role;

create function archive_internal.prune_newsletter_rate_limits()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from archive_internal.newsletter_rate_limits
    where hour_start < clock_timestamp() - interval '48 hours';
  return null;
end;
$$;
revoke all on function archive_internal.prune_newsletter_rate_limits() from public, anon, authenticated;
create trigger newsletter_rate_limits_prune after insert on archive_internal.newsletter_rate_limits
  for each statement execute function archive_internal.prune_newsletter_rate_limits();

-- Adds an address. Repeating a sign-up is a silent no-op, so the response never reveals
-- whether an address is already on the list. Five attempts per rate key per hour.
create function public.subscribe_newsletter(subscriber_email text, request_rate_key text)
returns void language plpgsql security invoker set search_path = '' as $$
declare cleaned text := lower(btrim(coalesce(subscriber_email, '')));
begin
  if request_rate_key !~ '^[0-9a-f]{64}$'
    or char_length(cleaned) not between 3 and 254
    or cleaned !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Invalid sign-up.' using errcode = '22023';
  end if;
  insert into archive_internal.newsletter_rate_limits(rate_key, hour_start, attempts)
    values (request_rate_key, date_trunc('hour', clock_timestamp()), 1)
    on conflict (rate_key, hour_start) do update
      set attempts = archive_internal.newsletter_rate_limits.attempts + 1
      where archive_internal.newsletter_rate_limits.attempts < 5;
  if not found then
    raise exception 'Sign-up limit reached.' using errcode = 'P0003';
  end if;
  insert into public.newsletter_subscribers(email) values (cleaned)
    on conflict (email) do nothing;
end;
$$;
revoke all on function public.subscribe_newsletter(text, text) from public, anon, authenticated;
grant execute on function public.subscribe_newsletter(text, text) to service_role;

-- Removes the address holding this token. Unknown tokens are a silent no-op.
create function public.unsubscribe_newsletter(token uuid)
returns void language sql security invoker set search_path = '' as $$
  delete from public.newsletter_subscribers where unsubscribe_token = token;
$$;
revoke all on function public.unsubscribe_newsletter(uuid) from public, anon, authenticated;
grant execute on function public.unsubscribe_newsletter(uuid) to service_role;
