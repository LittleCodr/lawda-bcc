"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowDown } from "lucide-react";
import Magnetic from "@/components/motion/Magnetic";
import { prefersReducedMotion } from "@/lib/cart-motion";
import { formatPriceINR } from "@/lib/catalog-types";
import type { HeroStop } from "@/lib/hero-bottles";
import { pageColour, readTheme, subscribeTheme } from "@/lib/ink";
import { getCanonicalProductPath } from "@/lib/seo";

const WAKE_EVENTS = ["pointermove", "pointerdown", "touchstart", "wheel", "scroll", "keydown"] as const;
const POSTER = "/images/arcade/";

/**
 * The front of the shop: an arcade of arches standing in water. Scrolling walks through it, past a bottle
 * for each department, and out of the last arch into the page. A photo of the first view is there from the
 * start; the live scene loads the moment the visitor does anything.
 */
export default function HomeHero({ stops, productCount, brandCount }: { stops: HeroStop[]; productCount: string; brandCount: number }) {
  const [at, setAt] = useState(0);
  const [flat, setFlat] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const end = stops.length;

  const progress = () => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return 0;
    const room = section.offsetHeight - stage.offsetHeight;
    const gone = parseFloat(getComputedStyle(stage).top) - section.getBoundingClientRect().top;
    return room > 0 ? Math.min(1, Math.max(0, gone / room)) * end : 0;
  };

  useEffect(() => {
    const onScroll = () => {
      const walk = progress();
      sectionRef.current?.style.setProperty("--walk", walk.toFixed(3));
      setAt(walk > end - 0.55 ? end : Math.round(walk));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [end]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas || prefersReducedMotion()) return;
    let raf = 0;
    let gone = false;
    let tidy = () => {};

    const wake = async () => {
      WAKE_EVENTS.forEach((e) => window.removeEventListener(e, wake));
      const atlas = new Image();
      atlas.src = `${POSTER}bottles.webp`;
      const [{ createArcade, frame }] = await Promise.all([import("@/lib/arcade-gl"), atlas.decode()]);
      if (gone) return;
      const arcade = createArcade(canvas, atlas);
      if (!arcade) return setFlat(true);

      let sharpness = Math.min(window.devicePixelRatio || 1, 1.5);
      let framing = frame(stage.clientWidth);
      let walk = progress();
      let night = readTheme() === "dark" ? 1 : 0;
      let page = pageColour();
      let last = 0;
      let slow = 0;
      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      const finger: [number, number, number] = [0, -9, 0];

      const size = () => {
        framing = frame(stage.clientWidth);
        arcade.size(stage.clientWidth * sharpness, stage.clientHeight * sharpness);
      };
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        const gap = Math.min(100, now - last);
        last = now;
        // Slower machines get a softer picture rather than a stutter
        slow = gap > 24 ? slow + 1 : Math.max(0, slow - 0.5);
        if (slow > 14 && sharpness > 0.55) {
          sharpness *= 0.78;
          slow = 0;
          size();
        }
        const ease = 1 - Math.exp(-gap / 110);
        walk += (progress() - walk) * ease;
        night += ((readTheme() === "dark" ? 1 : 0) - night) * (1 - Math.exp(-gap / 260));
        pointer.x += (pointer.tx - pointer.x) * ease * 0.6;
        pointer.y += (pointer.ty - pointer.y) * ease * 0.6;
        finger[2] *= Math.exp(-gap / 700);
        arcade.draw({ walk, night, time: now / 1000, look: [pointer.x, pointer.y], finger, page, ...framing });
      };
      const onMove = (e: PointerEvent) => {
        const box = stage.getBoundingClientRect();
        pointer.tx = ((e.clientX - box.left) / box.width) * 2 - 1;
        pointer.ty = 1 - ((e.clientY - box.top) / box.height) * 2;
        // Stir the water where the pointer meets it
        const down = -(pointer.ty * 0.52 * framing.wide - framing.shift[1]);
        if (down < 0.12) return;
        const reach = 1.55 / down;
        const across = (pointer.tx * 0.52 * framing.wide * box.width) / box.height - framing.shift[0];
        finger[0] = across * reach - framing.side;
        finger[1] = reach + arcade.depth(walk);
        finger[2] = Math.min(0.11, finger[2] + 0.02);
      };

      size();
      arcade.draw({ walk, night, time: performance.now() / 1000, look: [0, 0], finger, page, ...framing });
      canvas.style.opacity = "1";
      const seen = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(raf);
        last = performance.now();
        if (entry.isIntersecting) raf = requestAnimationFrame(loop);
      });
      const resized = new ResizeObserver(size);
      const unsubscribe = subscribeTheme(() => (page = pageColour()));
      seen.observe(stage);
      resized.observe(stage);
      stage.addEventListener("pointermove", onMove, { passive: true });
      tidy = () => {
        seen.disconnect();
        resized.disconnect();
        unsubscribe();
        stage.removeEventListener("pointermove", onMove);
      };
    };
    const start = () => void wake().catch(() => setFlat(true));

    WAKE_EVENTS.forEach((e) => window.addEventListener(e, start, { passive: true, once: true }));
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      WAKE_EVENTS.forEach((e) => window.removeEventListener(e, start));
      tidy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const walkTo = (i: number) => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const top = section.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(stage).top);
    window.scrollTo({ top: top + ((section.offsetHeight - stage.offsetHeight) * i) / end, behavior: "smooth" });
  };

  return (
    <section ref={sectionRef} className="arcade on-ink text-white" data-flat={flat || undefined} style={{ "--stops": end } as CSSProperties}>
      <div ref={stageRef} className="arcade-stage">
        <picture>
          <source media="(min-width: 1024px)" type="image/avif" srcSet={`${POSTER}day-wide.avif`} width={1920} height={960} />
          <source media="(min-width: 1024px)" srcSet={`${POSTER}day-wide.webp`} width={1920} height={960} />
          <source type="image/avif" srcSet={`${POSTER}day-tall.avif`} />
          <img
            src={`${POSTER}day-tall.webp`}
            width={900}
            height={1260}
            alt="D'or the Oud by Ahmed Al Maghribi standing in still water, with a line of arches behind it leading to the sun"
            fetchPriority="high"
            className="arcade-poster"
          />
        </picture>
        <div aria-hidden="true" className="arcade-poster arcade-night" />
        <canvas ref={canvasRef} aria-hidden="true" className="arcade-canvas" />
        <div aria-hidden="true" className="arcade-shade" data-off={at === end} />

        <div className="arcade-words" data-on={at === 0} inert={at !== 0}>
          <h1 className="font-display font-semibold text-[clamp(2.3rem,4.1vw,3.9rem)] leading-[0.96] tracking-[-0.04em] text-balance">
            Original perfumes, sealed and sent across India
          </h1>
          <p className="mt-4 text-base leading-relaxed max-w-[42ch]">
            {productCount} bottles from {brandCount} houses, from Dior and Creed to Lattafa and Rasasi. Express delivery is free on prepaid orders.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Magnetic>
              <Link href="/collections/all" className="inline-flex items-center h-14 px-8 rounded-full bg-white text-[#242424] text-base font-semibold hover:bg-white/85 transition-colors">
                <span data-magnet-label className="inline-block">
                  Shop all perfumes
                </span>
              </Link>
            </Magnetic>
            <button
              type="button"
              onClick={() => walkTo(1)}
              className="group inline-flex items-center gap-2 min-h-11 text-base font-semibold cursor-pointer motion-reduce:hidden"
            >
              Walk through the shop
              <ArrowDown size={18} strokeWidth={2.2} className="arcade-nudge" />
            </button>
          </div>
        </div>

        {stops.slice(1).map((stop, i) => (
          <div key={stop.handle} className="arcade-words motion-reduce:hidden" data-on={at === i + 1} inert={at !== i + 1}>
            <h2 className="overflow-clip pb-[0.12em] -mb-[0.12em] font-display font-semibold text-[clamp(3.4rem,8vw,7.5rem)] leading-[0.88] tracking-[-0.055em]">
              <span className="arcade-rise">{stop.department}</span>
            </h2>
            <p className="mt-4 text-base leading-relaxed max-w-[38ch]">
              {stop.count.toLocaleString("en-IN")} bottles from {stop.houseCount} houses, including {stop.houses.slice(0, -1).join(", ")} and {stop.houses.at(-1)}.
            </p>
            <Link href={stop.href} className="mt-5 inline-flex items-center h-14 px-8 rounded-full bg-white text-[#242424] text-base font-semibold hover:bg-white/85 transition-colors">
              Shop {stop.department}
            </Link>
          </div>
        ))}

        <div className="arcade-side" data-off={at === end} inert={at === end}>
          {stops.map((stop, i) => (
            <div key={stop.handle} className="arcade-label" data-on={at === i} inert={at !== i}>
              {stop.price !== null && (
                <Link href={getCanonicalProductPath(stop.handle)} className="group block">
                  <span className="block font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] underline underline-offset-4 decoration-1 decoration-white/50 group-hover:decoration-white">
                    {stop.name}
                  </span>
                  <span className="block mt-0.5 text-[15px] tabular-nums">
                    {stop.house}, {formatPriceINR(stop.price)}
                  </span>
                </Link>
              )}
            </div>
          ))}
          <div role="group" aria-label="Walk to" className="arcade-doors">
            {stops.map((stop, i) => (
              <button key={stop.handle} type="button" aria-label={stop.department} aria-current={at === i || undefined} title={stop.department} onClick={() => walkTo(i)} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
