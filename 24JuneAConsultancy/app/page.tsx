// "use client";

// import { useEffect, useMemo, useRef, useState } from "react";
// import * as XLSX from "xlsx";
// import { extractPdfText } from "@/lib/extractPdfText";
// import {
//   IW_SCHEMA,
//   IW_SECTIONS,
//   WW_SCHEMA,
//   WW_SECTIONS,
//   BSC_HVAC_SCHEMA,
//   BSC_HVAC_SECTIONS,
// } from "@/lib/fixedTableSchema";
// import type { ExtractResponse, UploadedFile } from "@/app/api/extract/route";

// // ─── Types ─────────────────────────────────────────────────────────────────────

// type UploadedFileUI = {
//   id: string;
//   fileName: string;
//   fileText: string;
//   fileType: "pdf" | "excel";
//   pageCount?: number;
//   status: "ready" | "processing" | "done" | "error";
// };

// type ChatMessage = {
//   role: "user" | "assistant";
//   content: string;
// };

// type ProgressState = {
//   totalCalls: number;
//   completedCalls: number;
//   currentFile: string;
//   isRunning: boolean;
// };

// type TenderType = "industry-water" | "wastewater" | "bsc-hvac";

// const TENDER_OPTIONS: { value: TenderType; label: string; desc: string; color: string }[] = [
//   {
//     value: "industry-water",
//     label: "Industry & Water",
//     desc: "Industrial water management, pump specifications, water treatment tenders",
//     color: "teal",
//   },
//   {
//     value: "wastewater",
//     label: "Wastewater",
//     desc: "Sewage treatment, effluent management, wastewater pump tenders",
//     color: "violet",
//   },
//   {
//     value: "bsc-hvac",
//     label: "BSC / HVAC",
//     desc: "Building services, HVAC systems, chiller and cooling tower tenders",
//     color: "amber",
//   },
// ];

// // ─── Excel text extractor ──────────────────────────────────────────────────────

// function extractExcelText(buffer: ArrayBuffer): string {
//   const workbook = XLSX.read(buffer, { type: "array" });
//   const lines: string[] = [];
//   for (const sheetName of workbook.SheetNames) {
//     const sheet = workbook.Sheets[sheetName];
//     const csv = XLSX.utils.sheet_to_csv(sheet);
//     lines.push(`[Sheet: ${sheetName}]`);
//     lines.push(csv);
//   }
//   return lines.join("\n");
// }

// // ─── Main Component ────────────────────────────────────────────────────────────

// export default function Home() {
//   const [mounted, setMounted] = useState(false);
//   const [theme, setTheme] = useState<"dark" | "light">("light");

//   // ── Step state: "setup" | "workspace" ─────────────────────────────────────
//   const [step, setStep] = useState<"setup" | "workspace">("setup");
//   const [tenderType, setTenderType] = useState<TenderType | null>(null);

//   const activeSchema =
//     tenderType === "wastewater"
//       ? WW_SCHEMA
//       : tenderType === "bsc-hvac"
//         ? BSC_HVAC_SCHEMA
//         : IW_SCHEMA;

//   const activeSections =
//     tenderType === "wastewater"
//       ? WW_SECTIONS
//       : tenderType === "bsc-hvac"
//         ? BSC_HVAC_SECTIONS
//         : IW_SECTIONS;

//   // Files
//   const [uploadedFiles, setUploadedFiles] = useState<UploadedFileUI[]>([]);
//   const fileInputRef = useRef<HTMLInputElement>(null);

//   // Extraction
//   const [extractedFields, setExtractedFields] = useState<Record<string, string> | null>(null);
//   const [missingFields, setMissingFields] = useState<ExtractResponse["missingFields"]>([]);
//   const [filesProcessed, setFilesProcessed] = useState<string[]>([]);
//   const [totalCallsMade, setTotalCallsMade] = useState(0);
//   const [extracting, setExtracting] = useState(false);
//   const [progress, setProgress] = useState<ProgressState>({
//     totalCalls: 0,
//     completedCalls: 0,
//     currentFile: "",
//     isRunning: false,
//   });

//   // Summary
//   const [summary, setSummary] = useState("");
//   const [summaryLoading, setSummaryLoading] = useState(false);
//   const [fileSummaries, setFileSummaries] = useState<{ fileName: string; summary: string }[]>([]);

//   // Chat
//   const [chat, setChat] = useState<ChatMessage[]>([]);
//   const [question, setQuestion] = useState("");
//   const [chatLoading, setChatLoading] = useState(false);

//   // UI
//   const [copiedKey, setCopiedKey] = useState("");
//   const [showRawSection, setShowRawSection] = useState<string | null>(null);
//   const [activeSection, setActiveSection] = useState<string>(IW_SECTIONS[0]);
//   useEffect(() => {
//     setActiveSection(activeSections[0] ?? "");
//   }, [activeSections]);

//   useEffect(() => {
//     setMounted(true);
//     const saved = localStorage.getItem("spectradoc-theme");
//     const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
//     const init =
//       saved === "dark" || saved === "light" ? (saved as "dark" | "light") : prefersDark ? "dark" : "light";
//     setTheme(init);
//     document.documentElement.classList.toggle("dark", init === "dark");
//   }, []);

//   useEffect(() => {
//     if (!mounted) return;
//     document.documentElement.classList.toggle("dark", theme === "dark");
//     localStorage.setItem("spectradoc-theme", theme);
//   }, [theme, mounted]);

//   const toggleTheme = () => setTheme((p) => (p === "dark" ? "light" : "dark"));

//   const safeCopy = async (text: string, key: string) => {
//     try {
//       await navigator.clipboard.writeText(text);
//       setCopiedKey(key);
//       setTimeout(() => setCopiedKey(""), 1600);
//     } catch {
//       alert("Failed to copy");
//     }
//   };

//   // ── File Upload Handler ────────────────────────────────────────────────────

//   const handleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
//     const selected = Array.from(e.target.files ?? []);
//     if (!selected.length) return;

//     for (const file of selected) {
//       const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
//       const isPdf = file.type === "application/pdf";
//       const isExcel =
//         file.name.endsWith(".xlsx") ||
//         file.name.endsWith(".xls") ||
//         file.name.endsWith(".csv");

//       if (!isPdf && !isExcel) {
//         alert(`Skipping unsupported file: ${file.name}. Only PDF, XLSX, XLS, CSV are supported.`);
//         continue;
//       }

//       setUploadedFiles((prev) => [
//         ...prev,
//         { id, fileName: file.name, fileText: "", fileType: isPdf ? "pdf" : "excel", status: "processing" },
//       ]);

//       try {
//         let text = "";
//         let pageCount: number | undefined;
//         if (isPdf) {
//           const result = await extractPdfText(file);
//           text = result.fullText;
//           pageCount = result.totalPages;
//         } else {
//           const buffer = await file.arrayBuffer();
//           text = extractExcelText(buffer);
//         }
//         setUploadedFiles((prev) =>
//           prev.map((f) => (f.id === id ? { ...f, fileText: text, pageCount, status: "ready" } : f))
//         );
//       } catch {
//         setUploadedFiles((prev) =>
//           prev.map((f) => (f.id === id ? { ...f, status: "error" } : f))
//         );
//       }
//     }
//     if (fileInputRef.current) fileInputRef.current.value = "";
//   };

//   const removeFile = (id: string) => setUploadedFiles((prev) => prev.filter((f) => f.id !== id));

//   const readyFiles = uploadedFiles.filter((f) => f.status === "ready");
//   const CHUNKS_PER_FILE = Math.ceil(activeSchema.length / 50);
//   const estimatedCalls = readyFiles.length * CHUNKS_PER_FILE;

//   // ── Proceed to Workspace ───────────────────────────────────────────────────

//   const handleNext = () => {
//     if (!tenderType) { alert("Please select a tender type first."); return; }
//     if (readyFiles.length === 0) { alert("Please upload at least one file first."); return; }
//     setStep("workspace");
//   };

//   const handleBack = () => setStep("setup");

//   // ── Extract Handler ────────────────────────────────────────────────────────

//   const handleExtract = async () => {
//     if (readyFiles.length === 0) { alert("Please upload at least one file first."); return; }

//     setExtracting(true);
//     setExtractedFields(null);
//     setMissingFields([]);
//     setFilesProcessed([]);
//     setProgress({ totalCalls: estimatedCalls, completedCalls: 0, currentFile: readyFiles[0].fileName, isRunning: true });
//     setUploadedFiles((prev) => prev.map((f) => (f.status === "ready" ? { ...f, status: "processing" } : f)));

//     try {
//       const filesToSend: UploadedFile[] = readyFiles.map((f) => ({ fileName: f.fileName, fileText: f.fileText }));
//       const res = await fetch("/api/extract", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ files: filesToSend, tenderType }),
//       });
//       const result: ExtractResponse & { error?: string } = await res.json();
//       if (!res.ok) throw new Error(result.error || "Extraction failed");
//       setExtractedFields(result.fields ?? null);
//       setMissingFields(result.missingFields ?? []);
//       setFilesProcessed(result.filesProcessed ?? []);
//       setTotalCallsMade(result.totalCallsMade ?? 0);
//       setProgress((p) => ({ ...p, completedCalls: result.totalCallsMade ?? estimatedCalls, isRunning: false }));
//       setUploadedFiles((prev) => prev.map((f) => (f.status === "processing" ? { ...f, status: "done" } : f)));
//     } catch (error) {
//       alert(error instanceof Error ? error.message : "Extraction failed");
//       setUploadedFiles((prev) => prev.map((f) => (f.status === "processing" ? { ...f, status: "ready" } : f)));
//       setProgress((p) => ({ ...p, isRunning: false }));
//     } finally {
//       setExtracting(false);
//     }
//   };

//   // ── Summary Handler ────────────────────────────────────────────────────────

//   const handleSummary = async () => {
//     const filesToSummarize = uploadedFiles.filter((f) => f.fileText && f.status !== "error");
//     if (filesToSummarize.length === 0) { alert("Upload files first"); return; }
//     setSummaryLoading(true);
//     setSummary("");
//     try {
//       const res = await fetch("/api/summary", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           files: filesToSummarize.map((f) => ({ fileName: f.fileName, fileText: f.fileText })),
//           tenderType,
//         }),
//       });
//       const result = await res.json();
//       if (!res.ok) throw new Error(result.error || "Summary failed");
//       setSummary(result.unifiedSummary || result.summary || "");
//       setFileSummaries(result.fileSummaries ?? []);
//     } catch (error) {
//       alert(error instanceof Error ? error.message : "Summary failed");
//     } finally {
//       setSummaryLoading(false);
//     }
//   };

//   // ── Chat Handler ───────────────────────────────────────────────────────────

//   const handleChat = async () => {
//     if (!question.trim()) return;
//     const chatFiles = uploadedFiles.filter((f) => f.fileText && f.status !== "error");
//     if (chatFiles.length === 0) { alert("Upload files first"); return; }
//     const userMsg: ChatMessage = { role: "user", content: question.trim() };
//     setChat((p) => [...p, userMsg]);
//     setQuestion("");
//     setChatLoading(true);
//     try {
//       const res = await fetch("/api/chat", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           question: userMsg.content,
//           files: chatFiles.map((f) => ({ fileName: f.fileName, fileText: f.fileText })),
//           history: [...chat, userMsg],
//           tenderType,
//         }),
//       });
//       const result = await res.json();
//       if (!res.ok) throw new Error(result.error || "Chat failed");
//       setChat((p) => [...p, { role: "assistant", content: result.answer }]);
//     } catch (error) {
//       setChat((p) => [...p, { role: "assistant", content: `Error: ${error instanceof Error ? error.message : "Chat failed"}` }]);
//     } finally {
//       setChatLoading(false);
//     }
//   };

//   // ── Download Excel ─────────────────────────────────────────────────────────

//   const handleDownloadExcel = () => {
//     if (!extractedFields) { alert("Extract data first before downloading."); return; }
//     const workbook = XLSX.utils.book_new();
//     const generatedOn = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
//     const aoa: unknown[][] = [];
//     aoa.push([TENDER_OPTIONS.find((t) => t.value === tenderType)?.label.toUpperCase() ?? "TENDER"]);
//     aoa.push([]);
//     aoa.push(["Source Files:", filesProcessed.join(", ") || "—"]);
//     aoa.push(["Generated:", generatedOn]);
//     aoa.push(["Total API Calls Made:", totalCallsMade]);
//     aoa.push([]);
//     aoa.push(["Sr No", "Category", "Parameter", "Mandatory/Optional", "Extracted Value", "Status"]);
//     let srNo = 1;
//     for (const section of activeSections) {
//       const sectionFields = activeSchema.filter((f) => f.section === section);
//       if (sectionFields.length === 0) continue;
//       aoa.push(["", section, "", "", "", ""]);
//       for (const f of sectionFields) {
//         const value = extractedFields[f.key] ?? "Not found";
//         const status = value === "Not found" ? (f.required ? "⚠ Missing" : "—") : "✓ Found";
//         aoa.push([srNo++, section, f.label, f.required ? "Mandatory" : "Optional", value, status]);
//       }
//     }
//     const mainSheet = XLSX.utils.aoa_to_sheet(aoa);
//     mainSheet["!cols"] = [{ wch: 7 }, { wch: 22 }, { wch: 52 }, { wch: 18 }, { wch: 45 }, { wch: 12 }];
//     XLSX.utils.book_append_sheet(workbook, mainSheet, "Extracted Fields");

//     const missingRows = missingFields.length > 0
//       ? missingFields.map((m, i) => ({ "Sr No": i + 1, "Field Name": m.label, Section: m.section, "Action Needed": "Fill from vendor / spec sheet" }))
//       : [{ "Sr No": 1, "Field Name": "—", Section: "—", "Action Needed": "No missing required fields" }];
//     const missingSheet = XLSX.utils.json_to_sheet(missingRows);
//     missingSheet["!cols"] = [{ wch: 7 }, { wch: 52 }, { wch: 26 }, { wch: 36 }];
//     XLSX.utils.book_append_sheet(workbook, missingSheet, "Missing Fields");

//     const summaryAoa: unknown[][] = [];
//     summaryAoa.push(["UNIFIED TENDER SUMMARY"]);
//     summaryAoa.push([]);
//     if (summary) {
//       summary.split("\n").filter(Boolean).forEach((line) => summaryAoa.push([line.trim()]));
//     } else {
//       summaryAoa.push(["No summary generated yet."]);
//     }
//     if (fileSummaries.length > 0) {
//       summaryAoa.push([]);
//       summaryAoa.push(["─── INDIVIDUAL FILE SUMMARIES ───"]);
//       for (const fs of fileSummaries) {
//         summaryAoa.push([]);
//         summaryAoa.push([`FILE: ${fs.fileName}`]);
//         fs.summary.split("\n").filter(Boolean).forEach((line) => summaryAoa.push([line.trim()]));
//       }
//     }
//     const summarySheet = XLSX.utils.aoa_to_sheet(summaryAoa);
//     summarySheet["!cols"] = [{ wch: 120 }];
//     XLSX.utils.book_append_sheet(workbook, summarySheet, "Executive Summary");

//     const filesSheet = XLSX.utils.json_to_sheet(
//       uploadedFiles.map((f, i) => ({ "Sr No": i + 1, "File Name": f.fileName, Type: f.fileType.toUpperCase(), Pages: f.pageCount ?? "—", Status: f.status }))
//     );
//     filesSheet["!cols"] = [{ wch: 7 }, { wch: 45 }, { wch: 10 }, { wch: 8 }, { wch: 12 }];
//     XLSX.utils.book_append_sheet(workbook, filesSheet, "Files Processed");

//     const baseName = uploadedFiles[0]?.fileName.replace(/\.(pdf|xlsx|xls|csv)$/i, "") ?? "spectradoc-output";
//     XLSX.writeFile(workbook, `${baseName}-extracted.xlsx`);
//   };

//   // ── Memos ──────────────────────────────────────────────────────────────────

//   const summaryParagraphs = useMemo(() => summary.split("\n").map((l) => l.trim()).filter(Boolean), [summary]);
//   const sectionFields = useMemo(
//     () => activeSchema.filter((f) => f.section === activeSection),
//     [activeSchema, activeSection]
//   ); const progressPercent = progress.totalCalls > 0 ? Math.round((progress.completedCalls / progress.totalCalls) * 100) : 0;
//   const selectedTender = TENDER_OPTIONS.find((t) => t.value === tenderType);

//   if (!mounted) return null;

//   return (
//     <main className="min-h-screen bg-[#f6f3ee] text-[#1f1b17] transition-colors duration-300 dark:bg-[#0b0b0c] dark:text-[#f4efe8]">
//       <div className="mx-auto max-w-[1600px] px-4 py-4 lg:px-6 lg:py-6">

//         {/* ── Header ── */}
//         <header className="sticky top-3 z-30 mb-6 rounded-[28px] border border-black/10 bg-white/85 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.08)] backdrop-blur-xl dark:border-white/10 dark:bg-[#141415]/85">
//           <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
//             <div className="flex min-w-0 items-center gap-3">
//               <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-teal-500/20 bg-teal-500/10 text-lg font-bold text-teal-700 dark:text-teal-300">
//                 S
//               </div>
//               <div className="min-w-0">
//                 <h1 className="truncate text-xl font-semibold tracking-tight lg:text-2xl">SpectraDoc</h1>
//                 <p className="truncate text-sm text-[#6d665f] dark:text-[#9c948a]">
//                   Multi-file tender extraction — 201 fields from PDF & Excel files
//                 </p>
//               </div>
//             </div>
//             <div className="flex flex-wrap items-center gap-3">
//               {step === "workspace" && (
//                 <button
//                   onClick={handleBack}
//                   className="rounded-full border border-black/10 bg-[#f6f3ee] px-4 py-2 text-sm font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                 >
//                   ← Back
//                 </button>
//               )}
//               <button
//                 onClick={toggleTheme}
//                 className="rounded-full border border-black/10 bg-[#f6f3ee] px-4 py-2 text-sm font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//               >
//                 {theme === "dark" ? "Switch to light" : "Switch to dark"}
//               </button>
//             </div>
//           </div>
//         </header>

//         {/* ══════════════════════════════════════════════════════════════════════
//             STEP 1 — SETUP: Tender type selector + file upload
//         ══════════════════════════════════════════════════════════════════════ */}
//         {step === "setup" && (
//           <div className="mx-auto max-w-2xl">
//             <Card>
//               {/* Title */}
//               <div className="mb-8 text-center">
//                 <p className="mb-2 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
//                   Step 1 of 2 — Configure
//                 </p>
//                 <h2 className="text-2xl font-semibold tracking-tight">New Tender Analysis</h2>
//                 <p className="mt-2 text-sm leading-6 text-[#6d665f] dark:text-[#9c948a]">
//                   Select the tender type, then upload your files to get started.
//                 </p>
//               </div>

//               {/* ── Tender Type Selection ── */}
//               <div className="mb-8">
//                 <p className="mb-3 text-sm font-semibold">Select Tender Type</p>
//                 <div className="grid gap-3 sm:grid-cols-3">
//                   {TENDER_OPTIONS.map((opt) => {
//                     const isSelected = tenderType === opt.value;
//                     const colorMap: Record<string, string> = {
//                       teal: "border-teal-500 bg-teal-500/10 ring-2 ring-teal-500/30",
//                       violet: "border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/30",
//                       amber: "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30",
//                     };
//                     const dotMap: Record<string, string> = {
//                       teal: "bg-teal-500",
//                       violet: "bg-violet-500",
//                       amber: "bg-amber-500",
//                     };
//                     return (
//                       <button
//                         key={opt.value}
//                         onClick={() => setTenderType(opt.value)}
//                         className={`relative rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 ${isSelected
//                           ? colorMap[opt.color]
//                           : "border-black/10 bg-[#f7f4ef] hover:border-black/20 dark:border-white/10 dark:bg-[#1c1c1f] dark:hover:border-white/20"
//                           }`}
//                       >
//                         {isSelected && (
//                           <span className={`absolute right-3 top-3 h-2 w-2 rounded-full ${dotMap[opt.color]}`} />
//                         )}
//                         <p className="mb-1 text-sm font-semibold">{opt.label}</p>
//                         <p className="text-xs leading-5 text-[#6d665f] dark:text-[#9c948a]">{opt.desc}</p>
//                       </button>
//                     );
//                   })}
//                 </div>
//               </div>

//               {/* ── File Upload ── */}
//               <div className="mb-8">
//                 <p className="mb-3 text-sm font-semibold">Upload Tender Files</p>

//                 <label className="mb-4 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[20px] border-2 border-dashed border-black/15 bg-[#f1ece4] px-4 py-8 text-center transition hover:border-teal-500/40 hover:bg-[#ece4d9] dark:border-white/10 dark:bg-[#1c1c1f] dark:hover:border-teal-400/30">
//                   <div className="rounded-2xl bg-teal-600 px-5 py-2.5 text-sm font-medium text-white">
//                     + Add Files
//                   </div>
//                   <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                     PDF, XLSX, XLS, or CSV — multiple files supported
//                   </p>
//                   <input
//                     ref={fileInputRef}
//                     type="file"
//                     accept=".pdf,.xlsx,.xls,.csv"
//                     multiple
//                     onChange={handleFilesChange}
//                     className="hidden"
//                   />
//                 </label>

//                 {/* File list */}
//                 {uploadedFiles.length > 0 && (
//                   <div className="space-y-2">
//                     {uploadedFiles.map((f) => (
//                       <div
//                         key={f.id}
//                         className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-[#f7f4ef] px-4 py-3 dark:border-white/10 dark:bg-[#1c1c1f]"
//                       >
//                         <div className="flex min-w-0 items-center gap-3">
//                           <span
//                             className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${f.fileType === "pdf"
//                               ? "bg-red-500/10 text-red-600 dark:text-red-400"
//                               : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
//                               }`}
//                           >
//                             {f.fileType}
//                           </span>
//                           <div className="min-w-0">
//                             <p className="truncate text-sm font-medium">{f.fileName}</p>
//                             <p className="text-xs text-[#6d665f] dark:text-[#9c948a]">
//                               {f.status === "processing"
//                                 ? "Reading..."
//                                 : f.status === "error"
//                                   ? "Error reading file"
//                                   : f.pageCount
//                                     ? `${f.pageCount} pages`
//                                     : "Ready"}
//                             </p>
//                           </div>
//                         </div>
//                         <div className="flex items-center gap-2">
//                           <span
//                             className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${f.status === "error"
//                               ? "bg-red-500/10 text-red-600 dark:text-red-400"
//                               : f.status === "processing"
//                                 ? "bg-amber-500/10 text-amber-600 dark:text-amber-300"
//                                 : "bg-black/5 text-[#6d665f] dark:bg-white/5 dark:text-[#9c948a]"
//                               }`}
//                           >
//                             {f.status}
//                           </span>
//                           <button onClick={() => removeFile(f.id)} className="text-xs text-red-500 hover:text-red-400">
//                             ✕
//                           </button>
//                         </div>
//                       </div>
//                     ))}
//                   </div>
//                 )}
//               </div>

//               {/* ── Next Button ── */}
//               <button
//                 onClick={handleNext}
//                 disabled={!tenderType || readyFiles.length === 0}
//                 className="w-full rounded-2xl bg-teal-600 py-3.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-40"
//               >
//                 {!tenderType
//                   ? "Select a tender type to continue"
//                   : readyFiles.length === 0
//                     ? "Upload at least one file to continue"
//                     : `Continue with ${readyFiles.length} file${readyFiles.length !== 1 ? "s" : ""} →`}
//               </button>
//             </Card>
//           </div>
//         )}

