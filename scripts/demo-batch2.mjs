// Seed or remove the SECOND batch of labelled demo projects (five per category,
// 40 in total) on the designated test archive only. Added 9 December 2026 at the
// owner's request for visual testing. They MUST be removed before public launch.
//
// Every slug starts with "demo-", every title with "Demo:", the byline reads
// "Archive Demo · Sample project", and every Results section states that no data
// was collected. Covers are generated abstract illustrations (no photos), and
// each one is visibly marked "Demo illustration".
//
// Seed:    node --env-file=.env.local scripts/demo-batch2.mjs
//          npx supabase db query --linked -f scripts/.generated-demo-batch2.sql
// Remove:  npx supabase db query --linked -f scripts/demo-batch2-remove.sql
//          node --env-file=.env.local scripts/demo-batch2.mjs --remove-images
//
// The first batch (scripts/prepare-demo-seed.mjs) created the synthetic author and
// reviewer identities; this script reuses them and fails if they are missing.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";

const expectedProjectRef = "amnvfudtqdmuptrixbkq";
const BUCKET = "project-media";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret || new URL(url).hostname !== `${expectedProjectRef}.supabase.co`) {
  throw new Error("Refusing to run: only the designated test Supabase project is allowed, with its server-only key.");
}

const manifest = JSON.parse(await readFile(new URL("./demo-projects-batch2.json", import.meta.url), "utf8"));
const categories = ["biology", "chemistry", "physics", "computer-science", "engineering",
  "agricultural-science", "environmental-science", "mathematics"];
if (manifest.length !== 40 || new Set(manifest.map(e => e.slug)).size !== 40) {
  throw new Error("The batch-2 manifest must contain 40 distinct projects.");
}
for (const category of categories) {
  if (manifest.filter(e => e.category === category).length !== 5) throw new Error(`${category} needs exactly five demo projects.`);
}
for (const e of manifest) {
  if (!e.slug.startsWith("demo-") || !e.title.startsWith("Demo:")) throw new Error(`${e.slug}: demo labelling is required.`);
  if (!e.results.startsWith("This is demo content")) throw new Error(`${e.slug}: results must state they are demo content.`);
}

const storageKey = slug => `demo-projects/${slug}/cover-${createHash("sha256").update(`batch2:${slug}`).digest("hex").slice(0, 16)}.jpg`;
const client = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

if (process.argv.includes("--remove-images")) {
  const { data, error } = await client.storage.from(BUCKET).remove(manifest.map(e => storageKey(e.slug)));
  if (error) throw new Error(`Cover cleanup failed: ${error.message}`);
  process.stdout.write(`Removed ${data?.length ?? 0} batch-2 demo cover images.\n`);
  process.exit(0);
}

