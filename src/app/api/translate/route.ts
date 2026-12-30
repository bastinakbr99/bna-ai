import { NextRequest, NextResponse } from "next/server";
import { generateText } from "@/lib/ai-providers";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const sourceLang =
      typeof body?.sourceLang === "string" ? body.sourceLang : "Auto-Detect";
    const targetLang =
      typeof body?.targetLang === "string" ? body.targetLang : "English";
    const tone = typeof body?.tone === "string" ? body.tone : "Natural";

    if (!text) {
      return NextResponse.json(
        { error: "Teks yang ingin diterjemahkan tidak boleh kosong." },
        { status: 400 }
      );
    }

    const systemPrompt = `Kamu adalah penerjemah profesional multibahasa di BNA AI.
Tugasmu: terjemahkan teks pengguna secara akurat, mempertahankan makna, konteks, dan format paragraf asli.
Gaya bahasa yang diminta: ${tone}.
Kembalikan HANYA hasil terjemahannya saja tanpa kata pengantar, tanpa tanda kutip pembungkus, dan tanpa penjelasan tambahan.`;

    const userPrompt =
      sourceLang === "Auto-Detect"
        ? `Deteksi bahasa asli teks berikut lalu terjemahkan ke bahasa ${targetLang}:\n\n${text}`
        : `Terjemahkan teks berikut dari bahasa ${sourceLang} ke bahasa ${targetLang}:\n\n${text}`;

    const result = await generateText({
      messages: [{ role: "user", content: userPrompt }],
      systemPrompt,
      temperature: 0.3,
      maxTokens: 2048,
    });

    return NextResponse.json({
      translation: result.text,
      providerUsed: result.providerUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menerjemahkan teks.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
