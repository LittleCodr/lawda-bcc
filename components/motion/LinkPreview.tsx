"use client";

import Link from "@/components/HoverLink";
import { useRef, useState, type FocusEvent, type PointerEvent } from "react";

export interface PreviewLink {
  href: string;
  label: string;
  meta?: string;
  image: string;
}

/** Links that show where they lead: the picture follows the cursor, or sits by the link on keyboard focus. */
export default function LinkPreview({ links, className, itemClassName }: { links: PreviewLink[]; className?: string; itemClassName?: string }) {
  const [active, setActive] = useState<number | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const lastX = useRef(0);

  const place = (x: number, y: number, lean = 0) => {
    const card = cardRef.current;
    if (!card) return;
    const left = Math.min(Math.max(x + 24, 12), window.innerWidth - 212);
    const top = Math.min(Math.max(y - 100, 88), window.innerHeight - 220);
    card.style.translate = `${left}px ${top}px`;
    card.style.rotate = `${lean}deg`;
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    place(e.clientX, e.clientY, Math.max(-9, Math.min(9, (e.clientX - lastX.current) * 0.7)));
    lastX.current = e.clientX;
  };
  const onFocus = (e: FocusEvent<HTMLElement>, i: number) => {
    if (!e.currentTarget.matches(":focus-visible")) return;
    const r = e.currentTarget.getBoundingClientRect();
    place(r.right, r.top + r.height / 2);
    setActive(i);
  };

  return (
    <div onPointerMove={onMove} onPointerLeave={() => setActive(null)}>
      <ul className={className}>
        {links.map((link, i) => (
          <li key={link.href}>
            <Link
              href={link.href}
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
              onFocus={(e) => onFocus(e, i)}
              onBlur={() => setActive(null)}
              className={itemClassName}
            >
              {link.label}
              {link.meta && <span className="ml-2 text-[13px] font-normal tracking-normal text-muted tabular-nums">{link.meta}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <div
        ref={cardRef}
        aria-hidden="true"
        className={`plate pointer-events-none fixed left-0 top-0 z-50 w-[200px] h-[200px] rounded-[16px] border border-line overflow-hidden shadow-luxury-hover transition-[opacity,rotate,translate] duration-200 ease-out motion-reduce:transition-none ${
          active === null ? "opacity-0" : "opacity-100"
        }`}
      >
        {active !== null && <img key={active} src={links[active].image} alt="" className="sweep-in w-full h-full object-contain p-3" />}
      </div>
    </div>
  );
}
