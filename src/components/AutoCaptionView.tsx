"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Image as ImageIcon,
  Film,
  Upload,
  Loader2,
  Copy,
  Check,
  Download,
  Captions,
  Trash2,
} from "lucide-react";
import { formatReadableTime } from "@/lib/srt";
import type { SubtitleSegment } from "@/lib/types";

type CaptionTab = "image" | "media";

export default function AutoCaptionView() {
  const [tab, setTab] = useState<CaptionTab>("image");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-300">
            <Captions className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-ink">Auto Caption</h2>
            <p className="mt-0.5 text-sm text-subink">
              Dua mode lengkap: Auto Caption untuk Gambar (Sosmed &amp;
              Alt-Text) dan Auto Subtitle ber-timestamp (`.SRT` / `.VTT`) untuk
              Audio &amp; Video.
            </p>
          </div>
        </div>

        {/* Dual Tab Switcher */}
        <div className="flex rounded-xl border bg-panel p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setTab("image")}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === "image"
                ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow"
                : "text-subink hover:text-ink"
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Caption Gambar
          </button>
          <button
            type="button"
            onClick={() => setTab("media")}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === "media"
                ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow"
                : "text-subink hover:text-ink"
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            Subtitle Audio/Video
          </button>
        </div>
      </div>

      {tab === "image" ? <ImageCaptionPanel /> : <MediaSubtitlePanel />}
    </div>
  );
}

function ImageCaptionPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [platform, setPlatform] = useState("Instagram");
  const [tone, setTone] = useState("Santai & Menarik");
  const [language, setLanguage] = useState("Bahasa Indonesia");
  const [includeHashtags, setIncludeHashtags] = useState(true);
  const [loading, setLoading] = useState(false);
  const [captions, setCaptions] = useState("");
  const [providerUsed, setProviderUsed] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleFile = (f: File) => {
    if (!f.type.startsWith("image/")) {
      setError("Mohon unggah file gambar.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setError(null);
  };

  const handleGenerate = async () => {
    if (!file || loading) return;
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("platform", platform);
      formData.append("tone", tone);
      formData.append("language", language);
      formData.append("includeHashtags", String(includeHashtags));

      const res = await fetch("/api/auto-caption/image", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat caption.");
      setCaptions(data.captions || "");
      setProviderUsed(data.providerUsed || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat caption.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(captions);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="bna-card space-y-4 p-5">
        {!preview ? (
          <label className="flex h-56 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed bg-elevated/50 p-6 text-center transition hover:border-cyan-400/60 hover:bg-cyan-500/[0.05]">
            <Upload className="mb-2.5 h-7 w-7 text-cyan-500" />
            <p className="text-sm font-semibold text-ink">
              Unggah Foto / Gambar
            </p>
            <p className="mt-1 text-xs text-muted">
              AI akan membuat 3 variasi caption + hashtag + Alt-Text otomatis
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
              src={preview}
              alt="Preview caption"
              className="max-h-64 w-full object-contain"
            />
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPreview(null);
              }}
              className="absolute right-2.5 top-2.5 rounded-lg bg-black/70 p-2 text-white hover:bg-red-500"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-subink">
              Platform
            </label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="bna-input w-full px-3 py-2 text-xs font-medium"
            >
              <option>Instagram</option>
              <option>TikTok</option>
              <option>LinkedIn</option>
              <option>X / Twitter</option>
              <option>YouTube / Blog</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-subink">
              Gaya Bahasa
            </label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="bna-input w-full px-3 py-2 text-xs font-medium"
            >
              <option>Santai & Menarik</option>
              <option>Profesional & Informatif</option>
              <option>Estetik & Singkat</option>
              <option>Seru & Gen-Z</option>
              <option>Inspiratif</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="bna-input px-3 py-2 text-xs font-medium"
          >
            <option>Bahasa Indonesia</option>
            <option>English</option>
            <option>Bilingual (Indonesia + English)</option>
          </select>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-subink">
            <input
              type="checkbox"
              checked={includeHashtags}
              onChange={(e) => setIncludeHashtags(e.target.checked)}
              className="h-4 w-4 accent-sky-500"
            />
            Sertakan Hashtag
          </label>
        </div>

        <button
          type="button"
          disabled={!file || loading}
          onClick={handleGenerate}
          className="bna-btn-primary w-full px-5 py-2.5 text-sm"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Membuat Auto Caption...
            </>
          ) : (
            <>
              <Captions className="h-4 w-4" />
              Generate Caption Gambar
            </>
          )}
        </button>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-200">
            {error}
          </div>
        )}
      </div>

      <div className="bna-card flex flex-col p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-ink">
              Variasi Caption Otomatis
            </h3>
            {providerUsed && (
              <p className="text-[11px] text-muted">Engine: {providerUsed}</p>
            )}
          </div>
          {captions && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Salin Semua
                </>
              )}
            </button>
          )}
        </div>
        <div className="min-h-[310px] flex-1 overflow-y-auto rounded-xl border bg-inputbg p-4 text-sm text-ink">
          {captions ? (
            <div className="ai-markdown">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {captions}
              </ReactMarkdown>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-center text-xs text-muted">
              Unggah gambar untuk membuat caption otomatis sesuai platform.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MediaSubtitlePanel() {
  const [file, setFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [isVideo, setIsVideo] = useState(false);
  const [language, setLanguage] = useState("auto");
  const [loading, setLoading] = useState(false);
  const [segments, setSegments] = useState<SubtitleSegment[]>([]);
  const [srt, setSrt] = useState("");
  const [vtt, setVtt] = useState("");
  const [providerUsed, setProviderUsed] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [viewRaw, setViewRaw] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleFile = (f: File) => {
    if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    setFile(f);
    setMediaUrl(URL.createObjectURL(f));
    setIsVideo(f.type.startsWith("video/"));
    setError(null);
  };

  const handleGenerate = async () => {
    if (!file || loading) return;
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("language", language);

      const res = await fetch("/api/auto-caption/media", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat subtitle.");

      setSegments(data.segments || []);
      setSrt(data.srt || "");
      setVtt(data.vtt || "");
      setProviderUsed(data.providerUsed || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat subtitle.");
    } finally {
      setLoading(false);
    }
  };

  const downloadFile = (content: string, ext: "srt" | "vtt") => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bna-ai-subtitle-${Date.now()}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySrt = async () => {
    await navigator.clipboard.writeText(srt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="bna-card space-y-4 p-5">
        {!mediaUrl ? (
          <label className="flex h-56 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed bg-elevated/50 p-6 text-center transition hover:border-cyan-400/60 hover:bg-cyan-500/[0.05]">
            <Film className="mb-2.5 h-7 w-7 text-cyan-500" />
            <p className="text-sm font-semibold text-ink">
              Unggah Video atau Audio
            </p>
            <p className="mt-1 text-xs text-muted">
              MP4, WEBM, MP3, WAV, M4A · Maks 25 MB · Output .SRT &amp; .VTT
            </p>
            <input
              type="file"
              accept="video/*,audio/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
          </label>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-subink">
              <span className="truncate font-semibold text-ink">
                {file?.name}
              </span>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setMediaUrl(null);
                }}
                className="rounded-lg p-1.5 text-muted hover:bg-red-500/15 hover:text-red-500"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            {isVideo ? (
              <video
                controls
                src={mediaUrl}
                className="max-h-64 w-full rounded-xl border bg-black"
              />
            ) : (
              <audio controls src={mediaUrl} className="w-full" />
            )}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-subink">
            Bahasa Audio / Video
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="bna-input w-full px-3 py-2 text-xs font-medium"
          >
            <option value="auto">Auto-Detect</option>
            <option value="id">Bahasa Indonesia</option>
            <option value="en">English</option>
            <option value="ja">Japanese</option>
            <option value="ko">Korean</option>
          </select>
        </div>

        <button
          type="button"
          disabled={!file || loading}
          onClick={handleGenerate}
          className="bna-btn-primary w-full px-5 py-2.5 text-sm"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Membuat Subtitle Timestamp...
            </>
          ) : (
            <>
              <Captions className="h-4 w-4" />
              Generate Auto Subtitle (.SRT / .VTT)
            </>
          )}
        </button>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-200">
            {error}
          </div>
        )}
      </div>

      {/* Subtitle Output */}
      <div className="bna-card flex flex-col p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-ink">
              Timeline Subtitle ({segments.length} segmen)
            </h3>
            {providerUsed && (
              <p className="text-[11px] text-muted">Engine: {providerUsed}</p>
            )}
          </div>
          {srt && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewRaw((v) => !v)}
                className="bna-btn-secondary px-2.5 py-1 text-[11px]"
              >
                {viewRaw ? "Timeline" : "Raw SRT"}
              </button>
              <button
                type="button"
                onClick={handleCopySrt}
                className="bna-btn-secondary px-2.5 py-1 text-[11px]"
              >
                {copied ? (
                  <Check className="h-3 w-3 text-emerald-500" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                SRT
              </button>
              <button
                type="button"
                onClick={() => downloadFile(srt, "srt")}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
              >
                <Download className="h-3 w-3" />
                .SRT
              </button>
              <button
                type="button"
                onClick={() => downloadFile(vtt, "vtt")}
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-500/25 dark:text-indigo-200"
              >
                <Download className="h-3 w-3" />
                .VTT
              </button>
            </div>
          )}
        </div>

        <div className="min-h-[310px] max-h-[420px] flex-1 overflow-y-auto rounded-xl border bg-inputbg p-3.5">
          {segments.length === 0 ? (
            <div className="flex h-full items-center justify-center text-center text-xs text-muted">
              Unggah video atau audio untuk menghasilkan subtitle ber-timestamp
              siap pakai di CapCut, Premiere, atau YouTube.
            </div>
          ) : viewRaw ? (
            <pre className="whitespace-pre-wrap font-mono text-xs text-ink">
              {srt}
            </pre>
          ) : (
            <div className="space-y-2">
              {segments.map((seg) => (
                <div
                  key={seg.id}
                  className="flex gap-3 rounded-xl border bg-elevated/60 p-2.5 text-xs"
                >
                  <span className="shrink-0 rounded-md bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-sky-700 dark:text-sky-300">
                    {formatReadableTime(seg.start)} →{" "}
                    {formatReadableTime(seg.end)}
                  </span>
                  <p className="leading-relaxed text-ink">{seg.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