//         {/* ══════════════════════════════════════════════════════════════════════
//             STEP 2 — WORKSPACE: Tender info bar + 3 output panels
//         ══════════════════════════════════════════════════════════════════════ */}
//         {step === "workspace" && (
//           <div className="space-y-6">

//             {/* ── Sticky context bar: selected tender + files ── */}
//             <div className="rounded-[20px] border border-black/10 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#141415]">
//               <div className="flex flex-wrap items-center gap-4">
//                 {/* Tender type badge */}
//                 <div className="flex items-center gap-2">
//                   <span className="text-xs text-[#6d665f] dark:text-[#9c948a]">Tender Type</span>
//                   <span className="rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-xs font-semibold text-teal-700 dark:text-teal-300">
//                     {selectedTender?.label}
//                   </span>
//                 </div>
//                 <div className="h-4 w-px bg-black/10 dark:bg-white/10" />
//                 {/* Files */}
//                 <div className="flex flex-wrap items-center gap-2">
//                   <span className="text-xs text-[#6d665f] dark:text-[#9c948a]">Files</span>
//                   {uploadedFiles.map((f) => (
//                     <span
//                       key={f.id}
//                       className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${f.fileType === "pdf"
//                         ? "bg-red-500/10 text-red-700 dark:text-red-300"
//                         : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
//                         }`}
//                     >
//                       <span className="font-bold uppercase opacity-60">{f.fileType}</span>
//                       {f.fileName}
//                     </span>
//                   ))}
//                 </div>
//                 <div className="ml-auto">
//                   <span className="rounded-full border border-black/10 bg-[#f6f3ee] px-3 py-1 text-xs text-[#6d665f] dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]">
//                     {activeSchema.length} fields • {activeSections.length} sections                  </span>
//                 </div>
//               </div>
//             </div>

//             {/* ── 3 output panels ── */}
//             <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">

//               {/* LEFT: Extraction panel */}
//               <div className="space-y-6">

//                 {/* ── Extraction action card ── */}
//                 <Card>
//                   <div className="mb-5">
//                     <p className="mb-1 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
//                       Panel 1 — Field Extraction
//                     </p>
//                     <h2 className="text-xl font-semibold tracking-tight">Extract &amp; Export to Excel</h2>
//                     <p className="mt-1 text-sm leading-6 text-[#6d665f] dark:text-[#9c948a]">
//                       Extract all 201 fields from your uploaded files and download as a structured Excel workbook.
//                     </p>
//                   </div>

//                   {readyFiles.length > 0 && (
//                     <div className="mb-4 grid grid-cols-3 gap-3">
//                       <MiniCard title="Files Ready" text={`${readyFiles.length} file(s)`} />
//                       <MiniCard title="Fields" text={`${activeSchema.length} fields`} />                      <MiniCard title="Est. Calls" text={`~${estimatedCalls} calls`} />
//                     </div>
//                   )}

//                   <div className="flex flex-wrap gap-3">
//                     <button
//                       onClick={handleExtract}
//                       disabled={readyFiles.length === 0 || extracting}
//                       className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
//                     >
//                       {extracting
//                         ? `Extracting... (${progress.completedCalls}/${progress.totalCalls} calls)`
//                         : `Proceed to Extract`}
//                     </button>
//                     <button
//                       onClick={handleDownloadExcel}
//                       disabled={!extractedFields}
//                       className="rounded-2xl bg-amber-600 px-5 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
//                     >
//                       Download Excel
//                     </button>
//                   </div>

//                   {extracting && (
//                     <div className="mt-4">
//                       <div className="mb-2 flex items-center justify-between text-xs text-[#6d665f] dark:text-[#9c948a]">
//                         <span>Extracting {activeSchema.length} fields from {readyFiles.length} file(s)...</span>                        <span>{progressPercent}%</span>
//                       </div>
//                       <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
//                         <div className="h-2 rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${progressPercent || 5}%` }} />
//                       </div>
//                       <p className="mt-1 text-xs text-[#6d665f] dark:text-[#9c948a]">
//                         This may take 2–5 minutes. Please wait.
//                       </p>
//                     </div>
//                   )}

//                   {!extracting && totalCallsMade > 0 && (
//                     <div className="mt-4 rounded-2xl border border-teal-500/20 bg-teal-500/5 px-4 py-3 text-sm text-teal-700 dark:text-teal-300">
//                       ✓ Extraction complete — {totalCallsMade} API calls across {filesProcessed.length} file(s).
//                       {missingFields.length > 0 && (
//                         <span className="ml-2 text-amber-600 dark:text-amber-400">
//                           {missingFields.length} required field(s) not found.
//                         </span>
//                       )}
//                     </div>
//                   )}
//                 </Card>

//                 {/* ── Extracted fields table ── */}
//                 <Card>
//                   <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
//                     <div>
//                       <h3 className="text-lg font-semibold">Extracted Fields</h3>
//                       <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                         {extractedFields
//                           ? `${Object.values(extractedFields).filter((v) => v !== "Not found").length} of ${activeSchema.length} fields found` : "Extract data to see results here"}
//                       </p>
//                     </div>
//                     {extractedFields && (
//                       <button
//                         onClick={() => safeCopy(JSON.stringify(extractedFields, null, 2), "json")}
//                         className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-2 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                       >
//                         {copiedKey === "json" ? "Copied" : "Copy JSON"}
//                       </button>
//                     )}
//                   </div>

//                   <div className="mb-4 flex flex-wrap gap-2">
//                     {activeSections.map((s) => {
//                       const count = extractedFields
//                         ? activeSchema.filter((f) => f.section === s && extractedFields[f.key] !== "Not found").length
//                         : 0;
//                       const total = activeSchema.filter((f) => f.section === s).length;
//                       return (
//                         <button
//                           key={s}
//                           onClick={() => setActiveSection(s)}
//                           className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${activeSection === s
//                             ? "bg-teal-600 text-white"
//                             : "border border-black/10 bg-[#f7f4ef] text-[#6d665f] hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]"
//                             }`}
//                         >
//                           {s}
//                           {extractedFields && <span className="ml-1 opacity-70">{count}/{total}</span>}
//                         </button>
//                       );
//                     })}
//                   </div>

//                   {!extractedFields ? (
//                     <EmptyState text="No data extracted yet. Click Proceed to Extract above." />
//                   ) : (
//                     <div className="overflow-hidden rounded-2xl border border-black/10 dark:border-white/10">
//                       <div className="max-h-[600px] overflow-auto">
//                         <table className="w-full border-collapse text-sm">
//                           <thead>
//                             <tr className="border-b border-black/10 dark:border-white/10">
//                               <th className="bg-[#f7f4ef] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#6d665f] dark:bg-[#1c1c1f] dark:text-[#9c948a]">#</th>
//                               <th className="bg-[#f7f4ef] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#6d665f] dark:bg-[#1c1c1f] dark:text-[#9c948a]">Parameter</th>
//                               <th className="bg-[#f7f4ef] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-teal-700 dark:bg-[#1c1c1f] dark:text-teal-300">Extracted Value</th>
//                             </tr>
//                           </thead>
//                           <tbody>
//                             {sectionFields.map((f, idx) => {
//                               const value = extractedFields[f.key] ?? "Not found";
//                               const isNotFound = value === "Not found";
//                               return (
//                                 <tr key={f.key} className="border-b border-black/10 last:border-b-0 dark:border-white/10">
//                                   <td className="w-10 px-4 py-3 text-xs text-[#6d665f] dark:text-[#9c948a]">{idx + 1}</td>
//                                   <td className="w-[42%] bg-[#f7f4ef] px-4 py-3 align-top dark:bg-[#1c1c1f]">
//                                     <div className="flex flex-col gap-1">
//                                       <span className="font-medium text-[#1f1b17] dark:text-[#f4efe8]">{f.label}</span>
//                                       <div className="flex gap-1">
//                                         {f.required && (
//                                           <span className="inline-flex w-fit rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
//                                             Mandatory
//                                           </span>
//                                         )}
//                                         {!isNotFound && value.includes(" | ") && (
//                                           <span className="inline-flex w-fit rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-300">
//                                             Multi-source
//                                           </span>
//                                         )}
//                                       </div>
//                                     </div>
//                                   </td>
//                                   <td className="px-4 py-3 align-top">
//                                     <div className="flex items-start justify-between gap-3">
//                                       <span className={`leading-7 ${isNotFound ? "text-[#9c948a]" : "text-[#322c26] dark:text-[#e6ddd1]"}`}>
//                                         {value}
//                                       </span>
//                                       {!isNotFound && (
//                                         <button
//                                           onClick={() => safeCopy(value, `f-${f.key}`)}
//                                           className="shrink-0 rounded-full border border-black/10 bg-[#f7f4ef] px-2.5 py-1.5 text-[11px] font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                                         >
//                                           {copiedKey === `f-${f.key}` ? "Copied" : "Copy"}
//                                         </button>
//                                       )}
//                                     </div>
//                                   </td>
//                                 </tr>
//                               );
//                             })}
//                           </tbody>
//                         </table>
//                       </div>
//                     </div>
//                   )}

//                   {missingFields.length > 0 && (
//                     <div className="mt-4 rounded-2xl border border-red-500/20 bg-red-500/5 px-4 py-3">
//                       <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
//                         {missingFields.length} Required Field(s) Not Found
//                       </p>
//                       <div className="flex flex-wrap gap-2">
//                         {missingFields.map((m, i) => (
//                           <span key={i} className="rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1 text-xs text-red-600 dark:text-red-400">
//                             {m.label}
//                           </span>
//                         ))}
//                       </div>
//                     </div>
//                   )}
//                 </Card>
//               </div>

//               {/* RIGHT: Summary + Chat panels */}
//               <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">

//                 {/* ── Panel 2: Summary ── */}
//                 <Card>
//                   <div className="mb-4 flex items-start justify-between gap-3">
//                     <div>
//                       <p className="mb-1 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
//                         Panel 2 — Summary
//                       </p>
//                       <h3 className="text-lg font-semibold">Executive Summary</h3>
//                       <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                         AI-generated summary across all uploaded files
//                       </p>
//                     </div>
//                     <div className="flex gap-2">
//                       <button
//                         onClick={handleSummary}
//                         disabled={summaryLoading}
//                         className="rounded-2xl bg-violet-600 px-4 py-2 text-xs font-medium text-white transition hover:-translate-y-0.5 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
//                       >
//                         {summaryLoading ? "Generating..." : "Generate"}
//                       </button>
//                       {summary && (
//                         <button
//                           onClick={() => safeCopy(summary, "summary")}
//                           className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-2 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                         >
//                           {copiedKey === "summary" ? "Copied" : "Copy"}
//                         </button>
//                       )}
//                     </div>
//                   </div>
//                   {!summary ? (
//                     <EmptyState text="Click Generate to produce an AI summary of all uploaded files." />
//                   ) : (
//                     <div className="max-h-[280px] overflow-y-auto rounded-2xl border border-black/10 bg-[#f7f4ef] p-5 dark:border-white/10 dark:bg-[#1c1c1f]">
//                       <div className="space-y-4 text-sm leading-7 text-[#322c26] dark:text-[#e6ddd1]">
//                         {summaryParagraphs.map((p, i) => <p key={i}>{p}</p>)}
//                       </div>
//                     </div>
//                   )}
//                 </Card>

//                 {/* ── Panel 3: Chat ── */}
//                 <Card>
//                   <div className="mb-3">
//                     <p className="mb-1 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
//                       Panel 3 — Chat
//                     </p>
//                     <h3 className="text-lg font-semibold">Chat with Files</h3>
//                     <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                       Ask questions across all uploaded tender files
//                     </p>
//                   </div>
//                   <div className="mb-4 max-h-[320px] space-y-3 overflow-y-auto rounded-2xl border border-black/10 bg-[#f7f4ef] p-4 dark:border-white/10 dark:bg-[#1c1c1f]">
//                     {chat.length === 0 ? (
//                       <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                         Ask things like &quot;What is the rated flow?&quot; or &quot;Which files mention NFPA 20?&quot;
//                       </p>
//                     ) : (
//                       chat.map((msg, i) => (
//                         <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
//                           <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${msg.role === "user" ? "bg-cyan-600 text-white" : "border border-black/10 bg-white text-[#322c26] dark:border-white/10 dark:bg-[#121214] dark:text-[#e6ddd1]"}`}>
//                             {msg.content}
//                           </div>
//                         </div>
//                       ))
//                     )}
//                     {chatLoading && <p className="text-sm text-teal-600 dark:text-teal-300">Thinking...</p>}
//                   </div>
//                   <div className="flex gap-3">
//                     <input
//                       value={question}
//                       onChange={(e) => setQuestion(e.target.value)}
//                       onKeyDown={(e) => { if (e.key === "Enter") handleChat(); }}
//                       placeholder="Ask about the tender files..."
//                       className="flex-1 rounded-2xl border border-black/10 bg-[#f7f4ef] px-4 py-3 text-sm outline-none transition focus:border-cyan-500 dark:border-white/10 dark:bg-[#1c1c1f]"
//                     />
//                     <button
//                       onClick={handleChat}
//                       disabled={!question.trim() || uploadedFiles.length === 0 || chatLoading}
//                       className="rounded-2xl bg-cyan-600 px-4 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
//                     >
//                       Ask
//                     </button>
//                   </div>
//                 </Card>

//                 {/* ── Raw File Text ── */}
//                 <Card>
//                   <div className="mb-3">
//                     <h3 className="text-lg font-semibold">Raw File Text</h3>
//                     <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">View extracted text per file — for debugging</p>
//                   </div>
//                   {uploadedFiles.length === 0 ? (
//                     <EmptyState text="No files uploaded yet." />
//                   ) : (
//                     <div className="space-y-3">
//                       {uploadedFiles.map((f) => (
//                         <div key={f.id}>
//                           <div className="flex items-center justify-between gap-3">
//                             <span className="truncate text-sm font-medium">{f.fileName}</span>
//                             <div className="flex gap-2">
//                               <button onClick={() => safeCopy(f.fileText || "", `raw-${f.id}`)} className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-1.5 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]">
//                                 {copiedKey === `raw-${f.id}` ? "Copied" : "Copy"}
//                               </button>
//                               <button onClick={() => setShowRawSection((p) => (p === f.id ? null : f.id))} className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-1.5 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]">
//                                 {showRawSection === f.id ? "Hide" : "Show"}
//                               </button>
//                             </div>
//                           </div>
//                           {showRawSection === f.id && (
//                             <div className="mt-2 max-h-[200px] overflow-y-auto rounded-2xl border border-black/10 bg-[#f7f4ef] p-4 dark:border-white/10 dark:bg-[#1c1c1f]">
//                               <pre className="whitespace-pre-wrap text-xs leading-6 text-[#4a433c] dark:text-[#d0c6b9]">
//                                 {f.fileText || "No text extracted."}
//                               </pre>
//                             </div>
//                           )}
//                         </div>
//                       ))}
//                     </div>
//                   )}
//                 </Card>
//               </div>
//             </div>
//           </div>
//         )}

//       </div>
//     </main>
//   );
// }

// // ─── Shared UI Components ──────────────────────────────────────────────────────

// function Card({ children }: { children: React.ReactNode }) {
//   return (
//     <section className="rounded-[28px] border border-black/10 bg-white p-5 shadow-[0_18px_48px_rgba(0,0,0,0.08)] transition-colors duration-300 dark:border-white/10 dark:bg-[#141415] dark:shadow-[0_18px_48px_rgba(0,0,0,0.32)] lg:p-6">
//       {children}
//     </section>
//   );
// }

// function MiniCard({ title, text }: { title: string; text: string }) {
//   return (
//     <div className="rounded-2xl border border-black/10 bg-[#f7f4ef] p-4 dark:border-white/10 dark:bg-[#1c1c1f]">
//       <div className="mb-1 text-sm font-medium">{title}</div>
//       <div className="text-sm leading-6 text-[#6d665f] dark:text-[#9c948a]">{text}</div>
//     </div>
//   );
// }

// function EmptyState({ text }: { text: string }) {
//   return (
//     <div className="rounded-2xl border border-dashed border-black/10 bg-[#f7f4ef] px-4 py-8 text-center text-sm text-[#6d665f] dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]">
//       {text}
//     </div>
//   );
// }

// "use client";

// import { useEffect, useMemo, useRef, useState } from "react";
// import * as XLSX from "xlsx";
// import { extractPdfText } from "@/lib/extractPdfText";
// import {
//   IW_SCHEMA,
//   IW_SECTIONS,
//   WW_SCHEMA,
//   WW_SECTIONS,
//   BSC_HVAC_SCHEMA,
//   BSC_HVAC_SECTIONS,
// } from "@/lib/fixedTableSchema";
// import type { ExtractResponse, UploadedFile } from "@/app/api/extract/route";

// // ─── Types ─────────────────────────────────────────────────────────────────────

// type UploadedFileUI = {
//   id: string;
//   fileName: string;
//   fileText: string;
//   fileType: "pdf" | "excel";
//   pageCount?: number;
//   status: "ready" | "processing" | "done" | "error";
// };

// type ChatMessage = {
//   role: "user" | "assistant";
//   content: string;
// };

// type ProgressState = {
//   totalCalls: number;
//   completedCalls: number;
//   currentFile: string;
//   isRunning: boolean;
// };

// type TenderType = " Industry & Water Mgmt" | "wastewater" | "bsc-hvac";

// const TENDER_OPTIONS: {
//   value: TenderType;
//   label: string;
//   desc: string;
//   color: string;
// }[] = [
//   {
//     value: " Industry & Water Mgmt",
//     label: " Industry & Water Mgmt",
//     desc: "Industrial water management, pump specifications, water treatment tenders",
//     color: "teal",
//   },
//   {
//     value: "wastewater",
//     label: "Wastewater",
//     desc: "Sewage treatment, effluent management, wastewater pump tenders",
//     color: "violet",
//   },
//   {
//     value: "bsc-hvac",
//     label: "BSC / HVAC",
//     desc: "Building services, HVAC systems, chiller and cooling tower tenders",
//     color: "amber",
//   },
// ];

// // ─── Excel text extractor ──────────────────────────────────────────────────────

// function extractExcelText(buffer: ArrayBuffer): string {
//   const workbook = XLSX.read(buffer, { type: "array" });
//   const lines: string[] = [];
//   for (const sheetName of workbook.SheetNames) {
//     const sheet = workbook.Sheets[sheetName];
//     const csv = XLSX.utils.sheet_to_csv(sheet);
//     lines.push(`[Sheet: ${sheetName}]`);
//     lines.push(csv);
//   }
//   return lines.join("\n");
// }

// // ─── Main Component ────────────────────────────────────────────────────────────

// export default function Home() {
//   const [mounted, setMounted] = useState(false);
//   const [theme, setTheme] = useState<"dark" | "light">("light");

//   // ── Step state: "setup" | "workspace" ─────────────────────────────────────
//   const [step, setStep] = useState<"setup" | "workspace">("setup");
//   const [tenderType, setTenderType] = useState<TenderType | null>(null);

//   const activeSchema =
//     tenderType === "wastewater"
//       ? WW_SCHEMA
//       : tenderType === "bsc-hvac"
//         ? BSC_HVAC_SCHEMA
//         : IW_SCHEMA;

//   const activeSections =
//     tenderType === "wastewater"
//       ? WW_SECTIONS
//       : tenderType === "bsc-hvac"
//         ? BSC_HVAC_SECTIONS
//         : IW_SECTIONS;

//   // Files
//   const [uploadedFiles, setUploadedFiles] = useState<UploadedFileUI[]>([]);
//   const fileInputRef = useRef<HTMLInputElement>(null);

//   // Extraction
//   const [extractedFields, setExtractedFields] = useState<Record<
//     string,
//     string
//   > | null>(null);
//   const [missingFields, setMissingFields] = useState<
//     ExtractResponse["missingFields"]
//   >([]);
//   const [filesProcessed, setFilesProcessed] = useState<string[]>([]);
//   const [totalCallsMade, setTotalCallsMade] = useState(0);
//   const [extracting, setExtracting] = useState(false);
//   const [progress, setProgress] = useState<ProgressState>({
//     totalCalls: 0,
//     completedCalls: 0,
//     currentFile: "",
//     isRunning: false,
//   });

//   // Summary
//   const [summary, setSummary] = useState("");
//   const [summaryLoading, setSummaryLoading] = useState(false);
//   const [fileSummaries, setFileSummaries] = useState<
//     { fileName: string; summary: string }[]
//   >([]);

//   // Chat
//   const [chat, setChat] = useState<ChatMessage[]>([]);
//   const [question, setQuestion] = useState("");
//   const [chatLoading, setChatLoading] = useState(false);

//   // UI
//   const [copiedKey, setCopiedKey] = useState("");
//   const [showRawSection, setShowRawSection] = useState<string | null>(null);
//   const [activeSection, setActiveSection] = useState<string>(IW_SECTIONS[0]);
//   useEffect(() => {
//     setActiveSection(activeSections[0] ?? "");
//   }, [activeSections]);

//   useEffect(() => {
//     setMounted(true);
//     const saved = localStorage.getItem("spectradoc-theme");
//     const prefersDark = window.matchMedia(
//       "(prefers-color-scheme: dark)",
//     ).matches;
//     const init =
//       saved === "dark" || saved === "light"
//         ? (saved as "dark" | "light")
//         : prefersDark
//           ? "dark"
//           : "light";
//     // theme(init);
//     setTheme(init);
//     document.documentElement.classList.toggle("dark", init === "dark");
//   }, []);

//   useEffect(() => {
//     if (!mounted) return;
//     document.documentElement.classList.toggle("dark", theme === "dark");
//     localStorage.setItem("spectradoc-theme", theme);
//   }, [theme, mounted]);

//   const toggleTheme = () => setTheme((p) => (p === "dark" ? "light" : "dark"));

//   const safeCopy = async (text: string, key: string) => {
//     try {
//       await navigator.clipboard.writeText(text);
//       setCopiedKey(key);
//       setTimeout(() => setCopiedKey(""), 1600);
//     } catch {
//       alert("Failed to copy");
//     }
//   };

//   // ── File Upload Handler ────────────────────────────────────────────────────

//   const handleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
//     const selected = Array.from(e.target.files ?? []);
//     if (!selected.length) return;

//     for (const file of selected) {
//       const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
//       const isPdf = file.type === "application/pdf";
//       const isExcel =
//         file.name.endsWith(".xlsx") ||
//         file.name.endsWith(".xls") ||
//         file.name.endsWith(".csv");

//       if (!isPdf && !isExcel) {
//         alert(
//           `Skipping unsupported file: ${file.name}. Only PDF, XLSX, XLS, CSV are supported.`,
//         );
//         continue;
//       }

//       setUploadedFiles((prev) => [
//         ...prev,
//         {
//           id,
//           fileName: file.name,
//           fileText: "",
//           fileType: isPdf ? "pdf" : "excel",
//           status: "processing",
//         },
//       ]);

//       try {
//         let text = "";
//         let pageCount: number | undefined;
//         if (isPdf) {
//           const result = await extractPdfText(file);
//           text = result.fullText;
//           pageCount = result.totalPages;
//         } else {
//           const buffer = await file.arrayBuffer();
//           text = extractExcelText(buffer);
//         }
//         setUploadedFiles((prev) =>
//           prev.map((f) =>
//             f.id === id
//               ? { ...f, fileText: text, pageCount, status: "ready" }
//               : f,
//           ),
//         );
//       } catch {
//         setUploadedFiles((prev) =>
//           prev.map((f) => (f.id === id ? { ...f, status: "error" } : f)),
//         );
//       }
//     }
//     if (fileInputRef.current) fileInputRef.current.value = "";
//   };

