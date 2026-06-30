

// // app/api/summary/route.ts
// import { NextResponse } from "next/server";
// import { GoogleGenAI } from "@google/genai";

// const apiKey = process.env.GEMINI_API_KEY;
// if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
// const ai = new GoogleGenAI({ apiKey });

// // ─── Types ────────────────────────────────────────────────────────────────────

// type SummaryFile = {
//   fileName: string;
//   fileText: string;
// };

// type SummaryResponse = {
//   unifiedSummary: string;
//   fileSummaries: {
//     fileName: string;
//     summary: string;
//   }[];
//   totalCallsMade: number;
// };

// // ─── Helpers ──────────────────────────────────────────────────────────────────

// function cleanText(text: string, limit = 40000): string {
//   return text.replace(/\s+/g, " ").trim().slice(0, limit);
// }

// function sleep(ms: number) {
//   return new Promise((resolve) => setTimeout(resolve, ms));
// }

// async function summarizeOneFile(
//   fileName: string,
//   fileText: string,
//   retries = 4
// ): Promise<string> {
//   const prompt = `
// You are summarizing a tender / pump specification document for a pump manufacturer's sales team.

// Document name: ${fileName}

// Your job:
// - Read this document carefully
// - Write a concise but complete summary (8–12 sentences)
// - Cover: project name, location, client/end user, pump types mentioned, key technical requirements, fluid handled, special conditions, standards referenced, commercial terms if any
// - Use clear professional English
// - Do NOT use bullet points — write in paragraphs
// - Do NOT invent information not present in the document

// Document Text:
// ${fileText}
// `;

//   for (let attempt = 0; attempt <= retries; attempt++) {
//     try {
//       const response = await ai.models.generateContent({
//         model: "gemini-2.5-flash",
//         contents: prompt,
//       });
//       const text = response.text?.trim();
//       if (!text) throw new Error("Empty response");
//       return text;
//     } catch (err) {
//       console.error(`Summary failed for ${fileName} (attempt ${attempt + 1}):`, err);
//       if (attempt < retries) {
//         const waitMs = 3000 * (attempt + 1);
//         console.log(`  Retrying in ${waitMs / 1000}s...`);
//         await sleep(waitMs);
//       }
//     }
//   }

//   return `Summary could not be generated for ${fileName} due to model unavailability.`;
// }

// async function generateUnifiedSummary(
//   fileSummaries: { fileName: string; summary: string }[],
//   retries = 4
// ): Promise<string> {
//   const combinedSummaries = fileSummaries
//     .map((f, i) => `Document ${i + 1}: ${f.fileName}\n${f.summary}`)
//     .join("\n\n---\n\n");

//   const prompt = `
// You are creating a unified tender summary for a pump manufacturer's sales team.

// You have been given individual summaries of ${fileSummaries.length} documents that are part of the same tender package.

// Your job:
// - Read all document summaries carefully
// - Write ONE unified comprehensive summary of the entire tender (12–18 sentences)
// - Cover: overall project scope, client/end user, project location, all pump types and systems, key technical requirements, materials, standards, inspection requirements, commercial terms
// - Resolve any overlapping or complementary information across documents
// - Use clear professional English in paragraphs
// - Do NOT use bullet points
// - Do NOT repeat information unnecessarily

// Individual Document Summaries:
// ${combinedSummaries}
// `;

//   for (let attempt = 0; attempt <= retries; attempt++) {
//     try {
//       const response = await ai.models.generateContent({
//         model: "gemini-2.5-flash",
//         contents: prompt,
//       });
//       const text = response.text?.trim();
//       if (!text) throw new Error("Empty response");
//       return text;
//     } catch (err) {
//       console.error(`Unified summary failed (attempt ${attempt + 1}):`, err);
//       if (attempt < retries) {
//         const waitMs = 3000 * (attempt + 1);
//         console.log(`  Retrying in ${waitMs / 1000}s...`);
//         await sleep(waitMs);
//       }
//     }
//   }

//   return "Unified summary could not be generated due to model unavailability.";
// }

// // ─── POST Handler ─────────────────────────────────────────────────────────────

// export async function POST(req: Request) {
//   try {
//     const body = await req.json();

