import * as pdfjs from "pdfjs-dist";
import workerSource from "pdfjs-dist/build/pdf.worker.min.mjs?raw";

// Keep the installed API and worker versions together. A blob avoids a separate
// .mjs request that an SPA host can rewrite to HTML. Reuse it for this page's life.
let workerUrl: string | undefined;
function configureWorker() {
  workerUrl ??= URL.createObjectURL(new Blob([workerSource], { type: "application/javascript" }));
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
}

/** Extracts visual text lines from a PDF by grouping text items on the same baseline. */
export async function pdfToLines(file: File): Promise<string[]> {
  configureWorker();
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const lines: string[] = [];
  try {
    for (let p = 1; p <= doc.numPages; p++) {
      const content = await (await doc.getPage(p)).getTextContent();
      const rows = new Map<number, { x: number; s: string }[]>();
      for (const it of content.items as any[]) {
        if (!it.str?.trim()) continue;
        const y = Math.round(it.transform[5]);
        const key = [...rows.keys()].find((k) => Math.abs(k - y) <= 2) ?? y;
        if (!rows.has(key)) rows.set(key, []);
        rows.get(key)!.push({ x: it.transform[4], s: it.str });
      }
      [...rows.entries()].sort((a, b) => b[0] - a[0]).forEach(([, items]) => {
        lines.push(items.sort((a, b) => a.x - b.x).map((i) => i.s.trim()).join(" "));
      });
    }
    return lines;
  } finally {
    await doc.destroy();
  }
}
