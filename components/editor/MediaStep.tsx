"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SafeMediaRecord } from "@/lib/media/server";
import { PDF_MAX_PAGES } from "@/lib/media/pdf-config";

type Pending = { file: File; url: string | null; kind: "cover" | "image" | "pdf"; replaceId?: string; progress: number; phase: "sending" | "processing" | "failed"; error?: string };
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const IMAGE_LIMIT = 5 * 1024 * 1024;
const PDF_LIMIT = 15 * 1024 * 1024;
const formatSize = (size: number) => `${(size / 1024 / 1024).toFixed(1)} MB`;

export function validateChoice(file: File, kind: Pending["kind"], imageCount: number, replacing: boolean, hasPdf: boolean): string | null {
  const extension = file.name.toLowerCase().split(".").at(-1);
  if (kind === "pdf") {
    if (file.type !== "application/pdf" || extension !== "pdf") return "Choose a PDF file.";
    if (file.size < 1 || file.size > PDF_LIMIT) return "PDF reports must be 15 MB or smaller.";
    if (hasPdf && !replacing) return "Remove or replace the existing report first.";
  } else {
    if (!IMAGE_TYPES.has(file.type) || !["jpg", "jpeg", "png", "webp"].includes(extension ?? "")) return "Choose a JPEG, PNG or WebP image.";
    if (file.size < 1 || file.size > IMAGE_LIMIT) return "Images must be 5 MB or smaller.";
    if (imageCount >= 6 && !replacing) return "This draft already has six images. Remove one before adding another.";
  }
  return null;
}

async function responseError(response: Response, fallback: string): Promise<string> {
  try { const body = await response.json(); return typeof body.error === "string" ? body.error : fallback; }
  catch { return fallback; }
}