//   const removeFile = (id: string) =>
//     setUploadedFiles((prev) => prev.filter((f) => f.id !== id));

//   const readyFiles = uploadedFiles.filter((f) => f.status === "ready");
//   const CHUNKS_PER_FILE = Math.ceil(activeSchema.length / 50);
//   const estimatedCalls = readyFiles.length * CHUNKS_PER_FILE;

//   // ── Proceed to Workspace ───────────────────────────────────────────────────

//   const handleNext = () => {
//     if (!tenderType) {
//       alert("Please select a tender type first.");
//       return;
//     }
//     if (readyFiles.length === 0) {
//       alert("Please upload at least one file first.");
//       return;
//     }
//     setStep("workspace");
//   };

//   const handleBack = () => setStep("setup");

//   // ── Extract Handler ────────────────────────────────────────────────────────

//   const handleExtract = async () => {
//     if (readyFiles.length === 0) {
//       alert("Please upload at least one file first.");
//       return;
//     }

//     setExtracting(true);
//     setExtractedFields(null);
//     setMissingFields([]);
//     setFilesProcessed([]);

//     // 1. Keep your exact estimated total calls calculation
//     setProgress({
//       totalCalls: estimatedCalls,
//       completedCalls: 0,
//       currentFile: readyFiles[0].fileName,
//       isRunning: true,
//     });

//     setUploadedFiles((prev) =>
//       prev.map((f) =>
//         f.status === "ready" ? { ...f, status: "processing" } : f,
//       ),
//     );

//     let combinedFields: Record<string, string> = {};
//     let combinedMissing: ExtractResponse["missingFields"] = [];
//     let processedNames: string[] = [];
//     let runningCallsCount = 0;

//     try {
//       // 2. Loop through each file sequentially
//       for (const currentFile of readyFiles) {
//         // Update the name of the file currently being processed
//         setProgress((p) => ({ ...p, currentFile: currentFile.fileName }));

//         const res = await fetch("/api/extract", {
//           method: "POST",
//           headers: { "Content-Type": "application/json" },
//           body: JSON.stringify({
//             files: [
//               {
//                 fileName: currentFile.fileName,
//                 fileText: currentFile.fileText,
//               },
//             ],
//             tenderType,
//           }),
//         });

//         const result: ExtractResponse & { error?: string } = await res.json();
//         if (!res.ok)
//           throw new Error(
//             result.error || `Extraction failed for ${currentFile.fileName}`,
//           );

//         // Merge data payload
//         combinedFields = { ...combinedFields, ...(result.fields ?? {}) };
//         combinedMissing = [...combinedMissing, ...(result.missingFields ?? [])];
//         processedNames = [...processedNames, ...(result.filesProcessed ?? [])];

//         // 3. Accumulate the ACTUAL API calls made by this file
//         const callsMadeForThisFile = result.totalCallsMade ?? CHUNKS_PER_FILE;
//         runningCallsCount += callsMadeForThisFile;

//         // Smoothly update the progress bar with real API call milestones
//         setProgress((p) => ({
//           ...p,
//           completedCalls: Math.min(runningCallsCount, estimatedCalls), // Prevent overflowing the visual bar
//         }));

//         setUploadedFiles((prev) =>
//           prev.map((f) =>
//             f.id === currentFile.id ? { ...f, status: "done" } : f,
//           ),
//         );
//       }

//       // 4. Wrap up state
//       setExtractedFields(combinedFields);
//       setMissingFields(combinedMissing);
//       setFilesProcessed(processedNames);
//       setTotalCallsMade(runningCallsCount);
//       setProgress((p) => ({
//         ...p,
//         completedCalls: estimatedCalls,
//         isRunning: false,
//       }));
//     } catch (error) {
//       alert(error instanceof Error ? error.message : "Extraction failed");

//       // Clean fix: If it failed, put any file that isn't fully "done" yet back to "ready"
//       setUploadedFiles((prev) =>
//         prev.map((f) =>
//           f.status === "processing" ? { ...f, status: "ready" } : f,
//         ),
//       );

//       setProgress((p) => ({ ...p, isRunning: false }));
//     }
//   };

//   // ── Summary Handler ────────────────────────────────────────────────────────

//   const handleSummary = async () => {
//     const filesToSummarize = uploadedFiles.filter(
//       (f) => f.fileText && f.status !== "error",
//     );
//     if (filesToSummarize.length === 0) {
//       alert("Upload files first");
//       return;
//     }
//     setSummaryLoading(true);
//     setSummary("");
//     try {
//       const res = await fetch("/api/summary", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           files: filesToSummarize.map((f) => ({
//             fileName: f.fileName,
//             fileText: f.fileText,
//           })),
//           tenderType,
//         }),
//       });
//       const result = await res.json();
//       if (!res.ok) throw new Error(result.error || "Summary failed");
//       setSummary(result.unifiedSummary || result.summary || "");
//       setFileSummaries(result.fileSummaries ?? []);
//     } catch (error) {
//       alert(error instanceof Error ? error.message : "Summary failed");
//     } finally {
//       setSummaryLoading(false);
//     }
//   };

//   // ── Chat Handler ───────────────────────────────────────────────────────────

//   const handleChat = async () => {
//     if (!question.trim()) return;
//     const chatFiles = uploadedFiles.filter(
//       (f) => f.fileText && f.status !== "error",
//     );
//     if (chatFiles.length === 0) {
//       alert("Upload files first");
//       return;
//     }
//     const userMsg: ChatMessage = { role: "user", content: question.trim() };
//     setChat((p) => [...p, userMsg]);
//     setQuestion("");
//     setChatLoading(true);
//     try {
//       const res = await fetch("/api/chat", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           question: userMsg.content,
//           files: chatFiles.map((f) => ({
//             fileName: f.fileName,
//             fileText: f.fileText,
//           })),
//           history: [...chat, userMsg],
//           tenderType,
//         }),
//       });
//       const result = await res.json();
//       if (!res.ok) throw new Error(result.error || "Chat failed");
//       setChat((p) => [...p, { role: "assistant", content: result.answer }]);
//     } catch (error) {
//       setChat((p) => [
//         ...p,
//         {
//           role: "assistant",
//           content: `Error: ${error instanceof Error ? error.message : "Chat failed"}`,
//         },
//       ]);
//     } finally {
//       setChatLoading(false);
//     }
//   };

//   // ── Download Excel ─────────────────────────────────────────────────────────

//   const handleDownloadExcel = () => {
//     if (!extractedFields) {
//       alert("Extract data first before downloading.");
//       return;
//     }
//     const workbook = XLSX.utils.book_new();
//     const generatedOn = new Date().toLocaleDateString("en-IN", {
//       day: "2-digit",
//       month: "short",
//       year: "numeric",
//     });
//     const aoa: unknown[][] = [];
//     aoa.push([
//       TENDER_OPTIONS.find((t) => t.value === tenderType)?.label.toUpperCase() ??
//         "TENDER",
//     ]);
//     aoa.push([]);
//     aoa.push(["Source Files:", filesProcessed.join(", ") || "—"]);
//     aoa.push(["Generated:", generatedOn]);
//     aoa.push(["Total API Calls Made:", totalCallsMade]);
//     aoa.push([]);
//     aoa.push([
//       "Sr No",
//       "Category",
//       "Parameter",
//       "Mandatory/Optional",
//       "Extracted Value",
//       "Status",
//     ]);
//     let srNo = 1;
//     for (const section of activeSections) {
//       const sectionFields = activeSchema.filter((f) => f.section === section);
//       if (sectionFields.length === 0) continue;
//       aoa.push(["", section, "", "", "", ""]);
//       for (const f of sectionFields) {
//         const value = extractedFields[f.key] ?? "Not found";
//         const status =
//           value === "Not found" ? (f.required ? "⚠ Missing" : "—") : "✓ Found";
//         aoa.push([
//           srNo++,
//           section,
//           f.label,
//           f.required ? "Mandatory" : "Optional",
//           value,
//           status,
//         ]);
//       }
//     }
//     const mainSheet = XLSX.utils.aoa_to_sheet(aoa);
//     mainSheet["!cols"] = [
//       { wch: 7 },
//       { wch: 22 },
//       { wch: 52 },
//       { wch: 18 },
//       { wch: 45 },
//       { wch: 12 },
//     ];
//     XLSX.utils.book_append_sheet(workbook, mainSheet, "Extracted Fields");

//     const missingRows =
//       missingFields.length > 0
//         ? missingFields.map((m, i) => ({
//             "Sr No": i + 1,
//             "Field Name": m.label,
//             Section: m.section,
//             "Action Needed": "Fill from vendor / spec sheet",
//           }))
//         : [
//             {
//               "Sr No": 1,
//               "Field Name": "—",
//               Section: "—",
//               "Action Needed": "No missing required fields",
//             },
//           ];
//     const missingSheet = XLSX.utils.json_to_sheet(missingRows);
//     missingSheet["!cols"] = [{ wch: 7 }, { wch: 52 }, { wch: 26 }, { wch: 36 }];
//     XLSX.utils.book_append_sheet(workbook, missingSheet, "Missing Fields");

//     const summaryAoa: unknown[][] = [];
//     summaryAoa.push(["UNIFIED TENDER SUMMARY"]);
//     summaryAoa.push([]);
//     if (summary) {
//       summary
//         .split("\n")
//         .filter(Boolean)
//         .forEach((line) => summaryAoa.push([line.trim()]));
//     } else {
//       summaryAoa.push(["No summary generated yet."]);
//     }
//     if (fileSummaries.length > 0) {
//       summaryAoa.push([]);
//       summaryAoa.push(["─── INDIVIDUAL FILE SUMMARIES ───"]);
//       for (const fs of fileSummaries) {
//         summaryAoa.push([]);
//         summaryAoa.push([`FILE: ${fs.fileName}`]);
//         fs.summary
//           .split("\n")
//           .filter(Boolean)
//           .forEach((line) => summaryAoa.push([line.trim()]));
//       }
//     }
//     const summarySheet = XLSX.utils.aoa_to_sheet(summaryAoa);
//     summarySheet["!cols"] = [{ wch: 120 }];
//     XLSX.utils.book_append_sheet(workbook, summarySheet, "Executive Summary");

//     const filesSheet = XLSX.utils.json_to_sheet(
//       uploadedFiles.map((f, i) => ({
//         "Sr No": i + 1,
//         "File Name": f.fileName,
//         Type: f.fileType.toUpperCase(),
//         Pages: f.pageCount ?? "—",
//         Status: f.status,
//       })),
//     );
//     filesSheet["!cols"] = [
//       { wch: 7 },
//       { wch: 45 },
//       { wch: 10 },
//       { wch: 8 },
//       { wch: 12 },
//     ];
//     XLSX.utils.book_append_sheet(workbook, filesSheet, "Files Processed");

//     const baseName =
//       uploadedFiles[0]?.fileName.replace(/\.(pdf|xlsx|xls|csv)$/i, "") ??
//       "spectradoc-output";
//     XLSX.writeFile(workbook, `${baseName}-extracted.xlsx`);
//   };

//   // ── Memos ──────────────────────────────────────────────────────────────────

//   const summaryParagraphs = useMemo(
//     () =>
//       summary
//         .split("\n")
//         .map((l) => l.trim())
//         .filter(Boolean),
//     [summary],
//   );
//   const sectionFields = useMemo(
//     () => activeSchema.filter((f) => f.section === activeSection),
//     [activeSchema, activeSection],
//   );
//   const progressPercent =
//     progress.totalCalls > 0
//       ? Math.round((progress.completedCalls / progress.totalCalls) * 100)
//       : 0;
//   const selectedTender = TENDER_OPTIONS.find((t) => t.value === tenderType);

//   if (!mounted) return null;

//   return (
//     <main className="min-h-screen bg-[#f6f3ee] text-[#1f1b17] transition-colors duration-300 dark:bg-[#0b0b0c] dark:text-[#f4efe8]">
//       <div className="mx-auto max-w-[1600px] px-4 py-4 lg:px-6 lg:py-6">
//         {/* ── Header ── */}
//         <header className="sticky top-3 z-30 mb-6 rounded-[28px] border border-black/10 bg-white/85 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.08)] backdrop-blur-xl dark:border-white/10 dark:bg-[#141415]/85">
//           <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
//             <div className="flex min-w-0 items-center gap-3">
//               <img
//                 src="/wilofinal.png"
//                 alt="Wilo Logo"
//                 className="h-12 w-auto shrink-0 object-contain"
//               />
//               <div className="min-w-0">
//                 <h1 className="truncate text-xl font-semibold tracking-tight lg:text-2xl">
//                   TendorData extraction portal
//                 </h1>
//                 <p className="truncate text-sm text-[#6d665f] dark:text-[#9c948a]">
//                   Multi-file tender extraction — 201 fields from PDF & Excel
//                   files
//                 </p>
//               </div>
//             </div>
//             <div className="flex flex-wrap items-center gap-3">
//               {step === "workspace" && (
//                 <button
//                   onClick={handleBack}
//                   className="rounded-full border border-black/10 bg-[#f6f3ee] px-4 py-2 text-sm font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                 >
//                   ← Back
//                 </button>
//               )}
//               <button
//                 onClick={toggleTheme}
//                 className="rounded-full border border-black/10 bg-[#f6f3ee] px-4 py-2 text-sm font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//               >
//                 {theme === "dark" ? "Switch to light" : "Switch to dark"}
//               </button>
//             </div>
//           </div>
//         </header>

//         {/* ══════════════════════════════════════════════════════════════════════
//             STEP 1 — SETUP: Tender type selector + file upload
//          ══════════════════════════════════════════════════════════════════════ */}
//         {step === "setup" && (
//           <div className="mx-auto max-w-2xl">
//             <Card>
//               {/* Title */}
//               <div className="mb-8 text-center">
//                 <p className="mb-2 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
//                   Step 1 of 2 — Configure
//                 </p>
//                 <h2 className="text-2xl font-semibold tracking-tight">
//                   New Tender Analysis
//                 </h2>
//                 <p className="mt-2 text-sm leading-6 text-[#6d665f] dark:text-[#9c948a]">
//                   Select the Business Vertical, then upload your files to get started.
//                 </p>
//               </div>

//               {/* ── Tender Type Selection ── */}
//               <div className="mb-8">
//                 <p className="mb-3 text-sm font-semibold">Select Business Vertical</p>
//                 <div className="grid gap-3 sm:grid-cols-3">
//                   {TENDER_OPTIONS.map((opt) => {
//                     const isSelected = tenderType === opt.value;
//                     const colorMap: Record<string, string> = {
//                       teal: "border-teal-500 bg-teal-500/10 ring-2 ring-teal-500/30",
//                       violet:
//                         "border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/30",
//                       amber:
//                         "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30",
//                     };
//                     const dotMap: Record<string, string> = {
//                       teal: "bg-teal-500",
//                       violet: "bg-violet-500",
//                       amber: "bg-amber-500",
//                     };
//                     return (
//                       <button
//                         key={opt.value}
//                         onClick={() => setTenderType(opt.value)}
//                         className={`relative rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 ${
//                           isSelected
//                             ? colorMap[opt.color]
//                             : "border-black/10 bg-[#f7f4ef] hover:border-black/20 dark:border-white/10 dark:bg-[#1c1c1f] dark:hover:border-white/20"
//                         }`}
//                       >
//                         {isSelected && (
//                           <span
//                             className={`absolute right-3 top-3 h-2 w-2 rounded-full ${dotMap[opt.color]}`}
//                           />
//                         )}
//                         <p className="mb-1 text-sm font-semibold">
//                           {opt.label}
//                         </p>
//                         <p className="text-xs leading-5 text-[#6d665f] dark:text-[#9c948a]">
//                           {opt.desc}
//                         </p>
//                       </button>
//                     );
//                   })}
//                 </div>
//               </div>

//               {/* ── File Upload ── */}
//               <div className="mb-8">
//                 <p className="mb-3 text-sm font-semibold">
//                   Upload Tender Files
//                 </p>

//                 <label className="mb-4 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[20px] border-2 border-dashed border-black/15 bg-[#f1ece4] px-4 py-8 text-center transition hover:border-teal-500/40 hover:bg-[#ece4d9] dark:border-white/10 dark:bg-[#1c1c1f] dark:hover:border-teal-400/30">
//                   <div className="rounded-2xl bg-teal-600 px-5 py-2.5 text-sm font-medium text-white">
//                     + Add Files
//                   </div>
//                   <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                     PDF, XLSX, XLS, or CSV — multiple files supported
//                   </p>
//                   <input
//                     ref={fileInputRef}
//                     type="file"
//                     accept=".pdf,.xlsx,.xls,.csv"
//                     multiple
//                     onChange={handleFilesChange}
//                     className="hidden"
//                   />
//                 </label>

//                 {/* File list */}
//                 {uploadedFiles.length > 0 && (
//                   <div className="space-y-2">
//                     {uploadedFiles.map((f) => (
//                       <div
//                         key={f.id}
//                         className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-[#f7f4ef] px-4 py-3 dark:border-white/10 dark:bg-[#1c1c1f]"
//                       >
//                         <div className="flex min-w-0 items-center gap-3">
//                           <span
//                             className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
//                               f.fileType === "pdf"
//                                 ? "bg-red-500/10 text-red-600 dark:text-red-400"
//                                 : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
//                             }`}
//                           >
//                             {f.fileType}
//                           </span>
//                           <div className="min-w-0">
//                             <p className="truncate text-sm font-medium">
//                               {f.fileName}
//                             </p>
//                             <p className="text-xs text-[#6d665f] dark:text-[#9c948a]">
//                               {f.status === "processing"
//                                 ? "Reading..."
//                                 : f.status === "error"
//                                   ? "Error reading file"
//                                   : f.pageCount
//                                     ? `${f.pageCount} pages`
//                                     : "Ready"}
//                             </p>
//                           </div>
//                         </div>
//                         <div className="flex items-center gap-2">
//                           <span
//                             className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
//                               f.status === "error"
//                                 ? "bg-red-500/10 text-red-600 dark:text-red-400"
//                                 : f.status === "processing"
//                                   ? "bg-amber-500/10 text-amber-600 dark:text-amber-300"
//                                   : "bg-black/5 text-[#6d665f] dark:bg-white/5 dark:text-[#9c948a]"
//                             }`}
//                           >
//                             {f.status}
//                           </span>
//                           <button
//                             onClick={() => removeFile(f.id)}
//                             className="text-xs text-red-500 hover:text-red-400"
//                           >
//                             ✕
//                           </button>
//                         </div>
//                       </div>
//                     ))}
//                   </div>
//                 )}
//               </div>

//               {/* ── Next Button ── */}
//               <button
//                 onClick={handleNext}
//                 disabled={!tenderType || readyFiles.length === 0}
//                 className="w-full rounded-2xl bg-teal-600 py-3.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-40"
//               >
//                 {!tenderType
//                   ? "Select a tender type to continue"
//                   : readyFiles.length === 0
//                     ? "Upload at least one file to continue"
//                     : `Continue with ${readyFiles.length} file${readyFiles.length !== 1 ? "s" : ""} →`}
//               </button>
//             </Card>
//           </div>
//         )}

//         {/* ══════════════════════════════════════════════════════════════════════
//             STEP 2 — WORKSPACE: Tender info bar + 3 output panels
//          ══════════════════════════════════════════════════════════════════════ */}
//         {step === "workspace" && (
//           <div className="space-y-6">
//             {/* ── Sticky context bar: selected tender + files ── */}
//             <div className="rounded-[20px] border border-black/10 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#141415]">
//               <div className="flex flex-wrap items-center gap-4">
//                 {/* Tender type badge */}
//                 <div className="flex items-center gap-2">
//                   <span className="text-xs text-[#6d665f] dark:text-[#9c948a]">
//                     Tender Type
//                   </span>
//                   <span className="rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-xs font-semibold text-teal-700 dark:text-teal-300">
//                     {selectedTender?.label}
//                   </span>
//                 </div>
//                 <div className="h-4 w-px bg-black/10 dark:bg-white/10" />
//                 {/* Files */}
//                 <div className="flex flex-wrap items-center gap-2">
//                   <span className="text-xs text-[#6d665f] dark:text-[#9c948a]">
//                     Files
//                   </span>
//                   {uploadedFiles.map((f) => (
//                     <span
//                       key={f.id}
//                       className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
//                         f.fileType === "pdf"
//                           ? "bg-red-500/10 text-red-700 dark:text-red-300"
//                           : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
//                       }`}
//                     >
//                       <span className="font-bold uppercase opacity-60">
//                         {f.fileType}
//                       </span>
//                       {f.fileName}
//                     </span>
//                   ))}
//                 </div>
//                 <div className="ml-auto">
//                   <span className="rounded-full border border-black/10 bg-[#f6f3ee] px-3 py-1 text-xs text-[#6d665f] dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]">
//                     {activeSchema.length} fields • {activeSections.length}{" "}
//                     sections{" "}
//                   </span>
//                 </div>
//               </div>
//             </div>

//             {/* ── 3 output panels ── */}
//             <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
//               {/* LEFT: Extraction panel */}
//               <div className="space-y-6">
//                 {/* ── Extraction action card ── */}
//                 <Card>
//                   <div className="mb-5">
//                     <p className="mb-1 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
//                       Panel 1 — Field Extraction
//                     </p>
//                     <h2 className="text-xl font-semibold tracking-tight">
//                       Extract &amp; Export to Excel
//                     </h2>
//                     <p className="mt-1 text-sm leading-6 text-[#6d665f] dark:text-[#9c948a]">
//                       Extract all 201 fields from your uploaded files and
//                       download as a structured Excel workbook.
//                     </p>
//                   </div>

//                   {readyFiles.length > 0 && (
//                     <div className="mb-4 grid grid-cols-3 gap-3">
//                       <MiniCard
//                         title="Files Ready"
//                         text={`${readyFiles.length} file(s)`}
//                       />
//                       <MiniCard
//                         title="Fields"
//                         text={`${activeSchema.length} fields`}
//                       />{" "}
//                       <MiniCard
//                         title="Est. Calls"
//                         text={`~${estimatedCalls} calls`}
//                       />
//                     </div>
//                   )}

//                   <div className="flex flex-wrap gap-3">
//                     <button
//                       onClick={handleExtract}
//                       disabled={readyFiles.length === 0 || extracting}
//                       className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
//                     >
//                       {extracting
//                         ? `Extracting... (${progress.completedCalls}/${progress.totalCalls} calls)`
//                         : `Proceed to Extract`}
//                     </button>
//                     <button
//                       onClick={handleDownloadExcel}
//                       disabled={!extractedFields}
//                       className="rounded-2xl bg-amber-600 px-5 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
//                     >
//                       Download Excel
//                     </button>
//                   </div>

//                   {extracting && (
//                     <div className="mt-4">
//                       <div className="mb-2 flex items-center justify-between text-xs text-[#6d665f] dark:text-[#9c948a]">
//                         <span>
//                           Extracting {activeSchema.length} fields from{" "}
//                           {readyFiles.length} file(s)...
//                         </span>{" "}
//                         <span>{progressPercent}%</span>
//                       </div>
//                       <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
//                         <div
//                           className="h-2 rounded-full bg-emerald-500 transition-all duration-500"
//                           style={{ width: `${progressPercent || 5}%` }}
//                         />
//                       </div>
//                       <p className="mt-1 text-xs text-[#6d665f] dark:text-[#9c948a]">
//                         This may take 2–5 minutes. Please wait.
//                       </p>
//                     </div>
//                   )}

