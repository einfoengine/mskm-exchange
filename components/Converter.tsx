"use client";

import { useEffect, useRef, useState } from "react";
import CurrencySelect from "./CurrencySelect";
import { IconChat, IconSwap } from "./icons";
import { convertAmount, convertBack, formatAmount, formatRate, formatUnit, type Currency } from "@/lib/currency";

type Props = {
  options: Currency[]; // includes the base currency (unit 1, rate 1)
  base: string;
  whatsapp: string;
  businessName: string;
};

/** Smoothly counts a displayed number toward `target` (eased, about 0.45 s). */
function useTweened(target: number, ms = 450): number {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const from = current.current;
    if (from === target) return;
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const k = instant ? 1 : Math.min(1, (now - start) / ms);
      const v = from + (target - from) * (1 - Math.pow(1 - k, 3));
      current.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return shown;
}

const parse = (s: string) => {
  const n = Number(s.replace(/,/g, "").trim());
  return s.trim() !== "" && Number.isFinite(n) && n > 0 ? n : null;
};

/**
 * Two-way converter: type in "You give" or "You get" and the other side is calculated with the
 * rate the counter applies in that direction.
 */
export default function Converter({ options, base, whatsapp, businessName }: Props) {
  const [side, setSide] = useState<"give" | "get">("give");
  const [text, setText] = useState("1000");
  const [from, setFrom] = useState(base);
  const [to, setTo] = useState(options.find((o) => o.code !== base)?.code ?? base);

  const fromQ = options.find((o) => o.code === from);
  const toQ = options.find((o) => o.code === to);
  const typed = parse(text);

  let give: number | null = null;
  let get: number | null = null;
  if (fromQ && toQ && typed !== null) {
    if (side === "give") {
      give = typed;
      get = convertAmount(typed, fromQ, toQ);
    } else {
      get = typed;
      give = convertBack(typed, fromQ, toQ);
    }
  }
  const computed = side === "give" ? get : give;
  const tweened = useTweened(computed ?? 0);
  const computedText = computed === null ? "" : formatAmount(tweened);

  function edit(nextSide: "give" | "get") {
    if (nextSide === side) return;
    // Start editing the other field from its current value.
    if (computed !== null) setText(computed.toFixed(2));
    setSide(nextSide);
  }

  const notes: string[] = [];
  if (fromQ && toQ && fromQ.code !== toQ.code) {
    if (fromQ.code !== base) notes.push(`We buy ${fromQ.code} at ${base} ${formatRate(fromQ.buy)} / ${formatUnit(fromQ.unit)}`);
    if (toQ.code !== base) notes.push(`We sell ${toQ.code} at ${base} ${formatRate(toQ.sell)} / ${formatUnit(toQ.unit)}`);
  }

  const waText =
    give !== null && get !== null
      ? `Hi ${businessName}, I would like to exchange ${formatAmount(give)} ${from} to ${to} ` +
        `(website estimate: ${formatAmount(get)} ${to}). Is this available today?`
      : "";

  const field = (which: "give" | "get") => {
    const isGive = which === "give";
    const editing = side === which;
    return (
      <div className={`cv-field ${editing ? "editing" : ""}`}>
        <div className="cv-field-top">
          <label htmlFor={`cv-${which}`}>{isGive ? "You give" : "You get"}</label>
          <CurrencySelect
            compact
            label={isGive ? "Currency you give" : "Currency you get"}
            value={isGive ? from : to}
            options={options}
            onChange={isGive ? setFrom : setTo}
          />
        </div>
        <input
          id={`cv-${which}`}
          inputMode="decimal"
          autoComplete="off"
          value={editing ? text : computedText}
          onFocus={() => edit(which)}
          onChange={(e) => {
            setSide(which);
            setText(e.target.value);
          }}
        />
      </div>
    );
  };

  return (
    <div className="converter cv">
      <div className="cv-fields">
        {field("give")}
        <button
          type="button"
          className="conv-swap cv-swap"
          aria-label="Swap currencies"
          onClick={() => {
            setFrom(to);
            setTo(from);
          }}
        >
          <IconSwap />
        </button>
        {field("get")}
      </div>
      <div className="cv-foot">
        <div className="cv-notes">
          {notes.map((n) => (
            <span key={n}>{n}</span>
          ))}
          <span className="cv-disclaimer">Indicative. Final rate confirmed at the counter.</span>
        </div>
        {whatsapp && waText && (
          <a
            className="btn btn-whatsapp btn-shine"
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(waText)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <IconChat /> Reserve
          </a>
        )}
      </div>
    </div>
  );
}
