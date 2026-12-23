// Replace the placeholder text and illustrations of ALL 46 demo projects with
// realistic sample content and Unsplash photographs, on the designated test
// archive only. Added 23 December 2026 at the owner's request.
//
// Submitted revisions are immutable, so each demo project receives a new
// revision 2 (approved by the synthetic demo reviewer) and the published
// pointer moves to it. Revision 1 stays private. Titles keep the "Demo:" prefix
// and the byline stays "Archive Demo · Sample project" so every row is still
// identifiable and removable. The data and figures in scripts/demo-content are
// invented sample content, not real research.
//
// Photos: Unsplash (free licence, https://unsplash.com/license). Getty Images
// is a paid library and was not used.
//
// Steps (run from the repository root):
//   node scripts/demo-refresh.mjs --download ./.demo-photos   # fetch the Unsplash photos
//   node --env-file=.env.local scripts/demo-refresh.mjs ./.demo-photos
//   npx supabase db query --linked -f scripts/.generated-demo-refresh.sql
// Removal: scripts/demo-batch2-remove.sql plus the batch-1 slugs unpublish the
// projects; then run  node --env-file=.env.local scripts/demo-refresh.mjs --remove-images
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";

const expectedProjectRef = "amnvfudtqdmuptrixbkq";
const BUCKET = "project-media";
const manifest = JSON.parse(await readFile(new URL("./demo-content/manifest.json", import.meta.url), "utf8"));
const unsplashFile = id => `${id}.jpg`;

if (process.argv.includes("--download")) {
  const dir = resolve(process.argv[process.argv.indexOf("--download") + 1] ?? ".demo-photos");
  await mkdir(dir, { recursive: true });
  const ids = [...new Set(manifest.flatMap(m => m.images.filter(i => i.unsplash).map(i => i.unsplash)))];
  for (const id of ids) {
    const file = resolve(dir, unsplashFile(id));
    if (existsSync(file)) continue;
    const res = await fetch(`https://images.unsplash.com/${id}?w=1600&q=85&fm=jpg&fit=max`);
    if (!res.ok) throw new Error(`${id}: HTTP ${res.status}`);
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
  }
  process.stdout.write(`Downloaded ${ids.length} Unsplash photos to ${dir}\n`);
  process.exit(0);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret || new URL(url).hostname !== `${expectedProjectRef}.supabase.co`) {
  throw new Error("Refusing to run: only the designated test Supabase project is allowed, with its server-only key.");
}
for (const e of manifest) {
  if (!e.slug.startsWith("demo-") || !e.title.startsWith("Demo:")) throw new Error(`${e.slug}: demo labelling is required.`);
  if (!e.images.length || e.images.length > 6) throw new Error(`${e.slug}: one to six images required.`);
}
const storageKey = (slug, n) => `demo-projects/${slug}/r2-${n}-${createHash("sha256").update(`refresh:${slug}:${n}`).digest("hex").slice(0, 16)}.jpg`;
const client = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

if (process.argv.includes("--remove-images")) {
  const keys = manifest.flatMap(e => e.images.map((_, n) => storageKey(e.slug, n)));
  const { data, error } = await client.storage.from(BUCKET).remove(keys);
  if (error) throw new Error(`Image cleanup failed: ${error.message}`);
  process.stdout.write(`Removed ${data?.length ?? 0} refreshed demo images.\n`);
  process.exit(0);
}

const photoDir = process.argv[2];
if (!photoDir) throw new Error("Supply the photo folder created by --download.");

const prepared = [];
for (const entry of manifest) {
  const images = [];
  for (const [n, image] of entry.images.entries()) {
    const path = image.local ? resolve("demo pics", image.local) : resolve(photoDir, unsplashFile(image.unsplash));
    const bytes = await sharp(await readFile(path)).rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85, mozjpeg: true }).toBuffer();
    if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw new Error(`${entry.slug} #${n}: image out of size range.`);
    images.push({ bytes, storageKey: storageKey(entry.slug, n), alt: image.alt, name: image.local ?? `${image.unsplash}.jpg` });
  }
  prepared.push({ ...entry, images });
}

for (const p of prepared) {
  for (const img of p.images) {
    const { error } = await client.storage.from(BUCKET).upload(img.storageKey, img.bytes, {
      contentType: "image/jpeg", upsert: false, cacheControl: "3600",
    });
    if (error) {
      const { data: existing, error: downloadError } = await client.storage.from(BUCKET).download(img.storageKey);
      if (downloadError || !existing || !Buffer.from(await existing.arrayBuffer()).equals(img.bytes)) {
        throw new Error(`Private upload failed for ${p.slug}: ${error.message}`);
      }
    }
  }
}
const imageCount = prepared.reduce((sum, p) => sum + p.images.length, 0);
process.stdout.write(`Uploaded ${imageCount} private demo images for ${prepared.length} projects.\n`);

