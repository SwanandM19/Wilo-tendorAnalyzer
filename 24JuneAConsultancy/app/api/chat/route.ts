

// // app/api/chat/route.ts
// import { NextResponse } from "next/server";
// import { GoogleGenAI } from "@google/genai";

// const apiKey = process.env.GEMINI_API_KEY;
// if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
// const ai = new GoogleGenAI({ apiKey });

// type ChatMessage = {
//   role: "user" | "assistant";
//   content: string;
// };

// type ChatFile = {
//   fileName: string;
//   fileText: string;
// };

// type FileAnswer = {
//   fileName: string;
//   answer: string;
// };

// function sleep(ms: number) {
//   return new Promise((r) => setTimeout(r, ms));
// }

// function cleanText(text: string, limit = 12000): string {
//   return text.replace(/\s+/g, " ").trim().slice(0, limit);
// }

// function buildHistory(history: ChatMessage[], limit = 6): string {
//   const recent = history.slice(-limit);
//   return recent
//     .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
//     .join("\n");
// }

// async function askOneFile(
//   fileName: string,
//   fileText: string,
//   question: string,
//   historyText: string,
//   retries = 2
// ): Promise<string> {
//   const prompt = `
// You are a technical assistant helping a pump manufacturer's sales and engineering team analyze tender documents.

// You are reading ONLY this one file:
// ${fileName}

// STRICT RULES:
// - Answer the user question ONLY from this file
// - If the answer is not present in this file, say exactly: Not found in this file
// - Do NOT guess
// - Do NOT use outside knowledge
// - Be precise and concise
// - If found, mention the exact value/details from this file only
// - Keep units if present

// ${historyText ? `Conversation so far:\n${historyText}\n` : ""}

// File content:
// ${fileText}

// User question:
// ${question}

// Answer from this file only:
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
//     } catch (err: unknown) {
//       console.error(`Chat per-file failed for ${fileName} (attempt ${attempt + 1}):`, err);

//       if (attempt < retries) {
//         let waitMs = 5000 * (attempt + 1);
//         const msg = err instanceof Error ? err.message : String(err);
//         const retryMatch = msg.match(/"retryDelay":"(\d+)s"/);
//         if (retryMatch) {
//           waitMs = (parseInt(retryMatch[1], 10) + 2) * 1000;
//         }
//         console.log(`  Retrying ${fileName} in ${Math.round(waitMs / 1000)}s...`);
//         await sleep(waitMs);
//       }
//     }
//   }

//   return "Not found in this file";
// }

// async function combineFileAnswers(
//   question: string,
//   fileAnswers: FileAnswer[],
//   historyText: string,
//   retries = 2
// ): Promise<string> {
//   const combined = fileAnswers
//     .map((f, i) => `File ${i + 1}: ${f.fileName}\nAnswer: ${f.answer}`)
//     .join("\n\n---\n\n");

//   const prompt = `
// You are a technical assistant helping a pump manufacturer's sales and engineering team analyze tender documents.

// You have been given per-file answers for the same user question.

// STRICT RULES:
// - Combine the answers into one final response
// - Use ONLY the per-file answers below
// - Do NOT invent or infer beyond them
// - If all files say the information is missing, say exactly: This information is not available in the uploaded documents.
// - If only some files contain the answer, clearly mention which files contain it
// - If files contain different values, present them separately by file and do not reconcile by guessing
// - Be concise, accurate, and grounded

// ${historyText ? `Conversation so far:\n${historyText}\n` : ""}

// User question:
// ${question}

// Per-file answers:
// ${combined}

// Final answer:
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
//     } catch (err: unknown) {
//       console.error(`Chat combine failed (attempt ${attempt + 1}):`, err);

//       if (attempt < retries) {
//         let waitMs = 5000 * (attempt + 1);
//         const msg = err instanceof Error ? err.message : String(err);
//         const retryMatch = msg.match(/"retryDelay":"(\d+)s"/);
//         if (retryMatch) {
//           waitMs = (parseInt(retryMatch[1], 10) + 2) * 1000;
//         }
//         console.log(`  Retrying final combine in ${Math.round(waitMs / 1000)}s...`);
//         await sleep(waitMs);
//       }
//     }
//   }

//   return "This information is not available in the uploaded documents.";
// }

// export async function POST(req: Request) {
//   try {
//     const body = await req.json();

//     const {
//       question,
//       files,
//       history = [],
//       pdfText,
//     }: {
//       question: string;
//       files?: ChatFile[];
//       history?: ChatMessage[];
//       pdfText?: string;
//     } = body;

//     if (!question?.trim()) {
//       return NextResponse.json({ error: "Question is required" }, { status: 400 });
//     }

//     let chatFiles: ChatFile[] = [];

