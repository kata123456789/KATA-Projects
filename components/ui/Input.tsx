import { forwardRef, type InputHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> { invalid?: boolean }

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ invalid, className = "", type = "text", ...props }, ref) {
  return <input ref={ref} type={type} aria-invalid={invalid || undefined} className={`min-h-11 w-full rounded-md border border-transparent bg-surface-muted px-3 py-2 text-foreground placeholder:text-muted-foreground hover:border-border focus-visible:border-focus ${invalid ? "border-danger" : ""} ${className}`} {...props} />;
});

export const SearchInput = forwardRef<HTMLInputElement, InputProps>(function SearchInput({ className = "", ...props }, ref) {
  return <div className={`relative ${className}`}>
    <svg aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 5 5"/></svg>
    <Input ref={ref} type="search" aria-label="Search" className="pl-10" {...props} />
  </div>;
});
