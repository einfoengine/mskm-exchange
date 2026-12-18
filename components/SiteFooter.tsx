import Link from "next/link";
import BackToTop from "./BackToTop";
import Flag from "./Flag";
import { Logo } from "./Logo";
import OpenBadge from "./OpenBadge";
import Skyline from "./Skyline";
import type { HeaderRate } from "./SiteHeader";
import { IconArrowRight, IconChat, IconClock, IconMail, IconPhone, IconPin, IconShield } from "./icons";
import { formatRate, formatUnit } from "@/lib/currency";
import type { Settings } from "@/lib/db";
import { reveal } from "@/lib/reveal";

const EXPLORE = [
  { href: "/#rates", label: "Today's rates" },
  { href: "/#converter", label: "Currency converter" },
  { href: "/about", label: "About us" },
  { href: "/#visit", label: "Visit the shop" },
];

const HELP = [
  { href: "/#faq", label: "FAQ" },
  { href: "/#alert", label: "Rate alerts" },
  { href: "/board", label: "Rate board (TV)" },
  { href: "/contact", label: "Contact & reserve" },
];

export default function SiteFooter({
  settings: s,
  rates,
  updated,
}: {
  settings: Settings;
  rates: HeaderRate[];
  updated: string | null;
}) {
  const year = new Date().getFullYear();
  const wa = s.whatsapp ? `https://wa.me/${s.whatsapp}` : "";
  const tel = s.phone ? `tel:${s.phone.replace(/\s/g, "")}` : "";
  const maps = s.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}` : "";

  return (
    <footer className="site-footer">
      {/* Kuala Lumpur at night rising out of the page into the footer */}
      <div className="footer-sky" aria-hidden="true" {...reveal("fade")}>
        <Skyline className="footer-skyline" solid />
      </div>

      <div className="footer-body">
        <div className="footer-glow" aria-hidden="true" />
        <div className="container">
          {rates.length > 0 && (
            <div className="footer-rates" {...reveal("up")}>
              <div className="fr-label">
                <span>
                  <i className="live-dot" aria-hidden="true" /> Today in {s.baseCurrency}
                </span>
                <small>{updated ? `Updated ${updated}` : "We buy / We sell"}</small>
              </div>
              <ul className="fr-list">
                {rates.map((r) => (
                  <li key={r.code}>
                    <Flag code={r.code} size={26} />
                    <span className="fr-code">
                      <b>{r.code}</b>
                      {r.unit > 1 && <small>per {formatUnit(r.unit)}</small>}
                    </span>
                    <span className="fr-nums">
                      <span className="fr-buy" title="We buy">{formatRate(r.buy)}</span>
                      <span className="fr-sell" title="We sell">{formatRate(r.sell)}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <Link href="/#rates" className="fr-more">
                All rates <IconArrowRight />
              </Link>
            </div>
          )}

          <div className="footer-grid">
            <div className="footer-brand" {...reveal("up", 0)}>
              <Logo name={s.businessName} light />
              <p>{s.tagline}</p>
              {s.licenseNo && (
                <p className="footer-license">
                  <IconShield /> Licensed by Bank Negara Malaysia · <b>{s.licenseNo}</b>
                </p>
              )}
              <div className="f-social">
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="is-wa">
                    <IconChat />
                  </a>
                )}
                {tel && (
                  <a href={tel} aria-label="Call us">
                    <IconPhone />
                  </a>
                )}
                {s.email && (
                  <a href={`mailto:${s.email}`} aria-label="Email us">
                    <IconMail />
                  </a>
                )}
                {maps && (
                  <a href={maps} target="_blank" rel="noopener noreferrer" aria-label="Open in Google Maps">
                    <IconPin />
                  </a>
                )}
              </div>
            </div>

            <nav className="f-col" aria-label="Explore" {...reveal("up", 80)}>
              <h4>Explore</h4>
              <ul className="f-links">
                {EXPLORE.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav className="f-col" aria-label="Help" {...reveal("up", 160)}>
              <h4>Help</h4>
              <ul className="f-links">
                {HELP.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="f-col f-visit" {...reveal("up", 240)}>
              <h4>Visit us</h4>
              {s.openingHours && <OpenBadge hours={s.openingHours} className="on-dark" />}
              <ul className="footer-contact">
                {s.address && (
                  <li>
                    <IconPin /> <span>{s.address}</span>
                  </li>
                )}
                {s.openingHours && (
                  <li>
                    <IconClock /> <span>{s.openingHours}</span>
                  </li>
                )}
                {s.phone && (
                  <li>
                    <IconPhone /> <a href={tel}>{s.phone}</a>
                  </li>
                )}
                {s.email && (
                  <li>
                    <IconMail /> <a href={`mailto:${s.email}`}>{s.email}</a>
                  </li>
                )}
              </ul>
              {maps && (
                <a href={maps} className="f-directions" target="_blank" rel="noopener noreferrer">
                  Get directions <IconArrowRight />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="footer-wordmark" aria-hidden="true">
          {s.businessName}
        </div>

        <div className="footer-bottom-wrap">
          <div className="container footer-bottom">
            <span className="footer-legal">
              <span>
                © {year} {s.businessName}. All rights reserved.
              </span>
              <span className="footer-credit">
                Marketing &amp; development partner –{" "}
                <a href="https://vibely.digital" target="_blank" rel="noopener">
                  vibely.digital
                </a>
              </span>
            </span>
            <span className="footer-note">Rates are indicative and may change without notice. Made in Malaysia 🇲🇾</span>
            <BackToTop />
          </div>
        </div>
      </div>
    </footer>
  );
}
