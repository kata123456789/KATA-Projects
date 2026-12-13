// PDF report uploads are off unless the deployment sets PDF_UPLOADS_ENABLED=true.
// Owner decision (13 December 2026): keep them off for launch. Turning them on
// also needs the renderer sandbox from scripts/setup-pdf-renderer.mjs.
// Read on the server only; the editor receives the result as a prop.
export function pdfUploadsEnabled(): boolean {
  return process.env.PDF_UPLOADS_ENABLED === "true";
}

export const PDF_MAX_PAGES = 50;
