"use client";

import { useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/cart-motion";

const amount = (text: string) => Number(text.replace(/[^\d.]/g, ""));

/** A price or quantity whose changed digits roll: up when it grows, down when it shrinks. */
export default function RollingNumber({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const before = useRef(children);

  useLayoutEffect(() => {
    const old = before.current;
    before.current = children;
    if (old === children || !ref.current || prefersReducedMotion()) return;
    const from = amount(children) > amount(old) ? "70%" : "-70%";
    const digits = [...ref.current.children];
    digits.forEach((digit, i) => {
      const place = digits.length - i;
      if (old[old.length - place] === children[i]) return;
      digit.animate([{ transform: `translateY(${from})`, opacity: 0, filter: "blur(4px)" }, { transform: "none", opacity: 1, filter: "none" }], {
        duration: 460,
        delay: place * 28,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "backwards",
      });
    });
  }, [children]);

  return (
    <>
      <span className="sr-only">{children}</span>
      <span ref={ref} aria-hidden="true" className="inline-block whitespace-nowrap">
        {[...children].map((char, i) => (
          <span key={children.length - i} className="inline-block">
            {char}
          </span>
        ))}
      </span>
    </>
  );
}
