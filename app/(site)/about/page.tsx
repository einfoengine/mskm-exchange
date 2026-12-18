import type { CSSProperties } from "react";
import Link from "next/link";
import CountUp from "@/components/CountUp";
import { Coin, DriftWord, Glyph, PxLayer, Ring } from "@/components/Decor";
import Flag from "@/components/Flag";
import Skyline from "@/components/Skyline";
import { IconArrowRight, IconBolt, IconChat, IconEye, IconShield } from "@/components/icons";
import { getCurrencies, getSettings } from "@/lib/db";
import { reveal } from "@/lib/reveal";

export const dynamic = "force-dynamic";
export const metadata = { title: "About us" };

const VALUES = [
  { icon: <IconShield />, malay: "Amanah", title: "Trust", text: "Your money is handled with care, counted in front of you, and every exchange comes with a receipt." },
  { icon: <IconEye />, malay: "Telus", title: "Transparency", text: "We publish both our buying and selling rates, so the spread is never a surprise." },
  { icon: <IconBolt />, malay: "Pantas", title: "Speed", text: "Check online, walk in, walk out. Larger amounts can be prepared before you arrive." },
  { icon: <IconChat />, malay: "Mesra", title: "Friendly service", text: "Ask us anything about rates, currencies or travel cash, in Bahasa Melayu or English." },
];

const SERVE = [
  "Holiday travellers",
  "Students going abroad",
  "Hajj & Umrah pilgrims",
  "Workers and families",
  "Visitors to Malaysia",
  "Businesses & traders",
];

export default async function AboutPage() {
  const [currencies, s] = await Promise.all([getCurrencies(), getSettings()]);
  const active = currencies.filter((c) => c.active);
  const paragraphs = s.aboutText.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const orbit = active.slice(0, 10);

  return (
    <>
      <section className="page-hero about-hero" data-scroll-vars="sy">
        <div className="hero-pattern" aria-hidden="true" />
        <Skyline className="page-hero-skyline" />
        <div className="container">
          <span className="eyebrow eyebrow-light" {...reveal("up")}>Tentang kami · About us</span>
          <h1 {...reveal("up", 100)}>Changing money, the honest way.</h1>
          <p {...reveal("up", 200)}>{s.tagline}</p>
        </div>
      </section>

      <section className="section">
        <PxLayer>
          <Glyph char="RM" speed={0.2} size="13rem" left="-3%" top="6%" />
          <Coin speed={0.5} size={74} right="4%" top="10%" hideSm />
        </PxLayer>
        <div className="container about-grid">
          <div className="about-story" {...reveal("left")}>
            <span className="eyebrow">Our story</span>
            <h2>Hello, we are {s.businessName}.</h2>
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            <div className="hero-actions">
              <Link href="/#rates" className="btn btn-red btn-shine">See today&apos;s rates <IconArrowRight /></Link>
              <Link href="/contact" className="btn btn-outline">Contact us</Link>
            </div>
          </div>

          <div className="orbit-wrap" {...reveal("zoom", 150)} aria-hidden="true">
            <div className="orbit-ring" />
            <div className="orbit-ring orbit-ring-2" />
            <div className="orbit-center">
              <Flag code="MY" size={120} />
              <strong>{s.baseCurrency}</strong>
            </div>
            <div className="orbit">
              {orbit.map((c, i) => (
                <span
                  key={c.code}
                  className="orbit-item"
                  style={{ "--a": `${(360 / orbit.length) * i}deg` } as CSSProperties}
                >
                  <span className="orbit-chip">
                    <Flag code={c.code} size={30} />
                    {c.code}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="stats">
        <div className="container stats-grid">
          <div className="stat" {...reveal("up")}>
            <strong><CountUp to={active.length} suffix="+" /></strong>
            <span>Currencies at the counter</span>
          </div>
          <div className="stat" {...reveal("up", 120)}>
            <strong><CountUp to={active.length * 2} /></strong>
            <span>Buy &amp; sell rates published</span>
          </div>
          <div className="stat" {...reveal("up", 240)}>
            <strong><CountUp to={100} suffix="%" /></strong>
            <span>Transactions with a receipt</span>
          </div>
          <div className="stat" {...reveal("up", 360)}>
            <strong>{s.licenseNo ? "BNM" : "MY"}</strong>
            <span>{s.licenseNo ? `Licence no. ${s.licenseNo}` : "Proudly Malaysian"}</span>
          </div>
        </div>
      </section>

      <section className="section section-tint">
        <PxLayer>
          <DriftWord text="AMANAH · TELUS" speed={0.4} top="4%" left="-6%" />
          <Ring speed={0.25} size={300} right="-6%" bottom="-10%" tone="gold" hideSm />
        </PxLayer>
        <div className="container">
          <div className="section-head center" {...reveal("up")}>
            <div>
              <h2>What we stand for</h2>
              <p>Four simple values behind every exchange at our counter.</p>
            </div>
          </div>
          <div className="features">
            {VALUES.map((v, i) => (
              <div className="feature value" key={v.title} {...reveal("up", i * 120)}>
                <span className="feature-icon">{v.icon}</span>
                <span className="value-malay">{v.malay}</span>
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <PxLayer>
          <Coin label="$" speed={0.55} size={60} left="5%" bottom="12%" silver hideSm />
          <Glyph char="€" speed={0.3} size="10rem" right="5%" top="4%" tone="red" hideSm />
        </PxLayer>
        <div className="container serve-grid">
          <div {...reveal("left")}>
            <span className="eyebrow">Who we serve</span>
            <h2 className="serve-title">Whoever you are, wherever you&apos;re going.</h2>
            <p className="muted">
              From a weekend in Bangkok to a semester in Melbourne or the journey to Makkah, we help you get the right
              currency at a fair rate.
            </p>
          </div>
          <ul className="serve-list">
            {SERVE.map((item, i) => (
              <li key={item} {...reveal("right", i * 90)}>
                <span className="serve-dot" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container">
        <div className="cta" {...reveal("zoom")}>
          <div className="hero-pattern" aria-hidden="true" />
          <div>
            <h2>
              {s.licenseNo
                ? `Licensed by Bank Negara Malaysia (licence no. ${s.licenseNo}).`
                : "Regulated, safe and straightforward."}
            </h2>
            <p>
              Money-changing in Malaysia is regulated by Bank Negara Malaysia. Please bring your MyKad or passport when
              you visit.
            </p>
          </div>
          <div className="hero-actions" style={{ marginTop: 0 }}>
            <Link href="/#visit" className="btn btn-gold btn-lg">Visit us <IconArrowRight /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
