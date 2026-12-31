"use client";

import { useEffect, useId, useState } from "react";
import toast from "react-hot-toast";

const STORAGE_KEY = "octopus_wishlist";
const HEART =
  "M12 20.6C5.4 16.2 2.5 12.6 2.5 8.9 2.5 6 4.7 3.9 7.4 3.9c1.8 0 3.5 1 4.6 2.6 1.1-1.6 2.8-2.6 4.6-2.6 2.7 0 4.9 2.1 4.9 5 0 3.7-2.9 7.3-9.5 11.7Z";

export function readWishlistHandles(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export default function WishlistButton({
  handle,
  title,
  className = "",
}: {
  handle: string;
  title?: string;
  className?: string;
}) {
  const [saved, setSaved] = useState(false);
  const [popping, setPopping] = useState(false);
  const clipId = useId();

  useEffect(() => {
    const sync = () => {
      setSaved(readWishlistHandles().includes(handle));
    };
    sync();
    window.addEventListener("octopus-wishlist-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("octopus-wishlist-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, [handle]);

  const toggle = () => {
    const current = readWishlistHandles();
    const exists = current.includes(handle);
    const next = exists ? current.filter((h) => h !== handle) : [...current, handle];
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent("octopus-wishlist-change"));
    } catch {
      // Ignore storage quota errors
    }
    setSaved(!exists);
    setPopping(!exists);
    // Saving is shown by the heart itself; only removal needs words
    if (exists) toast(`Removed ${title ? `"${title}"` : "item"} from wishlist`, { duration: 1800 });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      onAnimationEnd={(e) => e.animationName === "heartSlosh" && setPopping(false)}
      aria-label={`Save ${title || "item"} to wishlist`}
      aria-pressed={saved}
      className={`relative inline-flex items-center justify-center rounded-full bg-canvas/90 hover:bg-canvas border border-line text-muted transition-colors touch-manipulation cursor-pointer before:absolute before:-inset-1.5 ${popping ? "heart-pop" : ""} ${className}`}
    >
      <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
        <clipPath id={clipId}>
          <path d={HEART} />
        </clipPath>
        <g clipPath={`url(#${clipId})`}>
          <g className="heart-liquid">
            <path
              className="heart-wave"
              style={{ transformOrigin: "12px 12px" }}
              d="M-14 1q6-3.4 12 0t12 0 12 0 12 0v34h-48Z"
              fill="var(--brand)"
            />
          </g>
        </g>
        <path d={HEART} fill="none" stroke={saved ? "var(--brand)" : "currentColor"} strokeWidth="1.8" />
      </svg>
    </button>
  );
}
