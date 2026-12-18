// Pure helpers shared by the server and the browser. No Node-only imports here.

export const CODE_RE = /^[A-Z]{3}$/;
export const MAX_ROWS = 300;
export const ALLOWED_UNITS = [1, 10, 100, 1000, 10000, 100000, 1000000] as const;

export type Currency = {
  code: string;
  name: string;
  /** Rates are quoted per this many units, e.g. 100 for JPY, 1000 for IDR. */
  unit: number;
  /** Base currency we pay per `unit` when a customer SELLS this currency to us. */
  buy: number;
  /** Base currency a customer pays per `unit` when they BUY this currency from us. */
  sell: number;
  active: boolean;
  updatedAt?: string;
};

export type Quote = Pick<Currency, "code" | "buy" | "sell" | "unit">;

const MAX_RATE = 10_000_000;

function toNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  // Allow thousands separators like "1,000" in the unit column and spaces anywhere.
  const s = v.trim().replace(/\s/g, "");
  if (s === "") return null;
  const n = Number(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? s.replace(/,/g, "") : s);
  return Number.isFinite(n) ? n : null;
}

function parseActive(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  if (v === undefined || v === null || String(v).trim() === "") return true;
  return !/^(0|no|n|false|off|inactive|tidak)$/i.test(String(v).trim());
}

/** Returns a clean Currency, or an error message for the first problem found. */
export function validateCurrency(raw: {
  code: unknown;
  name?: unknown;
  unit?: unknown;
  buy: unknown;
  sell: unknown;
  active?: unknown;
}): Currency | string {
  const code = String(raw.code ?? "").trim().toUpperCase();
  if (!CODE_RE.test(code)) return `"${code}" is not a 3-letter currency code (e.g. USD)`;

  const unitRaw = raw.unit === undefined || raw.unit === null || String(raw.unit).trim() === "" ? 1 : toNumber(raw.unit);
  if (unitRaw === null || !(ALLOWED_UNITS as readonly number[]).includes(unitRaw)) {
    return `${code}: unit must be one of ${ALLOWED_UNITS.join(", ")}`;
  }

  const buy = toNumber(raw.buy);
  if (buy === null || buy <= 0 || buy > MAX_RATE) return `${code}: buy rate must be a positive number`;

  const sell = toNumber(raw.sell);
  if (sell === null || sell <= 0 || sell > MAX_RATE) return `${code}: sell rate must be a positive number`;

  const name = String(raw.name ?? "").trim().slice(0, 80) || code;

  return {
    code,
    name,
    unit: unitRaw,
    buy: Math.round(buy * 1e6) / 1e6,
    sell: Math.round(sell * 1e6) / 1e6,
    active: parseActive(raw.active),
  };
}

/** Validates a whole sheet. Duplicate codes are reported, not silently merged. */
export function validateRows(raw: unknown[]): { rows: Currency[]; errors: string[] } {
  const rows: Currency[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();

  raw.forEach((item, i) => {
    const res = validateCurrency((item ?? {}) as Parameters<typeof validateCurrency>[0]);
    if (typeof res === "string") {
      errors.push(`Row ${i + 1}: ${res}`);
      return;
    }
    if (seen.has(res.code)) {
      errors.push(`Row ${i + 1}: ${res.code} appears more than once`);
      return;
    }
    seen.add(res.code);
    rows.push(res);
  });

  if (raw.length > MAX_ROWS) errors.push(`At most ${MAX_ROWS} currencies are allowed`);
  return { rows, errors };
}

function splitLine(line: string): string[] {
  if (line.includes("\t")) return line.split("\t").map((c) => c.trim());

  // Minimal CSV: supports quoted fields containing commas.
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

type Field = "code" | "name" | "unit" | "buy" | "sell" | "active";

const HEADER_ALIASES: Record<string, Field> = {
  code: "code",
  currency: "name",
  name: "name",
  "currency name": "name",
  unit: "unit",
  per: "unit",
  buy: "buy",
  "we buy": "buy",
  sell: "sell",
  "we sell": "sell",
  active: "active",
  show: "active",
};

/** Columns assumed when the pasted text has no header row (same order as the admin sheet). */
export const SHEET_COLUMNS: Field[] = ["code", "name", "unit", "buy", "sell", "active"];

/**
 * Parses text copied from a spreadsheet (tab-separated) or a CSV file.
 * - With a header row (code, name, unit, buy, sell, active in any order), columns are matched by name.
 * - Without a header: code, name, unit, buy, sell, active. Exactly 4 columns means code, name, buy, sell.
 */
export function parseSheetText(text: string): { rows: Currency[]; errors: string[] } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  const raw: Partial<Record<Field, string>>[] = [];
  const parseErrors: string[] = [];
  let columns: Field[] | null = null;

  lines.forEach((line, idx) => {
    const cells = splitLine(line);
    if (idx === 0 && cells[0]?.toLowerCase() === "code") {
      columns = cells.map((c) => HEADER_ALIASES[c.toLowerCase()] ?? ("ignore" as Field));
      return;
    }
    const cols: Field[] = columns ?? (cells.length === 4 ? ["code", "name", "buy", "sell"] : SHEET_COLUMNS);
    if (cells.length < 4) {
      parseErrors.push(`Line ${idx + 1}: expected at least code, name, buy, sell`);
      return;
    }
    const record: Partial<Record<Field, string>> = {};
    cols.forEach((field, i) => {
      if (SHEET_COLUMNS.includes(field) && cells[i] !== undefined) record[field] = cells[i];
    });
    raw.push(record);
  });

  const { rows, errors } = validateRows(raw as unknown[]);
  return { rows, errors: [...parseErrors, ...errors] };
}

/** Converts an amount using the rate the counter applies in each direction. */
export function convertAmount(amount: number, from: Quote, to: Quote): number {
  if (from.code === to.code) return amount;
  // Customer hands over `from`: we pay base at our buy rate.
  const base = amount * (from.buy / from.unit);
  // Customer receives `to`: they pay base at our sell rate.
  return base / (to.sell / to.unit);
}

/** Inverse of convertAmount: how much `from` is needed to receive `amount` of `to`. */
export function convertBack(amount: number, from: Quote, to: Quote): number {
  if (from.code === to.code) return amount;
  const base = amount * (to.sell / to.unit);
  return base / (from.buy / from.unit);
}

/** ISO 4217 codes start with the ISO 3166 country code (EUR -> EU is also a flag). */
export function flagCode(code: string): string {
  return code.slice(0, 2).toUpperCase();
}

export function formatRate(n: number): string {
  const digits = n >= 100 ? 2 : n >= 1 ? 4 : 6;
  return new Intl.NumberFormat("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: digits }).format(n);
}

export function formatAmount(n: number): string {
  return new Intl.NumberFormat("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

export function formatUnit(unit: number): string {
  return new Intl.NumberFormat("en-MY").format(unit);
}
