import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Button } from "../components/ui/Button";
import { Input, SearchInput } from "../components/ui/Input";
import { FormField } from "../components/ui/FormField";
import { Checkbox } from "../components/ui/Checkbox";
import { Select } from "../components/ui/Select";
import { StatusBadge } from "../components/ui/Badge";
import { ErrorState, LoadingSkeleton } from "../components/ui/States";

describe("shared UI semantics", () => {
  it("marks pending actions busy and prevents repeat submission", () => {
    const html = renderToStaticMarkup(<Button type="submit" loading>Save draft</Button>);
    expect(html).toContain('type="submit"');
    expect(html).toContain("disabled");
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Save draft");
  });

  it("connects a field label, hint, and error to its input", () => {
    const html = renderToStaticMarkup(<FormField label="Project title" hint="Use a concise title" error="Title is required" required>{control => <Input {...control} />}</FormField>);
    const id = html.match(/for="([^"]+)"/)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`id="${id}"`);
    expect(html).toContain(`aria-describedby="${id}-hint ${id}-error"`);
    expect(html).toContain('aria-invalid="true"');
  });

  it("renders native accessible controls and non-decorative states", () => {
    expect(renderToStaticMarkup(<SearchInput />)).toContain('aria-label="Search"');
    expect(renderToStaticMarkup(<Checkbox label="Biology" />)).toContain('type="checkbox"');
    expect(renderToStaticMarkup(<Select aria-label="Sort"><option>Latest</option></Select>)).toContain("<select");
    expect(renderToStaticMarkup(<StatusBadge status="published" />)).toContain("Published");
    expect(renderToStaticMarkup(<ErrorState title="Could not load" />)).toContain('role="alert"');
    expect(renderToStaticMarkup(<LoadingSkeleton />)).toContain('aria-hidden="true"');
  });
});
