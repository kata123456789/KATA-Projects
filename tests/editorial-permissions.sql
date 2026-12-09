-- Run only against a confirmed disposable Supabase database after applying
-- 20261201090000_editorial_posts.sql. Every fixture is rolled back.
begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at) values
('61111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'ed-student@example.invalid', 'x', now(), now(), now()),
('63333333-3333-4333-8333-333333333333', '00000000-0000-0000-0000-000000000000',
 'authenticated', 'authenticated', 'ed-admin@example.invalid', 'x', now(), now(), now());
update public.profiles set role = 'admin' where id = '63333333-3333-4333-8333-333333333333';

set local role authenticated;
select set_config('request.jwt.claim.sub', '63333333-3333-4333-8333-333333333333', true);
do $$
declare draft_id uuid; pub_id uuid;
begin
  insert into public.editorial_posts (kind, slug, title, summary, body, cover_image_key, cover_alt)
    values ('blog_post', 'ed-draft', 'Draft guide', 'Summary', 'Body text for the draft guide.',
      'posts/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg', 'Alt') returning id into draft_id;
  insert into public.editorial_posts (kind, slug, title, summary, body, is_published)
    values ('opportunity', 'ed-fair', 'Fair', 'Summary', 'Body text for the fair listing.', true) returning id into pub_id;
  if (select published_at from public.editorial_posts where id = pub_id) is null then
    raise exception 'publish did not set published_at';
  end if;
  if (select created_by from public.editorial_posts where id = draft_id) <> '63333333-3333-4333-8333-333333333333' then
    raise exception 'created_by not set from auth.uid()';
  end if;
  if (select count(*) from public.audit_events where subject_type = 'editorial_post' and subject_id in (draft_id, pub_id)) <> 2 then
    raise exception 'editorial writes were not audited';
  end if;
  begin
    update public.editorial_posts set kind = 'opportunity' where id = draft_id;
    raise exception 'admin changed post kind';
  exception when check_violation or insufficient_privilege then null; end;
  begin
    insert into public.editorial_posts (kind, slug, title, summary, organizer)
      values ('blog_post', 'ed-bad', 'Bad', 'Summary', 'Org');
    raise exception 'blog post accepted opportunity fields';
  exception when check_violation then null; end;
  begin
    insert into public.editorial_posts (kind, slug, title, summary, external_url)
      values ('opportunity', 'ed-http', 'Bad', 'Summary', 'http://example.org');
    raise exception 'non-https official link accepted';
  exception when check_violation then null; end;
  begin
    update public.editorial_posts set created_by = '61111111-1111-4111-8111-111111111111' where id = draft_id;
    raise exception 'created_by was writable';
  exception when insufficient_privilege then null; end;
end $$;

-- Student: reads only published rows; cannot write.
select set_config('request.jwt.claim.sub', '61111111-1111-4111-8111-111111111111', true);
do $$
declare affected integer;
begin
  if (select count(*) from public.editorial_posts where slug like 'ed-%') <> 1 then
    raise exception 'student saw draft editorial posts';
  end if;
  begin
    insert into public.editorial_posts (kind, slug, title, summary) values ('blog_post', 'ed-student', 'S', 'S');
    raise exception 'student created a post';
  exception when insufficient_privilege then null; end;
  update public.editorial_posts set title = 'Hijacked' where slug = 'ed-fair';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'student edited a post'; end if;
  delete from public.editorial_posts where slug = 'ed-fair';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'student deleted a post'; end if;
  if editorial_access.can_read_object('posts/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg') then
    raise exception 'student could read a draft cover object';
  end if;
end $$;

-- Guest: published rows only; no audit columns.
reset role;
set local role anon;
do $$ begin
  if (select count(*) from public.editorial_posts where slug like 'ed-%') <> 1 then
    raise exception 'anon saw draft editorial posts';
  end if;
  begin
    perform created_by from public.editorial_posts limit 1;
    raise exception 'anon read created_by';
  exception when insufficient_privilege then null; end;
  if editorial_access.can_read_object('posts/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg') then
    raise exception 'anon could read a draft cover object';
  end if;
end $$;

rollback;
