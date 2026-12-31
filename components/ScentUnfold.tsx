"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { prefersReducedMotion } from "@/lib/cart-motion";

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
  size: number;
  swirl: number;
}

const LIFE = 2600;

/** A soft round dot in the canvas's own text colour, drawn once and reused for every puff. */
function makePuff(colour: string) {
  const dot = document.createElement("canvas");
  dot.width = dot.height = 64;
  const ctx = dot.getContext("2d")!;
  const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, colour);
  fade.addColorStop(0.4, `color-mix(in srgb, ${colour} 38%, transparent)`);
  fade.addColorStop(1, `color-mix(in srgb, ${colour} 0%, transparent)`);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  return dot;
}

/** Blows mist from the nozzle across the canvas (downwards when the layout is stacked). */
function spray(canvas: HTMLCanvasElement, from: DOMRect) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const box = canvas.getBoundingClientRect();
  canvas.width = box.width;
  canvas.height = box.height;
  const sprite = makePuff(getComputedStyle(canvas).color);
  const down = box.width < 768;
  const x0 = down ? from.left + from.width / 2 - box.left : from.right - box.left - 8;
  const y0 = down ? from.bottom - box.top - 8 : from.top + from.height * 0.36 - box.top;
  const reach = down ? box.height : box.width;
  const start = performance.now();
  const puffs: Puff[] = Array.from({ length: 460 }, () => {
    const spread = (Math.random() + Math.random() - 1) * 0.42;
    const speed = reach * (0.25 + Math.random() * 0.95);
    const [along, across] = [Math.cos(spread) * speed, Math.sin(spread) * speed];
    return {
      x: x0,
      y: y0,
      vx: down ? across : along,
      vy: down ? along : across,
      born: start + Math.random() * 520,
      life: LIFE * (0.5 + Math.random() * 0.5),
      size: 3 + Math.random() ** 2 * 26,
      swirl: Math.random() * 6.28,
    };
  });
  let raf = 0;
  let then = start;
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - then) / 1000);
    then = now;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of puffs) {
      const age = (now - p.born) / p.life;
      if (age >= 1) continue;
      alive = true;
      if (age < 0) continue;
      const drag = Math.exp(-dt * 1.7);
      p.vx = p.vx * drag + Math.cos(p.swirl + age * 7) * 26 * dt;
      p.vy = p.vy * drag + (Math.sin(p.swirl + age * 5) * 30 - 10) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const size = p.size * (1 + age * 8);
      ctx.globalAlpha = Math.min(1, age * 14) * (1 - age) ** 1.5 * 0.2;
      ctx.drawImage(sprite, p.x - size / 2, p.y - size / 2, size, size);
    }
    if (alive) raf = requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

/**
 * The notes of a perfume in the order you smell them. Spray, and the mist carries in the top notes, then
 * the heart, then the base. The words are always in the page; they are only hidden while waiting for the mist.
 */
export default function ScentUnfold({ title, notes }: { title: string; notes: { top: string[]; heart: string[]; base: string[] } }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const stop = useRef<() => void>(() => {});

  const press = () => {
    const root = rootRef.current;
    if (!root || !canvasRef.current || !buttonRef.current || prefersReducedMotion()) return;
    stop.current();
    root.dataset.state = "waiting";
    void root.offsetWidth; // restart the CSS animations
    root.dataset.state = "sprayed";
    stop.current = spray(canvasRef.current, buttonRef.current.getBoundingClientRect());
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion() || root.getBoundingClientRect().top < innerHeight) return;
    root.dataset.state = "waiting";
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        press();
      },
      { rootMargin: "0px 0px -35% 0px" }
    );
    seen.observe(root);
    return () => {
      seen.disconnect();
      stop.current();
      delete root.dataset.state;
    };
  }, []);

  const tiers = [
    { name: "Top notes", when: "The first 20 minutes", list: notes.top },
    { name: "Heart notes", when: "20 minutes to 3 hours", list: notes.heart },
    { name: "Base notes", when: "4 hours and on", list: notes.base },
  ];

  return (
    <div ref={rootRef} className="unfold relative">
      <h2 className="font-display text-3xl sm:text-4xl font-semibold text-ink leading-[1.08] tracking-[-0.025em] max-w-[24ch]">How {title} unfolds</h2>
      <div className="mt-8 grid gap-10 md:grid-cols-[auto_1fr_1fr_1fr] md:gap-12">
        <button ref={buttonRef} type="button" onClick={press} className="spray group relative z-10 w-28 h-28 rounded-full bg-ink text-canvas grid place-items-center cursor-pointer motion-reduce:hidden">
          <svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path className="spray-cap" d="M17 14h12v7H17zM29 17h3" />
            <path d="M20 21v4h6v-4M13 25h20a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V28a3 3 0 0 1 3-3z" />
          </svg>
          <span className="absolute bottom-[1.05rem] text-[13px] font-semibold">Spray</span>
        </button>
        {tiers.map((tier, t) => (
          <div key={tier.name} style={{ "--tier": t } as CSSProperties}>
            <h3 className="text-base font-semibold text-ink">{tier.name}</h3>
            <p className="text-[15px] text-muted">{tier.when}</p>
            {tier.list.length ? (
              <ul className="mt-4 font-display text-[1.55rem] sm:text-[1.75rem] font-medium leading-[1.22] tracking-[-0.02em] text-ink">
                {tier.list.map((note, i) => (
                  <li key={note} style={{ "--i": i } as CSSProperties}>
                    {note}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-[15px] text-muted">Not listed by the house</p>
            )}
          </div>
        ))}
      </div>
      <canvas ref={canvasRef} aria-hidden="true" className="absolute -inset-x-4 -inset-y-10 w-[calc(100%+2rem)] h-[calc(100%+5rem)] pointer-events-none mist" />
    </div>
  );
}
