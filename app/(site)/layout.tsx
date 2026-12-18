import type { ReactNode } from "react";
import Link from "next/link";
import MotionFX from "@/components/MotionFX";
import SiteHeader from "@/components/SiteHeader";
import { Logo } from "@/components/Logo";
import { IconChat, IconClock, IconMail, IconPhone, IconPin } from "@/components/icons";
import { getSettings } from "@/lib/db";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const s = await getSettings();
  const year = new Date().getFullYear();

  return (
    <>
      <MotionFX />
      <SiteHeader name={s.businessName} whatsapp={s.whatsapp} />
      <main>{children}</main>

      <footer className="site-footer">
        <div className="songket-line" aria-hidden="true" />
        <div className="container footer-grid">
          <div className="footer-brand">
            <Logo name={s.businessName} light />
            <p>{s.tagline}</p>
            {s.licenseNo && (
              <p className="license">Licensed money changer · Bank Negara Malaysia licence no. {s.licenseNo}</p>
            )}
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              <li><Link href="/#rates">Today&apos;s rates</Link></li>
              <li><Link href="/#converter">Currency converter</Link></li>
              <li><Link href="/about">About us</Link></li>
              <li><Link href="/#alert">Rate alerts</Link></li>
              <li><Link href="/#faq">FAQ</Link></li>
              <li><Link href="/board">Rate board display</Link></li>
              <li><Link href="/contact">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h4>Visit us</h4>
            <ul className="footer-contact">
              {s.address && <li><IconPin /> {s.address}</li>}
              {s.openingHours && <li><IconClock /> {s.openingHours}</li>}
              {s.phone && <li><IconPhone /> <a href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a></li>}
              {s.whatsapp && (
                <li><IconChat /> <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp +{s.whatsapp}</a></li>
              )}
              {s.email && <li><IconMail /> <a href={`mailto:${s.email}`}>{s.email}</a></li>}
            </ul>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© {year} {s.businessName}. All rights reserved.</span>
          <span>Rates shown are indicative and may change without notice.</span>
        </div>
      </footer>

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
