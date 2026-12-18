"use client";

import { useState } from "react";
import Flag from "./Flag";
import Sparkline, { lastChange } from "./Sparkline";
import { IconSearch } from "./icons";
import { formatRate, formatUnit, type Currency } from "@/lib/currency";
import type { Trends } from "@/lib/db";
import { reveal } from "@/lib/reveal";

export default function RateTable({ currencies, trends, base }: { currencies: Currency[]; trends: Trends; base: string }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const rows = q
    ? currencies.filter((c) => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q))
    : currencies;

  return (
    <div className="rates-card">
      <div className="rates-toolbar">
        <div className="search">
          <IconSearch />
          <input
            placeholder="Search currency or country…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search currencies"
          />
        </div>
        <div className="legend">
          <span><i className="dot dot-buy" /> We buy: you sell to us</span>
          <span><i className="dot dot-sell" /> We sell: you buy from us</span>
        </div>
      </div>

      <table className="rates">
        <thead>
          <tr>
            <th>Currency</th>
            <th className="num">Unit</th>
            <th className="num">We buy ({base})</th>
            <th className="num">We sell ({base})</th>
            <th className="num trend-col">Trend</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c, i) => {
            const change = lastChange(trends[c.code]);
            return (
              <tr key={c.code} {...reveal("row", (i % 8) * 45)}>
                <td>
                  <div className="cur">
                    <Flag code={c.code} size={34} />
                    <div>
                      <strong>{c.code}</strong>
                      <span>{c.name}</span>
                    </div>
                  </div>
                </td>
                <td className="num unit" data-label="Unit">{formatUnit(c.unit)}</td>
                <td className="num rate buy" data-label="We buy">{formatRate(c.buy)}</td>
                <td className="num rate sell" data-label="We sell">{formatRate(c.sell)}</td>
                <td className="num trend-col" data-label="Trend">
                  <div className="trend">
                    <Sparkline values={trends[c.code] ?? []} />
                    {change !== null && change !== 0 && (
                      <span className={change > 0 ? "up" : "down"}>
                        {change > 0 ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length === 0 && <p className="empty-note">No currency matches “{query}”.</p>}
    </div>
  );
}
