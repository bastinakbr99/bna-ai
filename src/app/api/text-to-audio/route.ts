import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

interface VoiceProfile {
  lang: string;
  langName: string;
  geminiVoice: string;
  gender: "male" | "female";
}

const VOICE_PROFILES: Record<string, VoiceProfile> = {
  "id-ID-GadisNeural": {
    lang: "id",
    langName: "Bahasa Indonesia",
    geminiVoice: "Kore",
    gender: "female",
  },
  "id-ID-ArdiNeural": {
    lang: "id",
    langName: "Bahasa Indonesia",
    geminiVoice: "Charon",
    gender: "male",
  },
  "en-US-AriaNeural": {
    lang: "en",
    langName: "US English",
    geminiVoice: "Aoede",
    gender: "female",
  },
  "en-US-GuyNeural": {
    lang: "en",
    langName: "US English",
    geminiVoice: "Fenrir",
    gender: "male",
  },
  "en-GB-SoniaNeural": {
    lang: "en",
    langName: "British English",
    geminiVoice: "Leda",
    gender: "female",
  },
  "ja-JP-NanamiNeural": {
    lang: "ja",
    langName: "Japanese",
    geminiVoice: "Kore",
    gender: "female",
  },
  "ko-KR-SunHiNeural": {
    lang: "ko",
    langName: "Korean",
    geminiVoice: "Aoede",
    gender: "female",
  },
  "ar-SA-ZariyahNeural": {
    lang: "ar",
    langName: "Arabic",
    geminiVoice: "Leda",
    gender: "female",
  },
  "zh-CN-XiaoxiaoNeural": {
    lang: "zh-CN",
    langName: "Mandarin Chinese",
    geminiVoice: "Kore",
    gender: "female",
  },
};

function pcm16ToWav(pcmBuffer: Buffer, sampleRate = 24000): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([header, pcmBuffer]);
}

async function synthesizeWithGeminiTts(
  text: string,
  profile: VoiceProfile
): Promise<{ buffer: Buffer; contentType: string; engine: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY tidak tersedia");
  }

  const models = [
    "gemini-3.8-flash-lite-tts",
    "gemini-3.8-flash-tts",
    "gemini-2.5-flash-preview-tts",
  ];

  let lastErr = "";
  for (const model of models) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: profile.geminiVoice,
                },
              },
            },
          },
        }),
      }
    );

    if (res.ok) {
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts;
      const inline = Array.isArray(parts)
        ? parts.find((p: { inlineData?: { data?: string; mimeType?: string } }) => p?.inlineData?.data)?.inlineData
        : null;

      if (inline?.data) {
        const rawBuf = Buffer.from(inline.data, "base64");
        const mime = String(inline.mimeType || "audio/wav").toLowerCase();

        if (mime.includes("l16") || mime.includes("pcm")) {
          const rateMatch = mime.match(/rate=(\d+)/);
          const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
          return {
            buffer: pcm16ToWav(rawBuf, sampleRate),
            contentType: "audio/wav",
            engine: `Gemini TTS (${model} - ${profile.geminiVoice})`,
          };
        }

        return {
          buffer: rawBuf,
          contentType: mime.startsWith("audio/") ? mime : "audio/wav",
          engine: `Gemini TTS (${model} - ${profile.geminiVoice})`,
        };
      }
      lastErr = "Gemini TTS tidak mengembalikan data audio";
    } else {
      lastErr = `Gemini TTS (${res.status})`;
    }
  }

  throw new Error(lastErr || "Gemini TTS gagal");
}

function splitTextForTts(text: string, maxLen = 180): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return [cleaned];

  const chunks: string[] = [];
  let remaining = cleaned;

  while (remaining.length > maxLen) {
    let cut = remaining.lastIndexOf(". ", maxLen);
    if (cut < maxLen * 0.4) cut = remaining.lastIndexOf(", ", maxLen);
    if (cut < maxLen * 0.4) cut = remaining.lastIndexOf(" ", maxLen);
    if (cut <= 0) cut = maxLen;
    else cut += 1;

    chunks.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }

  if (remaining) chunks.push(remaining);
  return chunks.filter(Boolean);
}

