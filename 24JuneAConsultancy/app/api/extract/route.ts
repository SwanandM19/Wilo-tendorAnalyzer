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
  type FieldDefinition,
} from "@/lib/fixedTableSchema";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error("GEMINI_API_KEY is not set");

const ai = new GoogleGenAI({ apiKey });

// Pro model: slower and costlier than flash, but reasons through context
// instead of pattern-matching nearby text — required for telling apart
// e.g. "150% of rated flow" (a performance criterion) from the actual rated
// flow value, or "flange dia 250mm" from an actual pipeline size.
const EXTRACTION_MODEL = "gemini-3.1-pro-preview";

// Safety ceiling only — not a target. Taggable fields are extracted as an
// open-ended array (see extractChunk below) so the real count is whatever
// the document actually contains, from 1 up to however many distinct items
// exist. This just guards against a runaway/degenerate model response.
const MAX_TAG_ITEMS = 100;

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
  // Present when the request targeted a single chunk (see `chunkIndex` in
  // the request body) — lets the caller drive its own chunk-by-chunk loop
  // instead of one request processing every chunk for a file end to end.
  chunkIndex?: number;
  totalChunks?: number;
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

// 35,000 chars silently dropped the back half of any real multi-sheet BOQ or
// long spec document before it ever reached the model — e.g. a 3-sheet
// tender workbook this size routinely runs 60k-100k+ chars once flattened,
// so entire late clauses (execution, field quality control, cooling-system
// detail, etc.) were being cut off pre-truncation regardless of document
// format. Raised well above any real tender document's length; still bounded
// so a single pathological/corrupted upload can't blow up latency or cost.
function cleanText(text: string, limit = 300000): string {
  return text.replace(/\s+/g, " ").trim().slice(0, limit);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getRetryDelayMs(error: unknown, attempt: number, capMs = 60000): number {
  const fallback = Math.min(capMs, 4000 * (attempt + 1));

  if (!(error instanceof Error)) return fallback;

  const msg = error.message || "";

  const retryMatch =
    msg.match(/retry in\s+(\d+(?:\.\d+)?)s/i) ||
    msg.match(/"retryDelay":"(\d+)s"/i);

  if (retryMatch) {
    const seconds = Math.ceil(Number(retryMatch[1]));
    if (!Number.isNaN(seconds)) return Math.min((seconds + 2) * 1000, capMs);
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
  retries = 5,
  retryWaitCapMs = 60000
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
You are a domain-expert pump/tender engineer extracting structured data from a
tender / pump specification document. Read and understand the document as a
whole before answering — you are extracting the ENGINEERING MEANING of each
field, not just the nearest matching number or phrase in the text.

Document name: ${fileName}

General rules:
- Extract a value for EACH field listed below.
- Use the field label as a synonym set. Terms separated by "/" mean equivalent terminology used in different formats.
- Return SHORT factual values only, taken from or directly stated in the document. Keep units where applicable.
- If a value is missing, return exactly: Not found
- Never guess or fabricate a value that isn't actually stated in the document. It is always better to return "Not found" than to force an answer from unrelated text. This rule is about never INVENTING a fact — it is not a reason to withhold a fact that genuinely IS stated just because it's phrased narratively, sits in an unexpected part of the document, or overlaps with another field's meaning. If the document truly says it, extract it.
- Do not explain your answer.
- If a field's label asks whether some category of information is defined/available/present (e.g. "Material of Construction Defined", "X Available"), and the document does contain that underlying information elsewhere (even under a different field's data), answer with what was actually found (e.g. "Yes — Casing: CI, Shaft: SS, Sleeve: SS") instead of "Not found". Do not answer "Yes" for an availability/presence field unless the underlying item is actually present in the supplied document text — a mention or cross-reference to something ("as per SLD", "refer to drawing") is NOT proof that the item itself is present; in that case say "Referenced but not supplied" rather than "Yes".

Read exhaustively, not just by keyword proximity:
- Technical specifications routinely state a field's true answer in the middle of a paragraph about something else — a bearing-life figure buried inside a bearing-housing description, a noise/vibration standard cited in a sentence about motor sizing, a pressure-gauge requirement buried in an installation/execution clause far from the section that discusses the component itself. Read the ENTIRE document text end-to-end before answering each field. A field's search hint (which document/section it's typically found in) is a hint, not a boundary — the real answer can legitimately be anywhere in the supplied text, including sections that don't sound related at first glance.
- A single sentence very often states the answer to MULTIPLE different fields at once (e.g. "Class F insulation... temperature rise limited to class B" answers an insulation-class field AND a separate temperature-rise-class field; "noise shall comply with IS:X and vibration with IS:Y" answers a noise field AND a separate vibration field). When you find a sentence like this, pull out EVERY distinct fact it contains into its own correct field — do not stop as soon as you've matched the first field and move on.
- Itemized sub-lists embedded inside a larger paragraph (a/b/c or i/ii/iii style) often carry the specific technical detail multiple fields are asking for (accessories, gauges, valves, transmitters, fittings). Read them item by item instead of skipping past the list because it's nested inside a longer clause.
- When two fields in the list below are TRUE SYNONYMS asking for the same underlying fact about the same component (e.g. a general "design standard" field alongside a more specific "applicable specification/efficiency class" field, both really asking "what standard governs this part"), and the document states one explicit fact that genuinely answers both, populate BOTH fields with it — don't pick only one and leave the other blank out of caution. This does NOT apply when a field is conditional on something the document must specifically confirm (a VFD field that only applies if a VFD — not a soft starter or DOL starter — is actually specified; an "available/supplied" field that only applies if the item is actually present, not merely referenced) — those fields are governed by the misclassification traps below, which always take priority over this "populate both" instruction whenever the two conflict. Reusing a fact for a field it doesn't actually satisfy is exactly the kind of guess this document forbids elsewhere.

Common misclassification traps — read carefully, these are frequent mistakes. These traps override the "read exhaustively" guidance above whenever they conflict — thoroughness never means placing a fact in a field it doesn't actually satisfy:
- A performance/duty requirement phrased as a percentage (e.g. "pump shall deliver at least 150% of rated flow", "65% of rated head at 150% flow") is NOT the rated flow/rated head itself. Find the actual stated capacity number (e.g. "2850 LPM", "135 MWC") for the rated value fields; the percentage clause is a separate performance-curve requirement and should not be extracted as the rated value.
- "Suction pressure" is the pressure available/required specifically at the pump's suction/inlet. A statement about minimum pressure required at the outlet, at the farthest fixture, or elsewhere in the distribution system is a discharge/system pressure requirement, not suction pressure — do not conflate the two.
- A testing/design "standard" field expects a named code or standard (e.g. "IS 12469", "API 610", "HI Standard"). A plain statement that something "shall be tested at the factory" or "shall be commissioned" is a testing/commissioning REQUIREMENT, not a standard — only put an actual named standard/code in a "standard" field; if a separate field exists in this list for the requirement itself, use that instead, otherwise leave the standard field "Not found".
- Do not assume a pipe/pipeline size from a flange size/diameter statement (e.g. "flanges shall be of dia 250mm as per IS:6392" describes the flange, not necessarily the pipeline bore) unless the document also ties that dimension explicitly to the pipeline itself.
- Do not infer a categorical classification (e.g. labeling a motor "LV") unless that exact classification is explicitly stated in the document — extract only the explicitly stated values (e.g. "415V, 3 phase, 50Hz") into the appropriate field(s); leave a classification-only field "Not found" if the document never states that classification in words.
- Do not reuse a general motor/mains electrical supply spec (voltage/frequency/phase), or a general control-panel/starter enclosure description, for a VFD-specific field unless the document explicitly names an actual VFD (variable frequency/speed drive) governed by that spec. A soft starter, DOL starter, or star-delta starter is NOT a VFD — if that's all the document specifies, every VFD-specific field is "Not specified" / "Not found", full stop, even though related electrical facts exist elsewhere in the document for the starter/motor itself.
- Keep each field to only the specific attribute its label asks for, even when the source describes several attributes of the same component in one place. A "Type" or classification field (e.g. impeller type: Closed/Semi-Open/Open/Non-Clog) takes only design/configuration information — never the component's material of construction, even if both are mentioned in the same sentence or the same BOQ line; material belongs only in that component's dedicated MOC/material field. The same discipline applies to any other pair of fields covering different attributes of one component (e.g. a component's standard vs. its rating, its type vs. its size) — do not let one field's value bleed into a neighboring field just because they're about the same part.
- Match cable, standard, and component values to the MOST SPECIFIC field that actually matches what the document says about it (e.g. a cable explicitly described as running "from Fire Pump Board to motor" belongs under a motor/power cable field, not a generic/unrelated cable field). Do not duplicate the same source sentence into multiple unrelated fields — but always place it in whichever specific field it does match; "this doesn't belong in the generic field" is never a reason to leave it out of the specific field it actually belongs in.
- A "Testing Standards" field should contain standards the document explicitly ties to a testing, inspection, or acceptance procedure (e.g. a factory/field acceptance test code, a test-report format standard). Standards named for pump design, motor design, material, noise, or vibration belong to their own more specific fields (if present in this list) and should not be lumped into "Testing Standards" just because they appear near test-related text — but don't over-correct into leaving "Testing Standards" empty either: if a standard is explicitly named as governing how a test or acceptance procedure is performed or documented, it does belong here.
- "Site Test / SAT (Site Acceptance Test) Guarantee" is a specific acceptance/guarantee concept, distinct from general commissioning activities — do not answer it using commissioning text unless the document explicitly frames commissioning as satisfying the SAT/guarantee requirement.

Multiple equipment items (taggable fields):
- For fields marked "taggable: true", "items" is a LIST — put exactly one entry per genuinely distinct equipment item the document describes for that field (e.g. separate pumps, duty vs standby vs jockey, or separate installations/locations such as a depot and a station). There is NO fixed number of items: if the document only ever describes one thing, "items" has exactly one entry; if it describes two, three, ten, or more genuinely distinct items, "items" has that many entries — never pad, never merge two items into one entry, and never split one item's value across two entries. Do NOT concatenate multiple values into one string (no "Item 1: X, Item 2: Y" text, no comma-joining) — one item per array entry.
- Keep item ORDER CONSISTENT across every taggable field for this same document — e.g. if items[0] is the Depot main pump and items[1] is the Station main pump for one field, then items[0] must also be the Depot main pump's data and items[1] the Station main pump's data for every other taggable field, so that all values for one physical item always land at the same array position. Never merge two different items' data into a single entry.
- Do not invent items that aren't in the document just to look thorough, and do not under-report by collapsing genuinely distinct items into one entry to look tidy — the count must match what the document actually contains, whether that's 1 or many.
- Additionally, separately from those item-specific values, if the document also states a general/common value for this field that applies overall rather than to one specific item, put that in "common". Only fill "common" when it is genuinely distinct information not already captured in items — never duplicate an item value into "common", and never fabricate one. Leave "common" out if there's nothing distinct to add.
- When a fact is stated once in the document as a general requirement or note that applies equally to EVERY item (not singled out for just some of them), that is a "common" value, not an items entry — do not attach it to only the items that happened to be described earliest in the document while leaving later items' entries blank for the same field. If you cannot tell whether a general statement applies to every item or was scoped to only some, prefer putting it in "common" over guessing which items it covers.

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
        description: `${f.label} (${f.section}) — may contain multiple item-specific values`,
        properties: {
          items: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "One entry per distinct equipment item the document describes for this field, in a stable order shared across all taggable fields for this document. Exactly one entry if there's only a single value.",
          },
          common: { type: Type.STRING, description: "A general/common value for this field distinct from the item-specific entries in \"items\", if the document states one" },
        },
        required: ["items"],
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
        model: EXTRACTION_MODEL,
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
          const rawItems = Array.isArray(obj.items) ? obj.items : [];
          const items = rawItems
            .filter((v): v is string => typeof v === "string" && v.trim() !== "" && v.trim() !== "Not found")
            .map((v) => v.trim())
            .slice(0, MAX_TAG_ITEMS);

          normalized[f.key] = items[0] ?? "Not found";
          for (let i = 1; i < items.length; i++) {
            normalized[`${f.key}__tag${i + 1}`] = items[i];
          }

          const commonVal = obj.common;
          if (typeof commonVal === "string" && commonVal.trim() && commonVal.trim() !== "Not found") {
            normalized[`${f.key}__common`] = commonVal.trim();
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
        const waitMs = getRetryDelayMs(err, attempt, retryWaitCapMs);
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
    const { files, tenderType, chunkIndex } = body as {
      files: UploadedFile[];
      tenderType?: TenderType;
      // When provided, process ONLY this one chunk (single Gemini call per
      // file) instead of looping every chunk for the file in this request.
      // A single request that runs all N chunks for a large document can
      // take long enough, especially on the pro model plus provider-side
      // slowdowns, to exceed a serverless function's execution time limit
      // (e.g. Vercel's per-invocation cap) — that showed up as the whole
      // extraction dying mid-way with a timeout once documents/schemas grew.
      // Chunk-at-a-time keeps each invocation short regardless of document
      // size or schema size, and each retry becomes a fresh invocation with
      // its own full time budget instead of eating into one shared clock.
      chunkIndex?: number;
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

    const filesProcessed: string[] = [];

    // ── Single-chunk mode: one Gemini call (plus a couple of quick internal
    // retries) per file, then return immediately. The caller drives the
    // chunk-by-chunk loop and merges results across calls itself. ──────────
    if (typeof chunkIndex === "number") {
      if (!Number.isInteger(chunkIndex) || chunkIndex < 0 || chunkIndex >= chunks.length) {
        return NextResponse.json(
          { error: `Invalid chunkIndex: ${chunkIndex}. Must be between 0 and ${chunks.length - 1}.` },
          { status: 400 }
        );
      }

      const chunk = chunks[chunkIndex];
      let completedCalls = 0;

      for (const file of validFiles) {
        const cleanedText = cleanText(file.fileText);
        if (!cleanedText) {
          console.warn(`Skipping empty file: ${file.fileName}`);
          continue;
        }

        console.log(
          `Chunk ${chunkIndex + 1}/${chunks.length} for ${file.fileName} (${chunk.length} fields)`
        );

        // Short internal retry budget with a low wait cap — this invocation
        // must stay well under the platform's time limit on its own. The
        // client is responsible for the higher-level retry (a fresh
        // invocation, with a fresh time budget) if this call fails outright.
        const chunkResult = await extractChunk(cleanedText, file.fileName, chunk, 1, 8000);
        mergedFields = mergeFields(mergedFields, chunkResult);
        completedCalls++;
        filesProcessed.push(file.fileName);
      }

      return NextResponse.json({
        fields: mergedFields,
        missingFields: [],
        filesProcessed,
        totalCallsMade: completedCalls,
        tenderType: resolvedType,
        chunkIndex,
        totalChunks: chunks.length,
      } satisfies ExtractResponse);
    }

    // ── Legacy whole-file mode: every chunk for every file in one request.
    // Kept for any caller that isn't driving the per-chunk loop; the app's
    // own frontend no longer uses this path for exactly the timeout reason
    // above. ─────────────────────────────────────────────────────────────
    const totalCalls = validFiles.length * chunks.length;
    let completedCalls = 0;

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

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];

        console.log(
          `Chunk ${i + 1}/${chunks.length} for ${file.fileName} (${chunk.length} fields)`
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
      .filter((f) => f.required && (mergedFields[f.key] ?? "Not found") === "Not found")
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