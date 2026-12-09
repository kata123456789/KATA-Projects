import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> { label: ReactNode; description?: ReactNode }
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({ label, description, className = "", ...props }, ref) {
  return <label className={`flex min-h-11 cursor-pointer items-center gap-3 text-sm ${props.disabled ? "cursor-not-allowed opacity-55" : ""} ${className}`}>
    <input ref={ref} type="checkbox" className="size-5 shrink-0 accent-primary" {...props} />
    <span>{label}{description && <span className="block text-xs text-muted-foreground">{description}</span>}</span>
  </label>;
});
