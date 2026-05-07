export type OptimizeResumeRequest = {
  resumeText: string;
  jobDescription: string;
  options?: {
    tone?: string;
    targetRole?: string;
  };
};

export type OptimizeResumeResponse = {
  optimizedResume: string;
  atsScore: number;
  missingKeywords: string[];
  improvementSuggestions: string[];
  historyId: string | null;
};

export type ExtractResumeResponse = {
  resumeText: string;
};

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

export async function extractResumeFromPdf(
  file: File,
  signal?: AbortSignal
): Promise<ExtractResumeResponse> {
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(`${API_URL}/extract-resume`, {
    method: "POST",
    body: form,
    signal
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      data?.message ||
      data?.error ||
      `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return data as ExtractResumeResponse;
}

export async function optimizeResume(
  body: OptimizeResumeRequest,
  signal?: AbortSignal
): Promise<OptimizeResumeResponse> {
  const res = await fetch(`${API_URL}/optimize-resume`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      data?.message ||
      data?.error ||
      `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return data as OptimizeResumeResponse;
}

