"use client";

import { useEffect, useRef, useState } from "react";
import { THEMES, ThemeId } from "@/lib/themes";
import { useTheme } from "@/components/ThemeProvider";

export default function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeTheme =
    THEMES.find((item) => item.id === theme) || THEMES[0];

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function handleSelect(id: ThemeId) {
    setTheme(id);
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Choose color theme"
        className="flex items-center gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-card)] px-3 py-2 text-xs font-bold text-[var(--text-main)] shadow-xs transition hover:border-[var(--accent-highlight)] cursor-pointer"
      >
        <span
          className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/60 shadow-xs"
          style={{ background: activeTheme.previewGradient }}
        />
        <span className="hidden sm:inline">{activeTheme.name}</span>
        <span className="sm:hidden">Theme</span>
        <span className="text-[10px] opacity-70">▾</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-2.5 shadow-2xl z-50">
          <div className="px-2.5 py-1.5">
            <p className="text-[11px] font-black uppercase tracking-wider text-[var(--text-accent)]">
              Choose Gradient Theme
            </p>
          </div>

          <div className="mt-1 space-y-1">
            {THEMES.map((option) => {
              const isActive = option.id === theme;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelect(option.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition cursor-pointer ${
                    isActive
                      ? "bg-[var(--bg-soft)] text-[var(--text-main)]"
                      : "text-[var(--text-main)] hover:bg-[var(--bg-soft)]/70"
                  }`}
                >
                  <span
                    className="h-7 w-7 shrink-0 rounded-lg border border-black/10 shadow-xs"
                    style={{ background: option.previewGradient }}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-extrabold">
                        {option.name}
                      </span>
                      {option.badge && (
                        <span className="rounded-full bg-[var(--bg-soft-accent)] px-2 py-0.5 text-[10px] font-bold text-[var(--text-accent)]">
                          {option.badge}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">
                      {option.tagline}
                    </p>
                  </div>

                  {isActive && (
                    <span className="text-xs font-black text-[var(--text-accent)]">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
