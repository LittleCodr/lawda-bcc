"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export interface GlideTab {
  id: string;
  label: string;
  href: string;
  linkLabel: string;
  panel: ReactNode;
}

/** Tabs with one pill that stretches towards the new tab. Every panel is in the HTML, so all products stay crawlable. */
export default function GlideTabs({ tabs, label }: { tabs: GlideTab[]; label: string }) {
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const pill = pillRef.current;
    if (!list || !pill) return;
    const place = () => {
      const tab = list.querySelectorAll<HTMLElement>('[role="tab"]')[active];
      if (!tab) return;
      pill.style.setProperty("--l", `${tab.offsetLeft}px`);
      pill.style.setProperty("--r", `${list.clientWidth - tab.offsetLeft - tab.offsetWidth}px`);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(list);
    return () => ro.disconnect();
  }, [active]);

  const select = (next: number, focus = false) => {
    if (pillRef.current) pillRef.current.dataset.dir = next > active ? "right" : "left";
    setActive(next);
    const tab = listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next];
    if (focus) tab?.focus({ preventScroll: true });
    const list = listRef.current;
    if (tab && list) list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const move = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (move === undefined) return;
    e.preventDefault();
    select((move + tabs.length) % tabs.length, true);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 mb-6">
        <div
          ref={listRef}
          role="tablist"
          aria-label={label}
          onKeyDown={onKeyDown}
          className="relative flex max-w-full overflow-x-auto no-scrollbar rounded-full bg-surface border border-line p-1"
        >
          <span ref={pillRef} className="glide-pill" aria-hidden="true" />
          {tabs.map((tab, i) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={i === active}
              aria-controls={`panel-${tab.id}`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => select(i)}
              className={`relative shrink-0 min-h-10 px-4 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-colors duration-200 ${
                i === active ? "text-canvas" : "text-body hover:text-brand-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <Link
          href={tabs[active].href}
          className="text-[13px] font-semibold text-ink hover:text-brand-ink underline underline-offset-4 decoration-line-strong"
        >
          {tabs[active].linkLabel}
        </Link>
      </div>
      {tabs.map((tab, i) => (
        <div key={tab.id} role="tabpanel" id={`panel-${tab.id}`} aria-labelledby={`tab-${tab.id}`} hidden={i !== active}>
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
