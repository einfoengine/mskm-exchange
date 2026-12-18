// Decorative parallax pieces. All aria-hidden: they add depth, never content.
import type { CSSProperties, ReactNode } from "react";
import { parallax } from "@/lib/reveal";

type Pos = { top?: string; left?: string; right?: string; bottom?: string };

/** Absolutely positioned layer behind a section's content. */
export function PxLayer({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`px-layer ${className}`} aria-hidden="true">
      {children}
    </div>
  );
}

/** A big, faint currency symbol. */
export function Glyph({
  char,
  speed,
  size = "12rem",
  tone = "navy",
  rotate,
  hideSm,
  ...pos
}: Pos & { char: string; speed: number; size?: string; tone?: "navy" | "gold" | "red" | "light"; rotate?: number; hideSm?: boolean }) {
  return (
    <span
      className={`px-glyph tone-${tone} ${hideSm ? "px-hide-sm" : ""}`}
      style={{ ...pos, fontSize: size } as CSSProperties}
      {...parallax(speed, { rotate })}
    >
      {char}
    </span>
  );
}

/** A gold coin with an embossed label. */
export function Coin({
  label = "RM",
  size = 84,
  speed,
  rotate = 0.04,
  silver,
  hideSm,
  ...pos
}: Pos & { label?: string; size?: number; speed: number; rotate?: number; silver?: boolean; hideSm?: boolean }) {
  return (
    <span
      className={`px-coin ${silver ? "silver" : ""} ${hideSm ? "px-hide-sm" : ""}`}
      style={{ ...pos, width: size, height: size, fontSize: size * 0.3 } as CSSProperties}
      {...parallax(speed, { rotate })}
    >
      <b>{label}</b>
    </span>
  );
}

/** A huge outlined word drifting sideways as the section scrolls by. */
export function DriftWord({ text, speed = 0.35, tone = "navy", ...pos }: Pos & { text: string; speed?: number; tone?: "navy" | "light" }) {
  return (
    <span className={`px-word tone-${tone}`} style={pos as CSSProperties} {...parallax(speed, { axis: "x" })}>
      {text}
    </span>
  );
}

/** A soft ring. */
export function Ring({ size = 220, speed, tone = "navy", hideSm, ...pos }: Pos & { size?: number; speed: number; tone?: "navy" | "gold" | "red"; hideSm?: boolean }) {
  return (
    <span
      className={`px-ring tone-${tone} ${hideSm ? "px-hide-sm" : ""}`}
      style={{ ...pos, width: size, height: size } as CSSProperties}
      {...parallax(speed)}
    />
  );
}