// ---------------------------------------------------------------- covers
const palettes = {
  "biology": ["#0f6b4b", "#3fb68b"], "chemistry": ["#5b2a86", "#b07be0"],
  "physics": ["#16367a", "#5c8df0"], "computer-science": ["#1d1f2b", "#48c9b0"],
  "engineering": ["#7a3b10", "#f0a04b"], "agricultural-science": ["#4d5b12", "#b9cf4a"],
  "environmental-science": ["#0b5563", "#4fc0d0"], "mathematics": ["#7a1838", "#f07a9b"],
};
const W = 1500, H = 1000, cx = 750, cy = 470;
const motifs = {
  "biology": (a) => `<g fill="none" stroke="${a}" stroke-width="10" opacity=".9">
      <ellipse cx="${cx}" cy="${cy}" rx="260" ry="190"/><circle cx="${cx + 40}" cy="${cy - 20}" r="70" fill="${a}" fill-opacity=".35"/>
      <circle cx="${cx - 130}" cy="${cy + 70}" r="18" fill="${a}"/><circle cx="${cx + 150}" cy="${cy + 90}" r="24" fill="${a}"/>
      <circle cx="${cx - 90}" cy="${cy - 100}" r="14" fill="${a}"/></g>`,
  "chemistry": (a) => `<g fill="none" stroke="${a}" stroke-width="12" stroke-linejoin="round">
      <path d="M${cx - 70} ${cy - 250} h140 M${cx - 50} ${cy - 250} v170 l-170 300 h440 l-170 -300 v-170"/>
      <path d="M${cx - 175} ${cy + 140} h350 l50 80 h-450 z" fill="${a}" fill-opacity=".4" stroke="none"/>
      <circle cx="${cx - 20}" cy="${cy + 60}" r="20"/><circle cx="${cx + 40}" cy="${cy}" r="14"/><circle cx="${cx + 5}" cy="${cy - 60}" r="10"/></g>`,
  "physics": (a) => `<g fill="none" stroke="${a}" stroke-width="9">
      <ellipse cx="${cx}" cy="${cy}" rx="290" ry="100"/><ellipse cx="${cx}" cy="${cy}" rx="290" ry="100" transform="rotate(60 ${cx} ${cy})"/>
      <ellipse cx="${cx}" cy="${cy}" rx="290" ry="100" transform="rotate(-60 ${cx} ${cy})"/>
      <circle cx="${cx}" cy="${cy}" r="42" fill="${a}"/></g>`,
  "computer-science": (a) => `<g fill="none" stroke="${a}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round">
      <path d="M${cx - 150} ${cy - 160} l-160 160 l160 160 M${cx + 150} ${cy - 160} l160 160 l-160 160 M${cx + 60} ${cy - 210} l-120 420"/></g>`,
  "engineering": (a) => {
    const teeth = Array.from({ length: 12 }, (_, i) => `<rect x="${cx - 32}" y="${cy - 290}" width="64" height="90" rx="10" transform="rotate(${i * 30} ${cx} ${cy})"/>`).join("");
    return `<g fill="${a}">${teeth}<circle cx="${cx}" cy="${cy}" r="215"/></g><circle cx="${cx}" cy="${cy}" r="85" fill="#0003"/>`;
  },
  "agricultural-science": (a) => `<g fill="none" stroke="${a}" stroke-width="12" stroke-linecap="round">
      <path d="M${cx} ${cy + 230} v-300"/><path d="M${cx} ${cy - 20} c-40 -140 -190 -150 -230 -120 c40 120 170 150 230 120z" fill="${a}" fill-opacity=".55"/>
      <path d="M${cx} ${cy - 80} c40 -140 190 -150 230 -120 c-40 120 -170 150 -230 120z" fill="${a}" fill-opacity=".55"/>
      <path d="M${cx - 380} ${cy + 230} h760 M${cx - 320} ${cy + 290} h640"/></g>`,
  "environmental-science": (a) => `<g fill="none" stroke="${a}" stroke-width="10">
      <circle cx="${cx}" cy="${cy}" r="240"/><ellipse cx="${cx}" cy="${cy}" rx="110" ry="240"/>
      <path d="M${cx - 240} ${cy} h480 M${cx - 205} ${cy - 120} h410 M${cx - 205} ${cy + 120} h410"/></g>`,
  "mathematics": (a) => `<g fill="none" stroke="${a}" stroke-width="5" opacity=".5">
      ${Array.from({ length: 9 }, (_, i) => `<path d="M${cx - 400 + i * 100} ${cy - 260} v520"/>`).join("")}
      ${Array.from({ length: 6 }, (_, i) => `<path d="M${cx - 400} ${cy - 260 + i * 104} h800"/>`).join("")}</g>
      <path d="M${cx - 400} ${cy + 200} C${cx - 200} ${cy + 200} ${cx - 120} ${cy - 260} ${cx} ${cy - 40} S${cx + 260} ${cy + 120} ${cx + 400} ${cy - 220}" fill="none" stroke="${a}" stroke-width="14" stroke-linecap="round"/>`,
};

