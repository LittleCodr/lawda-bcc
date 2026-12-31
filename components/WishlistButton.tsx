"use client";

import { useEffect, useId, useState } from "react";
import toast from "react-hot-toast";

const STORAGE_KEY = "octopus_wishlist";
// Phosphor heart: the filled shape holds the liquid, the bold one is the outline
const HEART =
  "M240,102c0,70-103.79,126.66-108.21,129a8,8,0,0,1-7.58,0C119.79,228.66,16,172,16,102A62.07,62.07,0,0,1,78,40c20.65,0,38.73,8.88,50,23.89C139.27,48.88,157.35,40,178,40A62.07,62.07,0,0,1,240,102Z";
const OUTLINE =
  "M178,36c-20.09,0-37.92,7.93-50,21.56C115.92,43.93,98.09,36,78,36a66.08,66.08,0,0,0-66,66c0,72.34,105.81,130.14,110.31,132.57a12,12,0,0,0,11.38,0C138.19,232.14,244,174.34,244,102A66.08,66.08,0,0,0,178,36Zm-5.49,142.36A328.69,328.69,0,0,1,128,210.16a328.69,328.69,0,0,1-44.51-31.8C61.82,159.77,36,131.42,36,102A42,42,0,0,1,78,60c17.8,0,32.7,9.4,38.89,24.54a12,12,0,0,0,22.22,0C145.3,69.4,160.2,60,178,60a42,42,0,0,1,42,42C220,131.42,194.18,159.77,172.51,178.36Z";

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
      <svg viewBox="0 0 256 256" width="18" height="18" aria-hidden="true">
        <clipPath id={clipId}>
          <path d={HEART} />
        </clipPath>
        <g clipPath={`url(#${clipId})`}>
          <g className="heart-liquid" transform="scale(10.667)">
            <path
              className="heart-wave"
              style={{ transformOrigin: "12px 12px" }}
              d="M-14 1q6-3.4 12 0t12 0 12 0 12 0v34h-48Z"
              fill="var(--brand)"
            />
          </g>
        </g>
        <path d={OUTLINE} fill={saved ? "var(--brand)" : "currentColor"} />
      </svg>
    </button>
  );
}
