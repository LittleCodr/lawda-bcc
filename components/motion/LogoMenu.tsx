"use client";

import Link from "@/components/HoverLink";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronDown } from "lucide-react";

export interface LogoMenuLink {
  label: string;
  href: string;
}

/** A small menu that opens out of the logo, from the exact point that was pressed. */
export default function LogoMenu({ links }: { links: LogoMenuLink[] }) {
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => !rootRef.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="hidden sm:block relative"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget && setOpen(false)}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="logo-menu"
        aria-label="Guides, offers and help"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          // Keyboard presses report 0,0, so grow from the button's centre
          setOrigin({ x: (e.clientX || r.left + r.width / 2) - r.left, y: (e.clientY || r.bottom) - r.bottom - 8 });
          setOpen((o) => !o);
        }}
        className="w-9 h-9 inline-flex items-center justify-center rounded-full border border-line text-ink hover:bg-surface cursor-pointer"
      >
        <ChevronDown size={16} strokeWidth={2.25} className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul
          id="logo-menu"
          style={{ "--ox": `${origin.x}px`, "--oy": `${origin.y}px` } as CSSProperties}
          className="origin-menu absolute left-0 top-[calc(100%+8px)] z-50 w-72 bg-canvas rounded-[18px] border border-line shadow-luxury-hover p-2"
        >
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={() => setOpen(false)}
                className="block rounded-[10px] px-3 py-2.5 text-[15px] font-medium text-ink hover:bg-surface hover:text-brand-ink"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
