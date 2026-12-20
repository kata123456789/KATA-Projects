export type MediaActor = {
  id: string;
  role: "student" | "admin";
  accountStatus: "active" | "suspended";
};

export type MediaContext = {
  ownerId: string;
  projectId: string;
  revisionId: string;
  revisionStatus: "draft" | "pending_review" | "changes_requested" | "approved" | "rejected";
  publicationState: "not_published" | "published" | "unpublished";
  publishedRevisionId: string | null;
  validationStatus?: "pending" | "accepted" | "blocked";
  /** The owner deleted the project. Its retained history is visible to admins only. */
  deleted?: boolean;
};

export function canMutateDraftMedia(actor: MediaActor | null, context: MediaContext): boolean {
  return actor?.accountStatus === "active"
    && actor.role === "student"
    && actor.id === context.ownerId
    && !context.deleted
    && context.revisionStatus === "draft";
}

export function canReadMedia(actor: MediaActor | null, context: MediaContext): boolean {
  if (context.validationStatus === "blocked") return false;
  if (actor?.accountStatus === "active") {
    if (actor.role === "student" && actor.id === context.ownerId && !context.deleted) return true;
    if (actor.role === "admin" && context.revisionStatus !== "draft") return true;
  }
  return context.publicationState === "published"
    && context.publishedRevisionId === context.revisionId
    && context.revisionStatus === "approved"
    && context.validationStatus === "accepted";
}

export const MEDIA_BUCKET = "project-media";
export const SIGNED_MEDIA_EXPIRY_SECONDS = 60;

export function mediaObjectKey(
  ownerId: string,
  projectId: string,
  revisionId: string,
  mediaId: string,
  extension: "jpg" | "png" | "webp" | "pdf",
): string {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  if (![ownerId, projectId, revisionId, mediaId].every((id) => uuid.test(id))) {
    throw new Error("Invalid media identifier");
  }
  return `${ownerId}/${projectId}/${revisionId}/${mediaId}.${extension}`;
}
