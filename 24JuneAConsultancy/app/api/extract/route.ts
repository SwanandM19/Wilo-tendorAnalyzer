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
  isTaggableField,
  hasFieldValue,
  type FieldDefinition,
} from "@/lib/fixedTableSchema";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error("GEMINI_API_KEY is not set");

const ai = new GoogleGenAI({ apiKey });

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
  missingFields: {
    key: string;
    label: string;
    section: string;
  }[];
  filesProcessed: string[];
  totalCallsMade: number;
  tenderType: TenderType;
  warning?: string;
};

function resolveSchema(tenderType: TenderType): FieldDefinition[] {
  switch (tenderType) {
    case "wastewater":
      return WW_SCHEMA;
    case "bsc-hvac":
      return BSC_HVAC_SCHEMA;
    case "bsc-hypn":
      return BSC_HYPN_SCHEMA;
    case "industry-water":
    default:
      return IW_SCHEMA;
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

  if (msg.includes('"status":"RESOURCE_EXHAUSTED"') || msg.includes("429")) {
    return fallback;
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
        `- key: "${f.key}" | label: "${f.label}" | section: "${f.section}" | hint: "${f.searchHint}"${
          isTaggableField(f) ? " | taggable: true" : ""
        }`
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
- For fields marked "taggable: true": "value" and "tag1"/"tag2"/"tag3" are INDEPENDENT slots. Fill each one only if the document genuinely supports it, and never leave one blank just because another has content:
  - If the document states a general/common value for this field that is NOT tied to any specific item, put it in "value".
  - If the document itemizes multiple distinct values for this field (e.g. separate pump/equipment items, duty vs standby, Item 1/Item 2/Item 3), put each item's value in "tag1", "tag2", "tag3" respectively, in item order.
  - If the document has BOTH a general/common statement AND itemized values for the same field, report BOTH: fill "value" with the general one AND fill tag1/tag2/tag3 with the itemized ones — do not pick one over the other.
  - If only one of these representations exists, fill only that one and leave the rest out.
  - Do NOT concatenate multiple values into one string (no "Item 1: X, Item 2: Y" text, no comma-joining) — always use the separate slots.

Fields to extract:
${fieldList}

Document text:
${fileText}
`;

  const properties: Record<string, object> = {};
  for (const f of chunkFields) {
    if (isTaggableField(f)) {
      properties[f.key] = {
        type: Type.OBJECT,
        description: `${f.label} (${f.section}) — independent general value plus independent per-item tag values`,
        properties: {
          value: {
            type: Type.STRING,
            description: "General/common value not tied to a specific item, if the document states one",
          },
          tag1: {
            type: Type.STRING,
            description: "Item 1's specific value, if the document itemizes multiple distinct values",
          },
          tag2: { type: Type.STRING, description: "Item 2's specific value, if present" },
          tag3: { type: Type.STRING, description: "Item 3's specific value, if present" },
        },
      };
    } else {
      properties[f.key] = {
        type: Type.STRING,
        description: `${f.label} (${f.section})`,
      };
    }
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

      const rawText = response.text?.trim();
      if (!rawText) throw new Error("Empty response from model");

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const normalized: Record<string, string> = {};

      for (const f of chunkFields) {
        const val = parsed[f.key];

        if (isTaggableField(f)) {
          const obj = val && typeof val === "object" ? (val as Record<string, unknown>) : {};
          const readSlot = (slotKey: string): string => {
            const raw = obj[slotKey];
            const trimmed = typeof raw === "string" ? raw.trim() : "";
            return trimmed && trimmed !== "Not found" ? trimmed : "";
          };

          // "value" (common/general) and tag1/tag2/tag3 (per-item) are fully
          // independent — each is only set when the model actually reported
          // it, never inferred from whether the other slot has content.
          normalized[f.key] = readSlot("value") || "Not found";

          for (const tagKey of ["tag1", "tag2", "tag3"] as const) {
            const tagVal = readSlot(tagKey);
            if (tagVal) normalized[`${f.key}__${tagKey}`] = tagVal;
          }
        } else {
          normalized[f.key] =
            typeof val === "string" && val.trim() ? val.trim() : "Not found";
        }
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
    const newVal = incoming[key] ?? "Not found";

    if (baseVal === "Not found" && newVal !== "Not found") {
      merged[key] = newVal;
    } else if (
      baseVal !== "Not found" &&
      newVal !== "Not found" &&
      baseVal !== newVal
    ) {
      const parts = new Set(
        `${baseVal} | ${newVal}`
          .split("|")
          .map((s) => s.trim())
          .filter(Boolean)
      );
      merged[key] = Array.from(parts).join(" | ");
    }
  }

  return merged;
}

export async function POST(req: Request) {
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
    const validTypes: TenderType[] = [
      "industry-water",
      "wastewater",
      "bsc-hvac",
      "bsc-hypn",
    ];

    if (!validTypes.includes(resolvedType)) {
      return NextResponse.json(
        {
          error: `Invalid tenderType: "${resolvedType}". Must be one of: ${validTypes.join(", ")}`,
        },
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
      return NextResponse.json(
        { error: "No valid file content found" },
        { status: 400 }
      );
    }

    const totalCalls = validFiles.length * chunks.length;
    let completedCalls = 0;
    const filesProcessed: string[] = [];

    console.log(
      `Tender type: ${resolvedType} -> ${schema.length} fields, ${chunks.length} chunks`
    );
    console.log(
      `Starting extraction: ${validFiles.length} file(s) x ${chunks.length} chunks = ${totalCalls} total API calls`
    );

    for (const file of validFiles) {
      const cleanedText = cleanText(file.fileText);

      if (!cleanedText) {
        console.warn(`Skipping empty file: ${file.fileName}`);
        continue;
      }

      console.log(`Processing file: ${file.fileName}`);

      for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
        const chunk = chunks[chunkIndex];

        console.log(
          `Chunk ${chunkIndex + 1}/${chunks.length} for ${file.fileName} (${chunk.length} fields)`
        );

        const chunkResult = await extractChunk(cleanedText, file.fileName, chunk);
        mergedFields = mergeFields(mergedFields, chunkResult);

        completedCalls++;
        console.log(`Completed ${completedCalls}/${totalCalls} calls`);

        if (completedCalls < totalCalls) {
          await sleep(1200);
        }
      }

      filesProcessed.push(file.fileName);
    }

    const missingFields = schema
      .filter((f) => f.required && !hasFieldValue(mergedFields, f.key))
      .map((f) => ({
        key: f.key,
        label: f.label,
        section: f.section,
      }));

    console.log(
      `Extraction complete - ${completedCalls} calls, ${missingFields.length} required fields missing`
    );

    return NextResponse.json({
      fields: mergedFields,
      missingFields,
      filesProcessed,
      totalCallsMade: completedCalls,
      tenderType: resolvedType,
    } satisfies ExtractResponse);
  } catch (error) {
    console.error("Extraction error:", error);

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