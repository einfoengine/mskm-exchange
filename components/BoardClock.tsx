"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const timeFmt = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
});
const dateFmt = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** Live Malaysia clock that also refreshes the board's rates every 60 seconds. */
export default function BoardClock() {
  const router = useRouter();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const first = setTimeout(() => setNow(new Date()), 0);
    const tick = setInterval(() => setNow(new Date()), 1000);
    const refresh = setInterval(() => router.refresh(), 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(tick);
      clearInterval(refresh);
    };
  }, [router]);

  return (
    <div className="board-clock" suppressHydrationWarning>
      <strong>{now ? timeFmt.format(now) : ""}</strong>
      <span>{now ? dateFmt.format(now) : ""}</span>
    </div>
  );
}
