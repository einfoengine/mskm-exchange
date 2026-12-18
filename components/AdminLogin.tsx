"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function AdminLogin({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Sign-in failed");
      return;
    }
    router.refresh();
  }

  return (
    <div className="container">
    <div className="card login-card">
      <span className="eyebrow">Back office</span>
      <h1 style={{ fontSize: "1.6rem", fontWeight: 800, margin: "6px 0 18px" }}>Admin sign in</h1>
      {!configured && (
        <div className="notice error">
          ADMIN_PASSWORD is not set. Add it to your environment variables and redeploy.
        </div>
      )}
      {error && <div className="notice error">{error}</div>}
      <form onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoFocus required />
        </div>
        <button type="submit" className="btn btn-red btn-block" disabled={busy || !configured}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
    </div>
  );
}