//                   {!extracting && totalCallsMade > 0 && (
//                     <div className="mt-4 rounded-2xl border border-teal-500/20 bg-teal-500/5 px-4 py-3 text-sm text-teal-700 dark:text-teal-300">
//                       ✓ Extraction complete — {totalCallsMade} API calls across{" "}
//                       {filesProcessed.length} file(s).
//                     </div>
//                   )}
//                 </Card>

//                 {/* ── Extracted fields table ── */}
//                 <Card>
//                   <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
//                     <div>
//                       <h3 className="text-lg font-semibold">
//                         Extracted Fields
//                       </h3>
//                       <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                         {extractedFields
//                           ? `${Object.values(extractedFields).filter((v) => v !== "Not found").length} of ${activeSchema.length} fields found`
//                           : "Extract data to see results here"}
//                       </p>
//                     </div>
//                     {extractedFields && (
//                       <button
//                         onClick={() =>
//                           safeCopy(
//                             JSON.stringify(extractedFields, null, 2),
//                             "json",
//                           )
//                         }
//                         className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-2 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                       >
//                         {copiedKey === "json" ? "Copied" : "Copy JSON"}
//                       </button>
//                     )}
//                   </div>

//                   <div className="mb-4 flex flex-wrap gap-2">
//                     {activeSections.map((s) => {
//                       const count = extractedFields
//                         ? activeSchema.filter(
//                             (f) =>
//                               f.section === s &&
//                               extractedFields[f.key] !== "Not found",
//                           ).length
//                         : 0;
//                       const total = activeSchema.filter(
//                         (f) => f.section === s,
//                       ).length;
//                       return (
//                         <button
//                           key={s}
//                           onClick={() => setActiveSection(s)}
//                           className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
//                             activeSection === s
//                               ? "bg-teal-600 text-white"
//                               : "border border-black/10 bg-[#f7f4ef] text-[#6d665f] hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]"
//                           }`}
//                         >
//                           {s}
//                           {extractedFields && (
//                             <span className="ml-1 opacity-70">
//                               {count}/{total}
//                             </span>
//                           )}
//                         </button>
//                       );
//                     })}
//                   </div>

//                   {!extractedFields ? (
//                     <EmptyState text="No data extracted yet. Click Proceed to Extract above." />
//                   ) : (
//                     <div className="overflow-hidden rounded-2xl border border-black/10 dark:border-white/10">
//                       <div className="max-h-[600px] overflow-auto">
//                         <table className="w-full border-collapse text-sm">
//                           <thead>
//                             <tr className="border-b border-black/10 dark:border-white/10">
//                               <th className="bg-[#f7f4ef] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#6d665f] dark:bg-[#1c1c1f] dark:text-[#9c948a]">
//                                 #
//                               </th>
//                               <th className="bg-[#f7f4ef] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#6d665f] dark:bg-[#1c1c1f] dark:text-[#9c948a]">
//                                 Parameter
//                               </th>
//                               <th className="bg-[#f7f4ef] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-teal-700 dark:bg-[#1c1c1f] dark:text-teal-300">
//                                 Extracted Value
//                               </th>
//                             </tr>
//                           </thead>
//                           <tbody>
//                             {sectionFields.map((f, idx) => {
//                               const value =
//                                 extractedFields[f.key] ?? "Not found";
//                               const isNotFound = value === "Not found";
//                               return (
//                                 <tr
//                                   key={f.key}
//                                   className="border-b border-black/10 last:border-b-0 dark:border-white/10"
//                                 >
//                                   <td className="w-10 px-4 py-3 text-xs text-[#6d665f] dark:text-[#9c948a]">
//                                     {idx + 1}
//                                   </td>
//                                   <td className="w-[42%] bg-[#f7f4ef] px-4 py-3 align-top dark:bg-[#1c1c1f]">
//                                     <div className="flex flex-col gap-1">
//                                       <span className="font-medium text-[#1f1b17] dark:text-[#f4efe8]">
//                                         {f.label}
//                                       </span>
//                                       <div className="flex gap-1">
//                                         {f.required && (
//                                           <span className="inline-flex w-fit rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
//                                             Mandatory
//                                           </span>
//                                         )}
//                                         {!isNotFound &&
//                                           value.includes(" | ") && (
//                                             <span className="inline-flex w-fit rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-300">
//                                               Multi-source
//                                             </span>
//                                           )}
//                                       </div>
//                                     </div>
//                                   </td>
//                                   <td className="px-4 py-3 align-top">
//                                     <div className="flex items-start justify-between gap-3">
//                                       <span
//                                         className={`leading-7 ${isNotFound ? "text-[#9c948a]" : "text-[#322c26] dark:text-[#e6ddd1]"}`}
//                                       >
//                                         {value}
//                                       </span>
//                                       {!isNotFound && (
//                                         <button
//                                           onClick={() =>
//                                             safeCopy(value, `f-${f.key}`)
//                                           }
//                                           className="shrink-0 rounded-full border border-black/10 bg-[#f7f4ef] px-2.5 py-1.5 text-[11px] font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                                         >
//                                           {copiedKey === `f-${f.key}`
//                                             ? "Copied"
//                                             : "Copy"}
//                                         </button>
//                                       )}
//                                     </div>
//                                   </td>
//                                 </tr>
//                               );
//                             })}
//                           </tbody>
//                         </table>
//                       </div>
//                     </div>
//                   )}
//                 </Card>
//               </div>

//               {/* RIGHT: Summary + Chat panels */}
//               <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
//                 {/* ── Panel 2: Summary ── */}
//                 <Card>
//                   <div className="mb-4 flex items-start justify-between gap-3">
//                     <div>
//                       <p className="mb-1 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
//                         Panel 2 — Summary
//                       </p>
//                       <h3 className="text-lg font-semibold">
//                         Executive Summary
//                       </h3>
//                       <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                         AI-generated summary across all uploaded files
//                       </p>
//                     </div>
//                     <div className="flex gap-2">
//                       <button
//                         onClick={handleSummary}
//                         disabled={summaryLoading}
//                         className="rounded-2xl bg-violet-600 px-4 py-2 text-xs font-medium text-white transition hover:-translate-y-0.5 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
//                       >
//                         {summaryLoading ? "Generating..." : "Generate"}
//                       </button>
//                       {summary && (
//                         <button
//                           onClick={() => safeCopy(summary, "summary")}
//                           className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-2 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                         >
//                           {copiedKey === "summary" ? "Copied" : "Copy"}
//                         </button>
//                       )}
//                     </div>
//                   </div>
//                   {!summary ? (
//                     <EmptyState text="Click Generate to produce an AI summary of all uploaded files." />
//                   ) : (
//                     <div className="max-h-[280px] overflow-y-auto rounded-2xl border border-black/10 bg-[#f7f4ef] p-5 dark:border-white/10 dark:bg-[#1c1c1f]">
//                       <div className="space-y-4 text-sm leading-7 text-[#322c26] dark:text-[#e6ddd1]">
//                         {summaryParagraphs.map((p, i) => (
//                           <p key={i}>{p}</p>
//                         ))}
//                       </div>
//                     </div>
//                   )}
//                 </Card>

//                 {/* ── Panel 3: Chat ── */}
//                 <Card>
//                   <div className="mb-3">
//                     <p className="mb-1 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
//                       Panel 3 — Chat
//                     </p>
//                     <h3 className="text-lg font-semibold">Chat with Files</h3>
//                     <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                       Ask questions across all uploaded tender files
//                     </p>
//                   </div>
//                   <div className="mb-4 max-h-[320px] space-y-3 overflow-y-auto rounded-2xl border border-black/10 bg-[#f7f4ef] p-4 dark:border-white/10 dark:bg-[#1c1c1f]">
//                     {chat.length === 0 ? (
//                       <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                         Ask things like &quot;What is the rated flow?&quot; or
//                         &quot;Which files mention NFPA 20?&quot;
//                       </p>
//                     ) : (
//                       chat.map((msg, i) => (
//                         <div
//                           key={i}
//                           className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
//                         >
//                           <div
//                             className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${msg.role === "user" ? "bg-cyan-600 text-white" : "border border-black/10 bg-white text-[#322c26] dark:border-white/10 dark:bg-[#121214] dark:text-[#e6ddd1]"}`}
//                           >
//                             {msg.content}
//                           </div>
//                         </div>
//                       ))
//                     )}
//                     {chatLoading && (
//                       <p className="text-sm text-teal-600 dark:text-teal-300">
//                         Thinking...
//                       </p>
//                     )}
//                   </div>
//                   <div className="flex gap-3">
//                     <input
//                       value={question}
//                       onChange={(e) => setQuestion(e.target.value)}
//                       onKeyDown={(e) => {
//                         if (e.key === "Enter") handleChat();
//                       }}
//                       placeholder="Ask about the tender files..."
//                       className="flex-1 rounded-2xl border border-black/10 bg-[#f7f4ef] px-4 py-3 text-sm outline-none transition focus:border-cyan-500 dark:border-white/10 dark:bg-[#1c1c1f]"
//                     />
//                     <button
//                       onClick={handleChat}
//                       disabled={
//                         !question.trim() ||
//                         uploadedFiles.length === 0 ||
//                         chatLoading
//                       }
//                       className="rounded-2xl bg-cyan-600 px-4 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
//                     >
//                       Ask
//                     </button>
//                   </div>
//                 </Card>

//                 {/* ── Raw File Text ── */}
//                 <Card>
//                   <div className="mb-3">
//                     <h3 className="text-lg font-semibold">Raw File Text</h3>
//                     <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                       View extracted text per file — for debugging
//                     </p>
//                   </div>
//                   {uploadedFiles.length === 0 ? (
//                     <EmptyState text="No files uploaded yet." />
//                   ) : (
//                     <div className="space-y-3">
//                       {uploadedFiles.map((f) => (
//                         <div key={f.id}>
//                           <div className="flex items-center justify-between gap-3">
//                             <span className="truncate text-sm font-medium">
//                               {f.fileName}
//                             </span>
//                             <div className="flex gap-2">
//                               <button
//                                 onClick={() =>
//                                   safeCopy(f.fileText || "", `raw-${f.id}`)
//                                 }
//                                 className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-1.5 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                               >
//                                 {copiedKey === `raw-${f.id}`
//                                   ? "Copied"
//                                   : "Copy"}
//                               </button>
//                               <button
//                                 onClick={() =>
//                                   setShowRawSection((p) =>
//                                     p === f.id ? null : f.id,
//                                   )
//                                 }
//                                 className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-1.5 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                               >
//                                 {showRawSection === f.id ? "Hide" : "Show"}
//                               </button>
//                             </div>
//                           </div>
//                           {showRawSection === f.id && (
//                             <div className="mt-2 max-h-[200px] overflow-y-auto rounded-2xl border border-black/10 bg-[#f7f4ef] p-4 dark:border-white/10 dark:bg-[#1c1c1f]">
//                               <pre className="whitespace-pre-wrap text-xs leading-6 text-[#4a433c] dark:text-[#d0c6b9]">
//                                 {f.fileText || "No text extracted."}
//                               </pre>
//                             </div>
//                           )}
//                         </div>
//                       ))}
//                     </div>
//                   )}
//                 </Card>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </main>
//   );
// }

// // ─── Shared UI Components ──────────────────────────────────────────────────────

// function Card({ children }: { children: React.ReactNode }) {
//   return (
//     <section className="rounded-[28px] border border-black/10 bg-white p-5 shadow-[0_18px_48px_rgba(0,0,0,0.08)] transition-colors duration-300 dark:border-white/10 dark:bg-[#141415] dark:shadow-[0_18px_48px_rgba(0,0,0,0.32)] lg:p-6">
//       {children}
//     </section>
//   );
// }

// function MiniCard({ title, text }: { title: string; text: string }) {
//   return (
//     <div className="rounded-2xl border border-black/10 bg-[#f7f4ef] p-4 dark:border-white/10 dark:bg-[#1c1c1f]">
//       <div className="mb-1 text-sm font-medium">{title}</div>
//       <div className="text-sm leading-6 text-[#6d665f] dark:text-[#9c948a]">
//         {text}
//       </div>
//     </div>
//   );
// }

// function EmptyState({ text }: { text: string }) {
//   return (
//     <div className="rounded-2xl border border-dashed border-black/10 bg-[#f7f4ef] px-4 py-8 text-center text-sm text-[#6d665f] dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]">
//       {text}
//     </div>
//   );
// }



// "use client";

// import { useEffect, useMemo, useRef, useState } from "react";
// import * as XLSX from "xlsx";
// import { extractPdfText } from "@/lib/extractPdfText";
// import { renderPdfPageImages } from "@/lib/renderPdfPageImages";
// import {
//   IW_SCHEMA,
//   IW_SECTIONS,
//   WW_SCHEMA,
//   WW_SECTIONS,
//   BSC_HVAC_SCHEMA,
//   BSC_HVAC_SECTIONS,
//   BSC_HYPN_SCHEMA,
//   BSC_HYPN_SECTIONS,
//   type FieldDefinition,
// } from "@/lib/fixedTableSchema";
// import type { ExtractResponse, UploadedFile } from "@/app/api/extract/route";
// import { SignOutButton } from "@/components/SignOutButton";
// import { signIn } from "next-auth/react";

// // ─── Types ─────────────────────────────────────────────────────────────────────

// type UploadedFileUI = {
//   id: string;
//   fileName: string;
//   fileText: string;
//   fileType: "pdf" | "excel" | "image";
//   pageCount?: number;
//   status: "ready" | "processing" | "done" | "error";
//   usedOcr?: boolean;
// };

// type ChatMessage = {
//   role: "user" | "assistant";
//   content: string;
// };

// type ProgressState = {
//   totalCalls: number;
//   completedCalls: number;
//   currentFile: string;
//   isRunning: boolean;
// };

// // BSC now has two sub-types: hvac and hypn
// type TenderType =
//   | "industry-water"
//   | "wastewater"
//   | "bsc-hvac"
//   | "bsc-hypn";

// const BUSINESS_VERTICAL_OPTIONS = [
//   {
//     value: "industry-water",
//     label: "Industry Water",
//     desc: "Industrial water management, pump specifications, water treatment tenders",
//     color: "teal",
//   },
//   {
//     value: "wastewater",
//     label: "Wastewater",
//     desc: "Sewage treatment, effluent management, wastewater pump tenders",
//     color: "violet",
//   },
//   {
//     value: "bsc",
//     label: "BSC",
//     desc: "Building Services Contracts - select HVAC or HYPN below",
//     color: "amber",
//   },
// ] as const;

// const BSC_SUB_OPTIONS = [
//   {
//     value: "bsc-hvac" as TenderType,
//     label: "HVAC",
//     desc: "Heating, ventilation, air conditioning systems",
//   },
//   {
//     value: "bsc-hypn" as TenderType,
//     label: "HYPN",
//     desc: "Hydropneumatic / plumbing systems",
//   },
// ];

// // ─── Excel text extractor ──────────────────────────────────────────────────────

// function extractExcelText(buffer: ArrayBuffer): string {
//   const workbook = XLSX.read(buffer, { type: "array" });
//   const lines: string[] = [];
//   for (const sheetName of workbook.SheetNames) {
//     const sheet = workbook.Sheets[sheetName];
//     const csv = XLSX.utils.sheet_to_csv(sheet);
//     lines.push(`[Sheet: ${sheetName}]`);
//     lines.push(csv);
//   }
//   return lines.join("\n");
// }

// // ─── Tag1/Tag2/Tag3 column display ──────────────────────────────────────────────
// // A field always occupies exactly one row. Untagged fields populate the normal
// // "Extracted Value" column, exactly as before. Fields where the model found
// // more than one distinct value populate Tag 1/Tag 2/Tag 3 columns instead and
// // leave "Extracted Value" blank.

// type FieldDisplay = {
//   value: string;
//   tag1: string;
//   tag2: string;
//   tag3: string;
//   isTagged: boolean;
// };

// function getFieldDisplay(
//   fields: Record<string, string>,
//   f: FieldDefinition,
// ): FieldDisplay {
//   const base = fields[f.key] ?? "Not found";
//   const tag2 = fields[`${f.key}__tag2`];
//   const tag3 = fields[`${f.key}__tag3`];

//   if (!tag2) {
//     return { value: base, tag1: "", tag2: "", tag3: "", isTagged: false };
//   }

//   return { value: "", tag1: base, tag2, tag3: tag3 ?? "", isTagged: true };
// }

// // ─── OCR helpers (scanned images / no-text-layer PDFs) ─────────────────────────

// // Minimum average characters-per-page for a PDF's real text layer to be
// // considered usable; below this it's treated as a scanned/no-text-layer PDF.
// const MIN_CHARS_PER_PAGE = 20;

// function fileToBase64(file: File): Promise<string> {
//   return new Promise((resolve, reject) => {
//     const reader = new FileReader();
//     reader.onload = () => {
//       const result = reader.result as string;
//       const commaIdx = result.indexOf(",");
//       resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
//     };
//     reader.onerror = () => reject(reader.error);
//     reader.readAsDataURL(file);
//   });
// }

// async function ocrFromBase64(
//   fileName: string,
//   mimeType: string,
//   dataBase64: string,
// ): Promise<string> {
//   const res = await fetch("/api/ocr", {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({ fileName, mimeType, dataBase64 }),
//   });
//   const result: { fileText?: string; error?: string } = await res.json();
//   if (!res.ok) throw new Error(result.error || `OCR failed for ${fileName}`);
//   const fileText = (result.fileText ?? "").trim();
//   if (!fileText || fileText === "Not found") {
//     throw new Error(`Could not read any text from "${fileName}" via OCR.`);
//   }
//   return fileText;
// }

// async function runOcr(file: File): Promise<string> {
//   const dataBase64 = await fileToBase64(file);
//   return ocrFromBase64(file.name, file.type || "application/pdf", dataBase64);
// }

// // Scanned/no-text-layer PDFs are OCR'd one page at a time (each page sent as
// // its own image) instead of as one whole-PDF call — a single long multimodal
// // transcription call tends to stop partway through dense multi-page
// // documents well before hitting any token ceiling, silently dropping later
// // pages. Per-page calls make each individual transcription short and
// // reliably complete, and the joined output matches extractPdfText's
// // "[Page N]" format so downstream code needs no special-casing.
// async function runOcrOnPdfPages(file: File): Promise<string> {
//   const pages = await renderPdfPageImages(file);
//   const pageTexts: string[] = [];

//   for (const page of pages) {
//     const text = await ocrFromBase64(
//       `${file.name} (page ${page.pageNumber})`,
//       page.mimeType,
//       page.dataBase64,
//     );
//     pageTexts.push(`[Page ${page.pageNumber}]\n${text}`);
//   }

//   return pageTexts.join("\n\n");
// }

// // ─── Main Component ────────────────────────────────────────────────────────────

// export default function Home() {
//   const [mounted, setMounted] = useState(false);
//   const [theme, setTheme] = useState<"dark" | "light">("light");

//   // ── Step state: "login" | "setup" | "workspace" ─────────────────────────
//   const [step, setStep] = useState<"login" | "setup" | "workspace">("login");
//   const [loginEmail, setLoginEmail] = useState("");
//   const [loginPassword, setLoginPassword] = useState("");
//   const [loginError, setLoginError] = useState("");
//   const [loginLoading, setLoginLoading] = useState(false);

//   // verticalSelection: which top-level card is clicked ("bsc" triggers sub-options)
//   const [verticalSelection, setVerticalSelection] = useState<string | null>(
//     null,
//   );
//   const [tenderType, setTenderType] = useState<TenderType | null>(null);

//   const activeSchema =
//     tenderType === "wastewater"
//       ? WW_SCHEMA
//       : tenderType === "bsc-hvac"
//         ? BSC_HVAC_SCHEMA
//         : tenderType === "bsc-hypn"
//           ? BSC_HYPN_SCHEMA
//           : IW_SCHEMA;

//   const activeSections =
//     tenderType === "wastewater"
//       ? WW_SECTIONS
//       : tenderType === "bsc-hvac"
//         ? BSC_HVAC_SECTIONS
//         : tenderType === "bsc-hypn"
//           ? BSC_HYPN_SECTIONS
//           : IW_SECTIONS;

//   // Files
//   const [uploadedFiles, setUploadedFiles] = useState<UploadedFileUI[]>([]);
//   const fileInputRef = useRef<HTMLInputElement>(null);

//   // Extraction
//   const [extractedFields, setExtractedFields] = useState<Record<
//     string,
//     string
//   > | null>(null);
//   const [missingFields, setMissingFields] = useState<
//     ExtractResponse["missingFields"]
//   >([]);
//   const [filesProcessed, setFilesProcessed] = useState<string[]>([]);
//   const [totalCallsMade, setTotalCallsMade] = useState(0);
//   const [extracting, setExtracting] = useState(false);
//   const [progress, setProgress] = useState<ProgressState>({
//     totalCalls: 0,
//     completedCalls: 0,
//     currentFile: "",
//     isRunning: false,
//   });

//   // Summary
//   const [summary, setSummary] = useState("");
//   const [summaryLoading, setSummaryLoading] = useState(false);
//   const [fileSummaries, setFileSummaries] = useState<
//     { fileName: string; summary: string }[]
//   >([]);

//   // Chat
//   const [chat, setChat] = useState<ChatMessage[]>([]);
//   const [question, setQuestion] = useState("");
//   const [chatLoading, setChatLoading] = useState(false);

//   // UI
//   const [copiedKey, setCopiedKey] = useState("");
//   const [showRawSection, setShowRawSection] = useState<string | null>(null);
//   const [activeSection, setActiveSection] = useState<string>(IW_SECTIONS[0]);
//   useEffect(() => {
//     setActiveSection(activeSections[0] ?? "");
//   }, [activeSections]);

//   useEffect(() => {
//     setMounted(true);
//     const saved = localStorage.getItem("spectradoc-theme");
//     const prefersDark = window.matchMedia(
//       "(prefers-color-scheme: dark)",
//     ).matches;
//     const init =
//       saved === "dark" || saved === "light"
//         ? (saved as "dark" | "light")
//         : prefersDark
//           ? "dark"
//           : "light";
//     setTheme(init);
//     document.documentElement.classList.toggle("dark", init === "dark");
//   }, []);

//   useEffect(() => {
//     if (!mounted) return;
//     document.documentElement.classList.toggle("dark", theme === "dark");
//     localStorage.setItem("spectradoc-theme", theme);
//   }, [theme, mounted]);

//   const toggleTheme = () => setTheme((p) => (p === "dark" ? "light" : "dark"));

//   const safeCopy = async (text: string, key: string) => {
//     try {
//       await navigator.clipboard.writeText(text);
//       setCopiedKey(key);
//       setTimeout(() => setCopiedKey(""), 1600);
//     } catch {
//       alert("Failed to copy");
//     }
//   };

//   // ── Login Handler ──────────────────────────────────────────────────────────
//   const handleLogin = async (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!loginEmail.trim() || !loginPassword.trim()) {
//       setLoginError("Please enter your email and password.");
//       return;
//     }
//     setLoginLoading(true);
//     setLoginError("");
//     try {
//       const res = await signIn("credentials", {
//         email: loginEmail.trim(),
//         password: loginPassword,
//         redirect: false,
//       });
//       if (res?.error) {
//         setLoginError("Invalid credentials. Please check your email and password.");
//       } else {
//         setStep("setup");
//       }
//     } catch {
//       setLoginError("An unexpected error occurred. Please try again.");
//     } finally {
//       setLoginLoading(false);
//     }
//   };

