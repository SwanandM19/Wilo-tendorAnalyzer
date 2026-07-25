// // app/api/chat/route.ts
// import { NextResponse } from "next/server";
// import { GoogleGenAI } from "@google/genai";

// const ai = new GoogleGenAI({
//   apiKey: process.env.GEMINI_API_KEY!,
// });

// type ChatMessage = {
//   role: "user" | "assistant";
//   content: string;
// };

// export async function POST(req: Request) {
//   try {
//     const { question, pdfText, history } = await req.json();

//     if (!question || typeof question !== "string") {
//       return NextResponse.json(
//         { error: "Missing question" },
//         { status: 400 }
//       );
//     }

//     if (!pdfText || typeof pdfText !== "string") {
//       return NextResponse.json(
//         { error: "Missing pdfText" },
//         { status: 400 }
//       );
//     }

//     const cleanedQuestion = question.trim();
//     const cleanedPdfText = pdfText.trim();

//     if (!cleanedQuestion) {
//       return NextResponse.json(
//         { error: "Empty question" },
//         { status: 400 }
//       );
//     }

//     if (!cleanedPdfText) {
//       return NextResponse.json(
//         { error: "Empty PDF text" },
//         { status: 400 }
//       );
//     }

//     const conversation = Array.isArray(history)
//       ? (history as ChatMessage[])
//           .slice(-8)
//           .map(
//             (msg) =>
//               `${msg.role === "user" ? "User" : "Assistant"}: ${msg.content}`
//           )
//           .join("\n")
//       : "";

//     const prompt = `
// You are a helpful PDF assistant.

// Your job:
// - Answer the user's question only from the PDF text provided below
// - Sound natural, clear, and human
// - Keep answers concise but useful
// - If the answer is not present in the PDF, clearly say: "I could not find that in the PDF."
// - Do not guess
// - Do not invent facts
// - Do not use outside knowledge
// - If the user asks for a list, provide a short clean list
// - If the user asks for an explanation, explain in simple professional language

// Conversation so far:
// ${conversation || "No previous conversation"}

// PDF TEXT:
// ${cleanedPdfText}

// User question:
// ${cleanedQuestion}
// `;

//     const response = await ai.models.generateContent({
//       model: "gemini-2.5-flash",
//       contents: prompt,
//     });

//     const answer = response.text?.trim();

//     if (!answer) {
//       return NextResponse.json(
//         { error: "No answer generated" },
//         { status: 500 }
//       );
//     }

//     return NextResponse.json({ answer });
//   } catch (error) {
//     console.error("Chat generation error:", error);
//     return NextResponse.json(
//       { error: "Failed to answer question" },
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

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function cleanText(text: string, limit = 60000): string {
  return text.replace(/\s+/g, " ").trim().slice(0, limit);
}

function buildHistory(history: ChatMessage[], limit = 6): string {
  const recent = history.slice(-limit);
  return recent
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

      const text = response.text?.trim();
      if (!text) throw new Error("Empty response");
      return text;
    } catch (err: unknown) {
      console.error(`Chat per-file failed for ${fileName} (attempt ${attempt + 1}):`, err);

      if (attempt < retries) {
        let waitMs = 5000 * (attempt + 1);
        const msg = err instanceof Error ? err.message : String(err);
        const retryMatch = msg.match(/"retryDelay":"(\d+)s"/);
        if (retryMatch) {
          waitMs = (parseInt(retryMatch[1], 10) + 2) * 1000;
        }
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

      const text = response.text?.trim();
      if (!text) throw new Error("Empty response");
      return text;
    } catch (err: unknown) {
      console.error(`Chat combine failed (attempt ${attempt + 1}):`, err);

      if (attempt < retries) {
        let waitMs = 5000 * (attempt + 1);
        const msg = err instanceof Error ? err.message : String(err);
        const retryMatch = msg.match(/"retryDelay":"(\d+)s"/);
        if (retryMatch) {
          waitMs = (parseInt(retryMatch[1], 10) + 2) * 1000;
        }
        console.log(`  Retrying final combine in ${Math.round(waitMs / 1000)}s...`);
        await sleep(waitMs);
      }
    }
  }

  return "This information is not available in the uploaded documents.";
}

export async function POST(req: Request) {
  try {
    let body: {
      question: string;
      files?: ChatFile[];
      history?: ChatMessage[];
      pdfText?: string;
    };

    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const {
      question,
      files,
      history = [],
      pdfText,
    } = body;

    if (!question || typeof question !== "string") {
      return NextResponse.json({ error: "question is required" }, { status: 400 });
    }

    if (!question.trim()) {
      return NextResponse.json({ error: "Question cannot be empty" }, { status: 400 });
    }

    let chatFiles: ChatFile[] = [];

    if (files && Array.isArray(files) && files.length > 0) {
      chatFiles = files.filter((f) => f.fileName && f.fileText?.trim());
    } else if (pdfText) {
      if (!pdfText.trim()) {
        return NextResponse.json({ error: "pdfText is empty" }, { status: 400 });
      }
      chatFiles = [{ fileName: "Document", fileText: pdfText }];
    }

    if (chatFiles.length === 0) {
      return NextResponse.json({ error: "No file content provided. Send files[] or pdfText." }, { status: 400 });
    }

    const historyText = buildHistory(history);

    console.log(`Starting chat: ${chatFiles.length} file(s) + 1 combine = ${chatFiles.length + 1} total calls`);

    const fileAnswers: FileAnswer[] = [];

    for (const file of chatFiles) {
      console.log(`  Reading file for chat: ${file.fileName}`);
      const cleanedText = cleanText(file.fileText, 60000);
      console.log(
        `  [chat debug] ${file.fileName}: raw=${file.fileText.length} chars, sent-to-model=${cleanedText.length} chars` +
          (file.fileText.length > cleanedText.length ? " (TRUNCATED)" : ""),
      );
      const answer = await askOneFile(file.fileName, cleanedText, question, historyText);
      fileAnswers.push({
        fileName: file.fileName,
        answer,
      });
      console.log(`  Done file: ${file.fileName}`);

      if (fileAnswers.length < chatFiles.length) {
        await sleep(1500);
      }
    }

    let finalAnswer = "";
    if (chatFiles.length === 1) {
      finalAnswer =
        fileAnswers[0]?.answer === "Not found in this file"
          ? "This information is not available in the uploaded documents."
          : fileAnswers[0].answer;
    } else {
      await sleep(1500);
      finalAnswer = await combineFileAnswers(question, fileAnswers, historyText);
    }

    return NextResponse.json({
      answer: finalAnswer,
      fileAnswers,
      totalCallsMade: chatFiles.length === 1 ? 1 : chatFiles.length + 1,
    });
  } catch (error) {
    console.error("Chat error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Chat failed",
      },
      { status: 500 }
    );
  }
}