"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Rise from "@/components/motion/Rise";
import { prefersReducedMotion } from "@/lib/cart-motion";
import { formatPriceINR } from "@/lib/catalog-types";
import type { DialBottle } from "@/lib/hero-bottles";
import { getCanonicalProductPath } from "@/lib/seo";

/** Sky top, sky at the horizon, dunes, ground: one row per stop, 7 am to 11 pm */
const HOURS = [
  ["#8fa6dc", "#ffc7a1", "#b4584f", "#8a3b34"],
  ["#79bfe8", "#ffe2bd", "#c98256", "#95472d"],
  ["#4fb0e6", "#dcf0f4", "#d2925a", "#994d2e"],
  ["#45a4e2", "#e6f3f2", "#d29a5e", "#994d2e"],
  ["#62aedd", "#fdebc6", "#d0904f", "#964a2a"],
  ["#f0a24e", "#ffdb92", "#c5662c", "#8b3a1d"],
  ["#4b1e55", "#ff6d42", "#7c2236", "#591a2b"],
  ["#0f1946", "#5c4189", "#262257", "#1a1a44"],
  ["#050a20", "#1d2d61", "#131b45", "#0a102e"],
];
const NAMES = ["--sky-high", "--sky-low", "--dune", "--ground"];
/** Where the sun goes down and the moon comes up, counted in stops */
const DUSK = 6.35;

const hourLabel = (i: number) => {
  const h = 7 + i * 2;
  return h < 12 ? `${h} am` : `${h - 12} pm`;
};
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The stop closest to the visitor's own clock. Small hours count as late night. */
function stopForNow(last: number) {
  const hour = new Date().getHours() + new Date().getMinutes() / 60;
  return hour < 5 ? last : clamp(Math.round((hour - 7) / 2), 0, last);
}

/**
 * Nine bottles standing in the sand under one sun. Drag it across the day and every shadow swings round,
 * cast from the outline of its own photo; the bottle under the light is the one described below.
 */
