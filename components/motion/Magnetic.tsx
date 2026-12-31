"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/cart-motion";

/** Leans its button towards the cursor; an element marked data-magnet-label leans further. */
export default function Magnetic({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  const lean = (x: number, y: number, settle: boolean) => {
    const el = ref.current;
    if (!el) return;
    const label = el.querySelector<HTMLElement>("[data-magnet-label]");
    const transition = settle ? "translate 620ms var(--ease-spring)" : "translate 120ms ease-out";
    el.style.transition = transition;
    el.style.translate = `${x * 0.22}px ${y * 0.3}px`;
    if (label) {
      label.style.transition = transition;
      label.style.translate = `${x * 0.12}px ${y * 0.16}px`;
    }
  };

  const onMove = (e: PointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const r = e.currentTarget.getBoundingClientRect();
    lean(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, false);
  };

  return (
    <span ref={ref} className={`inline-block ${className}`} onPointerMove={onMove} onPointerLeave={() => lean(0, 0, true)}>
      {children}
    </span>
  );
}
