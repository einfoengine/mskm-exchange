"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Page-wide motion:
 * - Two-way scroll reveal for [data-reveal] elements (in on enter, out on leave, direction aware).
 * - CSS variables for parallax: --sy (scroll px), --progress (0..1), --mx/--my (pointer, -1..1), set only on
 *   elements marked data-scroll-vars="…": list the ones used ("sy", "progress", "pointer"; none = all),
 *   plus "always" for fixed elements that are always on screen (skips the visibility measurement).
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
      // Enough steps to apply the "12% or 120px" rule above without firing on every pixel.
      { threshold: [0, 0.03, 0.06, 0.09, 0.12, 0.25], rootMargin: "0px 0px -6% 0px" },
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
    // Performance rules for this loop (it runs on every scroll frame):
    // 1. Read everything first, then write. Interleaving getBoundingClientRect() with style writes forced
    //    a full style + layout pass per parallax layer (~10 per frame).
    // 2. Scroll/pointer variables go only on the elements that use them, never on <html>: a custom
    //    property on the root is inherited by every node, so changing it restyles the whole document.
    // 3. Skip writes when the value did not change, and skip targets that are off screen.
    const varTargets = () => document.querySelectorAll<HTMLElement>("[data-scroll-vars]");
    const written = new WeakMap<HTMLElement, Map<string, string>>();
    const write = (el: HTMLElement, name: string, value: string) => {
      let vars = written.get(el);
      if (!vars) written.set(el, (vars = new Map()));
      if (vars.get(name) === value) return;
      vars.set(name, value);
      el.style.setProperty(name, value);
    };

    const update = () => {
      frame = 0;
      // ---- read phase ----
      const y = window.scrollY;
      const vh = window.innerHeight;
      const max = root.scrollHeight - vh;
      const progress = max > 0 ? Math.min(1, y / max) : 0;
      const targets = Array.from(varTargets()).map((el) => {
        const tokens = (el.dataset.scrollVars ?? "").split(/\s+/).filter(Boolean);
        const all = !tokens.some((t) => t === "sy" || t === "progress" || t === "pointer");
        const always = tokens.includes("always");
        const r = always ? null : el.getBoundingClientRect();
        return {
          el,
          visible: always || (r!.bottom > -200 && r!.top < vh + 200),
          sy: all || tokens.includes("sy"),
          progress: all || tokens.includes("progress"),
          pointer: all || tokens.includes("pointer"),
        };
      });
      const moves: { el: HTMLElement; prop: string; value: string; rot?: string }[] = [];
      for (const l of layers) {
        const r = l.scope.getBoundingClientRect();
        if (r.bottom < -300 || r.top > vh + 300) continue;
        const d = r.top + r.height / 2 - vh / 2; // distance of the section's centre from the screen's centre
        moves.push({
          el: l.el,
          prop: l.axis === "x" ? "--pxx" : "--py",
          value: `${(-d * l.speed).toFixed(1)}px`,
          rot: l.rot ? `${(d * l.rot).toFixed(2)}deg` : undefined,
        });
      }
      // ---- write phase ----
      for (const t of targets) {
        if (!t.visible) continue;
        if (t.sy) write(t.el, "--sy", String(Math.round(y)));
        if (t.progress) write(t.el, "--progress", progress.toFixed(4));
        if (t.pointer) {
          write(t.el, "--mx", mx.toFixed(3));
          write(t.el, "--my", my.toFixed(3));
        }
      }
      for (const m of moves) {
        write(m.el, m.prop, m.value);
        if (m.rot) write(m.el, "--pr", m.rot);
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

  return <div className="scroll-progress" data-scroll-vars="progress always" aria-hidden="true" />;
}