async function synthesizeWithEdgeTts(
  text: string,
  voice: string,
  rate: string
): Promise<Buffer> {
  const { MsEdgeTTS, OUTPUT_FORMAT } = await import("msedge-tts");
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

  const { audioStream } = tts.toStream(text, { rate });
  const chunks: Buffer[] = [];

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Edge TTS timeout"));
    }, 5000);

    audioStream.on("data", (chunk: Buffer) => chunks.push(chunk));
    audioStream.on("end", () => {
      clearTimeout(timer);
      resolve();
    });
    audioStream.on("error", (err: Error) => {
      clearTimeout(timer);
      reject(err);
    });
  });

  const buf = Buffer.concat(chunks);
  if (buf.length < 512) {
    throw new Error("Edge TTS returned empty audio");
  }
  return buf;
}

async function synthesizeWithGoogleTts(
  text: string,
  lang: string,
  speedPercent: number
): Promise<Buffer> {
  const chunks = splitTextForTts(text, 180);
  const ttsSpeed = speedPercent < -10 ? "0.8" : "1";
  const buffers: Buffer[] = [];

  for (const chunk of chunks) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
      lang
    )}&ttsspeed=${ttsSpeed}&q=${encodeURIComponent(chunk)}`;

    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Referer: "https://translate.google.com/",
      },
    });

    if (!res.ok) {
      throw new Error(`Google TTS HTTP ${res.status}`);
    }

    buffers.push(Buffer.from(await res.arrayBuffer()));
  }

  return Buffer.concat(buffers);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const voice =
      typeof body?.voice === "string" && VOICE_PROFILES[body.voice]
        ? body.voice
        : "id-ID-GadisNeural";
    const rate =
      typeof body?.rate === "string" && /^[+-]\d+%$/.test(body.rate)
        ? body.rate
        : "+0%";
    const speedPercent = Number.parseInt(rate.replace("%", ""), 10) || 0;
    const profile = VOICE_PROFILES[voice];

    if (!text) {
      return NextResponse.json(
        { error: "Teks tidak boleh kosong." },
        { status: 400 }
      );
    }

    if (text.length > 3000) {
      return NextResponse.json(
        { error: "Maksimal 3000 karakter per generasi audio." },
        { status: 400 }
      );
    }

    let audioBuffer: Buffer;
    let contentType = "audio/wav";
    let engineUsed = "Gemini TTS";

    // 1. Primary: Google Gemini Native TTS (distinct Male & Female voices, works reliably on Vercel!)
    try {
      const result = await synthesizeWithGeminiTts(text, profile);
      audioBuffer = result.buffer;
      contentType = result.contentType;
      engineUsed = result.engine;
    } catch {
      // 2. Fallback: Microsoft Edge Neural TTS
      try {
        audioBuffer = await synthesizeWithEdgeTts(text, voice, rate);
        contentType = "audio/mpeg";
        engineUsed = `Edge Neural TTS (${voice})`;
      } catch {
        // 3. Final fallback: Google Translate TTS MP3
        audioBuffer = await synthesizeWithGoogleTts(
          text,
          profile.lang,
          speedPercent
        );
        contentType = "audio/mpeg";
        engineUsed = "Cloud Google TTS (MP3)";
      }
    }

    const ext = contentType.includes("wav") ? "wav" : "mp3";

    return new NextResponse(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="bna-ai-speech.${ext}"`,
        "X-TTS-Engine": engineUsed,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal mengubah teks menjadi audio.";
    return NextResponse.json(
      {
        error: `${message} (Kamu tetap bisa memakai mode Putar Instan Browser di atas.)`,
      },
      { status: 500 }
    );
  }
}
