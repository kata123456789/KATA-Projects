import "server-only";
import { Sandbox } from "@vercel/sandbox";
import sharp from "sharp";
import { MediaValidationError } from "./errors";
import { assemblePdfFromJpegs, type PdfPageImage } from "./pdf-assemble";
import { PDF_MAX_PAGES } from "./pdf-config";

// Content disarm and reconstruction for PDF reports.
//
// 1. An uploaded PDF is parsed only inside a throwaway Vercel Sandbox microVM,
//    forked from the prepared renderer (scripts/setup-pdf-renderer.mjs) with
//    networking denied. Poppler renders each page to a JPEG there.
// 2. The app treats those JPEGs as untrusted: Sharp decodes and re-encodes each
//    one, exactly as for student image uploads.
// 3. The app writes a new PDF that contains only those page images.
//
// Nothing from the original file reaches storage, so scripts, actions, forms,
// links, attachments and fonts cannot survive. Text in the result is not
// selectable or searchable.

const WORK_DIR = "/vercel/sandbox";
const INPUT_PATH = `${WORK_DIR}/input.pdf`;
const OUTPUT_DIR = `${WORK_DIR}/pages`;
/** Longest side of each rendered page in pixels (about 144 DPI on A4). */
const PAGE_LONG_SIDE = 1700;
const MAX_PAGE_JPEG_BYTES = 4 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 15 * 1024 * 1024;
const OUTPUT_QUALITIES = [80, 65, 50];
const INFO_TIMEOUT_MS = 20_000;
const RENDER_TIMEOUT_MS = 120_000;
const SANDBOX_TIMEOUT_MS = 4 * 60_000;

const unavailable = () => new MediaValidationError("PDF processing is temporarily unavailable. Please try again later.", 503);
const unreadable = () => new MediaValidationError("This PDF could not be read. Export it again from your word processor and retry.");

function rendererName(): string {
  return process.env.PDF_RENDERER_SANDBOX || "zsa-pdf-renderer";
}

export function parsePageCount(pdfinfoOutput: string): number | null {
  const match = /^Pages:\s+(\d+)\s*$/m.exec(pdfinfoOutput);
  return match ? Number(match[1]) : null;
}

/** Accepts only pdftoppm's own output names, in page order. */
export function orderedPageFiles(listing: string): string[] {
  const names = listing.split("\n").map(line => line.trim()).filter(Boolean);
  if (names.some(name => !/^page-\d{1,3}\.jpg$/.test(name))) throw unreadable();
  return names.sort((a, b) => Number(a.slice(5, -4)) - Number(b.slice(5, -4)));
}

/** Runs the untrusted parse in an isolated sandbox and returns raw page JPEGs. */
export async function renderPdfPagesInSandbox(pdf: Buffer): Promise<Buffer[]> {
  let sandbox: Sandbox | null = null;
  try {
    try {
      sandbox = await Sandbox.fork({
        sourceSandbox: rendererName(),
        persistent: false,
        networkPolicy: "deny-all",
        timeout: SANDBOX_TIMEOUT_MS,
        resources: { vcpus: 2 },
      });
      await sandbox.writeFiles([{ path: INPUT_PATH, content: pdf }]);
      await sandbox.mkDir(OUTPUT_DIR);
    } catch {
      throw unavailable();
    }

    const info = await sandbox.runCommand({ cmd: "pdfinfo", args: [INPUT_PATH], timeoutMs: INFO_TIMEOUT_MS });
    if (info.exitCode === 127) throw unavailable();
    const pages = info.exitCode === 0 ? parsePageCount(await info.stdout()) : null;
    if (!pages || pages < 1) throw unreadable();
    if (pages > PDF_MAX_PAGES) {
      throw new MediaValidationError(`PDF reports can have at most ${PDF_MAX_PAGES} pages. This one has ${pages}.`);
    }

    const render = await sandbox.runCommand({
      cmd: "pdftoppm",
      args: ["-jpeg", "-jpegopt", "quality=90", "-scale-to", String(PAGE_LONG_SIDE), "-f", "1", "-l", String(PDF_MAX_PAGES), INPUT_PATH, `${OUTPUT_DIR}/page`],
      timeoutMs: RENDER_TIMEOUT_MS,
    });
    if (render.exitCode !== 0) throw unreadable();

    const listing = await sandbox.runCommand({ cmd: "ls", args: ["-1", OUTPUT_DIR], timeoutMs: INFO_TIMEOUT_MS });
    if (listing.exitCode !== 0) throw unreadable();
    const files = orderedPageFiles(await listing.stdout());
    if (files.length < 1 || files.length > PDF_MAX_PAGES) throw unreadable();

    const images: Buffer[] = [];
    for (const name of files) {
      const bytes = await sandbox.readFileToBuffer({ path: `${OUTPUT_DIR}/${name}` });
      if (!bytes || bytes.length < 1 || bytes.length > MAX_PAGE_JPEG_BYTES) throw unreadable();
      images.push(bytes);
    }
    return images;
  } catch (error) {
    if (error instanceof MediaValidationError) throw error;
    throw unavailable();
  } finally {
    if (sandbox) {
      const used = sandbox;
      // Best effort: a fork that fails to stop still expires at its timeout.
      await used.stop().catch(() => undefined);
      await used.delete().catch(() => undefined);
    }
  }
}

/** Decodes untrusted page JPEGs and re-encodes them as clean RGB JPEGs. */
export async function normalizePageImages(raw: Buffer[], quality: number): Promise<PdfPageImage[]> {
  const pages: PdfPageImage[] = [];
  for (const bytes of raw) {
    try {
      const input = sharp(bytes, { limitInputPixels: (PAGE_LONG_SIDE + 8) ** 2, failOn: "error" });
      const metadata = await input.metadata();
      if (metadata.format !== "jpeg" || !metadata.width || !metadata.height
        || Math.max(metadata.width, metadata.height) > PAGE_LONG_SIDE + 8) throw unreadable();
      const { data, info } = await input.toColourspace("srgb").removeAlpha()
        .jpeg({ quality, progressive: false, chromaSubsampling: "4:2:0" })
        .toBuffer({ resolveWithObject: true });
      if (info.channels !== 3) throw unreadable();
      pages.push({ jpeg: data, width: info.width, height: info.height });
    } catch (error) {
      if (error instanceof MediaValidationError) throw error;
      throw unreadable();
    }
  }
  return pages;
}

export async function rebuildPdfFromPages(raw: Buffer[]): Promise<Buffer> {
  for (const quality of OUTPUT_QUALITIES) {
    const rebuilt = assemblePdfFromJpegs(await normalizePageImages(raw, quality));
    if (rebuilt.length <= MAX_OUTPUT_BYTES) return rebuilt;
  }
  throw new MediaValidationError("This PDF is still larger than 15 MB after safety processing. Reduce the number of pages or large photos and retry.", 413);
}

export async function rebuildPdf(pdf: Buffer): Promise<Buffer> {
  return rebuildPdfFromPages(await renderPdfPagesInSandbox(pdf));
}
