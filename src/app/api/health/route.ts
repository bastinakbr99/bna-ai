import { NextResponse } from "next/server";
import { getProviderStatus } from "@/lib/ai-providers";

export const dynamic = "force-dynamic";

export async function GET() {
  const providers = getProviderStatus();
  const activeCount =
    (providers.groq ? 1 : 0) + (providers.gemini ? 1 : 0) + 1; // +1 for built-in Edge TTS & Pollinations

  return NextResponse.json({
    status: "healthy",
    app: "BNA AI",
    author: "Bastin Ni'am Akbar",
    modules: 8,
    activeProviders: activeCount,
    providers: {
      groq: providers.groq,
      gemini: providers.gemini,
      huggingface: providers.huggingface,
      edgeTtsAndPollinations: true,
    },
    timestamp: new Date().toISOString(),
  });
}
