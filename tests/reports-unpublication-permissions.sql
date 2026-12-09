-- Run only on the designated test archive. All changes roll back.
begin;

do $$ begin
  if has_function_privilege('anon', 'public.submit_guest_report(uuid,public.report_reason,text,text)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.submit_guest_report(uuid,public.report_reason,text,text)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.submit_guest_report(uuid,public.report_reason,text,text)', 'EXECUTE')
    or has_table_privilege('authenticated', 'public.content_reports', 'UPDATE')
    or has_function_privilege('anon', 'public.unpublish_project(uuid,text)', 'EXECUTE')
    or has_function_privilege('anon', 'public.decide_report(uuid,public.report_status)', 'EXECUTE') then
    raise exception 'report and publication grants are incorrect';
  end if;
end $$;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at) values
('a1111111-1111-4111-8111-111111111111','00000000-0000-0000-0000-000000000000','authenticated','authenticated','report-student@example.invalid','x',now(),now(),now()),
('a2222222-2222-4222-8222-222222222222','00000000-0000-0000-0000-000000000000','authenticated','authenticated','report-admin@example.invalid','x',now(),now(),now());
update public.profiles set role='admin' where id='a2222222-2222-4222-8222-222222222222';

select set_config('zsa.report.project',
  (select id::text from public.projects where publication_state='published' order by id limit 1), true);
select set_config('zsa.report.category',
  (select category_slug from public.public_project_content where id=current_setting('zsa.report.project')::uuid), true);
select set_config('zsa.report.category_count',
  (select project_count::text from public.public_category_counts()
    where slug=current_setting('zsa.report.category')), true);
do $$ begin
  if current_setting('zsa.report.project', true) is null then raise exception 'test archive needs one published demo project'; end if;
end $$;
insert into public.saved_projects(user_id,project_id)
  values ('a1111111-1111-4111-8111-111111111111',current_setting('zsa.report.project')::uuid);
select set_config('zsa.report.media',
  coalesce((select id::text from public.project_media
    where revision_id=(select published_revision_id from public.projects where id=current_setting('zsa.report.project')::uuid)
    limit 1),''), true);

set local role service_role;
select public.submit_guest_report(current_setting('zsa.report.project')::uuid,'privacy','A specific privacy concern. ',repeat('a',64));
select public.submit_guest_report(current_setting('zsa.report.project')::uuid,'copyright','A specific copyright concern.',repeat('a',64));
select public.submit_guest_report(current_setting('zsa.report.project')::uuid,'unsafe','A specific safety concern. ',repeat('a',64));
do $$ begin
  begin
    perform public.submit_guest_report(current_setting('zsa.report.project')::uuid,'spam','A specific spam concern here.',repeat('a',64));
    raise exception 'fourth hourly report was accepted';
  exception when sqlstate 'P0003' then null; end;
  begin
    perform public.submit_guest_report(current_setting('zsa.report.project')::uuid,'other',null,repeat('b',64));
    raise exception 'invalid other report was accepted';
  exception when invalid_parameter_value then null; end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','a1111111-1111-4111-8111-111111111111',true);
do $$ begin
  if exists (select 1 from public.content_reports where project_id=current_setting('zsa.report.project')::uuid) then
    raise exception 'student read confidential reports';
  end if;
  begin
    perform public.unpublish_project(current_setting('zsa.report.project')::uuid,'Student should not unpublish this');
    raise exception 'student unpublished project';
  exception when insufficient_privilege then null; end;
  begin
    perform public.decide_report((select id from public.content_reports limit 1),'resolved');
    raise exception 'student decided report';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','a2222222-2222-4222-8222-222222222222',true);
select public.decide_report((select id from public.content_reports where project_id=current_setting('zsa.report.project')::uuid order by created_at,id limit 1),'resolved');
do $$ begin
  if (select count(*) from public.audit_events where action='report_decided'
      and subject_id in (select id from public.content_reports where project_id=current_setting('zsa.report.project')::uuid)) <> 1 then
    raise exception 'report decision audit missing';
  end if;
end $$;
select public.unpublish_project(current_setting('zsa.report.project')::uuid,'Reported privacy issue pending review');
do $$ begin
  if exists (select 1 from public.public_project_content where id=current_setting('zsa.report.project')::uuid)
    or exists (select 1 from public.public_project_media where id::text=current_setting('zsa.report.media',true))
    or exists (select 1 from public.public_project_cards where id=current_setting('zsa.report.project')::uuid)
    or (select project_count from public.public_category_counts() where slug=current_setting('zsa.report.category'))
      <> current_setting('zsa.report.category_count')::bigint - 1
    or (select publication_state from public.projects where id=current_setting('zsa.report.project')::uuid) <> 'unpublished'
    or (select published_revision_id from public.projects where id=current_setting('zsa.report.project')::uuid) is null
    or not exists (select 1 from public.audit_events where action='project_unpublished'
      and subject_id=current_setting('zsa.report.project')::uuid
      and metadata->>'reason'='Reported privacy issue pending review') then
    raise exception 'unpublish visibility, history, or audit failed';
  end if;
  begin
    perform public.unpublish_project(current_setting('zsa.report.project')::uuid,'Second unpublish should conflict');
    raise exception 'duplicate unpublish accepted';
  exception when serialization_failure then null; end;
end $$;
reset role;

set local role anon;
do $$ begin
  if exists (select 1 from public.public_project_content where id=current_setting('zsa.report.project')::uuid)
    or exists (select 1 from public.public_project_media where id::text=current_setting('zsa.report.media',true)) then
    raise exception 'unpublished project or media leaked to guest';
  end if;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','a1111111-1111-4111-8111-111111111111',true);
do $$ begin
  if exists (select 1 from public.saved_projects where project_id=current_setting('zsa.report.project')::uuid)
    or exists (select 1 from public.public_project_content where id=current_setting('zsa.report.project')::uuid)
    or exists (select 1 from public.public_project_media where id::text=current_setting('zsa.report.media',true)) then
    raise exception 'unpublished content leaked to saved student';
  end if;
end $$;
reset role;

rollback;