//     // Support both old single-file format and new multi-file format
//     // Old: { pdfText: string }
//     // New: { files: [ { fileName, fileText } ] }

//     let files: SummaryFile[] = [];

//     if (body.files && Array.isArray(body.files)) {
//       files = body.files.filter(
//         (f: SummaryFile) =>
//           f.fileName && f.fileText && f.fileText.trim().length > 0
//       );
//     } else if (body.pdfText && typeof body.pdfText === "string") {
//       // Legacy support
//       files = [{ fileName: "Document", fileText: body.pdfText }];
//     }

//     if (files.length === 0) {
//       return NextResponse.json(
//         { error: "No valid file content provided" },
//         { status: 400 }
//       );
//     }

//     console.log(`Starting summary: ${files.length} file(s) + 1 unified = ${files.length + 1} total calls`);

//     const fileSummaries: { fileName: string; summary: string }[] = [];
//     let totalCallsMade = 0;

//     // ── Step 1: Summarize each file ───────────────────────────────────────
//     for (const file of files) {
//       console.log(`  Summarizing: ${file.fileName}`);
//       const cleanedText = cleanText(file.fileText);
//       const summary = await summarizeOneFile(file.fileName, cleanedText);
//       fileSummaries.push({ fileName: file.fileName, summary });
//       totalCallsMade++;
//       console.log(`  Done: ${file.fileName}`);

//       // Small delay between files
//       if (totalCallsMade < files.length) {
//         await sleep(800);
//       }
//     }

//     // ── Step 2: Generate unified summary ─────────────────────────────────
//     let unifiedSummary = "";

//     if (files.length === 1) {
//       // Only one file — use its summary directly
//       unifiedSummary = fileSummaries[0].summary;
//     } else {
//       console.log("  Generating unified summary...");
//       await sleep(800);
//       unifiedSummary = await generateUnifiedSummary(fileSummaries);
//       totalCallsMade++;
//     }

//     console.log(`Summary complete. Total calls: ${totalCallsMade}`);

//     return NextResponse.json({
//       unifiedSummary,
//       fileSummaries,
//       totalCallsMade,
//       // Legacy support — keep "summary" key so old page.tsx still works
//       summary: unifiedSummary,
//     } as SummaryResponse & { summary: string });

//   } catch (error) {
//     console.error("Summary error:", error);
//     return NextResponse.json(
//       {
//         error:
//           error instanceof Error ? error.message : "Failed to generate summary",
//       },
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

// ─── Pricing ──────────────────────────────────────────────────────────────────

const PRICE_INPUT_PER_M  = 0.30;  // USD per 1M input tokens
const PRICE_OUTPUT_PER_M = 2.50;  // USD per 1M output tokens
const USD_TO_INR         = 83.5;

interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

let sessionUsage: TokenUsage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };

function calculateCost(usage: TokenUsage): { usd: number; inr: number } {
  const usd =
    (usage.inputTokens  / 1_000_000) * PRICE_INPUT_PER_M +
    (usage.outputTokens / 1_000_000) * PRICE_OUTPUT_PER_M;
  return { usd, inr: usd * USD_TO_INR };
}

function trackUsage(response: Awaited<ReturnType<typeof ai.models.generateContent>>, label: string) {
  const meta = response.usageMetadata;
  if (!meta) return;

  const inTok  = meta.promptTokenCount     ?? 0;
  const outTok = meta.candidatesTokenCount ?? 0;
  const totTok = meta.totalTokenCount      ?? inTok + outTok;

  sessionUsage.inputTokens  += inTok;
  sessionUsage.outputTokens += outTok;
  sessionUsage.totalTokens  += totTok;

  const { usd, inr } = calculateCost({ inputTokens: inTok, outputTokens: outTok, totalTokens: totTok });
  console.log(
    `  [Token] ${label} | in:${inTok} out:${outTok} tot:${totTok}` +
    ` | $${usd.toFixed(6)} / ₹${inr.toFixed(4)}`
  );
}

