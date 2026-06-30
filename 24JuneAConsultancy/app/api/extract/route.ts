// // app/api/extract/route.ts
// import { NextResponse } from "next/server";
// import { GoogleGenAI, Type } from "@google/genai";
// import {
//   IW_SCHEMA,
//   WW_SCHEMA,
//   BSC_HVAC_SCHEMA,
//   BSC_HYPN_SCHEMA,
//   getSchemaChunks,
//   initializeFields,
//   type FieldDefinition,
// } from "@/lib/fixedTableSchema";

// const apiKey = process.env.GEMINI_API_KEY;
// if (!apiKey) throw new Error("GEMINI_API_KEY is not set");

// const ai = new GoogleGenAI({ apiKey });

// export type TenderType =
//   | "industry-water"
//   | "wastewater"
//   | "bsc-hvac"
//   | "bsc-hypn";

// export type UploadedFile = {
//   fileName: string;
//   fileText: string;
// };

// export type ExtractResponse = {
//   fields: Record<string, string>;
//   missingFields: {
//     key: string;
//     label: string;
//     section: string;
//   }[];
//   filesProcessed: string[];
//   totalCallsMade: number;
//   tenderType: TenderType;
//   warning?: string;
// };

// function resolveSchema(tenderType: TenderType): FieldDefinition[] {
//   switch (tenderType) {
//     case "wastewater":
//       return WW_SCHEMA;
//     case "bsc-hvac":
//       return BSC_HVAC_SCHEMA;
//     case "bsc-hypn":
//       return BSC_HYPN_SCHEMA;
//     case "industry-water":
//     default:
//       return IW_SCHEMA;
//   }
// }

// function cleanText(text: string, limit = 35000): string {
//   return text.replace(/\s+/g, " ").trim().slice(0, limit);
// }

// function sleep(ms: number) {
//   return new Promise((resolve) => setTimeout(resolve, ms));
// }

// function getRetryDelayMs(error: unknown, attempt: number): number {
//   const fallback = Math.min(60000, 4000 * (attempt + 1));

//   if (!(error instanceof Error)) return fallback;

//   const msg = error.message || "";

//   const retryMatch =
//     msg.match(/retry in\s+(\d+(?:\.\d+)?)s/i) ||
//     msg.match(/"retryDelay":"(\d+)s"/i);

//   if (retryMatch) {
//     const seconds = Math.ceil(Number(retryMatch[1]));
//     if (!Number.isNaN(seconds)) return (seconds + 2) * 1000;
//   }

//   if (msg.includes('"status":"RESOURCE_EXHAUSTED"') || msg.includes("429")) {
//     return fallback;
//   }

//   return fallback;
// }

// async function extractChunk(
//   fileText: string,
//   fileName: string,
//   chunkFields: FieldDefinition[],
//   retries = 5
// ): Promise<Record<string, string>> {
//   const fieldList = chunkFields
//     .map(
//       (f) =>
//         `- key: "${f.key}" | label: "${f.label}" | section: "${f.section}" | hint: "${f.searchHint}"`
//     )
//     .join("\n");

//   const prompt = `
// You are extracting structured data from a tender / pump specification document.

// Document name: ${fileName}

// Rules:
// - Extract a value for EACH field listed below.
// - Use the field label as a synonym set. Terms separated by "/" mean equivalent terminology used in different formats.
// - Return SHORT factual values only.
// - Keep units where applicable.
// - If a value is missing, return exactly: Not found
// - Do not guess.
// - Do not explain.

// Fields to extract:
// ${fieldList}

// Document text:
// ${fileText}
// `;

//   const properties: Record<string, { type: Type; description: string }> = {};
//   for (const f of chunkFields) {
//     properties[f.key] = {
//       type: Type.STRING,
//       description: `${f.label} (${f.section})`,
//     };
//   }

