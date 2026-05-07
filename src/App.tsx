import { useMemo, useRef, useState } from "react";
import { extractResumeFromPdf, optimizeResume } from "./lib/api";
import { downloadTextAsPdf } from "./lib/pdfExport";

type Status = "idle" | "extracting" | "optimizing" | "done" | "error";

function cx(...classes: Array<string | false | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export default function App() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState<string>("");
  const [jobDescription, setJobDescription] = useState<string>("");
  const [targetRole, setTargetRole] = useState<string>("");
  const [optimizedResume, setOptimizedResume] = useState<string>("");
  const [atsScore, setAtsScore] = useState<number | null>(null);
  const [missingKeywords, setMissingKeywords] = useState<string[]>([]);
  const [improvementSuggestions, setImprovementSuggestions] = useState<string[]>(
    []
  );

  const abortRef = useRef<AbortController | null>(null);
  const extractAbortRef = useRef<AbortController | null>(null);

  const canOptimize = useMemo(() => {
    return resumeText.trim().length >= 50 && jobDescription.trim().length >= 30;
  }, [resumeText, jobDescription]);

  async function onPickFile(file: File | null) {
    setError(null);
    setOptimizedResume("");
    setAtsScore(null);
    setMissingKeywords([]);
    setImprovementSuggestions([]);
    setResumeFile(file);
    setResumeText("");
    extractAbortRef.current?.abort();
    extractAbortRef.current = new AbortController();

    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please upload a PDF file.");
      return;
    }

    try {
      setStatus("extracting");
      const res = await extractResumeFromPdf(file, extractAbortRef.current.signal);
      setResumeText(res.resumeText);
      setStatus("idle");
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Failed to extract text from PDF.");
    }
  }

  async function onOptimize() {
    setError(null);
    setOptimizedResume("");
    setAtsScore(null);
    setMissingKeywords([]);
    setImprovementSuggestions([]);
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    try {
      setStatus("optimizing");
      const res = await optimizeResume(
        {
          resumeText,
          jobDescription,
          options: {
            tone: "professional",
            targetRole: targetRole.trim() || undefined
          }
        },
        abortRef.current.signal
      );
      setOptimizedResume(res.optimizedResume);
      setAtsScore(res.atsScore);
      setMissingKeywords(res.missingKeywords || []);
      setImprovementSuggestions(res.improvementSuggestions || []);
      setStatus("done");
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Optimization failed.");
    }
  }

  function onDownloadPdf() {
    const nameBase =
      (resumeFile?.name || "optimized_resume").replace(/\.pdf$/i, "") ||
      "optimized_resume";
    downloadTextAsPdf(`${nameBase}_optimized.pdf`, optimizedResume);
  }

  return (
    <div className="min-h-dvh">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <header className="flex flex-col gap-2">
          <div className="inline-flex items-center gap-2">
            <div className="h-10 w-10 rounded-2xl bg-indigo-600/10 ring-1 ring-indigo-600/15 grid place-items-center shadow-sm">
              <span className="text-indigo-700 font-semibold">AI</span>
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                AI Resume Optimizer
              </h1>
              <p className="text-sm text-slate-600">
                Upload your resume PDF, paste a job description, and get an ATS‑friendly
                optimized version.
              </p>
            </div>
          </div>
        </header>

        <main className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 p-6">
            <h2 className="text-base font-semibold">Inputs</h2>
            <p className="mt-1 text-sm text-slate-600">
              We’ll extract text from your PDF and optimize it against the job description.
            </p>

            <div className="mt-6 grid gap-4">
              <div>
                <label className="text-sm font-medium text-slate-800">
                  Resume (PDF)
                </label>
                <div className="mt-2 flex items-center gap-3">
                  <input
                    type="file"
                    accept="application/pdf"
                    className="block w-full text-sm file:mr-4 file:rounded-xl file:border-0 file:bg-indigo-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-indigo-500"
                    onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
                    disabled={status === "optimizing" || status === "extracting"}
                  />
                </div>
                <div className="mt-2 text-xs text-slate-500">
                  {status === "extracting"
                    ? "Extracting text from PDF…"
                    : resumeFile
                      ? `Selected: ${resumeFile.name}`
                      : "No file selected."}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-800">
                  Target role (optional)
                </label>
                <input
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g., Frontend Engineer"
                  className="mt-2 w-full rounded-2xl bg-white ring-1 ring-slate-200 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500/30"
                  disabled={status === "optimizing" || status === "extracting"}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-800">
                  Job description
                </label>
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the job description here…"
                  className="mt-2 h-44 w-full resize-none rounded-2xl bg-white ring-1 ring-slate-200 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500/30"
                  disabled={status === "optimizing" || status === "extracting"}
                />
                <div className="mt-2 text-xs text-slate-500">
                  Tip: include responsibilities, required skills, and keywords.
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-800">
                  Extracted resume text (preview)
                </label>
                <textarea
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Resume text will appear here after PDF upload (you can edit it)."
                  className="mt-2 h-44 w-full resize-none rounded-2xl bg-white ring-1 ring-slate-200 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500/30"
                  disabled={status === "optimizing" || status === "extracting"}
                />
              </div>

              {error ? (
                <div className="rounded-2xl bg-rose-50 ring-1 ring-rose-200 px-4 py-3 text-sm text-rose-700">
                  {error}
                </div>
              ) : null}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  onClick={onOptimize}
                  disabled={!canOptimize || status === "optimizing" || status === "extracting"}
                  className={cx(
                    "inline-flex items-center justify-center rounded-2xl px-5 py-3 text-sm font-semibold ring-1 transition",
                    canOptimize && status !== "optimizing" && status !== "extracting"
                      ? "bg-indigo-600 text-white ring-indigo-600/20 hover:bg-indigo-500"
                      : "bg-slate-100 text-slate-400 ring-slate-200 cursor-not-allowed"
                  )}
                >
                  {status === "optimizing" ? "Optimizing…" : "Optimize Resume"}
                </button>

                <div className="text-xs text-slate-500">
                  Resume: {resumeText.trim().length} chars • JD:{" "}
                  {jobDescription.trim().length} chars
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">Optimized resume</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Review and download as PDF.
                </p>
              </div>

              <button
                onClick={onDownloadPdf}
                disabled={!optimizedResume}
                className={cx(
                  "rounded-2xl px-4 py-2 text-sm font-semibold ring-1 transition",
                  optimizedResume
                    ? "bg-emerald-600 text-white ring-emerald-600/20 hover:bg-emerald-500"
                    : "bg-slate-100 text-slate-400 ring-slate-200 cursor-not-allowed"
                )}
              >
                Download PDF
              </button>
            </div>

            <div className="mt-6">
              {atsScore !== null ? (
                <div className="mb-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-200 p-4">
                    <div className="text-xs font-medium text-slate-500">
                      ATS score
                    </div>
                    <div className="mt-1 text-2xl font-semibold text-slate-900">
                      {Math.round(atsScore)}%
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${Math.max(0, Math.min(100, atsScore))}%` }}
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-200 p-4 sm:col-span-2">
                    <div className="text-xs font-medium text-slate-500">
                      Missing keywords
                    </div>
                    {missingKeywords.length ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {missingKeywords.slice(0, 18).map((k) => (
                          <span
                            key={k}
                            className="rounded-full bg-white ring-1 ring-slate-200 px-2.5 py-1 text-xs text-slate-700"
                          >
                            {k}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-2 text-sm text-slate-600">
                        No major missing keywords detected.
                      </div>
                    )}
                  </div>
                </div>
              ) : null}

              {optimizedResume ? (
                <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-200 p-4">
                  <pre className="whitespace-pre-wrap text-sm leading-relaxed text-slate-900">
                    {optimizedResume}
                  </pre>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
                  {status === "optimizing"
                    ? "Generating your optimized resume…"
                    : "Your optimized resume will appear here."}
                </div>
              )}

              {improvementSuggestions.length ? (
                <div className="mt-4 rounded-2xl bg-slate-50 ring-1 ring-slate-200 p-4">
                  <div className="text-sm font-semibold">Improvement suggestions</div>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                    {improvementSuggestions.slice(0, 10).map((s, idx) => (
                      <li key={`${idx}-${s}`}>{s}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </section>
        </main>

        <footer className="mt-10 text-xs text-slate-500">
          This tool helps rewrite and optimize formatting/keywords, but you should
          always verify accuracy before submitting.
        </footer>
      </div>
    </div>
  );
}