function printUsageSummary(label: string, usage: TokenUsage) {
  const { usd, inr } = calculateCost(usage);
  console.log(`\n${"─".repeat(55)}`);
  console.log(`  TOKEN USAGE SUMMARY — ${label}`);
  console.log(`${"─".repeat(55)}`);
  console.log(`  Input  tokens : ${usage.inputTokens.toLocaleString()}`);
  console.log(`  Output tokens : ${usage.outputTokens.toLocaleString()}`);
  console.log(`  Total  tokens : ${usage.totalTokens.toLocaleString()}`);
  console.log(`${"─".repeat(55)}`);
  console.log(`  Cost (USD)    : $${usd.toFixed(6)}`);
  console.log(`  Cost (INR)    : ₹${inr.toFixed(4)}`);
  console.log(`  Rate used     : $${PRICE_INPUT_PER_M}/M in | $${PRICE_OUTPUT_PER_M}/M out`);
  console.log(`  Exchange rate : 1 USD = ₹${USD_TO_INR}`);
  console.log(`${"─".repeat(55)}\n`);
}

// ─── Types ────────────────────────────────────────────────────────────────────

type SummaryFile = {
  fileName: string;
  fileText: string;
};

type SummaryResponse = {
  unifiedSummary: string;
  fileSummaries: { fileName: string; summary: string }[];
  totalCallsMade: number;
  tokenUsage: TokenUsage;
  costUSD: string;
  costINR: string;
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

      trackUsage(response, `summarizeOneFile: ${fileName}`);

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

      trackUsage(response, "generateUnifiedSummary");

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
  // Reset per-request
  sessionUsage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };

  try {
    const body = await req.json();

    let files: SummaryFile[] = [];

    if (body.files && Array.isArray(body.files)) {
      files = body.files.filter(
        (f: SummaryFile) =>
          f.fileName && f.fileText && f.fileText.trim().length > 0
      );
    } else if (body.pdfText && typeof body.pdfText === "string") {
      files = [{ fileName: "Document", fileText: body.pdfText }];
    }

    if (files.length === 0) {
      return NextResponse.json(
        { error: "No valid file content provided" },
        { status: 400 }
      );
    }

    const totalExpectedCalls = files.length > 1 ? files.length + 1 : files.length;

    console.log(`\n${"═".repeat(55)}`);
    console.log(`  SUMMARY START`);
    console.log(`  Files       : ${files.length}`);
    console.log(`  Total calls : ${totalExpectedCalls} (${files.length} file + ${files.length > 1 ? "1 unified" : "0 unified"})`);
    console.log(`  Model       : gemini-2.5-flash`);
    console.log(`${"═".repeat(55)}\n`);

    const fileSummaries: { fileName: string; summary: string }[] = [];
    let totalCallsMade = 0;

    // ── Step 1: Summarize each file ───────────────────────────────────────
    for (const file of files) {
      console.log(`► Summarizing: ${file.fileName}`);
      const cleanedText = cleanText(file.fileText);
      const summary = await summarizeOneFile(file.fileName, cleanedText);
      fileSummaries.push({ fileName: file.fileName, summary });
      totalCallsMade++;

      printUsageSummary(`After file: ${file.fileName}`, { ...sessionUsage });

      if (totalCallsMade < files.length) await sleep(800);
    }

    // ── Step 2: Unified summary ───────────────────────────────────────────
    let unifiedSummary = "";

    if (files.length === 1) {
      unifiedSummary = fileSummaries[0].summary;
      console.log("  Single file — skipping unified summary call.");
    } else {
      console.log("► Generating unified summary...");
      await sleep(800);
      unifiedSummary = await generateUnifiedSummary(fileSummaries);
      totalCallsMade++;
    }

    // ── Final session summary ─────────────────────────────────────────────
    printUsageSummary("FULL SESSION TOTAL", sessionUsage);
    console.log(`  Total API calls made: ${totalCallsMade}`);

    const { usd, inr } = calculateCost(sessionUsage);

    return NextResponse.json({
      unifiedSummary,
      fileSummaries,
      totalCallsMade,
      tokenUsage: sessionUsage,
      costUSD: `$${usd.toFixed(6)}`,
      costINR: `₹${inr.toFixed(4)}`,
      // Legacy key
      summary: unifiedSummary,
    } as SummaryResponse & { summary: string });

  } catch (error) {
    console.error("Summary error:", error);
    printUsageSummary("SESSION (errored)", sessionUsage);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to generate summary",
      },
      { status: 500 }
    );
  }
}