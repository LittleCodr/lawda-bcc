"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const HOLD_MS = 650;

/**
 * Confirms only after a press-and-hold; letting go early drains the ring back.
 * Assistive tech that sends a click without a pointer or key press confirms at once.
 */
export default function HoldButton({
  onConfirm,
  label,
  children,
  className = "",
}: {
  onConfirm: () => void;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressed = useRef(false);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (hintTimer.current) clearTimeout(hintTimer.current);
  }, []);

  const start = () => {
    if (timer.current) return;
    pressed.current = true;
    setHint(false);
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onConfirm();
    }, HOLD_MS);
  };
  const stop = (showHint: boolean) => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
    if (!showHint) return;
    setHint(true);
    if (hintTimer.current) clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHint(false), 1600);
  };

  return (
    <button
      type="button"
      aria-label={`${label} (press and hold)`}
      data-holding={holding}
      style={{ "--hold-ms": `${HOLD_MS}ms` } as CSSProperties}
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={() => stop(true)}
      onPointerLeave={() => {
        stop(false);
        pressed.current = false;
      }}
      onPointerCancel={() => {
        stop(false);
        pressed.current = false;
      }}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) start();
      }}
      onKeyUp={() => stop(true)}
      onBlur={() => stop(false)}
      onClick={() => {
        if (!pressed.current) onConfirm();
        pressed.current = false;
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={`hold inline-flex items-center justify-center w-9 h-9 -m-2 rounded-full cursor-pointer ${className}`}
    >
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="18" cy="18" r="16" pathLength={1} fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      {children}
      {hint && (
        <span
          role="status"
          className="absolute right-full mr-1 whitespace-nowrap rounded-md bg-night text-white text-xs font-medium px-2 py-1"
        >
          Hold to remove
        </span>
      )}
    </button>
  );
}
