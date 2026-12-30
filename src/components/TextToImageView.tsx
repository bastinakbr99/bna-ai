"use client";

import React, { useEffect, useState } from "react";
import {
  ImagePlus,
  Sparkles,
  Download,
  Loader2,
  Wand2,
  RefreshCw,
  ExternalLink,
  Clock,
} from "lucide-react";

const COOLDOWN_KEY = "bna-ai-img-cooldown-until";
const COOLDOWN_SECONDS = 45;

const STYLES = [
  { id: "natural", label: "Sesuai Prompt" },
  { id: "realistic", label: "Realistis" },
  { id: "digital", label: "Digital Art" },
  { id: "3d", label: "3D Render" },
  { id: "anime", label: "Anime" },
  { id: "cyberpunk", label: "Cyberpunk" },
  { id: "minimalist", label: "Minimalist" },
];

const RATIOS = [
  { id: "1:1", label: "1:1 (Square)" },
  { id: "16:9", label: "16:9 (Landscape)" },
  { id: "9:16", label: "9:16 (Portrait)" },
];

const PROMPT_IDEAS = [
  "Kucing oren lucu memakai kacamata sedang membaca buku di meja kayu",
  "Pemandangan gunung Bromo saat matahari terbit dengan kabut emas",
  "Astronot sedang minum kopi di bulan dengan pemandangan bumi di langit",
];

interface GeneratedItem {
  id: string;
  imageUrl: string;
  prompt: string;
  finalPrompt: string;
  providerUsed: string;
}