export function MediaStep({ revisionId, onBusyChange, pdfUploadsEnabled = false }: { revisionId: string; onBusyChange: (busy: boolean) => void; pdfUploadsEnabled?: boolean }) {
  const [media, setMedia] = useState<SafeMediaRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const pendingRef = useRef<Pending | null>(null);
  const aliveRef = useRef(true);
  const imageInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const pdfInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/media/draft?revisionId=${encodeURIComponent(revisionId)}`, { cache: "no-store" });
      if (!response.ok) throw new Error(await responseError(response, "Could not load your media."));
      const body = await response.json();
      if (aliveRef.current) { setMedia(body.media); setError(""); setLoadFailed(false); }
    } catch (cause) { if (aliveRef.current) { setError(cause instanceof Error ? cause.message : "Could not load your media."); setLoadFailed(true); } }
    finally { if (aliveRef.current) setLoading(false); }
  }, [revisionId]);

  useEffect(() => {
    aliveRef.current = true;
    let cancelled = false;
    queueMicrotask(() => { if (!cancelled) void load(); });
    return () => {
      cancelled = true;
      aliveRef.current = false;
      xhrRef.current?.abort();
      if (pendingRef.current?.url) URL.revokeObjectURL(pendingRef.current.url);
    };
  }, [load]);
  // Only uploads and saves block step navigation; reading the media list must not.
  useEffect(() => { onBusyChange(busy || !!mutatingId); }, [busy, mutatingId, onBusyChange]);

  function setPendingItem(item: Pending | null) {
    if (pendingRef.current?.url && pendingRef.current.url !== item?.url) URL.revokeObjectURL(pendingRef.current.url);
    pendingRef.current = item;
    setPending(item);
  }

  function send(item: Pending): Promise<SafeMediaRecord> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhrRef.current = xhr;
      xhr.open("POST", "/api/media/upload");
      xhr.responseType = "json";
      xhr.upload.onprogress = event => {
        if (event.lengthComputable && aliveRef.current) setPending(current => current && current.url === item.url
          ? { ...current, progress: Math.min(100, Math.round(event.loaded / event.total * 100)) } : current);
      };
      xhr.upload.onload = () => { if (aliveRef.current) setPending(current => current && current.url === item.url ? { ...current, phase: "processing", progress: 100 } : current); };
      xhr.onerror = () => reject(new Error("Connection interrupted. Retry the upload."));
      xhr.onabort = () => reject(new Error("Upload cancelled."));
      xhr.onload = () => {
        if (xhr.status === 201 && xhr.response?.media) resolve(xhr.response.media);
        else reject(new Error(xhr.response?.error ?? "Upload failed. Retry the upload."));
      };
      const form = new FormData();
      form.set("revisionId", revisionId);
      form.set("file", item.file);
      if (item.replaceId) form.set("replaceMediaId", item.replaceId);
      xhr.send(form);
    });
  }

  async function upload(item: Pending) {
    setBusy(true); setError(""); setNotice("");
    setPendingItem({ ...item, phase: "sending", progress: 0 });
    try {
      const saved = await send(item);
      // The persisted record and the authorized media endpoint now replace the
      // temporary object URL. Cover selection is a separate atomic mutation.
      setMedia(current => [...current.filter(entry => entry.id !== item.replaceId), saved]);
      setPendingItem(null);
      if (item.kind === "cover" && !saved.is_cover) {
        await mutate("cover", saved.id);
      } else setNotice(`${item.file.name} saved to this private draft.`);
    } catch (cause) {
      if (aliveRef.current) {
        if (cause instanceof Error && cause.message === "Upload cancelled.") {
          setPendingItem(null);
          void load();
        } else setPendingItem({ ...item, phase: "failed", error: cause instanceof Error ? cause.message : "Upload failed." });
      }
    } finally { xhrRef.current = null; if (aliveRef.current) setBusy(false); }
  }

  function choose(file: File | null | undefined, kind: Pending["kind"], replaceId?: string) {
    if (!file || busy || mutatingId) return;
    if (kind === "pdf" && !pdfUploadsEnabled) return;
    const reason = validateChoice(file, kind, images.length, !!replaceId, !!report);
    if (reason) { setError(reason); return; }
    const url = kind === "pdf" ? null : URL.createObjectURL(file);
    void upload({ file, url, kind, replaceId, progress: 0, phase: "sending" });
  }

  async function mutate(action: "cover" | "order" | "alt", mediaId: string | null, altText?: string, order?: string[]) {
    setMutatingId(mediaId ?? action); setError("");
    try {
      const response = await fetch("/api/media/draft", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revisionId, action, mediaId, altText, order }),
      });
      if (!response.ok) throw new Error(await responseError(response, "Could not save media changes."));
      const body = await response.json();
      setMedia(body.media); setNotice(action === "cover" ? "Cover image updated." : "Media changes saved.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save media changes."); void load(); }
    finally { setMutatingId(null); }
  }

  async function remove(item: SafeMediaRecord) {
    setMutatingId(item.id); setError(""); setNotice("");
    setMedia(current => current.filter(entry => entry.id !== item.id));
    try {
      const response = await fetch(`/api/media/${item.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await responseError(response, "Could not remove the file."));
      setNotice("File removed from this draft.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove the file.");
      void load();
    } finally { setMutatingId(null); }
  }

  const images = media.filter(item => item.media_type === "image").sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id));
  const cover = images.find(item => item.is_cover);
  const extras = images.filter(item => !item.is_cover);
  const report = media.find(item => item.media_type === "report_pdf");

  function reorder(item: SafeMediaRecord, direction: -1 | 1) {
    const current = [...extras];
    const index = current.findIndex(entry => entry.id === item.id);
    const next = index + direction;
    if (next < 0 || next >= current.length) return;
    [current[index], current[next]] = [current[next], current[index]];
    const ordered = [...(cover ? [cover] : []), ...current];
    setMedia(previous => [...previous.filter(entry => entry.media_type !== "image"), ...ordered.map((entry, position) => ({ ...entry, sort_order: position }))]);
    void mutate("order", null, undefined, ordered.map(entry => entry.id));
  }

  function drop(event: React.DragEvent, kind: Pending["kind"], replaceId?: string) {
    event.preventDefault();
    choose(event.dataTransfer.files[0], kind, replaceId);
  }
  const disabled = busy || !!mutatingId || loading || loadFailed;

  return <div className="media-step">
    <p className="media-intro">Add photos so readers can understand your experiment or prototype. A cover is recommended, but you can keep the neutral project placeholder.</p>
    {error && <p className="editor-message editor-message-error" role="alert">{error} <button type="button" className="media-inline-action" onClick={() => void load()}>Refresh media</button></p>}
    {notice && <p className="editor-message" role="status">{notice}</p>}
    {loading && <p role="status" className="sr-only">Loading your media…</p>}

    <section className="media-section" aria-labelledby="media-cover-title">
      <div className="media-section-heading"><div><h3 id="media-cover-title">Project Cover Image</h3><p>JPEG, PNG or WebP · maximum 5 MB. Counts toward your six images.</p></div></div>
      <input ref={coverInput} className="media-file-input" type="file" tabIndex={-1} accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" aria-label="Choose project cover image" onChange={event => { choose(event.target.files?.[0], "cover", cover?.id); event.target.value = ""; }} />
      {cover ? <div className="media-cover-present">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/media/${cover.id}`} alt={cover.alt_text || "Current project cover"} />
        <div><strong>{cover.original_filename}</strong><small>{formatSize(cover.size_bytes)}</small><div className="media-actions"><button type="button" className="editor-secondary" disabled={disabled} onClick={() => coverInput.current?.click()}>Change</button><button type="button" className="media-text-button" disabled={disabled} onClick={() => void remove(cover)}>Remove</button></div></div>
      </div> : loading ? <div className="media-dropzone" aria-hidden><span>Loading your media…</span></div> : <div className="media-dropzone" onDragOver={event => event.preventDefault()} onDrop={event => drop(event, "cover")}>
        <span className="media-plus" aria-hidden>＋</span><strong>Upload a cover image</strong><span>Drag an image here or</span>
        <button type="button" className="editor-secondary" disabled={disabled || images.length >= 6} onClick={() => coverInput.current?.click()}>Choose Image</button>
      </div>}
      {!cover && !loading && <p className="media-hint">No cover selected. Published cards will use the neutral fallback.</p>}
    </section>

    <section className="media-section" aria-labelledby="media-images-title">
      <div className="media-section-heading"><div><h3 id="media-images-title">Additional Project Images</h3><p>{images.length} of 6 images used · JPEG, PNG or WebP · 5 MB each.</p></div><button type="button" className="editor-secondary" disabled={disabled || images.length >= 6} onClick={() => imageInput.current?.click()}>Add Image</button></div>
      <input ref={imageInput} className="media-file-input" type="file" tabIndex={-1} accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" aria-label="Choose additional project image" onChange={event => { choose(event.target.files?.[0], "image"); event.target.value = ""; }} />
      {extras.length ? <div className="media-grid">{extras.map((item, index) => <article className="media-card" key={item.id}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/media/${item.id}`} alt={item.alt_text || `Project image ${index + 1}`} />
        <div className="media-card-content"><strong title={item.original_filename}>{item.original_filename}</strong><small>{formatSize(item.size_bytes)}</small>
          <label htmlFor={`media-alt-${item.id}`}>Description or alt text</label><input id={`media-alt-${item.id}`} maxLength={200} defaultValue={item.alt_text ?? ""} placeholder="Describe what the photo shows" disabled={disabled}
            onBlur={event => { if (event.target.value.trim() !== (item.alt_text ?? "")) void mutate("alt", item.id, event.target.value); }} />
          <div className="media-card-actions"><button type="button" disabled={disabled} onClick={() => void mutate("cover", item.id)}>Make Cover</button><button type="button" aria-label={`Move ${item.original_filename} earlier`} disabled={disabled || index === 0} onClick={() => reorder(item, -1)}>↑</button><button type="button" aria-label={`Move ${item.original_filename} later`} disabled={disabled || index === extras.length - 1} onClick={() => reorder(item, 1)}>↓</button><button type="button" disabled={disabled} onClick={() => void remove(item)}>Remove</button></div>
        </div></article>)}</div> : !loading && <div className="media-dropzone media-dropzone-small" onDragOver={event => event.preventDefault()} onDrop={event => drop(event, "image")}><span>Photos of the apparatus, process or results</span><button type="button" className="editor-secondary" disabled={disabled || images.length >= 6} onClick={() => imageInput.current?.click()}>Choose Image</button></div>}
    </section>

    {(pdfUploadsEnabled || report) && <section className="media-section" aria-labelledby="media-report-title">
      <div className="media-section-heading"><div><h3 id="media-report-title">Project Report (PDF) <span className="editor-optional">Optional</span></h3><p>{pdfUploadsEnabled ? `One PDF · up to ${PDF_MAX_PAGES} pages · maximum 15 MB.` : "PDF reports are not being accepted at the moment."}</p></div></div>
      {pdfUploadsEnabled && <input ref={pdfInput} className="media-file-input" type="file" tabIndex={-1} accept="application/pdf,.pdf" aria-label="Choose project report PDF" onChange={event => { choose(event.target.files?.[0], "pdf", report?.id); event.target.value = ""; }} />}
      {report ? <div className="media-report"><span aria-hidden>▤</span><div><strong>{report.original_filename}</strong><small>{formatSize(report.size_bytes)} · {report.validation_status === "pending" ? "Not safety-processed" : report.validation_status === "blocked" ? "Blocked" : "Safety-processed"}</small></div>{pdfUploadsEnabled && <button type="button" className="editor-secondary" disabled={disabled} onClick={() => pdfInput.current?.click()}>Change</button>}<button type="button" className="media-text-button" disabled={disabled} onClick={() => void remove(report)}>Remove</button></div>
        : <div className="media-dropzone media-dropzone-small" onDragOver={event => event.preventDefault()} onDrop={event => drop(event, "pdf")}><span>Attach a full written report if you have one.</span><button type="button" className="editor-secondary" disabled={disabled} onClick={() => pdfInput.current?.click()}>Choose PDF</button></div>}
      {pdfUploadsEnabled && !report && <p className="media-hint">For safety, each page is converted to an image. Text in the saved copy can&apos;t be selected or searched, so keep your key findings in the Research step too.</p>}
      {report?.validation_status === "pending" && <p className="media-hint">{pdfUploadsEnabled ? "This report was uploaded before safety processing. Choose Change to upload it again, or remove it, before you submit." : "This report can't be submitted. Remove it to submit your project."}</p>}
    </section>}

    {pending && <div className="media-upload-status" role={pending.phase === "failed" ? "alert" : "status"}>
      {pending.url && <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pending.url} alt="Selected image preview" />
      </>}
      <div><strong>{pending.file.name}</strong><p>{pending.phase === "failed" ? pending.error : pending.phase === "processing" ? (pending.kind === "pdf" ? "Upload sent; making a safe copy of each page. This can take up to a minute…" : "Upload sent; processing and saving…") : `Sending file ${pending.progress}%`}</p>
        {pending.phase !== "failed" && <progress max={100} value={pending.progress} aria-label="File transfer progress" />}
        {pending.phase === "failed" && <button type="button" className="editor-secondary" onClick={() => void upload(pending)}>Retry upload</button>}
      </div>
      {pending.phase === "sending" && <button type="button" className="media-text-button" onClick={() => xhrRef.current?.abort()}>Cancel</button>}
      {pending.phase === "failed" && <button type="button" className="media-text-button" onClick={() => setPendingItem(null)}>Dismiss</button>}
    </div>}
  </div>;
}
