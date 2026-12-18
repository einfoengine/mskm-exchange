import { NextResponse } from "next/server";
import { addAlert, getCurrencies } from "@/lib/db";

const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  if (clean(body.website, 100)) return NextResponse.json({ ok: true }); // honeypot

  const name = clean(body.name, 100);
  const contact = clean(body.contact, 120);
  const code = clean(body.code, 3).toUpperCase();
  const side = body.side === "sell" ? "sell" : "buy";
  const target = Number(clean(body.target, 20));

  if (!name) return NextResponse.json({ error: "Please enter your name" }, { status: 422 });
  if (contact.replace(/[^\d]/g, "").length < 8 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
    return NextResponse.json({ error: "Please enter a WhatsApp number or email so we can alert you" }, { status: 422 });
  }
  const currency = (await getCurrencies()).find((c) => c.code === code && c.active);
  if (!currency) return NextResponse.json({ error: "Please choose a currency" }, { status: 422 });
  if (!Number.isFinite(target) || target <= 0 || target > 10_000_000) {
    return NextResponse.json({ error: "Please enter a valid target rate" }, { status: 422 });
  }

  await addAlert({ name, contact, code, side, target: Math.round(target * 1e6) / 1e6 });
  return NextResponse.json({ ok: true });
}
