// lib/extractPdfText.ts
"use client";

export type ExtractPdfTextResult = {
  fullText: string;
  pages: string[];
  totalPages: number;
};

function normalizePageText(text: string) {
  return text
    .replace(/[ \t]+/g, " ")
    .replace(/\u0000/g, "")
    .replace(/\s+\n/g, "\n")
    .replace(/\n\s+/g, "\n")
    .trim();
}

export async function extractPdfText(
  file: File
): Promise<ExtractPdfTextResult> {
  if (!file) {
    throw new Error("No file provided");
  }

  if (file.type !== "application/pdf") {
    throw new Error("Only PDF files are supported");
  }

  const pdfjsLib = await import("pdfjs-dist");

  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const arrayBuffer = await file.arrayBuffer();

  const loadingTask = pdfjsLib.getDocument({
    data: arrayBuffer,
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  const pages: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    const pageText = textContent.items
      .map((item: unknown) => {
        if (
          item &&
          typeof item === "object" &&
          "str" in item &&
          typeof (item as { str: unknown }).str === "string"
        ) {
          return (item as { str: string }).str;
        }
        return "";
      })
      .join(" ");

    pages.push(normalizePageText(pageText));
  }

  const fullText = pages
    .map((pageText, index) => `[Page ${index + 1}]\n${pageText}`)
    .join("\n\n");

  return {
    fullText,
    pages,
    totalPages: pdf.numPages,
  };
}