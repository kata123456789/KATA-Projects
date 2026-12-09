-- Private rate counters keep raw addresses and reporter identities out of the archive.
create table archive_internal.report_rate_limits (
  rate_key text not null,
  hour_start timestamptz not null,
  attempts integer not null default 1,
  primary key (rate_key, hour_start),
  constraint report_attempts_positive check (attempts between 1 and 3)
);
revoke all on archive_internal.report_rate_limits from public, anon, authenticated;
grant usage on schema archive_internal to service_role;
grant select, insert, update on archive_internal.report_rate_limits to service_role;

create function public.submit_guest_report(
  target_project uuid, report_reason public.report_reason,
  report_details text, request_rate_key text
) returns void language plpgsql security invoker set search_path = '' as $$
declare cleaned text := nullif(btrim(coalesce(report_details, '')), '');
begin
  if request_rate_key !~ '^[0-9a-f]{64}$' or report_reason is null
    or char_length(coalesce(cleaned, '')) > 2000
    or (cleaned is not null and char_length(cleaned) < 10)
    or (report_reason = 'other' and cleaned is null) then
    raise exception 'Invalid report.' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.projects p
    join public.project_revisions r on r.id = p.published_revision_id
      and r.project_id = p.id and r.status = 'approved'
    where p.id = target_project and p.publication_state = 'published'
  ) then
    raise exception 'Project not found.' using errcode = 'P0002';
  end if;
  insert into archive_internal.report_rate_limits(rate_key, hour_start, attempts)
    values (request_rate_key, date_trunc('hour', clock_timestamp()), 1)
    on conflict (rate_key, hour_start) do update
      set attempts = archive_internal.report_rate_limits.attempts + 1
      where archive_internal.report_rate_limits.attempts < 3;
  if not found then
    raise exception 'Report limit reached.' using errcode = 'P0003';
  end if;
  insert into public.content_reports(project_id, reporter_id, reason, details)
    values (target_project, null, report_reason, cleaned);
end;
$$;
revoke all on function public.submit_guest_report(uuid, public.report_reason, text, text) from public, anon, authenticated;
grant execute on function public.submit_guest_report(uuid, public.report_reason, text, text) to service_role;

create or replace function archive_internal.unpublish_project(target_project uuid, unpublish_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  cleaned text := nullif(btrim(coalesce(unpublish_reason, '')), '');
begin
  if actor is null or not (select archive_internal.is_admin()) then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  if cleaned is null or char_length(cleaned) < 10 or char_length(cleaned) > 2000
    or cleaned !~ '[[:alpha:]].*[[:alpha:]].*[[:alpha:]]' then
    raise exception 'A reason of 10 to 2000 characters is required.' using errcode = '22023';
  end if;
  update public.projects set publication_state = 'unpublished'
    where id = target_project and publication_state = 'published';
  if not found then
    raise exception 'Project is no longer published.' using errcode = '40001';
  end if;
  insert into public.audit_events(actor_id, action, subject_type, subject_id, metadata)
    values (actor, 'project_unpublished', 'project', target_project,
      jsonb_build_object('reason', cleaned));
end;
$$;
create or replace function public.unpublish_project(target_project uuid, unpublish_reason text)
returns void language sql security invoker set search_path = '' as $$
  select archive_internal.unpublish_project(target_project, unpublish_reason);
$$;
revoke all on function archive_internal.unpublish_project(uuid, text),
  public.unpublish_project(uuid, text) from public, anon, authenticated;
grant execute on function archive_internal.unpublish_project(uuid, text),
  public.unpublish_project(uuid, text) to authenticated;
-- Remove the older reasonless entry points, including their grants.
drop function public.unpublish_project(uuid);
drop function archive_internal.unpublish_project(uuid);

create function archive_internal.decide_report(target_report uuid, decision public.report_status)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  project_ref uuid;
begin
  if actor is null or not (select archive_internal.is_admin()) then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  if decision not in ('resolved', 'dismissed') then
    raise exception 'Invalid report decision.' using errcode = '22023';
  end if;
  update public.content_reports
    set status = decision, resolved_by = actor, resolved_at = clock_timestamp()
    where id = target_report and status = 'open'
    returning project_id into project_ref;
  if not found then
    raise exception 'Report is no longer open.' using errcode = '40001';
  end if;
  insert into public.audit_events(actor_id, action, subject_type, subject_id, metadata)
    values (actor, 'report_decided', 'content_report', target_report,
      jsonb_build_object('decision', decision::text, 'project_id', project_ref));
end;
$$;
create function public.decide_report(target_report uuid, decision public.report_status)
returns void language sql security invoker set search_path = '' as $$
  select archive_internal.decide_report(target_report, decision);
$$;
revoke all on function archive_internal.decide_report(uuid, public.report_status),
  public.decide_report(uuid, public.report_status) from public, anon, authenticated;
grant execute on function archive_internal.decide_report(uuid, public.report_status),
  public.decide_report(uuid, public.report_status) to authenticated;

-- Report decisions must pass through the audited routine, including Data API calls.
drop policy if exists reports_admin_update on public.content_reports;
revoke update on public.content_reports from authenticated;
