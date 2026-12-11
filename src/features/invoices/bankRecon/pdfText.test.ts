import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  options: { workerSrc: "" },
  getDocument: vi.fn(),
  createObjectURL: vi.fn((_blob: Blob) => "blob:statement-reader"),
}));
vi.mock("pdfjs-dist", () => ({ GlobalWorkerOptions: mocks.options, getDocument: mocks.getDocument }));
vi.mock("pdfjs-dist/build/pdf.worker.min.mjs?raw", () => ({ default: "// Installed worker source" }));
import { pdfToLines } from "./pdfText";

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("URL", { createObjectURL: mocks.createObjectURL });
});

describe("statement PDF reader", () => {
  it("loads a JavaScript blob worker and releases the document after extracting visual lines", async () => {
    const destroy = vi.fn();
    mocks.getDocument.mockReturnValue({ promise: Promise.resolve({
      numPages: 1, destroy,
      getPage: async () => ({ getTextContent: async () => ({ items: [
        { str: "Credit", transform: [1, 0, 0, 1, 100, 700] },
        { str: "02 Nov", transform: [1, 0, 0, 1, 10, 701] },
        { str: "Next line", transform: [1, 0, 0, 1, 10, 680] },
      ] }) }),
    }) });
    const file = { arrayBuffer: async () => new ArrayBuffer(1) } as File;
    await expect(pdfToLines(file)).resolves.toEqual(["02 Nov Credit", "Next line"]);
    expect(mocks.options.workerSrc).toBe("blob:statement-reader");
    expect(mocks.createObjectURL.mock.calls[0][0].type).toBe("application/javascript");
    expect(destroy).toHaveBeenCalledOnce();
  });

  it("releases the document if reading a page fails, preserving the upload error", async () => {
    const destroy = vi.fn();
    mocks.getDocument.mockReturnValue({ promise: Promise.resolve({
      numPages: 1, destroy, getPage: async () => { throw new Error("Page unreadable"); },
    }) });
    await expect(pdfToLines({ arrayBuffer: async () => new ArrayBuffer(1) } as File)).rejects.toThrow("Page unreadable");
    expect(destroy).toHaveBeenCalledOnce();
  });
});