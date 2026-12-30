"use client";

import React, { useEffect, useRef, useState } from "react";
import { Volume2, Download, Loader2, Play, Square } from "lucide-react";

const VOICES = [
  { id: "id-ID-GadisNeural", label: "Indonesia · Gadis (Wanita)", lang: "id-ID" },
  { id: "id-ID-ArdiNeural", label: "Indonesia · Ardi (Pria)", lang: "id-ID" },
  { id: "en-US-AriaNeural", label: "English US · Aria (Female)", lang: "en-US" },
  { id: "en-US-GuyNeural", label: "English US · Guy (Male)", lang: "en-US" },
  { id: "en-GB-SoniaNeural", label: "English UK · Sonia (Female)", lang: "en-GB" },
  { id: "ja-JP-NanamiNeural", label: "Japanese · Nanami", lang: "ja-JP" },
  { id: "ko-KR-SunHiNeural", label: "Korean · SunHi", lang: "ko-KR" },
  { id: "ar-SA-ZariyahNeural", label: "Arabic · Zariyah", lang: "ar-SA" },
  { id: "zh-CN-XiaoxiaoNeural", label: "Chinese · Xiaoxiao", lang: "zh-CN" },
];

const SAMPLES = [
  {
    label: "Contoh Indonesia",
    voice: "id-ID-GadisNeural",
    text: "Halo! Selamat datang di BNA AI, aplikasi kecerdasan buatan berbasis Cloud Computing karya Bastin Ni'am Akbar.",
  },
  {
    label: "English Sample",
    voice: "en-US-AriaNeural",
    text: "Welcome to BNA AI, an all-in-one cloud computing artificial intelligence hub built with Next.js.",
  },
];

export default function TextToAudioView() {
  const [text, setText] = useState(SAMPLES[0].text);
  const [voice, setVoice] = useState("id-ID-GadisNeural");
  const [speedPercent, setSpeedPercent] = useState(0);
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioExt, setAudioExt] = useState<"wav" | "mp3">("wav");
  const [engineUsed, setEngineUsed] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [speakingBrowser, setSpeakingBrowser] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const playbackRate = Math.max(0.7, Math.min(1.5, 1 + speedPercent / 100));

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, audioUrl]);

  const formattedRate = `${speedPercent >= 0 ? "+" : ""}${speedPercent}%`;

  const handleGenerate = async () => {
    if (!text.trim() || loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/text-to-audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.trim(),
          voice,
          rate: formattedRate,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Gagal menghasilkan audio MP3.");
      }

      const blob = await res.blob();
      const ct = res.headers.get("Content-Type") || "";
      const engine = res.headers.get("X-TTS-Engine") || "Gemini Cloud TTS";
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      const url = URL.createObjectURL(blob);
      setAudioExt(ct.includes("wav") ? "wav" : "mp3");
      setAudioUrl(url);
      setEngineUsed(engine);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat audio.");
    } finally {
      setLoading(false);
    }
  };

  const handleBrowserSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("Browser kamu tidak mendukung Web Speech API.");
      return;
    }

    if (speakingBrowser) {
      window.speechSynthesis.cancel();
      setSpeakingBrowser(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const chosen = VOICES.find((v) => v.id === voice);
    utterance.lang = chosen?.lang || "id-ID";
    utterance.rate = Math.max(0.5, Math.min(2, 1 + speedPercent / 100));
    utterance.onend = () => setSpeakingBrowser(false);
    utterance.onerror = () => setSpeakingBrowser(false);
    setSpeakingBrowser(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-600 dark:text-violet-300">
          <Volume2 className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-ink">Text to Audio</h2>
          <p className="mt-0.5 text-sm text-subink">
            Ubah teks menjadi suara natural (Neural TTS MP3) gratis tanpa API
            key, lengkap dengan pengaturan kecepatan &amp; unduh MP3.
          </p>
        </div>
      </div>

      <div className="bna-card space-y-4 p-5">
        {/* Quick samples */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">Contoh cepat:</span>
          {SAMPLES.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => {
                setText(s.text);
                setVoice(s.voice);
              }}
              className="bna-btn-secondary px-2.5 py-1 text-xs"
            >
              {s.label}
            </button>
          ))}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs text-muted">
            <label htmlFor="tts-input">
              Teks yang akan diubah menjadi suara
            </label>
            <span>{text.length} / 3000 karakter</span>
          </div>
          <textarea
            id="tts-input"
            rows={5}
            maxLength={3000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ketik atau tempel teks di sini..."
            className="bna-input w-full p-3.5 text-sm leading-relaxed"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-subink">
              Pilih Suara Neural
            </label>
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              className="bna-input w-full px-3 py-2.5 text-sm"
            >
              {VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-subink">
              <span>Kecepatan Bicara</span>
              <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                {formattedRate}
              </span>
            </div>
            <input
              type="range"
              min={-30}
              max={50}
              step={5}
              value={speedPercent}
              onChange={(e) => setSpeedPercent(Number(e.target.value))}
              className="mt-2.5 w-full accent-sky-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={loading || !text.trim()}
            onClick={handleGenerate}
            className="bna-btn-primary px-5 py-2.5 text-sm"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Membuat MP3...
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" />
                Generate Audio AI
              </>
            )}
          </button>

          <button
            type="button"
            disabled={!text.trim()}
            onClick={handleBrowserSpeak}
            className="bna-btn-secondary px-4 py-2.5 text-sm"
          >
            {speakingBrowser ? (
              <>
                <Square className="h-4 w-4 text-red-500" />
                Stop Suara Browser
              </>
            ) : (
              <>
                <Play className="h-4 w-4 text-sky-500" />
                Putar Instan (Browser)
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-200">
          {error}
        </div>
      )}

      {audioUrl && (
        <div className="bna-card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink">Audio Siap Diputar</h3>
              <p className="text-xs text-muted">
                Engine: {engineUsed || "Cloud TTS (Gratis)"}
              </p>
            </div>
            <a
              href={audioUrl}
              download={`bna-ai-tts-${Date.now()}.${audioExt}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/25 dark:text-sky-200"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh .{audioExt.toUpperCase()}
            </a>
          </div>
          <audio
            ref={audioRef}
            controls
            autoPlay
            src={audioUrl}
            onLoadedMetadata={(e) => {
              e.currentTarget.playbackRate = playbackRate;
            }}
            className="w-full"
          />
        </div>
      )}
    </div>
  );
}
