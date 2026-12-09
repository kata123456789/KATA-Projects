import type { HTMLAttributes } from "react";

export type BadgeTone = "neutral" | "success" | "danger";
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> { tone?: BadgeTone }
const tones: Record<BadgeTone, string> = { neutral: "bg-surface-muted text-foreground", success: "bg-success-surface text-success", danger: "bg-danger-surface text-danger" };
export function Badge({ tone = "neutral", className = "", ...props }: BadgeProps) {
  return <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium ${tones[tone]} ${className}`} {...props} />;
}

export type ProjectStatus = "draft" | "submitted" | "in_review" | "changes_requested" | "approved" | "published" | "rejected" | "unpublished";
const statusLabels: Record<ProjectStatus, string> = { draft: "Draft", submitted: "Submitted", in_review: "In review", changes_requested: "Changes requested", approved: "Approved", published: "Published", rejected: "Rejected", unpublished: "Unpublished" };
export function StatusBadge({ status, className = "" }: { status: ProjectStatus; className?: string }) {
  const tone: BadgeTone = status === "approved" || status === "published" ? "success" : status === "rejected" || status === "unpublished" ? "danger" : "neutral";
  return <Badge tone={tone} className={className}>{statusLabels[status]}</Badge>;
}