//   for (let attempt = 0; attempt <= retries; attempt++) {
//     try {
//       const response = await ai.models.generateContent({
//         model: "gemini-2.5-flash",
//         contents: prompt,
//         config: {
//           responseMimeType: "application/json",
//           responseSchema: {
//             type: Type.OBJECT,
//             properties,
//             required: chunkFields.map((f) => f.key),
//           },
//         },
//       });

//       const rawText = response.text?.trim();
//       if (!rawText) throw new Error("Empty response from model");

//       const parsed = JSON.parse(rawText) as Record<string, unknown>;
//       const normalized: Record<string, string> = {};

//       for (const f of chunkFields) {
//         const val = parsed[f.key];
//         normalized[f.key] =
//           typeof val === "string" && val.trim() ? val.trim() : "Not found";
//       }

//       return normalized;
//     } catch (err) {
//       console.error(
//         `Chunk extraction failed for ${fileName} (attempt ${attempt + 1}/${retries + 1}):`,
//         err
//       );

//       if (attempt < retries) {
//         const waitMs = getRetryDelayMs(err, attempt);
//         console.log(`Retrying ${fileName} in ${Math.ceil(waitMs / 1000)}s...`);
//         await sleep(waitMs);
//       }
//     }
//   }

//   const fallback: Record<string, string> = {};
//   for (const f of chunkFields) fallback[f.key] = "Not found";
//   return fallback;
// }

// function mergeFields(
//   base: Record<string, string>,
//   incoming: Record<string, string>
// ): Record<string, string> {
//   const merged = { ...base };

//   for (const key of Object.keys(incoming)) {
//     const baseVal = merged[key] ?? "Not found";
//     const newVal = incoming[key] ?? "Not found";

//     if (baseVal === "Not found" && newVal !== "Not found") {
//       merged[key] = newVal;
//     } else if (
//       baseVal !== "Not found" &&
//       newVal !== "Not found" &&
//       baseVal !== newVal
//     ) {
//       const parts = new Set(
//         `${baseVal} | ${newVal}`
//           .split("|")
//           .map((s) => s.trim())
//           .filter(Boolean)
//       );
//       merged[key] = Array.from(parts).join(" | ");
//     }
//   }

//   return merged;
// }

// export async function POST(req: Request) {
//   try {
//     const body = await req.json();
//     const { files, tenderType } = body as {
//       files: UploadedFile[];
//       tenderType?: TenderType;
//     };

//     if (!files || !Array.isArray(files) || files.length === 0) {
//       return NextResponse.json({ error: "No files provided" }, { status: 400 });
//     }

//     const resolvedType: TenderType = tenderType ?? "industry-water";
//     const validTypes: TenderType[] = [
//       "industry-water",
//       "wastewater",
//       "bsc-hvac",
//       "bsc-hypn",
//     ];

//     if (!validTypes.includes(resolvedType)) {
//       return NextResponse.json(
//         {
//           error: `Invalid tenderType: "${resolvedType}". Must be one of: ${validTypes.join(", ")}`,
//         },
//         { status: 400 }
//       );
//     }

//     const schema = resolveSchema(resolvedType);
//     const chunks = getSchemaChunks(schema);
//     let mergedFields = initializeFields(schema);

//     const validFiles = files.filter(
//       (f) =>
//         f?.fileName &&
//         typeof f.fileText === "string" &&
//         f.fileText.trim().length > 0
//     );

//     if (validFiles.length === 0) {
//       return NextResponse.json(
//         { error: "No valid file content found" },
//         { status: 400 }
//       );
//     }

//     const totalCalls = validFiles.length * chunks.length;
//     let completedCalls = 0;
//     const filesProcessed: string[] = [];

//     console.log(
//       `Tender type: ${resolvedType} -> ${schema.length} fields, ${chunks.length} chunks`
//     );
//     console.log(
//       `Starting extraction: ${validFiles.length} file(s) x ${chunks.length} chunks = ${totalCalls} total API calls`
//     );

//     for (const file of validFiles) {
//       const cleanedText = cleanText(file.fileText);

