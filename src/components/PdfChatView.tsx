"use client";

import React, { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  FileText,
  Upload,
  Send,
  Loader2,
  Trash2,
  Bot,
  User,
  Copy,
  Check,
  Sparkles,
} from "lucide-react";

interface DocMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  providerUsed?: string;
}

const QUICK_ACTIONS = [
  "Ringkas isi dokumen ini secara singkat dan jelas",
  "Sebutkan 5 poin paling penting dari dokumen ini",
  "Buatkan 5 pertanyaan diskusi berdasarkan isi dokumen",
  "Jelaskan istilah teknis penting yang ada di dokumen ini",
];

export default function PdfChatView() {
  const [file, setFile] = useState<File | null>(null);
  const [messages, setMessages] = useState<DocMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const handleFile = (nextFile: File) => {
    setFile(nextFile);
    setMessages([]);
    setError(null);
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const askDocument = async (customQuestion?: string) => {
    const question = (customQuestion ?? input).trim();
    if (!file || !question || loading) return;

    setError(null);
    setInput("");

    const userMsg: DocMessage = {
      id: `doc-u-${Date.now()}`,
      role: "user",
      content: question,
    };

    const previousHistory = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("question", question);
      formData.append("history", JSON.stringify(previousHistory));

      const res = await fetch("/api/pdf-chat", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menganalisis dokumen.");

      const botMsg: DocMessage = {
        id: `doc-a-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        providerUsed: data.providerUsed,
      };

      setMessages((prev) => [...prev, botMsg]);
      setTimeout(
        () => endRef.current?.scrollIntoView({ behavior: "smooth" }),
        50
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memproses dokumen."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-5.5rem)] max-w-5xl flex-col gap-4 lg:h-[calc(100vh-3rem)]">
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
          <FileText className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-ink">Chat with PDF</h2>
          <p className="mt-0.5 text-sm text-subink">
            Unggah file PDF, TXT, atau Markdown (jurnal, modul kuliah, laporan)
            lalu ringkas atau tanya jawab langsung berdasarkan isi dokumennya.
          </p>
        </div>
      </div>

      {/* Upload / Selected Document Bar */}
      {!file ? (
        <label className="bna-card flex flex-1 cursor-pointer flex-col items-center justify-center border-dashed p-8 text-center transition hover:border-indigo-400/60 hover:bg-indigo-500/[0.04]">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-600 ring-1 ring-indigo-500/25 dark:text-indigo-300">
            <Upload className="h-7 w-7" />
          </div>
          <p className="text-base font-bold text-ink">
            Pilih atau Seret Dokumen PDF ke Sini
          </p>
          <p className="mt-1.5 max-w-md text-xs text-muted">
            Mendukung file <strong className="text-subink">.PDF</strong>,{" "}
            <strong className="text-subink">.TXT</strong>,{" "}
            <strong className="text-subink">.MD</strong>, dan{" "}
            <strong className="text-subink">.CSV</strong> hingga 15 MB.
          </p>
          <input
            type="file"
            accept=".pdf,.txt,.md,.csv,application/pdf,text/plain,text/markdown"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </label>
      ) : (
        <div className="bna-card flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Document Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-elevated/50 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">
                  {file.name}
                </p>
                <p className="text-xs text-muted">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB · Siap dianalisis
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setMessages([]);
                setError(null);
              }}
              className="bna-btn-secondary px-3 py-1.5 text-xs hover:border-red-500/40 hover:text-red-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Ganti File
            </button>
          </div>

          {/* Chat Thread */}
          <div className="flex-1 overflow-y-auto px-4 py-5">
            {messages.length === 0 ? (
              <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                  <Sparkles className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-ink">
                  Dokumen siap! Mau mulai dari mana?
                </p>
                <div className="mt-4 grid w-full gap-2.5 sm:grid-cols-2">
                  {QUICK_ACTIONS.map((action) => (
                    <button
                      key={action}
                      type="button"
                      onClick={() => askDocument(action)}
                      className="rounded-xl border bg-elevated/60 p-3.5 text-left text-xs text-subink transition hover:border-indigo-500/40 hover:bg-indigo-500/10 hover:text-ink"
                    >
                      {action}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-3xl space-y-4">
                {messages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                    >
                      {!isUser && (
                        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                          <Bot className="h-4 w-4" />
                        </div>
                      )}
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                          isUser
                            ? "bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 text-white"
                            : "border bg-elevated/80 text-ink"
                        }`}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        ) : (
                          <>
                            <div className="ai-markdown">
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {msg.content}
                              </ReactMarkdown>
                            </div>
                            <div className="mt-2 flex items-center justify-between gap-4 border-t pt-2 text-[11px] text-muted">
                              <span>{msg.providerUsed || "BNA AI"}</span>
                              <button
                                type="button"
                                onClick={() => handleCopy(msg.id, msg.content)}
                                className="flex items-center gap-1 rounded px-1.5 py-0.5 text-subink hover:bg-panel hover:text-ink"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-500" />
                                    Tersalin
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    Salin
                                  </>
                                )}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                      {isUser && (
                        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-elevated text-subink">
                          <User className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  );
                })}

                {loading && (
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="flex items-center gap-2 rounded-2xl border bg-elevated/80 px-4 py-3 text-xs text-subink">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
                      Membaca &amp; menganalisis dokumen...
                    </div>
                  </div>
                )}

                <div ref={endRef} />
              </div>
            )}
          </div>

          {error && (
            <div className="mx-4 mb-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-200">
              {error}
            </div>
          )}

          {/* Input Bar */}
          <div className="border-t bg-elevated/40 p-3.5">
            <div className="mx-auto flex max-w-3xl items-end gap-2.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    askDocument();
                  }
                }}
                placeholder="Tanyakan apa saja tentang isi dokumen ini..."
                className="bna-input h-11 flex-1 px-4 text-sm"
              />
              <button
                type="button"
                disabled={loading || !input.trim()}
                onClick={() => askDocument()}
                className="bna-btn-primary h-11 shrink-0 px-4 text-sm"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">Tanya</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
