"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

interface ThemeToggleProps {
  compact?: boolean;
}

export default function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const [isDark, setIsDark] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const dark = document.documentElement.classList.contains("dark");
    setIsDark(dark);
    setMounted(true);
  }, []);

  const toggle = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem("bna-ai-theme", nextDark ? "dark" : "light");
    } catch {
      // Ignore storage errors
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={isDark ? "Ubah ke Light Mode" : "Ubah ke Dark Mode"}
        title={isDark ? "Light Mode" : "Dark Mode"}
        className="flex h-9 w-9 items-center justify-center rounded-xl border bg-elevated/80 text-ink transition hover:border-sky-400/50 hover:text-sky-500"
      >
        {mounted && !isDark ? (
          <Moon className="h-4 w-4 text-indigo-600" />
        ) : (
          <Sun className="h-4 w-4 text-amber-400" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Ubah ke Light Mode" : "Ubah ke Dark Mode"}
      className="flex w-full items-center justify-between rounded-xl border bg-elevated/70 px-3 py-2 text-xs font-medium text-ink transition hover:border-sky-400/50 hover:bg-elevated"
    >
      <span className="flex items-center gap-2">
        {mounted && !isDark ? (
          <>
            <Sun className="h-4 w-4 text-amber-500" />
            <span>Light Mode</span>
          </>
        ) : (
          <>
            <Moon className="h-4 w-4 text-sky-400" />
            <span>Dark Mode</span>
          </>
        )}
      </span>
      <span
        className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
          mounted && !isDark ? "bg-sky-500" : "bg-slate-700"
        }`}
      >
        <span
          className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
            mounted && !isDark ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}