//   // ── File Upload Handler ────────────────────────────────────────────────────

//   const handleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
//     const selected = Array.from(e.target.files ?? []);
//     if (!selected.length) return;

//     for (const file of selected) {
//       const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
//       const isPdf = file.type === "application/pdf";
//       const isImage = file.type.startsWith("image/");
//       const isExcel =
//         file.name.endsWith(".xlsx") ||
//         file.name.endsWith(".xls") ||
//         file.name.endsWith(".csv");

//       // ── 50 MB file size limit ───────────────────────────────────────────
//       const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
//       if (file.size > MAX_FILE_BYTES) {
//         const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
//         alert(
//           `"${file.name}" is ${sizeMB} MB — exceeds the 50 MB upload limit.\nPlease reduce the file size and try again.`,
//         );
//         continue;
//       }

//       if (!isPdf && !isExcel && !isImage) {
//         alert(
//           `Skipping unsupported file: ${file.name}. Only PDF, XLSX, XLS, CSV, PNG, JPG are supported.`,
//         );
//         continue;
//       }

//       // Scanned images always need OCR; large ones risk exceeding the OCR
//       // request body budget (see next.config.ts proxyClientMaxBodySize).
//       const MAX_OCR_FILE_BYTES = 20 * 1024 * 1024; // 20 MB
//       if (isImage && file.size > MAX_OCR_FILE_BYTES) {
//         const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
//         alert(
//           `"${file.name}" is ${sizeMB} MB — exceeds the 20 MB limit for scanned/image files (OCR).\nPlease reduce the file size and try again.`,
//         );
//         continue;
//       }

//       setUploadedFiles((prev) => [
//         ...prev,
//         {
//           id,
//           fileName: file.name,
//           fileText: "",
//           fileType: isPdf ? "pdf" : isImage ? "image" : "excel",
//           status: "processing",
//         },
//       ]);

//       try {
//         let text = "";
//         let pageCount: number | undefined;
//         let usedOcr = false;

//         if (isImage) {
//           text = await runOcr(file);
//           usedOcr = true;
//         } else if (isPdf) {
//           const result = await extractPdfText(file);
//           pageCount = result.totalPages;
//           const charsPerPage =
//             result.fullText.replace(/\[Page \d+\]/g, "").trim().length /
//             Math.max(1, pageCount);

//           if (charsPerPage < MIN_CHARS_PER_PAGE) {
//             // No usable text layer — likely a scanned photocopy.
//             if (file.size > MAX_OCR_FILE_BYTES) {
//               const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
//               throw new Error(
//                 `"${file.name}" (${sizeMB} MB) appears to be a scanned PDF with no text layer, and exceeds the 20 MB OCR limit.`,
//               );
//             }
//             text = await runOcrOnPdfPages(file);
//             usedOcr = true;
//           } else {
//             text = result.fullText;
//           }
//         } else {
//           const buffer = await file.arrayBuffer();
//           text = extractExcelText(buffer);
//         }

//         if (usedOcr) {
//           console.log(
//             `[OCR debug] ${file.name}: ${text.length} chars extracted\n` +
//               `— HEAD (first 300 chars) —\n${text.slice(0, 300)}\n` +
//               `— TAIL (last 300 chars) —\n${text.slice(-300)}`,
//           );
//         }

//         setUploadedFiles((prev) =>
//           prev.map((f) =>
//             f.id === id
//               ? { ...f, fileText: text, pageCount, status: "ready", usedOcr }
//               : f,
//           ),
//         );
//       } catch (err) {
//         setUploadedFiles((prev) =>
//           prev.map((f) => (f.id === id ? { ...f, status: "error" } : f)),
//         );
//         alert(
//           err instanceof Error
//             ? err.message
//             : `Failed to process "${file.name}".`,
//         );
//       }
//     }
//     if (fileInputRef.current) fileInputRef.current.value = "";
//   };

//   const removeFile = (id: string) =>
//     setUploadedFiles((prev) => prev.filter((f) => f.id !== id));

//   const readyFiles = uploadedFiles.filter((f) => f.status === "ready");
//   const CHUNKS_PER_FILE = Math.ceil(activeSchema.length / 50);
//   const estimatedCalls = readyFiles.length * CHUNKS_PER_FILE;

//   // ── Proceed to Workspace ───────────────────────────────────────────────────

//   const handleNext = () => {
//     if (!tenderType) {
//       alert("Please select a Business Vertical first.");
//       return;
//     }
//     if (readyFiles.length === 0) {
//       alert("Please upload at least one file first.");
//       return;
//     }
//     setStep("workspace");
//   };

//   const handleBack = () => setStep("setup");

//   // ── Extract Handler ────────────────────────────────────────────────────────

//   const handleExtract = async () => {
//     if (readyFiles.length === 0) {
//       alert("Please upload at least one file first.");
//       return;
//     }

//     setExtracting(true);
//     setExtractedFields(null);
//     setMissingFields([]);
//     setFilesProcessed([]);

//     setProgress({
//       totalCalls: estimatedCalls,
//       completedCalls: 0,
//       currentFile: readyFiles[0].fileName,
//       isRunning: true,
//     });

//     setUploadedFiles((prev) =>
//       prev.map((f) =>
//         f.status === "ready" ? { ...f, status: "processing" } : f,
//       ),
//     );

//     let combinedFields: Record<string, string> = {};
//     let combinedMissing: ExtractResponse["missingFields"] = [];
//     let processedNames: string[] = [];
//     let runningCallsCount = 0;

//     try {
//       for (const currentFile of readyFiles) {
//         setProgress((p) => ({ ...p, currentFile: currentFile.fileName }));

//         const res = await fetch("/api/extract", {
//           method: "POST",
//           headers: { "Content-Type": "application/json" },
//           body: JSON.stringify({
//             files: [
//               {
//                 fileName: currentFile.fileName,
//                 fileText: currentFile.fileText,
//               },
//             ],
//             tenderType,
//           }),
//         });

//         const result: ExtractResponse & { error?: string } = await res.json();
//         if (!res.ok)
//           throw new Error(
//             result.error || `Extraction failed for ${currentFile.fileName}`,
//           );

//         combinedFields = { ...combinedFields, ...(result.fields ?? {}) };
//         combinedMissing = [...combinedMissing, ...(result.missingFields ?? [])];
//         processedNames = [...processedNames, ...(result.filesProcessed ?? [])];

//         const callsMadeForThisFile = result.totalCallsMade ?? CHUNKS_PER_FILE;
//         runningCallsCount += callsMadeForThisFile;

//         setProgress((p) => ({
//           ...p,
//           completedCalls: Math.min(runningCallsCount, estimatedCalls),
//         }));

//         setUploadedFiles((prev) =>
//           prev.map((f) =>
//             f.id === currentFile.id ? { ...f, status: "done" } : f,
//           ),
//         );
//       }

//       setExtractedFields(combinedFields);
//       setMissingFields(combinedMissing);
//       setFilesProcessed(processedNames);
//       setTotalCallsMade(runningCallsCount);
//       setProgress((p) => ({
//         ...p,
//         completedCalls: estimatedCalls,
//         isRunning: false,
//       }));
//     } catch (error) {
//       alert(error instanceof Error ? error.message : "Extraction failed");
//       setUploadedFiles((prev) =>
//         prev.map((f) =>
//           f.status === "processing" ? { ...f, status: "ready" } : f,
//         ),
//       );
//       setProgress((p) => ({ ...p, isRunning: false }));
//     } finally {
//       setExtracting(false);
//     }
//   };

//   // ── Summary Handler ────────────────────────────────────────────────────────

//   const handleSummary = async () => {
//     const filesToSummarize = uploadedFiles.filter(
//       (f) => f.fileText && f.status !== "error",
//     );
//     if (filesToSummarize.length === 0) {
//       alert("Upload files first");
//       return;
//     }
//     setSummaryLoading(true);
//     setSummary("");
//     try {
//       const res = await fetch("/api/summary", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           files: filesToSummarize.map((f) => ({
//             fileName: f.fileName,
//             fileText: f.fileText,
//           })),
//           tenderType,
//         }),
//       });
//       const result = await res.json();
//       if (!res.ok) throw new Error(result.error || "Summary failed");
//       setSummary(result.unifiedSummary || result.summary || "");
//       setFileSummaries(result.fileSummaries ?? []);
//     } catch (error) {
//       alert(error instanceof Error ? error.message : "Summary failed");
//     } finally {
//       setSummaryLoading(false);
//     }
//   };

//   // ── Chat Handler ───────────────────────────────────────────────────────────

//   const handleChat = async () => {
//     if (!question.trim()) return;
//     const chatFiles = uploadedFiles.filter(
//       (f) => f.fileText && f.status !== "error",
//     );
//     if (chatFiles.length === 0) {
//       alert("Upload files first");
//       return;
//     }
//     const userMsg: ChatMessage = { role: "user", content: question.trim() };
//     setChat((p) => [...p, userMsg]);
//     setQuestion("");
//     setChatLoading(true);
//     try {
//       const res = await fetch("/api/chat", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           question: userMsg.content,
//           files: chatFiles.map((f) => ({
//             fileName: f.fileName,
//             fileText: f.fileText,
//           })),
//           history: [...chat, userMsg],
//           tenderType,
//         }),
//       });
//       const result = await res.json();
//       if (!res.ok) throw new Error(result.error || "Chat failed");
//       setChat((p) => [...p, { role: "assistant", content: result.answer }]);
//     } catch (error) {
//       setChat((p) => [
//         ...p,
//         {
//           role: "assistant",
//           content: `Error: ${error instanceof Error ? error.message : "Chat failed"}`,
//         },
//       ]);
//     } finally {
//       setChatLoading(false);
//     }
//   };

//   // ── Download Excel ─────────────────────────────────────────────────────────

//   const handleDownloadExcel = () => {
//     if (!extractedFields) {
//       alert("Extract data first before downloading.");
//       return;
//     }
//     const workbook = XLSX.utils.book_new();
//     const generatedOn = new Date().toLocaleDateString("en-IN", {
//       day: "2-digit",
//       month: "short",
//       year: "numeric",
//     });

//     const selectedLabel =
//       tenderType === "bsc-hvac"
//         ? "BSC HVAC"
//         : tenderType === "bsc-hypn"
//           ? "BSC HYPN"
//           : tenderType === "wastewater"
//             ? "Wastewater"
//             : "Industry Water";

//     const aoa: unknown[][] = [];
//     aoa.push([selectedLabel]);
//     aoa.push([]);
//     aoa.push(["Source Files:", filesProcessed.join(", ") || "—"]);
//     aoa.push(["Generated:", generatedOn]);
//     aoa.push(["Total API Calls Made:", totalCallsMade]);
//     aoa.push([]);
//     aoa.push([
//       "Sr No",
//       "Category",
//       "Parameter",
//       "Mandatory/Optional",
//       "Extracted Value",
//       "Tag 1",
//       "Tag 2",
//       "Tag 3",
//       "Status",
//     ]);
//     let srNo = 1;
//     for (const section of activeSections) {
//       const sectionFields = activeSchema.filter((f) => f.section === section);
//       if (sectionFields.length === 0) continue;
//       aoa.push(["", section, "", "", "", "", "", "", ""]);
//       for (const f of sectionFields) {
//         const display = getFieldDisplay(extractedFields, f);
//         const primaryValue = display.isTagged ? display.tag1 : display.value;
//         const status =
//           primaryValue === "Not found"
//             ? f.required
//               ? "⚠ Missing"
//               : "—"
//             : "✓ Found";
//         aoa.push([
//           srNo++,
//           section,
//           f.label,
//           f.required ? "Mandatory" : "Optional",
//           display.value,
//           display.tag1,
//           display.tag2,
//           display.tag3,
//           status,
//         ]);
//       }
//     }
//     const mainSheet = XLSX.utils.aoa_to_sheet(aoa);
//     mainSheet["!cols"] = [
//       { wch: 7 },
//       { wch: 22 },
//       { wch: 52 },
//       { wch: 18 },
//       { wch: 45 },
//       { wch: 22 },
//       { wch: 22 },
//       { wch: 22 },
//       { wch: 12 },
//     ];
//     XLSX.utils.book_append_sheet(workbook, mainSheet, "Extracted Fields");

//     const missingRows =
//       missingFields.length > 0
//         ? missingFields.map((m, i) => ({
//           "Sr No": i + 1,
//           "Field Name": m.label,
//           Section: m.section,
//           "Action Needed": "Fill from vendor / spec sheet",
//         }))
//         : [
//           {
//             "Sr No": 1,
//             "Field Name": "—",
//             Section: "—",
//             "Action Needed": "No missing required fields",
//           },
//         ];
//     const missingSheet = XLSX.utils.json_to_sheet(missingRows);
//     missingSheet["!cols"] = [{ wch: 7 }, { wch: 52 }, { wch: 26 }, { wch: 36 }];
//     XLSX.utils.book_append_sheet(workbook, missingSheet, "Missing Fields");

//     const summaryAoa: unknown[][] = [];
//     summaryAoa.push(["UNIFIED TENDER SUMMARY"]);
//     summaryAoa.push([]);
//     if (summary) {
//       summary
//         .split("\n")
//         .filter(Boolean)
//         .forEach((line) => summaryAoa.push([line.trim()]));
//     } else {
//       summaryAoa.push(["No summary generated yet."]);
//     }
//     if (fileSummaries.length > 0) {
//       summaryAoa.push([]);
//       summaryAoa.push(["─── INDIVIDUAL FILE SUMMARIES ───"]);
//       for (const fs of fileSummaries) {
//         summaryAoa.push([]);
//         summaryAoa.push([`FILE: ${fs.fileName}`]);
//         fs.summary
//           .split("\n")
//           .filter(Boolean)
//           .forEach((line) => summaryAoa.push([line.trim()]));
//       }
//     }
//     const summarySheet = XLSX.utils.aoa_to_sheet(summaryAoa);
//     summarySheet["!cols"] = [{ wch: 120 }];
//     XLSX.utils.book_append_sheet(workbook, summarySheet, "Executive Summary");

//     const filesSheet = XLSX.utils.json_to_sheet(
//       uploadedFiles.map((f, i) => ({
//         "Sr No": i + 1,
//         "File Name": f.fileName,
//         Type: f.fileType.toUpperCase(),
//         Pages: f.pageCount ?? "—",
//         Status: f.status,
//         OCR: f.usedOcr ? "Yes" : "No",
//       })),
//     );
//     filesSheet["!cols"] = [
//       { wch: 7 },
//       { wch: 45 },
//       { wch: 10 },
//       { wch: 8 },
//       { wch: 12 },
//       { wch: 8 },
//     ];
//     XLSX.utils.book_append_sheet(workbook, filesSheet, "Files Processed");

//     const baseName =
//       uploadedFiles[0]?.fileName.replace(/\.(pdf|xlsx|xls|csv|png|jpe?g|webp)$/i, "") ??
//       "spectradoc-output";
//     XLSX.writeFile(workbook, `${baseName}-extracted.xlsx`);
//   };

//   // ── Memos ──────────────────────────────────────────────────────────────────

//   const summaryParagraphs = useMemo(
//     () =>
//       summary
//         .split("\n")
//         .map((l) => l.trim())
//         .filter(Boolean),
//     [summary],
//   );
//   const sectionFields = useMemo(
//     () => activeSchema.filter((f) => f.section === activeSection),
//     [activeSchema, activeSection],
//   );
//   const progressPercent =
//     progress.totalCalls > 0
//       ? Math.round((progress.completedCalls / progress.totalCalls) * 100)
//       : 0;

//   // Derive display label for workspace badge
//   const selectedVerticalLabel =
//     tenderType === "bsc-hvac"
//       ? "BSC HVAC"
//       : tenderType === "bsc-hypn"
//         ? "BSC HYPN"
//         : tenderType === "wastewater"
//           ? "Wastewater"
//           : "Industry Water";

//   if (!mounted) return null;

//   // ════════════════════════════════════════════════════════════════════════════
//   // LOGIN SCREEN
//   // ════════════════════════════════════════════════════════════════════════════
//   if (step === "login") {
//     return (
//       <main className="flex min-h-screen items-center justify-center bg-[#f6f3ee] px-4 transition-colors duration-300 dark:bg-[#0b0b0c]">
//         <div className="w-full max-w-sm">
//           {/* Logo + title */}
//           <div className="mb-8 text-center">
//             <img
//               src="/wilofinal.png"
//               alt="Wilo Logo"
//               className="mx-auto mb-4 h-12 w-auto object-contain"
//             />
//             <h1 className="text-2xl font-semibold tracking-tight text-[#1f1b17] dark:text-[#f4efe8]">
//               TendorData Portal
//             </h1>
//             <p className="mt-1 text-sm text-[#6d665f] dark:text-[#9c948a]">
//               Sign in to continue
//             </p>
//           </div>

//           <section className="rounded-[28px] border border-black/10 bg-white p-6 shadow-[0_18px_48px_rgba(0,0,0,0.08)] dark:border-white/10 dark:bg-[#141415]">
//             <form onSubmit={handleLogin} className="space-y-4">
//               <div>
//                 <label className="mb-1.5 block text-sm font-medium text-[#1f1b17] dark:text-[#f4efe8]">
//                   Email
//                 </label>
//                 <input
//                   type="email"
//                   value={loginEmail}
//                   onChange={(e) => setLoginEmail(e.target.value)}
//                   placeholder="you@wilo.com"
//                   className="w-full rounded-2xl border border-black/10 bg-[#f7f4ef] px-4 py-3 text-sm outline-none transition focus:border-teal-500 dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#f4efe8]"
//                   autoComplete="email"
//                 />
//               </div>
//               <div>
//                 <label className="mb-1.5 block text-sm font-medium text-[#1f1b17] dark:text-[#f4efe8]">
//                   Password
//                 </label>
//                 <input
//                   type="password"
//                   value={loginPassword}
//                   onChange={(e) => setLoginPassword(e.target.value)}
//                   placeholder="••••••••"
//                   className="w-full rounded-2xl border border-black/10 bg-[#f7f4ef] px-4 py-3 text-sm outline-none transition focus:border-teal-500 dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#f4efe8]"
//                   autoComplete="current-password"
//                 />
//               </div>

//               {loginError && (
//                 <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
//                   {loginError}
//                 </p>
//               )}

//               <button
//                 type="submit"
//                 disabled={loginLoading}
//                 className="w-full rounded-2xl bg-teal-600 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-50"
//               >
//                 {loginLoading ? "Signing in..." : "Sign In"}
//               </button>
//             </form>

//             <p className="mt-4 text-center text-xs text-[#6d665f] dark:text-[#9c948a]">
//               Access control matrix coming soon. Contact your admin for
//               credentials.
//             </p>
//           </section>

//           {/* Theme toggle */}
//           <div className="mt-4 flex justify-center">
//             <button
//               onClick={toggleTheme}
//               className="rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium text-[#6d665f] transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]"
//             >
//               {theme === "dark" ? "Switch to light" : "Switch to dark"}
//             </button>
//           </div>
//         </div>
//       </main>
//     );
//   }

//   return (
//     <main className="min-h-screen bg-[#f6f3ee] text-[#1f1b17] transition-colors duration-300 dark:bg-[#0b0b0c] dark:text-[#f4efe8]">
//       <div className="mx-auto max-w-[1600px] px-4 py-4 lg:px-6 lg:py-6">
//         {/* ── Header ── */}
//         <header className="sticky top-3 z-30 mb-6 rounded-[28px] border border-black/10 bg-white/85 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.08)] backdrop-blur-xl dark:border-white/10 dark:bg-[#141415]/85">
//           <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
//             <div className="flex min-w-0 items-center gap-3">
//               <img
//                 src="/wilofinal.png"
//                 alt="Wilo Logo"
//                 className="h-12 w-auto shrink-0 object-contain"
//               />
//               <div className="min-w-0">
//                 <h1 className="truncate text-xl font-semibold tracking-tight lg:text-2xl">
//                   TendorData extraction portal
//                 </h1>
//                 <p className="truncate text-sm text-[#6d665f] dark:text-[#9c948a]">
//                   Multi-file tender extraction - {activeSchema.length} fields from PDF / Excel files
//                 </p>
//               </div>
//             </div>
//             <div className="flex flex-wrap items-center gap-3">
//               {step === "workspace" && (
//                 <button
//                   onClick={handleBack}
//                   className="rounded-full border border-black/10 bg-[#f6f3ee] px-4 py-2 text-sm font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                 >
//                   ← Back
//                 </button>
//               )}

//               {/* Your custom sign-out logic component */}
//               <div className="rounded-full border border-black/10 bg-[#f6f3ee] px-4 py-2 text-sm font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]">
//                 <SignOutButton />
//               </div>

//               <button
//                 onClick={toggleTheme}
//                 className="rounded-full border border-black/10 bg-[#f6f3ee] px-4 py-2 text-sm font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//               >
//                 {theme === "dark" ? "Switch to light" : "Switch to dark"}
//               </button>
//             </div>
//           </div>
//         </header>

//         {/* ══════════════════════════════════════════════════════════════════════
//             STEP 1 — SETUP: Business Vertical selector + file upload
//          ══════════════════════════════════════════════════════════════════════ */}
//         {step === "setup" && (
//           <div className="mx-auto max-w-2xl">
//             <Card>
//               {/* Title */}
//               <div className="mb-8 text-center">
//                 <p className="mb-2 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
//                   Step 1 of 2 — Configure
//                 </p>
//                 <h2 className="text-2xl font-semibold tracking-tight">
//                   New Tender Analysis
//                 </h2>
//                 <p className="mt-2 text-sm leading-6 text-[#6d665f] dark:text-[#9c948a]">
//                   Select the Business Vertical, then upload your files to get
//                   started.
//                 </p>
//               </div>

//               {/* ── Business Vertical Selection ── */}
//               <div className="mb-6">
//                 <p className="mb-3 text-sm font-semibold">
//                   Select Business Vertical
//                 </p>
//                 <div className="grid gap-3 sm:grid-cols-3">
//                   {BUSINESS_VERTICAL_OPTIONS.map((opt) => {
//                     const isSelected = verticalSelection === opt.value;
//                     const colorMap: Record<string, string> = {
//                       teal: "border-teal-500 bg-teal-500/10 ring-2 ring-teal-500/30",
//                       violet:
//                         "border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/30",
//                       amber:
//                         "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30",
//                     };
//                     const dotMap: Record<string, string> = {
//                       teal: "bg-teal-500",
//                       violet: "bg-violet-500",
//                       amber: "bg-amber-500",
//                     };
//                     return (
//                       <button
//                         key={opt.value}
//                         onClick={() => {
//                           setVerticalSelection(opt.value);
//                           // For non-BSC options, directly set tender type
//                           if (opt.value !== "bsc") {
//                             setTenderType(opt.value as TenderType);
//                           } else {
//                             // Reset sub-selection when BSC is clicked
//                             setTenderType(null);
//                           }
//                         }}
//                         className={`relative rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 ${isSelected
//                           ? colorMap[opt.color]
//                           : "border-black/10 bg-[#f7f4ef] hover:border-black/20 dark:border-white/10 dark:bg-[#1c1c1f] dark:hover:border-white/20"
//                           }`}
//                       >
//                         {isSelected && (
//                           <span
//                             className={`absolute right-3 top-3 h-2 w-2 rounded-full ${dotMap[opt.color]}`}
//                           />
//                         )}
//                         <p className="mb-1 text-sm font-semibold">
//                           {opt.label}
//                         </p>
//                         <p className="text-xs leading-5 text-[#6d665f] dark:text-[#9c948a]">
//                           {opt.desc}
//                         </p>
//                       </button>
//                     );
//                   })}
//                 </div>

