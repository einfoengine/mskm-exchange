const fmt = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** Formats an ISO timestamp in Malaysia time, e.g. "19 Dec 2026, 3:45 pm". */
export function formatMYT(iso: string): string {
  return fmt.format(new Date(iso));
}

const short = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

/** Compact Malaysia time without the year, e.g. "19 Dec, 3:45 pm". */
export function formatMYTShort(iso: string): string {
  return short.format(new Date(iso));
}

export function latestUpdate(items: { updatedAt?: string }[]): string | null {
  return items.reduce<string | null>((max, c) => (c.updatedAt && (!max || c.updatedAt > max) ? c.updatedAt : max), null);
}