export default function TextToImageView() {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("natural");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [enhancePrompt, setEnhancePrompt] = useState(true);
  const [loadingApi, setLoadingApi] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [gallery, setGallery] = useState<GeneratedItem[]>([]);
  const [selected, setSelected] = useState<GeneratedItem | null>(null);

  const isBusy = loadingApi || imageLoading;

  // Restore any active cooldown on mount and tick every second
  useEffect(() => {
    const syncRemaining = () => {
      try {
        const until = Number(localStorage.getItem(COOLDOWN_KEY) || "0");
        const diff = Math.ceil((until - Date.now()) / 1000);
        setCooldownLeft(diff > 0 ? diff : 0);
      } catch {
        setCooldownLeft(0);
      }
    };

    syncRemaining();
    const timer = setInterval(syncRemaining, 500);
    return () => clearInterval(timer);
  }, []);

  const startCooldown = () => {
    const until = Date.now() + COOLDOWN_SECONDS * 1000;
    try {
      localStorage.setItem(COOLDOWN_KEY, String(until));
    } catch {
      // Ignore storage errors
    }
    setCooldownLeft(COOLDOWN_SECONDS);
  };

  const handleGenerate = async () => {
    if (!prompt.trim() || loadingApi || cooldownLeft > 0) return;
    setLoadingApi(true);
    setError(null);

    try {
      const res = await fetch("/api/text-to-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          style,
          aspectRatio,
          enhancePrompt,
          engine: "pollinations",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat gambar.");

      const item: GeneratedItem = {
        id: `img-${Date.now()}`,
        imageUrl: data.imageUrl,
        prompt: prompt.trim(),
        finalPrompt: data.finalPrompt || prompt.trim(),
        providerUsed: data.providerUsed || "AI Image Generator",
      };

      const isFreeDirect = !item.imageUrl.startsWith("data:");
      setImageLoading(isFreeDirect);
      setSelected(item);
      setGallery((prev) => [item, ...prev].slice(0, 8));

      // Apply 45s cooldown automatically for free no-key Pollinations tier
      if (isFreeDirect) {
        startCooldown();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat gambar.");
    } finally {
      setLoadingApi(false);
    }
  };

  const handleDownload = async () => {
    if (!selected) return;
    try {
      const res = await fetch(selected.imageUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bna-ai-image-${Date.now()}.jpg`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      window.open(selected.imageUrl, "_blank", "noopener,noreferrer");
    }
  };

  const cooldownProgress =
    cooldownLeft > 0
      ? Math.round(((COOLDOWN_SECONDS - cooldownLeft) / COOLDOWN_SECONDS) * 100)
      : 100;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300">
          <ImagePlus className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-ink">Text to Image</h2>
          <p className="mt-0.5 text-sm text-subink">
            Tulis deskripsi gambar apa saja dalam Bahasa Indonesia atau Inggris
            — AI akan menerjemahkan dan menggambar sesuai prompt kamu.
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Controls */}
        <div className="bna-card space-y-4 p-5 lg:col-span-5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-subink">
              Gambar apa yang ingin kamu buat?
            </label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Contoh: Kucing oren memakai kacamata sedang duduk di depan laptop..."
              className="bna-input w-full p-3 text-sm leading-relaxed"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] text-muted">Contoh prompt cepat:</span>
            <div className="flex flex-wrap gap-1.5">
              {PROMPT_IDEAS.map((idea, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPrompt(idea)}
                  className="bna-btn-secondary px-2.5 py-1 text-[11px]"
                >
                  Contoh #{idx + 1}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-subink">
              Gaya Visual
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStyle(s.id)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                    style === s.id
                      ? "border-fuchsia-500/50 bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-200"
                      : "bg-elevated/60 text-subink hover:text-ink"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-subink">
              Rasio Aspek
            </label>
            <div className="grid grid-cols-3 gap-2">
              {RATIOS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setAspectRatio(r.id)}
                  className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                    aspectRatio === r.id
                      ? "border-sky-500/50 bg-sky-500/15 text-sky-700 dark:text-sky-200"
                      : "bg-elevated/60 text-subink hover:text-ink"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border bg-elevated/60 px-3 py-2.5 text-xs text-subink">
            <input
              type="checkbox"
              checked={enhancePrompt}
              onChange={(e) => setEnhancePrompt(e.target.checked)}
              className="h-4 w-4 accent-sky-500"
            />
            <Wand2 className="h-3.5 w-3.5 shrink-0 text-sky-500" />
            <span>
              Terjemahkan prompt Bahasa Indonesia → Inggris agar hasil lebih
              akurat
            </span>
          </label>

          <div className="space-y-2">
            <button
              type="button"
              disabled={isBusy || cooldownLeft > 0 || !prompt.trim()}
              onClick={handleGenerate}
              className="bna-btn-primary w-full px-5 py-3 text-sm"
            >
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {loadingApi
                    ? "Menyiapkan Prompt..."
                    : "Sedang Merender Gambar..."}
                </>
              ) : cooldownLeft > 0 ? (
                <>
                  <Clock className="h-4 w-4" />
                  Siap lagi dalam {cooldownLeft} detik...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Buat Gambar AI
                </>
              )}
            </button>

            {cooldownLeft > 0 && (
              <div className="space-y-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-500"
                    style={{ width: `${cooldownProgress}%` }}
                  />
                </div>
                <p className="text-center text-[11px] text-muted">
                  Jeda otomatis 45 detik agar API gratis tidak kena limit antrean
                </p>
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-200">
              {error}
            </div>
          )}
        </div>

        {/* Canvas Preview */}
        <div className="bna-card flex flex-col p-5 lg:col-span-7">
          {selected ? (
            <div className="space-y-3.5">
              <div className="relative flex min-h-[380px] items-center justify-center overflow-hidden rounded-xl border bg-slate-950/10 dark:bg-black/50">
                {imageLoading && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-panel/85 backdrop-blur-sm">
                    <Loader2 className="h-7 w-7 animate-spin text-fuchsia-500" />
                    <p className="text-xs font-medium text-subink">
                      AI sedang melukis gambarmu (±5–15 detik)...
                    </p>
                  </div>
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={selected.id}
                  src={selected.imageUrl}
                  alt={selected.prompt}
                  onLoad={() => {
                    setImageLoading(false);
                    setError(null);
                  }}
                  onError={() => {
                    setImageLoading(false);
                    setError(
                      "Server gambar gratis sedang sibuk sebentar. Tunggu timer selesai lalu klik Buat Gambar AI lagi."
                    );
                  }}
                  className="max-h-[540px] w-full object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted">
                  Engine: {selected.providerUsed}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy || cooldownLeft > 0}
                    onClick={handleGenerate}
                    className="bna-btn-secondary px-3 py-1.5 text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {cooldownLeft > 0 ? `Tunggu ${cooldownLeft}s` : "Variasi Lain"}
                  </button>
                  <a
                    href={selected.imageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="bna-btn-secondary px-3 py-1.5 text-xs"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Buka Penuh
                  </a>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/15 px-3.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Unduh
                  </button>
                </div>
              </div>

              <p className="rounded-xl border bg-elevated/60 p-3 text-xs leading-relaxed text-subink">
                <strong className="text-ink">Prompt yang dipakai: </strong>
                {selected.finalPrompt}
              </p>
            </div>
          ) : (
            <div className="flex min-h-[420px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed bg-elevated/40 p-8 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300">
                <ImagePlus className="h-7 w-7" />
              </div>
              <p className="text-sm font-bold text-ink">
                Kanvas Gambar BNA AI
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted">
                Tulis gambar apa yang ingin kamu buat di sebelah kiri lalu klik{" "}
                <strong className="text-subink">Buat Gambar AI</strong>.
              </p>
            </div>
          )}

          {gallery.length > 1 && (
            <div className="mt-4 border-t pt-3">
              <p className="mb-2 text-[11px] font-medium text-muted">
                Riwayat Sesi Ini ({gallery.length})
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {gallery.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelected(item);
                      setImageLoading(false);
                    }}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                      selected?.id === item.id
                        ? "border-sky-500"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.prompt}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
