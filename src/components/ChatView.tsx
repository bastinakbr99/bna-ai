"use client";

import React, { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Send,
  Plus,
  Trash2,
  Bot,
  User,
  Copy,
  Check,
  History,
  Loader2,
  MessageSquare,
} from "lucide-react";
import BnaLogo from "@/components/BnaLogo";
import type { ChatMessage, ChatSession } from "@/lib/types";

const STORAGE_KEY = "bna-ai-chat-sessions-v1";

const MODEL_OPTIONS = [
  { value: "auto", label: "Auto (Groq / Gemini)" },
  { value: "openai/gpt-oss-120b", label: "Groq · GPT-OSS 120B" },
  { value: "openai/gpt-oss-20b", label: "Groq · GPT-OSS 20B (Super Cepat)" },
  { value: "qwen/qwen3.8-27b", label: "Groq · Qwen 3.8 27B" },
  { value: "gemini-3.8-flash", label: "Google · Gemini 3.8 Flash" },
  { value: "gemini-3.5-flash-lite", label: "Google · Gemini 3.5 Flash Lite" },
];

function createEmptySession(model = "auto"): ChatSession {
  const now = Date.now();
  return {
    id: `chat-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title: "Percakapan Baru",
    messages: [],
    model,
    createdAt: now,
    updatedAt: now,
  };
}

interface ChatViewProps {
  initialPrompt?: string | null;
  initialModel?: string;
  onConsumeInitialPrompt?: () => void;
}

export default function ChatView({
  initialPrompt,
  initialModel = "auto",
  onConsumeInitialPrompt,
}: ChatViewProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showHistoryMobile, setShowHistoryMobile] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const consumedPromptRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatSession[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSessions(parsed);
          setActiveId(parsed[0].id);
          setHydrated(true);
          return;
        }
      }
    } catch {
      // Ignore corrupt storage
    }
    const initial = createEmptySession(initialModel);
    setSessions([initial]);
    setActiveId(initial.id);
    setHydrated(true);
  }, [initialModel]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Ignore quota errors
    }
  }, [sessions, hydrated]);

  const activeSession =
    sessions.find((s) => s.id === activeId) ?? sessions[0] ?? null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages.length, loading]);

  const runChatRequest = async (
    sessionId: string,
    modelToUse: string,
    updatedMessages: ChatMessage[]
  ) => {
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: modelToUse,
          messages: updatedMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mendapatkan balasan AI.");
      }

      const botMsg: ChatMessage = {
        id: `m-${Date.now()}-a`,
        role: "assistant",
        content: data.reply,
        createdAt: Date.now(),
        providerUsed: data.providerUsed,
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                messages: [...updatedMessages, botMsg],
                updatedAt: Date.now(),
              }
            : s
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengirim pesan."
      );
    } finally {
      setLoading(false);
    }
  };

  // Auto-send prompt passed from Beranda
  useEffect(() => {
    if (!hydrated || !initialPrompt) return;
    if (consumedPromptRef.current === initialPrompt) return;
    consumedPromptRef.current = initialPrompt;

    const fresh = createEmptySession(initialModel || "auto");
    const userMsg: ChatMessage = {
      id: `m-${Date.now()}-u`,
      role: "user",
      content: initialPrompt,
      createdAt: Date.now(),
    };
    fresh.title =
      initialPrompt.slice(0, 38) + (initialPrompt.length > 38 ? "..." : "");
    fresh.messages = [userMsg];

    setSessions((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setError(null);
    onConsumeInitialPrompt?.();

    void runChatRequest(fresh.id, fresh.model, [userMsg]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, initialPrompt]);

  const handleNewChat = () => {
    const next = createEmptySession(activeSession?.model || "auto");
    setSessions((prev) => [next, ...prev]);
    setActiveId(next.id);
    setError(null);
    setShowHistoryMobile(false);
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptySession();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (activeId === id) {
        setActiveId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleModelChange = (model: string) => {
    if (!activeSession) return;
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSession.id ? { ...s, model } : s))
    );
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const sendMessage = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || loading || !activeSession) return;

    setError(null);
    setInput("");

    const userMsg: ChatMessage = {
      id: `m-${Date.now()}-u`,
      role: "user",
      content: text,
      createdAt: Date.now(),
    };

    const currentSessionId = activeSession.id;
    const updatedMessages = [...activeSession.messages, userMsg];
    const nextTitle =
      activeSession.messages.length === 0
        ? text.slice(0, 38) + (text.length > 38 ? "..." : "")
        : activeSession.title;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === currentSessionId
          ? {
              ...s,
              title: nextTitle,
              messages: updatedMessages,
              updatedAt: Date.now(),
            }
          : s
      )
    );

    await runChatRequest(currentSessionId, activeSession.model, updatedMessages);
  };

  return (
    <div className="flex h-[calc(100vh-5.5rem)] flex-col gap-4 lg:h-[calc(100vh-3rem)] lg:flex-row">
      {/* Chat History Panel */}
      <div
        className={`${
          showHistoryMobile ? "flex" : "hidden"
        } bna-card w-full flex-col p-3.5 lg:flex lg:w-64 lg:shrink-0`}
      >
        <button
          type="button"
          onClick={handleNewChat}
          className="bna-btn-primary mb-3.5 w-full px-3 py-2.5 text-sm"
        >
          <Plus className="h-4 w-4" />
          Chat Baru
        </button>

        <div className="mb-2 flex items-center justify-between px-1">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
            <History className="h-3.5 w-3.5" />
            Riwayat Chat ({sessions.length})
          </span>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto pr-1">
          {sessions.map((session) => {
            const selected = session.id === activeSession?.id;
            return (
              <div
                key={session.id}
                onClick={() => {
                  setActiveId(session.id);
                  setShowHistoryMobile(false);
                }}
                className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition ${
                  selected
                    ? "bg-sky-500/15 font-medium text-ink ring-1 ring-sky-500/30"
                    : "text-subink hover:bg-elevated hover:text-ink"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <MessageSquare className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                  <span className="truncate">{session.title}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleDeleteSession(session.id, e)}
                  className="rounded p-1 text-muted opacity-70 transition hover:bg-red-500/15 hover:text-red-500 group-hover:opacity-100"
                  title="Hapus chat"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Chat Container */}
      <div className="bna-card flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowHistoryMobile((v) => !v)}
              className="bna-btn-secondary px-2.5 py-1.5 text-xs lg:hidden"
            >
              <History className="h-3.5 w-3.5" />
              Riwayat
            </button>
            <div className="hidden h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 sm:flex">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-ink">Chatbot LLM</h2>
              <p className="text-xs text-muted">
                Riwayat tersimpan otomatis di browser tanpa perlu login
              </p>
            </div>
          </div>

          <select
            value={activeSession?.model || "auto"}
            onChange={(e) => handleModelChange(e.target.value)}
            className="bna-input px-3 py-1.5 text-xs font-medium"
          >
            {MODEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          {!activeSession || activeSession.messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-md flex-col items-center justify-center text-center">
              <BnaLogo
                size={64}
                className="mb-4 drop-shadow-[0_12px_28px_rgba(37,99,235,0.35)]"
              />
              <h3 className="bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 bg-clip-text text-xl font-extrabold tracking-tight text-transparent dark:from-sky-300 dark:via-blue-300 dark:to-indigo-300">
                Ruang Diskusi BNA AI
              </h3>
              <p className="mt-2 text-sm text-subink">
                Ketik pertanyaan, tempel kode, atau mulai percakapan di kolom
                bawah.
              </p>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-5">
              {activeSession.messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {!isUser && (
                      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/20 to-indigo-500/20 text-sky-600 ring-1 ring-sky-500/30 dark:text-sky-300">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                        isUser
                          ? "bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 text-white shadow-sky-500/15"
                          : "border bg-elevated/80 text-ink"
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap leading-relaxed">
                          {msg.content}
                        </p>
                      ) : (
                        <>
                          <div className="ai-markdown text-sm">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {msg.content}
                            </ReactMarkdown>
                          </div>
                          <div className="mt-2.5 flex items-center justify-between gap-4 border-t pt-2 text-[11px] text-muted">
                            <span>{msg.providerUsed || "BNA AI"}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-subink transition hover:bg-panel hover:text-ink"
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
                <div className="flex items-start gap-3">
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500 ring-1 ring-sky-500/30">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl border bg-elevated/80 px-4 py-3 text-sm text-subink">
                    <Loader2 className="h-4 w-4 animate-spin text-sky-500" />
                    BNA AI sedang berpikir...
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Error banner */}
        {error && (
          <div className="mx-4 mb-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-200">
            {error}
          </div>
        )}

        {/* Composer */}
        <div className="border-t bg-elevated/40 p-3.5">
          <div className="mx-auto flex max-w-3xl items-end gap-2.5">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ketik pesan ke BNA AI... (Enter untuk kirim, Shift+Enter baris baru)"
              className="bna-input max-h-36 min-h-[46px] flex-1 resize-none px-4 py-3 text-sm"
            />
            <button
              type="button"
              disabled={loading || !input.trim()}
              onClick={() => sendMessage()}
              className="bna-btn-primary h-[46px] shrink-0 px-4 text-sm"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Kirim</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
