import type { CSSProperties } from "react";

export type RevealKind = "up" | "left" | "right" | "zoom" | "fade" | "tilt" | "row";

/**
 * Props that mark an element for scroll reveal. MotionFX animates it in when it enters the
 * viewport and out again when it leaves, from whichever side it left (so it works both ways).
 */
export function reveal(kind: RevealKind = "up", delay = 0, style?: CSSProperties) {
  return {
    "data-reveal": kind,
    style: { ...style, "--d": `${delay}ms` } as CSSProperties,
  };
}

/**
 * Props for a depth-parallax layer (see MotionFX). speed: px moved per px of scroll relative to the
 * section (0.1 = far away, 0.5 = close). axis "x" drifts sideways. rotate: degrees per px.
 */
export function parallax(speed: number, opts: { axis?: "x" | "y"; rotate?: number } = {}) {
  return {
    "data-parallax": `${opts.axis === "x" ? "x:" : ""}${speed}`,
    ...(opts.rotate ? { "data-parallax-rotate": String(opts.rotate) } : {}),
  };
}
