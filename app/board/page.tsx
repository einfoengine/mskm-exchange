import type { Metadata } from "next";
import Flag from "@/components/Flag";
import { LogoMark } from "@/components/Logo";
import BoardClock from "@/components/BoardClock";
import { formatRate, formatUnit } from "@/lib/currency";
import { getCurrencies, getSettings } from "@/lib/db";
import { formatMYT, latestUpdate } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Rate board", robots: { index: false } };

/** Full-screen rate board for a TV or monitor in the shop. Refreshes itself every minute. */
export default async function BoardPage() {
  const [currencies, settings] = await Promise.all([getCurrencies(), getSettings()]);
  const active = currencies.filter((c) => c.active);
  const half = Math.ceil(active.length / 2);
  const columns = active.length > 10 ? [active.slice(0, half), active.slice(half)] : [active];
  const updated = latestUpdate(active);

  return (
    <div className="board">
      <div className="hero-pattern" aria-hidden="true" />
      <header className="board-head">
        <div className="board-brand">
          <LogoMark size={56} />
          <div>
            <strong>{settings.businessName}</strong>
            <span>Money Changer · Pengurup Wang</span>
          </div>
        </div>
        <BoardClock />
      </header>

      <div className="board-cols">
        {columns.map((col, i) => (
          <table className="board-table" key={i}>
            <thead>
              <tr>
                <th>Currency</th>
                <th className="num">Unit</th>
                <th className="num">We buy</th>
                <th className="num">We sell</th>
              </tr>
            </thead>
            <tbody>
              {col.map((c) => (
                <tr key={c.code}>
                  <td>
                    <div className="cur">
                      <Flag code={c.code} size={40} />
                      <div>
                        <strong>{c.code}</strong>
                        <span>{c.name}</span>
                      </div>
                    </div>
                  </td>
                  <td className="num">{formatUnit(c.unit)}</td>
                  <td className="num buy">{formatRate(c.buy)}</td>
                  <td className="num sell">{formatRate(c.sell)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>

      <footer className="board-foot">
        <span>Rates in {settings.baseCurrency}. {updated && `Updated ${formatMYT(updated)}.`}</span>
        {settings.licenseNo && <span>BNM licence no. {settings.licenseNo}</span>}
        <span>Rates are subject to change.</span>
      </footer>
    </div>
  );
}
