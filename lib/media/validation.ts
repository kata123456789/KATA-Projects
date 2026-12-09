import sharp from "sharp";

export type ValidatedMedia = {
  bytes: Buffer;
  mediaType: "image" | "report_pdf";
  mimeType: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
  extension: "jpg" | "png" | "webp" | "pdf";
  originalFilename: string;
  validationStatus: "accepted" | "pending";
};

export class MediaValidationError extends Error {
  constructor(message: string, public readonly status = 400) { super(message); }
}

const IMAGE_LIMIT = 5 * 1024 * 1024;
const PDF_LIMIT = 15 * 1024 * 1024;
const formats = {
  ".jpg": { mime: "image/jpeg", extension: "jpg", format: "jpeg" },
  ".jpeg": { mime: "image/jpeg", extension: "jpg", format: "jpeg" },
  ".png": { mime: "image/png", extension: "png", format: "png" },
  ".webp": { mime: "image/webp", extension: "webp", format: "webp" },
  ".pdf": { mime: "application/pdf", extension: "pdf", format: "pdf" },
} as const;

function hasSignature(bytes: Buffer, format: string): boolean {
  if (format === "jpeg") return bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff && bytes.subarray(-2).equals(Buffer.from([0xff, 0xd9]));
  if (format === "png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (format === "webp") return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  return bytes.toString("ascii", 0, 5) === "%PDF-" && bytes.toString("latin1", Math.max(0, bytes.length - 1024)).includes("%%EOF");
}

export async function validateMediaFile(file: File): Promise<ValidatedMedia> {
  const name = file.name.split(/[\\/]/).at(-1)?.replace(/[\x00-\x1f\x7f]/g, "").trim() ?? "";
  const extension = name.slice(name.lastIndexOf(".")).toLowerCase() as keyof typeof formats;
  const expected = formats[extension];
  if (!expected || file.type !== expected.mime) throw new MediaValidationError("Only JPEG, PNG, WebP images or PDF reports are allowed.");
  const limit = expected.format === "pdf" ? PDF_LIMIT : IMAGE_LIMIT;
  if (file.size < 1 || file.size > limit) throw new MediaValidationError("File exceeds the allowed size or is empty.", 413);
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length !== file.size || !hasSignature(bytes, expected.format)) {
    throw new MediaValidationError("The file content does not match its declared type.");
  }
  if (expected.format === "pdf") {
    // This is a conservative format screen, not a malware scan or full parser.
    const text = bytes.toString("latin1");
    if (/\/(JavaScript|JS|AA|OpenAction|Launch|EmbeddedFile|RichMedia|XFA|AcroForm|Encrypt)\b/i.test(text)) {
      throw new MediaValidationError("PDF contains unsupported active or encrypted content.");
    }
    return { bytes, mediaType: "report_pdf", mimeType: "application/pdf", extension: "pdf", originalFilename: name, validationStatus: "pending" };
  }
  try {
    const pipeline = sharp(bytes, { limitInputPixels: 50_000_000, failOn: "error" });
    const metadata = await pipeline.metadata();
    if (metadata.format !== expected.format || metadata.pages && metadata.pages > 1) {
      throw new MediaValidationError("The image format does not match its declared type.");
    }
    // Re-encoding without withMetadata strips EXIF, GPS and ancillary metadata.
    const normalized = expected.format === "jpeg"
      ? await pipeline.rotate().jpeg({ quality: 85 }).toBuffer()
      : expected.format === "png"
        ? await pipeline.rotate().png().toBuffer()
        : await pipeline.rotate().webp({ quality: 85 }).toBuffer();
    if (normalized.length > IMAGE_LIMIT) throw new MediaValidationError("Processed image exceeds 5 MB.", 413);
    return {
      bytes: normalized, mediaType: "image", mimeType: expected.mime,
      extension: expected.extension, originalFilename: name, validationStatus: "accepted",
    };
  } catch (error) {
    if (error instanceof MediaValidationError) throw error;
    throw new MediaValidationError("Image could not be decoded safely.");
  }
}
