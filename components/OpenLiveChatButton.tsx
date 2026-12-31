"use client";

import { MessageCircle } from "@/components/icons";

export function openLiveChat(initialPrompt?: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("octopus:open-live-chat", {
      detail: initialPrompt ? { prompt: initialPrompt } : undefined,
    })
  );
}

export default function OpenLiveChatButton({
  label = "Start Live Chat with Ayesha",
  className = "",
  prompt,
}: {
  label?: string;
  className?: string;
  prompt?: string;
}) {
  return (
    <button
      type="button"
      data-open-live-chat="true"
      onClick={() => openLiveChat(prompt)}
      className={
        className ||
        "inline-flex items-center justify-center gap-2 rounded-xl bg-night px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-ink transition-colors cursor-pointer"
      }
    >
      <MessageCircle size={16} />
      <span>{label}</span>
    </button>
  );
}
