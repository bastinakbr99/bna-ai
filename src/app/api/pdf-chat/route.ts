import { NextRequest, NextResponse } from "next/server";
import { generateText, getProviderStatus } from "@/lib/ai-providers";

export const runtime = "nodejs";

const MAX_DOC_SIZE = 15 * 1024 * 1024; // 15MB

const DEFAULT_GEMINI_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
];

async function discoverGeminiModel(apiKey: string): Promise<string | null> {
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

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const question = String(formData.get("question") ?? "").trim();
    const historyRaw = String(formData.get("history") ?? "[]");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File dokumen tidak ditemukan." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: "File dokumen kosong." },
        { status: 400 }
      );
    }

    if (file.size > MAX_DOC_SIZE) {
      return NextResponse.json(
        { error: "Ukuran file maksimal 15 MB." },
        { status: 400 }
      );
    }

    if (!question) {
      return NextResponse.json(
        { error: "Pertanyaan tidak boleh kosong." },
        { status: 400 }
      );
    }

    let history: Array<{ role: "user" | "assistant"; content: string }> = [];
    try {
      const parsed = JSON.parse(historyRaw);
      if (Array.isArray(parsed)) {
        history = parsed
          .filter(
            (m: { role?: string; content?: string }) =>
              (m.role === "user" || m.role === "assistant") &&
              typeof m.content === "string"
          )
          .slice(-10);
      }
    } catch {
      history = [];
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    const isPlainText =
      file.type.startsWith("text/") ||
      /\.(txt|md|csv|json|xml|html)$/i.test(file.name);

    if (!isPdf && !isPlainText) {
      return NextResponse.json(
        {
          error:
            "Format didukung: PDF (.pdf), TXT (.txt), Markdown (.md), CSV (.csv).",
        },
        { status: 400 }
      );
    }

    // For plain text documents, both Groq and Gemini work seamlessly
    if (isPlainText) {
      const docText = (await file.text()).slice(0, 60000);
      const result = await generateText({
        systemPrompt: `Kamu adalah asisten analisis dokumen di BNA AI. Jawablah pertanyaan pengguna secara akurat berdasarkan isi dokumen "${file.name}" berikut ini. Jika informasi tidak terdapat di dokumen, katakan dengan jujur. Gunakan Bahasa Indonesia kecuali diminta bahasa lain.\n\n--- ISI DOKUMEN ---\n${docText}\n--- AKHIR DOKUMEN ---`,
        messages: [...history, { role: "user", content: question }],
        temperature: 0.3,
        maxTokens: 2048,
      });

      return NextResponse.json({
        reply: result.text,
        providerUsed: result.providerUsed,
      });
    }

    // For PDF files, use Gemini native multimodal PDF understanding
    const status = getProviderStatus();
    if (!status.gemini) {
      return NextResponse.json(
        {
          error:
            "Untuk membaca file PDF secara langsung, pastikan GEMINI_API_KEY sudah diisi di .env.local.",
        },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY!.trim();
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");

    const contents: Array<{
      role: string;
      parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      >;
    }> = [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: "application/pdf",
              data: base64,
            },
          },
          {
            text: `Ini adalah dokumen PDF bernama "${file.name}". Gunakan dokumen ini sebagai referensi utama untuk menjawab pertanyaan berikut.`,
          },
        ],
      },
      {
        role: "model",
        parts: [
          {
            text: `Baik, saya sudah membaca dokumen "${file.name}". Silakan ajukan pertanyaan atau perintah terkait isi dokumen ini.`,
          },
        ],
      },
      ...history.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      {
        role: "user",
        parts: [{ text: question }],
      },
    ];

    const modelsToTry = [...DEFAULT_GEMINI_MODELS];
    let lastError = "";

    for (let i = 0; i < modelsToTry.length; i++) {
      const model = modelsToTry[i];
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [
                {
                  text: "Kamu adalah asisten analisis dokumen PDF di BNA AI. Jawab pertanyaan pengguna secara jelas, terstruktur (Markdown), dan akurat berdasarkan isi PDF yang diberikan. Jika sesuatu tidak ada di PDF, sampaikan dengan jujur.",
                },
              ],
            },
            contents,
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 2048,
            },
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
          return NextResponse.json({
            reply: text,
            providerUsed: `Gemini PDF (${model})`,
          });
        }
        lastError = "Gemini tidak mengembalikan jawaban untuk PDF ini.";
      } else {
        lastError = `Gemini PDF error (${res.status}): ${await res.text()}`;
        if (i === modelsToTry.length - 1 && res.status === 404) {
          const discovered = await discoverGeminiModel(apiKey);
          if (discovered && !modelsToTry.includes(discovered)) {
            modelsToTry.push(discovered);
          }
        }
      }
    }

    throw new Error(lastError || "Gagal menganalisis PDF.");
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses dokumen PDF.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
