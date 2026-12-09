import { useId, type ReactNode } from "react";

export function ErrorMessage({ id, children }: { id?: string; children: ReactNode }) {
  return <p id={id} className="text-sm text-danger">{children}</p>;
}

export interface FieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  required?: boolean;
}
export interface FormFieldProps {
  label: string;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  children: (control: FieldControlProps) => ReactNode;
}

export function FormField({ label, hint, error, required, children }: FormFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return <div className="grid gap-1.5">
    <label htmlFor={id} className="text-sm font-medium">{label}{required && <span aria-hidden="true"> *</span>}</label>
    {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined, required })}
    {hint && <p id={hintId} className="text-sm text-muted-foreground">{hint}</p>}
    {error && <ErrorMessage id={errorId}>{error}</ErrorMessage>}
  </div>;
}
