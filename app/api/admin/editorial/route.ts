import { getAdminAccess } from "@/lib/auth/admin";
import { revalidateEditorial } from "@/lib/editorial/revalidate";
import { isSameOriginRequest } from "@/lib/media/origin";
import { parseEditorialInput } from "@/lib/validation/editorial";
import { editorialCoverTag, purgeCdnTags } from "@/lib/media/cdn";

const headers = { "Cache-Control": "private, no-store" };

/** Create (id: null) or update an opportunity or blog post. Administrators only. */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Cross-origin changes are not allowed." }, { status: 403, headers });
  const access = await getAdminAccess();
  if (access.kind === "guest") return Response.json({ error: "Sign in to manage posts." }, { status: 401, headers });
  if (access.kind !== "admin") return Response.json({ error: "Administrator access required." }, { status: 403, headers });
  let raw: unknown;
  try { raw = await request.json(); } catch { return Response.json({ error: "Enter valid post details." }, { status: 400, headers }); }
  const parsed = parseEditorialInput(raw);
  if ("error" in parsed) return Response.json({ error: parsed.error }, { status: 400, headers });
  const input = parsed.value;

  const fields = {
    slug: input.slug, title: input.title, summary: input.summary, body: input.body,
    byline: input.byline, organizer: input.organizer, external_url: input.externalUrl,
    deadline: input.deadline, event_starts_on: input.eventStartsOn, event_ends_on: input.eventEndsOn,
    is_published: input.isPublished,
  };
  let id = input.id;
  if (id === null) {
    const { data, error } = await access.client.from("editorial_posts")
      .insert({ ...fields, kind: input.kind }).select("id").single();
    if (error) return failure(error.code);
    id = data.id as string;
  } else {
    const { data: existing, error: readError } = await access.client.from("editorial_posts")
      .select("kind,cover_image_key").eq("id", id).maybeSingle();
    if (readError) return failure(readError.code);
    if (!existing || existing.kind !== input.kind) return Response.json({ error: "Post was not found. Refresh the list." }, { status: 404, headers });
    // Alt text belongs with the image: keep it only while a cover exists.
    const coverAlt = existing.cover_image_key ? input.coverAlt : null;
    if (existing.cover_image_key && !coverAlt) return Response.json({ error: "Describe the cover image for people using screen readers." }, { status: 400, headers });
    const { error } = await access.client.from("editorial_posts").update({ ...fields, cover_alt: coverAlt }).eq("id", id);
    if (error) return failure(error.code);
  }
  // Unpublishing (or any edit) must stop the CDN serving the old cover.
  if (input.id !== null) await purgeCdnTags([editorialCoverTag(id)]);
  revalidateEditorial(input.kind);
  return Response.json({ ok: true, id }, { headers });
}

function failure(code: string | undefined) {
  if (code === "23505") return Response.json({ error: "Another post already uses that web address." }, { status: 409, headers });
  if (code === "23514" || code === "22023" || code === "22001") return Response.json({ error: "Some post details are invalid. Check the fields and try again." }, { status: 400, headers });
  if (code === "42501") return Response.json({ error: "Administrator access required." }, { status: 403, headers });
  return Response.json({ error: "Post could not be saved. Try again." }, { status: 500, headers });
}
