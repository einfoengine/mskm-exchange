import Flag from "./Flag";
import { formatRate, formatUnit, type Currency } from "@/lib/currency";
import { lastChange } from "./Sparkline";
import type { Trends } from "@/lib/db";

/** Scrolling strip of current sell rates. Pauses on hover; static for reduced-motion users. */
export default function Ticker({ currencies, trends, base }: { currencies: Currency[]; trends: Trends; base: string }) {
  if (currencies.length === 0) return null;
  const items = currencies.map((c) => {
    const change = lastChange(trends[c.code]);
    return (
      <span className="tick" key={c.code}>
        <Flag code={c.code} size={20} />
        <strong>{c.unit > 1 ? `${formatUnit(c.unit)} ${c.code}` : c.code}</strong>
        <span className="tick-rate">
          {base} {formatRate(c.sell)}
        </span>
        {change !== null && change !== 0 && (
          <span className={change > 0 ? "up" : "down"}>
            {change > 0 ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
          </span>
        )}
      </span>
    );
  });
  return (
    <div className="ticker" aria-label="Current selling rates">
      <div className="ticker-track">
        <div className="ticker-group">{items}</div>
        <div className="ticker-group" aria-hidden="true">{items}</div>
      </div>
    </div>
  );
}
