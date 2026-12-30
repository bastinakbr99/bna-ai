import { NextRequest, NextResponse } from "next/server";
import { generateText, type SimpleMessage } from "@/lib/ai-providers";

export const runtime = "nodejs";

const DEFAULT_SYSTEM_PROMPT = `Kamu adalah BNA AI, asisten kecerdasan buatan serbaguna yang dikembangkan oleh Bastin Ni'am Akbar untuk proyek Cloud Computing.
Jawablah pertanyaan pengguna dengan jelas, terstruktur, ramah, dan akurat.
Gunakan Bahasa Indonesia secara default kecuali pengguna bertanya dalam bahasa lain.
Gunakan format Markdown (heading, bullet points, atau blok kode) bila membantu keterbacaan.`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    const model = typeof body?.model === "string" ? body.model : "auto";
    const systemPrompt =
      typeof body?.systemPrompt === "string" && body.systemPrompt.trim()
        ? body.systemPrompt.trim()
        : DEFAULT_SYSTEM_PROMPT;

    const messages: SimpleMessage[] = rawMessages
      .filter(
        (m: { role?: string; content?: string }) =>
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string" &&
          m.content.trim().length > 0
      )
      .slice(-20)
      .map((m: { role: "user" | "assistant"; content: string }) => ({
        role: m.role,
        content: m.content.trim(),
      }));

    if (messages.length === 0) {
      return NextResponse.json(
        { error: "Pesan tidak boleh kosong." },
        { status: 400 }
      );
    }

    const preferredProvider =
      model === "auto"
        ? "auto"
        : model.startsWith("gemini")
          ? "gemini"
          : "groq";

    const result = await generateText({
      messages,
      systemPrompt,
      model: model === "auto" ? undefined : model,
      preferredProvider,
      temperature: 0.7,
      maxTokens: 2048,
    });

    return NextResponse.json({
      reply: result.text,
      providerUsed: result.providerUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Terjadi kesalahan pada Chatbot.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
