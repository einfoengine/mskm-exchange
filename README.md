# MSKM · Money Changer

Website and back office for MSKM, a money changer in Malaysia. Built with Next.js (App Router, TypeScript) and Postgres, deployable on Vercel. The design uses the colours of the Jalur Gemilang (blue, red, yellow, white), a songket-style lattice motif and a Kuala Lumpur skyline.

## Features

**Public website**
- Hero with a live currency converter: searchable currency picker with flags, quick amounts, and the exact buy or sell rate applied.
- "Reserve this rate on WhatsApp" sends a pre-filled message with the amount and estimate.
- Scrolling rate ticker and a full rate table with flags, units, buy/sell rates, sparkline trends and % change since the last update.
- Sections for why choose us, how it works, services (Hajj & Umrah riyal, travel cash, bulk orders), a map with directions, FAQ, and a promo band.
- **Rate alerts**: customers pick a currency and a target rate and leave a WhatsApp number or email. The admin sees which alerts have been reached and notifies them in one click.
- **About page** (`/about`): story (editable in admin), values, who we serve, animated stats and an orbit of currencies around the ringgit.
- **Motion**: two-way scroll reveals (elements animate in and out from the direction you scroll), scroll and mouse parallax, a self-drawing flight path with an RM100-style origami plane, a counting converter result, a scroll progress bar, and a header that always stays at the top and turns into a floating pill once you scroll. All motion is off for visitors who prefer reduced motion.
- Contact page with an inquiry form.
- `/board`: a full-screen rate board for a TV in the shop, with a live Malaysia clock. It refreshes every minute.
- `/api/rates`: a public JSON feed. Social shares get a branded preview image.

**Admin (`/admin`, password protected)**
- **Rate sheet**: spreadsheet-style grid with code, name, unit (per 1, 100, 1,000…), buy, sell, active and row order. You can paste straight from Excel or Google Sheets, export CSV, and save. The first four active rows are featured on the homepage.
- **Header navigation**: a sliding highlight that follows the pointer and marks the section you are reading, a live rates preview under **Rates** (first 6 active currencies in sheet order), an *Open now / Closed* badge, and a full-screen mobile menu with quick rates and call / WhatsApp buttons.
- **Interactive shop map**: a 3D map (MapLibre + OpenFreeMap tiles, free, no API key) that flies in to the shop, with a custom pin, "How far am I?" and one-tap directions in Google Maps, Waze or Apple Maps. Set **Business settings → Map pin** to the shop's coordinates: in Google Maps right-click the shop, click the numbers to copy them, paste. Without a pin the Visit section shows the address map instead.
- **Conversion**: a WhatsApp **Reserve** button on every rate row (the message already names the currency and today's rate), a Call / Directions / WhatsApp bar fixed to the bottom of phone screens, and an Open now badge in the header, footer and map card.
- **Parallax**: decorative coins, currency symbols and words move at different depths in each section (`data-parallax`, see `components/Decor.tsx`).
- **Business settings**: name, tagline, base currency (MYR), phone, WhatsApp, email, address (drives the map), opening hours (written like `Mon–Sun, 10:00 am – 10:00 pm` or `Daily 10:00 – 22:00`, they drive the Open now badge in Malaysia time; the badge is hidden if the text can't be read, e.g. several time ranges), BNM licence number and a banner message.
- **Rate alerts**: reached alerts are listed first, with a WhatsApp or email "Notify" button.
- **Inquiries** from the contact form, and a **change history** of every rate change.

## Rate meaning

Rates are quoted in the base currency (MYR) per *unit* of each currency. For example, JPY per 100 and IDR per 1,000.

- **We buy**: what the shop pays when a customer sells that currency.
- **We sell**: what a customer pays to buy that currency.

The converter uses the buy rate for the currency the customer gives and the sell rate for the currency they receive (see `convertAmount` in `lib/currency.ts`).

## Pasting rates from a spreadsheet

Copy the cells, including a header row, and paste them into **Rate sheet → Paste from sheet**. Recognised headers are `code, name, unit, buy, sell, active`, in any order. Without a header, the order is `code, name, unit, buy, sell, active`. Exactly 4 columns are read as `code, name, buy, sell`.

## Run locally

```bash
npm install
cp .env.example .env.local   # then edit ADMIN_PASSWORD (and DATABASE_URL if you have one)
npm run dev
```

Open http://localhost:3000 for the site and http://localhost:3000/admin for the admin panel.
Without `DATABASE_URL`, data is kept in memory and resets when the server restarts.

## Deploy on Vercel

1. Push this folder to a GitHub repository and import it in Vercel.
2. Add a Postgres database: in the Vercel dashboard, open **Storage** → create **Neon Postgres** (or any Postgres). It sets `DATABASE_URL` for you. Any other Postgres works too; set `DATABASE_URL` yourself.
3. In **Project Settings → Environment Variables**, add:
   - `ADMIN_PASSWORD`: the password you will use at `/admin`
   - `SESSION_SECRET`: a long random string (for example from `openssl rand -hex 32`)
   - `SITE_URL` (optional): your domain, e.g. `https://mskm.com.my`, used for link previews
4. Deploy. The default build command (`next build`) needs no changes.
5. Open `/admin`, then fill in **Business settings** (WhatsApp, address, licence number) and replace the sample rates.

Notes:

- On Vercel, the app needs `DATABASE_URL`. Without it, rate changes are lost whenever the serverless instance restarts.
- The admin session lasts 12 hours. Sign out from the admin page to end it sooner.
- Rates shown on the home page are rendered per request, so a saved change shows up right away.

## Project layout

```
app/
  (site)/page.tsx          homepage (hero, converter, rates, services, FAQ…)
  (site)/contact/          contact page + inquiry form
  (site)/admin/            admin (login gate + panel)
  board/                   full-screen shop rate board
  api/                     rates feed, inquiries, admin endpoints
  opengraph-image.tsx      link preview image
components/                Converter, CurrencySelect, RateTable, Ticker, PlaneArt, Skyline, AdminPanel…
lib/
  currency.ts              validation, sheet parsing, conversion math (shared)
  db.ts                    Postgres storage (+ in-memory fallback), seed rates
  auth.ts                  password check + signed session cookie
public/flags/              flag SVGs from country-flag-icons (MIT, see LICENSE.txt)
```

## Possible next steps

- Commission or fee per transaction, and a transaction log.
- Email notifications for new inquiries.
- Multiple branches with separate rate sheets.
- Real-time rate feeds from a market data provider, applied with a margin.

### Map worker file

MapLibre draws the map in a Web Worker. `npm install` (postinstall) and every build copy that file from `node_modules` to `public/vendor/`, which is git-ignored. Nothing to do by hand, on Vercel or locally.
