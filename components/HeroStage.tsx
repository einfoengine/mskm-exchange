import type React from "react";
import Link from "next/link";
import Flag from "./Flag";
import PlaneArt from "./PlaneArt";
import Sparkline, { lastChange } from "./Sparkline";
import { IconArrowRight, IconBell } from "./icons";
import { formatRate, formatUnit, type Currency } from "@/lib/currency";
import { reveal } from "@/lib/reveal";

type Props = { featured: Currency[]; trend: number[]; base: string; updatedLabel: string | null };

function RateCard({ c, base, change }: { c: Currency; base: string; change: number | null }) {
  return (
    <div className="fc-card fc-rate">
      <Flag code={c.code} size={38} />
      <div>
        <span className="fc-code">{c.unit > 1 ? `${formatUnit(c.unit)} ${c.code}` : c.code}</span>
        <span className="fc-label">We sell</span>
        <span className="fc-value">{base} {formatRate(c.sell)}</span>
      </div>
      {change !== null && change !== 0 && (
        <span className={`fc-chip ${change > 0 ? "up" : "down"}`}>
          {change > 0 ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
        </span>
      )}
    </div>
  );
}

/**
 * Right side of the hero: the ringgit origami plane with floating cards around it.
 * Each card has three layers: position + scroll reveal, pointer parallax depth, and an idle float.
 */
export default function HeroStage({ featured, trend, base, updatedLabel }: Props) {
  const [a, b] = featured;
  const change = lastChange(trend);
  return (
    <div className="hero-stage">
      <PlaneArt />

      {a && (
        <div className="fc fc-a" {...reveal("left", 900)}>
          <div className="fc-depth" style={{ "--depth": "18px" } as React.CSSProperties}>
            <RateCard c={a} base={base} change={change} />
          </div>
        </div>
      )}

      {b && (
        <div className="fc fc-b" {...reveal("right", 1050)}>
          <div className="fc-depth" style={{ "--depth": "-24px" } as React.CSSProperties}>
            <RateCard c={b} base={base} change={null} />
          </div>
        </div>
      )}

      {a && (
        <div className="fc fc-c" {...reveal("up", 1200)}>
          <div className="fc-depth" style={{ "--depth": "12px" } as React.CSSProperties}>
            <div className="fc-card fc-trend">
              <div className="fc-trend-head">
                <span><span className="live-dot" /> {a.code}/{base} selling</span>
                {change !== null && change !== 0 && (
                  <strong className={change > 0 ? "up" : "down"}>
                    {change > 0 ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
                  </strong>
                )}
              </div>
              {trend.length >= 2 ? (
                <Sparkline values={trend} width={190} height={46} />
              ) : (
                <span className="fc-trend-empty">{updatedLabel ? `Updated ${updatedLabel}` : "Live from our counter"}</span>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="fc fc-d" {...reveal("right", 1350)}>
        <div className="fc-depth" style={{ "--depth": "-14px" } as React.CSSProperties}>
          <Link href="#alert" className="fc-card fc-alert">
            <span className="fc-bell"><IconBell /></span>
            <span>
              <strong>Rate alert</strong>
              <small>Tell me when {a?.code ?? "it"} hits my rate</small>
            </span>
            <IconArrowRight />
          </Link>
        </div>
      </div>
    </div>
  );
}