//       if (!cleanedText) {
//         console.warn(`Skipping empty file: ${file.fileName}`);
//         continue;
//       }

//       console.log(`Processing file: ${file.fileName}`);

//       for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
//         const chunk = chunks[chunkIndex];

//         console.log(
//           `Chunk ${chunkIndex + 1}/${chunks.length} for ${file.fileName} (${chunk.length} fields)`
//         );

//         const chunkResult = await extractChunk(cleanedText, file.fileName, chunk);
//         mergedFields = mergeFields(mergedFields, chunkResult);

//         completedCalls++;
//         console.log(`Completed ${completedCalls}/${totalCalls} calls`);

//         if (completedCalls < totalCalls) {
//           await sleep(1200);
//         }
//       }

//       filesProcessed.push(file.fileName);
//     }

//     const missingFields = schema
//       .filter((f) => f.required && (mergedFields[f.key] ?? "Not found") === "Not found")
//       .map((f) => ({
//         key: f.key,
//         label: f.label,
//         section: f.section,
//       }));

//     console.log(
//       `Extraction complete - ${completedCalls} calls, ${missingFields.length} required fields missing`
//     );

//     return NextResponse.json({
//       fields: mergedFields,
//       missingFields,
//       filesProcessed,
//       totalCallsMade: completedCalls,
//       tenderType: resolvedType,
//     } satisfies ExtractResponse);
//   } catch (error) {
//     console.error("Extraction error:", error);

//     return NextResponse.json(
//       {
//         error:
//           error instanceof Error
//             ? error.message
//             : "Failed to extract structured data",
//       },
//       { status: 500 }
//     );
//   }
// }



// app/api/extract/route.ts
import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import {
  IW_SCHEMA,
  WW_SCHEMA,
  BSC_HVAC_SCHEMA,
  BSC_HYPN_SCHEMA,
  getSchemaChunks,
  initializeFields,
  type FieldDefinition,
} from "@/lib/fixedTableSchema";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error("GEMINI_API_KEY is not set");

const ai = new GoogleGenAI({ apiKey });

// ──────────────────────────────────────────────
// Pricing for gemini-2.5-flash (as of June 2026)
// $0.30 per 1M input tokens | $2.50 per 1M output tokens
// ──────────────────────────────────────────────
const PRICE_INPUT_PER_M = 0.30;   // USD per 1M input tokens
const PRICE_OUTPUT_PER_M = 2.50;  // USD per 1M output tokens
const USD_TO_INR = 83.5;          // approximate exchange rate

interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

// Accumulates across all chunk calls
let sessionUsage: TokenUsage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };

