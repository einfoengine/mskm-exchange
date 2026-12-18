import { NextResponse } from "next/server";
import { getCurrencies, getSettings } from "@/lib/db";

// Public JSON feed of active rates, e.g. for other websites, apps or a shop display.
export const dynamic = "force-dynamic";

export async function GET() {
  const [currencies, settings] = await Promise.all([getCurrencies(), getSettings()]);
  return NextResponse.json({
    base: settings.baseCurrency,
    note: "buy and sell are quoted in the base currency per `unit` of each currency",
    rates: currencies
      .filter((c) => c.active)
      .map(({ code, name, unit, buy, sell }) => ({ code, name, unit, buy, sell })),
    updatedAt: currencies.reduce<string | null>(
      (latest, c) => (c.updatedAt && (!latest || c.updatedAt > latest) ? c.updatedAt : latest),
      null,
    ),
  });
}
