import { NextRequest, NextResponse } from "next/server";
import { transcribeAudioWithGroq } from "@/lib/ai-providers";
import { segmentsToSrt, segmentsToVtt } from "@/lib/srt";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const language = String(formData.get("language") ?? "auto");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File audio atau video tidak ditemukan." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: "File media kosong." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Ukuran file maksimal 25 MB untuk API gratis Whisper." },
        { status: 400 }
      );
    }

    const result = await transcribeAudioWithGroq({
      file,
      language,
      verbose: true,
    });

    const segments =
      result.segments.length > 0
        ? result.segments
        : [
            {
              id: 1,
              start: 0,
              end: result.duration || 10,
              text: result.text,
            },
          ];

    return NextResponse.json({
      text: result.text,
      language: result.language,
      duration: result.duration,
      segments,
      srt: segmentsToSrt(segments),
      vtt: segmentsToVtt(segments),
      providerUsed: result.providerUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal membuat Auto Caption subtitle.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
