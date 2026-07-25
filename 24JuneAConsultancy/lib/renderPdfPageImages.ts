// lib/renderPdfPageImages.ts
"use client";

export type PdfPageImage = {
  pageNumber: number;
  mimeType: string;
  dataBase64: string;
};

// Renders each page of a PDF to a PNG image (base64, no data: prefix).
// Used for scanned/no-text-layer PDFs: OCR-ing one page at a time avoids the
// model prematurely stopping partway through a long multi-page transcription.
export async function renderPdfPageImages(file: File): Promise<PdfPageImage[]> {
  const pdfjsLib = await import("pdfjs-dist");

  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({
    data: arrayBuffer,
    useSystemFonts: true,
  }).promise;

  const images: PdfPageImage[] = [];
  const scale = 2; // legible for OCR without producing huge payloads

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");

    await page.render({ canvas, canvasContext: ctx, viewport }).promise;

    const dataUrl = canvas.toDataURL("image/png");
    const commaIdx = dataUrl.indexOf(",");

    images.push({
      pageNumber: pageNum,
      mimeType: "image/png",
      dataBase64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
    });
  }

  return images;
}
