"use client";

import { useEffect, useState } from "react";
import { openStatus, type OpenStatus } from "@/lib/hours";

/** "Open now · Until 10:00 pm" badge from the free-text opening hours (Malaysia time). Client-only. */
export default function OpenBadge({ hours, className = "" }: { hours: string; className?: string }) {
  const [status, setStatus] = useState<OpenStatus | null>(null);

  useEffect(() => {
    const tick = () => setStatus(hours ? openStatus(hours) : null);
    const first = window.setTimeout(tick, 0);
    const every = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, [hours]);

  if (!status) return null;
  return (
    <span className={`nav-status ${status.open ? "is-open" : "is-closed"} ${className}`} title={hours}>
      <i aria-hidden="true" />
      <b>{status.open ? "Open now" : "Closed"}</b>
      <small>{status.detail}</small>
    </span>
  );
}