function calculateCost(usage: TokenUsage): { usd: number; inr: number } {
  const usd =
    (usage.inputTokens / 1_000_000) * PRICE_INPUT_PER_M +
    (usage.outputTokens / 1_000_000) * PRICE_OUTPUT_PER_M;
  return { usd, inr: usd * USD_TO_INR };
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

export type TenderType =
  | "industry-water"
  | "wastewater"
  | "bsc-hvac"
  | "bsc-hypn";

export type UploadedFile = {
  fileName: string;
  fileText: string;
};

export type ExtractResponse = {
  fields: Record<string, string>;
  missingFields: { key: string; label: string; section: string }[];
  filesProcessed: string[];
  totalCallsMade: number;
  tenderType: TenderType;
  tokenUsage: TokenUsage;
  costUSD: string;
  costINR: string;
  warning?: string;
};

function resolveSchema(tenderType: TenderType): FieldDefinition[] {
  switch (tenderType) {
    case "wastewater":   return WW_SCHEMA;
    case "bsc-hvac":     return BSC_HVAC_SCHEMA;
    case "bsc-hypn":     return BSC_HYPN_SCHEMA;
    case "industry-water":
    default:             return IW_SCHEMA;
  }
}

function cleanText(text: string, limit = 35000): string {
  return text.replace(/\s+/g, " ").trim().slice(0, limit);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getRetryDelayMs(error: unknown, attempt: number): number {
  const fallback = Math.min(60000, 4000 * (attempt + 1));
  if (!(error instanceof Error)) return fallback;
  const msg = error.message || "";
  const retryMatch =
    msg.match(/retry in\s+(\d+(?:\.\d+)?)s/i) ||
    msg.match(/"retryDelay":"(\d+)s"/i);
  if (retryMatch) {
    const seconds = Math.ceil(Number(retryMatch[1]));
    if (!Number.isNaN(seconds)) return (seconds + 2) * 1000;
  }
  return fallback;
}

async function extractChunk(
  fileText: string,
  fileName: string,
  chunkFields: FieldDefinition[],
  retries = 5
): Promise<Record<string, string>> {
  const fieldList = chunkFields
    .map(
      (f) =>
        `- key: "${f.key}" | label: "${f.label}" | section: "${f.section}" | hint: "${f.searchHint}"`
    )
    .join("\n");

  const prompt = `
You are extracting structured data from a tender / pump specification document.

Document name: ${fileName}

Rules:
- Extract a value for EACH field listed below.
- Use the field label as a synonym set. Terms separated by "/" mean equivalent terminology used in different formats.
- Return SHORT factual values only.
- Keep units where applicable.
- If a value is missing, return exactly: Not found
- Do not guess.
- Do not explain.

Fields to extract:
${fieldList}

Document text:
${fileText}
`;

  const properties: Record<string, { type: Type; description: string }> = {};
  for (const f of chunkFields) {
    properties[f.key] = {
      type: Type.STRING,
      description: `${f.label} (${f.section})`,
    };
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties,
            required: chunkFields.map((f) => f.key),
          },
        },
      });

      // ── Token tracking ──────────────────────────────
      const usage = response.usageMetadata;
      if (usage) {
        const inTok  = usage.promptTokenCount     ?? 0;
        const outTok = usage.candidatesTokenCount ?? 0;
        const totTok = usage.totalTokenCount      ?? inTok + outTok;

        sessionUsage.inputTokens  += inTok;
        sessionUsage.outputTokens += outTok;
        sessionUsage.totalTokens  += totTok;

        const chunkCost = calculateCost({ inputTokens: inTok, outputTokens: outTok, totalTokens: totTok });
        console.log(
          `  [Token] ${fileName} | in:${inTok} out:${outTok} tot:${totTok}` +
          ` | $${chunkCost.usd.toFixed(6)} / ₹${chunkCost.inr.toFixed(4)}`
        );
      }
      // ────────────────────────────────────────────────

      const rawText = response.text?.trim();
      if (!rawText) throw new Error("Empty response from model");

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const normalized: Record<string, string> = {};

      for (const f of chunkFields) {
        const val = parsed[f.key];
        normalized[f.key] =
          typeof val === "string" && val.trim() ? val.trim() : "Not found";
      }

      return normalized;
    } catch (err) {
      console.error(
        `Chunk extraction failed for ${fileName} (attempt ${attempt + 1}/${retries + 1}):`,
        err
      );
      if (attempt < retries) {
        const waitMs = getRetryDelayMs(err, attempt);
        console.log(`Retrying ${fileName} in ${Math.ceil(waitMs / 1000)}s...`);
        await sleep(waitMs);
      }
    }
  }

  const fallback: Record<string, string> = {};
  for (const f of chunkFields) fallback[f.key] = "Not found";
  return fallback;
}

function mergeFields(
  base: Record<string, string>,
  incoming: Record<string, string>
): Record<string, string> {
  const merged = { ...base };
  for (const key of Object.keys(incoming)) {
    const baseVal = merged[key] ?? "Not found";
    const newVal  = incoming[key] ?? "Not found";
    if (baseVal === "Not found" && newVal !== "Not found") {
      merged[key] = newVal;
    } else if (baseVal !== "Not found" && newVal !== "Not found" && baseVal !== newVal) {
      const parts = new Set(
        `${baseVal} | ${newVal}`.split("|").map((s) => s.trim()).filter(Boolean)
      );
      merged[key] = Array.from(parts).join(" | ");
    }
  }
  return merged;
}