//                 {/* ── BSC Sub-options: HVAC / HYPN ── */}
//                 {verticalSelection === "bsc" && (
//                   <div className="mt-4">
//                     <p className="mb-3 text-sm font-semibold text-amber-700 dark:text-amber-300">
//                       Select BSC Sub-category
//                     </p>
//                     <div className="grid gap-3 sm:grid-cols-2">
//                       {BSC_SUB_OPTIONS.map((sub) => {
//                         const isSubSelected = tenderType === sub.value;
//                         return (
//                           <button
//                             key={sub.value}
//                             onClick={() => setTenderType(sub.value)}
//                             className={`relative rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 ${isSubSelected
//                               ? "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30"
//                               : "border-black/10 bg-[#f7f4ef] hover:border-amber-400/40 dark:border-white/10 dark:bg-[#1c1c1f] dark:hover:border-amber-500/30"
//                               }`}
//                           >
//                             {isSubSelected && (
//                               <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-amber-500" />
//                             )}
//                             <p className="mb-1 text-sm font-semibold">
//                               {sub.label}
//                             </p>
//                             <p className="text-xs leading-5 text-[#6d665f] dark:text-[#9c948a]">
//                               {sub.desc}
//                             </p>
//                           </button>
//                         );
//                       })}
//                     </div>
//                   </div>
//                 )}
//               </div>

//               {/* ── File Upload ── */}
//               <div className="mb-8">
//                 <p className="mb-3 text-sm font-semibold">
//                   Upload Tender Files
//                 </p>
//                 <label className="mb-4 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[20px] border-2 border-dashed border-black/15 bg-[#f1ece4] px-4 py-8 text-center transition hover:border-teal-500/40 hover:bg-[#ece4d9] dark:border-white/10 dark:bg-[#1c1c1f] dark:hover:border-teal-400/30">
//                   <div className="rounded-2xl bg-teal-600 px-5 py-2.5 text-sm font-medium text-white">
//                     + Add Files
//                   </div>
//                   <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                     PDF, XLSX, XLS, CSV, or scanned images (PNG/JPG) — multiple files supported
//                   </p>
//                   <input
//                     ref={fileInputRef}
//                     type="file"
//                     accept=".pdf,.xlsx,.xls,.csv,.png,.jpg,.jpeg,.webp"
//                     multiple
//                     onChange={handleFilesChange}
//                     className="hidden"
//                   />
//                 </label>

//                 {/* File list */}
//                 {uploadedFiles.length > 0 && (
//                   <div className="space-y-2">
//                     {uploadedFiles.map((f) => (
//                       <div
//                         key={f.id}
//                         className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-[#f7f4ef] px-4 py-3 dark:border-white/10 dark:bg-[#1c1c1f]"
//                       >
//                         <div className="flex min-w-0 items-center gap-3">
//                           <span
//                             className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${f.fileType === "pdf"
//                               ? "bg-red-500/10 text-red-600 dark:text-red-400"
//                               : f.fileType === "image"
//                                 ? "bg-sky-500/10 text-sky-600 dark:text-sky-400"
//                                 : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
//                               }`}
//                           >
//                             {f.fileType}
//                           </span>
//                           {f.usedOcr && (
//                             <span className="shrink-0 rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-600 dark:text-violet-400">
//                               OCR
//                             </span>
//                           )}
//                           <div className="min-w-0">
//                             <p className="truncate text-sm font-medium">
//                               {f.fileName}
//                             </p>
//                             <p className="text-xs text-[#6d665f] dark:text-[#9c948a]">
//                               {f.status === "processing"
//                                 ? "Reading..."
//                                 : f.status === "error"
//                                   ? "Error reading file"
//                                   : f.pageCount
//                                     ? `${f.pageCount} pages`
//                                     : "Ready"}
//                             </p>
//                           </div>
//                         </div>
//                         <div className="flex items-center gap-2">
//                           <span
//                             className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${f.status === "error"
//                               ? "bg-red-500/10 text-red-600 dark:text-red-400"
//                               : f.status === "processing"
//                                 ? "bg-amber-500/10 text-amber-600 dark:text-amber-300"
//                                 : "bg-black/5 text-[#6d665f] dark:bg-white/5 dark:text-[#9c948a]"
//                               }`}
//                           >
//                             {f.status}
//                           </span>
//                           <button
//                             onClick={() => removeFile(f.id)}
//                             className="text-xs text-red-500 hover:text-red-400"
//                           >
//                             ✕
//                           </button>
//                         </div>
//                       </div>
//                     ))}
//                   </div>
//                 )}
//               </div>

//               {/* ── Next Button ── */}
//               <button
//                 onClick={handleNext}
//                 disabled={!tenderType || readyFiles.length === 0}
//                 className="w-full rounded-2xl bg-teal-600 py-3.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-40"
//               >
//                 {!tenderType
//                   ? "Select a Business Vertical to continue"
//                   : readyFiles.length === 0
//                     ? "Upload at least one file to continue"
//                     : `Continue with ${readyFiles.length} file${readyFiles.length !== 1 ? "s" : ""} →`}
//               </button>
//             </Card>
//           </div>
//         )}

//         {/* ══════════════════════════════════════════════════════════════════════
//             STEP 2 — WORKSPACE
//          ══════════════════════════════════════════════════════════════════════ */}
//         {step === "workspace" && (
//           <div className="space-y-6">
//             {/* ── Sticky context bar ── */}
//             <div className="rounded-[20px] border border-black/10 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#141415]">
//               <div className="flex flex-wrap items-center gap-4">
//                 <div className="flex items-center gap-2">
//                   <span className="text-xs text-[#6d665f] dark:text-[#9c948a]">
//                     Business Vertical
//                   </span>
//                   <span className="rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-xs font-semibold text-teal-700 dark:text-teal-300">
//                     {selectedVerticalLabel}
//                   </span>
//                 </div>
//                 <div className="h-4 w-px bg-black/10 dark:bg-white/10" />
//                 <div className="flex flex-wrap items-center gap-2">
//                   <span className="text-xs text-[#6d665f] dark:text-[#9c948a]">
//                     Files
//                   </span>
//                   {uploadedFiles.map((f) => (
//                     <span
//                       key={f.id}
//                       className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${f.fileType === "pdf"
//                         ? "bg-red-500/10 text-red-700 dark:text-red-300"
//                         : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
//                         }`}
//                     >
//                       <span className="font-bold uppercase opacity-60">
//                         {f.fileType}
//                       </span>
//                       {f.fileName}
//                     </span>
//                   ))}
//                 </div>
//                 <div className="ml-auto">
//                   <span className="rounded-full border border-black/10 bg-[#f6f3ee] px-3 py-1 text-xs text-[#6d665f] dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]">
//                     {activeSchema.length} fields • {activeSections.length}{" "}
//                     sections
//                   </span>
//                 </div>
//               </div>
//             </div>

//             {/* ── 3 output panels ── */}
//             <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
//               {/* LEFT: Extraction panel */}
//               <div className="space-y-6">
//                 {/* ── Extraction action card ── */}
//                 <Card>
//                   <div className="mb-5">
//                     <p className="mb-1 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
//                       Panel 1 — Field Extraction
//                     </p>
//                     <h2 className="text-xl font-semibold tracking-tight">
//                       Extract &amp; Export to Excel
//                     </h2>
//                     <p className="mt-1 text-sm leading-6 text-[#6d665f] dark:text-[#9c948a]">
//                       Extract all {activeSchema.length} fields from your
//                       uploaded files and download as a structured Excel
//                       workbook.
//                     </p>
//                   </div>

//                   {readyFiles.length > 0 && (
//                     <div className="mb-4 grid grid-cols-3 gap-3">
//                       <MiniCard
//                         title="Files Ready"
//                         text={`${readyFiles.length} file(s)`}
//                       />
//                       <MiniCard
//                         title="Fields"
//                         text={`${activeSchema.length} fields`}
//                       />
//                       <MiniCard
//                         title="Est. Calls"
//                         text={`~${estimatedCalls} calls`}
//                       />
//                     </div>
//                   )}

//                   <div className="flex flex-wrap gap-3">
//                     <button
//                       onClick={handleExtract}
//                       disabled={readyFiles.length === 0 || extracting}
//                       className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
//                     >
//                       {extracting
//                         ? `Extracting... (${progress.completedCalls}/${progress.totalCalls} calls)`
//                         : `Proceed to Extract`}
//                     </button>
//                     <button
//                       onClick={handleDownloadExcel}
//                       disabled={!extractedFields}
//                       className="rounded-2xl bg-amber-600 px-5 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
//                     >
//                       Download Excel
//                     </button>
//                   </div>

//                   {extracting && (
//                     <div className="mt-4">
//                       <div className="mb-2 flex items-center justify-between text-xs text-[#6d665f] dark:text-[#9c948a]">
//                         <span>
//                           Extracting {activeSchema.length} fields from{" "}
//                           {readyFiles.length} file(s)...
//                         </span>
//                         <span>{progressPercent}%</span>
//                       </div>
//                       <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
//                         <div
//                           className="h-2 rounded-full bg-emerald-500 transition-all duration-500"
//                           style={{ width: `${progressPercent || 5}%` }}
//                         />
//                       </div>
//                       <p className="mt-1 text-xs text-[#6d665f] dark:text-[#9c948a]">
//                         This may take 2–5 minutes. Please wait.
//                       </p>
//                     </div>
//                   )}

//                   {!extracting && totalCallsMade > 0 && (
//                     <div className="mt-4 rounded-2xl border border-teal-500/20 bg-teal-500/5 px-4 py-3 text-sm text-teal-700 dark:text-teal-300">
//                       ✓ Extraction complete — {totalCallsMade} API calls across{" "}
//                       {filesProcessed.length} file(s).
//                     </div>
//                   )}
//                 </Card>

//                 {/* ── Extracted fields table ── */}
//                 <Card>
//                   <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
//                     <div>
//                       <h3 className="text-lg font-semibold">
//                         Extracted Fields
//                       </h3>
//                       <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                         {extractedFields
//                           ? `${Object.values(extractedFields).filter((v) => v !== "Not found").length} of ${activeSchema.length} fields found`
//                           : "Extract data to see results here"}
//                       </p>
//                     </div>
//                     {extractedFields && (
//                       <button
//                         onClick={() =>
//                           safeCopy(
//                             JSON.stringify(extractedFields, null, 2),
//                             "json",
//                           )
//                         }
//                         className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-2 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                       >
//                         {copiedKey === "json" ? "Copied" : "Copy JSON"}
//                       </button>
//                     )}
//                   </div>

//                   <div className="mb-4 flex flex-wrap gap-2">
//                     {activeSections.map((s) => {
//                       const count = extractedFields
//                         ? activeSchema.filter(
//                           (f) =>
//                             f.section === s &&
//                             extractedFields[f.key] !== "Not found",
//                         ).length
//                         : 0;
//                       const total = activeSchema.filter(
//                         (f) => f.section === s,
//                       ).length;
//                       return (
//                         <button
//                           key={s}
//                           onClick={() => setActiveSection(s)}
//                           className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${activeSection === s
//                             ? "bg-teal-600 text-white"
//                             : "border border-black/10 bg-[#f7f4ef] text-[#6d665f] hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]"
//                             }`}
//                         >
//                           {s}
//                           {extractedFields && (
//                             <span className="ml-1 opacity-70">
//                               {count}/{total}
//                             </span>
//                           )}
//                         </button>
//                       );
//                     })}
//                   </div>

//                   {!extractedFields ? (
//                     <EmptyState text="No data extracted yet. Click Proceed to Extract above." />
//                   ) : (
//                     <div className="overflow-hidden rounded-2xl border border-black/10 dark:border-white/10">
//                       <div className="max-h-[600px] overflow-auto">
//                         <table className="w-full border-collapse text-sm">
//                           <thead>
//                             <tr className="border-b border-black/10 dark:border-white/10">
//                               <th className="bg-[#f7f4ef] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#6d665f] dark:bg-[#1c1c1f] dark:text-[#9c948a]">
//                                 #
//                               </th>
//                               <th className="bg-[#f7f4ef] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#6d665f] dark:bg-[#1c1c1f] dark:text-[#9c948a]">
//                                 Parameter
//                               </th>
//                               <th className="bg-[#f7f4ef] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-teal-700 dark:bg-[#1c1c1f] dark:text-teal-300">
//                                 Extracted Value
//                               </th>
//                               <th className="bg-amber-500/20 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
//                                 Tag 1
//                               </th>
//                               <th className="bg-amber-500/20 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
//                                 Tag 2
//                               </th>
//                               <th className="bg-amber-500/20 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
//                                 Tag 3
//                               </th>
//                             </tr>
//                           </thead>
//                           <tbody>
//                             {sectionFields.map((f, idx) => {
//                               const display = getFieldDisplay(
//                                 extractedFields,
//                                 f,
//                               );
//                               const isNotFound = display.value === "Not found";
//                               return (
//                                 <tr
//                                   key={f.key}
//                                   className="border-b border-black/10 last:border-b-0 dark:border-white/10"
//                                 >
//                                   <td className="w-10 px-4 py-3 text-xs text-[#6d665f] dark:text-[#9c948a]">
//                                     {idx + 1}
//                                   </td>
//                                   <td className="w-[32%] bg-[#f7f4ef] px-4 py-3 align-top dark:bg-[#1c1c1f]">
//                                     <div className="flex flex-col gap-1">
//                                       <span className="font-medium text-[#1f1b17] dark:text-[#f4efe8]">
//                                         {f.label}
//                                       </span>
//                                       <div className="flex gap-1">
//                                         {f.required && (
//                                           <span className="inline-flex w-fit rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
//                                             Mandatory
//                                           </span>
//                                         )}
//                                         {!isNotFound &&
//                                           display.value.includes(" | ") && (
//                                             <span className="inline-flex w-fit rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-300">
//                                               Multi-source
//                                             </span>
//                                           )}
//                                       </div>
//                                     </div>
//                                   </td>
//                                   <td className="px-4 py-3 align-top">
//                                     <div className="flex items-start justify-between gap-3">
//                                       <span
//                                         className={`leading-7 ${isNotFound ? "text-[#9c948a]" : "text-[#322c26] dark:text-[#e6ddd1]"}`}
//                                       >
//                                         {display.value}
//                                       </span>
//                                       {!isNotFound && display.value && (
//                                         <button
//                                           onClick={() =>
//                                             safeCopy(display.value, `f-${f.key}`)
//                                           }
//                                           className="shrink-0 rounded-full border border-black/10 bg-[#f7f4ef] px-2.5 py-1.5 text-[11px] font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                                         >
//                                           {copiedKey === `f-${f.key}`
//                                             ? "Copied"
//                                             : "Copy"}
//                                         </button>
//                                       )}
//                                     </div>
//                                   </td>
//                                   <td className="px-4 py-3 align-top leading-7 text-[#322c26] dark:text-[#e6ddd1]">
//                                     {display.tag1}
//                                   </td>
//                                   <td className="px-4 py-3 align-top leading-7 text-[#322c26] dark:text-[#e6ddd1]">
//                                     {display.tag2}
//                                   </td>
//                                   <td className="px-4 py-3 align-top leading-7 text-[#322c26] dark:text-[#e6ddd1]">
//                                     {display.tag3}
//                                   </td>
//                                 </tr>
//                               );
//                             })}
//                           </tbody>
//                         </table>
//                       </div>
//                     </div>
//                   )}
//                 </Card>
//               </div>

//               {/* RIGHT: Summary + Chat panels */}
//               <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
//                 {/* ── Panel 2: Summary ── */}
//                 <Card>
//                   <div className="mb-4 flex items-start justify-between gap-3">
//                     <div>
//                       <p className="mb-1 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
//                         Panel 2 — Summary
//                       </p>
//                       <h3 className="text-lg font-semibold">
//                         Executive Summary
//                       </h3>
//                       <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                         AI-generated summary across all uploaded files
//                       </p>
//                     </div>
//                     <div className="flex gap-2">
//                       <button
//                         onClick={handleSummary}
//                         disabled={summaryLoading}
//                         className="rounded-2xl bg-violet-600 px-4 py-2 text-xs font-medium text-white transition hover:-translate-y-0.5 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
//                       >
//                         {summaryLoading ? "Generating..." : "Generate"}
//                       </button>
//                       {summary && (
//                         <button
//                           onClick={() => safeCopy(summary, "summary")}
//                           className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-2 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                         >
//                           {copiedKey === "summary" ? "Copied" : "Copy"}
//                         </button>
//                       )}
//                     </div>
//                   </div>
//                   {!summary ? (
//                     <EmptyState text="Click Generate to produce an AI summary of all uploaded files." />
//                   ) : (
//                     <div className="max-h-[280px] overflow-y-auto rounded-2xl border border-black/10 bg-[#f7f4ef] p-5 dark:border-white/10 dark:bg-[#1c1c1f]">
//                       <div className="space-y-4 text-sm leading-7 text-[#322c26] dark:text-[#e6ddd1]">
//                         {summaryParagraphs.map((p, i) => (
//                           <p key={i}>{p}</p>
//                         ))}
//                       </div>
//                     </div>
//                   )}
//                 </Card>

//                 {/* ── Panel 3: Chat ── */}
//                 <Card>
//                   <div className="mb-3">
//                     <p className="mb-1 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
//                       Panel 3 — Chat
//                     </p>
//                     <h3 className="text-lg font-semibold">Chat with Files</h3>
//                     <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                       Ask questions across all uploaded tender files
//                     </p>
//                   </div>
//                   <div className="mb-4 max-h-[320px] space-y-3 overflow-y-auto rounded-2xl border border-black/10 bg-[#f7f4ef] p-4 dark:border-white/10 dark:bg-[#1c1c1f]">
//                     {chat.length === 0 ? (
//                       <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                         Ask things like &quot;What is the rated flow?&quot; or
//                         &quot;Which files mention NFPA 20?&quot;
//                       </p>
//                     ) : (
//                       chat.map((msg, i) => (
//                         <div
//                           key={i}
//                           className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
//                         >
//                           <div
//                             className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${msg.role === "user" ? "bg-cyan-600 text-white" : "border border-black/10 bg-white text-[#322c26] dark:border-white/10 dark:bg-[#121214] dark:text-[#e6ddd1]"}`}
//                           >
//                             {msg.content}
//                           </div>
//                         </div>
//                       ))
//                     )}
//                     {chatLoading && (
//                       <p className="text-sm text-teal-600 dark:text-teal-300">
//                         Thinking...
//                       </p>
//                     )}
//                   </div>
//                   <div className="flex gap-3">
//                     <input
//                       value={question}
//                       onChange={(e) => setQuestion(e.target.value)}
//                       onKeyDown={(e) => {
//                         if (e.key === "Enter") handleChat();
//                       }}
//                       placeholder="Ask about the tender files..."
//                       className="flex-1 rounded-2xl border border-black/10 bg-[#f7f4ef] px-4 py-3 text-sm outline-none transition focus:border-cyan-500 dark:border-white/10 dark:bg-[#1c1c1f]"
//                     />
//                     <button
//                       onClick={handleChat}
//                       disabled={
//                         !question.trim() ||
//                         uploadedFiles.length === 0 ||
//                         chatLoading
//                       }
//                       className="rounded-2xl bg-cyan-600 px-4 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
//                     >
//                       Ask
//                     </button>
//                   </div>
//                 </Card>

//                 {/* ── Raw File Text ── */}
//                 <Card>
//                   <div className="mb-3">
//                     <h3 className="text-lg font-semibold">Raw File Text</h3>
//                     <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
//                       View extracted text per file — for debugging
//                     </p>
//                   </div>
//                   {uploadedFiles.length === 0 ? (
//                     <EmptyState text="No files uploaded yet." />
//                   ) : (
//                     <div className="space-y-3">
//                       {uploadedFiles.map((f) => (
//                         <div key={f.id}>
//                           <div className="flex items-center justify-between gap-3">
//                             <span className="truncate text-sm font-medium">
//                               {f.fileName}
//                             </span>
//                             <div className="flex gap-2">
//                               <button
//                                 onClick={() =>
//                                   safeCopy(f.fileText || "", `raw-${f.id}`)
//                                 }
//                                 className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-1.5 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                               >
//                                 {copiedKey === `raw-${f.id}`
//                                   ? "Copied"
//                                   : "Copy"}
//                               </button>
//                               <button
//                                 onClick={() =>
//                                   setShowRawSection((p) =>
//                                     p === f.id ? null : f.id,
//                                   )
//                                 }
//                                 className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-1.5 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
//                               >
//                                 {showRawSection === f.id ? "Hide" : "Show"}
//                               </button>
//                             </div>
//                           </div>
//                           {showRawSection === f.id && (
//                             <div className="mt-2 max-h-[200px] overflow-y-auto rounded-2xl border border-black/10 bg-[#f7f4ef] p-4 dark:border-white/10 dark:bg-[#1c1c1f]">
//                               <pre className="whitespace-pre-wrap text-xs leading-6 text-[#4a433c] dark:text-[#d0c6b9]">
//                                 {f.fileText || "No text extracted."}
//                               </pre>
//                             </div>
//                           )}
//                         </div>
//                       ))}
//                     </div>
//                   )}
//                 </Card>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </main>
//   );
// }

// // ─── Shared UI Components ──────────────────────────────────────────────────────

// function Card({ children }: { children: React.ReactNode }) {
//   return (
//     <section className="rounded-[28px] border border-black/10 bg-white p-5 shadow-[0_18px_48px_rgba(0,0,0,0.08)] transition-colors duration-300 dark:border-white/10 dark:bg-[#141415] dark:shadow-[0_18px_48px_rgba(0,0,0,0.32)] lg:p-6">
//       {children}
//     </section>
//   );
// }

// function MiniCard({ title, text }: { title: string; text: string }) {
//   return (
//     <div className="rounded-2xl border border-black/10 bg-[#f7f4ef] p-4 dark:border-white/10 dark:bg-[#1c1c1f]">
//       <div className="mb-1 text-sm font-medium">{title}</div>
//       <div className="text-sm leading-6 text-[#6d665f] dark:text-[#9c948a]">
//         {text}
//       </div>
//     </div>
//   );
// }

// function EmptyState({ text }: { text: string }) {
//   return (
//     <div className="rounded-2xl border border-dashed border-black/10 bg-[#f7f4ef] px-4 py-8 text-center text-sm text-[#6d665f] dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]">
//       {text}
//     </div>
//   );
// }


"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import mammoth from "mammoth";
import { extractPdfText } from "@/lib/extractPdfText";
import { renderPdfPageImages } from "@/lib/renderPdfPageImages";
import {
  IW_SCHEMA,
  IW_SECTIONS,
  WW_SCHEMA,
  WW_SECTIONS,
  BSC_HVAC_SCHEMA,
  BSC_HVAC_SECTIONS,
  BSC_HYPN_SCHEMA,
  BSC_HYPN_SECTIONS,
  type FieldDefinition,
} from "@/lib/fixedTableSchema";
import type { ExtractResponse, UploadedFile } from "@/app/api/extract/route";
import { SignOutButton } from "@/components/SignOutButton";
import { signIn } from "next-auth/react";

