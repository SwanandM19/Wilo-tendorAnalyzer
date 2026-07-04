// // app/api/summary/route.ts
// import { NextResponse } from "next/server";
// import { GoogleGenAI } from "@google/genai";

// const ai = new GoogleGenAI({
//   apiKey: process.env.GEMINI_API_KEY!,
// });

// export async function POST(req: Request) {
//   try {
//     const { pdfText } = await req.json();

//     if (!pdfText || typeof pdfText !== "string") {
//       return NextResponse.json(
//         { error: "Missing pdfText" },
//         { status: 400 }
//       );
//     }

//     const cleanedText = pdfText.trim();

//     if (!cleanedText) {
//       return NextResponse.json(
//         { error: "Empty PDF text" },
//         { status: 400 }
//       );
//     }

//     const prompt = `
// You are writing a clear executive summary for a client who wants a natural, human-sounding explanation of a PDF document.

// Your job:
// - Write in simple professional English
// - Sound natural and human, not robotic or AI-generated
// - Keep the tone polished, calm, and business-friendly
// - Prefer short paragraphs over bullet points
// - Avoid repeating the same point
// - Do not list too many standards, codes, or technical details unless they are important
// - Focus only on the key purpose, main systems, and major observations
// - Mention missing information only if it is genuinely important
// - Do not use headings like "Overview", "Key Details", or "Final Notes"
// - Do not say "this document outlines" in every paragraph
// - Make it feel like a real consultant or engineer wrote it

// Output format:
// - 3 to 5 short paragraphs
// - Plain text only
// - No markdown headings
// - No bullet list unless absolutely necessary

// PDF TEXT:
// ${cleanedText}
// `;

//     const response = await ai.models.generateContent({
//       model: "gemini-2.5-flash",
//       contents: prompt,
//     });

//     const summary = response.text?.trim();

//     if (!summary) {
//       return NextResponse.json(
//         { error: "No summary generated" },
//         { status: 500 }
//       );
//     }

//     return NextResponse.json({ summary });
//   } catch (error) {
//     console.error("Summary generation error:", error);
//     return NextResponse.json(
//       { error: "Failed to generate summary" },
//       { status: 500 }
//     );
//   }
// }

// // app/api/summary/route.ts
// import { NextResponse } from "next/server";
// import { GoogleGenAI } from "@google/genai";

// const ai = new GoogleGenAI({
//   apiKey: process.env.GEMINI_API_KEY!,
// });

// function sleep(ms: number) {
//   return new Promise((resolve) => setTimeout(resolve, ms));
// }

// async function generateWithRetry(prompt: string) {
// //   const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
// const models = ["gemini-2.5-flash"];
//   let lastError: unknown;

//   for (const model of models) {
//     for (let attempt = 0; attempt < 3; attempt++) {
//       try {
//         const response = await ai.models.generateContent({
//           model,
//           contents: prompt,
//         });

//         const text = response.text?.trim();
//         if (text) return text;

//         throw new Error("Empty summary response");
//       } catch (error: any) {
//         lastError = error;
//         const status = error?.status;

//         if (status === 503 && attempt < 2) {
//           await sleep(1000 * Math.pow(2, attempt));
//           continue;
//         }

//         if (status !== 503) {
//           break;
//         }
//       }
//     }
//   }

//   throw lastError;
// }

// export async function POST(req: Request) {
//   try {
//     const { pdfText } = await req.json();

//     if (!pdfText || typeof pdfText !== "string") {
//       return NextResponse.json(
//         { error: "Missing pdfText" },
//         { status: 400 }
//       );
//     }

//     const cleanedText = pdfText.trim();

//     if (!cleanedText) {
//       return NextResponse.json(
//         { error: "Empty PDF text" },
//         { status: 400 }
//       );
//     }

//     const prompt = `
// You are writing a clear executive summary for a client who wants a natural, human-sounding explanation of a PDF document.

// Your job:
// - Write in simple professional English
// - Sound natural and human, not robotic or AI-generated
// - Keep the tone polished, calm, and business-friendly
// - Prefer short paragraphs over bullet points
// - Avoid repeating the same point
// - Do not list too many standards, codes, or technical details unless they are important
// - Focus only on the key purpose, main systems, and major observations
// - Mention missing information only if it is genuinely important
// - Do not use headings like "Overview", "Key Details", or "Final Notes"
// - Make it feel like a real consultant or engineer wrote it

// Output format:
// - 3 to 5 short paragraphs
// - Plain text only
// - No markdown headings
// - No bullet list unless absolutely necessary

// PDF TEXT:
// ${cleanedText}
// `;

//     const summary = await generateWithRetry(prompt);

//     return NextResponse.json({ summary });
//   } catch (error: any) {
//     console.error("Summary generation error:", error);

//     if (error?.status === 503) {
//       return NextResponse.json(
//         {
//           error:
//             "Summary service is temporarily busy. Please try again in a few seconds.",
//         },
//         { status: 503 }
//       );
//     }

//     return NextResponse.json(
//       { error: "Failed to generate summary" },
//       { status: 500 }
//     );
//   }
// }

// app/api/summary/route.ts
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
const ai = new GoogleGenAI({ apiKey });

// ─── Types ────────────────────────────────────────────────────────────────────

type SummaryFile = {
  fileName: string;
  fileText: string;
};