export async function POST(req: Request) {
  // Reset session token usage for each request
  sessionUsage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };

  try {
    const body = await req.json();
    const { files, tenderType } = body as {
      files: UploadedFile[];
      tenderType?: TenderType;
    };

    if (!files || !Array.isArray(files) || files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    const resolvedType: TenderType = tenderType ?? "industry-water";
    const validTypes: TenderType[] = ["industry-water", "wastewater", "bsc-hvac", "bsc-hypn"];

    if (!validTypes.includes(resolvedType)) {
      return NextResponse.json(
        { error: `Invalid tenderType: "${resolvedType}". Must be one of: ${validTypes.join(", ")}` },
        { status: 400 }
      );
    }

    const schema = resolveSchema(resolvedType);
    const chunks = getSchemaChunks(schema);
    let mergedFields = initializeFields(schema);

    const validFiles = files.filter(
      (f) =>
        f?.fileName &&
        typeof f.fileText === "string" &&
        f.fileText.trim().length > 0
    );

    if (validFiles.length === 0) {
      return NextResponse.json({ error: "No valid file content found" }, { status: 400 });
    }

    const totalCalls = validFiles.length * chunks.length;
    let completedCalls = 0;
    const filesProcessed: string[] = [];

    console.log(`\n${"═".repeat(55)}`);
    console.log(`  EXTRACTION START`);
    console.log(`  Tender type : ${resolvedType}`);
    console.log(`  Schema      : ${schema.length} fields in ${chunks.length} chunks`);
    console.log(`  Files       : ${validFiles.length}`);
    console.log(`  Total calls : ${totalCalls}`);
    console.log(`  Model       : gemini-2.5-flash`);
    console.log(`${"═".repeat(55)}\n`);

    for (const file of validFiles) {
      const cleanedText = cleanText(file.fileText);

      if (!cleanedText) {
        console.warn(`Skipping empty file: ${file.fileName}`);
        continue;
      }

      console.log(`\n► Processing file: ${file.fileName}`);

      for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
        const chunk = chunks[chunkIndex];
        console.log(`  Chunk ${chunkIndex + 1}/${chunks.length} (${chunk.length} fields)`);

        const chunkResult = await extractChunk(cleanedText, file.fileName, chunk);
        mergedFields = mergeFields(mergedFields, chunkResult);

        completedCalls++;
        console.log(`  Progress: ${completedCalls}/${totalCalls} calls done`);

        if (completedCalls < totalCalls) await sleep(1200);
      }

      filesProcessed.push(file.fileName);

      // Per-file summary
      printUsageSummary(`File: ${file.fileName}`, { ...sessionUsage });
    }

    // ── Final session-wide summary ─────────────────────
    printUsageSummary("FULL SESSION TOTAL", sessionUsage);
    // ───────────────────────────────────────────────────

    const missingFields = schema
      .filter((f) => f.required && (mergedFields[f.key] ?? "Not found") === "Not found")
      .map((f) => ({ key: f.key, label: f.label, section: f.section }));

    console.log(`  Required fields missing: ${missingFields.length}`);

    const { usd, inr } = calculateCost(sessionUsage);

    return NextResponse.json({
      fields: mergedFields,
      missingFields,
      filesProcessed,
      totalCallsMade: completedCalls,
      tenderType: resolvedType,
      tokenUsage: sessionUsage,
      costUSD: `$${usd.toFixed(6)}`,
      costINR: `₹${inr.toFixed(4)}`,
    } satisfies ExtractResponse);

  } catch (error) {
    console.error("Extraction error:", error);
    printUsageSummary("SESSION (errored)", sessionUsage);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to extract structured data",
      },
      { status: 500 }
    );
  }
}