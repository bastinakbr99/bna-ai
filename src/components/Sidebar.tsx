"use client";

import React from "react";
import {
  MessageSquare,
  Mic,
  Volume2,
  Languages,
  ScanText,
  ImagePlus,
  Captions,
  FileText,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import BnaLogo from "@/components/BnaLogo";
import ThemeToggle from "@/components/ThemeToggle";
import type { ProviderStatus, SkillId } from "@/lib/types";

export interface SkillNavItem {
  id: SkillId;
  label: string;
  shortDesc: string;
  accentBg: string;
  accentText: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const SKILL_ITEMS: SkillNavItem[] = [
  {
    id: "chat",
    label: "Chatbot LLM",
    shortDesc: "Asisten AI + Riwayat",
    accentBg: "bg-sky-500/15 dark:bg-sky-500/20",
    accentText: "text-sky-600 dark:text-sky-300",
    icon: MessageSquare,
  },
  {
    id: "audio-to-text",
    label: "Audio to Text",
    shortDesc: "Transkrip & Rekam Suara",
    accentBg: "bg-rose-500/15 dark:bg-rose-500/20",
    accentText: "text-rose-600 dark:text-rose-300",
    icon: Mic,
  },
  {
    id: "text-to-audio",
    label: "Text to Audio",
    shortDesc: "Neural Voice MP3",
    accentBg: "bg-violet-500/15 dark:bg-violet-500/20",
    accentText: "text-violet-600 dark:text-violet-300",
    icon: Volume2,
  },
  {
    id: "translate",
    label: "Translate Multi",
    shortDesc: "19+ Bahasa & Tone",
    accentBg: "bg-emerald-500/15 dark:bg-emerald-500/20",
    accentText: "text-emerald-600 dark:text-emerald-300",
    icon: Languages,
  },
  {
    id: "image-to-text",
    label: "Image to Text",
    shortDesc: "OCR & Analisis Visual",
    accentBg: "bg-amber-500/15 dark:bg-amber-500/20",
    accentText: "text-amber-600 dark:text-amber-300",
    icon: ScanText,
  },
  {
    id: "text-to-image",
    label: "Text to Image",
    shortDesc: "Generator Gambar AI",
    accentBg: "bg-fuchsia-500/15 dark:bg-fuchsia-500/20",
    accentText: "text-fuchsia-600 dark:text-fuchsia-300",
    icon: ImagePlus,
  },
  {
    id: "auto-caption",
    label: "Auto Caption",
    shortDesc: "Sosmed & Subtitle SRT",
    accentBg: "bg-cyan-500/15 dark:bg-cyan-500/20",
    accentText: "text-cyan-600 dark:text-cyan-300",
    icon: Captions,
  },
  {
    id: "pdf-chat",
    label: "Chat with PDF",
    shortDesc: "Analisis & Tanya Dokumen",
    accentBg: "bg-indigo-500/15 dark:bg-indigo-500/20",
    accentText: "text-indigo-600 dark:text-indigo-300",
    icon: FileText,
  },
];

interface SidebarProps {
  activeSkill: SkillId;
  onSelectSkill: (id: SkillId) => void;
  providerStatus: ProviderStatus | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function Sidebar({
  activeSkill,
  onSelectSkill,
  providerStatus,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sidebarBody = (
    <div className="flex h-full flex-col bg-panel/95 backdrop-blur-xl transition-colors">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div className="flex items-center gap-3">
          <BnaLogo
            size={42}
            className="drop-shadow-[0_6px_14px_rgba(37,99,235,0.35)]"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="bg-gradient-to-r from-sky-600 to-indigo-600 bg-clip-text text-base font-extrabold tracking-tight text-transparent dark:from-sky-300 dark:to-indigo-300">
                BNA AI
              </h1>
              <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-300">
                Cloud
              </span>
            </div>
            <p className="text-[11px] font-medium text-muted">
              Bastin Ni&apos;am Akbar
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-subink hover:bg-elevated hover:text-ink lg:hidden"
          aria-label="Tutup menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-muted">
          Fitur AI
        </p>
        {SKILL_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSkill === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSkill(item.id);
                onCloseMobile();
              }}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                isActive
                  ? "bg-gradient-to-r from-sky-500/15 via-blue-500/10 to-indigo-500/10 text-ink shadow-sm ring-1 ring-sky-500/30 dark:from-sky-500/20 dark:to-indigo-500/10 dark:text-white"
                  : "text-subink hover:bg-elevated/80 hover:text-ink"
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${
                  isActive
                    ? `${item.accentBg} ${item.accentText} shadow-sm`
                    : "bg-elevated text-subink group-hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">
                  {item.label}
                </span>
                <p className="truncate text-[11px] text-muted">
                  {item.shortDesc}
                </p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Footer: Theme Toggle + Cloud Status */}
      <div className="space-y-3 border-t p-4">
        <ThemeToggle />

        <div className="rounded-xl border bg-elevated/60 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              Status Cloud API
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Online
            </span>
          </div>
          <div className="space-y-1.5 text-xs">
            <StatusRow
              name="Groq API"
              active={Boolean(providerStatus?.groq)}
              hint="LLM & Whisper"
            />
            <StatusRow
              name="Gemini API"
              active={Boolean(providerStatus?.gemini)}
              hint="Vision & PDF"
            />
            <StatusRow
              name="TTS & Image"
              active={true}
              hint="Gratis bawaan"
            />
          </div>
          {providerStatus && !providerStatus.groq && !providerStatus.gemini && (
            <p className="mt-2.5 rounded-lg bg-amber-500/15 p-2 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
              Isi minimal <strong>GROQ_API_KEY</strong> atau{" "}
              <strong>GEMINI_API_KEY</strong> di <code>.env.local</code>.
            </p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-72 shrink-0 border-r lg:block">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-72 max-w-[85vw] border-r shadow-2xl">
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
}

function StatusRow({
  name,
  active,
  hint,
}: {
  name: string;
  active: boolean;
  hint: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 truncate">
        {active ? (
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
        ) : (
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
        )}
        <span className="truncate font-medium text-ink">{name}</span>
      </div>
      <span className="shrink-0 text-[10px] text-muted">{hint}</span>
    </div>
  );
}
