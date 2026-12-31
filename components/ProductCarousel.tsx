"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import type { ProductSummary } from "@/lib/catalog";
import ProductCard from "@/components/ProductCard";
import Rise from "@/components/motion/Rise";

interface ProductCarouselProps {
  title: string;
  /** Drops the section frame and heading when a parent (tabs) already provides them */
  bare?: boolean;
  viewAllHref?: string;
  viewAllLabel?: string;
  products: ProductSummary[];
  priorityFirst?: boolean;
}

export default function ProductCarousel({
  title,
  bare = false,
  viewAllHref,
  viewAllLabel = "View All",
  products,
  priorityFirst = false,
}: ProductCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(products.length > 4);
  const [announcement, setAnnouncement] = useState("");

  const lastScroll = useRef({ x: 0, t: 0 });
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cards swing with how fast the row is actually moving, then settle
  const swing = () => {
    const el = trackRef.current;
    if (!el) return;
    const now = performance.now();
    const { x, t } = lastScroll.current;
    const dt = now - t;
    lastScroll.current = { x: el.scrollLeft, t: now };
    if (dt > 0 && dt < 120) {
      const tilt = Math.max(-5, Math.min(5, ((el.scrollLeft - x) / dt) * 2.2));
      el.dataset.swinging = "true";
      el.style.setProperty("--tilt", `${tilt.toFixed(2)}deg`);
    }
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      el.dataset.swinging = "false";
      el.style.setProperty("--tilt", "0deg");
    }, 70);
  };

  const updateScrollState = () => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(maxScroll - el.scrollLeft > 4);
  };

  useEffect(() => {
    updateScrollState();
    const el = trackRef.current;
    if (!el) return;
    // Also fires when a hidden tab panel becomes visible
    const ro = new ResizeObserver(updateScrollState);
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (settleTimer.current) clearTimeout(settleTimer.current);
    };
  }, [products.length]);

  const scrollByTrack = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.82));
    el.scrollBy({ left: direction * step });
    setAnnouncement(
      direction > 0 ? `Scrolled forward in ${title}` : `Scrolled back in ${title}`
    );
  };

  if (products.length === 0) return null;

  const arrows = (
    <div className="hidden sm:flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => scrollByTrack(-1)}
        disabled={!canPrev}
        aria-label={`Previous ${title}`}
        className="w-10 h-10 rounded-full border border-line-strong bg-canvas hover:bg-surface hover:border-ink disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center text-ink transition-colors touch-manipulation cursor-pointer"
      >
        <ArrowLeft size={15} />
      </button>
      <button
        type="button"
        onClick={() => scrollByTrack(1)}
        disabled={!canNext}
        aria-label={`Next ${title}`}
        className="w-10 h-10 rounded-full border border-line-strong bg-canvas hover:bg-surface hover:border-ink disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center text-ink transition-colors touch-manipulation cursor-pointer"
      >
        <ArrowRight size={15} />
      </button>
    </div>
  );

  return (
    <section
      aria-label={title}
      className={bare ? "" : "py-10 sm:py-14"}
    >
      <div className={bare ? "" : "max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8"}>
        {/* Section Heading & Controls */}
        <div className={bare ? "hidden" : "flex items-end justify-between gap-4 mb-6 sm:mb-7"}>
          <div>
            <h2 className="font-display text-[26px] sm:text-[32px] font-semibold text-ink leading-[1.1] tracking-[-0.02em]">
              {title && <Rise>{title}</Rise>}
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {viewAllHref && (
              <Link
                href={viewAllHref}
                className="text-xs sm:text-[13px] font-semibold text-ink hover:text-brand-ink underline underline-offset-4 decoration-line-strong hover:decoration-brand transition-colors whitespace-nowrap"
              >
                {viewAllLabel}
              </Link>
            )}

            {arrows}
          </div>
        </div>

        {/* Native Scroll-Snap Carousel Track */}
        <div
          ref={trackRef}
          data-prev={canPrev}
          data-next={canNext}
          onScroll={() => {
            updateScrollState();
            swing();
          }}
          tabIndex={0}
          aria-roledescription="carousel"
          className="carousel-track fade-track no-scrollbar flex gap-3.5 sm:gap-5 pt-1 pb-5 -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          {products.map((product, idx) => (
            <div
              key={product.id}
              className="tilt-item snap-start shrink-0 w-[62%] min-[480px]:w-[46%] sm:w-[31%] lg:w-[23.2%] xl:w-[19%]"
            >
              <ProductCard
                product={product}
                index={idx}
                priority={priorityFirst && idx < 4}
              />
            </div>
          ))}
        </div>

        {bare && <div className="flex justify-end">{arrows}</div>}

        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
      </div>
    </section>
  );
}

