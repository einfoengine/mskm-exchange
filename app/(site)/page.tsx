import Link from "next/link";
import Converter from "@/components/Converter";
import { Coin, DriftWord, Glyph, PxLayer, Ring } from "@/components/Decor";
import Flag from "@/components/Flag";
import HeroStage from "@/components/HeroStage";
import RateTable from "@/components/RateTable";
import ShopMap from "@/components/ShopMap";
import Skyline from "@/components/Skyline";
import RateAlertForm from "@/components/RateAlertForm";
import Ticker from "@/components/Ticker";
import {
  IconArrowRight,
  IconBell,
  IconBag,
  IconBolt,
  IconBriefcase,
  IconCalculator,
  IconChat,
  IconClock,
  IconEye,
  IconGlobe,
  IconId,
  IconMonitor,
  IconPhone,
  IconPin,
  IconPlane,
  IconShield,
} from "@/components/icons";
import { formatRate, formatUnit, type Currency } from "@/lib/currency";
import { getCurrencies, getSettings, getTrends } from "@/lib/db";
import { parsePin } from "@/lib/geo";
import { parallax, reveal } from "@/lib/reveal";
import { formatMYT, latestUpdate } from "@/lib/time";

export const dynamic = "force-dynamic";

const BASE_NAMES: Record<string, string> = { MYR: "Malaysian Ringgit" };

