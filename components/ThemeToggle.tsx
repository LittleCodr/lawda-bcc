"use client";

import { Moon, Sun } from "@/components/icons";
import { useSyncExternalStore } from "react";
import { pourTheme, readTheme, subscribeTheme } from "@/lib/ink";

export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "light" as const);
  const dark = theme === "dark";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pourTheme(dark ? "light" : "dark", r.left + r.width / 2, r.top + r.height / 2);
      }}
      className="inline-flex items-center justify-center w-10 h-10 rounded-full text-body hover:bg-surface hover:text-ink transition-colors cursor-pointer shrink-0"
    >
      <span className="icon-swap">
        <Moon size={18} data-off={dark} />
        <Sun size={18} data-off={!dark} />
      </span>
    </button>
  );
}
