// Prepare six explicitly labelled sample projects for the designated test archive.
// Usage: node --env-file=.env.local scripts/prepare-demo-seed.mjs /path/to/six/photos
// The generated SQL is intentionally a separate, reviewable publication step.
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";

const expectedProjectRef = "amnvfudtqdmuptrixbkq";
const imageDirectory = process.argv[2];
if (!imageDirectory) throw new Error("Supply the folder containing the six named demo photos.");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret || new URL(url).hostname !== `${expectedProjectRef}.supabase.co`) {
  throw new Error("The designated test Supabase project and server-only key are required.");
}

const manifest = JSON.parse(await readFile(new URL("./demo-projects.json", import.meta.url), "utf8"));
if (manifest.length !== 6 || new Set(manifest.map((entry) => entry.slug)).size !== 6) {
  throw new Error("The demo manifest must contain six distinct projects.");
}

// Complete local preflight before writing any Storage object.
const photos = await Promise.all(manifest.map(async (entry) => {
  const source = await readFile(resolve(imageDirectory, entry.image));
  const metadata = await sharp(source).metadata();
  if (!["jpeg", "png", "webp"].includes(metadata.format)) {
    throw new Error(`${entry.image} must be JPEG, PNG or WebP.`);
  }
  const bytes = await sharp(source).rotate()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) {
    throw new Error(`${entry.image} could not be prepared within the image size limit.`);
  }
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 20);
  return { ...entry, bytes, storageKey: `demo-projects/${entry.slug}/${hash}.jpg` };
}));

const client = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
for (const photo of photos) {
  const { error } = await client.storage.from("project-media").upload(photo.storageKey, photo.bytes, {
    contentType: "image/jpeg", upsert: false, cacheControl: "3600",
  });
  if (error) {
    // A retry may find an identical object from a previous preparation run.
    const { data: existing, error: downloadError } = await client.storage.from("project-media").download(photo.storageKey);
    if (downloadError || !existing || !Buffer.from(await existing.arrayBuffer()).equals(photo.bytes)) {
      throw new Error(`Private upload failed for ${photo.slug}: ${error.message}`);
    }
  }
  process.stdout.write(`Prepared ${photo.slug}\n`);
}

const rows = photos.map(({ bytes, storageKey, ...entry }) => ({ ...entry, storageKey, sizeBytes: bytes.length }));
const json = JSON.stringify(rows);
if (json.includes("$demo_manifest$")) throw new Error("Unexpected SQL delimiter in manifest.");
const sql = `-- Test-only publication fixture. Run only on Supabase project ${expectedProjectRef}.
-- Every title and byline visibly identifies sample content. Source: the six supplied photos.
begin;
create temporary table demo_manifest on commit drop as
select * from jsonb_to_recordset($demo_manifest$${json}$demo_manifest$::jsonb) as x(
  slug text, image text, alt text, title text, category text, year integer,
  summary text, problem text, objectives text, methodology text, results text,
  conclusion text, tags text[], "storageKey" text, "sizeBytes" bigint
);
do $$ begin
  if (select count(*) from demo_manifest) <> 6 then raise exception 'six demo rows required'; end if;
  if exists (select 1 from demo_manifest d where not exists
      (select 1 from public.categories c where c.slug=d.category and c.is_active)) then
    raise exception 'a demo category is missing or inactive';
  end if;
  if exists (select 1 from demo_manifest d where not exists
      (select 1 from storage.objects o where o.bucket_id='project-media' and o.name=d."storageKey")) then
    raise exception 'a private demo photo is missing';
  end if;
  if exists (select 1 from demo_manifest d join public.projects p on p.slug=d.slug) then
    raise exception 'a demo project slug already exists';
  end if;
end $$;
insert into auth.users (id,instance_id,aud,role,email,encrypted_password,email_confirmed_at,created_at,updated_at)
values
  (md5('zim-archive-demo-author')::uuid,'00000000-0000-0000-0000-000000000000','authenticated','authenticated','archive-demo-author@example.invalid','!',now(),now(),now()),
  (md5('zim-archive-demo-reviewer')::uuid,'00000000-0000-0000-0000-000000000000','authenticated','authenticated','archive-demo-reviewer@example.invalid','!',now(),now(),now());
update public.profiles set display_name='Archive Demo', role='admin'
where id=md5('zim-archive-demo-reviewer')::uuid;
update public.profiles set display_name='Archive Demo'
where id=md5('zim-archive-demo-author')::uuid;
insert into public.projects (id,owner_id,slug)
select md5('zim-archive-demo-project:'||d.slug)::uuid,
  md5('zim-archive-demo-author')::uuid,d.slug from demo_manifest d;
insert into public.project_revisions
  (id,project_id,revision_no,title,category_id,project_year,summary,
   problem_statement,objectives,methodology,results,conclusion,tags,
   author_byline,originality_attested_at,submitted_at)
select md5('zim-archive-demo-revision:'||d.slug)::uuid,
  md5('zim-archive-demo-project:'||d.slug)::uuid,1,d.title,c.id,d.year,d.summary,
  d.problem,d.objectives,d.methodology,d.results,d.conclusion,d.tags,
  'Archive Demo · Sample project',now(),now()
from demo_manifest d join public.categories c on c.slug=d.category;
insert into public.project_media
  (id,revision_id,media_type,storage_key,original_filename,mime_type,size_bytes,
   alt_text,is_cover,validation_status)
select md5('zim-archive-demo-media:'||d.slug)::uuid,
  md5('zim-archive-demo-revision:'||d.slug)::uuid,'image',d."storageKey",d.image,
  'image/jpeg',d."sizeBytes",d.alt,true,'accepted'
from demo_manifest d;
update public.project_revisions set status='pending_review'
where id in (select md5('zim-archive-demo-revision:'||slug)::uuid from demo_manifest);
update public.project_revisions set status='approved'
where id in (select md5('zim-archive-demo-revision:'||slug)::uuid from demo_manifest);
insert into public.moderation_reviews (revision_id,admin_id,decision,feedback)
select md5('zim-archive-demo-revision:'||slug)::uuid,
  md5('zim-archive-demo-reviewer')::uuid,'approved','Synthetic approval for test-only sample content.'
from demo_manifest;
update public.projects p set publication_state='published',
  published_revision_id=md5('zim-archive-demo-revision:'||p.slug)::uuid,
  first_published_at=now(),last_published_at=now()
where p.slug in (select slug from demo_manifest);
insert into public.audit_events (actor_id,action,subject_type,subject_id,metadata)
select md5('zim-archive-demo-reviewer')::uuid,'revision.approved',
  'project_revision',md5('zim-archive-demo-revision:'||slug)::uuid,
  jsonb_build_object('demo',true,'purpose','visual testing') from demo_manifest;
commit;
`;
const output = resolve("scripts/.generated-demo-seed.sql");
await writeFile(output, sql, { mode: 0o600 });
process.stdout.write(`Review and run ${output} against the designated test archive.\n`);
