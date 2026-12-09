// Seed or remove labelled DEMO opportunities and blog posts on the designated
// test archive only. Demo rows are identified by a `demo-` slug AND a title
// starting with "Demo:". They MUST be removed before public launch.
//
// Seed:   node --env-file=.env.local scripts/editorial-demo.mjs
//         npx supabase db query --linked -f scripts/.generated-editorial-demo.sql
// Remove: npx supabase db query --linked -f scripts/editorial-demo-remove.sql
//         node --env-file=.env.local scripts/editorial-demo.mjs --remove-images
//
// The server key uploads cover images; rows are written by reviewable SQL so the
// API roles keep no extra grants on editorial_posts.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";

const expectedProjectRef = "amnvfudtqdmuptrixbkq";
const BUCKET = "editorial-media";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret || new URL(url).hostname !== `${expectedProjectRef}.supabase.co`) {
  throw new Error("Refusing to run: only the designated test Supabase project is allowed, with its server-only key.");
}
const client = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const isDemo = row => row.slug.startsWith("demo-") && row.title.startsWith("Demo:");

/** A stable UUID per slug keeps reruns predictable and lets removal find every object. */
function stableUuid(seed) {
  const hex = createHash("sha256").update(seed).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
const coverKey = slug => `posts/${stableUuid(`zim-archive-demo-editorial:${slug}`)}.jpg`;

const manifest = JSON.parse(await readFile(new URL("./editorial-demo.json", import.meta.url), "utf8"));
const entries = [
  ...manifest.opportunities.map(entry => ({ ...entry, kind: "opportunity" })),
  ...manifest.posts.map(entry => ({ ...entry, kind: "blog_post" })),
];
for (const entry of entries) {
  if (!isDemo(entry)) throw new Error(`${entry.slug}: demo slugs must start with "demo-" and titles with "Demo:".`);
  if (!entry.body.includes("demo content") && !entry.body.includes("Demo post")) throw new Error(`${entry.slug}: body must state it is demo content.`);
}

if (process.argv.includes("--remove-images")) {
  const keys = entries.map(entry => coverKey(entry.slug));
  const { data, error } = await client.storage.from(BUCKET).remove(keys);
  if (error) throw new Error(`Cover cleanup failed: ${error.message}`);
  process.stdout.write(`Removed ${data?.length ?? 0} demo cover images.\n`);
  process.exit(0);
}

// Prepare every image locally before writing anything remote.
const prepared = await Promise.all(entries.map(async entry => {
  const source = await readFile(resolve(entry.image));
  const bytes = await sharp(source).rotate().flatten({ background: "#f4f4f4" })
    .resize({ width: 1600, height: 1000, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw new Error(`${entry.image} is too large after processing.`);
  return { ...entry, bytes, key: coverKey(entry.slug) };
}));

for (const entry of prepared) {
  const { error } = await client.storage.from(BUCKET).upload(entry.key, entry.bytes, { contentType: "image/jpeg", upsert: true });
  if (error) throw new Error(`Upload failed for ${entry.slug}: ${error.message}`);
  process.stdout.write(`Uploaded cover for ${entry.slug}\n`);
}

const rows = prepared.map(({ bytes: _bytes, image: _image, ...entry }) => ({
  kind: entry.kind, slug: entry.slug, title: entry.title, summary: entry.summary, body: entry.body,
  cover_image_key: entry.key, cover_alt: entry.alt,
  byline: entry.kind === "blog_post" ? "Archive Demo · Sample post" : null,
  organizer: entry.organizer ?? null, external_url: entry.externalUrl ?? null,
  deadline: entry.deadline ?? null, event_starts_on: entry.eventStartsOn ?? null, event_ends_on: entry.eventEndsOn ?? null,
}));
const json = JSON.stringify(rows);
if (json.includes("$demo_editorial$")) throw new Error("Unexpected SQL delimiter in manifest.");
const sql = `-- DEMO CONTENT. Test archive ${expectedProjectRef} only. Remove before launch with
-- scripts/editorial-demo-remove.sql and: node --env-file=.env.local scripts/editorial-demo.mjs --remove-images
-- Existing demo slugs are skipped, so reruns are safe.
begin;
create temporary table demo_editorial on commit drop as
select * from jsonb_to_recordset($demo_editorial$${json}$demo_editorial$::jsonb) as x(
  kind public.editorial_kind, slug text, title text, summary text, body text,
  cover_image_key text, cover_alt text, byline text, organizer text, external_url text,
  deadline date, event_starts_on date, event_ends_on date
);
do $$ begin
  if exists (select 1 from demo_editorial where slug not like 'demo-%' or title not like 'Demo:%') then
    raise exception 'every demo row must have a demo- slug and a Demo: title';
  end if;
  if exists (select 1 from demo_editorial d where not exists
      (select 1 from storage.objects o where o.bucket_id = 'editorial-media' and o.name = d.cover_image_key)) then
    raise exception 'a demo cover image is missing from storage';
  end if;
end $$;
insert into public.editorial_posts (kind, slug, title, summary, body, cover_image_key, cover_alt,
  byline, organizer, external_url, deadline, event_starts_on, event_ends_on, is_published)
select kind, slug, title, summary, body, cover_image_key, cover_alt,
  byline, organizer, external_url, deadline, event_starts_on, event_ends_on, true
from demo_editorial
on conflict (kind, slug) do nothing;
commit;
select kind, slug, is_published from public.editorial_posts where slug like 'demo-%' order by kind, slug;
`;
const output = resolve("scripts/.generated-editorial-demo.sql");
await writeFile(output, sql, { mode: 0o600 });
process.stdout.write(`Review and run ${output} against the designated test archive.\n`);
