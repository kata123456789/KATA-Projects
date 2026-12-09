// Run only with the disposable fixture prepared in the designated test archive.
// Uses a server-only secret from the local environment; never prints it.
import { createClient } from "@supabase/supabase-js";

const projectId = "85858585-8585-4585-8585-858585858585";
const revisionId = "86868686-8686-4686-8686-868686868686";
const actorId = "84848484-8484-4484-8484-848484848484";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) throw new Error("Test archive credentials are unavailable.");
const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const args = { p_project_id: projectId, p_revision_id: revisionId, p_actor_id: actorId,
  p_author_byline: "Parallel Test Author", p_originality_attested: true };
const results = await Promise.all([
  admin.rpc("archive_submit_project_revision", args),
  admin.rpc("archive_submit_project_revision", args),
]);
for (const result of results) if (result.error) throw new Error(`RPC failed: ${result.error.code}`);
const codes = results.map(result => result.data?.ok === true ? "submitted" : result.data?.code).sort();
if (JSON.stringify(codes) !== JSON.stringify(["already_submitted", "submitted"])) {
  throw new Error(`Unexpected parallel submission results: ${JSON.stringify(codes)}`);
}
console.log("Parallel RPC: one submitted, one already_submitted.");
