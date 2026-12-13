import { beforeEach, describe, expect, it, vi } from "vitest";
import sharp from "sharp";

vi.mock("server-only", () => ({}));

type FakeCommand = { exitCode: number; stdout: () => Promise<string> };
const sandboxState = vi.hoisted(() => ({
  forkError: null as Error | null,
  commands: {} as Record<string, { exitCode: number; stdout?: string }>,
  files: {} as Record<string, Buffer>,
  forkParams: null as unknown,
  stopped: 0,
  deleted: 0,
}));

vi.mock("@vercel/sandbox", () => ({
  Sandbox: {
    fork: vi.fn(async (params: unknown) => {
      sandboxState.forkParams = params;
      if (sandboxState.forkError) throw sandboxState.forkError;
      return {
        writeFiles: vi.fn(async () => undefined),
        mkDir: vi.fn(async () => undefined),
        runCommand: vi.fn(async ({ cmd }: { cmd: string }): Promise<FakeCommand> => {
          const result = sandboxState.commands[cmd] ?? { exitCode: 127 };
          return { exitCode: result.exitCode, stdout: async () => result.stdout ?? "" };
        }),
        readFileToBuffer: vi.fn(async ({ path }: { path: string }) => sandboxState.files[path] ?? null),
        stop: vi.fn(async () => { sandboxState.stopped += 1; }),
        delete: vi.fn(async () => { sandboxState.deleted += 1; }),
      };
    }),
  },
}));

import { assemblePdfFromJpegs } from "@/lib/media/pdf-assemble";
import { orderedPageFiles, parsePageCount, rebuildPdf, rebuildPdfFromPages, renderPdfPagesInSandbox } from "@/lib/media/pdf-rebuild";
import { MediaValidationError } from "@/lib/media/errors";

const page = (width = 120, height = 170, format: "jpeg" | "png" = "jpeg") =>
  sharp({ create: { width, height, channels: 3, background: { r: 240, g: 240, b: 240 } } })[format]().toBuffer();

function objectOffsets(pdf: Buffer): { offsets: number[]; xref: number } {
  const text = pdf.toString("latin1");
  const xref = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(text)?.[1]);
  const table = text.slice(xref).split("\n");
  const count = Number(table[1].split(" ")[1]);
  return { offsets: table.slice(3, 2 + count).map(line => Number(line.slice(0, 10))), xref };
}

describe("PDF assembly", () => {
  it("writes a valid cross-reference table and one image per page", async () => {
    const pdf = assemblePdfFromJpegs([
      { jpeg: await page(), width: 120, height: 170 },
      { jpeg: await page(170, 120), width: 170, height: 120 },
    ]);
    const text = pdf.toString("latin1");
    expect(text.startsWith("%PDF-1.4\n")).toBe(true);
    expect(text).toContain("/Count 2");
    const { offsets, xref } = objectOffsets(pdf);
    expect(text.slice(xref, xref + 4)).toBe("xref");
    expect(offsets).toHaveLength(8);
    offsets.forEach((offset, index) => expect(text.slice(offset).startsWith(`${index + 1} 0 obj`)).toBe(true));
    expect(text.match(/\/Subtype \/Image/g)).toHaveLength(2);
    expect(text).toContain("/MediaBox [0 0 60 85]");
  });

  it("contains no active PDF features", async () => {
    const text = assemblePdfFromJpegs([{ jpeg: await page(), width: 120, height: 170 }]).toString("latin1");
    expect(text).not.toMatch(/\/(JavaScript|JS|AA|OpenAction|Launch|EmbeddedFile|RichMedia|XFA|AcroForm|Encrypt|URI|Annots)\b/);
  });

  it("refuses empty documents and bad dimensions", () => {
    expect(() => assemblePdfFromJpegs([])).toThrow();
    expect(() => assemblePdfFromJpegs([{ jpeg: Buffer.from("x"), width: 0, height: 10 }])).toThrow();
  });
});

