"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Upload,
  ScanText,
  Eye,
  HelpCircle,
  Loader2,
  Copy,
  Check,
  Download,
  Trash2,
} from "lucide-react";

type VisionMode = "ocr" | "describe" | "qa";

export default function ImageToTextView() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mode, setMode] = useState<VisionMode>("ocr");
  const [customPrompt, setCustomPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [providerUsed, setProviderUsed] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleFile = (nextFile: File) => {
    if (!nextFile.type.startsWith("image/")) {
      setError("Mohon pilih file gambar (PNG, JPG, WEBP).");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(nextFile);
    setPreviewUrl(URL.createObjectURL(nextFile));
    setError(null);
  };

  const handleAnalyze = async () => {
    if (!file || loading) return;
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("mode", mode);
      if (mode === "qa" && customPrompt.trim()) {
        formData.append("customPrompt", customPrompt.trim());
      }

      const res = await fetch("/api/image-to-text", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menganalisis gambar.");

      setResult(data.text || "");
      setProviderUsed(data.providerUsed || "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memproses Image to Text."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([result], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bna-ai-image-text-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
          <ScanText className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-ink">Image to Text</h2>
          <p className="mt-0.5 text-sm text-subink">
            Ekstrak teks dari foto dokumen/catatan (OCR), deskripsikan isi
            gambar, atau ajukan pertanyaan tentang gambar menggunakan Gemini /
            Groq Vision.
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Left: Upload & Options */}
        <div className="bna-card space-y-4 p-5">
          {!previewUrl ? (
            <label className="flex h-60 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed bg-elevated/50 p-6 text-center transition hover:border-amber-400/60 hover:bg-amber-500/[0.05]">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
                <Upload className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-ink">
                Pilih atau Seret Gambar ke Sini
              </p>
              <p className="mt-1 text-xs text-muted">
                PNG, JPG, WEBP · Maks 10 MB
              </p>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />
            </label>
          ) : (
            <div className="relative overflow-hidden rounded-xl border bg-slate-950/10 dark:bg-black/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Preview gambar"
                className="max-h-72 w-full object-contain"
              />
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setPreviewUrl(null);
                }}
                className="absolute right-2.5 top-2.5 rounded-lg bg-black/70 p-2 text-white backdrop-blur hover:bg-red-500"
                title="Hapus gambar"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Mode Selector */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "ocr" as const, label: "OCR Teks", icon: ScanText },
              { id: "describe" as const, label: "Deskripsi", icon: Eye },
              { id: "qa" as const, label: "Tanya Gambar", icon: HelpCircle },
            ].map((item) => {
              const Icon = item.icon;
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
                    active
                      ? "border-sky-500/50 bg-sky-500/15 text-sky-700 dark:text-sky-200"
                      : "bg-elevated/60 text-subink hover:text-ink"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {mode === "qa" && (
            <input
              type="text"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Contoh: Jelaskan diagram arsitektur di gambar ini..."
              className="bna-input w-full px-3.5 py-2.5 text-sm"
            />
          )}

          <button
            type="button"
            disabled={!file || loading}
            onClick={handleAnalyze}
            className="bna-btn-primary w-full px-5 py-2.5 text-sm"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menganalisis Gambar...
              </>
            ) : (
              <>
                <ScanText className="h-4 w-4" />
                Ekstrak &amp; Analisis
              </>
            )}
          </button>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-200">
              {error}
            </div>
          )}
        </div>

        {/* Right: Output */}
        <div className="bna-card flex flex-col p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink">Hasil Teks</h3>
              {providerUsed && (
                <p className="text-[11px] text-muted">Engine: {providerUsed}</p>
              )}
            </div>
            {result && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="bna-btn-secondary px-2.5 py-1.5 text-xs"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Salin
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1 rounded-xl border border-sky-500/30 bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  .TXT
                </button>
              </div>
            )}
          </div>

          <div className="min-h-[300px] flex-1 overflow-y-auto rounded-xl border bg-inputbg p-4 text-sm text-ink">
            {result ? (
              <div className="ai-markdown">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {result}
                </ReactMarkdown>
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-center text-xs text-muted">
                Unggah gambar lalu klik &quot;Ekstrak &amp; Analisis&quot; untuk
                melihat hasil teks atau deskripsi visual.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
