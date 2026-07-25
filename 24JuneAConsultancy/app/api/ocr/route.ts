// app/api/ocr/route.ts
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error("GEMINI_API_KEY is not set");

const ai = new GoogleGenAI({ apiKey });

export type OcrResponse = {
  fileText: string;
  truncated?: boolean;
};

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

const TRANSCRIBE_PROMPT = `Transcribe ALL visible text on this page/image exactly as written.
Preserve tables and structured data as plain text (e.g. rows of "label: value" or aligned columns).
Do not summarize, explain, translate, or omit anything — include every field, number, and label you can read.
Do not repeat any line or row more than once.
If the page is genuinely blank or unreadable, respond with exactly: Not found`;

// Each /api/ocr call now transcribes a single page/image (the caller splits
// multi-page PDFs into one call per page — see lib/renderPdfPageImages.ts),
// so a legitimate transcription is at most a few thousand tokens. This is a
// generous ceiling for one dense page, not an invitation to run long.
const MAX_OUTPUT_TOKENS = 8192;

// Defensive cap on returned characters. A single real page never legitimately
// produces more than this; if the model gets stuck repeating itself (a known
// failure mode when asked to be exhaustive on dense repetitive tables), this
// stops the output from ballooning instead of silently accepting it.
const MAX_TEXT_CHARS = 20000;

async function callGemini(
  parts: ({ text: string } | { inlineData: { mimeType: string; data: string } })[],
  retries = 3
): Promise<{ text: string; finishReason?: string }> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts }],
        config: {
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          temperature: 0,
          thinkingConfig: {
            thinkingBudget: 0,
          },
        },
      });

      const text = response.text?.trim();
      if (!text) throw new Error("Empty response from model");

      return { text, finishReason: response.candidates?.[0]?.finishReason };
    } catch (err) {
      console.error(`OCR transcription failed (attempt ${attempt + 1}/${retries + 1}):`, err);
      if (attempt < retries) {
        await sleep(getRetryDelayMs(err, attempt));
      } else {
        throw err;
      }
    }
  }
  throw new Error("OCR transcription failed");
}

async function transcribe(
  mimeType: string,
  dataBase64: string
): Promise<{ text: string; truncated: boolean }> {
  const filePart = { inlineData: { mimeType, data: dataBase64 } };

  const { text, finishReason } = await callGemini([
    { text: TRANSCRIBE_PROMPT },
    filePart,
  ]);

  const truncated = finishReason === "MAX_TOKENS" || text.length > MAX_TEXT_CHARS;
  if (truncated) {
    console.warn(
      `OCR transcription for this page hit its ceiling (finishReason=${finishReason}, ${text.length} chars) — likely a repetition loop, capping output.`
    );
  }

  return { text: text.slice(0, MAX_TEXT_CHARS), truncated };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { fileName, mimeType, dataBase64 } = body as {
      fileName?: string;
      mimeType?: string;
      dataBase64?: string;
    };

    if (!mimeType || !dataBase64) {
      return NextResponse.json(
        { error: "mimeType and dataBase64 are required" },
        { status: 400 }
      );
    }

    const { text: fileText, truncated } = await transcribe(mimeType, dataBase64);

    return NextResponse.json({ fileText, truncated } satisfies OcrResponse);
  } catch (error) {
    console.error("OCR error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to transcribe document",
      },
      { status: 500 }
    );
  }
}