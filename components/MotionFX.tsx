"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Page-wide motion:
 * - Two-way scroll reveal for [data-reveal] elements (in on enter, out on leave, direction aware).
 * - CSS variables for parallax: --sy (scroll px), --progress (0..1), --mx/--my (pointer, -1..1).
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
          if (e.isIntersecting) {
            el.classList.add("is-in");
          } else {
            el.classList.remove("is-in");
            el.dataset.from = e.boundingClientRect.top < 0 ? "above" : "below";
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    const observe = (node: ParentNode) => node.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => io.observe(el));
    observe(document);

    const mo = new MutationObserver((muts) => {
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
