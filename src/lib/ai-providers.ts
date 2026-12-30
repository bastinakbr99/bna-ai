import type { ProviderStatus, SubtitleSegment } from "./types";

export function getProviderStatus(): ProviderStatus {
  return {
    groq: Boolean(process.env.GROQ_API_KEY?.trim()),
    gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    huggingface: Boolean(process.env.HUGGINGFACE_API_KEY?.trim()),
  };
}

export interface SimpleMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface TextGenOptions {
  messages: SimpleMessage[];
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface TextGenResult {
  text: string;
  providerUsed: string;
}

const DEFAULT_GROQ_CHAT_MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3.8-27b",
  "llama-3.3-70b-versatile",
];

const DEFAULT_GEMINI_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
];

const DEFAULT_GROQ_VISION_MODELS = [
  "qwen/qwen3.8-27b",
  "meta-llama/llama-4-scout-17b-16e-instruct",
];

function uniqueModels(primary: string | undefined, defaults: string[]): string[] {
  const list = primary ? [primary, ...defaults] : [...defaults];
  return list.filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i);
}

async function discoverGeminiFlashModel(apiKey: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const models = Array.isArray(data?.models) ? data.models : [];
    const candidate = models.find(
      (m: { name?: string; supportedGenerationMethods?: string[] }) =>
        typeof m.name === "string" &&
        m.name.includes("flash") &&
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes("generateContent")
    );
    return candidate?.name ? String(candidate.name).replace(/^models\//, "") : null;
  } catch {
    return null;
  }
}

async function discoverGroqChatModel(apiKey: string): Promise<string | null> {
  try {
    const res = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const models = Array.isArray(data?.data) ? data.data : [];
    const candidate = models.find(
      (m: { id?: string }) =>
        typeof m.id === "string" &&
        !m.id.toLowerCase().includes("whisper") &&
        !m.id.toLowerCase().includes("tts") &&
        !m.id.toLowerCase().includes("guard")
    );
    return candidate?.id ? String(candidate.id) : null;
  } catch {
    return null;
  }
}

async function callGroqChat({
  messages,
  systemPrompt,
  model,
  temperature = 0.7,
  maxTokens = 2048,
}: TextGenOptions): Promise<TextGenResult> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GROQ_API_KEY belum diisi di file .env.local");
  }

  const finalMessages = systemPrompt
    ? [{ role: "system", content: systemPrompt }, ...messages]
    : messages;

  const modelsToTry = uniqueModels(model, DEFAULT_GROQ_CHAT_MODELS);
  let lastError = "";

  for (let i = 0; i < modelsToTry.length; i++) {
    const currentModel = modelsToTry[i];
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: currentModel,
        messages: finalMessages,
        temperature,
        max_tokens: maxTokens,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      if (text) {
        return { text, providerUsed: `Groq (${currentModel})` };
      }
      lastError = "Groq tidak mengembalikan jawaban.";
    } else {
      lastError = `Groq API error (${res.status}): ${await res.text()}`;
      // If all static models failed with 404/400, try dynamic discovery once
      if (i === modelsToTry.length - 1 && (res.status === 404 || res.status === 400)) {
        const discovered = await discoverGroqChatModel(apiKey);
        if (discovered && !modelsToTry.includes(discovered)) {
          modelsToTry.push(discovered);
        }
      }
    }
  }

  throw new Error(lastError || "Gagal menghubungi Groq API.");
}

async function callGeminiChat({
  messages,
  systemPrompt,
  model,
  temperature = 0.7,
  maxTokens = 2048,
}: TextGenOptions): Promise<TextGenResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY belum diisi di file .env.local");
  }

  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const payload: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens: maxTokens,
    },
  };

  if (systemPrompt) {
    payload.systemInstruction = {
      parts: [{ text: systemPrompt }],
    };
  }

  const modelsToTry = uniqueModels(model, DEFAULT_GEMINI_MODELS);
  let lastError = "";

  for (let i = 0; i < modelsToTry.length; i++) {
    const currentModel = modelsToTry[i];
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );

    if (res.ok) {
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts;
      const text = Array.isArray(parts)
        ? parts
            .map((p: { text?: string }) => p.text ?? "")
            .join("")
            .trim()
        : "";
      if (text) {
        return { text, providerUsed: `Gemini (${currentModel})` };
      }
      lastError = "Gemini tidak mengembalikan teks.";
    } else {
      lastError = `Gemini API error (${res.status}): ${await res.text()}`;
      if (i === modelsToTry.length - 1 && res.status === 404) {
        const discovered = await discoverGeminiFlashModel(apiKey);
        if (discovered && !modelsToTry.includes(discovered)) {
          modelsToTry.push(discovered);
        }
      }
    }
  }

  throw new Error(lastError || "Gagal menghubungi Gemini API.");
}

