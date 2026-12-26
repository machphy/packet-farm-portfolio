"use client";

import { useState } from "react";
import { OSI, profile } from "@/lib/data";

type Status = "idle" | "sending" | "sent" | "error" | "fallback";

export default function Mailbox() {
  const [status, setStatus] = useState<Status>("idle");
  const [stage, setStage] = useState(0);
  const [err, setErr] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const payload = Object.fromEntries(fd.entries());
    setStatus("sending");
    setErr("");

    // animate the envelope down the OSI stack while the request is in flight
    let s = 0;
    setStage(0);
    const id = setInterval(() => {
      s = Math.min(s + 1, 7);
      setStage(s);
    }, 220);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      await new Promise((r) => setTimeout(r, 1600));
      clearInterval(id);
      setStage(8);
      if (res.ok) {
        setStatus("sent");
        form.reset();
      } else if (res.status === 503) {
        // webhook not configured yet → open the visitor's mail app instead
        setStatus("fallback");
        const subject = encodeURIComponent(`Portfolio message from ${payload.name}`);
        const body = encodeURIComponent(`${payload.message}\n\n— ${payload.name} (${payload.email})`);
        window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`;
      } else {
        const j = await res.json().catch(() => ({}));
        setErr(
          j.error === "invalid"
            ? "Please fill in your name, a valid email and a message."
            : j.error === "rate_limited"
              ? "Too many messages. Try again in a few minutes."
              : "The packet was dropped upstream. Try again, or email me directly.",
        );
        setStatus("error");
      }
    } catch {
      clearInterval(id);
      setErr("Network error. Check your connection.");
      setStatus("error");
    }
  }

  return (
    <section id="mailbox" className="zone zone-mail">
      <div className="zone-head">
        <span className="zone-kicker">✉️ ZONE 07 · MAILBOX AT THE GATE</span>
        <h2>Send me a message</h2>
        <p className="zone-sub">
          Your note travels L7 → L1 and lands straight in my Google Chat. I usually reply within a day.
        </p>
      </div>

      <div className="mail-grid">
        <form className="card mail-form" onSubmit={onSubmit} data-no-osi>
          <label>
            Name
            <input name="name" required maxLength={80} placeholder="Ada Lovelace" autoComplete="name" />
          </label>
          <label>
            Email
            <input name="email" type="email" required maxLength={120} placeholder="you@company.com" autoComplete="email" />
          </label>
          <label>
            Message
            <textarea name="message" required maxLength={2000} rows={5} placeholder="Hi Rajeev, we have a SOC role / collab / question…" />
          </label>
          {/* honeypot */}
          <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden />
          <button className="btn-game big" disabled={status === "sending"}>
            {status === "sending" ? "📦 Encapsulating…" : "🚜 Send packet"}
          </button>
          {status === "sent" && <p className="ok-msg">✓ Delivered to Rajeev&apos;s Google Chat. Thanks!</p>}
          {status === "fallback" && (
            <p className="ok-msg">Opening your email app… or write to <a href={`mailto:${profile.email}`}>{profile.email}</a></p>
          )}
          {status === "error" && <p className="err-msg">✗ {err}</p>}
        </form>

        <div className="card mail-visual" aria-hidden>
          <div className={`mailbox-art ${status === "sending" ? "sending" : ""} ${status === "sent" ? "sent" : ""}`}>
            <div className="mb-flag" />
            <div className="mb-box">📮</div>
            <div className="mb-post" />
          </div>
          <div className="mail-stack">
            {OSI.map((l, i) => (
              <div key={l.n} className={`ms-layer ${stage > i ? "pass" : ""} ${stage === i + 1 ? "now" : ""}`} style={{ ["--c" as string]: l.color }}>
                <b>L{l.n}</b> {l.name}
                <span className="mono">{["HTTPS POST /api/contact", "TLS 1.3", "keep-alive", "TCP → :443", "IP → Vercel edge", "Ethernet / Wi-Fi", "photons & electrons"][i]}</span>
              </div>
            ))}
            <div className={`ms-dest ${stage >= 8 && status === "sent" ? "on" : ""}`}>💬 Google Chat · Rajeev</div>
          </div>
          <p className="mono dim small">
            Or go direct: <a href={`mailto:${profile.email}`}>{profile.email}</a>
          </p>
        </div>
      </div>
    </section>
  );
}