// ─── Types ─────────────────────────────────────────────────────────────────────

type UploadedFileUI = {
  id: string;
  fileName: string;
  fileText: string;
  fileType: "pdf" | "excel" | "word" | "image";
  pageCount?: number;
  status: "ready" | "processing" | "done" | "error";
  usedOcr?: boolean;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ProgressState = {
  totalCalls: number;
  completedCalls: number;
  currentFile: string;
  isRunning: boolean;
};

// BSC now has two sub-types: hvac and hypn
type TenderType =
  | "industry-water"
  | "wastewater"
  | "bsc-hvac"
  | "bsc-hypn";

const BUSINESS_VERTICAL_OPTIONS = [
  {
    value: "industry-water",
    label: "Industry Water",
    desc: "Industrial water management, pump specifications, water treatment tenders",
    color: "teal",
  },
  {
    value: "wastewater",
    label: "Wastewater",
    desc: "Sewage treatment, effluent management, wastewater pump tenders",
    color: "violet",
  },
  {
    value: "bsc",
    label: "BSC",
    desc: "Building Services Contracts - select HVAC or HYPN below",
    color: "amber",
  },
] as const;

const BSC_SUB_OPTIONS = [
  {
    value: "bsc-hvac" as TenderType,
    label: "HVAC",
    desc: "Heating, ventilation, air conditioning systems",
  },
  {
    value: "bsc-hypn" as TenderType,
    label: "HYPN",
    desc: "Hydropneumatic / plumbing systems",
  },
];

// ─── Excel text extractor ──────────────────────────────────────────────────────

function extractExcelText(buffer: ArrayBuffer): string {
  const workbook = XLSX.read(buffer, { type: "array" });
  const lines: string[] = [];
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const csv = XLSX.utils.sheet_to_csv(sheet);
    lines.push(`[Sheet: ${sheetName}]`);
    lines.push(csv);
  }
  return lines.join("\n");
}

// ─── Word (.docx) text extractor ────────────────────────────────────────────────

async function extractWordText(buffer: ArrayBuffer): Promise<string> {
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  return result.value;
}

// ─── Tag1/Tag2/Tag3 column display ──────────────────────────────────────────────
// A field always occupies exactly one row. Untagged fields populate the normal
// "Extracted Value" column, exactly as before. Fields where the model found
// more than one distinct value populate Tag 1/Tag 2/Tag 3 columns instead and
// leave "Extracted Value" blank.

type FieldDisplay = {
  value: string;
  tag1: string;
  tag2: string;
  tag3: string;
  isTagged: boolean;
};

function getFieldDisplay(
  fields: Record<string, string>,
  f: FieldDefinition,
): FieldDisplay {
  const base = fields[f.key] ?? "Not found";
  const tag2 = fields[`${f.key}__tag2`];
  const tag3 = fields[`${f.key}__tag3`];

  if (!tag2) {
    return { value: base, tag1: "", tag2: "", tag3: "", isTagged: false };
  }

  return { value: "", tag1: base, tag2, tag3: tag3 ?? "", isTagged: true };
}

// ─── OCR helpers (scanned images / no-text-layer PDFs) ─────────────────────────

// Minimum average characters-per-page for a PDF's real text layer to be
// considered usable; below this it's treated as a scanned/no-text-layer PDF.
const MIN_CHARS_PER_PAGE = 20;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function ocrFromBase64(
  fileName: string,
  mimeType: string,
  dataBase64: string,
): Promise<string> {
  const res = await fetch("/api/ocr", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileName, mimeType, dataBase64 }),
  });
  const result: { fileText?: string; error?: string } = await res.json();
  if (!res.ok) throw new Error(result.error || `OCR failed for ${fileName}`);
  const fileText = (result.fileText ?? "").trim();
  if (!fileText || fileText === "Not found") {
    throw new Error(`Could not read any text from "${fileName}" via OCR.`);
  }
  return fileText;
}

async function runOcr(file: File): Promise<string> {
  const dataBase64 = await fileToBase64(file);
  return ocrFromBase64(file.name, file.type || "application/pdf", dataBase64);
}