export async function generateText(
  options: TextGenOptions & { preferredProvider?: "auto" | "groq" | "gemini" }
): Promise<TextGenResult> {
  const status = getProviderStatus();
  const preferred = options.preferredProvider ?? "auto";

  if (!status.groq && !status.gemini) {
    throw new Error(
      "Belum ada API Key aktif. Isi minimal GROQ_API_KEY atau GEMINI_API_KEY di file .env.local lalu restart server."
    );
  }

  const isGeminiModel = Boolean(options.model?.startsWith("gemini"));
  const isGroqModel = Boolean(
    options.model &&
      !isGeminiModel &&
      options.model !== "auto"
  );

  // Explicit Gemini request
  if ((preferred === "gemini" || isGeminiModel) && status.gemini) {
    try {
      return await callGeminiChat({
        ...options,
        model: isGeminiModel ? options.model : DEFAULT_GEMINI_MODELS[0],
      });
    } catch (geminiErr) {
      if (status.groq && preferred === "auto") {
        try {
          return await callGroqChat({
            ...options,
            model: DEFAULT_GROQ_CHAT_MODELS[0],
          });
        } catch (groqErr) {
          throw new Error(
            `${geminiErr instanceof Error ? geminiErr.message : geminiErr} | Fallback Groq: ${groqErr instanceof Error ? groqErr.message : groqErr}`
          );
        }
      }
      throw geminiErr;
    }
  }

  // Explicit or default Groq request
  if ((preferred === "groq" || isGroqModel || preferred === "auto") && status.groq) {
    try {
      return await callGroqChat({
        ...options,
        model: isGroqModel ? options.model : DEFAULT_GROQ_CHAT_MODELS[0],
      });
    } catch (groqErr) {
      if (status.gemini) {
        try {
          return await callGeminiChat({
            ...options,
            model: DEFAULT_GEMINI_MODELS[0],
          });
        } catch (geminiErr) {
          throw new Error(
            `Groq gagal & Gemini gagal. Groq: ${groqErr instanceof Error ? groqErr.message : groqErr} | Gemini: ${geminiErr instanceof Error ? geminiErr.message : geminiErr}`
          );
        }
      }
      throw groqErr;
    }
  }

  // Fallback to Gemini if Groq isn't configured
  return await callGeminiChat({
    ...options,
    model: isGeminiModel ? options.model : DEFAULT_GEMINI_MODELS[0],
  });
}

export async function analyzeImage({
  imageBase64,
  mimeType,
  prompt,
}: {
  imageBase64: string;
  mimeType: string;
  prompt: string;
}): Promise<TextGenResult> {
  const status = getProviderStatus();

  if (!status.gemini && !status.groq) {
    throw new Error(
      "Untuk analisis gambar, isi GEMINI_API_KEY atau GROQ_API_KEY (gratis) di file .env.local lalu restart server."
    );
  }

  let lastErr = "";

  // Prefer Gemini Vision first because it excels at OCR & Indonesian image captioning
  if (status.gemini) {
    const apiKey = process.env.GEMINI_API_KEY!.trim();
    const models = [...DEFAULT_GEMINI_MODELS];
    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [
                    { text: prompt },
                    {
                      inlineData: {
                        mimeType,
                        data: imageBase64,
                      },
                    },
                  ],
                },
              ],
            }),
          }
        );

        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts
            ?.map((p: { text?: string }) => p.text ?? "")
            .join("")
            .trim();
          if (text) {
            return { text, providerUsed: `Gemini Vision (${model})` };
          }
        } else {
          lastErr = `Gemini Vision (${res.status}): ${await res.text()}`;
          if (i === models.length - 1 && res.status === 404) {
            const discovered = await discoverGeminiFlashModel(apiKey);
            if (discovered && !models.includes(discovered)) {
              models.push(discovered);
            }
          }
        }
      } catch (e) {
        lastErr = e instanceof Error ? e.message : String(e);
      }
    }
  }

  // Fallback to Groq Vision (Qwen 3.8 27B / Llama Vision)
  if (status.groq) {
    const apiKey = process.env.GROQ_API_KEY!.trim();
    for (const model of DEFAULT_GROQ_VISION_MODELS) {
      const res = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: "user",
                content: [
                  { type: "text", text: prompt },
                  {
                    type: "image_url",
                    image_url: {
                      url: `data:${mimeType};base64,${imageBase64}`,
                    },
                  },
                ],
              },
            ],
            max_tokens: 2048,
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text) {
          return { text, providerUsed: `Groq Vision (${model})` };
        }
      } else {
        lastErr = `Groq Vision error (${res.status}): ${await res.text()}`;
      }
    }
  }

  throw new Error(
    lastErr || "Gagal menganalisis gambar. Periksa API key Gemini/Groq kamu."
  );
}

