-- Contact message permissions. Run only on a test archive. All changes roll back.
begin;

do $$ begin
  if has_function_privilege('anon', 'public.submit_contact_message(text,text,public.contact_topic,text,text)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.submit_contact_message(text,text,public.contact_topic,text,text)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.submit_contact_message(text,text,public.contact_topic,text,text)', 'EXECUTE')
    or has_table_privilege('anon', 'public.contact_messages', 'SELECT')
    or has_table_privilege('anon', 'public.contact_messages', 'INSERT')
    or has_table_privilege('authenticated', 'public.contact_messages', 'INSERT')
    or has_table_privilege('authenticated', 'public.contact_messages', 'UPDATE')
    or has_table_privilege('authenticated', 'public.contact_messages', 'DELETE')
    or has_function_privilege('anon', 'public.set_contact_message_status(uuid,public.contact_status)', 'EXECUTE')
    or has_function_privilege('anon', 'public.delete_contact_message(uuid)', 'EXECUTE') then
    raise exception 'contact message grants are incorrect';
  end if;
end $$;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at) values
('c1111111-1111-4111-8111-111111111111','00000000-0000-0000-0000-000000000000','authenticated','authenticated','contact-student@example.invalid','x',now(),now(),now()),
('c2222222-2222-4222-8222-222222222222','00000000-0000-0000-0000-000000000000','authenticated','authenticated','contact-admin@example.invalid','x',now(),now(),now());
update public.profiles set role='admin' where id='c2222222-2222-4222-8222-222222222222';

-- Service role: three messages an hour per key, then P0003. Invalid input is refused.
set local role service_role;
select public.submit_contact_message(' Test Sender ', ' Sender@Example.org ', 'general', 'A first message that is long enough.', repeat('c',64));
select public.submit_contact_message('Test Sender', 'sender@example.org', 'privacy', 'A second message that is long enough.', repeat('c',64));
select public.submit_contact_message('Test Sender', 'sender@example.org', 'other', 'A third message that is long enough.', repeat('c',64));
do $$ begin
  begin
    perform public.submit_contact_message('Test Sender', 'sender@example.org', 'other', 'A fourth message that is long enough.', repeat('c',64));
    raise exception 'fourth message was not rate limited';
  exception when sqlstate 'P0003' then null; end;
  begin
    perform public.submit_contact_message('Test Sender', 'not-an-email', 'other', 'A message that is long enough to pass.', repeat('d',64));
    raise exception 'invalid email was accepted';
  exception when sqlstate '22023' then null; end;
  begin
    perform public.submit_contact_message('Test Sender', 'sender@example.org', 'other', 'short', repeat('d',64));
    raise exception 'short message was accepted';
  exception when sqlstate '22023' then null; end;
  if (select count(*) from public.contact_messages where sender_email = 'sender@example.org') <> 3
    or not exists (select 1 from public.contact_messages where sender_name = 'Test Sender' and sender_email = 'sender@example.org' and topic = 'general') then
    raise exception 'messages were not stored trimmed and lower-cased';
  end if;
end $$;
select set_config('zsa.contact.message', (select id::text from public.contact_messages where topic = 'privacy' and sender_email = 'sender@example.org'), true);
reset role;

-- Anonymous visitors and students cannot read or change messages.
set local role anon;
do $$ begin
  if exists (select 1 from public.contact_messages) then raise exception 'anon can read messages'; end if;
exception when insufficient_privilege then null; end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'c1111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claims', '{"sub":"c1111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
do $$ begin
  if exists (select 1 from public.contact_messages) then raise exception 'student can read messages'; end if;
  begin
    perform public.set_contact_message_status(current_setting('zsa.contact.message')::uuid, 'handled');
    raise exception 'student changed a message status';
  exception when sqlstate '42501' then null; end;
  begin
    perform public.delete_contact_message(current_setting('zsa.contact.message')::uuid);
    raise exception 'student deleted a message';
  exception when sqlstate '42501' then null; end;
end $$;

-- Administrators read, mark handled (audited, no personal data in metadata), and delete.
select set_config('request.jwt.claim.sub', 'c2222222-2222-4222-8222-222222222222', true);
select set_config('request.jwt.claims', '{"sub":"c2222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
do $$ begin
  if (select count(*) from public.contact_messages where sender_email = 'sender@example.org') <> 3 then raise exception 'admin cannot read messages'; end if;
  perform public.set_contact_message_status(current_setting('zsa.contact.message')::uuid, 'handled');
  if not exists (select 1 from public.contact_messages where id = current_setting('zsa.contact.message')::uuid
    and status = 'handled' and handled_by = 'c2222222-2222-4222-8222-222222222222' and handled_at is not null) then
    raise exception 'status change was not stored';
  end if;
  begin
    perform public.set_contact_message_status(current_setting('zsa.contact.message')::uuid, 'handled');
    raise exception 'repeated status change was not refused';
  exception when sqlstate '40001' then null; end;
  perform public.set_contact_message_status(current_setting('zsa.contact.message')::uuid, 'open');
  perform public.delete_contact_message(current_setting('zsa.contact.message')::uuid);
  if exists (select 1 from public.contact_messages where id = current_setting('zsa.contact.message')::uuid) then
    raise exception 'message was not deleted';
  end if;
end $$;
reset role;

do $$ begin
  if (select count(*) from public.audit_events where subject_id = current_setting('zsa.contact.message')::uuid
      and action in ('contact_message_status', 'contact_message_deleted')) <> 3 then
    raise exception 'contact actions were not audited';
  end if;
  if exists (select 1 from public.audit_events where subject_id = current_setting('zsa.contact.message')::uuid
      and (metadata::text ilike '%sender%' or metadata::text ilike '%example.org%' or metadata::text ilike '%long enough%')) then
    raise exception 'audit metadata contains personal data';
  end if;
end $$;

rollback;