type SummaryResponse = {
  unifiedSummary: string;
  fileSummaries: {
    fileName: string;
    summary: string;
  }[];
  totalCallsMade: number;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function cleanText(text: string, limit = 40000): string {
  return text.replace(/\s+/g, " ").trim().slice(0, limit);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function summarizeOneFile(
  fileName: string,
  fileText: string,
  retries = 4
): Promise<string> {
  const prompt = `
You are summarizing a tender / pump specification document for a pump manufacturer's sales team.

Document name: ${fileName}

Your job:
- Read this document carefully
- Write a concise but complete summary (8–12 sentences)
- Cover: project name, location, client/end user, pump types mentioned, key technical requirements, fluid handled, special conditions, standards referenced, commercial terms if any
- Use clear professional English
- Do NOT use bullet points — write in paragraphs
- Do NOT invent information not present in the document

Document Text:
${fileText}
`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });
      const text = response.text?.trim();
      if (!text) throw new Error("Empty response");
      return text;
    } catch (err) {
      console.error(`Summary failed for ${fileName} (attempt ${attempt + 1}):`, err);
      if (attempt < retries) {
        const waitMs = 3000 * (attempt + 1);
        console.log(`  Retrying in ${waitMs / 1000}s...`);
        await sleep(waitMs);
      }
    }
  }

  return `Summary could not be generated for ${fileName} due to model unavailability.`;
}

async function generateUnifiedSummary(
  fileSummaries: { fileName: string; summary: string }[],
  retries = 4
): Promise<string> {
  const combinedSummaries = fileSummaries
    .map((f, i) => `Document ${i + 1}: ${f.fileName}\n${f.summary}`)
    .join("\n\n---\n\n");

  const prompt = `
You are creating a unified tender summary for a pump manufacturer's sales team.

You have been given individual summaries of ${fileSummaries.length} documents that are part of the same tender package.

Your job:
- Read all document summaries carefully
- Write ONE unified comprehensive summary of the entire tender (12–18 sentences)
- Cover: overall project scope, client/end user, project location, all pump types and systems, key technical requirements, materials, standards, inspection requirements, commercial terms
- Resolve any overlapping or complementary information across documents
- Use clear professional English in paragraphs
- Do NOT use bullet points
- Do NOT repeat information unnecessarily

Individual Document Summaries:
${combinedSummaries}
`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });
      const text = response.text?.trim();
      if (!text) throw new Error("Empty response");
      return text;
    } catch (err) {
      console.error(`Unified summary failed (attempt ${attempt + 1}):`, err);
      if (attempt < retries) {
        const waitMs = 3000 * (attempt + 1);
        console.log(`  Retrying in ${waitMs / 1000}s...`);
        await sleep(waitMs);
      }
    }
  }

  return "Unified summary could not be generated due to model unavailability.";
}

// ─── POST Handler ─────────────────────────────────────────────────────────────

export async function POST(req: Request) {
  try {
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    // Support both old single-file format and new multi-file format
    // Old: { pdfText: string }
    // New: { files: [ { fileName, fileText } ] }

    let files: SummaryFile[] = [];

    if (body.files && Array.isArray(body.files)) {
      if ((body.files as SummaryFile[]).length === 0) {
        return NextResponse.json(
          { error: "files array is empty" },
          { status: 400 }
        );
      }
      files = (body.files as SummaryFile[]).filter(
        (f: SummaryFile) =>
          f.fileName && f.fileText && f.fileText.trim().length > 0
      );
    } else if (body.pdfText && typeof body.pdfText === "string") {
      // Legacy support
      if (!(body.pdfText as string).trim()) {
        return NextResponse.json(
          { error: "pdfText is empty" },
          { status: 400 }
        );
      }
      files = [{ fileName: "Document", fileText: body.pdfText as string }];
    } else {
      return NextResponse.json(
        { error: "No file content provided. Send { files: [{ fileName, fileText }] } or { pdfText: string }" },
        { status: 400 }
      );
    }

    if (files.length === 0) {
      return NextResponse.json(
        { error: "No valid file content provided (all files have empty text)" },
        { status: 400 }
      );
    }

    console.log(`Starting summary: ${files.length} file(s) + 1 unified = ${files.length + 1} total calls`);

    const fileSummaries: { fileName: string; summary: string }[] = [];
    let totalCallsMade = 0;

    // ── Step 1: Summarize each file ───────────────────────────────────────
    for (const file of files) {
      console.log(`  Summarizing: ${file.fileName}`);
      const cleanedText = cleanText(file.fileText);
      const summary = await summarizeOneFile(file.fileName, cleanedText);
      fileSummaries.push({ fileName: file.fileName, summary });
      totalCallsMade++;
      console.log(`  Done: ${file.fileName}`);

      // Small delay between files
      if (totalCallsMade < files.length) {
        await sleep(800);
      }
    }

    // ── Step 2: Generate unified summary ─────────────────────────────────
    let unifiedSummary = "";

    if (files.length === 1) {
      // Only one file — use its summary directly
      unifiedSummary = fileSummaries[0].summary;
    } else {
      console.log("  Generating unified summary...");
      await sleep(800);
      unifiedSummary = await generateUnifiedSummary(fileSummaries);
      totalCallsMade++;
    }

    console.log(`Summary complete. Total calls: ${totalCallsMade}`);

    return NextResponse.json({
      unifiedSummary,
      fileSummaries,
      totalCallsMade,
      // Legacy support — keep "summary" key so old page.tsx still works
      summary: unifiedSummary,
    } as SummaryResponse & { summary: string });

  } catch (error) {
    console.error("Summary error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to generate summary",
      },
      { status: 500 }
    );
  }
}