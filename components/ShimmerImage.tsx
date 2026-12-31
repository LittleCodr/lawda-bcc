"use client";

import { useEffect, useRef, useState } from "react";
import { photoSrcSet } from "@/lib/photo-sizes";

interface ShimmerImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  wrapperClassName?: string;
  fallbackSrc?: string;
  priority?: boolean;
  /** Widths to offer when the photo host can resize. Pair with `sizes`. */
  widths?: number[];
}

const CARD_WIDTHS = [240, 360, 540];
const CARD_SIZES = "(min-width: 1280px) 230px, (min-width: 640px) 28vw, 44vw";

/**
 * The photo is visible in the server HTML. Only when it is still downloading after hydration
 * does the shimmer take over, and the same band then uncovers the finished photo.
 */
export default function ShimmerImage({
  src,
  alt = "",
  className = "",
  wrapperClassName = "",
  fallbackSrc = "/placeholder.svg",
  priority = false,
  widths = CARD_WIDTHS,
  sizes = CARD_SIZES,
  onLoad,
  onError,
  ...rest
}: ShimmerImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [phase, setPhase] = useState<"ready" | "loading" | "reveal">("ready");
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [unsizedSrc, setUnsizedSrc] = useState<string | null>(null);

  const srcStr = typeof src === "string" ? src : "";
  const effectiveSrc = failedSrc === srcStr && fallbackSrc ? fallbackSrc : srcStr || fallbackSrc;
  const srcSet = unsizedSrc === srcStr ? undefined : photoSrcSet(effectiveSrc, widths);

  useEffect(() => {
    const img = imgRef.current;
    if (priority || !img || img.complete) return;
    const raf = requestAnimationFrame(() => {
      if (!img.complete) setPhase("loading");
    });
    return () => cancelAnimationFrame(raf);
  }, [effectiveSrc, priority]);

  return (
    <span className={`relative block w-full h-full overflow-hidden ${wrapperClassName}`}>
      {phase === "loading" && <span aria-hidden="true" className="absolute inset-0 fc-shimmer-sweep" />}
      <img
        ref={imgRef}
        sizes={srcSet ? sizes : undefined}
        srcSet={srcSet}
        src={effectiveSrc}
        alt={alt}
        loading={rest.loading || (priority ? "eager" : undefined)}
        fetchPriority={rest.fetchPriority || (priority ? "high" : undefined)}
        decoding="async"
        data-phase={phase}
        onLoad={(e) => {
          setPhase((p) => (p === "loading" ? "reveal" : p));
          onLoad?.(e);
        }}
        onError={(e) => {
          // A missing small copy falls back to the original before giving up
          if (srcSet) setUnsizedSrc(srcStr);
          else if (failedSrc !== srcStr && fallbackSrc && effectiveSrc !== fallbackSrc) setFailedSrc(srcStr);
          else setPhase("ready");
          onError?.(e);
        }}
        className={`sk-img ${className}`}
        {...rest}
      />
    </span>
  );
}
