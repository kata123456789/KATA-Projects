-- Prune counters older than 48 hours when a new hourly bucket is inserted.
create index report_rate_limits_hour_idx on archive_internal.report_rate_limits(hour_start);
create function archive_internal.prune_report_rate_limits()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from archive_internal.report_rate_limits
    where hour_start < clock_timestamp() - interval '48 hours';
  return null;
end;
$$;
revoke all on function archive_internal.prune_report_rate_limits() from public, anon, authenticated;
create trigger report_rate_limits_prune after insert on archive_internal.report_rate_limits
  for each statement execute function archive_internal.prune_report_rate_limits();
