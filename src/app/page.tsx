"use client";

import React, { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import BnaLogo from "@/components/BnaLogo";
import Sidebar, { SKILL_ITEMS } from "@/components/Sidebar";
import ThemeToggle from "@/components/ThemeToggle";
import ChatView from "@/components/ChatView";
import AudioToTextView from "@/components/AudioToTextView";
import TextToAudioView from "@/components/TextToAudioView";
import TranslateView from "@/components/TranslateView";
import ImageToTextView from "@/components/ImageToTextView";
import TextToImageView from "@/components/TextToImageView";
import AutoCaptionView from "@/components/AutoCaptionView";
import PdfChatView from "@/components/PdfChatView";
import type { ProviderStatus, SkillId } from "@/lib/types";

export default function HomePage() {
  const [activeSkill, setActiveSkill] = useState<SkillId>("chat");
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(
    null
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch("/api/status")
      .then((res) => res.json())
      .then((data: ProviderStatus) => setProviderStatus(data))
      .catch(() => {});
  }, []);

  const currentItem = SKILL_ITEMS.find((i) => i.id === activeSkill);

  return (
    <div className="flex min-h-screen w-full">
      <Sidebar
        activeSkill={activeSkill}
        onSelectSkill={setActiveSkill}
        providerStatus={providerStatus}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-panel/85 px-4 py-3 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex items-center gap-2 rounded-xl border bg-elevated/80 px-3 py-1.5 text-xs font-semibold text-ink"
          >
            <Menu className="h-4 w-4" />
            Menu
          </button>
          <div className="flex items-center gap-2">
            <BnaLogo
              size={30}
              className="drop-shadow-[0_4px_10px_rgba(37,99,235,0.3)]"
            />
            <div className="leading-tight">
              <span className="block text-sm font-bold text-ink">BNA AI</span>
              <span className="block text-[10px] text-muted">
                {currentItem?.label}
              </span>
            </div>
          </div>
          <ThemeToggle compact />
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 lg:p-6">
          {activeSkill === "chat" && <ChatView />}
          {activeSkill === "audio-to-text" && <AudioToTextView />}
          {activeSkill === "text-to-audio" && <TextToAudioView />}
          {activeSkill === "translate" && <TranslateView />}
          {activeSkill === "image-to-text" && <ImageToTextView />}
          {activeSkill === "text-to-image" && <TextToImageView />}
          {activeSkill === "auto-caption" && <AutoCaptionView />}
          {activeSkill === "pdf-chat" && <PdfChatView />}
        </main>
      </div>
    </div>
  );
}
