// Server-only data layer.
// - With DATABASE_URL (any Postgres: Neon, Vercel Postgres, Supabase, RDS...) data is stored in Postgres.
// - Without it, an in-memory store is used so the app still runs locally. On Vercel that store is
//   reset whenever the instance recycles, so set DATABASE_URL for production.

import { Pool, type PoolClient } from "pg";
import type { Currency } from "./currency";

export type Settings = {
  businessName: string;
  tagline: string;
  baseCurrency: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  openingHours: string;
  /** Map pin as "latitude, longitude" (copied from Google Maps). Empty = no interactive map. */
  mapPin: string;
  licenseNo: string;
  notice: string;
  /** About page story. Paragraphs separated by blank lines. */
  aboutText: string;
};

export type HistoryEntry = {
  id: number;
  code: string;
  unit: number | null;
  buy: number | null; // null = currency removed from the sheet
  sell: number | null;
  changedBy: string;
  changedAt: string;
};

export type Inquiry = {
  id: number;
  name: string;
  phone: string;
  email: string;
  message: string;
  createdAt: string;
};

/** A customer's request to be told when a rate reaches their target. */
export type RateAlert = {
  id: number;
  name: string;
  contact: string;
  code: string;
  side: "buy" | "sell"; // what the CUSTOMER wants to do with the foreign currency
  target: number; // MYR per the currency's unit
  createdAt: string;
};

/** Recent sell rates per 1 unit, oldest first, for trend arrows and sparklines. */
export type Trends = Record<string, number[]>;

export const DEFAULT_SETTINGS: Settings = {
  businessName: "MSKM",
  tagline: "Licensed money changer with fair, transparent rates.",
  baseCurrency: "MYR",
  phone: "",
  whatsapp: "",
  email: "",
  address: "Cyberjaya, 63000 Sepang, Selangor",
  openingHours: "Mon–Sun, 10:00 am – 10:00 pm",
  // Cyberjaya town centre (OpenStreetMap). Replace with the shop's exact spot in Admin → Business settings.
  mapPin: "2.933891, 101.645559",
  licenseNo: "",
  notice: "",
  aboutText:
    "MSKM is a money changer in Malaysia, serving travellers, students, pilgrims, workers and businesses who need foreign currency they can count on.\n\n" +
    "We keep things simple: clear buy and sell rates published every day, quick counter service, and a receipt for every transaction. Whether you are changing a little for a holiday or preparing a larger amount, we treat every customer the same way: honestly and with care.",
};

// Sample rates only (MYR per unit). Replace them from the admin Rate Sheet.
const SEED_CURRENCIES: Currency[] = [
  { code: "USD", name: "US Dollar", unit: 1, buy: 4.18, sell: 4.24, active: true },
  { code: "SGD", name: "Singapore Dollar", unit: 1, buy: 3.22, sell: 3.27, active: true },
  { code: "EUR", name: "Euro", unit: 1, buy: 4.86, sell: 4.95, active: true },
  { code: "GBP", name: "British Pound", unit: 1, buy: 5.58, sell: 5.7, active: true },
  { code: "AUD", name: "Australian Dollar", unit: 1, buy: 2.74, sell: 2.81, active: true },
  { code: "JPY", name: "Japanese Yen", unit: 100, buy: 2.78, sell: 2.86, active: true },
  { code: "CNY", name: "Chinese Yuan", unit: 1, buy: 0.58, sell: 0.595, active: true },
  { code: "THB", name: "Thai Baht", unit: 100, buy: 12.8, sell: 13.2, active: true },
  { code: "IDR", name: "Indonesian Rupiah", unit: 1000, buy: 0.255, sell: 0.268, active: true },
  { code: "HKD", name: "Hong Kong Dollar", unit: 1, buy: 0.533, sell: 0.546, active: true },
  { code: "SAR", name: "Saudi Riyal", unit: 1, buy: 1.1, sell: 1.14, active: true },
  { code: "AED", name: "UAE Dirham", unit: 1, buy: 1.13, sell: 1.17, active: true },
  { code: "INR", name: "Indian Rupee", unit: 100, buy: 4.75, sell: 5.0, active: true },
  { code: "BDT", name: "Bangladeshi Taka", unit: 100, buy: 3.35, sell: 3.55, active: true },
  { code: "PKR", name: "Pakistani Rupee", unit: 100, buy: 1.45, sell: 1.55, active: true },
  { code: "KRW", name: "South Korean Won", unit: 1000, buy: 2.95, sell: 3.1, active: true },
  { code: "PHP", name: "Philippine Peso", unit: 100, buy: 7.15, sell: 7.4, active: true },
  { code: "VND", name: "Vietnamese Dong", unit: 1000, buy: 0.16, sell: 0.172, active: true },
  { code: "NZD", name: "New Zealand Dollar", unit: 1, buy: 2.45, sell: 2.53, active: true },
  { code: "CHF", name: "Swiss Franc", unit: 1, buy: 5.2, sell: 5.32, active: true },
];

