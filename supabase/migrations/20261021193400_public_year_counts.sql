-- Years offered by the public filter come only from approved, currently
-- published revisions visible through the invoker-secured public view.
create function public.public_project_year_counts()
returns table (project_year integer, project_count bigint)
language sql stable security invoker set search_path = '' as $$
  select pc.project_year::integer, count(pc.id)::bigint
  from public.public_project_content pc
  group by pc.project_year
  order by pc.project_year desc;
$$;

revoke all on function public.public_project_year_counts() from public, anon, authenticated;
grant execute on function public.public_project_year_counts() to anon, authenticated;
