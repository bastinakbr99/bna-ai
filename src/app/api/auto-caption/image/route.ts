import { NextRequest, NextResponse } from "next/server";
import { analyzeImage } from "@/lib/ai-providers";

export const runtime = "nodejs";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const platform = String(formData.get("platform") ?? "Instagram");
    const tone = String(formData.get("tone") ?? "Santai & Menarik");
    const language = String(formData.get("language") ?? "Bahasa Indonesia");
    const includeHashtags = String(formData.get("includeHashtags") ?? "true") === "true";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "File harus berupa gambar." },
        { status: 400 }
      );
    }

    if (file.size > MAX_IMAGE_SIZE) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 10 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const imageBase64 = buffer.toString("base64");

    const prompt = `Analisis gambar ini dan buatkan Auto Caption untuk platform: ${platform}.
Bahasa: ${language}.
Gaya/Tone: ${tone}.
Hashtag: ${includeHashtags ? "Sertakan 5-8 hashtag relevan di setiap opsi." : "Tanpa hashtag."}

Berikan 3 variasi caption siap pakai yang berbeda gaya (Opsi 1: Singkat & Punchy, Opsi 2: Storytelling / Deskriptif, Opsi 3: Interaktif / Call-to-Action) serta 1 bagian "Alt-Text Aksesibilitas" singkat di bagian paling bawah. Gunakan format Markdown yang rapi.`;

    const result = await analyzeImage({
      imageBase64,
      mimeType: file.type,
      prompt,
    });

    return NextResponse.json({
      captions: result.text,
      providerUsed: result.providerUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal membuat Auto Caption gambar.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