/* ------------------------------------------------------------------ */
/* In-memory fallback                                                  */
/* ------------------------------------------------------------------ */

type MemStore = {
  currencies: (Currency & { updatedAt: string })[];
  settings: Settings;
  history: HistoryEntry[]; // newest first
  inquiries: Inquiry[];
  alerts: RateAlert[];
  nextId: number;
};

const globalForStore = globalThis as unknown as { __mskmStore?: MemStore };

function mem(): MemStore {
  if (!globalForStore.__mskmStore) {
    const now = new Date().toISOString();
    let id = 1;
    globalForStore.__mskmStore = {
      currencies: SEED_CURRENCIES.map((c) => ({ ...c, updatedAt: now })),
      settings: { ...DEFAULT_SETTINGS },
      history: SEED_CURRENCIES.map((c) => ({
        id: id++,
        code: c.code,
        unit: c.unit,
        buy: c.buy,
        sell: c.sell,
        changedBy: "system",
        changedAt: now,
      })).reverse(),
      inquiries: [],
      alerts: [],
      nextId: id,
    };
  }
  return globalForStore.__mskmStore;
}

/* ------------------------------------------------------------------ */
/* Postgres                                                            */
/* ------------------------------------------------------------------ */

export function storageMode(): "postgres" | "memory" {
  return process.env.DATABASE_URL ? "postgres" : "memory";
}

let pool: Pool | null = null;
let schemaReady: Promise<void> | null = null;

function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 3, // keep serverless connection usage small
      // Managed Postgres providers require TLS. Set DATABASE_SSL=disable for a local server without TLS.
      ssl: process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: false },
    });
  }
  return pool;
}

