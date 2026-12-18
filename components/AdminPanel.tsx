"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ALLOWED_UNITS, CODE_RE, formatUnit, parseSheetText, validateRows, type Currency } from "@/lib/currency";
import type { HistoryEntry, Inquiry, RateAlert, Settings } from "@/lib/db";

type Row = { id: number; code: string; name: string; unit: number; buy: string; sell: string; active: boolean };
type Notice = { type: "ok" | "error"; text: string };
type Tab = "rates" | "settings" | "alerts" | "inquiries" | "history";

type Props = {
  currencies: Currency[];
  settings: Settings;
  history: HistoryEntry[];
  inquiries: Inquiry[];
  alerts: RateAlert[];
  storage: "postgres" | "memory";
};

let rowSeq = 0;
const nextId = () => ++rowSeq;

function toRow(c: Currency): Row {
  return { id: nextId(), code: c.code, name: c.name, unit: c.unit, buy: String(c.buy), sell: String(c.sell), active: c.active };
}

function isRateValid(v: string): boolean {
  const n = Number(v);
  return v.trim() !== "" && Number.isFinite(n) && n > 0;
}

function csvCell(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export default function AdminPanel({ currencies, settings, history, inquiries, alerts, storage }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("rates");
  const [rows, setRows] = useState<Row[]>(() => currencies.map(toRow));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [showPaste, setShowPaste] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [siteForm, setSiteForm] = useState<Settings>(settings);
  const [savingSite, setSavingSite] = useState(false);

  const base = siteForm.baseCurrency || settings.baseCurrency;

  function updateRow(id: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setDirty(true);
  }

  function addRow() {
    setRows((rs) => [...rs, { id: nextId(), code: "", name: "", unit: 1, buy: "", sell: "", active: true }]);
    setDirty(true);
  }

  function moveRow(index: number, delta: number) {
    setRows((rs) => {
      const target = index + delta;
      if (target < 0 || target >= rs.length) return rs;
      const next = [...rs];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setDirty(true);
  }

  function removeRow(id: number) {
    if (!window.confirm("Remove this currency from the sheet? It is removed on the next save.")) return;
    setRows((rs) => rs.filter((r) => r.id !== id));
    setDirty(true);
  }

  function applyPaste() {
    const { rows: parsed, errors } = parseSheetText(pasteText);
    if (errors.length) {
      setNotice({ type: "error", text: `Nothing was applied:\n${errors.join("\n")}` });
      return;
    }
    if (parsed.length === 0) {
      setNotice({ type: "error", text: "No rows found in the pasted text." });
      return;
    }
    setRows((prev) => {
      const next = [...prev];
      for (const p of parsed) {
        const idx = next.findIndex((r) => r.code.trim().toUpperCase() === p.code);
        const values = { code: p.code, name: p.name, unit: p.unit, buy: String(p.buy), sell: String(p.sell), active: p.active };
        if (idx >= 0) next[idx] = { ...next[idx], ...values };
        else next.push({ id: nextId(), ...values });
      }
      return next;
    });
    setDirty(true);
    setPasteText("");
    setShowPaste(false);
    setNotice({ type: "ok", text: `Applied ${parsed.length} row(s). Review the sheet, then click Save rates.` });
  }

  function exportCsv() {
    const lines = [
      "code,name,unit,buy,sell,active",
      ...rows.map((r) => [r.code, csvCell(r.name), r.unit, r.buy, r.sell, r.active ? "yes" : "no"].join(",")),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "rate-sheet.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function saveRates() {
    const payload = rows.map((r) => ({ code: r.code, name: r.name, unit: r.unit, buy: r.buy, sell: r.sell, active: r.active }));
    const { errors } = validateRows(payload);
    if (errors.length) {
      setNotice({ type: "error", text: errors.join("\n") });
      return;
    }
    setBusy(true);
    setNotice(null);
    const res = await fetch("/api/admin/rates", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows: payload }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: "error", text: json.error || "Save failed" });
      return;
    }
    setRows((json.currencies as Currency[]).map(toRow));
    setDirty(false);
    setNotice({ type: "ok", text: "Rates saved and published on the website." });
    router.refresh();
  }

  async function saveSite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingSite(true);
    setNotice(null);
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(siteForm),
    });
    const json = await res.json().catch(() => ({}));
    setSavingSite(false);
    if (!res.ok) {
      setNotice({ type: "error", text: json.error || "Save failed" });
      return;
    }
    setSiteForm(json.settings);
    setNotice({ type: "ok", text: "Settings saved." });
    router.refresh();
  }

  async function deleteInquiry(id: number) {
    if (!window.confirm("Delete this inquiry?")) return;
    await fetch(`/api/admin/inquiries/${id}`, { method: "DELETE" });
    router.refresh();
  }

  async function deleteAlert(id: number) {
    if (!window.confirm("Delete this rate alert?")) return;
    await fetch(`/api/admin/alerts/${id}`, { method: "DELETE" });
    router.refresh();
  }

  /** Current rate for an alert: our sell rate if the customer wants to buy, our buy rate if they want to sell. */
  function alertStatus(a: RateAlert) {
    const c = currencies.find((x) => x.code === a.code);
    if (!c) return { current: null as number | null, reached: false };
    const current = a.side === "buy" ? c.sell : c.buy;
    return { current, reached: a.side === "buy" ? current <= a.target : current >= a.target };
  }

  function notifyLink(a: RateAlert, current: number) {
    const text =
      `Hi ${a.name}, this is ${settings.businessName}. Good news: our ${a.side === "buy" ? "selling" : "buying"} rate for ` +
      `${a.code} is now ${settings.baseCurrency} ${current}, which meets your target of ${a.target}. See you at the counter!`;
    const digits = a.contact.replace(/[^\d]/g, "");
    if (a.contact.includes("@")) return `mailto:${a.contact}?subject=${encodeURIComponent(`${a.code} rate alert`)}&body=${encodeURIComponent(text)}`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }

  async function signOut() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  function field(
    key: keyof Settings,
    label: string,
    opts: { required?: boolean; maxLength?: number; upper?: boolean; full?: boolean; area?: boolean; hint?: string } = {},
  ) {
    const id = `set-${key}`;
    const onChange = (v: string) => setSiteForm({ ...siteForm, [key]: opts.upper ? v.toUpperCase() : v });
    return (
      <div className={`field ${opts.full ? "full" : ""}`}>
        <label htmlFor={id}>{label}</label>
        {opts.area ? (
          <textarea id={id} maxLength={opts.maxLength ?? 500} value={siteForm[key]} onChange={(e) => onChange(e.target.value)} style={{ minHeight: key === "aboutText" ? 200 : 70 }} />
        ) : (
          <input
            id={id}
            required={opts.required}
            maxLength={opts.maxLength ?? 500}
            value={siteForm[key]}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
        {opts.hint && <p className="hint">{opts.hint}</p>}
      </div>
    );
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "rates", label: "Rate sheet" },
    { key: "settings", label: "Business settings" },
    { key: "alerts", label: `Rate alerts (${alerts.length})` },
    { key: "inquiries", label: `Inquiries (${inquiries.length})` },
    { key: "history", label: "Change history" },
  ];

  return (
    <div className="container admin-wrap">
      <div className="admin-head">
        <div>
          <span className="eyebrow">{settings.businessName} back office</span>
          <h1>Admin</h1>
        </div>
        <div className="row">
          <a className="btn btn-outline btn-sm" href="/" target="_blank">View website</a>
          <a className="btn btn-outline btn-sm" href="/board" target="_blank">Rate board</a>
          <button type="button" className="btn btn-danger btn-sm" onClick={signOut}>Sign out</button>
        </div>
      </div>

      {storage === "memory" && (
        <div className="notice">
          No DATABASE_URL is set, so changes live in memory and are lost on restart or redeploy.
          Add a Postgres database for production.
        </div>
      )}
      {notice && <div className={`notice ${notice.type}`} style={{ whiteSpace: "pre-line" }}>{notice.text}</div>}

      <nav className="tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={tab === t.key ? "active" : ""}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "rates" && (
        <section className="card">
          <p className="muted" style={{ marginTop: 0 }}>
            Enter rates in {base} per <em>unit</em> (use 100 or 1,000 for currencies like JPY, THB or IDR). <strong>Buy</strong> is what you pay when a
            customer sells that currency to you. <strong>Sell</strong> is what a customer pays to buy it from you.
            Only active rows appear on the website, in this order. The first four are featured on the homepage.
          </p>

          <div className="row" style={{ marginBottom: 12 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={addRow}>+ Add currency</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowPaste((v) => !v)}>
              {showPaste ? "Hide paste box" : "Paste from sheet"}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={exportCsv}>Export CSV</button>
            <span style={{ flex: 1 }} />
            {dirty && <span className="muted">Unsaved changes</span>}
            <button type="button" className="btn btn-red" onClick={saveRates} disabled={busy || !dirty}>
              {busy ? "Saving…" : "Save rates"}
            </button>
          </div>

          {showPaste && (
            <div className="card" style={{ background: "#fafbfc" }}>
              <label htmlFor="paste">Paste rows copied from Excel or Google Sheets</label>
              <p className="muted" style={{ marginTop: 0 }}>
                Columns: <code>code, name, unit, buy, sell, active</code>. With a header row the columns can be in any
                order; with only 4 columns, <code>code, name, buy, sell</code> is assumed. Existing codes are updated,
                new codes are added. Nothing is saved until you click Save rates.
              </p>
              <textarea
                id="paste"
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={"code\tname\tunit\tbuy\tsell\nUSD\tUS Dollar\t1\t4.18\t4.24\nJPY\tJapanese Yen\t100\t2.78\t2.86"}
                style={{ fontFamily: "ui-monospace, monospace", minHeight: 140 }}
              />
              <div className="row" style={{ marginTop: 10 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={applyPaste} disabled={!pasteText.trim()}>Apply pasted rows</button>
              </div>
            </div>
          )}

          <div className="sheet-wrap">
            <table className="sheet">
              <thead>
                <tr>
                  <th className="idx">#</th>
                  <th>Code</th>
                  <th>Currency name</th>
                  <th>Unit</th>
                  <th className="num">We buy</th>
                  <th className="num">We sell</th>
                  <th>Active</th>
                  <th>Order</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const codeBad = !CODE_RE.test(r.code.trim().toUpperCase());
                  return (
                    <tr key={r.id}>
                      <td className="idx">{i + 1}</td>
                      <td>
                        <input
                          className={`code ${codeBad ? "bad" : ""}`}
                          value={r.code}
                          maxLength={3}
                          placeholder="USD"
                          aria-label={`Row ${i + 1} code`}
                          onChange={(e) => updateRow(r.id, { code: e.target.value.toUpperCase() })}
                        />
                      </td>
                      <td>
                        <input
                          value={r.name}
                          maxLength={80}
                          placeholder="Currency name"
                          aria-label={`Row ${i + 1} name`}
                          style={{ minWidth: 180 }}
                          onChange={(e) => updateRow(r.id, { name: e.target.value })}
                        />
                      </td>
                      <td>
                        <select
                          className="unit"
                          value={r.unit}
                          aria-label={`Row ${i + 1} unit`}
                          onChange={(e) => updateRow(r.id, { unit: Number(e.target.value) })}
                        >
                          {ALLOWED_UNITS.map((u) => (
                            <option key={u} value={u}>per {formatUnit(u)}</option>
                          ))}
                        </select>
                      </td>
                      <td className="num">
                        <input
                          className={`rate ${isRateValid(r.buy) ? "" : "bad"}`}
                          inputMode="decimal"
                          value={r.buy}
                          aria-label={`Row ${i + 1} buy rate`}
                          onChange={(e) => updateRow(r.id, { buy: e.target.value })}
                        />
                      </td>
                      <td className="num">
                        <input
                          className={`rate ${isRateValid(r.sell) ? "" : "bad"}`}
                          inputMode="decimal"
                          value={r.sell}
                          aria-label={`Row ${i + 1} sell rate`}
                          onChange={(e) => updateRow(r.id, { sell: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          type="checkbox"
                          checked={r.active}
                          aria-label={`Row ${i + 1} active`}
                          style={{ width: "auto" }}
                          onChange={(e) => updateRow(r.id, { active: e.target.checked })}
                        />
                      </td>
                      <td>
                        <span className="order">
                          <button type="button" aria-label={`Move row ${i + 1} up`} disabled={i === 0} onClick={() => moveRow(i, -1)}>↑</button>
                          <button type="button" aria-label={`Move row ${i + 1} down`} disabled={i === rows.length - 1} onClick={() => moveRow(i, 1)}>↓</button>
                        </span>
                      </td>
                      <td>
                        <button type="button" className="btn btn-danger btn-xs" onClick={() => removeRow(r.id)}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {rows.length === 0 && <p className="muted">The sheet is empty. Add a currency to begin.</p>}
          </div>
        </section>
      )}

      {tab === "settings" && (
        <section className="card" style={{ maxWidth: 860 }}>
          <form onSubmit={saveSite} className="grid-form">
            {field("businessName", "Business name *", { required: true, maxLength: 120 })}
            {field("baseCurrency", "Base currency *", { required: true, maxLength: 3, upper: true, hint: "All rates are quoted in this currency (MYR). Changing it does not recalculate the sheet." })}
            {field("tagline", "Tagline", { full: true, hint: "Short sentence shown in the hero and footer." })}
            {field("phone", "Phone", { hint: "e.g. +60 3-1234 5678" })}
            {field("whatsapp", "WhatsApp number", { hint: "International format, e.g. 60123456789. Enables WhatsApp buttons." })}
            {field("email", "Email")}
            {field("licenseNo", "BNM licence number", { hint: "Shown in the footer and rate board when filled in." })}
            {field("address", "Address", { full: true, area: true, hint: "Also used for the map and directions link." })}
            {field("openingHours", "Opening hours", { full: true, hint: "e.g. Mon–Sun, 10:00 am – 10:00 pm. Drives the Open now / Closed badge." })}
            {field("mapPin", "Map pin (latitude, longitude)", { full: true, hint: "Shows the interactive map on the homepage. In Google Maps, right-click your shop, click the numbers at the top to copy them, and paste here, e.g. 3.147920, 101.695310." })}
            {field("notice", "Banner message", { full: true, area: true, hint: "Shown at the top of the homepage. Leave empty to hide." })}
            {field("aboutText", "About us story", { full: true, area: true, maxLength: 4000, hint: "Shown on the About page. Separate paragraphs with a blank line." })}
            <div className="full">
              <button type="submit" className="btn btn-red" disabled={savingSite}>{savingSite ? "Saving…" : "Save settings"}</button>
            </div>
          </form>
        </section>
      )}

      {tab === "alerts" && (
        <section className="card">
          <h2>Rate alerts</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Customers who asked to be told when a rate reaches their target. Rows marked <strong>Reached</strong> can be
            notified with one click; delete them once handled.
          </p>
          {alerts.length === 0 ? (
            <p className="muted">No rate alerts yet.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="plain">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Wants to</th>
                    <th className="num">Target</th>
                    <th className="num">Our rate now</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {[...alerts]
                    .sort((a, b) => Number(alertStatus(b).reached) - Number(alertStatus(a).reached))
                    .map((a) => {
                      const { current, reached } = alertStatus(a);
                      return (
                        <tr key={a.id}>
                          <td>
                            <strong>{a.name}</strong>
                            <div className="muted">{a.contact} · {new Date(a.createdAt).toLocaleDateString()}</div>
                          </td>
                          <td>{a.side === "buy" ? "Buy" : "Sell"} <strong>{a.code}</strong></td>
                          <td className="num">{a.target}</td>
                          <td className="num">{current ?? "not listed"}</td>
                          <td>
                            <span className={`badge ${reached ? "badge-ok" : ""}`}>{reached ? "Reached" : "Waiting"}</span>
                          </td>
                          <td>
                            <div className="row" style={{ justifyContent: "flex-end" }}>
                              {reached && current !== null && (
                                <a className="btn btn-whatsapp btn-xs" href={notifyLink(a, current)} target="_blank" rel="noopener noreferrer">
                                  Notify
                                </a>
                              )}
                              <button type="button" className="btn btn-danger btn-xs" onClick={() => deleteAlert(a.id)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "inquiries" && (
        <section className="card">
          <h2>Customer inquiries</h2>
          {inquiries.length === 0 && <p className="muted">No inquiries yet.</p>}
          {inquiries.map((i) => (
            <div className="inquiry" key={i.id}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <strong>{i.name}</strong>
                <span className="muted">{new Date(i.createdAt).toLocaleString()}</span>
              </div>
              <p className="muted">
                {[i.phone, i.email].filter(Boolean).join(" · ")}
              </p>
              <p>{i.message}</p>
              <button type="button" className="btn btn-danger btn-xs" onClick={() => deleteInquiry(i.id)}>Delete</button>
            </div>
          ))}
        </section>
      )}

      {tab === "history" && (
        <section className="card">
          <h2>Change history</h2>
          <p className="muted" style={{ marginTop: 0 }}>Recorded every time a rate changes or a currency is removed.</p>
          {history.length === 0 ? (
            <p className="muted">No changes recorded yet.</p>
          ) : (
            <table className="plain">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Code</th>
                  <th className="num">Unit</th>
                  <th className="num">Buy</th>
                  <th className="num">Sell</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id}>
                    <td>{new Date(h.changedAt).toLocaleString()}</td>
                    <td><strong>{h.code}</strong></td>
                    <td className="num">{h.unit ?? "—"}</td>
                    <td className="num">{h.buy ?? "removed"}</td>
                    <td className="num">{h.sell ?? "removed"}</td>
                    <td>{h.changedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
}
