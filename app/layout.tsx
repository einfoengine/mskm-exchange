import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/db";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const description = `${s.businessName}: live foreign currency exchange rates in Malaysia. ${s.tagline}`;
  return {
    metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
    title: { default: `${s.businessName} · Money Changer Malaysia`, template: `%s · ${s.businessName}` },
    description,
    openGraph: { title: `${s.businessName} · Live exchange rates`, description, locale: "en_MY", type: "website" },
  };
}

export const viewport: Viewport = { themeColor: "#0b1b4d" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-MY" className={sans.variable} suppressHydrationWarning>
      <head>
        {/* Hide reveal targets before first paint (only when JS runs and motion is allowed). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "if(!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('reveal-ready');" +
              // Safety net: if the motion script never starts, show everything rather than leave it hidden.
              "setTimeout(function(){if(!window.__mskmMotion)document.documentElement.classList.remove('reveal-ready')},3000)}",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
