import { NextRequest, NextResponse } from "next/server";
import { generateText, getProviderStatus } from "@/lib/ai-providers";

export const runtime = "nodejs";

const STYLE_MODIFIERS: Record<string, string> = {
  natural: "",
  realistic: "photorealistic, sharp focus, natural lighting",
  anime: "anime illustration style, vibrant colors",
  digital: "digital art, detailed illustration",
  "3d": "3D render, smooth lighting",
  cyberpunk: "cyberpunk neon aesthetic, futuristic lighting",
  minimalist: "clean minimalist illustration, flat modern design",
};

// Free Pollinations tier caps around 768x768; authenticated keys support 1024+
const FREE_DIMENSIONS: Record<string, { width: number; height: number }> = {
  "1:1": { width: 768, height: 768 },
  "16:9": { width: 768, height: 432 },
  "9:16": { width: 432, height: 768 },
};

const HD_DIMENSIONS: Record<string, { width: number; height: number }> = {
  "1:1": { width: 1024, height: 1024 },
  "16:9": { width: 1024, height: 576 },
  "9:16": { width: 576, height: 1024 },
};

async function generateWithCloudflare(prompt: string): Promise<string | null> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
  if (!accountId || !apiToken) return null;

  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt, steps: 4 }),
    }
  );

  if (!res.ok) return null;
  const data = await res.json().catch(() => null);
  if (data?.result?.image) {
    return `data:image/jpeg;base64,${data.result.image}`;
  }
  return null;
}

async function generateWithHuggingFace(prompt: string): Promise<string | null> {
  const hfKey = process.env.HUGGINGFACE_API_KEY?.trim();
  if (!hfKey) return null;

  const res = await fetch(
    "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${hfKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ inputs: prompt }),
    }
  );

  if (!res.ok) return null;
  const contentType = res.headers.get("content-type") || "image/jpeg";
  if (!contentType.startsWith("image/")) return null;
  const arrayBuffer = await res.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  return `data:${contentType};base64,${base64}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawPrompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    const style = typeof body?.style === "string" ? body.style : "natural";
    const aspectRatio =
      typeof body?.aspectRatio === "string" ? body.aspectRatio : "1:1";
    const enhancePrompt = Boolean(body?.enhancePrompt);
    const preferredEngine =
      typeof body?.engine === "string" ? body.engine : "pollinations";

    if (!rawPrompt) {
      return NextResponse.json(
        { error: "Prompt gambar tidak boleh kosong." },
        { status: 400 }
      );
    }

    let finalPrompt = rawPrompt;
    const status = getProviderStatus();

    // Translate/refine Indonesian prompt accurately into a concise English prompt
    if (enhancePrompt && (status.groq || status.gemini)) {
      try {
        const enhanced = await generateText({
          systemPrompt:
            "You convert a user's image request into ONE concise, literal English text-to-image prompt (maximum 25 words). Preserve EVERY exact subject, object, action, color, and setting requested by the user. Do NOT invent unrelated elements. Output ONLY the plain English prompt with no quotes, no markdown, and no explanations.",
          messages: [
            {
              role: "user",
              content: rawPrompt,
            },
          ],
          temperature: 0.3,
          maxTokens: 100,
        });
        const cleaned = enhanced.text
          .replace(/<think>[\s\S]*?<\/think>/gi, "")
          .replace(/[\r\n]+/g, " ")
          .replace(/^["'`]+|["'`]+$/g, "")
          .trim();
        if (cleaned && cleaned.length >= 3) {
          finalPrompt = cleaned.slice(0, 260);
        }
      } catch {
        // Keep original prompt on enhancer failure
      }
    }

    const modifier = STYLE_MODIFIERS[style] || "";
    const styledPrompt = (
      modifier ? `${finalPrompt}, ${modifier}` : finalPrompt
    ).slice(0, 320);

    const seed = Math.floor(Math.random() * 1_000_000_000);

    // 1. Optional Cloudflare Workers AI FLUX (if configured)
    const cfImage = await generateWithCloudflare(styledPrompt);
    if (cfImage) {
      return NextResponse.json({
        imageUrl: cfImage,
        finalPrompt: styledPrompt,
        providerUsed: "Cloudflare Workers AI (FLUX.1-schnell)",
      });
    }

    // 2. Optional Hugging Face FLUX (if selected and key is set)
    if (preferredEngine === "huggingface" && status.huggingface) {
      const hfImage = await generateWithHuggingFace(styledPrompt);
      if (hfImage) {
        return NextResponse.json({
          imageUrl: hfImage,
          finalPrompt: styledPrompt,
          providerUsed: "Hugging Face (FLUX.1-schnell)",
        });
      }
    }

    // 3. Optional authenticated Pollinations API (gen.pollinations.ai) if POLLINATIONS_API_KEY is set
    const pollKey = process.env.POLLINATIONS_API_KEY?.trim();
    if (pollKey) {
      const dims = HD_DIMENSIONS[aspectRatio] ?? HD_DIMENSIONS["1:1"];
      const genUrl = `https://gen.pollinations.ai/image/${encodeURIComponent(
        styledPrompt
      )}?width=${dims.width}&height=${dims.height}&seed=${seed}&nologo=true&model=flux`;

      try {
        const res = await fetch(genUrl, {
          headers: { Authorization: `Bearer ${pollKey}` },
        });
        if (res.ok && res.headers.get("content-type")?.startsWith("image/")) {
          const buf = Buffer.from(await res.arrayBuffer());
          const mime = res.headers.get("content-type") || "image/jpeg";
          return NextResponse.json({
            imageUrl: `data:${mime};base64,${buf.toString("base64")}`,
            finalPrompt: styledPrompt,
            providerUsed: "Pollinations AI (Flux HD)",
          });
        }
      } catch {
        // Fall through to free browser-direct Pollinations
      }
    }

    // 4. Default Free Pollinations (loaded directly by user's browser IP at free-tier safe resolution <= 768px)
    const freeDims = FREE_DIMENSIONS[aspectRatio] ?? FREE_DIMENSIONS["1:1"];
    const directUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
      styledPrompt
    )}?width=${freeDims.width}&height=${freeDims.height}&seed=${seed}&nologo=true`;

    return NextResponse.json({
      imageUrl: directUrl,
      finalPrompt: styledPrompt,
      providerUsed: "Pollinations.ai (Gratis)",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal membuat gambar.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