// Projects an administrator has unpublished stay as they are.
const skip = new Set(process.argv.flatMap((a, i) => (a === "--skip" ? [process.argv[i + 1]] : [])));
const rows = prepared.filter(p => !skip.has(p.slug)).map(({ images, ...entry }) => ({
  ...entry,
  images: images.map(i => ({ storageKey: i.storageKey, alt: i.alt, name: i.name, sizeBytes: i.bytes.length })),
}));
const json = JSON.stringify(rows);
if (json.includes("$demo_manifest$")) throw new Error("Unexpected SQL delimiter in manifest.");
const author = "md5('zim-archive-demo-author')::uuid";
const reviewer = "md5('zim-archive-demo-reviewer')::uuid";
const proj = "md5('zim-archive-demo-project:'||d.slug)::uuid";
const rev = "md5('zim-archive-demo-revision-2:'||d.slug)::uuid";
const sql = `-- Test-only content refresh. Run only on Supabase project ${expectedProjectRef}.
-- Adds an approved revision 2 with realistic sample content to each of the 46 demo projects.
begin;
create temporary table demo_manifest on commit drop as
select * from jsonb_to_recordset($demo_manifest$${json}$demo_manifest$::jsonb) as x(
  slug text, title text, category text, year integer, summary text, problem text,
  objectives text, methodology text, results text, conclusion text, tags text[], images jsonb
);
do $$ begin
  if (select count(*) from demo_manifest) <> ${rows.length} then raise exception 'unexpected demo row count'; end if;
  if not exists (select 1 from public.profiles where id=${reviewer} and role='admin') then
    raise exception 'synthetic demo reviewer is missing';
  end if;
  if exists (select 1 from demo_manifest d where not exists
      (select 1 from public.categories c where c.slug=d.category and c.is_active)) then
    raise exception 'a demo category is missing or inactive';
  end if;
  if exists (select 1 from demo_manifest d where not exists (select 1 from public.projects p
      where p.slug=d.slug and p.owner_id=${author} and p.publication_state='published')) then
    raise exception 'every demo project must exist and be published';
  end if;
  if exists (select 1 from demo_manifest d join public.project_revisions r on r.id=${rev}) then
    raise exception 'the refresh was already applied';
  end if;
  if exists (select 1 from demo_manifest d cross join jsonb_array_elements(d.images) i
      where not exists (select 1 from storage.objects o where o.bucket_id='${BUCKET}' and o.name=i->>'storageKey')) then
    raise exception 'a private demo image is missing';
  end if;
end $$;
insert into public.project_revisions
  (id,project_id,revision_no,title,category_id,project_year,summary,
   problem_statement,objectives,methodology,results,conclusion,tags,
   author_byline,originality_attested_at,submitted_at)
select ${rev}, ${proj}, 2, d.title, c.id, d.year, d.summary,
  d.problem, d.objectives, d.methodology, d.results, d.conclusion, d.tags,
  'Archive Demo · Sample project', now(), now()
from demo_manifest d join public.categories c on c.slug=d.category;
insert into public.project_media
  (id,revision_id,media_type,storage_key,original_filename,mime_type,size_bytes,
   alt_text,is_cover,sort_order,validation_status)
select md5('zim-archive-demo-media-2:'||d.slug||':'||(i.ord-1))::uuid, ${rev}, 'image',
  i.v->>'storageKey', i.v->>'name', 'image/jpeg', (i.v->>'sizeBytes')::bigint,
  i.v->>'alt', i.ord = 1, (i.ord-1)::smallint, 'accepted'
from demo_manifest d cross join lateral jsonb_array_elements(d.images) with ordinality as i(v, ord);
update public.project_revisions set status='pending_review'
where id in (select ${rev} from demo_manifest d);
update public.project_revisions set status='approved'
where id in (select ${rev} from demo_manifest d);
insert into public.moderation_reviews (revision_id,admin_id,decision,feedback)
select ${rev}, ${reviewer}, 'approved', 'Synthetic approval for test-only sample content.'
from demo_manifest d;
update public.projects p set published_revision_id=${rev.replace("d.slug", "p.slug")}, last_published_at=now()
where p.slug in (select slug from demo_manifest);
insert into public.audit_events (actor_id,action,subject_type,subject_id,metadata)
select ${reviewer},'revision.approved','project_revision',${rev},
  jsonb_build_object('demo',true,'batch','refresh','purpose','visual testing') from demo_manifest d;
commit;
`;
const output = resolve("scripts/.generated-demo-refresh.sql");
await writeFile(output, sql, { mode: 0o600 });
process.stdout.write(`Review and run ${output} against the designated test archive.\n`);
