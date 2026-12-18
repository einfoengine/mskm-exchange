import { NextResponse } from "next/server";
import { addInquiry } from "@/lib/db";

const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  // Honeypot: real visitors never fill the hidden "website" field.
  if (clean(body.website, 100)) return NextResponse.json({ ok: true });

  const name = clean(body.name, 100);
  const phone = clean(body.phone, 40);
  const email = clean(body.email, 120);
  const message = clean(body.message, 2000);

  if (!name) return NextResponse.json({ error: "Please enter your name" }, { status: 422 });
  if (!message) return NextResponse.json({ error: "Please enter a message" }, { status: 422 });
  if (!phone && !email) {
    return NextResponse.json({ error: "Please give a phone number or email so we can reply" }, { status: 422 });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Email address looks invalid" }, { status: 422 });
  }

  await addInquiry({ name, phone, email, message });
  return NextResponse.json({ ok: true });
}
