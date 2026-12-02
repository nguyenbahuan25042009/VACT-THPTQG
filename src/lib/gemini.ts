export interface GeminiInlinePart {
  inline_data: {
    mime_type: string;
    data: string;
  };
}

export interface GeminiTextPart {
  text: string;
}

export type GeminiPart = GeminiTextPart | GeminiInlinePart;

const DEFAULT_PARSE_MODEL = process.env.GEMINI_PARSE_MODEL || "gemini-4-hydrogen";
const DEFAULT_DIAGNOSE_MODEL = process.env.GEMINI_DIAGNOSE_MODEL || "gemini-4-neon";

// Fallback chain in case the user's API key tier maps to Gemini 2.5 series
const PARSE_FALLBACKS = [DEFAULT_PARSE_MODEL, "gemini-2.5-flash", "gemini-2.0-flash"];
const DIAGNOSE_FALLBACKS = [DEFAULT_DIAGNOSE_MODEL, "gemini-2.5-pro", "gemini-2.5-flash"];

export async function callGemini(
  task: "parse" | "diagnose",
  parts: GeminiPart[],
  opts?: { jsonMode?: boolean; temperature?: number }
): Promise<{ text: string; modelUsed: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Thiếu biến môi trường GEMINI_API_KEY trên máy chủ / Vercel.");
  }

  const candidates = Array.from(new Set(task === "parse" ? PARSE_FALLBACKS : DIAGNOSE_FALLBACKS));
  let lastErr = "";

  for (const model of candidates) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body: Record<string, unknown> = {
      contents: [{ role: "user", parts }],
      generationConfig: {
        temperature: opts?.temperature ?? (task === "parse" ? 0.1 : 0.4),
        ...(opts?.jsonMode ? { responseMimeType: "application/json" } : {})
      }
    };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (text) return { text, modelUsed: model };
      lastErr = `Model ${model} trả về nội dung rỗng.`;
    } else {
      const errBody = await res.text();
      lastErr = `Model ${model} HTTP ${res.status}: ${errBody.slice(0, 220)}`;
      // Retry next fallback only if model not found / unavailable
      if (res.status !== 404 && res.status !== 400 && res.status !== 503) {
        break;
      }
    }
  }

  throw new Error(lastErr || "Không thể kết nối Gemini API.");
}
