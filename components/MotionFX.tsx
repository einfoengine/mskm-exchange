"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Page-wide motion:
 * - Two-way scroll reveal for [data-reveal] elements (in on enter, out on leave, direction aware).
 * - CSS variables for parallax: --sy (scroll px), --progress (0..1), --mx/--my (pointer, -1..1).
 * - Depth parallax for decorative layers: data-parallax="0.3" (vertical) or "x:0.3" (horizontal),
 *   optional data-parallax-rotate="0.05" (deg per px). Measured against the element's section, so the
 *   movement never feeds back into its own measurement.
 * Everything is skipped for users who prefer reduced motion.
 */
export default function MotionFX() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.remove("reveal-ready");
      return;
    }
    root.classList.add("reveal-ready");
    (window as unknown as { __mskmMotion?: boolean }).__mskmMotion = true;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          // Shown once 12% of it, or 120px of it, is on screen: tall blocks (the rate list on phones)
          // would otherwise wait until hundreds of pixels were already visible.
          const shown = e.isIntersecting && (e.intersectionRatio >= 0.12 || e.intersectionRect.height >= 120);
          if (shown) {
            el.classList.add("is-in");
          } else {
            el.classList.remove("is-in");
            el.dataset.from = e.boundingClientRect.top < 0 ? "above" : "below";
          }
        }
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20), rootMargin: "0px 0px -6% 0px" },
    );

    const observe = (node: ParentNode) => node.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => io.observe(el));
    observe(document);

    type Px = { el: HTMLElement; scope: HTMLElement; axis: "x" | "y"; speed: number; rot: number };
    let layers: Px[] = [];
    const collect = () => {
      layers = Array.from(document.querySelectorAll<HTMLElement>("[data-parallax]")).map((el) => {
        const raw = el.dataset.parallax ?? "0.2";
        const [axis, sp] = raw.startsWith("x:") ? (["x", raw.slice(2)] as const) : (["y", raw] as const);
        return {
          el,
          scope: (el.closest("section, footer, [data-parallax-scope]") as HTMLElement) ?? el.parentElement ?? el,
          axis,
          speed: Number(sp) || 0,
          rot: Number(el.dataset.parallaxRotate ?? 0) || 0,
        };
      });
    };
    collect();
    let collectQueued = false;

    const mo = new MutationObserver((muts) => {
      if (!collectQueued) {
        collectQueued = true;
        requestAnimationFrame(() => {
          collectQueued = false;
          collect();
          schedule();
        });
      }
      for (const m of muts) {
        m.addedNodes.forEach((n) => {
          if (!(n instanceof HTMLElement)) return;
          if (n.matches("[data-reveal]")) io.observe(n);
          observe(n);
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    let frame = 0;
    let mx = 0;
    let my = 0;
    const update = () => {
      frame = 0;
      const max = root.scrollHeight - window.innerHeight;
      root.style.setProperty("--sy", String(Math.round(window.scrollY)));
      root.style.setProperty("--progress", String(max > 0 ? Math.min(1, window.scrollY / max) : 0));
      root.style.setProperty("--mx", mx.toFixed(3));
      root.style.setProperty("--my", my.toFixed(3));

      const vh = window.innerHeight;
      for (const l of layers) {
        const r = l.scope.getBoundingClientRect();
        if (r.bottom < -300 || r.top > vh + 300) continue;
        const d = r.top + r.height / 2 - vh / 2; // distance of the section's centre from the screen's centre
        l.el.style.setProperty(l.axis === "x" ? "--pxx" : "--py", `${(-d * l.speed).toFixed(1)}px`);
        if (l.rot) l.el.style.setProperty("--pr", `${(d * l.rot).toFixed(2)}deg`);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onPointer = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
      schedule();
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [pathname]);

  return <div className="scroll-progress" aria-hidden="true" />;
}
