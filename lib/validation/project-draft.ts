export const draftTextFields = [
  "title", "summary", "problem_statement", "objectives", "methodology", "results", "conclusion", "references_text",
] as const;

export type DraftTextField = typeof draftTextFields[number];
export type DraftField = DraftTextField | "category_id" | "project_year" | "tags";
export type DraftErrors = Partial<Record<DraftField, string>>;
export type ProjectDraft = Record<DraftTextField, string> & {
  category_id: string;
  project_year: string;
  tags: string[];
};

export const emptyProjectDraft: ProjectDraft = {
  title: "", category_id: "", project_year: "", summary: "", problem_statement: "",
  objectives: "", methodology: "", results: "", conclusion: "", references_text: "", tags: [],
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const limits: Record<DraftTextField, number> = {
  title: 120, summary: 600, problem_statement: 12000, objectives: 12000,
  methodology: 12000, results: 12000, conclusion: 12000, references_text: 12000,
};

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export function parseProjectDraft(value: unknown): { data: ProjectDraft | null; errors: DraftErrors } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { data: null, errors: { title: "Invalid draft data." } };
  const raw = value as Record<string, unknown>;
  const data = { ...emptyProjectDraft };
  const errors: DraftErrors = {};
  for (const field of draftTextFields) {
    if (typeof raw[field] !== "string") errors[field] = "Enter text for this field.";
    else {
      data[field] = raw[field];
      if (raw[field].length > limits[field]) errors[field] = `Use ${limits[field]} characters or fewer.`;
    }
  }
  if (typeof raw.category_id !== "string" || raw.category_id && !isUuid(raw.category_id)) errors.category_id = "Choose a valid category.";
  else data.category_id = raw.category_id;
  if (typeof raw.project_year !== "string" || raw.project_year && !/^\d{4}$/.test(raw.project_year)) errors.project_year = "Enter a valid four-digit year.";
  else {
    data.project_year = raw.project_year;
    if (data.project_year && (Number(data.project_year) < 2000 || Number(data.project_year) > new Date().getFullYear())) {
      errors.project_year = `Use a year from 2000 to ${new Date().getFullYear()}.`;
    }
  }
  if (!Array.isArray(raw.tags) || raw.tags.length > 5 || raw.tags.some(tag => typeof tag !== "string" || !tag.trim() || tag.length > 40)) {
    errors.tags = "Use up to five tags, each 1–40 characters.";
  } else data.tags = raw.tags.map(tag => (tag as string).trim());
  return { data: Object.keys(errors).length ? null : data, errors };
}

export function submissionErrors(draft: ProjectDraft, activeCategoryIds: ReadonlySet<string>): DraftErrors {
  const errors: DraftErrors = {};
  if (draft.title.trim().length < 8 || draft.title.trim().length > 120) errors.title = "Title must be 8–120 characters.";
  if (!activeCategoryIds.has(draft.category_id)) errors.category_id = "Choose an active category.";
  if (!draft.project_year || Number(draft.project_year) < 2000 || Number(draft.project_year) > new Date().getFullYear()) errors.project_year = "Enter a valid completion year.";
  if (draft.summary.trim().length < 50 || draft.summary.trim().length > 600) errors.summary = "Summary must be 50–600 characters.";
  for (const field of ["problem_statement", "objectives", "methodology", "results", "conclusion"] as const) {
    if (draft[field].trim().length < 20) errors[field] = "Write at least 20 meaningful characters in this research section.";
  }
  return errors;
}
