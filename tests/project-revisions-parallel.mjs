// Run only against the disposable fixture in the designated test archive.
// The secret stays in ignored local environment and is never printed.
import { createClient } from "@supabase/supabase-js";

const projectId = "96969696-9696-4696-8696-969696969696";
const sourceId = "97979797-9797-4797-8797-979797979797";
const actorId = "94949494-9494-4494-8494-949494949494";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) throw new Error("Test archive credentials are unavailable.");
const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const call = (revisionId) => admin.rpc("archive_start_updated_revision", {
  p_project_id: projectId, p_actor_id: actorId,
  p_source_revision_id: sourceId, p_new_revision_id: revisionId,
  p_copied_media: [],
});
const results = await Promise.all([
  call("98989898-9898-4898-8898-989898989898"),
  call("99999999-9999-4999-8999-999999999999"),
]);
for (const result of results) if (result.error) throw new Error(`RPC failed: ${result.error.code}`);
const values = results.map(result => result.data);
if (values.some(value => value?.ok !== true)
  || values.filter(value => value.created === true).length !== 1
  || values[0].revision_id !== values[1].revision_id) {
  throw new Error(`Unexpected parallel start results: ${JSON.stringify(values)}`);
}
const retry = await call("91919191-9191-4191-8191-919191919191");
if (retry.error || retry.data?.created !== false || retry.data.revision_id !== values[0].revision_id) {
  throw new Error("Repeated request did not return the same draft.");
}
for (let reload = 0; reload < 2; reload += 1) {
  const [revisions, project] = await Promise.all([
    admin.from("project_revisions").select("id,revision_no,status,title")
      .eq("project_id", projectId).order("revision_no", { ascending: false }).limit(1),
    admin.from("projects").select("published_revision_id,publication_state")
      .eq("id", projectId).single(),
  ]);
  if (revisions.error || project.error || revisions.data?.[0]?.id !== values[0].revision_id
    || revisions.data[0].revision_no !== 2 || revisions.data[0].status !== "draft"
    || revisions.data[0].title !== "Parallel revision source"
    || project.data.publication_state !== "published"
    || project.data.published_revision_id !== sourceId) {
    throw new Error("Reloaded project status or public pointer was incorrect.");
  }
}
console.log("Parallel and repeated starts: one draft; two fresh status reads preserved the public pointer.");
