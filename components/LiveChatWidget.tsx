"use client";

import { useState, useEffect, useRef, FormEvent, Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, Send, RotateCcw, Sparkles, MessageCircle } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { logAppEvent } from "@/lib/app-events";
import { apiUrl } from "@/lib/api";
import { searchStaticCatalog } from "@/lib/static-catalog";

const STORAGE_MESSAGES_KEY = "octopus_ayesha_chat_messages_v1";
const STORAGE_SESSION_KEY = "octopus_ayesha_chat_session_id";
const AYESHA_CHAT_PAGE_TITLE = "Ayesha Live Chat — Octopus Perfumes Concierge";
const AYESHA_CHAT_PAGE_PATH = "/ayesha-concierge-chat";
const AYESHA_CHAT_SCREEN_CLASS = "AyeshaLiveChat";

function createChatSessionId(): string {
  return `chat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const INITIAL_MESSAGE: ChatMessage = {
  id: "ayesha-welcome",
  role: "assistant",
  content:
    "Namaste! I'm Ayesha from the Octopus Perfumes Concierge Desk. Looking for a signature scent, active offers, delivery timelines, or help tracking an order? I'd love to assist you!",
};

const QUICK_PROMPTS = [
  "Suggest a long-lasting perfume",
  "Active offers & free gift",
  "Expected delivery timeline",
  "How do I track my order?",
];

function renderFormattedText(text: string) {
  const tokenRegex =
    /(\[[^\]]+\]\((?:https:\/\/buyoctopusperfume\.in(?:\/[a-zA-Z0-9\-._/?#=&%]*)?|\/[a-zA-Z0-9\-._/?#=&%]*)\)|`\/[a-zA-Z0-9\-._/?#=&%]+`|(?:support|hello|bulkorders)@buyoctopusperfume\.in|https:\/\/buyoctopusperfume\.in(?:\/[a-zA-Z0-9\-._/?#=&%]*)?|\/(?:products?|brands|collections|pages|track|journal|cart|checkout|bulk-orders|rasasi-hawas-discovery-set|french-avenue-eau-de-brun|harsh-beniwal)(?:\/[a-zA-Z0-9\-._/?#=&%]*)?)/g;

  const lines = text.split("\n");

  return lines.map((rawLine, lineIdx) => {
    const line = rawLine.replace(/^(\s*)[*-]\s+/, "$1• ");
    const parts = line.split(tokenRegex);
    return (
      <Fragment key={lineIdx}>
        {parts.map((part, idx) => {
          if (!part) return null;

          const mdMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
          if (mdMatch) {
            const label = mdMatch[1];
            const hrefRaw = mdMatch[2];
            const rel = hrefRaw.startsWith("https://buyoctopusperfume.in")
              ? hrefRaw.replace("https://buyoctopusperfume.in", "") || "/"
              : hrefRaw;
            return (
              <Link
                key={idx}
                href={rel}
                className="font-semibold text-brand-ink underline underline-offset-2 hover:text-[#7a5d3b]"
              >
                {label}
              </Link>
            );
          }

          if (part.startsWith("`/") && part.endsWith("`")) {
            const cleanPath = part.slice(1, -1);
            return (
              <Link
                key={idx}
                href={cleanPath}
                className="font-semibold text-brand-ink underline underline-offset-2 hover:text-[#7a5d3b]"
              >
                {cleanPath}
              </Link>
            );
          }

          if (
            part === "support@buyoctopusperfume.in" ||
            part === "hello@buyoctopusperfume.in" ||
            part === "bulkorders@buyoctopusperfume.in"
          ) {
            return (
              <a
                key={idx}
                href={`mailto:${part}`}
                className="font-semibold text-brand-ink underline underline-offset-2 hover:text-[#7a5d3b]"
              >
                {part}
              </a>
            );
          }

          if (part.startsWith("https://buyoctopusperfume.in")) {
            const rel = part.replace("https://buyoctopusperfume.in", "") || "/";
            return (
              <Link
                key={idx}
                href={rel}
                className="font-semibold text-brand-ink underline underline-offset-2 hover:text-[#7a5d3b]"
              >
                {part}
              </Link>
            );
          }

          if (part.startsWith("/")) {
            const cleanPath = part.replace(/[.,;:!?)]+$/, "");
            const trailing = part.slice(cleanPath.length);
            return (
              <Fragment key={idx}>
                <Link
                  href={cleanPath}
                  className="font-semibold text-brand-ink underline underline-offset-2 hover:text-[#7a5d3b]"
                >
                  {cleanPath}
                </Link>
                {trailing}
              </Fragment>
            );
          }

          // Render simple **bold** inline segments cleanly
          const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
          return (
            <Fragment key={idx}>
              {boldParts.map((bp, bIdx) =>
                bp.startsWith("**") && bp.endsWith("**") && bp.length > 4 ? (
                  <strong key={bIdx} className="font-semibold text-[#1F1D1B]">
                    {bp.slice(2, -2)}
                  </strong>
                ) : (
                  <Fragment key={bIdx}>{bp}</Fragment>
                )
              )}
            </Fragment>
          );
        })}
        {lineIdx < lines.length - 1 && <br />}
      </Fragment>
    );
  });
}

