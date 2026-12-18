"use client";

import { useState, type FormEvent } from "react";

export default function InquiryForm() {
  const [status, setStatus] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not send your message");
      form.reset();
      setStatus({ type: "ok", text: "Thank you! We have received your message." });
    } catch (err) {
      setStatus({ type: "error", text: err instanceof Error ? err.message : "Something went wrong" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      {status && <div className={`notice ${status.type}`}>{status.text}</div>}
      <div className="field">
        <label htmlFor="name">Name *</label>
        <input id="name" name="name" required maxLength={100} />
      </div>
      <div className="field">
        <label htmlFor="phone">Phone</label>
        <input id="phone" name="phone" maxLength={40} />
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" maxLength={120} />
      </div>
      <div className="field">
        <label htmlFor="message">Message *</label>
        <textarea id="message" name="message" required maxLength={2000} />
      </div>
      {/* Honeypot: hidden from people, often filled by bots */}
      <div style={{ position: "absolute", left: "-9999px" }} aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
