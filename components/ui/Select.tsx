import { forwardRef, type SelectHTMLAttributes } from "react";

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean };
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ invalid, className = "", children, ...props }, ref) {
  return <div className="relative">
    <select ref={ref} aria-invalid={invalid || undefined} className={`min-h-11 w-full appearance-none rounded-md border border-transparent bg-surface-muted py-2 pl-3 pr-10 text-foreground hover:border-border focus-visible:border-focus ${invalid ? "border-danger" : ""} ${className}`} {...props}>{children}</select>
    <svg aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="m4 7 6 6 6-6"/></svg>
  </div>;
});