export default function LiveChatWidget() {
  const pathname = usePathname() || "";
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasUnreadHint, setHasUnreadHint] = useState(true);
  const [sessionId, setSessionId] = useState<string>("");
  const [hydrated, setHydrated] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const sendRef = useRef<(rawText: string, source?: "quick_prompt" | "composer" | "external") => Promise<void>>(async () => {});
  const lastSyncedUidRef = useRef<string | null>(null);
  const prevIsOpenRef = useRef(false);
  const openedAtRef = useRef<number>(0);
  const openSourceRef = useRef<string>("floating_button");

  const getChatAnalyticsContext = () => {
    const fromPath = pathname || "/";
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://buyoctopusperfume.in";
    return {
      page_title: AYESHA_CHAT_PAGE_TITLE,
      screen_name: AYESHA_CHAT_PAGE_TITLE,
      page_path: AYESHA_CHAT_PAGE_PATH,
      page_location: `${origin}${AYESHA_CHAT_PAGE_PATH}?from=${encodeURIComponent(fromPath)}`,
      from_path: fromPath,
      chat_session_id: sessionId || "guest",
    };
  };

  const trackAyeshaEvent = (eventName: string, extra?: Record<string, unknown>) => {
    if (typeof window === "undefined") return;
    logAppEvent(eventName, {
      ...getChatAnalyticsContext(),
      ...extra,
    });
  };

  // Hydrate saved chat session & messages from localStorage on mount
  useEffect(() => {
    try {
      let storedSid = window.localStorage.getItem(STORAGE_SESSION_KEY) || "";
      if (!storedSid) {
        storedSid = createChatSessionId();
        window.localStorage.setItem(STORAGE_SESSION_KEY, storedSid);
      }
      setSessionId(storedSid);

      const rawSaved = window.localStorage.getItem(STORAGE_MESSAGES_KEY);
      if (rawSaved) {
        const parsed = JSON.parse(rawSaved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validSaved: ChatMessage[] = parsed
            .filter(
              (m: unknown): m is ChatMessage =>
                Boolean(m) &&
                typeof m === "object" &&
                typeof (m as ChatMessage).content === "string" &&
                ((m as ChatMessage).role === "user" ||
                  (m as ChatMessage).role === "assistant")
            )
            .slice(-40);
          if (validSaved.length > 0) {
            setMessages([
              INITIAL_MESSAGE,
              ...validSaved.filter((m) => m.id !== INITIAL_MESSAGE.id),
            ]);
            setHasUnreadHint(false);
          }
        }
      }
    } catch {
      // Ignore storage access errors in restricted browsers
    } finally {
      setHydrated(true);
    }
  }, []);

  // Save conversation updates locally whenever messages change
  useEffect(() => {
    if (!hydrated) return;
    try {
      const toPersist = messages.filter(
        (m) =>
          m.id !== INITIAL_MESSAGE.id &&
          !m.id.startsWith("a-err-") &&
          !m.id.startsWith("a-net-")
      );
      if (toPersist.length > 0) {
        window.localStorage.setItem(
          STORAGE_MESSAGES_KEY,
          JSON.stringify(toPersist.slice(-40))
        );
      } else {
        window.localStorage.removeItem(STORAGE_MESSAGES_KEY);
      }
    } catch {
      // Ignore storage quota/access errors
    }
  }, [messages, hydrated]);

  // Sync guest chat to signed-in Firestore account OR restore latest account chat
  useEffect(() => {
    if (!hydrated) return;
    if (!user?.uid) {
      lastSyncedUidRef.current = null;
      return;
    }
    if (!sessionId) return;
    if (lastSyncedUidRef.current === user.uid) return;
    lastSyncedUidRef.current = user.uid;

    const currentTurns = messages.filter(
      (m) =>
        m.id !== INITIAL_MESSAGE.id &&
        !m.id.startsWith("a-err-") &&
        !m.id.startsWith("a-net-")
    );

    if (currentTurns.length > 0) {
      void fetch(apiUrl("/api/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          syncOnly: true,
          sessionId,
          userId: user.uid,
          userEmail: user.email || "",
          userName: user.displayName || "",
          messages: currentTurns.map((m) => ({ role: m.role, content: m.content })),
        }),
      }).catch(() => {});
      return;
    }

    void fetch(apiUrl(`/api/chat?userId=${encodeURIComponent(user.uid)}`))
      .then((res) => res.json())
      .then((data) => {
        if (
          data?.ok &&
          Array.isArray(data.messages) &&
          data.messages.length > 0
        ) {
          const restored: ChatMessage[] = data.messages.map(
            (m: { role?: string; content?: string }, i: number) => ({
              id: `restored-${i}-${Date.now()}`,
              role: m.role === "assistant" ? "assistant" : "user",
              content: String(m.content || ""),
            })
          );
          if (typeof data.sessionId === "string" && data.sessionId) {
            setSessionId(data.sessionId);
            try {
              window.localStorage.setItem(STORAGE_SESSION_KEY, data.sessionId);
            } catch {
              // ignore
            }
          }
          setMessages([INITIAL_MESSAGE, ...restored]);
          setHasUnreadHint(false);
        }
      })
      .catch(() => {});
  }, [user?.uid, user?.email, user?.displayName, hydrated, sessionId, messages]);

  // Close chatbox when clicking/tapping outside or pressing Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("[data-open-live-chat='true']")) return;
      if (containerRef.current && !containerRef.current.contains(target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside, { passive: true });
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.body.dataset.ayeshaOpen = isOpen ? "1" : "0";
    }
    const wasOpen = prevIsOpenRef.current;
    prevIsOpenRef.current = isOpen;

    if (!wasOpen && isOpen) {
      openedAtRef.current = Date.now();
      const ctx = getChatAnalyticsContext();
      const openSource = openSourceRef.current || "floating_button";

      // Emit virtual page_view & screen_view so GA4 populates "Page title and screen name" and "Page path and screen class"
      logAppEvent("page_view", {
        ...ctx,
        open_source: openSource,
        skip_meta_pageview: true,
      });
      logAppEvent("screen_view", {
        firebase_screen: AYESHA_CHAT_PAGE_TITLE,
        firebase_screen_class: AYESHA_CHAT_SCREEN_CLASS,
        ...ctx,
        open_source: openSource,
      });
      logAppEvent("ayesha_chat_opened", {
        ...ctx,
        open_source: openSource,
      });

      setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
    } else if (wasOpen && !isOpen) {
      const durationMs = openedAtRef.current > 0 ? Date.now() - openedAtRef.current : 0;
      openedAtRef.current = 0;
      logAppEvent("ayesha_chat_closed", {
        ...getChatAnalyticsContext(),
        duration_ms: durationMs,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    sendRef.current = sendMessageText;
  });

  useEffect(() => {
    const handleOpenEvent = (event: Event) => {
      const custom = event as CustomEvent<{ prompt?: string } | undefined>;
      openSourceRef.current = custom?.detail?.prompt
        ? "external_prompt_trigger"
        : "contact_page_button";
      setIsOpen(true);
      setHasUnreadHint(false);
      if (custom?.detail?.prompt) {
        void sendRef.current(custom.detail.prompt, "external");
      }
    };

    window.addEventListener("octopus:open-live-chat", handleOpenEvent);
    return () => {
      window.removeEventListener("octopus:open-live-chat", handleOpenEvent);
    };
  }, []);

  async function sendMessageText(
    rawText: string,
    inputSource: "quick_prompt" | "composer" | "external" = "composer"
  ) {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    let activeSessionId = sessionId;
    if (!activeSessionId) {
      activeSessionId = createChatSessionId();
      setSessionId(activeSessionId);
      try {
        window.localStorage.setItem(STORAGE_SESSION_KEY, activeSessionId);
      } catch {
        // ignore
      }
    }

    const userTurnCount =
      messages.filter((m) => m.role === "user").length + 1;

    trackAyeshaEvent("ayesha_chat_message_sent", {
      chat_session_id: activeSessionId,
      input_source: inputSource,
      message_length: trimmed.length,
      user_turn_count: userTurnCount,
      topic_preview: trimmed.slice(0, 60),
    });

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setIsLoading(true);

    try {
      const apiHistory = nextMessages
        .filter(
          (m) =>
            m.id !== INITIAL_MESSAGE.id &&
            !m.id.startsWith("a-err-") &&
            !m.id.startsWith("a-net-")
        )
        .map((m) => ({ role: m.role, content: m.content }));

      let catalogContext = "";
      try {
        const cleanedQuery = trimmed
          .replace(/[^a-zA-Z0-9\s]/g, " ")
          .replace(/\b(?:order|status|track|delivery|shipping|refund|return|exchange|hi|hello|price|cost|offer)\b/gi, " ")
          .trim();
        if (cleanedQuery.length >= 2) {
          const matched = await searchStaticCatalog(cleanedQuery, 6);
          if (matched.products.length > 0) {
            catalogContext =
              "MATCHING PRODUCTS FROM LIVE CATALOG:\n" +
              matched.products
                .map((p) => {
                  const mrp =
                    p.compareAtPrice && p.compareAtPrice > p.price
                      ? ` (MRP Rs. ${p.compareAtPrice.toLocaleString("en-IN")})`
                      : "";
                  return `- ${p.title} | Brand: ${p.brand} | ${p.concentrationShort || p.concentration} ${p.primarySize} | ${p.gender} | Rs. ${p.price.toLocaleString("en-IN")}${mrp} | ${p.available ? "In Stock / Orderable" : "Currently Unavailable"} | URL: /products/${p.handle}`;
                })
                .join("\n");
          }
        }
      } catch {
        // Non-fatal: continue chat without extra catalog matches
      }

      const res = await fetch(apiUrl("/api/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSessionId,
          userId: user?.uid || "",
          userEmail: user?.email || "",
          userName: user?.displayName || "",
          messages: apiHistory,
          catalogContext,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-err-${Date.now()}`,
            role: "assistant",
            content:
              data?.error ||
              "I'm sorry, I couldn't connect right now. Please reach our concierge desk via /pages/contact or support@buyoctopusperfume.in.",
          },
        ]);
        return;
      }

      trackAyeshaEvent("ayesha_chat_reply_received", {
        chat_session_id: activeSessionId,
        reply_length: String(data.reply).length,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: String(data.reply),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-net-${Date.now()}`,
          role: "assistant",
          content:
            "It looks like there was a quick connection hiccup. Could you try sending that again, or email us at support@buyoctopusperfume.in?",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendMessageText(input);
  }

  function handleReset() {
    if (isLoading) return;
    trackAyeshaEvent("ayesha_chat_reset", {
      message_count: messages.length,
    });
    const freshSid = createChatSessionId();
    setSessionId(freshSid);
    setMessages([INITIAL_MESSAGE]);
    try {
      window.localStorage.setItem(STORAGE_SESSION_KEY, freshSid);
      window.localStorage.removeItem(STORAGE_MESSAGES_KEY);
    } catch {
      // ignore
    }
  }

  const hasCheckoutStickyBar = pathname.startsWith("/checkout");
  const hasProductStickyBar =
    // Pages stamped after the build report the template's path until the next navigation
    pathname.startsWith("/product-shell") ||
    pathname.startsWith("/product/") ||
    pathname.startsWith("/products/") ||
    pathname.startsWith("/harsh-beniwal/octopus/perfumes/") ||
    pathname.startsWith("/rasasi-hawas-discovery-set") ||
    pathname.startsWith("/french-avenue-eau-de-brun");

  const positionClass = isOpen
    ? "bottom-4 right-4 sm:bottom-6 sm:right-6"
    : hasCheckoutStickyBar
    ? "bottom-[calc(6.75rem+env(safe-area-inset-bottom,0px))] right-3 lg:bottom-6 lg:right-6"
    : hasProductStickyBar
    ? // On wide screens the buy box is on the right, so the button moves out of its way
      "bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] right-3 lg:bottom-6 lg:right-auto lg:left-6"
    : "bottom-4 right-4 sm:bottom-6 sm:right-6";

  return (
    <div ref={containerRef} className={`theme-light !bg-transparent fixed z-[90] ${positionClass}`}>
      {isOpen ? (
        <div
          role="dialog"
          aria-label="Live Chat with Ayesha"
          className="flex flex-col w-[calc(100vw-2rem)] sm:w-[390px] h-[540px] max-h-[82vh] rounded-[18px] border border-[#DED9D0] bg-white shadow-2xl overflow-hidden"
        >
          {/* Concierge Header */}
          <div className="bg-[#1F1D1B] text-white px-4 py-3.5 flex items-center justify-between border-b border-[#35312D]">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <img
                  src="/images/ayesha-120.webp"
                  alt="Ayesha"
                  width={42}
                  height={42}
                  className="h-10 w-10 rounded-full object-cover border border-brand"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#1F1D1B]"
                />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-sans text-sm font-bold text-white">
                    Ayesha
                  </span>
                  <span className="rounded-full bg-brand-ink/25 border border-brand/40 px-2 py-0.5 text-xs font-semibold text-[#E6C999]">
                    Live Care
                  </span>
                </div>
                <p className="text-xs text-[#B5B0A8] mb-0">
                  Senior Client Concierge · Octopus Perfumes
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Start new conversation"
                aria-label="Start new conversation"
                className="p-2 rounded-lg text-[#B5B0A8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close live chat"
                className="p-2 rounded-lg text-[#B5B0A8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto bg-[#FAF9F6] px-4 py-4 space-y-4"
          >
            {messages.map((msg) =>
              msg.role === "assistant" ? (
                <div key={msg.id} className="flex items-start gap-2.5 max-w-[92%]">
                  <img
                    src="/images/ayesha-120.webp"
                    alt="Ayesha"
                    width={28}
                    height={28}
                    className="h-7 w-7 rounded-full object-cover border border-[#DED9D0] shrink-0 mt-0.5"
                  />
                  <div className="rounded-2xl rounded-tl-sm bg-white border border-line px-3.5 py-2.5 text-[13px] leading-relaxed text-[#2D2A26] shadow-xs">
                    {renderFormattedText(msg.content)}
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#222222] px-3.5 py-2.5 text-[13px] leading-relaxed text-white shadow-xs">
                    {msg.content}
                  </div>
                </div>
              )
            )}

            {isLoading && (
              <div className="flex items-start gap-2.5">
                <img
                  src="/images/ayesha-120.webp"
                  alt="Ayesha"
                  width={28}
                  height={28}
                  className="h-7 w-7 rounded-full object-cover border border-[#DED9D0] shrink-0 mt-0.5"
                />
                <div className="rounded-2xl rounded-tl-sm bg-white border border-line px-4 py-3 text-xs text-muted flex items-center gap-1.5 shadow-xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-ink animate-bounce [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-ink animate-bounce [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-ink animate-bounce" />
                  <span className="ml-1 text-xs font-medium">Ayesha is typing</span>
                </div>
              </div>
            )}

            {/* Starter Quick Questions when first opened */}
            {messages.length === 1 && !isLoading && (
              <div className="pt-1 space-y-2">
                <p className="text-xs font-semibold text-[#8B857C] px-1">
                  Quick Topics
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessageText(q, "quick_prompt")}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFD8CE] bg-white px-3 py-1.5 text-xs font-medium text-[#3A3631] hover:border-brand hover:text-brand-ink transition-colors cursor-pointer text-left"
                    >
                      <Sparkles size={11} className="text-brand-ink shrink-0" />
                      <span>{q}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-line bg-white px-3 py-3 flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Ayesha anything..."
              disabled={isLoading}
              className="flex-1 rounded-xl border border-[#DCDCDC] bg-[#FAFAFA] px-3.5 py-2.5 text-[13px] text-[#222222] placeholder:text-[#8E8E8E] focus:border-brand focus:bg-white focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#222222] text-white hover:bg-brand-ink disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Send size={16} />
            </button>
          </form>

          <div className="bg-surface px-3 py-1.5 text-center border-t border-[#ECE9E2]">
            <p className="text-xs text-[#7D7870] mb-0">
              Octopus Perfumes Concierge ·{" "}
              <Link href="/pages/contact" className="underline text-brand-ink font-medium">
                Email / Form Support
              </Link>
            </p>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            openSourceRef.current = "floating_button";
            setHasUnreadHint(false);
            setIsOpen(true);
          }}
          aria-label="Open Live Chat with Ayesha"
          className="group flex items-center gap-2.5 sm:gap-3 rounded-full bg-[#1F1D1B] pl-1.5 pr-3 py-1.5 sm:pl-2 sm:pr-4 sm:py-2 text-white shadow-xl border border-[#3B3630] hover:border-brand hover:bg-[#2A2622] transition-all cursor-pointer"
        >
          <div className="relative shrink-0">
            <img
              src="/images/ayesha-120.webp"
              alt="Ayesha Live Support"
              width={40}
              height={40}
              className="h-8 w-8 sm:h-10 sm:w-10 rounded-full object-cover border border-brand"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#1F1D1B]"
            />
            {hasUnreadHint && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -left-0.5 h-2.5 w-2.5 rounded-full bg-brand-ink animate-ping"
              />
            )}
          </div>
          <div className="text-left leading-tight">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <span>Live Chat</span>
              <MessageCircle size={12} className="text-[#E6C999]" />
            </div>
            <span className="text-xs text-[#CFC9BF] group-hover:text-white transition-colors">
              Ask Ayesha
            </span>
          </div>
        </button>
      )}
    </div>
  );
}
