"use client";

import { useEffect, useId, useRef, useState } from "react";
import Flag from "./Flag";
import { IconChevron, IconSearch } from "./icons";
import type { Currency } from "@/lib/currency";

type Props = {
  label: string;
  /** Compact: flag + code only, no visible label (used inside the hero converter fields). */
  compact?: boolean;
  value: string;
  options: Currency[];
  onChange: (code: string) => void;
};

/** Searchable currency picker with flags. */
export default function CurrencySelect({ label, compact = false, value, options, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.find((o) => o.code === value);

  const q = query.trim().toLowerCase();
  const filtered = q
    ? options.filter((o) => o.code.toLowerCase().includes(q) || o.name.toLowerCase().includes(q))
    : options;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function choose(code: string) {
    onChange(code);
    setOpen(false);
    setQuery("");
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") setOpen(false);
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && filtered[active]) {
      e.preventDefault();
      choose(filtered[active].code);
    }
  }

  return (
    <div className={`cselect ${compact ? "cselect-compact" : ""}`} ref={root} onKeyDown={onKeyDown}>
      {!compact && <span className="cselect-label">{label}</span>}
      <button
        type="button"
        className="cselect-button"
        aria-label={compact ? `${label}: ${selected?.name ?? "select currency"}` : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => {
          setOpen((o) => !o);
          setActive(0);
        }}
      >
        {selected && <Flag code={selected.code} size={26} />}
        <span className="cselect-code">{selected?.code ?? "Select"}</span>
        {!compact && <span className="cselect-name">{selected?.name}</span>}
        <IconChevron className="cselect-chevron" />
      </button>
      {open && (
        <div className="cselect-pop">
          <div className="cselect-search">
            <IconSearch />
            <input
              autoFocus
              placeholder="Search currency"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              aria-label="Search currency"
            />
          </div>
          <ul id={listId} role="listbox" aria-label={label}>
            {filtered.map((o, i) => (
              <li
                key={o.code}
                role="option"
                aria-selected={o.code === value}
                className={`${i === active ? "active" : ""} ${o.code === value ? "selected" : ""}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(o.code)}
              >
                <Flag code={o.code} size={22} />
                <strong>{o.code}</strong>
                <span>{o.name}</span>
              </li>
            ))}
            {filtered.length === 0 && <li className="empty">No match</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
