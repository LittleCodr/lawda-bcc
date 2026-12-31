"use client";

import NextLink from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * A Next link that fetches the next page when someone points at it, touches it or tabs to it.
 * The default fetches every link on screen, which is over a hundred requests on a product grid.
 */
export default function HoverLink({ onPointerEnter, onTouchStart, onFocus, ...props }: ComponentProps<typeof NextLink>) {
  const [wanted, setWanted] = useState(false);
  return (
    <NextLink
      {...props}
      prefetch={wanted ? null : false}
      onPointerEnter={(e) => {
        setWanted(true);
        onPointerEnter?.(e);
      }}
      onTouchStart={(e) => {
        setWanted(true);
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        setWanted(true);
        onFocus?.(e);
      }}
    />
  );
}
