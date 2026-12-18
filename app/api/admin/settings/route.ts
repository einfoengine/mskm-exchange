import { formatPin, parsePin } from "@/lib/geo";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { denyIfNotAdmin } from "@/lib/auth";
import { CODE_RE } from "@/lib/currency";
import { getSettings, saveSettings, type Settings } from "@/lib/db";

const TEXT_FIELDS = ["tagline", "phone", "email", "address", "openingHours", "licenseNo", "notice", "aboutText"] as const;
const MAX_LENGTH: Partial<Record<(typeof TEXT_FIELDS)[number], number>> = { aboutText: 4000 };

export async function PUT(req: Request) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;

  const body = (await req.json().catch(() => null)) as Partial<Record<keyof Settings, unknown>> | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  const businessName = String(body.businessName ?? "").trim();
  const baseCurrency = String(body.baseCurrency ?? "").trim().toUpperCase();
  if (!businessName || businessName.length > 120) {
    return NextResponse.json({ error: "Business name is required (max 120 characters)" }, { status: 422 });
  }
  if (!CODE_RE.test(baseCurrency)) {
    return NextResponse.json({ error: "Base currency must be a 3-letter code (e.g. MYR)" }, { status: 422 });
  }

  // WhatsApp links need the number in international format without symbols, e.g. 60123456789.
  const whatsapp = String(body.whatsapp ?? "").replace(/[^\d]/g, "");
  if (whatsapp && (whatsapp.length < 8 || whatsapp.length > 15)) {
    return NextResponse.json(
      { error: "WhatsApp number should be in international format, e.g. 60123456789" },
      { status: 422 },
    );
  }

  // Map pin: "latitude, longitude" as Google Maps copies it. Stored normalised.
  const pinText = String(body.mapPin ?? "").trim();
  const pin = pinText ? parsePin(pinText) : null;
  if (pinText && !pin) {
    return NextResponse.json(
      { error: "Map pin should be latitude, longitude, e.g. 3.147920, 101.695310 (copy it from Google Maps)" },
      { status: 422 },
    );
  }
  const mapPin = pin ? formatPin(pin) : "";

  const current = await getSettings();
  const next: Settings = { ...current, businessName, baseCurrency, whatsapp, mapPin };
  for (const field of TEXT_FIELDS) {
    const value = String(body[field] ?? "").trim();
    const max = MAX_LENGTH[field] ?? 500;
    if (value.length > max) {
      return NextResponse.json({ error: `${field} is too long (max ${max} characters)` }, { status: 422 });
    }
    next[field] = value;
  }

  await saveSettings(next);
  revalidatePath("/", "layout");
  revalidatePath("/about");
  return NextResponse.json({ settings: next });
}
