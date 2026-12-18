/**
 * Works out "open now / closed" from the free-text opening hours in Business settings,
 * e.g. "Mon–Sun, 10:00 am – 10:00 pm", "Mon-Sat 9am to 9pm", "Daily 10:00 – 22:00".
 * Deliberately conservative: anything it can't read with confidence (several time ranges,
 * a day list without a range, …) returns null and the status chip is simply not shown.
 */
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export type OpenStatus = { open: boolean; detail: string };

function toMinutes(h: number, m: number, ampm?: string): number {
  let hour = h % 12;
  if (!ampm) hour = h;
  else if (ampm.toLowerCase() === "pm") hour += 12;
  return hour * 60 + m;
}

function label(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function parseHours(text: string): { days: Set<number>; open: number; close: number } | null {
  const t = text.toLowerCase();

  let times: number[] = [];
  const ampm = [...t.matchAll(/(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)/g)];
  if (ampm.length) {
    times = ampm.map((m) => toMinutes(Number(m[1]), Number(m[2] ?? 0), m[3]));
  } else {
    times = [...t.matchAll(/\b(\d{1,2})[:.](\d{2})\b/g)].map((m) => toMinutes(Number(m[1]), Number(m[2])));
  }
  if (times.length !== 2 || times.some((x) => x > 24 * 60)) return null;

  const days = new Set<number>();
  const range = t.match(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?\s*(?:–|—|-|to|until)\s*(sun|mon|tue|wed|thu|fri|sat)[a-z]*/);
  const anyDay = /\b(sun|mon|tue|wed|thu|fri|sat)/.test(t);
  if (range) {
    const a = DAYS.indexOf(range[1]);
    const b = DAYS.indexOf(range[2]);
    for (let i = a; ; i = (i + 1) % 7) {
      days.add(i);
      if (i === b) break;
    }
    // "Mon–Sat …, Sun closed" style strings mention more than the range: don't guess.
    if (/closed/.test(t)) return null;
  } else if (anyDay) {
    return null;
  } else {
    for (let i = 0; i < 7; i++) days.add(i);
  }
  return { days, open: times[0], close: times[1] };
}

/** Status in Malaysia time (Asia/Kuala_Lumpur), or null when the hours can't be read. */
export function openStatus(text: string, now = new Date()): OpenStatus | null {
  const p = parseHours(text);
  if (!p) return null;

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kuala_Lumpur",
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((x) => x.type === type)?.value ?? "";
  const day = DAYS.indexOf(get("weekday").toLowerCase().slice(0, 3));
  const mins = Number(get("hour")) * 60 + Number(get("minute"));

  const overnight = p.close <= p.open;
  const openToday = p.days.has(day);
  const isOpen = openToday && (overnight ? mins >= p.open || mins < p.close : mins >= p.open && mins < p.close);

  if (isOpen) return { open: true, detail: `Until ${label(p.close)}` };
  if (openToday && mins < p.open) return { open: false, detail: `Opens ${label(p.open)}` };
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    if (p.days.has(d)) {
      const when = i === 1 ? "tomorrow" : DAYS[d][0].toUpperCase() + DAYS[d].slice(1);
      return { open: false, detail: `Opens ${when} ${label(p.open)}` };
    }
  }
  return null;
}