function coverSvg(entry, index) {
  const [dark, accent] = palettes[entry.category];
  const angle = 20 + index * 37;
  const motif = motifs[entry.category](accent);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs><linearGradient id="g" gradientTransform="rotate(${angle} .5 .5)"><stop offset="0" stop-color="${dark}"/><stop offset="1" stop-color="${accent}" stop-opacity=".55"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="${dark}"/><rect width="${W}" height="${H}" fill="url(#g)"/>
  <circle cx="${(index * 397) % W}" cy="${(index * 211) % H}" r="${260 + index * 40}" fill="#fff" fill-opacity=".05"/>
  <g transform="rotate(${(index % 5) * 8 - 16} ${cx} ${cy})">${motif}</g>
  <rect x="${W - 440}" y="${H - 120}" width="380" height="64" rx="32" fill="#000" fill-opacity=".45"/>
  <text x="${W - 250}" y="${H - 77}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="30" font-weight="700" fill="#fff" letter-spacing="3">DEMO ILLUSTRATION</text>
</svg>`;
}

const counters = {};
const prepared = await Promise.all(manifest.map(async entry => {
  const index = (counters[entry.category] = (counters[entry.category] ?? -1) + 1);
  const bytes = await sharp(Buffer.from(coverSvg(entry, index))).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw new Error(`${entry.slug}: cover out of size range.`);
  return { ...entry, bytes, storageKey: storageKey(entry.slug) };
}));

if (process.argv.includes("--preview")) {
  const dir = process.argv[process.argv.indexOf("--preview") + 1];
  await Promise.all(prepared.map(p => writeFile(resolve(dir, `${p.slug}.jpg`), p.bytes)));
  process.stdout.write(`Wrote ${prepared.length} previews to ${dir}\n`);
  process.exit(0);
}

for (const p of prepared) {
  const { error } = await client.storage.from(BUCKET).upload(p.storageKey, p.bytes, {
    contentType: "image/jpeg", upsert: false, cacheControl: "3600",
  });
  if (error) {
    const { data: existing, error: downloadError } = await client.storage.from(BUCKET).download(p.storageKey);
    if (downloadError || !existing || !Buffer.from(await existing.arrayBuffer()).equals(p.bytes)) {
      throw new Error(`Private upload failed for ${p.slug}: ${error.message}`);
    }
  }
}
process.stdout.write(`Uploaded ${prepared.length} private demo covers.\n`);

// ---------------------------------------------------------------- SQL
const rows = prepared.map(({ bytes, ...entry }) => ({ ...entry, image: `${entry.slug}.jpg`, sizeBytes: bytes.length }));
const json = JSON.stringify(rows);
if (json.includes("$demo_manifest$")) throw new Error("Unexpected SQL delimiter in manifest.");
const author = "md5('zim-archive-demo-author')::uuid";
const reviewer = "md5('zim-archive-demo-reviewer')::uuid";
const rev = "md5('zim-archive-demo-revision:'||d.slug)::uuid";
const sql = `-- Test-only publication fixture (demo batch 2). Run only on Supabase project ${expectedProjectRef}.
-- 40 labelled sample projects, five per category. Remove with scripts/demo-batch2-remove.sql.
begin;
create temporary table demo_manifest on commit drop as
select * from jsonb_to_recordset($demo_manifest$${json}$demo_manifest$::jsonb) as x(
  slug text, image text, alt text, title text, category text, year integer,
  summary text, problem text, objectives text, methodology text, results text,
  conclusion text, tags text[], "storageKey" text, "sizeBytes" bigint
);
do $$ begin
  if (select count(*) from demo_manifest) <> 40 then raise exception 'forty demo rows required'; end if;
  if not exists (select 1 from public.profiles where id=${author})
     or not exists (select 1 from public.profiles where id=${reviewer} and role='admin') then
    raise exception 'synthetic demo identities from batch 1 are missing';
  end if;
  if exists (select 1 from demo_manifest d where not exists
      (select 1 from public.categories c where c.slug=d.category and c.is_active)) then
    raise exception 'a demo category is missing or inactive';
  end if;
  if exists (select 1 from demo_manifest d where not exists
      (select 1 from storage.objects o where o.bucket_id='${BUCKET}' and o.name=d."storageKey")) then
    raise exception 'a private demo cover is missing';
  end if;
  if exists (select 1 from demo_manifest d join public.projects p on p.slug=d.slug) then
    raise exception 'a demo project slug already exists';
  end if;
end $$;
insert into public.projects (id,owner_id,slug)
select md5('zim-archive-demo-project:'||d.slug)::uuid, ${author}, d.slug from demo_manifest d;
insert into public.project_revisions
  (id,project_id,revision_no,title,category_id,project_year,summary,
   problem_statement,objectives,methodology,results,conclusion,tags,
   author_byline,originality_attested_at,submitted_at)
select ${rev}, md5('zim-archive-demo-project:'||d.slug)::uuid,1,d.title,c.id,d.year,d.summary,
  d.problem,d.objectives,d.methodology,d.results,d.conclusion,d.tags,
  'Archive Demo · Sample project',now(),now()
from demo_manifest d join public.categories c on c.slug=d.category;
insert into public.project_media
  (id,revision_id,media_type,storage_key,original_filename,mime_type,size_bytes,
   alt_text,is_cover,validation_status)
select md5('zim-archive-demo-media:'||d.slug)::uuid, ${rev},'image',d."storageKey",d.image,
  'image/jpeg',d."sizeBytes",d.alt,true,'accepted'
from demo_manifest d;
update public.project_revisions set status='pending_review'
where id in (select ${rev} from demo_manifest d);
update public.project_revisions set status='approved'
where id in (select ${rev} from demo_manifest d);
insert into public.moderation_reviews (revision_id,admin_id,decision,feedback)
select ${rev}, ${reviewer},'approved','Synthetic approval for test-only sample content.'
from demo_manifest d;
-- Stagger publication times so "newest" ordering interleaves categories.
update public.projects p set publication_state='published',
  published_revision_id=md5('zim-archive-demo-revision:'||p.slug)::uuid,
  first_published_at=now() - (o.n * interval '7 minutes'),
  last_published_at=now() - (o.n * interval '7 minutes')
from (select slug, row_number() over (order by md5(slug)) as n from demo_manifest) o
where p.slug=o.slug;
insert into public.audit_events (actor_id,action,subject_type,subject_id,metadata)
select ${reviewer},'revision.approved','project_revision',${rev},
  jsonb_build_object('demo',true,'batch',2,'purpose','visual testing') from demo_manifest d;
commit;
`;
const output = resolve("scripts/.generated-demo-batch2.sql");
await writeFile(output, sql, { mode: 0o600 });
process.stdout.write(`Review and run ${output} against the designated test archive.\n`);
