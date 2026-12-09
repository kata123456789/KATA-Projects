import type { PublicProjectDetail } from "../../lib/data/public";

/** Development/test fixtures only. They are never queried as archive records. */
const approved: PublicProjectDetail = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "solar-charging-preview",
  title: "Solar-powered mobile phone charger",
  summary: "An illustrative student project exploring how a small solar panel, charge controller and battery could provide a portable way to charge a phone during power interruptions.",
  category: { slug: "engineering", name: "Energy & Sustainability" },
  projectYear: 2026,
  authorByline: "Student researcher",
  publishedAt: "2026-10-01T00:00:00.000Z",
  cover: { id: "22222222-2222-4222-8222-222222222222", url: "/dev/solar-preview.jpg", type: "image", mimeType: "image/jpeg", alt: "Solar panels under a blue sky", isCover: true },
  sections: {
    problemStatement: "Frequent power interruptions can make it difficult to keep a mobile phone charged. The prototype asks whether a compact solar panel can store enough energy for basic phone charging.",
    objectives: "Compare the panel's output in direct sun and cloud cover. Check whether the battery and controller provide a stable charging output.",
    methodology: "Connect the panel to a charge controller and rechargeable battery. Measure voltage and current at the panel and USB output, then repeat readings under different light conditions.",
    results: "This preview uses illustrative text only. A published project would show the student's approved observations and measurements here.",
    conclusion: "This preview uses illustrative text only. A published project would describe what the student learned from the measured results.",
    references: "Development preview references would appear here if supplied by the student.",
  },
  tags: [],
  media: [
    { id: "22222222-2222-4222-8222-222222222222", url: "/dev/solar-preview.jpg", type: "image", mimeType: "image/jpeg", alt: "Solar panels under a blue sky", isCover: true },
    { id: "33333333-3333-4333-8333-333333333333", url: "/dev/project-cover.svg", type: "image", mimeType: "image/svg+xml", alt: "Illustrative project image", isCover: false },
    { id: "44444444-4444-4444-8444-444444444444", url: "/api/media/44444444-4444-4444-8444-444444444444", type: "report_pdf", mimeType: "application/pdf", alt: null, isCover: false },
  ],
};

export function projectDetailFixture(variant: "approved" | "no-photo" | "minimal" = "approved"): PublicProjectDetail {
  if (variant === "no-photo") return { ...approved, cover: null, authorByline: null, media: [], sections: { ...approved.sections, references: null } };
  if (variant === "minimal") return { ...approved, media: [approved.media[0]], sections: { ...approved.sections, references: null } };
  return approved;
}
