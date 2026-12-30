"use client";

import React, { useRef, useState } from "react";
import {
  Mic,
  Square,
  Upload,
  Loader2,
  Copy,
  Check,
  Download,
  FileAudio,
  Trash2,
} from "lucide-react";

const LANGUAGES = [
  { code: "auto", label: "Auto-Detect Bahasa" },
  { code: "id", label: "Bahasa Indonesia" },
  { code: "en", label: "English" },
  { code: "ja", label: "Japanese (日本語)" },
  { code: "ko", label: "Korean (한국어)" },
  { code: "ar", label: "Arabic (العربية)" },
  { code: "zh", label: "Chinese (中文)" },
];

export default function AudioToTextView() {
  const [file, setFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [language, setLanguage] = useState("auto");
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [providerUsed, setProviderUsed] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const setSelectedFile = (nextFile: File) => {
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setFile(nextFile);
    setAudioPreviewUrl(URL.createObjectURL(nextFile));
    setError(null);
  };

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const recordedFile = new File([blob], `rekaman-${Date.now()}.webm`, {
          type: "audio/webm",
        });
        setSelectedFile(recordedFile);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError(
        "Tidak bisa mengakses mikrofon. Izinkan akses mikrofon di browser atau unggah file audio."
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const handleTranscribe = async () => {
    if (!file || loading) return;
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("language", language);

      const res = await fetch("/api/audio-to-text", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mentranskripsi audio.");

      setTranscript(data.text || "");
      setProviderUsed(data.providerUsed || "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memproses Audio to Text."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(transcript);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([transcript], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bna-ai-transkrip-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatTimer = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-300">
          <Mic className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-ink">Audio to Text</h2>
          <p className="mt-0.5 text-sm text-subink">
            Ubah rekaman suara atau file audio (MP3, WAV, M4A, WEBM, OGG)
            menjadi teks secara akurat menggunakan Groq Whisper.
          </p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Upload Card */}
        <label className="bna-card flex cursor-pointer flex-col items-center justify-center border-dashed p-7 text-center transition hover:border-rose-400/60 hover:bg-rose-500/[0.04]">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-300">
            <Upload className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-ink">Unggah File Audio</p>
          <p className="mt-1 text-xs text-muted">
            MP3, WAV, M4A, OGG, WEBM · Maks 25 MB
          </p>
          <input
            type="file"
            accept="audio/*,video/mp4,video/webm"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setSelectedFile(f);
            }}
          />
        </label>

        {/* Microphone Record Card */}
        <div className="bna-card flex flex-col items-center justify-center p-7 text-center">
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            className={`mb-3 flex h-14 w-14 items-center justify-center rounded-full transition ${
              isRecording
                ? "animate-pulse bg-red-500 text-white shadow-lg shadow-red-500/30"
                : "bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-lg shadow-rose-500/25 hover:brightness-110"
            }`}
          >
            {isRecording ? (
              <Square className="h-5 w-5" />
            ) : (
              <Mic className="h-6 w-6" />
            )}
          </button>
          <p className="text-sm font-semibold text-ink">
            {isRecording
              ? `Merekam... ${formatTimer(recordSeconds)}`
              : "Rekam dari Mikrofon"}
          </p>
          <p className="mt-1 text-xs text-muted">
            {isRecording
              ? "Klik tombol merah untuk selesai merekam"
              : "Bicara langsung lalu ubah jadi teks otomatis"}
          </p>
        </div>
      </div>

      {/* Selected File & Controls */}
      {file && (
        <div className="bna-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300">
                <FileAudio className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">{file.name}</p>
                <p className="text-xs text-muted">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setAudioPreviewUrl(null);
              }}
              className="rounded-lg p-2 text-muted hover:bg-red-500/15 hover:text-red-500"
              title="Hapus file"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          {audioPreviewUrl && (
            <audio
              controls
              src={audioPreviewUrl}
              className="mt-3 w-full rounded-lg"
            />
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bna-input px-3 py-2 text-xs font-medium"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={loading}
              onClick={handleTranscribe}
              className="bna-btn-primary px-5 py-2.5 text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mentranskripsi...
                </>
              ) : (
                "Mulai Transkripsi"
              )}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-200">
          {error}
        </div>
      )}

      {/* Result */}
      {transcript && (
        <div className="bna-card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink">Hasil Transkripsi</h3>
              {providerUsed && (
                <p className="text-[11px] text-muted">
                  Engine: {providerUsed} · {transcript.split(/\s+/).length} kata
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="bna-btn-secondary px-3 py-1.5 text-xs"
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
                onClick={handleDownloadTxt}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/25 dark:text-sky-200"
              >
                <Download className="h-3.5 w-3.5" />
                Unduh .TXT
              </button>
            </div>
          </div>
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            rows={7}
            className="bna-input w-full p-3.5 text-sm leading-relaxed"
          />
        </div>
      )}
    </div>
  );
}
