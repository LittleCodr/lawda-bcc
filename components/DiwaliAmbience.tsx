"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export default function DiwaliAmbience() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || (pathname && pathname.startsWith("/checkout"))) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden select-none"
    >
      {/* Top Subtle Golden Festive Ambient Glows */}
      <div className="absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-gradient-to-br from-amber-400/12 via-yellow-400/8 to-transparent blur-3xl" />
      <div className="absolute -top-20 right-1/4 h-72 w-72 rounded-full bg-gradient-to-bl from-rose-500/10 via-amber-400/8 to-transparent blur-3xl" />

      {/* Floating Shimmer Sparks in Left and Right Margins */}
      <div className="hidden lg:block">
        {/* Left Floating Festive Diya Sparkle */}
        <div className="absolute top-48 left-6 flex items-center gap-1.5 opacity-65 animate-pulse">
          <span className="text-xs font-bold text-amber-700/70 tracking-widest uppercase">
            Shubh Deepavali
          </span>
        </div>

        {/* Right Floating Festive Sparkle */}
        <div className="absolute top-64 right-6 flex items-center gap-1.5 opacity-65 animate-pulse">
          <span className="text-xs font-bold text-amber-700/70 tracking-widest uppercase">
            Festive Lights
          </span>
        </div>
      </div>
    </div>
  );
}
