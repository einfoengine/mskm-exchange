"use client";

import { useState, type FormEvent } from "react";
import CurrencySelect from "./CurrencySelect";
import { IconBell } from "./icons";
import { formatRate, formatUnit, type Currency } from "@/lib/currency";

/** "Tell me when the rate hits X": stored for the shop to follow up on WhatsApp or email. */
export default function RateAlertForm({ currencies, base }: { currencies: Currency[]; base: string }) {
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [code, setCode] = useState(currencies[0]?.code ?? "");
  const cur = currencies.find((c) => c.code === code);
  const current = cur ? (side === "buy" ? cur.sell : cur.buy) : 0;
  const [target, setTarget] = useState(current ? String(current) : "");
  const [status, setStatus] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  function pick(nextSide: "buy" | "sell", nextCode: string) {
    setSide(nextSide);
    setCode(nextCode);
    const c = currencies.find((x) => x.code === nextCode);
    if (c) setTarget(String(nextSide === "buy" ? c.sell : c.buy));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, side, code, target }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save your alert");
      form.reset();
      setStatus({ type: "ok", text: `Done! We'll let you know when ${code} reaches ${base} ${target}.` });
    } catch (err) {
      setStatus({ type: "error", text: err instanceof Error ? err.message : "Something went wrong" });
    } finally {
      setBusy(false);
    }
  }

  if (!cur) return null;

  return (
    <form className="alert-form" onSubmit={onSubmit}>
      <div className="alert-form-head">
        <span className="alert-bell"><IconBell /></span>
        <div>
          <strong>Rate alert</strong>
          <span>Amaran kadar</span>
        </div>
      </div>

      <div className="seg" role="radiogroup" aria-label="I want to">
        <button type="button" role="radio" aria-checked={side === "buy"} className={side === "buy" ? "on" : ""} onClick={() => pick("buy", code)}>
          I want to buy
        </button>
        <button type="button" role="radio" aria-checked={side === "sell"} className={side === "sell" ? "on" : ""} onClick={() => pick("sell", code)}>
          I want to sell
        </button>
      </div>

      <div className="alert-row">
        <CurrencySelect label="Currency" value={code} options={currencies} onChange={(c) => pick(side, c)} />
        <div>
          <label htmlFor="alert-target" className="cselect-label">Target ({base} / {formatUnit(cur.unit)})</label>
          <input id="alert-target" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} required />
        </div>
      </div>
      <p className="alert-hint">
        Our {side === "buy" ? "selling" : "buying"} rate now: <strong>{base} {formatRate(current)}</strong>. We&apos;ll alert you when it{" "}
        {side === "buy" ? "drops to" : "rises to"} your target.
      </p>

      <div className="alert-row">
        <input name="name" placeholder="Your name" aria-label="Your name" required maxLength={100} />
        <input name="contact" placeholder="WhatsApp no. or email" aria-label="WhatsApp number or email" required maxLength={120} />
      </div>
      <div style={{ position: "absolute", left: "-9999px" }} aria-hidden="true">
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {status && <div className={`notice ${status.type}`}>{status.text}</div>}
      <button type="submit" className="btn btn-red btn-block btn-lg btn-shine" disabled={busy}>
        {busy ? "Saving…" : "Notify me"}
      </button>
    </form>
  );
}
