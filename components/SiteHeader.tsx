"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import Flag from "./Flag";
import { Logo } from "./Logo";
import { IconArrowRight, IconBell, IconChat, IconChevron, IconMonitor, IconPhone } from "./icons";
import { formatRate, formatUnit } from "@/lib/currency";
import { openStatus, type OpenStatus } from "@/lib/hours";

export type HeaderRate = { code: string; name: string; unit: number; buy: number; sell: number };

type NavLink = { href: string; label: string; hint: string; section?: string; page?: string };

const LINKS: NavLink[] = [
  { href: "/#rates", label: "Rates", hint: "Today's buy & sell board", section: "rates" },
  { href: "/#converter", label: "Converter", hint: "See what you'll get, instantly", section: "converter" },
  { href: "/about", label: "About us", hint: "Our story and promise", page: "/about" },
  { href: "/#visit", label: "Visit us", hint: "Map, hours and directions", section: "visit" },
  { href: "/contact", label: "Contact", hint: "Ask us or reserve cash", page: "/contact" },
];

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export default function SiteHeader({
  name,
  whatsapp,
  phone,
  hours,
  rates,
  updated,
}: {
  name: string;
  whatsapp: string;
  phone: string;
  hours: string;
  rates: HeaderRate[];
  updated: string | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [floating, setFloating] = useState(false);
  const [section, setSection] = useState<string | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [mega, setMega] = useState(false);
  const [status, setStatus] = useState<OpenStatus | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const megaTimer = useRef<number | undefined>(undefined);

  // Scroll: full bar at the top → floating pill once scrolled. The header never hides: it stays on screen.
  // Only scrollY is read here (no layout reads): getBoundingClientRect in a scroll handler forced an extra
  // style + layout pass every frame.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setFloating(window.scrollY > 90);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Homepage scroll-spy: which section crosses a reading line 40% down the screen. IntersectionObserver
  // does this off the main thread instead of measuring sections on every scroll frame.
  useEffect(() => {
    if (pathname !== "/") return;
    const ids = LINKS.map((l) => l.section).filter((x): x is string => Boolean(x));
    const els = ids.map((id) => document.getElementById(id)).filter((x): x is HTMLElement => Boolean(x));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setSection(e.target.id);
          else setSection((cur) => (cur === e.target.id ? null : cur));
        }
      },
      { rootMargin: "-40% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  // "Open now" is time-dependent, so it is worked out in the browser only (no hydration mismatch).
  useEffect(() => {
    const tick = () => setStatus(hours ? openStatus(hours) : null);
    const first = window.setTimeout(tick, 0);
    const every = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, [hours]);

  // Mobile menu: lock page scroll, close on Escape or when the screen grows past the breakpoint.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.classList.add("menu-open");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const mq = window.matchMedia("(min-width: 861px)");
    const onMq = () => mq.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onMq);
    return () => {
      root.classList.remove("menu-open");
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onMq);
    };
  }, [open]);

  // On the homepage a section only counts once the page has been scrolled (not while the hero is on top).
  const spied = floating ? section : null;
  const activeIndex = LINKS.findIndex((l) => (l.page ? pathname.startsWith(l.page) : pathname === "/" && l.section === spied));
  const target = hover ?? (activeIndex >= 0 ? activeIndex : null);

  // Sliding highlight: measure the target link and move the indicator there.
  const place = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const el = target !== null ? linkRefs.current[target] : null;
    if (!el) {
      track.style.setProperty("--io", "0");
      return;
    }
    track.style.setProperty("--ix", `${el.offsetLeft}px`);
    track.style.setProperty("--iw", `${el.offsetWidth}px`);
    track.style.setProperty("--io", "1");
  }, [target]);

  useIsoLayoutEffect(() => {
    place();
  }, [place, floating]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const ro = new ResizeObserver(() => place());
    ro.observe(track);
    return () => ro.disconnect();
  }, [place]);

  const openMega = () => {
    window.clearTimeout(megaTimer.current);
    setMega(true);
  };
  const closeMega = (delay = 160) => {
    window.clearTimeout(megaTimer.current);
    megaTimer.current = window.setTimeout(() => setMega(false), delay);
  };

  const close = () => {
    setOpen(false);
    setMega(false);
  };

  const cta = whatsapp
    ? { href: `https://wa.me/${whatsapp}`, label: "WhatsApp us", external: true }
    : { href: "/contact", label: "Get in touch", external: false };

  const statusChip = status && (
    <span className={`nav-status ${status.open ? "is-open" : "is-closed"}`} title={hours}>
      <i aria-hidden="true" />
      <b>{status.open ? "Open now" : "Closed"}</b>
      <small>{status.detail}</small>
    </span>
  );

  const ratesList = rates.length > 0 && (
    <ul className="mega-rates">
      {rates.map((r) => (
        <li key={r.code}>
          <Flag code={r.code} size={26} />
          <span className="mr-code">
            <b>{r.code}</b>
            <small>{r.unit > 1 ? `per ${formatUnit(r.unit)}` : r.name}</small>
          </span>
          <span className="mr-num mr-buy">{formatRate(r.buy)}</span>
          <span className="mr-num mr-sell">{formatRate(r.sell)}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <header
        data-scroll-vars="progress always"
        className={`site-header ${floating ? "floating" : ""} ${open ? "menu-is-open" : ""}`}
      >
        <div className="container header-inner">
          <span className="pill-fx" aria-hidden="true" />
          {/* Scroll progress: a flag-coloured border that gradually traces around the pill */}
          <svg className="pill-ring" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="pill-ring-g" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#cc0001" />
                <stop offset="0.55" stopColor="#e3141c" />
                <stop offset="1" stopColor="#ffcc00" />
              </linearGradient>
            </defs>
            <rect className="pill-ring-track" pathLength={100} />
            <rect className="pill-ring-fill" pathLength={100} />
          </svg>
          <Link href="/" className="logo-link" onClick={close} aria-label={`${name} home`}>
            <Logo name={name} />
          </Link>

          <nav className="main-nav" aria-label="Main">
            <div className="nav-track" ref={trackRef} onMouseLeave={() => setHover(null)}>
              <span className="nav-indicator" aria-hidden="true" />
              {LINKS.map((l, i) => {
                const isRates = l.section === "rates" && rates.length > 0;
                const link = (
                  <Link
                    key={l.href}
                    href={l.href}
                    ref={(el) => {
                      linkRefs.current[i] = el;
                    }}
                    className={`nav-link ${i === activeIndex ? "is-active" : ""}`}
                    aria-current={i === activeIndex ? (l.page ? "page" : "location") : undefined}
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    onClick={close}
                  >
                    {l.label}
                    {isRates && <IconChevron className="nav-caret" />}
                  </Link>
                );
                if (!isRates) return link;
                return (
                  <div
                    key={l.href}
                    className={`nav-item has-mega ${mega ? "mega-open" : ""}`}
                    onMouseEnter={openMega}
                    onMouseLeave={() => closeMega()}
                    onFocus={openMega}
                    onBlur={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) closeMega(0);
                    }}
                    onKeyDown={(e) => e.key === "Escape" && closeMega(0)}
                  >
                    {link}
                    <div className="mega" role="region" aria-label="Today's rates preview">
                      <div className="mega-head">
                        <div>
                          <strong>Today&apos;s rates</strong>
                          <span>
                            <i className="live-dot" aria-hidden="true" /> Live{updated ? ` · updated ${updated}` : " · MYR"}
                          </span>
                        </div>
                        <div className="mega-cols" aria-hidden="true">
                          <span>We buy</span>
                          <span>We sell</span>
                        </div>
                      </div>
                      {ratesList}
                      <div className="mega-foot">
                        <Link href="/#rates" onClick={close} className="mega-main">
                          All currencies <IconArrowRight />
                        </Link>
                        <Link href="/#alert" onClick={close}>
                          <IconBell /> Rate alert
                        </Link>
                        <Link href="/board" onClick={close}>
                          <IconMonitor /> Rate board
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {statusChip}

            <a
              className="btn btn-gold btn-sm nav-cta"
              href={cta.href}
              {...(cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {whatsapp && <IconChat />}
              <span>{cta.label}</span>
              <IconArrowRight className="nav-cta-arrow" />
            </a>
          </nav>

          <button
            type="button"
            className={`menu-toggle ${open ? "is-open" : ""}`}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            <span aria-hidden="true" />
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Mobile menu lives outside the header: the header's backdrop-filter would otherwise trap position:fixed. */}
      <div id="mobile-menu" className={`m-sheet ${open ? "is-open" : ""}`} aria-hidden={!open} inert={!open}>
        <div className="m-sheet-pattern" aria-hidden="true" />
        <div className="m-sheet-inner">
          <nav aria-label="Mobile">
            <ol className="m-links">
              {LINKS.map((l, i) => (
                <li key={l.href} style={{ "--i": i } as CSSProperties}>
                  <Link href={l.href} onClick={close} className={i === activeIndex ? "is-active" : ""}>
                    <span className="m-num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="m-text">
                      <b>{l.label}</b>
                      <small>{l.hint}</small>
                    </span>
                    <IconArrowRight className="m-arrow" />
                  </Link>
                </li>
              ))}
            </ol>
          </nav>

          {rates.length > 0 && (
            <div className="m-rates" style={{ "--i": LINKS.length } as CSSProperties}>
              <div className="m-rates-head">
                <span>
                  <i className="live-dot" aria-hidden="true" /> Live rates · MYR
                </span>
                <span>Buy / Sell</span>
              </div>
              <div className="m-rates-row">
                {rates.slice(0, 4).map((r) => (
                  <Link key={r.code} href="/#rates" onClick={close} className="m-rate">
                    <Flag code={r.code} size={22} />
                    <b>{r.code}</b>
                    <small>
                      {formatRate(r.buy)} / {formatRate(r.sell)}
                    </small>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="m-foot" style={{ "--i": LINKS.length + 1 } as CSSProperties}>
            {statusChip}
            <div className="m-actions">
              {phone && (
                <a className="btn btn-ghost" href={`tel:${phone.replace(/\s/g, "")}`} onClick={close}>
                  <IconPhone /> Call
                </a>
              )}
              <a
                className="btn btn-gold"
                href={cta.href}
                onClick={close}
                {...(cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                {whatsapp ? <IconChat /> : null} {cta.label}
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
