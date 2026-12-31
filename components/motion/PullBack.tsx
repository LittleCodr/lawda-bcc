"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { prefersReducedMotion } from "@/lib/cart-motion";
import { formatPriceINR } from "@/lib/catalog-types";
import type { PullBackScene } from "@/lib/hero-bottles";
import { pageColour } from "@/lib/ink";
import { getCanonicalProductPath } from "@/lib/seo";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
// Same as INTRO in lib/mosaic-gl.ts, which is only loaded when the section comes near
const INTRO = 0.45;

/**
 * Scrolling pulls the camera back from one bottle until it is a single tile in a mosaic of real bottles.
 * The mosaic is the next photo, and so on, out to a plain wall of them. Without WebGL or motion the
 * photos are an ordinary strip.
 */
export default function PullBack({ scenes, count, href }: { scenes: PullBackScene[]; count: number; href: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState(0);
  const last = scenes.length;

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas || prefersReducedMotion()) return;
    let raf = 0;
    let alive = true;
    let loading = false;
    let mosaic: ReturnType<typeof import("@/lib/mosaic-gl").createMosaic> = null;
    let at = -1;
    let drawn = -1;
    let caption = 0;

    const size = () => {
      const scale = Math.min(devicePixelRatio, 1.5);
      mosaic?.size(canvas.clientWidth * scale, canvas.clientHeight * scale);
      drawn = -1;
    };
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const box = section.getBoundingClientRect();
      const target = clamp(-box.top / (box.height - innerHeight));
      at = at < 0 ? target : at + (target - at) * 0.13;
      if (Math.abs(target - at) < 0.0001) at = target;
      if (Math.abs(at - drawn) < 0.00005) return;
      drawn = at;
      const pos = at * (last + INTRO);
      mosaic?.draw(pos, Math.min(0.35, Math.abs(target - at) * 5), pageColour());
      const step = pos - INTRO;
      const near = Math.round(step);
      const next = step > last - 0.3 ? last : Math.abs(step - near) < (near ? 0.24 : 0.5) ? near : -1;
      if (next !== caption) setShown((caption = next));
    };
    const load = async () => {
      if (loading) return;
      loading = true;
      const photos = [...section.querySelectorAll<HTMLImageElement>("[data-scene] img")];
      const tiles = new Image();
      tiles.src = "/images/mosaic/tiles.webp";
      photos.forEach((img) => (img.loading = "eager"));
      const [{ createMosaic }] = await Promise.all([import("@/lib/mosaic-gl"), tiles.decode(), ...photos.map((img) => img.decode())]);
      if (!alive) return;
      mosaic = createMosaic(canvas, tiles, photos, scenes);
      if (!mosaic) return;
      size();
      canvas.style.opacity = "1";
    };

    const seen = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(raf);
        if (!entry.isIntersecting) return;
        // If the photos cannot be drawn, the plain ones underneath still change with the scroll
        load().catch(() => {});
        raf = requestAnimationFrame(frame);
      },
      { rootMargin: "70% 0px" }
    );
    const resized = new ResizeObserver(size);
    seen.observe(section);
    resized.observe(canvas);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      seen.disconnect();
      resized.disconnect();
    };
  }, [scenes, last]);

  const total = count.toLocaleString("en-IN");

  return (
    <section ref={sectionRef} aria-labelledby="pull-back" className="pull on-ink text-white" data-shown={shown === last ? "wall" : shown} style={{ "--scenes": last } as CSSProperties}>
      <div className="pull-stage">
        <h2 id="pull-back" className="pull-title font-display font-semibold text-[clamp(2.25rem,6vw,5.25rem)] leading-[0.95] tracking-[-0.04em]">
          One bottle in {total}
        </h2>
        {scenes.map((s, i) => (
          <figure key={s.handle} data-scene data-on={i === shown || (shown === last && i === last - 1) || undefined}>
            <img src={s.image} alt={`${s.name} eau de parfum by ${s.house}`} width={s.width} height={s.height} loading="lazy" />
            <figcaption>
              <span className="block font-display text-2xl font-semibold tracking-[-0.02em]">{s.name}</span>
              <span className="block text-[15px] text-white/90">
                {s.house}
                {s.notes && `. ${s.notes}`}
              </span>
              <Link
                href={getCanonicalProductPath(s.handle)}
                tabIndex={i === shown ? undefined : -1}
                className="inline-flex items-center min-h-11 text-[15px] font-semibold underline underline-offset-4 decoration-white/50 hover:decoration-white"
              >
                See it for {formatPriceINR(s.price)}
              </Link>
            </figcaption>
          </figure>
        ))}
        <canvas ref={canvasRef} aria-hidden="true" />
        <div className="pull-end bg-canvas text-ink" inert={shown !== last}>
          <p className="font-display text-3xl sm:text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-balance">The other {(count - 1).toLocaleString("en-IN")} are here too</p>
          <p className="mt-3 text-base text-body">Every tile you just passed is a Middle Eastern perfume from the shop.</p>
          <Link href={href} className="mt-6 inline-flex items-center h-14 px-8 rounded-full bg-ink text-canvas text-base font-semibold hover:opacity-85 transition-opacity">
            Browse Middle Eastern
          </Link>
        </div>
      </div>
    </section>
  );
}
