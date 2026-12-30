"use client";

import React, { useState } from "react";
import {
  ArrowLeftRight,
  Copy,
  Check,
  Loader2,
  Volume2,
  Languages,
} from "lucide-react";

const LANGUAGE_LIST = [
  "Bahasa Indonesia",
  "English",
  "Bahasa Jawa",
  "Bahasa Sunda",
  "Japanese",
  "Korean",
  "Mandarin Chinese",
  "Arabic",
  "French",
  "German",
  "Spanish",
  "Portuguese",
  "Italian",
  "Dutch",
  "Russian",
  "Thai",
  "Vietnamese",
  "Malay",
  "Hindi",
];

const TONES = ["Natural", "Formal", "Santai", "Akademis", "Profesional Bisnis"];

export default function TranslateView() {
  const [sourceLang, setSourceLang] = useState("Auto-Detect");
  const [targetLang, setTargetLang] = useState("English");
  const [tone, setTone] = useState("Natural");
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [providerUsed, setProviderUsed] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSwap = () => {
    if (sourceLang === "Auto-Detect") {
      setSourceLang(targetLang);
      setTargetLang("Bahasa Indonesia");
    } else {
      setSourceLang(targetLang);
      setTargetLang(sourceLang);
    }
    if (translatedText) {
      setSourceText(translatedText);
      setTranslatedText(sourceText);
    }
  };

  const handleTranslate = async () => {
    if (!sourceText.trim() || loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: sourceText.trim(),
          sourceLang,
          targetLang,
          tone,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menerjemahkan teks.");

      setTranslatedText(data.translation || "");
      setProviderUsed(data.providerUsed || "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menerjemahkan teks."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSpeakResult = () => {
    if (!translatedText || typeof window === "undefined") return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(translatedText);
    window.speechSynthesis.speak(u);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
          <Languages className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-ink">
            Translate Multi Language
          </h2>
          <p className="mt-0.5 text-sm text-subink">
            Terjemahkan teks antar 19+ bahasa (termasuk bahasa daerah &amp;
            asing) dengan pengaturan gaya bahasa kontekstual.
          </p>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bna-card flex flex-wrap items-center gap-3 p-4">
        <select
          value={sourceLang}
          onChange={(e) => setSourceLang(e.target.value)}
          className="bna-input min-w-[160px] flex-1 px-3 py-2 text-sm font-medium"
        >
          <option value="Auto-Detect">Auto-Detect Bahasa</option>
          {LANGUAGE_LIST.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleSwap}
          className="bna-btn-secondary h-10 w-10 shrink-0 p-0"
          title="Tukar bahasa"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>

        <select
          value={targetLang}
          onChange={(e) => setTargetLang(e.target.value)}
          className="bna-input min-w-[160px] flex-1 px-3 py-2 text-sm font-medium"
        >
          {LANGUAGE_LIST.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>

        <select
          value={tone}
          onChange={(e) => setTone(e.target.value)}
          className="bna-input px-3 py-2 text-sm font-medium"
        >
          {TONES.map((t) => (
            <option key={t} value={t}>
              Gaya: {t}
            </option>
          ))}
        </select>
      </div>

      {/* Dual Text Panels */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="bna-card flex flex-col p-4">
          <div className="mb-2 flex items-center justify-between text-xs text-muted">
            <span className="font-medium">Teks Sumber ({sourceLang})</span>
            <span>{sourceText.length} karakter</span>
          </div>
          <textarea
            rows={8}
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder="Masukkan teks yang ingin diterjemahkan..."
            className="bna-input flex-1 resize-none p-3.5 text-sm leading-relaxed"
          />
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              disabled={loading || !sourceText.trim()}
              onClick={handleTranslate}
              className="bna-btn-primary px-5 py-2.5 text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menerjemahkan...
                </>
              ) : (
                <>
                  <Languages className="h-4 w-4" />
                  Terjemahkan
                </>
              )}
            </button>
          </div>
        </div>

        <div className="bna-card flex flex-col p-4">
          <div className="mb-2 flex items-center justify-between text-xs text-muted">
            <span className="font-medium">Hasil Terjemahan ({targetLang})</span>
            {providerUsed && <span>{providerUsed}</span>}
          </div>
          <div className="min-h-[212px] flex-1 whitespace-pre-wrap rounded-xl border bg-inputbg p-3.5 text-sm leading-relaxed text-ink">
            {translatedText || (
              <span className="text-muted">
                Hasil terjemahan akan muncul di sini...
              </span>
            )}
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={!translatedText}
              onClick={handleSpeakResult}
              className="bna-btn-secondary px-3 py-1.5 text-xs"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Dengar
            </button>
            <button
              type="button"
              disabled={!translatedText}
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/25 disabled:opacity-40 dark:text-sky-200"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Salin Hasil
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-200">
          {error}
        </div>
      )}
    </div>
  );
}
