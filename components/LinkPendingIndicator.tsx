"use client";

import { useLinkStatus } from "next/link";
import { Loader2 } from "@/components/icons";

export function LinkPendingSpinner({
  size = 14,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden={!pending}
      className={`fc-link-hint inline-flex items-center justify-center ${
        pending ? "is-pending" : "w-0 overflow-hidden"
      } ${className}`}
    >
      <Loader2 size={size} className="animate-spin shrink-0" />
    </span>
  );
}

export function CardLinkPendingPill() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden={!pending}
      className={`fc-link-hint absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-night/90 text-brand-light px-2.5 py-1 text-xs font-semibold shadow-md ${
        pending ? "is-pending" : ""
      }`}
    >
      <Loader2 size={11} className="animate-spin" />
      <span>Opening</span>
    </span>
  );
}