export default async function HomePage() {
  const [currencies, settings, trends] = await Promise.all([getCurrencies(), getSettings(), getTrends()]);
  const active = currencies.filter((c) => c.active);
  const base = settings.baseCurrency;
  const baseOption: Currency = { code: base, name: BASE_NAMES[base] ?? base, unit: 1, buy: 1, sell: 1, active: true };
  const options = [baseOption, ...active.filter((c) => c.code !== base)];
  const updated = latestUpdate(active);
  const popular = active.slice(0, 4);
  const wa = settings.whatsapp ? `https://wa.me/${settings.whatsapp}` : null;
  const pin = parsePin(settings.mapPin);
  const mapsLink = settings.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`
    : null;

  const find = (code: string) => active.find((c) => c.code === code);
  const services = [
    {
      tone: "blue",
      icon: <IconGlobe />,
      tag: "Exchange",
      title: "Over-the-counter exchange",
      text: `Buy or sell ${active.length}+ currencies, with a receipt for every transaction.`,
      rate: find("USD"),
      pill: "Walk-in",
    },
    {
      tone: "red",
      icon: <IconPlane />,
      tag: "Hajj & Umrah",
      title: "Riyal for pilgrims",
      text: "Get your Saudi Riyal ready before the journey. Reserve ahead for larger amounts.",
      rate: find("SAR"),
      pill: "Reserve ahead",
    },
    {
      tone: "yellow",
      icon: <IconBag />,
      tag: "Holiday",
      title: "Travel cash in one stop",
      text: "Baht, Yen, Won, Rupiah and more for your next trip around Asia and beyond.",
      rate: find("THB"),
      pill: "Asia & beyond",
    },
    {
      tone: "blue",
      icon: <IconBriefcase />,
      tag: "Business & bulk",
      title: "Larger amounts by appointment",
      text: "Message us ahead and we will prepare the cash, counted and ready for pickup.",
      rate: find("SGD"),
      pill: "Pre-order",
    },
  ];

  const faqs = [
    {
      q: "Are the rates on this website final?",
      a: "Rates move with the market and are updated throughout the day. The rate shown at the counter when you exchange is the one that applies. To hold a rate for a larger amount, message us first.",
    },
    {
      q: "What do I need to bring?",
      a: "Please bring your MyKad or passport. Identification may be required for money-changing transactions in line with Bank Negara Malaysia regulations.",
    },
    {
      q: "What is the difference between “We buy” and “We sell”?",
      a: `“We buy” is the rate we pay when you sell foreign currency to us. “We sell” is the rate you pay to buy foreign currency from us. Both are shown in ${base}.`,
    },
    {
      q: "Why are some currencies quoted per 100 or 1,000?",
      a: "Currencies with small unit values, such as the Japanese Yen or Indonesian Rupiah, are quoted per 100 or 1,000 units so the rate is easier to read. The converter handles this for you.",
    },
    {
      q: "Can I reserve a large amount in advance?",
      a: wa
        ? "Yes. Use the converter, then tap “Reserve this rate on WhatsApp” and we will confirm availability before you come in."
        : "Yes. Send us a message through the contact page and we will confirm availability before you come in.",
    },
  ];

  const features = [
    {
      icon: <IconEye />,
      title: "Transparent pricing",
      text: "Both our buying and selling rates are published, so you know the exact spread before you visit.",
      link: { href: "#rates", label: "See today's rates" },
    },
    {
      icon: <IconBell />,
      title: "Rate alerts",
      text: "Set the rate you want and relax. We will message you when it hits, so you never miss a good moment.",
      link: { href: "#alert", label: "Set an alert" },
    },
    {
      icon: <IconBolt />,
      title: "Quick counter service",
      text: "Check the rate online, walk in, and be on your way. Larger amounts can be prepared in advance.",
      link: { href: "#how", label: "How it works" },
    },
    {
      icon: <IconShield />,
      title: "Safe & compliant",
      text: `${
        settings.licenseNo
          ? `Licensed by Bank Negara Malaysia (licence no. ${settings.licenseNo}).`
          : "We follow Bank Negara Malaysia requirements for every transaction."
      } Every exchange comes with a receipt.`,
      link: { href: "#visit", label: "Visit us" },
    },
  ];

  const steps = [
    { icon: <IconCalculator className="step-icon" />, title: "Check the rate", text: "Use the live rate table or converter to see what you will pay or receive." },
    { icon: <IconChat className="step-icon" />, title: "Reserve if needed", text: "For larger amounts, message us and we will set the cash aside for you." },
    { icon: <IconId className="step-icon" />, title: "Visit the counter", text: "Bring your MyKad or passport, exchange your money and get a receipt." },
  ];

  return (
    <>
      {/* ---------------- Hero: exactly one screen (header + hero + ticker = 100vh) ---------------- */}
      <section className="hero" data-scroll-vars="sy pointer">
        <div className="hero-panel" aria-hidden="true">
          <div className="hero-pattern" />
          <Skyline className="hero-skyline" />
        </div>

        <div className="container hero-main">
          <div className="hero-copy">
            {settings.notice && <div className="hero-notice" {...reveal("fade")}>{settings.notice}</div>}
            <span className="eyebrow-pill" {...reveal("up", 0)}>
              <span className="live-dot" /> Live rates{updated ? ` · Updated ${formatMYT(updated)}` : ""}
            </span>
            <h1>
              <span className="line" {...reveal("up", 100)}>Exchange money</span>
              <span className="line" {...reveal("up", 200)}>at rates</span>
              <span className="line gold-text" {...reveal("up", 300)}>you can trust.</span>
            </h1>
            <p className="hero-lead" {...reveal("up", 420)}>
              {active.length}+ currencies with buy and sell rates shown openly, right here in Malaysia.
            </p>

            <div className="hero-card" id="converter" {...reveal("tilt", 520)}>
              <Converter options={options} base={base} whatsapp={settings.whatsapp} businessName={settings.businessName} />
            </div>
            <div className="hero-links" {...reveal("fade", 700)}>
              <Link href="#rates">See all {active.length} rates <IconArrowRight /></Link>
              <Link href="#visit">Find our shop <IconArrowRight /></Link>
            </div>
          </div>

          <HeroStage
            featured={popular}
            trend={trends[popular[0]?.code] ?? []}
            base={base}
            updatedLabel={updated ? formatMYT(updated) : null}
          />
        </div>

        <Ticker currencies={active} trends={trends} base={base} />
      </section>

      {/* ---------------- Rates ---------------- */}
      <section className="section" id="rates">
        <PxLayer>
          <Glyph char="$" speed={0.22} size="15rem" left="-2%" top="4%" />
          <Glyph char="€" speed={0.42} size="10rem" right="1%" top="40%" tone="red" hideSm />
          <Glyph char="¥" speed={0.12} size="8rem" left="5%" bottom="3%" tone="gold" hideSm />
          <Coin speed={0.55} size={70} right="7%" top="7%" hideSm />
        </PxLayer>
        <div className="container">
          <div className="section-head">
            <div {...reveal("left")}>
              <span className="eyebrow">Kadar hari ini · Today&apos;s rates</span>
              <h2>Live buy &amp; sell rates</h2>
              <p>
                All rates in {base} per unit shown.
                {updated && <> Last updated <strong>{formatMYT(updated)}</strong> (Malaysia time).</>}
              </p>
            </div>
            <div {...reveal("right", 150)}>
              <Link href="/board" className="btn btn-outline" target="_blank">
                <IconMonitor /> Full-screen rate board
              </Link>
            </div>
          </div>
          {active.length === 0 ? (
            <p className="empty-note">Rates will be published shortly.</p>
          ) : (
            <div {...reveal("up", 100)}>
              <RateTable currencies={active} trends={trends} base={base} whatsapp={settings.whatsapp} businessName={settings.businessName} />
            </div>
          )}
        </div>
      </section>

      {/* ---------------- Why ---------------- */}
      <section className="section section-tint">
        <PxLayer>
          <Coin speed={0.35} size={96} left="3%" top="16%" />
          <Coin label="$" speed={0.6} size={58} right="5%" top="10%" silver />
          <Ring speed={0.2} size={340} right="-7%" bottom="-12%" tone="gold" hideSm />
          <Glyph char="£" speed={0.3} size="11rem" right="9%" bottom="0%" hideSm />
        </PxLayer>
        <div className="container">
          <div className="section-head center" {...reveal("up")}>
            <div>
              <h2>Why {settings.businessName}?</h2>
              <p>Everything you need to change money with confidence.</p>
            </div>
          </div>
          <div className="features">
            {features.map((f, i) => (
              <div className="feature" key={f.title} {...reveal("up", i * 120)}>
                <span className="feature-icon">{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
                <Link href={f.link.href} className="feature-link">
                  {f.link.label} <IconArrowRight />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- How ---------------- */}
      <section className="section" id="how">
        <PxLayer>
          <DriftWord text="CARA MUDAH" speed={0.45} top="6%" left="-8%" />
          <Coin label="¥" speed={0.5} size={62} right="6%" bottom="12%" silver hideSm />
          <Ring speed={0.3} size={180} left="4%" bottom="6%" tone="red" hideSm />
        </PxLayer>
        <div className="container">
          <div className="section-head center" {...reveal("up")}>
            <div>
              <h2>Exchange in three easy steps</h2>
              <p>Cara mudah: from checking the rate to cash in hand.</p>
            </div>
          </div>
          <ol className="steps" {...reveal("fade")}>
            {steps.map((st, i) => (
              <li key={st.title} {...reveal("zoom", 150 + i * 220)}>
                <span className="step-num">{i + 1}</span>
                {st.icon}
                <h3>{st.title}</h3>
                <p>{st.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------- Rate alert band ---------------- */}
      <section className="band" id="alert">
        <span className="band-stripes" aria-hidden="true" {...parallax(0.15)} />
        <PxLayer>
          <Coin speed={0.45} size={92} left="45%" top="10%" hideSm />
          <Coin label="$" speed={0.75} size={54} left="38%" bottom="14%" silver hideSm />
          <Glyph char="RM" speed={0.25} size="15rem" left="-2%" bottom="-10%" tone="light" />
        </PxLayer>
        <div className="container band-inner">
          <div className="band-copy" {...reveal("left")}>
            <h2>
              <span>Never miss</span> the <em>best rate</em> again!
            </h2>
            <p>
              Tell us the rate you are waiting for. When our board reaches it, we will message you on WhatsApp or by
              email, so you can come in at the right moment.
            </p>
            <ul className="band-points">
              <li><IconBell /> Free, no obligation</li>
              <li><IconChat /> Alert by WhatsApp or email</li>
              <li><IconGlobe /> Any currency on our board</li>
            </ul>
          </div>
          {active.length > 0 && (
            <div {...reveal("right", 150)}>
              <RateAlertForm currencies={active} base={base} />
            </div>
          )}
        </div>
      </section>

      {/* ---------------- Services ---------------- */}
      <section className="section services-section">
        <div className="angles" aria-hidden="true">
          <span className="angle a1" {...reveal("right")} {...parallax(0.14)} />
          <span className="angle a2" {...reveal("left", 150)} {...parallax(-0.1)} />
        </div>
        <PxLayer>
          <Coin label="€" speed={0.5} size={66} left="6%" top="14%" silver hideSm />
          <Glyph char="₩" speed={0.3} size="9rem" right="4%" top="2%" tone="red" hideSm />
        </PxLayer>
        <div className="container">
          <div className="section-head center" {...reveal("up")}>
            <div>
              <h2>We have more for you</h2>
              <p>Whatever the trip or the reason, we have the currency ready.</p>
            </div>
          </div>
          <div className="services">
            {services.map((sv, i) => (
              <article className="service" key={sv.title} {...reveal("up", i * 130)}>
                <div className={`service-top ${sv.tone}`}>
                  <span className="service-icon">{sv.icon}</span>
                  {sv.rate && <Flag code={sv.rate.code} size={34} />}
                </div>
                <div className="service-body">
                  <span className="service-tag">{sv.tag}</span>
                  <h3>{sv.title}</h3>
                  <p>{sv.text}</p>
                  <span className="service-pill">
                    {sv.rate
                      ? `${sv.rate.unit > 1 ? formatUnit(sv.rate.unit) + " " : ""}${sv.rate.code} · ${base} ${formatRate(sv.rate.sell)}`
                      : sv.pill}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Visit ---------------- */}
      {pin ? (
      <section className="section section-tint" id="visit">
        <PxLayer>
          <DriftWord text="CYBERJAYA" speed={0.4} top="3%" left="18%" />
        </PxLayer>
        <div className="container">
          <div className="section-head">
            <div {...reveal("left")}>
              <span className="eyebrow">Kunjungi kami · Visit us</span>
              <h2>Find us in seconds</h2>
              <p>Drag, tilt and zoom the map, check how far you are, then open directions in the app you use.</p>
            </div>
          </div>
          <div className="visit-stage" {...reveal("zoom", 120)}>
            <ShopMap
              name={settings.businessName}
              address={settings.address}
              hours={settings.openingHours}
              phone={settings.phone}
              whatsapp={settings.whatsapp}
              pin={pin}
            />
          </div>
        </div>
      </section>
      ) : (
      <section className="section section-tint" id="visit">
        <PxLayer>
          <DriftWord text="CYBERJAYA" speed={0.4} top="3%" left="18%" />
        </PxLayer>
        <div className="container visit-grid">
          <div className="visit-card" {...reveal("left")}>
            <span className="eyebrow">Kunjungi kami · Visit us</span>
            <h2>Come see us at the counter</h2>
            <ul className="visit-list">
              {settings.address && (
                <li><span className="vi"><IconPin /></span><div><strong>Address</strong><p>{settings.address}</p></div></li>
              )}
              {settings.openingHours && (
                <li><span className="vi"><IconClock /></span><div><strong>Opening hours</strong><p>{settings.openingHours}</p></div></li>
              )}
              {settings.phone && (
                <li><span className="vi"><IconPhone /></span><div><strong>Phone</strong><p><a href={`tel:${settings.phone.replace(/\s/g, "")}`}>{settings.phone}</a></p></div></li>
              )}
            </ul>
            <div className="hero-actions">
              {mapsLink && (
                <a href={mapsLink} className="btn btn-primary" target="_blank" rel="noopener noreferrer">
                  <IconPin /> Get directions
                </a>
              )}
              {wa && (
                <a href={wa} className="btn btn-whatsapp" target="_blank" rel="noopener noreferrer">
                  <IconChat /> WhatsApp
                </a>
              )}
              {!mapsLink && !wa && (
                <Link href="/contact" className="btn btn-primary">Contact us</Link>
              )}
            </div>
          </div>
          <div className="map-card" {...reveal("right", 150)}>
            {settings.address ? (
              <iframe
                title={`Map to ${settings.businessName}`}
                src={`https://www.google.com/maps?q=${encodeURIComponent(settings.address)}&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="map-placeholder">
                <Skyline className="map-skyline" />
                <span>Cyberjaya · Selangor</span>
              </div>
            )}
          </div>
        </div>
      </section>
      )}

      {/* ---------------- FAQ ---------------- */}
      <section className="section" id="faq">
        <PxLayer>
          <Glyph char="?" speed={0.32} size="16rem" left="4%" top="8%" tone="gold" />
          <Glyph char="?" speed={0.14} size="9rem" right="7%" bottom="6%" hideSm />
        </PxLayer>
        <div className="container faq-wrap">
          <div className="section-head center" {...reveal("up")}>
            <div>
              <h2>Good to know</h2>
              <p>Soalan lazim: answers to the questions we hear most.</p>
            </div>
          </div>
          <div className="faq">
            {faqs.map((f, i) => (
              <details key={f.q} {...reveal("up", i * 80)}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Closing CTA ---------------- */}
      <section className="container">
        <div className="cta" {...reveal("zoom")}>
          <div className="hero-pattern" aria-hidden="true" />
          <span className="cta-plane" aria-hidden="true" {...parallax(0.55, { axis: "x" })}>
            <IconPlane />
          </span>
          <div>
            <h2>Travelling soon? Get your currency sorted today.</h2>
            <p>Check the latest rate, then drop by or message us to reserve.</p>
          </div>
          <div className="hero-actions" style={{ marginTop: 0 }}>
            {wa ? (
              <a href={wa} className="btn btn-red btn-lg btn-shine" target="_blank" rel="noopener noreferrer">
                <IconChat /> WhatsApp us
              </a>
            ) : (
              <Link href="/contact" className="btn btn-red btn-lg btn-shine">Contact us <IconArrowRight /></Link>
            )}
            <Link href="/board" className="btn btn-ghost btn-lg" target="_blank">
              <IconMonitor /> Rate board
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
