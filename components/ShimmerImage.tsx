"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

interface ShimmerImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  wrapperClassName?: string;
  showSpinner?: boolean;
  fallbackSrc?: string;
  priority?: boolean;
}

export default function ShimmerImage({
  src,
  alt = "",
  className = "",
  wrapperClassName = "",
  showSpinner = false,
  fallbackSrc = "/placeholder.svg",
  priority = false,
  onLoad,
  onError,
  ...rest
}: ShimmerImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const srcStr = typeof src === "string" ? src : "";
  const effectiveSrc = failedSrc === srcStr && fallbackSrc ? fallbackSrc : srcStr || fallbackSrc;
  const isLoaded = loadedSrc === effectiveSrc;

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      const raf = requestAnimationFrame(() => {
        setLoadedSrc(effectiveSrc);
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [effectiveSrc]);

  return (
    <span className={`relative block w-full h-full overflow-hidden ${wrapperClassName}`}>
      {!isLoaded && !priority && (
        <span
          aria-hidden="true"
          className="absolute inset-0 fc-shimmer-sweep flex items-center justify-center z-0"
        >
          {showSpinner && (
            <Loader2 size={22} className="text-[#9A7953] animate-spin relative z-10" />
          )}
        </span>
      )}
      <img
        ref={imgRef}
        src={effectiveSrc}
        alt={alt}
        loading={rest.loading || (priority ? "eager" : undefined)}
        fetchPriority={rest.fetchPriority || (priority ? "high" : undefined)}
        onLoad={(e) => {
          setLoadedSrc(effectiveSrc);
          onLoad?.(e);
        }}
        onError={(e) => {
          if (failedSrc !== srcStr && fallbackSrc && effectiveSrc !== fallbackSrc) {
            setFailedSrc(srcStr);
          } else {
            setLoadedSrc(effectiveSrc);
          }
          onError?.(e);
        }}
        className={`${className} transition-opacity duration-300 ${
          isLoaded || priority ? "opacity-100" : "opacity-0"
        }`}
        {...rest}
      />
    </span>
  );
}