//     if (files && Array.isArray(files) && files.length > 0) {
//       chatFiles = files.filter((f) => f.fileName && f.fileText?.trim());
//     } else if (pdfText) {
//       chatFiles = [{ fileName: "Document", fileText: pdfText }];
//     }

//     if (chatFiles.length === 0) {
//       return NextResponse.json({ error: "No file content provided" }, { status: 400 });
//     }

//     const historyText = buildHistory(history);

//     console.log(`Starting chat: ${chatFiles.length} file(s) + 1 combine = ${chatFiles.length + 1} total calls`);

//     const fileAnswers: FileAnswer[] = [];

//     for (const file of chatFiles) {
//       console.log(`  Reading file for chat: ${file.fileName}`);
//       const cleanedText = cleanText(file.fileText, 12000);
//       const answer = await askOneFile(file.fileName, cleanedText, question, historyText);
//       fileAnswers.push({
//         fileName: file.fileName,
//         answer,
//       });
//       console.log(`  Done file: ${file.fileName}`);

//       if (fileAnswers.length < chatFiles.length) {
//         await sleep(1500);
//       }
//     }

//     let finalAnswer = "";
//     if (chatFiles.length === 1) {
//       finalAnswer =
//         fileAnswers[0]?.answer === "Not found in this file"
//           ? "This information is not available in the uploaded documents."
//           : fileAnswers[0].answer;
//     } else {
//       await sleep(1500);
//       finalAnswer = await combineFileAnswers(question, fileAnswers, historyText);
//     }

//     return NextResponse.json({
//       answer: finalAnswer,
//       fileAnswers,
//       totalCallsMade: chatFiles.length === 1 ? 1 : chatFiles.length + 1,
//     });
//   } catch (error) {
//     console.error("Chat error:", error);
//     return NextResponse.json(
//       {
//         error: error instanceof Error ? error.message : "Chat failed",
//       },
//       { status: 500 }
//     );
//   }
// }



// app/api/chat/route.ts
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
const ai = new GoogleGenAI({ apiKey });

// ─── Pricing ──────────────────────────────────────────────────────────────────

const PRICE_INPUT_PER_M  = 0.30;
const PRICE_OUTPUT_PER_M = 2.50;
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

function trackUsage(
  response: Awaited<ReturnType<typeof ai.models.generateContent>>,
  label: string
) {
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

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatFile = {
  fileName: string;
  fileText: string;
};

type FileAnswer = {
  fileName: string;
  answer: string;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function cleanText(text: string, limit = 12000): string {
  return text.replace(/\s+/g, " ").trim().slice(0, limit);
}

function buildHistory(history: ChatMessage[], limit = 6): string {
  return history
    .slice(-limit)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n");
}

async function askOneFile(
  fileName: string,
  fileText: string,
  question: string,
  historyText: string,
  retries = 2
): Promise<string> {
  const prompt = `
You are a technical assistant helping a pump manufacturer's sales and engineering team analyze tender documents.

You are reading ONLY this one file:
${fileName}

STRICT RULES:
- Answer the user question ONLY from this file
- If the answer is not present in this file, say exactly: Not found in this file
- Do NOT guess
- Do NOT use outside knowledge
- Be precise and concise
- If found, mention the exact value/details from this file only
- Keep units if present

${historyText ? `Conversation so far:\n${historyText}\n` : ""}

File content:
${fileText}

User question:
${question}

Answer from this file only:
`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      trackUsage(response, `askOneFile: ${fileName}`);

      const text = response.text?.trim();
      if (!text) throw new Error("Empty response");
      return text;
    } catch (err: unknown) {
      console.error(`Chat per-file failed for ${fileName} (attempt ${attempt + 1}):`, err);

      if (attempt < retries) {
        let waitMs = 5000 * (attempt + 1);
        const msg = err instanceof Error ? err.message : String(err);
        const retryMatch = msg.match(/"retryDelay":"(\d+)s"/);
        if (retryMatch) waitMs = (parseInt(retryMatch[1], 10) + 2) * 1000;
        console.log(`  Retrying ${fileName} in ${Math.round(waitMs / 1000)}s...`);
        await sleep(waitMs);
      }
    }
  }

  return "Not found in this file";
}