async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const db = getPool();
      await db.query(`
        CREATE TABLE IF NOT EXISTS currencies (
          code        TEXT PRIMARY KEY,
          name        TEXT NOT NULL,
          unit        INT NOT NULL DEFAULT 1,
          buy         NUMERIC(14,6) NOT NULL,
          sell        NUMERIC(14,6) NOT NULL,
          active      BOOLEAN NOT NULL DEFAULT TRUE,
          sort_order  INT NOT NULL DEFAULT 0,
          updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        ALTER TABLE currencies ADD COLUMN IF NOT EXISTS unit INT NOT NULL DEFAULT 1;
        CREATE TABLE IF NOT EXISTS rate_history (
          id          BIGSERIAL PRIMARY KEY,
          code        TEXT NOT NULL,
          unit        INT,
          buy         NUMERIC(14,6),
          sell        NUMERIC(14,6),
          changed_by  TEXT NOT NULL,
          changed_at  TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        ALTER TABLE rate_history ADD COLUMN IF NOT EXISTS unit INT;
        CREATE INDEX IF NOT EXISTS rate_history_code_id ON rate_history (code, id DESC);
        CREATE TABLE IF NOT EXISTS settings (
          key    TEXT PRIMARY KEY,
          value  JSONB NOT NULL
        );
        CREATE TABLE IF NOT EXISTS rate_alerts (
          id          BIGSERIAL PRIMARY KEY,
          name        TEXT NOT NULL,
          contact     TEXT NOT NULL,
          code        TEXT NOT NULL,
          side        TEXT NOT NULL CHECK (side IN ('buy', 'sell')),
          target      NUMERIC(14,6) NOT NULL,
          created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS inquiries (
          id          BIGSERIAL PRIMARY KEY,
          name        TEXT NOT NULL,
          phone       TEXT NOT NULL DEFAULT '',
          email       TEXT NOT NULL DEFAULT '',
          message     TEXT NOT NULL,
          created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);

      const count = await db.query("SELECT COUNT(*)::int AS n FROM currencies");
      if (count.rows[0].n === 0) {
        for (const [i, c] of SEED_CURRENCIES.entries()) {
          await db.query(
            `INSERT INTO currencies (code, name, unit, buy, sell, active, sort_order)
             VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING`,
            [c.code, c.name, c.unit, c.buy, c.sell, c.active, i],
          );
          await db.query(
            "INSERT INTO rate_history (code, unit, buy, sell, changed_by) VALUES ($1,$2,$3,$4,'system')",
            [c.code, c.unit, c.buy, c.sell],
          );
        }
      }
      await db.query("INSERT INTO settings (key, value) VALUES ('site', $1) ON CONFLICT (key) DO NOTHING", [
        JSON.stringify(DEFAULT_SETTINGS),
      ]);
    })().catch((err) => {
      schemaReady = null; // allow a retry on the next request
      throw err;
    });
  }
  return schemaReady;
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

function sameRate(a: { buy: number; sell: number; unit: number }, b: { buy: number; sell: number; unit: number }) {
  return a.buy === b.buy && a.sell === b.sell && a.unit === b.unit;
}

/** Currencies in sheet order (the order set in the admin rate sheet). */
export async function getCurrencies(): Promise<Currency[]> {
  if (storageMode() === "memory") return mem().currencies.map((c) => ({ ...c }));
  await ensureSchema();
  const { rows } = await getPool().query(
    `SELECT code, name, unit, buy::float8 AS buy, sell::float8 AS sell, active, updated_at
       FROM currencies ORDER BY sort_order, code`,
  );
  return rows.map((r) => ({
    code: r.code,
    name: r.name,
    unit: r.unit,
    buy: r.buy,
    sell: r.sell,
    active: r.active,
    updatedAt: new Date(r.updated_at).toISOString(),
  }));
}

/** Replaces the whole rate sheet and writes history for every rate that changed. */
export async function saveCurrencies(rows: Currency[], actor: string): Promise<void> {
  if (storageMode() === "memory") {
    const store = mem();
    const now = new Date().toISOString();
    const prev = new Map(store.currencies.map((c) => [c.code, c]));
    const keep = new Set(rows.map((r) => r.code));

    for (const r of rows) {
      const old = prev.get(r.code);
      if (!old || !sameRate(old, r)) {
        store.history.unshift({
          id: store.nextId++,
          code: r.code,
          unit: r.unit,
          buy: r.buy,
          sell: r.sell,
          changedBy: actor,
          changedAt: now,
        });
      }
    }
    for (const code of prev.keys()) {
      if (!keep.has(code)) {
        store.history.unshift({
          id: store.nextId++,
          code,
          unit: null,
          buy: null,
          sell: null,
          changedBy: actor,
          changedAt: now,
        });
      }
    }

    store.currencies = rows.map((r) => {
      const old = prev.get(r.code);
      return { ...r, updatedAt: old && sameRate(old, r) ? old.updatedAt : now };
    });
    store.history = store.history.slice(0, 2000);
    return;
  }

  await ensureSchema();
  const client: PoolClient = await getPool().connect();
  try {
    await client.query("BEGIN");
    const before = await client.query("SELECT code, unit, buy::float8 AS buy, sell::float8 AS sell FROM currencies");
    const prev = new Map<string, { buy: number; sell: number; unit: number }>(
      before.rows.map((r) => [r.code, { buy: r.buy, sell: r.sell, unit: r.unit }]),
    );

    for (const [i, r] of rows.entries()) {
      const old = prev.get(r.code);
      const changed = !old || !sameRate(old, r);
      await client.query(
        `INSERT INTO currencies (code, name, unit, buy, sell, active, sort_order, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7, now())
         ON CONFLICT (code) DO UPDATE SET
           name = EXCLUDED.name,
           unit = EXCLUDED.unit,
           buy = EXCLUDED.buy,
           sell = EXCLUDED.sell,
           active = EXCLUDED.active,
           sort_order = EXCLUDED.sort_order,
           updated_at = CASE WHEN $8::boolean THEN now() ELSE currencies.updated_at END`,
        [r.code, r.name, r.unit, r.buy, r.sell, r.active, i, changed],
      );
      if (changed) {
        await client.query(
          "INSERT INTO rate_history (code, unit, buy, sell, changed_by) VALUES ($1,$2,$3,$4,$5)",
          [r.code, r.unit, r.buy, r.sell, actor],
        );
      }
    }

    const keep = rows.map((r) => r.code);
    for (const code of prev.keys()) {
      if (!keep.includes(code)) {
        await client.query(
          "INSERT INTO rate_history (code, unit, buy, sell, changed_by) VALUES ($1, NULL, NULL, NULL, $2)",
          [code, actor],
        );
      }
    }
    await client.query("DELETE FROM currencies WHERE NOT (code = ANY($1::text[]))", [keep]);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function getHistory(limit = 200): Promise<HistoryEntry[]> {
  if (storageMode() === "memory") return mem().history.slice(0, limit).map((h) => ({ ...h }));
  await ensureSchema();
  const { rows } = await getPool().query(
    `SELECT id, code, unit, buy::float8 AS buy, sell::float8 AS sell, changed_by, changed_at
       FROM rate_history ORDER BY id DESC LIMIT $1`,
    [limit],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    code: r.code,
    unit: r.unit,
    buy: r.buy,
    sell: r.sell,
    changedBy: r.changed_by,
    changedAt: new Date(r.changed_at).toISOString(),
  }));
}

/** Last `points` sell rates per 1 unit for each currency, oldest first. */
export async function getTrends(points = 12): Promise<Trends> {
  let entries: { code: string; unit: number | null; sell: number | null }[];
  if (storageMode() === "memory") {
    entries = [...mem().history].reverse(); // oldest first
  } else {
    await ensureSchema();
    const { rows } = await getPool().query(
      `SELECT code, unit, sell FROM (
         SELECT code, unit, sell::float8 AS sell, id,
                row_number() OVER (PARTITION BY code ORDER BY id DESC) AS rn
           FROM rate_history WHERE sell IS NOT NULL
       ) t WHERE rn <= $1 ORDER BY id ASC`,
      [points],
    );
    entries = rows;
  }

  const trends: Trends = {};
  for (const e of entries) {
    if (e.sell === null) {
      delete trends[e.code]; // removed then re-added: start a fresh series
      continue;
    }
    (trends[e.code] ??= []).push(e.sell / (e.unit || 1));
  }
  for (const code of Object.keys(trends)) trends[code] = trends[code].slice(-points);
  return trends;
}

export async function getSettings(): Promise<Settings> {
  // The memory store survives dev reloads, so it can predate newer fields: fill those from the defaults.
  if (storageMode() === "memory") return { ...DEFAULT_SETTINGS, ...mem().settings };
  await ensureSchema();
  const { rows } = await getPool().query("SELECT value FROM settings WHERE key = 'site'");
  return { ...DEFAULT_SETTINGS, ...(rows[0]?.value as Partial<Settings> | undefined) };
}

export async function saveSettings(settings: Settings): Promise<void> {
  if (storageMode() === "memory") {
    mem().settings = { ...settings };
    return;
  }
  await ensureSchema();
  await getPool().query(
    "INSERT INTO settings (key, value) VALUES ('site', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
    [JSON.stringify(settings)],
  );
}

export async function addInquiry(input: Omit<Inquiry, "id" | "createdAt">): Promise<void> {
  if (storageMode() === "memory") {
    const store = mem();
    store.inquiries.unshift({ ...input, id: store.nextId++, createdAt: new Date().toISOString() });
    store.inquiries = store.inquiries.slice(0, 500);
    return;
  }
  await ensureSchema();
  await getPool().query("INSERT INTO inquiries (name, phone, email, message) VALUES ($1,$2,$3,$4)", [
    input.name,
    input.phone,
    input.email,
    input.message,
  ]);
}

export async function getInquiries(limit = 200): Promise<Inquiry[]> {
  if (storageMode() === "memory") return mem().inquiries.slice(0, limit).map((i) => ({ ...i }));
  await ensureSchema();
  const { rows } = await getPool().query(
    "SELECT id, name, phone, email, message, created_at FROM inquiries ORDER BY id DESC LIMIT $1",
    [limit],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    name: r.name,
    phone: r.phone,
    email: r.email,
    message: r.message,
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

export async function deleteInquiry(id: number): Promise<void> {
  if (storageMode() === "memory") {
    mem().inquiries = mem().inquiries.filter((i) => i.id !== id);
    return;
  }
  await ensureSchema();
  await getPool().query("DELETE FROM inquiries WHERE id = $1", [id]);
}

export async function addAlert(input: Omit<RateAlert, "id" | "createdAt">): Promise<void> {
  if (storageMode() === "memory") {
    const store = mem();
    store.alerts.unshift({ ...input, id: store.nextId++, createdAt: new Date().toISOString() });
    store.alerts = store.alerts.slice(0, 1000);
    return;
  }
  await ensureSchema();
  await getPool().query(
    "INSERT INTO rate_alerts (name, contact, code, side, target) VALUES ($1,$2,$3,$4,$5)",
    [input.name, input.contact, input.code, input.side, input.target],
  );
}

export async function getAlerts(limit = 300): Promise<RateAlert[]> {
  if (storageMode() === "memory") return mem().alerts.slice(0, limit).map((a) => ({ ...a }));
  await ensureSchema();
  const { rows } = await getPool().query(
    "SELECT id, name, contact, code, side, target::float8 AS target, created_at FROM rate_alerts ORDER BY id DESC LIMIT $1",
    [limit],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    name: r.name,
    contact: r.contact,
    code: r.code,
    side: r.side,
    target: r.target,
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

export async function deleteAlert(id: number): Promise<void> {
  if (storageMode() === "memory") {
    mem().alerts = mem().alerts.filter((a) => a.id !== id);
    return;
  }
  await ensureSchema();
  await getPool().query("DELETE FROM rate_alerts WHERE id = $1", [id]);
}