// Scanned/no-text-layer PDFs are OCR'd one page at a time (each page sent as
// its own image) instead of as one whole-PDF call — a single long multimodal
// transcription call tends to stop partway through dense multi-page
// documents well before hitting any token ceiling, silently dropping later
// pages. Per-page calls make each individual transcription short and
// reliably complete, and the joined output matches extractPdfText's
// "[Page N]" format so downstream code needs no special-casing.
async function runOcrOnPdfPages(file: File): Promise<string> {
  const pages = await renderPdfPageImages(file);
  const pageTexts: string[] = [];

  for (const page of pages) {
    const text = await ocrFromBase64(
      `${file.name} (page ${page.pageNumber})`,
      page.mimeType,
      page.dataBase64,
    );
    pageTexts.push(`[Page ${page.pageNumber}]\n${text}`);
  }

  return pageTexts.join("\n\n");
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("light");

  // ── Step state: "login" | "setup" | "workspace" ─────────────────────────
  // proxy.ts already redirects any unauthenticated request away from "/" to
  // the real /login page (with working sign-up), so this component only ever
  // renders for an already-authenticated session — it should never show its
  // own separate, register-less login gate.
  const [step, setStep] = useState<"login" | "setup" | "workspace">("setup");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // verticalSelection: which top-level card is clicked ("bsc" triggers sub-options)
  const [verticalSelection, setVerticalSelection] = useState<string | null>(
    null,
  );
  const [tenderType, setTenderType] = useState<TenderType | null>(null);

  const activeSchema =
    tenderType === "wastewater"
      ? WW_SCHEMA
      : tenderType === "bsc-hvac"
        ? BSC_HVAC_SCHEMA
        : tenderType === "bsc-hypn"
          ? BSC_HYPN_SCHEMA
          : IW_SCHEMA;

  const activeSections =
    tenderType === "wastewater"
      ? WW_SECTIONS
      : tenderType === "bsc-hvac"
        ? BSC_HVAC_SECTIONS
        : tenderType === "bsc-hypn"
          ? BSC_HYPN_SECTIONS
          : IW_SECTIONS;

  // Files
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFileUI[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Extraction
  const [extractedFields, setExtractedFields] = useState<Record<
    string,
    string
  > | null>(null);
  const [missingFields, setMissingFields] = useState<
    ExtractResponse["missingFields"]
  >([]);
  const [filesProcessed, setFilesProcessed] = useState<string[]>([]);
  const [totalCallsMade, setTotalCallsMade] = useState(0);
  const [extracting, setExtracting] = useState(false);
  const [progress, setProgress] = useState<ProgressState>({
    totalCalls: 0,
    completedCalls: 0,
    currentFile: "",
    isRunning: false,
  });

  // Summary
  const [summary, setSummary] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [fileSummaries, setFileSummaries] = useState<
    { fileName: string; summary: string }[]
  >([]);

  // Chat
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // UI
  const [copiedKey, setCopiedKey] = useState("");
  const [showRawSection, setShowRawSection] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>(IW_SECTIONS[0]);
  useEffect(() => {
    setActiveSection(activeSections[0] ?? "");
  }, [activeSections]);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem("spectradoc-theme");
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
    const init =
      saved === "dark" || saved === "light"
        ? (saved as "dark" | "light")
        : prefersDark
          ? "dark"
          : "light";
    setTheme(init);
    document.documentElement.classList.toggle("dark", init === "dark");
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("spectradoc-theme", theme);
  }, [theme, mounted]);

  const toggleTheme = () => setTheme((p) => (p === "dark" ? "light" : "dark"));

  const safeCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 1600);
    } catch {
      alert("Failed to copy");
    }
  };

  // ── Login Handler ──────────────────────────────────────────────────────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError("Please enter your email and password.");
      return;
    }
    setLoginLoading(true);
    setLoginError("");
    try {
      const res = await signIn("credentials", {
        email: loginEmail.trim(),
        password: loginPassword,
        redirect: false,
      });
      if (res?.error) {
        setLoginError("Invalid credentials. Please check your email and password.");
      } else {
        setStep("setup");
      }
    } catch {
      setLoginError("An unexpected error occurred. Please try again.");
    } finally {
      setLoginLoading(false);
    }
  };

  // ── File Upload Handler ────────────────────────────────────────────────────

  const handleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (!selected.length) return;

    for (const file of selected) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const isPdf = file.type === "application/pdf";
      const isImage = file.type.startsWith("image/");
      const isExcel =
        file.name.endsWith(".xlsx") ||
        file.name.endsWith(".xls") ||
        file.name.endsWith(".csv");
      const isDocx = file.name.toLowerCase().endsWith(".docx");
      const isLegacyDoc = file.name.toLowerCase().endsWith(".doc") && !isDocx;

      // ── 50 MB file size limit ───────────────────────────────────────────
      const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
      if (file.size > MAX_FILE_BYTES) {
        const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
        alert(
          `"${file.name}" is ${sizeMB} MB — exceeds the 50 MB upload limit.\nPlease reduce the file size and try again.`,
        );
        continue;
      }

      if (isLegacyDoc) {
        alert(
          `"${file.name}" is an old .doc file, which isn't supported. Please save it as .docx (or PDF) in Word and re-upload.`,
        );
        continue;
      }

      if (!isPdf && !isExcel && !isImage && !isDocx) {
        alert(
          `Skipping unsupported file: ${file.name}. Only PDF, XLSX, XLS, CSV, DOCX, PNG, JPG are supported.`,
        );
        continue;
      }

      // Scanned images always need OCR; large ones risk exceeding the OCR
      // request body budget (see next.config.ts proxyClientMaxBodySize).
      const MAX_OCR_FILE_BYTES = 20 * 1024 * 1024; // 20 MB
      if (isImage && file.size > MAX_OCR_FILE_BYTES) {
        const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
        alert(
          `"${file.name}" is ${sizeMB} MB — exceeds the 20 MB limit for scanned/image files (OCR).\nPlease reduce the file size and try again.`,
        );
        continue;
      }

      setUploadedFiles((prev) => [
        ...prev,
        {
          id,
          fileName: file.name,
          fileText: "",
          fileType: isPdf ? "pdf" : isImage ? "image" : isDocx ? "word" : "excel",
          status: "processing",
        },
      ]);

      try {
        let text = "";
        let pageCount: number | undefined;
        let usedOcr = false;

        if (isImage) {
          text = await runOcr(file);
          usedOcr = true;
        } else if (isPdf) {
          const result = await extractPdfText(file);
          pageCount = result.totalPages;
          const charsPerPage =
            result.fullText.replace(/\[Page \d+\]/g, "").trim().length /
            Math.max(1, pageCount);

          if (charsPerPage < MIN_CHARS_PER_PAGE) {
            // No usable text layer — likely a scanned photocopy.
            if (file.size > MAX_OCR_FILE_BYTES) {
              const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
              throw new Error(
                `"${file.name}" (${sizeMB} MB) appears to be a scanned PDF with no text layer, and exceeds the 20 MB OCR limit.`,
              );
            }
            text = await runOcrOnPdfPages(file);
            usedOcr = true;
          } else {
            text = result.fullText;
          }
        } else if (isDocx) {
          text = await extractWordText(await file.arrayBuffer());
        } else {
          const buffer = await file.arrayBuffer();
          text = extractExcelText(buffer);
        }

        if (usedOcr) {
          console.log(
            `[OCR debug] ${file.name}: ${text.length} chars extracted\n` +
              `— HEAD (first 300 chars) —\n${text.slice(0, 300)}\n` +
              `— TAIL (last 300 chars) —\n${text.slice(-300)}`,
          );
        }

        setUploadedFiles((prev) =>
          prev.map((f) =>
            f.id === id
              ? { ...f, fileText: text, pageCount, status: "ready", usedOcr }
              : f,
          ),
        );
      } catch (err) {
        setUploadedFiles((prev) =>
          prev.map((f) => (f.id === id ? { ...f, status: "error" } : f)),
        );
        alert(
          err instanceof Error
            ? err.message
            : `Failed to process "${file.name}".`,
        );
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (id: string) =>
    setUploadedFiles((prev) => prev.filter((f) => f.id !== id));

  const readyFiles = uploadedFiles.filter((f) => f.status === "ready");
  const CHUNKS_PER_FILE = Math.ceil(activeSchema.length / 50);
  const estimatedCalls = readyFiles.length * CHUNKS_PER_FILE;

  // ── Proceed to Workspace ───────────────────────────────────────────────────

  const handleNext = () => {
    if (!tenderType) {
      alert("Please select a Business Vertical first.");
      return;
    }
    if (readyFiles.length === 0) {
      alert("Please upload at least one file first.");
      return;
    }
    setStep("workspace");
  };

  const handleBack = () => setStep("setup");

  // ── Extract Handler ────────────────────────────────────────────────────────

  const handleExtract = async () => {
    if (readyFiles.length === 0) {
      alert("Please upload at least one file first.");
      return;
    }

    setExtracting(true);
    setExtractedFields(null);
    setMissingFields([]);
    setFilesProcessed([]);

    setProgress({
      totalCalls: estimatedCalls,
      completedCalls: 0,
      currentFile: readyFiles[0].fileName,
      isRunning: true,
    });

    setUploadedFiles((prev) =>
      prev.map((f) =>
        f.status === "ready" ? { ...f, status: "processing" } : f,
      ),
    );

    let combinedFields: Record<string, string> = {};
    let combinedMissing: ExtractResponse["missingFields"] = [];
    let processedNames: string[] = [];
    let runningCallsCount = 0;

    try {
      for (const currentFile of readyFiles) {
        setProgress((p) => ({ ...p, currentFile: currentFile.fileName }));

        const res = await fetch("/api/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            files: [
              {
                fileName: currentFile.fileName,
                fileText: currentFile.fileText,
              },
            ],
            tenderType,
          }),
        });

        const result: ExtractResponse & { error?: string } = await res.json();
        if (!res.ok)
          throw new Error(
            result.error || `Extraction failed for ${currentFile.fileName}`,
          );

        combinedFields = { ...combinedFields, ...(result.fields ?? {}) };
        combinedMissing = [...combinedMissing, ...(result.missingFields ?? [])];
        processedNames = [...processedNames, ...(result.filesProcessed ?? [])];

        const callsMadeForThisFile = result.totalCallsMade ?? CHUNKS_PER_FILE;
        runningCallsCount += callsMadeForThisFile;

        setProgress((p) => ({
          ...p,
          completedCalls: Math.min(runningCallsCount, estimatedCalls),
        }));

        setUploadedFiles((prev) =>
          prev.map((f) =>
            f.id === currentFile.id ? { ...f, status: "done" } : f,
          ),
        );
      }

      setExtractedFields(combinedFields);
      setMissingFields(combinedMissing);
      setFilesProcessed(processedNames);
      setTotalCallsMade(runningCallsCount);
      setProgress((p) => ({
        ...p,
        completedCalls: estimatedCalls,
        isRunning: false,
      }));
    } catch (error) {
      alert(error instanceof Error ? error.message : "Extraction failed");
      setUploadedFiles((prev) =>
        prev.map((f) =>
          f.status === "processing" ? { ...f, status: "ready" } : f,
        ),
      );
      setProgress((p) => ({ ...p, isRunning: false }));
    } finally {
      setExtracting(false);
    }
  };

  // ── Summary Handler ────────────────────────────────────────────────────────

  const handleSummary = async () => {
    const filesToSummarize = uploadedFiles.filter(
      (f) => f.fileText && f.status !== "error",
    );
    if (filesToSummarize.length === 0) {
      alert("Upload files first");
      return;
    }
    setSummaryLoading(true);
    setSummary("");
    try {
      const res = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          files: filesToSummarize.map((f) => ({
            fileName: f.fileName,
            fileText: f.fileText,
          })),
          tenderType,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Summary failed");
      setSummary(result.unifiedSummary || result.summary || "");
      setFileSummaries(result.fileSummaries ?? []);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Summary failed");
    } finally {
      setSummaryLoading(false);
    }
  };

  // ── Chat Handler ───────────────────────────────────────────────────────────

  const handleChat = async () => {
    if (!question.trim()) return;
    const chatFiles = uploadedFiles.filter(
      (f) => f.fileText && f.status !== "error",
    );
    if (chatFiles.length === 0) {
      alert("Upload files first");
      return;
    }
    const userMsg: ChatMessage = { role: "user", content: question.trim() };
    setChat((p) => [...p, userMsg]);
    setQuestion("");
    setChatLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: userMsg.content,
          files: chatFiles.map((f) => ({
            fileName: f.fileName,
            fileText: f.fileText,
          })),
          history: [...chat, userMsg],
          tenderType,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Chat failed");
      setChat((p) => [...p, { role: "assistant", content: result.answer }]);
    } catch (error) {
      setChat((p) => [
        ...p,
        {
          role: "assistant",
          content: `Error: ${error instanceof Error ? error.message : "Chat failed"}`,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // ── Download Excel ─────────────────────────────────────────────────────────

  const handleDownloadExcel = () => {
    if (!extractedFields) {
      alert("Extract data first before downloading.");
      return;
    }
    const workbook = XLSX.utils.book_new();
    const generatedOn = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const selectedLabel =
      tenderType === "bsc-hvac"
        ? "BSC HVAC"
        : tenderType === "bsc-hypn"
          ? "BSC HYPN"
          : tenderType === "wastewater"
            ? "Wastewater"
            : "Industry Water";

    const aoa: unknown[][] = [];
    aoa.push([selectedLabel]);
    aoa.push([]);
    aoa.push(["Source Files:", filesProcessed.join(", ") || "—"]);
    aoa.push(["Generated:", generatedOn]);
    aoa.push(["Total API Calls Made:", totalCallsMade]);
    aoa.push([]);
    aoa.push([
      "Sr No",
      "Category",
      "Parameter",
      "Mandatory/Optional",
      "Extracted Value",
      "Tag 1",
      "Tag 2",
      "Tag 3",
      "Status",
    ]);
    let srNo = 1;
    for (const section of activeSections) {
      const sectionFields = activeSchema.filter((f) => f.section === section);
      if (sectionFields.length === 0) continue;
      aoa.push(["", section, "", "", "", "", "", "", ""]);
      for (const f of sectionFields) {
        const display = getFieldDisplay(extractedFields, f);
        const primaryValue = display.isTagged ? display.tag1 : display.value;
        const status =
          primaryValue === "Not found"
            ? f.required
              ? "⚠ Missing"
              : "—"
            : "✓ Found";
        aoa.push([
          srNo++,
          section,
          f.label,
          f.required ? "Mandatory" : "Optional",
          display.value,
          display.tag1,
          display.tag2,
          display.tag3,
          status,
        ]);
      }
    }
    const mainSheet = XLSX.utils.aoa_to_sheet(aoa);
    mainSheet["!cols"] = [
      { wch: 7 },
      { wch: 22 },
      { wch: 52 },
      { wch: 18 },
      { wch: 45 },
      { wch: 22 },
      { wch: 22 },
      { wch: 22 },
      { wch: 12 },
    ];
    XLSX.utils.book_append_sheet(workbook, mainSheet, "Extracted Fields");

    const missingRows =
      missingFields.length > 0
        ? missingFields.map((m, i) => ({
          "Sr No": i + 1,
          "Field Name": m.label,
          Section: m.section,
          "Action Needed": "Fill from vendor / spec sheet",
        }))
        : [
          {
            "Sr No": 1,
            "Field Name": "—",
            Section: "—",
            "Action Needed": "No missing required fields",
          },
        ];
    const missingSheet = XLSX.utils.json_to_sheet(missingRows);
    missingSheet["!cols"] = [{ wch: 7 }, { wch: 52 }, { wch: 26 }, { wch: 36 }];
    XLSX.utils.book_append_sheet(workbook, missingSheet, "Missing Fields");

    const summaryAoa: unknown[][] = [];
    summaryAoa.push(["UNIFIED TENDER SUMMARY"]);
    summaryAoa.push([]);
    if (summary) {
      summary
        .split("\n")
        .filter(Boolean)
        .forEach((line) => summaryAoa.push([line.trim()]));
    } else {
      summaryAoa.push(["No summary generated yet."]);
    }
    if (fileSummaries.length > 0) {
      summaryAoa.push([]);
      summaryAoa.push(["─── INDIVIDUAL FILE SUMMARIES ───"]);
      for (const fs of fileSummaries) {
        summaryAoa.push([]);
        summaryAoa.push([`FILE: ${fs.fileName}`]);
        fs.summary
          .split("\n")
          .filter(Boolean)
          .forEach((line) => summaryAoa.push([line.trim()]));
      }
    }
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryAoa);
    summarySheet["!cols"] = [{ wch: 120 }];
    XLSX.utils.book_append_sheet(workbook, summarySheet, "Executive Summary");

    const filesSheet = XLSX.utils.json_to_sheet(
      uploadedFiles.map((f, i) => ({
        "Sr No": i + 1,
        "File Name": f.fileName,
        Type: f.fileType.toUpperCase(),
        Pages: f.pageCount ?? "—",
        Status: f.status,
        OCR: f.usedOcr ? "Yes" : "No",
      })),
    );
    filesSheet["!cols"] = [
      { wch: 7 },
      { wch: 45 },
      { wch: 10 },
      { wch: 8 },
      { wch: 12 },
      { wch: 8 },
    ];
    XLSX.utils.book_append_sheet(workbook, filesSheet, "Files Processed");

    const baseName =
      uploadedFiles[0]?.fileName.replace(/\.(pdf|xlsx|xls|csv|docx|png|jpe?g|webp)$/i, "") ??
      "spectradoc-output";
    XLSX.writeFile(workbook, `${baseName}-extracted.xlsx`);
  };

  // ── Memos ──────────────────────────────────────────────────────────────────

  const summaryParagraphs = useMemo(
    () =>
      summary
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    [summary],
  );
  const sectionFields = useMemo(
    () => activeSchema.filter((f) => f.section === activeSection),
    [activeSchema, activeSection],
  );
  const progressPercent =
    progress.totalCalls > 0
      ? Math.round((progress.completedCalls / progress.totalCalls) * 100)
      : 0;

  // Derive display label for workspace badge
  const selectedVerticalLabel =
    tenderType === "bsc-hvac"
      ? "BSC HVAC"
      : tenderType === "bsc-hypn"
        ? "BSC HYPN"
        : tenderType === "wastewater"
          ? "Wastewater"
          : "Industry Water";

  if (!mounted) return null;

  // ════════════════════════════════════════════════════════════════════════════
  // LOGIN SCREEN
  // ════════════════════════════════════════════════════════════════════════════
  if (step === "login") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f3ee] px-4 transition-colors duration-300 dark:bg-[#0b0b0c]">
        <div className="w-full max-w-sm">
          {/* Logo + title */}
          <div className="mb-8 text-center">
            <img
              src="/wilofinal.png"
              alt="Wilo Logo"
              className="mx-auto mb-4 h-12 w-auto object-contain"
            />
            <h1 className="text-2xl font-semibold tracking-tight text-[#1f1b17] dark:text-[#f4efe8]">
              TendorData Portal
            </h1>
            <p className="mt-1 text-sm text-[#6d665f] dark:text-[#9c948a]">
              Sign in to continue
            </p>
          </div>

          <section className="rounded-[28px] border border-black/10 bg-white p-6 shadow-[0_18px_48px_rgba(0,0,0,0.08)] dark:border-white/10 dark:bg-[#141415]">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#1f1b17] dark:text-[#f4efe8]">
                  Email
                </label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@wilo.com"
                  className="w-full rounded-2xl border border-black/10 bg-[#f7f4ef] px-4 py-3 text-sm outline-none transition focus:border-teal-500 dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#f4efe8]"
                  autoComplete="email"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#1f1b17] dark:text-[#f4efe8]">
                  Password
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-black/10 bg-[#f7f4ef] px-4 py-3 text-sm outline-none transition focus:border-teal-500 dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#f4efe8]"
                  autoComplete="current-password"
                />
              </div>

              {loginError && (
                <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full rounded-2xl bg-teal-600 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loginLoading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <p className="mt-4 text-center text-xs text-[#6d665f] dark:text-[#9c948a]">
              Access control matrix coming soon. Contact your admin for
              credentials.
            </p>
          </section>

          {/* Theme toggle */}
          <div className="mt-4 flex justify-center">
            <button
              onClick={toggleTheme}
              className="rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium text-[#6d665f] transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]"
            >
              {theme === "dark" ? "Switch to light" : "Switch to dark"}
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f6f3ee] text-[#1f1b17] transition-colors duration-300 dark:bg-[#0b0b0c] dark:text-[#f4efe8]">
      <div className="mx-auto max-w-[1600px] px-4 py-4 lg:px-6 lg:py-6">
        {/* ── Header ── */}
        <header className="sticky top-3 z-30 mb-6 rounded-[28px] border border-black/10 bg-white/85 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.08)] backdrop-blur-xl dark:border-white/10 dark:bg-[#141415]/85">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src="/wilofinal.png"
                alt="Wilo Logo"
                className="h-12 w-auto shrink-0 object-contain"
              />
              <div className="min-w-0">
                <h1 className="truncate text-xl font-semibold tracking-tight lg:text-2xl">
                  TendorData extraction portal
                </h1>
                <p className="truncate text-sm text-[#6d665f] dark:text-[#9c948a]">
                  Multi-file tender extraction - {activeSchema.length} fields from PDF / Excel files
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {step === "workspace" && (
                <button
                  onClick={handleBack}
                  className="rounded-full border border-black/10 bg-[#f6f3ee] px-4 py-2 text-sm font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
                >
                  ← Back
                </button>
              )}

              {/* Your custom sign-out logic component */}
              <div className="rounded-full border border-black/10 bg-[#f6f3ee] px-4 py-2 text-sm font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]">
                <SignOutButton />
              </div>

              <button
                onClick={toggleTheme}
                className="rounded-full border border-black/10 bg-[#f6f3ee] px-4 py-2 text-sm font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
              >
                {theme === "dark" ? "Switch to light" : "Switch to dark"}
              </button>
            </div>
          </div>
        </header>

        {/* ══════════════════════════════════════════════════════════════════════
            STEP 1 — SETUP: Business Vertical selector + file upload
         ══════════════════════════════════════════════════════════════════════ */}
        {step === "setup" && (
          <div className="mx-auto max-w-2xl">
            <Card>
              {/* Title */}
              <div className="mb-8 text-center">
                <p className="mb-2 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
                  Step 1 of 2 — Configure
                </p>
                <h2 className="text-2xl font-semibold tracking-tight">
                  New Tender Analysis
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#6d665f] dark:text-[#9c948a]">
                  Select the Business Vertical, then upload your files to get
                  started.
                </p>
              </div>

              {/* ── Business Vertical Selection ── */}
              <div className="mb-6">
                <p className="mb-3 text-sm font-semibold">
                  Select Business Vertical
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {BUSINESS_VERTICAL_OPTIONS.map((opt) => {
                    const isSelected = verticalSelection === opt.value;
                    const colorMap: Record<string, string> = {
                      teal: "border-teal-500 bg-teal-500/10 ring-2 ring-teal-500/30",
                      violet:
                        "border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/30",
                      amber:
                        "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30",
                    };
                    const dotMap: Record<string, string> = {
                      teal: "bg-teal-500",
                      violet: "bg-violet-500",
                      amber: "bg-amber-500",
                    };
                    return (
                      <button
                        key={opt.value}
                        onClick={() => {
                          setVerticalSelection(opt.value);
                          // For non-BSC options, directly set tender type
                          if (opt.value !== "bsc") {
                            setTenderType(opt.value as TenderType);
                          } else {
                            // Reset sub-selection when BSC is clicked
                            setTenderType(null);
                          }
                        }}
                        className={`relative rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 ${isSelected
                          ? colorMap[opt.color]
                          : "border-black/10 bg-[#f7f4ef] hover:border-black/20 dark:border-white/10 dark:bg-[#1c1c1f] dark:hover:border-white/20"
                          }`}
                      >
                        {isSelected && (
                          <span
                            className={`absolute right-3 top-3 h-2 w-2 rounded-full ${dotMap[opt.color]}`}
                          />
                        )}
                        <p className="mb-1 text-sm font-semibold">
                          {opt.label}
                        </p>
                        <p className="text-xs leading-5 text-[#6d665f] dark:text-[#9c948a]">
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* ── BSC Sub-options: HVAC / HYPN ── */}
                {verticalSelection === "bsc" && (
                  <div className="mt-4">
                    <p className="mb-3 text-sm font-semibold text-amber-700 dark:text-amber-300">
                      Select BSC Sub-category
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {BSC_SUB_OPTIONS.map((sub) => {
                        const isSubSelected = tenderType === sub.value;
                        return (
                          <button
                            key={sub.value}
                            onClick={() => setTenderType(sub.value)}
                            className={`relative rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 ${isSubSelected
                              ? "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30"
                              : "border-black/10 bg-[#f7f4ef] hover:border-amber-400/40 dark:border-white/10 dark:bg-[#1c1c1f] dark:hover:border-amber-500/30"
                              }`}
                          >
                            {isSubSelected && (
                              <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-amber-500" />
                            )}
                            <p className="mb-1 text-sm font-semibold">
                              {sub.label}
                            </p>
                            <p className="text-xs leading-5 text-[#6d665f] dark:text-[#9c948a]">
                              {sub.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* ── File Upload ── */}
              <div className="mb-8">
                <p className="mb-3 text-sm font-semibold">
                  Upload Tender Files
                </p>
                <label className="mb-4 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[20px] border-2 border-dashed border-black/15 bg-[#f1ece4] px-4 py-8 text-center transition hover:border-teal-500/40 hover:bg-[#ece4d9] dark:border-white/10 dark:bg-[#1c1c1f] dark:hover:border-teal-400/30">
                  <div className="rounded-2xl bg-teal-600 px-5 py-2.5 text-sm font-medium text-white">
                    + Add Files
                  </div>
                  <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
                    PDF, XLSX, XLS, CSV, DOCX, or scanned images (PNG/JPG) — multiple files supported
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.xlsx,.xls,.csv,.docx,.doc,.png,.jpg,.jpeg,.webp"
                    multiple
                    onChange={handleFilesChange}
                    className="hidden"
                  />
                </label>

                {/* File list */}
                {uploadedFiles.length > 0 && (
                  <div className="space-y-2">
                    {uploadedFiles.map((f) => (
                      <div
                        key={f.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-[#f7f4ef] px-4 py-3 dark:border-white/10 dark:bg-[#1c1c1f]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${f.fileType === "pdf"
                              ? "bg-red-500/10 text-red-600 dark:text-red-400"
                              : f.fileType === "image"
                                ? "bg-sky-500/10 text-sky-600 dark:text-sky-400"
                                : f.fileType === "word"
                                  ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              }`}
                          >
                            {f.fileType}
                          </span>
                          {f.usedOcr && (
                            <span className="shrink-0 rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-600 dark:text-violet-400">
                              OCR
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {f.fileName}
                            </p>
                            <p className="text-xs text-[#6d665f] dark:text-[#9c948a]">
                              {f.status === "processing"
                                ? "Reading..."
                                : f.status === "error"
                                  ? "Error reading file"
                                  : f.pageCount
                                    ? `${f.pageCount} pages`
                                    : "Ready"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${f.status === "error"
                              ? "bg-red-500/10 text-red-600 dark:text-red-400"
                              : f.status === "processing"
                                ? "bg-amber-500/10 text-amber-600 dark:text-amber-300"
                                : "bg-black/5 text-[#6d665f] dark:bg-white/5 dark:text-[#9c948a]"
                              }`}
                          >
                            {f.status}
                          </span>
                          <button
                            onClick={() => removeFile(f.id)}
                            className="text-xs text-red-500 hover:text-red-400"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ── Next Button ── */}
              <button
                onClick={handleNext}
                disabled={!tenderType || readyFiles.length === 0}
                className="w-full rounded-2xl bg-teal-600 py-3.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {!tenderType
                  ? "Select a Business Vertical to continue"
                  : readyFiles.length === 0
                    ? "Upload at least one file to continue"
                    : `Continue with ${readyFiles.length} file${readyFiles.length !== 1 ? "s" : ""} →`}
              </button>
            </Card>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            STEP 2 — WORKSPACE
         ══════════════════════════════════════════════════════════════════════ */}
        {step === "workspace" && (
          <div className="space-y-6">
            {/* ── Sticky context bar ── */}
            <div className="rounded-[20px] border border-black/10 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#141415]">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#6d665f] dark:text-[#9c948a]">
                    Business Vertical
                  </span>
                  <span className="rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-xs font-semibold text-teal-700 dark:text-teal-300">
                    {selectedVerticalLabel}
                  </span>
                </div>
                <div className="h-4 w-px bg-black/10 dark:bg-white/10" />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[#6d665f] dark:text-[#9c948a]">
                    Files
                  </span>
                  {uploadedFiles.map((f) => (
                    <span
                      key={f.id}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${f.fileType === "pdf"
                        ? "bg-red-500/10 text-red-700 dark:text-red-300"
                        : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        }`}
                    >
                      <span className="font-bold uppercase opacity-60">
                        {f.fileType}
                      </span>
                      {f.fileName}
                    </span>
                  ))}
                </div>
                <div className="ml-auto">
                  <span className="rounded-full border border-black/10 bg-[#f6f3ee] px-3 py-1 text-xs text-[#6d665f] dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]">
                    {activeSchema.length} fields • {activeSections.length}{" "}
                    sections
                  </span>
                </div>
              </div>
            </div>

            {/* ── 3 output panels ── */}
            <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              {/* LEFT: Extraction panel */}
              <div className="space-y-6">
                {/* ── Extraction action card ── */}
                <Card>
                  <div className="mb-5">
                    <p className="mb-1 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
                      Panel 1 — Field Extraction
                    </p>
                    <h2 className="text-xl font-semibold tracking-tight">
                      Extract &amp; Export to Excel
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-[#6d665f] dark:text-[#9c948a]">
                      Extract all {activeSchema.length} fields from your
                      uploaded files and download as a structured Excel
                      workbook.
                    </p>
                  </div>

                  {readyFiles.length > 0 && (
                    <div className="mb-4 grid grid-cols-3 gap-3">
                      <MiniCard
                        title="Files Ready"
                        text={`${readyFiles.length} file(s)`}
                      />
                      <MiniCard
                        title="Fields"
                        text={`${activeSchema.length} fields`}
                      />
                      <MiniCard
                        title="Est. Calls"
                        text={`~${estimatedCalls} calls`}
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={handleExtract}
                      disabled={readyFiles.length === 0 || extracting}
                      className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {extracting
                        ? `Extracting... (${progress.completedCalls}/${progress.totalCalls} calls)`
                        : `Proceed to Extract`}
                    </button>
                    <button
                      onClick={handleDownloadExcel}
                      disabled={!extractedFields}
                      className="rounded-2xl bg-amber-600 px-5 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Download Excel
                    </button>
                  </div>

                  {extracting && (
                    <div className="mt-4">
                      <div className="mb-2 flex items-center justify-between text-xs text-[#6d665f] dark:text-[#9c948a]">
                        <span>
                          Extracting {activeSchema.length} fields from{" "}
                          {readyFiles.length} file(s)...
                        </span>
                        <span>{progressPercent}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                        <div
                          className="h-2 rounded-full bg-emerald-500 transition-all duration-500"
                          style={{ width: `${progressPercent || 5}%` }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-[#6d665f] dark:text-[#9c948a]">
                        This may take 2–5 minutes. Please wait.
                      </p>
                    </div>
                  )}

                  {!extracting && totalCallsMade > 0 && (
                    <div className="mt-4 rounded-2xl border border-teal-500/20 bg-teal-500/5 px-4 py-3 text-sm text-teal-700 dark:text-teal-300">
                      ✓ Extraction complete — {totalCallsMade} API calls across{" "}
                      {filesProcessed.length} file(s).
                    </div>
                  )}
                </Card>

                {/* ── Extracted fields table ── */}
                <Card>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold">
                        Extracted Fields
                      </h3>
                      <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
                        {extractedFields
                          ? `${Object.values(extractedFields).filter((v) => v !== "Not found").length} of ${activeSchema.length} fields found`
                          : "Extract data to see results here"}
                      </p>
                    </div>
                    {extractedFields && (
                      <button
                        onClick={() =>
                          safeCopy(
                            JSON.stringify(extractedFields, null, 2),
                            "json",
                          )
                        }
                        className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-2 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
                      >
                        {copiedKey === "json" ? "Copied" : "Copy JSON"}
                      </button>
                    )}
                  </div>

                  <div className="mb-4 flex flex-wrap gap-2">
                    {activeSections.map((s) => {
                      const count = extractedFields
                        ? activeSchema.filter(
                          (f) =>
                            f.section === s &&
                            extractedFields[f.key] !== "Not found",
                        ).length
                        : 0;
                      const total = activeSchema.filter(
                        (f) => f.section === s,
                      ).length;
                      return (
                        <button
                          key={s}
                          onClick={() => setActiveSection(s)}
                          className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${activeSection === s
                            ? "bg-teal-600 text-white"
                            : "border border-black/10 bg-[#f7f4ef] text-[#6d665f] hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]"
                            }`}
                        >
                          {s}
                          {extractedFields && (
                            <span className="ml-1 opacity-70">
                              {count}/{total}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {!extractedFields ? (
                    <EmptyState text="No data extracted yet. Click Proceed to Extract above." />
                  ) : (
                    <div className="overflow-hidden rounded-2xl border border-black/10 dark:border-white/10">
                      <div className="max-h-[600px] overflow-auto">
                        <table className="w-full border-collapse text-sm">
                          <thead>
                            <tr className="border-b border-black/10 dark:border-white/10">
                              <th className="bg-[#f7f4ef] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#6d665f] dark:bg-[#1c1c1f] dark:text-[#9c948a]">
                                #
                              </th>
                              <th className="bg-[#f7f4ef] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#6d665f] dark:bg-[#1c1c1f] dark:text-[#9c948a]">
                                Parameter
                              </th>
                              <th className="bg-[#f7f4ef] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-teal-700 dark:bg-[#1c1c1f] dark:text-teal-300">
                                Extracted Value
                              </th>
                              <th className="bg-amber-500/20 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                                Tag 1
                              </th>
                              <th className="bg-amber-500/20 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                                Tag 2
                              </th>
                              <th className="bg-amber-500/20 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                                Tag 3
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {sectionFields.map((f, idx) => {
                              const display = getFieldDisplay(
                                extractedFields,
                                f,
                              );
                              const isNotFound = display.value === "Not found";
                              return (
                                <tr
                                  key={f.key}
                                  className="border-b border-black/10 last:border-b-0 dark:border-white/10"
                                >
                                  <td className="w-10 px-4 py-3 text-xs text-[#6d665f] dark:text-[#9c948a]">
                                    {idx + 1}
                                  </td>
                                  <td className="w-[32%] bg-[#f7f4ef] px-4 py-3 align-top dark:bg-[#1c1c1f]">
                                    <div className="flex flex-col gap-1">
                                      <span className="font-medium text-[#1f1b17] dark:text-[#f4efe8]">
                                        {f.label}
                                      </span>
                                      <div className="flex gap-1">
                                        {f.required && (
                                          <span className="inline-flex w-fit rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
                                            Mandatory
                                          </span>
                                        )}
                                        {!isNotFound &&
                                          display.value.includes(" | ") && (
                                            <span className="inline-flex w-fit rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-300">
                                              Multi-source
                                            </span>
                                          )}
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 align-top">
                                    <div className="flex items-start justify-between gap-3">
                                      <span
                                        className={`leading-7 ${isNotFound ? "text-[#9c948a]" : "text-[#322c26] dark:text-[#e6ddd1]"}`}
                                      >
                                        {display.value}
                                      </span>
                                      {!isNotFound && display.value && (
                                        <button
                                          onClick={() =>
                                            safeCopy(display.value, `f-${f.key}`)
                                          }
                                          className="shrink-0 rounded-full border border-black/10 bg-[#f7f4ef] px-2.5 py-1.5 text-[11px] font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
                                        >
                                          {copiedKey === `f-${f.key}`
                                            ? "Copied"
                                            : "Copy"}
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 align-top leading-7 text-[#322c26] dark:text-[#e6ddd1]">
                                    {display.tag1}
                                  </td>
                                  <td className="px-4 py-3 align-top leading-7 text-[#322c26] dark:text-[#e6ddd1]">
                                    {display.tag2}
                                  </td>
                                  <td className="px-4 py-3 align-top leading-7 text-[#322c26] dark:text-[#e6ddd1]">
                                    {display.tag3}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </Card>
              </div>

              {/* RIGHT: Summary + Chat panels */}
              <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
                {/* ── Panel 2: Summary ── */}
                <Card>
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <p className="mb-1 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
                        Panel 2 — Summary
                      </p>
                      <h3 className="text-lg font-semibold">
                        Executive Summary
                      </h3>
                      <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
                        AI-generated summary across all uploaded files
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={handleSummary}
                        disabled={summaryLoading}
                        className="rounded-2xl bg-violet-600 px-4 py-2 text-xs font-medium text-white transition hover:-translate-y-0.5 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {summaryLoading ? "Generating..." : "Generate"}
                      </button>
                      {summary && (
                        <button
                          onClick={() => safeCopy(summary, "summary")}
                          className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-2 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
                        >
                          {copiedKey === "summary" ? "Copied" : "Copy"}
                        </button>
                      )}
                    </div>
                  </div>
                  {!summary ? (
                    <EmptyState text="Click Generate to produce an AI summary of all uploaded files." />
                  ) : (
                    <div className="max-h-[280px] overflow-y-auto rounded-2xl border border-black/10 bg-[#f7f4ef] p-5 dark:border-white/10 dark:bg-[#1c1c1f]">
                      <div className="space-y-4 text-sm leading-7 text-[#322c26] dark:text-[#e6ddd1]">
                        {summaryParagraphs.map((p, i) => (
                          <p key={i}>{p}</p>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>

                {/* ── Panel 3: Chat ── */}
                <Card>
                  <div className="mb-3">
                    <p className="mb-1 text-xs uppercase tracking-[0.22em] text-[#6d665f] dark:text-[#9c948a]">
                      Panel 3 — Chat
                    </p>
                    <h3 className="text-lg font-semibold">Chat with Files</h3>
                    <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
                      Ask questions across all uploaded tender files
                    </p>
                  </div>
                  <div className="mb-4 max-h-[320px] space-y-3 overflow-y-auto rounded-2xl border border-black/10 bg-[#f7f4ef] p-4 dark:border-white/10 dark:bg-[#1c1c1f]">
                    {chat.length === 0 ? (
                      <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
                        Ask things like &quot;What is the rated flow?&quot; or
                        &quot;Which files mention NFPA 20?&quot;
                      </p>
                    ) : (
                      chat.map((msg, i) => (
                        <div
                          key={i}
                          className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${msg.role === "user" ? "bg-cyan-600 text-white" : "border border-black/10 bg-white text-[#322c26] dark:border-white/10 dark:bg-[#121214] dark:text-[#e6ddd1]"}`}
                          >
                            {msg.content}
                          </div>
                        </div>
                      ))
                    )}
                    {chatLoading && (
                      <p className="text-sm text-teal-600 dark:text-teal-300">
                        Thinking...
                      </p>
                    )}
                  </div>
                  <div className="flex gap-3">
                    <input
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleChat();
                      }}
                      placeholder="Ask about the tender files..."
                      className="flex-1 rounded-2xl border border-black/10 bg-[#f7f4ef] px-4 py-3 text-sm outline-none transition focus:border-cyan-500 dark:border-white/10 dark:bg-[#1c1c1f]"
                    />
                    <button
                      onClick={handleChat}
                      disabled={
                        !question.trim() ||
                        uploadedFiles.length === 0 ||
                        chatLoading
                      }
                      className="rounded-2xl bg-cyan-600 px-4 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Ask
                    </button>
                  </div>
                </Card>

                {/* ── Raw File Text ── */}
                <Card>
                  <div className="mb-3">
                    <h3 className="text-lg font-semibold">Raw File Text</h3>
                    <p className="text-sm text-[#6d665f] dark:text-[#9c948a]">
                      View extracted text per file — for debugging
                    </p>
                  </div>
                  {uploadedFiles.length === 0 ? (
                    <EmptyState text="No files uploaded yet." />
                  ) : (
                    <div className="space-y-3">
                      {uploadedFiles.map((f) => (
                        <div key={f.id}>
                          <div className="flex items-center justify-between gap-3">
                            <span className="truncate text-sm font-medium">
                              {f.fileName}
                            </span>
                            <div className="flex gap-2">
                              <button
                                onClick={() =>
                                  safeCopy(f.fileText || "", `raw-${f.id}`)
                                }
                                className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-1.5 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
                              >
                                {copiedKey === `raw-${f.id}`
                                  ? "Copied"
                                  : "Copy"}
                              </button>
                              <button
                                onClick={() =>
                                  setShowRawSection((p) =>
                                    p === f.id ? null : f.id,
                                  )
                                }
                                className="rounded-full border border-black/10 bg-[#f7f4ef] px-3 py-1.5 text-xs font-medium transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#1c1c1f]"
                              >
                                {showRawSection === f.id ? "Hide" : "Show"}
                              </button>
                            </div>
                          </div>
                          {showRawSection === f.id && (
                            <div className="mt-2 max-h-[200px] overflow-y-auto rounded-2xl border border-black/10 bg-[#f7f4ef] p-4 dark:border-white/10 dark:bg-[#1c1c1f]">
                              <pre className="whitespace-pre-wrap text-xs leading-6 text-[#4a433c] dark:text-[#d0c6b9]">
                                {f.fileText || "No text extracted."}
                              </pre>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

// ─── Shared UI Components ──────────────────────────────────────────────────────

function Card({ children }: { children: React.ReactNode }) {
  return (
    <section className="rounded-[28px] border border-black/10 bg-white p-5 shadow-[0_18px_48px_rgba(0,0,0,0.08)] transition-colors duration-300 dark:border-white/10 dark:bg-[#141415] dark:shadow-[0_18px_48px_rgba(0,0,0,0.32)] lg:p-6">
      {children}
    </section>
  );
}

function MiniCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-black/10 bg-[#f7f4ef] p-4 dark:border-white/10 dark:bg-[#1c1c1f]">
      <div className="mb-1 text-sm font-medium">{title}</div>
      <div className="text-sm leading-6 text-[#6d665f] dark:text-[#9c948a]">
        {text}
      </div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-black/10 bg-[#f7f4ef] px-4 py-8 text-center text-sm text-[#6d665f] dark:border-white/10 dark:bg-[#1c1c1f] dark:text-[#9c948a]">
      {text}
    </div>
  );
}