async function combineFileAnswers(
  question: string,
  fileAnswers: FileAnswer[],
  historyText: string,
  retries = 2
): Promise<string> {
  const combined = fileAnswers
    .map((f, i) => `File ${i + 1}: ${f.fileName}\nAnswer: ${f.answer}`)
    .join("\n\n---\n\n");

  const prompt = `
You are a technical assistant helping a pump manufacturer's sales and engineering team analyze tender documents.

You have been given per-file answers for the same user question.

STRICT RULES:
- Combine the answers into one final response
- Use ONLY the per-file answers below
- Do NOT invent or infer beyond them
- If all files say the information is missing, say exactly: This information is not available in the uploaded documents.
- If only some files contain the answer, clearly mention which files contain it
- If files contain different values, present them separately by file and do not reconcile by guessing
- Be concise, accurate, and grounded

${historyText ? `Conversation so far:\n${historyText}\n` : ""}

User question:
${question}

Per-file answers:
${combined}

Final answer:
`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      trackUsage(response, "combineFileAnswers");

      const text = response.text?.trim();
      if (!text) throw new Error("Empty response");
      return text;
    } catch (err: unknown) {
      console.error(`Chat combine failed (attempt ${attempt + 1}):`, err);

      if (attempt < retries) {
        let waitMs = 5000 * (attempt + 1);
        const msg = err instanceof Error ? err.message : String(err);
        const retryMatch = msg.match(/"retryDelay":"(\d+)s"/);
        if (retryMatch) waitMs = (parseInt(retryMatch[1], 10) + 2) * 1000;
        console.log(`  Retrying final combine in ${Math.round(waitMs / 1000)}s...`);
        await sleep(waitMs);
      }
    }
  }

  return "This information is not available in the uploaded documents.";
}

// ─── POST Handler ─────────────────────────────────────────────────────────────

export async function POST(req: Request) {
  // Reset per-request
  sessionUsage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };

  try {
    const body = await req.json();

    const {
      question,
      files,
      history = [],
      pdfText,
    }: {
      question: string;
      files?: ChatFile[];
      history?: ChatMessage[];
      pdfText?: string;
    } = body;

    if (!question?.trim()) {
      return NextResponse.json({ error: "Question is required" }, { status: 400 });
    }

    let chatFiles: ChatFile[] = [];

    if (files && Array.isArray(files) && files.length > 0) {
      chatFiles = files.filter((f) => f.fileName && f.fileText?.trim());
    } else if (pdfText) {
      chatFiles = [{ fileName: "Document", fileText: pdfText }];
    }

    if (chatFiles.length === 0) {
      return NextResponse.json({ error: "No file content provided" }, { status: 400 });
    }

    const historyText = buildHistory(history);
    const totalExpectedCalls = chatFiles.length === 1 ? 1 : chatFiles.length + 1;

    console.log(`\n${"═".repeat(55)}`);
    console.log(`  CHAT START`);
    console.log(`  Files       : ${chatFiles.length}`);
    console.log(`  Total calls : ${totalExpectedCalls} (${chatFiles.length} file + ${chatFiles.length > 1 ? "1 combine" : "0 combine"})`);
    console.log(`  Question    : "${question.slice(0, 60)}${question.length > 60 ? "…" : ""}"`);
    console.log(`  Model       : gemini-2.5-flash`);
    console.log(`${"═".repeat(55)}\n`);

    const fileAnswers: FileAnswer[] = [];

    // ── Step 1: Per-file answers ──────────────────────────────────────────
    for (const file of chatFiles) {
      console.log(`► Reading file: ${file.fileName}`);
      const cleanedText = cleanText(file.fileText, 12000);
      const answer = await askOneFile(file.fileName, cleanedText, question, historyText);
      fileAnswers.push({ fileName: file.fileName, answer });
      console.log(`  Done: ${file.fileName}`);

      if (fileAnswers.length < chatFiles.length) await sleep(1500);
    }

    // ── Step 2: Combine or pass through ──────────────────────────────────
    let finalAnswer = "";
    let totalCallsMade = chatFiles.length;

    if (chatFiles.length === 1) {
      finalAnswer =
        fileAnswers[0]?.answer === "Not found in this file"
          ? "This information is not available in the uploaded documents."
          : fileAnswers[0].answer;
      console.log("  Single file — skipping combine call.");
    } else {
      console.log("► Combining file answers...");
      await sleep(1500);
      finalAnswer = await combineFileAnswers(question, fileAnswers, historyText);
      totalCallsMade++;
    }

    // ── Final summary ─────────────────────────────────────────────────────
    printUsageSummary("CHAT REQUEST TOTAL", sessionUsage);
    console.log(`  Total API calls made: ${totalCallsMade}`);

    const { usd, inr } = calculateCost(sessionUsage);

    return NextResponse.json({
      answer: finalAnswer,
      fileAnswers,
      totalCallsMade,
      tokenUsage: sessionUsage,
      costUSD: `$${usd.toFixed(6)}`,
      costINR: `₹${inr.toFixed(4)}`,
    });

  } catch (error) {
    console.error("Chat error:", error);
    printUsageSummary("SESSION (errored)", sessionUsage);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Chat failed" },
      { status: 500 }
    );
  }
}