export default function SunDial({ bottles }: { bottles: DialBottle[] }) {
  const last = bottles.length - 1;
  const [on, setOn] = useState(0);
  const rootRef = useRef<HTMLElement>(null);
  const goTo = useRef<(stop: number, glide?: boolean) => void>(() => {});

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const light = root.querySelector<HTMLElement>("[data-light]")!;
    const label = light.firstElementChild!;
    const stars = root.querySelector<HTMLElement>("[data-stars]")!;
    const glow = root.querySelector<HTMLElement>("[data-glow]")!;
    const [track, hint] = root.querySelectorAll<SVGPathElement>("[data-arc] path");
    const range = root.querySelector<HTMLInputElement>("input")!;
    const stands = [...root.querySelectorAll<HTMLElement>("[data-stand]")];
    const shadows = [...root.querySelectorAll<HTMLElement>(".dial-shadow")];
    const still = prefersReducedMotion();
    let [W, H, margin, slot, horizon, high, tall] = [0, 0, 0, 0, 0, 0, 0];
    let at = 0;
    let goal = 0;
    let pace = 1;
    let raf = 0;
    let then = 0;
    let current = -1;
    let touched = false;

    const x = (t: number) => margin + (t / last) * (W - 2 * margin);
    const height = (t: number) => (t < DUSK ? high * Math.sin((Math.PI * (t + 0.5)) / (DUSK + 0.5)) - 12 : high * 0.72 * Math.sin((((t - DUSK) / (last - DUSK)) * Math.PI) / 2.1) - 12);

    const paint = () => {
      const X = x(at);
      const up = height(at);
      const night = clamp((at - 5.6) / 1.2, 0, 1);
      light.style.transform = `translate3d(${X}px, ${horizon - up}px, 0)`;
      light.toggleAttribute("data-moon", at > DUSK);
      const hour = 7 + at * 2;
      const half = Math.floor(hour * 2) / 2;
      const twelve = Math.floor(half) % 12 || 12;
      label.textContent = `${twelve}${half % 1 ? ":30" : ""} ${half >= 12 ? "pm" : "am"}`;
      stars.style.opacity = String(night);
      glow.style.transform = `translate3d(${X}px, 0, 0)`;

      const i = clamp(Math.floor(at), 0, last - 1);
      const mix = clamp(at - i, 0, 1) * 100;
      NAMES.forEach((name, k) => root.style.setProperty(name, `color-mix(in oklab, ${HOURS[i][k]}, ${HOURS[i + 1][k]} ${mix.toFixed(1)}%)`));
      root.style.setProperty("--dim", (0.94 - night * 0.42).toFixed(2));
      root.toggleAttribute("data-night", at > 5.55);

      // Shadows fade as the light touches the sand, and moonlight is weaker
      const strength = clamp(up / 40, 0, 1) * (at > DUSK ? 0.55 : 0.68);
      // The light's height above the camera's eye line. It has to clear the tallest bottle or a shadow would never end
      const sun = tall * 1.22 * (1.28 + 1.2 * clamp(up / high, 0, 1));
      const eye = tall * 0.6;
      stands.forEach((stand, n) => {
        const d = n - at;
        const near = Math.exp(-d * d * 1.8);
        const left = X + (slot ? d * slot : x(n) - X) + d * Math.exp(0.5 - d * d) * (slot ? 14 : 34);
        const size = 0.84 + near * 0.38;
        const shadow = shadows[n];
        const drop = near * 10;
        stand.style.transform = `translate3d(${left}px, ${drop}px, 0)`;
        stand.style.zIndex = String(Math.round(near * 10));
        (stand.firstElementChild as HTMLElement).style.transform = `scale(${size})`;
        // Where the line from the light over each point of the bottle meets the ground: shadows run away from
        // the spot under the light, and widen and stretch as they come closer
        const k = size / sun;
        shadow.style.transform = `matrix3d(${size},0,0,0, ${X * k},${-eye * k},0,${k}, 0,0,1,0, ${left},${drop},0,1)`;
        shadow.style.opacity = String(strength);
      });

      const nearest = clamp(Math.round(at), 0, last);
      if (nearest !== current) {
        setOn((current = nearest));
        range.value = String(nearest);
        range.setAttribute("aria-valuetext", `${hourLabel(nearest)}, ${bottles[nearest].name}`);
      }
    };

    const tick = (now: number) => {
      const gap = Math.min(50, now - then);
      then = now;
      const step = (goal - at) * (1 - Math.exp((-gap * pace) / 200));
      at += clamp(step, -gap * 0.0038 * pace, gap * 0.0038 * pace);
      if (Math.abs(goal - at) < 0.001) at = goal;
      paint();
      raf = at === goal ? 0 : requestAnimationFrame(tick);
    };
    goTo.current = (stop, glide = true) => {
      goal = clamp(stop, -0.45, last);
      pace = glide ? 1 : 6;
      if (still || !W) {
        at = goal;
        return paint();
      }
      if (!raf) {
        then = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    const measure = () => {
      W = root.clientWidth;
      H = root.clientHeight;
      const roomy = W >= 1024;
      margin = roomy ? Math.max(104, (W - 1376) / 2 + 72) : 64;
      slot = roomy ? 0 : W < 640 ? 124 : 150;
      horizon = Math.round(H * (roomy ? 0.55 : 0.46));
      high = horizon - (roomy ? 178 : 176);
      root.style.setProperty("--horizon", `${horizon}px`);
      root.style.setProperty("--base", `${horizon + H * 0.075}px`);
      tall = Math.round(H * (roomy ? 0.28 : 0.23));
      root.style.setProperty("--bottle", `${tall}px`);
      const arc = Array.from({ length: 33 }, (_, i) => (i / 32) * DUSK).map((t) => `${x(t).toFixed(1)} ${(horizon - height(t)).toFixed(1)}`);
      track.setAttribute("d", `M${arc.join("L")}`);
      // The sun's own path is too steep to read along on a phone, so the words get a flatter one
      hint.setAttribute("d", roomy ? `M${arc.join("L")}` : `M8 ${horizon - high + 34}Q${W / 2} ${horizon - high - 62} ${W - 8} ${horizon - high + 34}`);
      paint();
    };

    let grab: { x: number; at: number; id: number; held: boolean } | null = null;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest("[data-facts]")) return;
      grab = { x: e.clientX, at, id: e.pointerId, held: false };
    };
    const onMove = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return;
      const moved = e.clientX - grab.x;
      if (!grab.held) {
        if (Math.abs(moved) < 6) return;
        grab.held = touched = true;
        root.setPointerCapture(e.pointerId);
        root.dataset.dragging = "";
      }
      goTo.current(grab.at + (moved / (W - 2 * margin)) * last, false);
    };
    const onUp = () => {
      if (grab?.held) goTo.current(Math.round(goal));
      delete root.dataset.dragging;
      // The click that follows a drag must not open a product
      if (grab?.held) root.addEventListener("click", (e) => e.preventDefault(), { capture: true, once: true });
      grab = null;
    };
    const onTouch = () => (touched = true);

    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(root);
    // The sun comes up once, and stops at the visitor's own time of day
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        if (!touched) goTo.current(stopForNow(last));
      },
      { threshold: 0.45 }
    );
    if (!still) at = goal = -0.45;
    paint();
    seen.observe(root);
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    range.addEventListener("input", onTouch);
    return () => {
      cancelAnimationFrame(raf);
      resized.disconnect();
      seen.disconnect();
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      range.removeEventListener("input", onTouch);
    };
  }, [bottles, last]);

  if (!bottles.length) return null;
  const now = bottles[on];
  const start = Object.fromEntries(NAMES.map((name, k) => [name, HOURS[0][k]]));

  return (
    <section ref={rootRef} aria-labelledby="sundial" className="dial circle-reveal grain on-ink" style={start as CSSProperties}>
      <input
        type="range"
        min={0}
        max={last}
        step={1}
        defaultValue={0}
        aria-label="Time of day"
        aria-valuetext={`${hourLabel(0)}, ${bottles[0].name}`}
        onChange={(e) => goTo.current(Number(e.target.value))}
        className="dial-range sr-only"
      />
      <div className="dial-sky">
        <div data-stars className="dial-stars" style={{ opacity: 0 }} />
        <svg data-arc aria-hidden="true" className="dial-ink absolute inset-0 w-full h-full overflow-visible">
          <path fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="0.1 9" strokeLinecap="round" opacity="0.6" />
          <path id="sun-path" fill="none" />
          <text dy="-16" fill="currentColor" className="font-display text-[17px] sm:text-xl font-semibold" textAnchor="middle">
            <textPath href="#sun-path" startOffset="50%">
              Drag the sun from morning to midnight
            </textPath>
          </text>
        </svg>
        <div data-light className="dial-light">
          <span className="font-display text-lg font-semibold tabular-nums" />
        </div>
        <svg aria-hidden="true" viewBox="0 0 1440 260" preserveAspectRatio="none" className="dial-dunes">
          <path fill="currentColor" opacity="0.55" d="M0 150C180 60 330 70 520 130s330 70 520-10 290-70 400-30v170H0z" />
          <path fill="currentColor" d="M0 210c200-70 420-60 640-10s470 30 800-60v120H0z" />
        </svg>
      </div>
      <div className="dial-ground">
        <div data-glow aria-hidden="true" className="absolute top-0 left-0 w-[70vw] h-full -ml-[35vw] bg-[radial-gradient(50%_60%_at_50%_0%,rgb(255_226_170/0.34),transparent)]" />
      </div>

      {/* All shadows lie under all bottles. scripts/make-sundial-shadows.mjs draws them from the photos */}
      {bottles.map((b) => (
        <img key={b.handle} src={b.image.replace("/sundial/", "/sundial/shadow/")} alt="" loading="lazy" className="dial-shadow" />
      ))}
      {bottles.map((b, i) => (
        <div key={b.handle} data-stand data-on={i === on || undefined} className="dial-bottle">
          <Link
            href={getCanonicalProductPath(b.handle)}
            draggable={false}
            title={b.name}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && goTo.current(i)}
            onClick={(e) => {
              if (i === on) return;
              e.preventDefault();
              goTo.current(i);
            }}
          >
            <img src={b.image} alt={`${b.name} by ${b.house}`} loading="lazy" draggable={false} />
          </Link>
        </div>
      ))}

      <h2 id="sundial" className="dial-title dial-ink z-20 font-display font-semibold text-[clamp(2.1rem,4.6vw,4rem)] leading-[0.98] tracking-[-0.035em]">
        <Rise>Nine bottles worth knowing</Rise>
      </h2>

      <div data-facts className="dial-facts z-20 cursor-auto grid gap-x-16 gap-y-4 lg:grid-cols-[auto_1fr] lg:items-end">
        <div className="contents lg:block">
        <div aria-live="polite">
          <p className="font-display text-[1.9rem] sm:text-4xl font-semibold leading-[1.05] tracking-[-0.03em]">{now.name}</p>
          <p className="mt-1.5 text-base tabular-nums">
            {hourLabel(on)}. {now.house}, {now.size}, {formatPriceINR(now.price)}
          </p>
        </div>
        <div className="order-last lg:mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href={getCanonicalProductPath(now.handle)} className="inline-flex items-center h-14 px-8 rounded-full bg-white text-[#242424] text-base font-semibold hover:bg-white/85 transition-colors">
            See this bottle
          </Link>
          <Link href={now.href} className="inline-flex items-center min-h-11 text-[15px] font-semibold underline underline-offset-4 decoration-white/50 hover:decoration-white">
            More {now.shelf}
          </Link>
        </div>
        </div>
        {now.notes && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 text-[15px]">
            {(["top", "heart", "base"] as const).map((layer) =>
              now.notes?.[layer].length ? (
                <div key={layer} className="contents">
                  <dt className="capitalize font-semibold">{layer}</dt>
                  <dd>{now.notes[layer].slice(0, 3).join(", ")}</dd>
                </div>
              ) : null
            )}
          </dl>
        )}
      </div>
    </section>
  );
}
