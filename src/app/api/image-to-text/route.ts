import { NextRequest, NextResponse } from "next/server";
import { analyzeImage } from "@/lib/ai-providers";

export const runtime = "nodejs";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const mode = String(formData.get("mode") ?? "ocr");
    const customPrompt = String(formData.get("customPrompt") ?? "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "File harus berupa gambar (PNG, JPG, WEBP, dll)." },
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

    let prompt = "";
    if (mode === "ocr") {
      prompt =
        "Ekstrak seluruh teks yang terlihat pada gambar ini seakurat mungkin (OCR). Pertahankan struktur baris, tabel, atau poin-poinnya. Jika ada teks yang kurang jelas, beri tanda [kurang jelas]. Jika tidak ada teks sama sekali pada gambar, jelaskan secara singkat bahwa tidak ditemukan teks.";
    } else if (mode === "describe") {
      prompt =
        "Deskripsikan isi gambar ini secara detail, terstruktur, dan jelas dalam Bahasa Indonesia (meliputi objek utama, latar, warna, suasana, dan teks jika ada).";
    } else {
      prompt =
        customPrompt ||
        "Analisis gambar ini dan jelaskan informasi penting apa saja yang ada di dalamnya dalam Bahasa Indonesia.";
    }

    const result = await analyzeImage({
      imageBase64,
      mimeType: file.type,
      prompt,
    });

    return NextResponse.json({
      text: result.text,
      providerUsed: result.providerUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses Image to Text.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