export async function transcribeAudioWithGroq({
  file,
  language,
  verbose = false,
}: {
  file: File;
  language?: string;
  verbose?: boolean;
}): Promise<{
  text: string;
  language?: string;
  duration?: number;
  segments: SubtitleSegment[];
  providerUsed: string;
}> {
  const groqKey = process.env.GROQ_API_KEY?.trim();

  if (groqKey) {
    const models = ["whisper-large-v3-turbo", "whisper-large-v3"];
    let lastError = "";

    for (const model of models) {
      const formData = new FormData();
      formData.append("file", file, file.name || "audio.webm");
      formData.append("model", model);
      formData.append("response_format", verbose ? "verbose_json" : "json");
      if (language && language !== "auto") {
        formData.append("language", language);
      }

      const res = await fetch(
        "https://api.groq.com/openai/v1/audio/transcriptions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${groqKey}`,
          },
          body: formData,
        }
      );

      if (res.ok) {
        const data = await res.json();
        const rawSegments = Array.isArray(data.segments) ? data.segments : [];
        const segments: SubtitleSegment[] = rawSegments.map(
          (
            seg: { id?: number; start?: number; end?: number; text?: string },
            index: number
          ) => ({
            id: seg.id ?? index + 1,
            start: Number(seg.start ?? 0),
            end: Number(seg.end ?? 0),
            text: String(seg.text ?? "").trim(),
          })
        );

        return {
          text: String(data.text ?? "").trim(),
          language: data.language,
          duration: data.duration,
          segments,
          providerUsed: `Groq Whisper (${model})`,
        };
      }

      lastError = `Groq Whisper error (${res.status}): ${await res.text()}`;
    }

    throw new Error(lastError || "Gagal transkripsi audio dengan Groq Whisper.");
  }

  // Fallback to Gemini Audio if GROQ_API_KEY is not set
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const base64 = buffer.toString("base64");
    const mimeType = file.type || "audio/mpeg";
    const prompt = verbose
      ? `Transkripsikan audio ini secara akurat${language && language !== "auto" ? ` dalam bahasa kode "${language}"` : ""}. Kembalikan HANYA JSON valid dengan format: {"text": "teks lengkap", "segments": [{"start": 0, "end": 4.5, "text": "kalimat pertama"}]}`
      : `Transkripsikan seluruh ucapan dalam audio ini secara akurat${language && language !== "auto" ? ` dalam bahasa kode "${language}"` : ""}. Tulis hasil transkripsinya saja tanpa komentar tambahan.`;

    const models = [...DEFAULT_GEMINI_MODELS];
    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  { text: prompt },
                  { inlineData: { mimeType, data: base64 } },
                ],
              },
            ],
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const rawText =
          data?.candidates?.[0]?.content?.parts
            ?.map((p: { text?: string }) => p.text ?? "")
            .join("")
            .trim() ?? "";

        if (verbose) {
          try {
            const cleaned = rawText
              .replace(/^```json\s*/i, "")
              .replace(/^```\s*/i, "")
              .replace(/```$/i, "")
              .trim();
            const parsed = JSON.parse(cleaned);
            const segs: SubtitleSegment[] = Array.isArray(parsed.segments)
              ? parsed.segments.map(
                  (s: { start?: number; end?: number; text?: string }, idx: number) => ({
                    id: idx + 1,
                    start: Number(s.start ?? idx * 4),
                    end: Number(s.end ?? (idx + 1) * 4),
                    text: String(s.text ?? "").trim(),
                  })
                )
              : [{ id: 1, start: 0, end: 10, text: parsed.text || rawText }];

            return {
              text: String(parsed.text || segs.map((s) => s.text).join(" ")),
              segments: segs,
              providerUsed: `Gemini Audio (${model})`,
            };
          } catch {
            return {
              text: rawText,
              segments: [{ id: 1, start: 0, end: 10, text: rawText }],
              providerUsed: `Gemini Audio (${model})`,
            };
          }
        }

        return {
          text: rawText,
          segments: [],
          providerUsed: `Gemini Audio (${model})`,
        };
      } else if (i === models.length - 1 && res.status === 404) {
        const discovered = await discoverGeminiFlashModel(geminiKey);
        if (discovered && !models.includes(discovered)) {
          models.push(discovered);
        }
      }
    }
  }

  throw new Error(
    "Untuk Audio-to-Text / Auto Caption Subtitle, isi GROQ_API_KEY (sangat disarankan, pakai Whisper gratis) atau GEMINI_API_KEY di .env.local."
  );
}
