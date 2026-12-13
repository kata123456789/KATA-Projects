// Builds a new, minimal PDF from JPEG page images. Its only objects are a
// catalog, a page tree, and one page, content stream and image per page, so it
// can carry no scripts, actions, forms, links, attachments or fonts.

export type PdfPageImage = {
  /** Baseline RGB JPEG bytes (DCTDecode). */
  jpeg: Buffer;
  width: number;
  height: number;
};

/** Images are placed at this density, so the page size follows the pixel size. */
export const PDF_PAGE_IMAGE_DPI = 144;

const points = (pixels: number) => Math.round((pixels * 72 / PDF_PAGE_IMAGE_DPI) * 100) / 100;

export function assemblePdfFromJpegs(pages: PdfPageImage[]): Buffer {
  if (pages.length < 1) throw new Error("A PDF needs at least one page.");
  const parts: Buffer[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (chunk: string | Buffer) => {
    const buffer = typeof chunk === "string" ? Buffer.from(chunk, "latin1") : chunk;
    parts.push(buffer);
    length += buffer.length;
  };
  const object = (id: number, body: (string | Buffer)[]) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    body.forEach(push);
    push("\nendobj\n");
  };

  // Header with a binary comment line so transfer tools treat the file as binary.
  push("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");
  const pageIds = pages.map((_, index) => 3 + index * 3);
  object(1, ["<< /Type /Catalog /Pages 2 0 R >>"]);
  object(2, [`<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`]);
  pages.forEach((page, index) => {
    if (!Number.isInteger(page.width) || !Number.isInteger(page.height) || page.width < 1 || page.height < 1) {
      throw new Error("Invalid page image dimensions.");
    }
    const pageId = pageIds[index];
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const w = points(page.width);
    const h = points(page.height);
    const content = `q\n${w} 0 0 ${h} 0 0 cm\n/Im0 Do\nQ\n`;
    object(pageId, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`]);
    object(contentId, [`<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n`, content, "\nendstream"]);
    object(imageId, [
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`,
      page.jpeg,
      "\nendstream",
    ]);
  });

  const objectCount = 3 + pages.length * 3;
  const xrefOffset = length;
  push(`xref\n0 ${objectCount}\n0000000000 65535 f \n`);
  for (let id = 1; id < objectCount; id += 1) push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${objectCount} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);
  return Buffer.concat(parts, length);
}
