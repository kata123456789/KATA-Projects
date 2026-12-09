import type { HTMLAttributes, ReactNode } from "react";
import { Button } from "./Button";

export interface StateProps { title: string; description?: string; action?: ReactNode; className?: string }
export function EmptyState({ title, description, action, className = "" }: StateProps) {
  return <section className={`rounded-lg border border-border bg-surface-subtle px-6 py-12 text-center ${className}`}><h2 className="text-lg font-semibold">{title}</h2>{description && <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">{description}</p>}{action && <div className="mt-5">{action}</div>}</section>;
}
export function ErrorState({ title, description, onRetry, className = "" }: Omit<StateProps, "action"> & { onRetry?: () => void }) {
  return <section role="alert" className={`rounded-lg border border-border bg-surface-subtle px-6 py-8 ${className}`}><h2 className="font-semibold">{title}</h2>{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}{onRetry && <Button variant="secondary" onClick={onRetry} className="mt-4">Try again</Button>}</section>;
}
export function LoadingSkeleton({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden="true" className={`ui-skeleton rounded-md bg-surface-muted ${className}`} {...props} />;
}
