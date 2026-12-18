import type { ReactNode } from "react";
import MotionFX from "@/components/MotionFX";
import SiteHeader, { type HeaderRate } from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import MobileActions from "@/components/MobileActions";
import { directionLinks, parsePin } from "@/lib/geo";
import { IconChat } from "@/components/icons";
import { getCurrencies, getSettings } from "@/lib/db";
import { formatMYTShort, latestUpdate } from "@/lib/time";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const [s, currencies] = await Promise.all([getSettings(), getCurrencies()]);
  const active = currencies.filter((c) => c.active && c.code !== s.baseCurrency);
  const headerRates: HeaderRate[] = active
    .slice(0, 6)
    .map(({ code, name, unit, buy, sell }) => ({ code, name, unit, buy, sell }));
  const updatedIso = latestUpdate(active);
  const updated = updatedIso ? formatMYTShort(updatedIso) : null;
  const pin = parsePin(s.mapPin);
  const directions = pin
    ? directionLinks(pin).google
    : s.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}`
      : "/#visit";

  return (
    <>
      <MotionFX />
      <SiteHeader
        name={s.businessName}
        whatsapp={s.whatsapp}
        phone={s.phone}
        hours={s.openingHours}
        rates={headerRates}
        updated={updated}
      />
      <main>{children}</main>

      <SiteFooter settings={s} rates={headerRates} updated={updated} />
      <MobileActions phone={s.phone} whatsapp={s.whatsapp} directions={directions} />

      {s.whatsapp && (
        <a
          className="wa-fab"
          href={`https://wa.me/${s.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp"
        >
          <IconChat />
        </a>
      )}
    </>
  );
}
