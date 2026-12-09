"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { AdminCategory } from "@/lib/data/admin-categories";
import type { CategoryInput } from "@/lib/validation/category";

function slugify(name: string) {
  return name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function formatCount(count: number) { return `${count} ${count === 1 ? "project" : "projects"}`; }

export function CategoryManager({ categories }: { categories: AdminCategory[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<AdminCategory | "new" | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [pendingStatus, setPendingStatus] = useState<AdminCategory | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function beginEdit(category: AdminCategory | "new") {
    setPendingStatus(null); setMessage(""); setError(""); setEditing(category);
    setName(category === "new" ? "" : category.name);
    setSlug(category === "new" ? "" : category.slug);
    setDescription(category === "new" ? "" : category.description ?? "");
    setDisplayOrder(String(category === "new" ? Math.min(32767, Math.max(0, ...categories.map(item => item.displayOrder)) + 10) : category.displayOrder));
  }

  async function save(input: CategoryInput, success: string) {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/categories", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) { setError(result.error ?? "Category could not be saved."); return; }
      setEditing(null); setPendingStatus(null); setMessage(success);
      router.refresh();
    } catch { setError("Category could not be saved. Check your connection and retry."); }
    finally { setBusy(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const order = Number(displayOrder);
    if (!Number.isInteger(order) || order < 0 || order > 32767) {
      setError("Display order must be a whole number from 0 to 32767."); return;
    }
    save({ id: editing === "new" ? null : editing.id, name: name.trim(), slug,
      description: description.trim() || null, displayOrder: order,
      isActive: editing === "new" ? true : editing.isActive },
    editing === "new" ? "Category created." : "Category updated.");
  }

  function changeStatus(category: AdminCategory) {
    save({ id: category.id, name: category.name, slug: category.slug,
      description: category.description, displayOrder: category.displayOrder,
      isActive: !category.isActive }, category.isActive ? "Category deactivated." : "Category reactivated.");
  }

  return <section className="admin-category-manager" aria-label="Category management">
    <div className="admin-category-toolbar"><p>{categories.length} categories · Ordered by display order, then name.</p>
      <button type="button" className="admin-review-action" onClick={() => beginEdit("new")}>Add category</button></div>
    {message && <p className="admin-category-message" role="status">{message}</p>}
    {error && <p className="admin-category-error" role="alert">{error}</p>}
    {editing && <form className="admin-category-form" onSubmit={submit}>
      <div className="admin-category-form-heading"><h2>{editing === "new" ? "Add category" : `Edit ${editing.name}`}</h2>
        <button type="button" onClick={() => { setEditing(null); setError(""); }} disabled={busy} aria-label="Close category form">×</button></div>
      <div className="admin-category-form-grid">
        <label>Name<input required maxLength={80} value={name} onChange={event => {
          const next = event.target.value;
          if (editing === "new" && slug === slugify(name)) setSlug(slugify(next));
          setName(next);
        }} /></label>
        <label>Slug<input required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug}
          readOnly={editing !== "new"} onChange={event => setSlug(event.target.value)}
          aria-describedby="category-slug-help" /></label>
        <label className="admin-category-description">Description<textarea maxLength={500} rows={3} value={description} onChange={event => setDescription(event.target.value)} /></label>
        <label>Display order<input required type="number" min="0" max="32767" step="1" value={displayOrder} onChange={event => setDisplayOrder(event.target.value)} /></label>
      </div>
      <p id="category-slug-help" className="admin-category-help">The slug is the stable URL and cannot be changed after creation. Lower display order appears first.</p>
      <div className="admin-category-form-actions"><button className="admin-review-action" type="submit" disabled={busy}>{busy ? "Saving…" : "Save category"}</button>
        <button type="button" className="admin-category-secondary" disabled={busy} onClick={() => { setEditing(null); setError(""); }}>Cancel</button></div>
    </form>}
    <ul className="admin-category-list">{categories.map(category => <li className="admin-category-row" key={category.id}>
      <div className="admin-category-main"><div className="admin-category-title"><h2>{category.name}</h2>
        <span className={category.isActive ? "admin-category-status" : "admin-category-status admin-category-inactive"}>{category.isActive ? "Active" : "Inactive"}</span></div>
        <p>{category.description || "No description added."}</p>
        <dl><div><dt>Slug</dt><dd>{category.slug}</dd></div><div><dt>Order</dt><dd>{category.displayOrder}</dd></div>
          <div><dt>Published</dt><dd>{formatCount(category.projectCount)}</dd></div></dl></div>
      <div className="admin-category-actions"><button type="button" className="admin-category-secondary" disabled={busy}
        onClick={() => beginEdit(category)}>Edit</button>
        <button type="button" className="admin-category-secondary" disabled={busy}
          onClick={() => { setEditing(null); setError(""); setPendingStatus(category); }}>
          {category.isActive ? "Deactivate" : "Reactivate"}</button></div>
    </li>)}</ul>
    {pendingStatus && <div className="admin-category-confirm" role="group" aria-label="Confirm category status change">
      <h2>{pendingStatus.isActive ? `Deactivate ${pendingStatus.name}?` : `Reactivate ${pendingStatus.name}?`}</h2>
      <p>{pendingStatus.isActive ? "It will disappear from category browsing and new-submission choices. Published projects keep their content and category label." : "It will return to category browsing and new-submission choices."}</p>
      <div className="admin-category-form-actions"><button type="button" className="admin-review-action" disabled={busy} onClick={() => changeStatus(pendingStatus)}>{busy ? "Saving…" : "Confirm"}</button>
        <button type="button" className="admin-category-secondary" disabled={busy} onClick={() => setPendingStatus(null)}>Cancel</button></div>
    </div>}
  </section>;
}