describe("page image normalization", () => {
  it("re-encodes sandbox output into RGB JPEG pages", async () => {
    const grey = await sharp({ create: { width: 100, height: 140, channels: 3, background: "#808080" } }).toColourspace("b-w").jpeg().toBuffer();
    expect((await sharp(grey).metadata()).channels).toBe(1);
    const pdf = await rebuildPdfFromPages([await page(), grey]);
    expect(pdf.toString("latin1")).toContain("/Count 2");
  });

  it("rejects non-JPEG or oversized page images from the sandbox", async () => {
    await expect(rebuildPdfFromPages([await page(120, 170, "png")])).rejects.toBeInstanceOf(MediaValidationError);
    await expect(rebuildPdfFromPages([await page(1800, 2600)])).rejects.toBeInstanceOf(MediaValidationError);
    await expect(rebuildPdfFromPages([Buffer.from("not an image")])).rejects.toBeInstanceOf(MediaValidationError);
  });
});

describe("sandbox output parsing", () => {
  it("reads the page count from pdfinfo", () => {
    expect(parsePageCount("Producer:       x\nPages:          12\nEncrypted:      no\n")).toBe(12);
    expect(parsePageCount("Pages: twelve")).toBeNull();
  });

  it("accepts only pdftoppm file names, in numeric order", () => {
    expect(orderedPageFiles("page-10.jpg\npage-2.jpg\npage-1.jpg\n")).toEqual(["page-1.jpg", "page-2.jpg", "page-10.jpg"]);
    expect(() => orderedPageFiles("page-1.jpg\n../../etc/passwd\n")).toThrow(MediaValidationError);
  });
});

describe("sandboxed rendering", () => {
  beforeEach(() => {
    Object.assign(sandboxState, { forkError: null, commands: {}, files: {}, forkParams: null, stopped: 0, deleted: 0 });
  });

  it("renders in a network-denied, non-persistent fork and always cleans it up", async () => {
    const jpeg = await page();
    sandboxState.commands = {
      pdfinfo: { exitCode: 0, stdout: "Pages:          2\n" },
      pdftoppm: { exitCode: 0 },
      ls: { exitCode: 0, stdout: "page-2.jpg\npage-1.jpg\n" },
    };
    sandboxState.files = { "/vercel/sandbox/pages/page-1.jpg": jpeg, "/vercel/sandbox/pages/page-2.jpg": jpeg };
    const pdf = await rebuildPdf(Buffer.from("%PDF-1.7\n%%EOF"));
    expect(pdf.toString("latin1")).toContain("/Count 2");
    expect(sandboxState.forkParams).toMatchObject({ sourceSandbox: "zsa-pdf-renderer", persistent: false, networkPolicy: "deny-all" });
    expect(sandboxState.stopped).toBe(1);
    expect(sandboxState.deleted).toBe(1);
  });

  it("rejects documents over the page limit", async () => {
    sandboxState.commands = { pdfinfo: { exitCode: 0, stdout: "Pages:          51\n" } };
    await expect(renderPdfPagesInSandbox(Buffer.from("x"))).rejects.toMatchObject({ status: 400, message: expect.stringMatching(/at most 50 pages/) });
    expect(sandboxState.deleted).toBe(1);
  });

  it("reports unreadable PDFs as a student error", async () => {
    sandboxState.commands = { pdfinfo: { exitCode: 1 } };
    await expect(renderPdfPagesInSandbox(Buffer.from("x"))).rejects.toMatchObject({ status: 400, message: expect.stringMatching(/could not be read/) });
  });

  it("reports a missing renderer or sandbox outage as temporarily unavailable", async () => {
    sandboxState.forkError = new Error("not_found");
    await expect(renderPdfPagesInSandbox(Buffer.from("x"))).rejects.toMatchObject({ status: 503 });
    sandboxState.forkError = null;
    sandboxState.commands = {};
    await expect(renderPdfPagesInSandbox(Buffer.from("x"))).rejects.toMatchObject({ status: 503 });
  });
});
