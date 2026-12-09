"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { RichText } from "@/components/editorial/RichText";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { AdminEditorialPost } from "@/lib/data/editorial";
import { EDITORIAL_LIMITS, slugify, type EditorialInput, type EditorialKind } from "@/lib/validation/editorial";

const FORMAT_HELP = [
  ["## Heading", "Section heading"],
  ["### Smaller heading", "Sub-heading"],
  ["**bold** and *italic*", "Emphasis"],
  ["- item", "Bullet list"],
  ["1. step", "Numbered list"],
  ["> note", "Quote or tip"],
  ["[text](https://…)", "Link (https, mailto or /path)"],
] as const;

async function readJson(response: Response) {
  try { return await response.json() as { error?: string; id?: string }; } catch { return {}; }
}

export function EditorialEditor({ kind, post, listHref, created = false }: { kind: EditorialKind; post: AdminEditorialPost | null; listHref: string; created?: boolean }) {
  const router = useRouter();
  const ids = useId();
  const isOpportunity = kind === "opportunity";
  const publicBase = isOpportunity ? "/opportunities/" : "/blog/";

  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [summary, setSummary] = useState(post?.summary ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  const [byline, setByline] = useState(post?.byline ?? "");
  const [organizer, setOrganizer] = useState(post?.organizer ?? "");
  const [externalUrl, setExternalUrl] = useState(post?.externalUrl ?? "");
  const [deadline, setDeadline] = useState(post?.deadline ?? "");
  const [eventStartsOn, setEventStartsOn] = useState(post?.eventStartsOn ?? "");
  const [eventEndsOn, setEventEndsOn] = useState(post?.eventEndsOn ?? "");
  const [coverAlt, setCoverAlt] = useState(post?.coverAlt ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(created ? (post?.isPublished ? "Published. It is now visible on the public site." : "Draft created. You can now add a cover image.") : "");
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [newCoverAlt, setNewCoverAlt] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  function fail(text: string) {
    setError(text); setMessage("");
    requestAnimationFrame(() => errorRef.current?.focus());
  }

  async function save(isPublished: boolean, success: string) {
    setBusy(true); setError(""); setMessage("");
    const input: EditorialInput = {
      id: post?.id ?? null, kind, slug, title, summary, body,
      coverAlt: post?.hasCover ? coverAlt : null,
      byline: isOpportunity ? null : byline || null,
      organizer: isOpportunity ? organizer || null : null,
      externalUrl: isOpportunity ? externalUrl || null : null,
      deadline: isOpportunity ? deadline || null : null,
      eventStartsOn: isOpportunity ? eventStartsOn || null : null,
      eventEndsOn: isOpportunity ? eventEndsOn || null : null,
      isPublished,
    };
    try {
      const response = await fetch("/api/admin/editorial", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
      const result = await readJson(response);
      if (!response.ok) { fail(result.error ?? "Post could not be saved."); return; }
      setMessage(success);
      if (!post && result.id) router.replace(`${listHref}/${result.id}?created=1`);
      else router.refresh();
    } catch {
      fail("Post could not be saved. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>, publish: boolean) {
    event.preventDefault();
    save(publish, publish ? (post?.isPublished ? "Changes published." : "Published. It is now visible on the public site.") : (post?.isPublished ? "Unpublished. It is no longer visible to the public." : "Draft saved."));
  }

  async function uploadCover() {
    if (!post || !coverFile) return;
    if (!newCoverAlt.trim()) { fail("Describe the image before uploading."); return; }
    setBusy(true); setError(""); setMessage("");
    const form = new FormData();
    form.set("file", coverFile);
    form.set("alt", newCoverAlt);
    try {
      const response = await fetch(`/api/admin/editorial/${post.id}/cover`, { method: "POST", body: form });
      const result = await readJson(response);
      if (!response.ok) { fail(result.error ?? "Image could not be uploaded."); return; }
      setCoverAlt(newCoverAlt.trim()); setNewCoverAlt(""); setCoverFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setMessage("Cover image updated.");
      router.refresh();
    } catch {
      fail("Image could not be uploaded. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removeCover() {
    if (!post) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/editorial/${post.id}/cover`, { method: "DELETE" });
      const result = await readJson(response);
      if (!response.ok) { fail(result.error ?? "Image could not be removed."); return; }
      setCoverAlt("");
      setMessage("Cover image removed.");
      router.refresh();
    } catch {
      fail("Image could not be removed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function deletePost() {
    if (!post) return;
    const response = await fetch(`/api/admin/editorial/${post.id}`, { method: "DELETE" });
    if (!response.ok) throw new Error((await readJson(response)).error ?? "Post could not be deleted.");
    router.replace(listHref);
    router.refresh();
  }

  const field = (name: string) => `${ids}-${name}`;

  return <div className="admin-editorial-editor">
    {message && <p className="admin-category-message" role="status">{message}</p>}
    {error && <p className="admin-category-error" role="alert" tabIndex={-1} ref={errorRef}>{error}</p>}
    {post && <p className="admin-editorial-state">
      Status: <strong>{post.isPublished ? "Published" : "Draft"}</strong>
      {post.isPublished && <> · <a href={`${publicBase}${post.slug}`} target="_blank" rel="noopener">View on public site</a></>}
    </p>}

    <form className="admin-editorial-form" onSubmit={event => submit(event, post?.isPublished ?? false)}>
      <div className="admin-editorial-field">
        <label htmlFor={field("title")}>Title</label>
        <input id={field("title")} required maxLength={EDITORIAL_LIMITS.title} value={title} onChange={event => {
          const next = event.target.value;
          if (!post?.isPublished && slug === slugify(title)) setSlug(slugify(next));
          setTitle(next);
        }} />
      </div>
      <div className="admin-editorial-field">
        <label htmlFor={field("slug")}>Web address</label>
        <div className="admin-editorial-slug"><span aria-hidden="true">{publicBase}</span>
          <input id={field("slug")} required maxLength={EDITORIAL_LIMITS.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={event => setSlug(event.target.value)} aria-describedby={field("slug-hint")} /></div>
        <p id={field("slug-hint")} className="admin-editorial-hint">Lowercase letters, numbers and hyphens.{post?.isPublished ? " Changing it breaks links people have already shared." : ""}</p>
      </div>
      <div className="admin-editorial-field">
        <label htmlFor={field("summary")}>Summary</label>
        <textarea id={field("summary")} required rows={3} maxLength={EDITORIAL_LIMITS.summary} value={summary} onChange={event => setSummary(event.target.value)} aria-describedby={field("summary-hint")} />
        <p id={field("summary-hint")} className="admin-editorial-hint">Shown on cards and under the title. {summary.length}/{EDITORIAL_LIMITS.summary}</p>
      </div>

      {isOpportunity ? <fieldset className="admin-editorial-group">
        <legend>Opportunity details</legend>
        <div className="admin-editorial-grid">
          <div className="admin-editorial-field"><label htmlFor={field("organizer")}>Organiser</label>
            <input id={field("organizer")} maxLength={EDITORIAL_LIMITS.organizer} value={organizer} onChange={event => setOrganizer(event.target.value)} /></div>
          <div className="admin-editorial-field"><label htmlFor={field("url")}>Official page</label>
            <input id={field("url")} type="url" inputMode="url" placeholder="https://" maxLength={EDITORIAL_LIMITS.externalUrl} value={externalUrl} onChange={event => setExternalUrl(event.target.value)} /></div>
          <div className="admin-editorial-field"><label htmlFor={field("deadline")}>Application deadline</label>
            <input id={field("deadline")} type="date" value={deadline} onChange={event => setDeadline(event.target.value)} /></div>
          <div className="admin-editorial-field"><label htmlFor={field("start")}>Event starts</label>
            <input id={field("start")} type="date" value={eventStartsOn} onChange={event => setEventStartsOn(event.target.value)} /></div>
          <div className="admin-editorial-field"><label htmlFor={field("end")}>Event ends</label>
            <input id={field("end")} type="date" min={eventStartsOn || undefined} value={eventEndsOn} onChange={event => setEventEndsOn(event.target.value)} /></div>
        </div>
        <p className="admin-editorial-hint">All optional. Only enter details confirmed by the organiser.</p>
      </fieldset> : <div className="admin-editorial-field">
        <label htmlFor={field("byline")}>Byline <span className="admin-editorial-optional">(optional)</span></label>
        <input id={field("byline")} maxLength={EDITORIAL_LIMITS.byline} placeholder="e.g. Archive team" value={byline} onChange={event => setByline(event.target.value)} />
      </div>}

      <div className="admin-editorial-field">
        <div className="admin-editorial-body-head">
          <label htmlFor={field("body")}>Body</label>
          <div role="tablist" aria-label="Body view" className="admin-editorial-tabs">
            <button type="button" role="tab" aria-selected={tab === "write"} onClick={() => setTab("write")}>Write</button>
            <button type="button" role="tab" aria-selected={tab === "preview"} onClick={() => setTab("preview")}>Preview</button>
          </div>
        </div>
        {tab === "write"
          ? <textarea id={field("body")} rows={18} maxLength={EDITORIAL_LIMITS.body} value={body} onChange={event => setBody(event.target.value)} aria-describedby={field("format")} className="admin-editorial-body" />
          : <div className="admin-editorial-preview" role="tabpanel" aria-label="Body preview">{body.trim() ? <RichText source={body} /> : <p className="admin-editorial-hint">Nothing to preview yet.</p>}</div>}
        <details id={field("format")} className="admin-editorial-format">
          <summary>Formatting help</summary>
          <dl>{FORMAT_HELP.map(([code, meaning]) => <div key={code}><dt><code>{code}</code></dt><dd>{meaning}</dd></div>)}</dl>
          <p>Leave a blank line between paragraphs.</p>
        </details>
      </div>

      {post?.hasCover && <div className="admin-editorial-field">
        <label htmlFor={field("alt")}>Cover image description</label>
        <input id={field("alt")} required maxLength={EDITORIAL_LIMITS.coverAlt} value={coverAlt} onChange={event => setCoverAlt(event.target.value)} />
      </div>}

      <div className="admin-editorial-buttons">
        {post?.isPublished
          ? <>
            <Button type="submit" loading={busy} disabled={busy}>Save and publish changes</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => save(false, "Unpublished. It is no longer visible to the public.")}>Unpublish</Button>
          </>
          : <>
            <Button type="submit" variant="secondary" loading={busy} disabled={busy}>Save draft</Button>
            <Button type="button" disabled={busy} onClick={event => {
              const form = (event.currentTarget as HTMLButtonElement).form;
              if (form && !form.reportValidity()) return;
              save(true, "Published. It is now visible on the public site.");
            }}>Publish</Button>
          </>}
      </div>
    </form>

    <section className="admin-editorial-cover" aria-labelledby={field("cover-heading")}>
      <h2 id={field("cover-heading")}>Cover image</h2>
      {!post ? <p className="admin-editorial-hint">Save the draft first, then add a cover image.</p> : <>
        {post.coverUrl
          ? <Image src={post.coverUrl} alt={post.coverAlt} width={1200} height={675} unoptimized className="admin-editorial-cover-preview" />
          : <p className="admin-editorial-hint">No cover image. Cards show a plain placeholder until you add one.</p>}
        <div className="admin-editorial-grid">
          <div className="admin-editorial-field"><label htmlFor={field("file")}>{post.coverUrl ? "Replace image" : "Upload image"}</label>
            <input ref={fileInput} id={field("file")} type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setCoverFile(event.target.files?.[0] ?? null)} aria-describedby={field("file-hint")} />
            <p id={field("file-hint")} className="admin-editorial-hint">JPEG, PNG or WebP, up to 5 MB. Location and camera data are removed. Only use photos you have permission to publish.</p></div>
          <div className="admin-editorial-field"><label htmlFor={field("new-alt")}>Image description</label>
            <input id={field("new-alt")} maxLength={EDITORIAL_LIMITS.coverAlt} value={newCoverAlt} onChange={event => setNewCoverAlt(event.target.value)} placeholder="What the image shows" /></div>
        </div>
        <div className="admin-editorial-buttons">
          <Button type="button" variant="secondary" disabled={busy || !coverFile} onClick={uploadCover}>{post.coverUrl ? "Replace image" : "Upload image"}</Button>
          {post.coverUrl && <Button type="button" variant="quiet" disabled={busy} onClick={removeCover}>Remove image</Button>}
        </div>
      </>}
    </section>

    {post && <section className="admin-editorial-danger" aria-label="Delete">
      <Button type="button" variant="destructive" disabled={busy} onClick={() => setConfirmDelete(true)}>Delete {isOpportunity ? "opportunity" : "post"}</Button>
      <ConfirmDialog open={confirmDelete} onOpenChange={setConfirmDelete} destructive confirmLabel="Delete permanently"
        title={`Delete “${post.title}”?`} description="This removes the post and its cover image permanently. Unpublish instead if you may want it back."
        onConfirm={deletePost} />
    </section>}
  </div>;
}
