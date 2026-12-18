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
