"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { IconChat, IconClose, IconMenu } from "./icons";

const LINKS = [
  { href: "/#rates", label: "Rates" },
  { href: "/#converter", label: "Converter" },
  { href: "/about", label: "About us" },
  { href: "/#visit", label: "Visit us" },
  { href: "/contact", label: "Contact" },
];

export default function SiteHeader({ name, whatsapp }: { name: string; whatsapp: string }) {
  const [open, setOpen] = useState(false);
  const [floating, setFloating] = useState(false);
  const [hidden, setHidden] = useState(false);

  // At the top: full-width bar. Once scrolled: a floating pill 5px from the top that slides
  // away while scrolling down and drops back in when scrolling up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setFloating(y > 90);
      if (Math.abs(y - last) > 6) {
        setHidden(y > last && y > 240);
        last = y;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`site-header ${floating ? "floating" : ""} ${hidden && !open ? "hidden" : ""}`}>
      <div className="container header-inner">
        <Link href="/" className="logo-link" onClick={() => setOpen(false)} aria-label={`${name} home`}>
          <Logo name={name} />
        </Link>
        <nav className={`main-nav ${open ? "open" : ""}`} aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          {whatsapp ? (
            <a className="btn btn-gold btn-sm" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">
              <IconChat /> WhatsApp us
            </a>
          ) : (
            <Link className="btn btn-gold btn-sm" href="/contact" onClick={() => setOpen(false)}>
              Get in touch
            </Link>
          )}
        </nav>
        <button
          type="button"
          className="menu-toggle"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <IconClose /> : <IconMenu />}
        </button>
      </div>
    </header>
  );
}
