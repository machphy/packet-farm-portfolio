"use client";

import { useEffect, useRef, useState } from "react";
import { profile } from "@/lib/data";

type Status = "idle" | "sending" | "sent" | "error" | "fallback";

const TOPICS = [
  { id: "job", label: "💼 Job / role" },
  { id: "collab", label: "🤝 Collaboration" },
  { id: "security", label: "🛡️ Security question" },
  { id: "hi", label: "👋 Just saying hi" },
] as const;
const STEPS = [
  { icon: "📦", text: "Parcel packed" },
  { icon: "🧱", text: "Firewall check · allow 443" },
  { icon: "🚲", text: "Courier on the road" },
  { icon: "💬", text: "Delivered to Google Chat" },
];
const DRAFT_KEY = "pf-mail-draft";
type Draft = { name: string; email: string; company: string; topic: string; message: string };
const EMPTY: Draft = { name: "", email: "", company: "", topic: "job", message: "" };

// Pedalling: knee/foot positions over one crank turn (crank at 26,-18).
const LEG_A = "M18 -54 L36 -40 L34 -18;M18 -54 L32 -32 L26 -10;M18 -54 L26 -38 L18 -18;M18 -54 L34 -46 L26 -26;M18 -54 L36 -40 L34 -18";
const LEG_B = "M18 -54 L26 -38 L18 -18;M18 -54 L34 -46 L26 -26;M18 -54 L36 -40 L34 -18;M18 -54 L32 -32 L26 -10;M18 -54 L26 -38 L18 -18";

function Cyclist({ name, riding }: { name: string; riding: boolean }) {
  const label = (name || "your msg").slice(0, 10);
  return (
    <g className={`cyclist ${riding ? "riding" : ""}`}>
      {/* dust */}
      <g className="dust">
        <circle cx="-14" cy="-4" r="5" />
        <circle cx="-26" cy="-8" r="4" />
        <circle cx="-36" cy="-3" r="3" />
      </g>
      {/* back leg (behind the bike) */}
      <path className="leg back" d="M18 -54 L26 -38 L18 -18">
        <animate attributeName="d" dur="0.6s" repeatCount="indefinite" values={LEG_B} />
      </path>
      {/* wheels */}
      {[0, 56].map((x) => (
        <g key={x} transform={`translate(${x} -18)`}>
          <circle r="17" className="tyre" />
          <g className="spokes">
            <path d="M-17 0 H17 M0 -17 V17 M-12 -12 L12 12 M12 -12 L-12 12" />
          </g>
          <circle r="3" className="hubc" />
        </g>
      ))}
      {/* frame */}
      <path className="frame" d="M0 -18 L26 -18 L18 -48 Z M26 -18 L48 -50 L18 -48 M48 -50 L56 -18 M46 -58 L48 -50 M42 -60 L52 -58" />
      <rect x="10" y="-52" width="16" height="4" rx="2" className="saddle" />
      {/* rear rack + parcel with the sender's name */}
      <path className="frame" d="M0 -18 L-4 -40 L18 -46" />
      <g className="parcel" transform="translate(-30 -66)">
        <rect width="40" height="26" rx="3" className="parcel-box" />
        <path d="M0 0 L20 14 L40 0" className="parcel-flap" />
        <text x="20" y="38" textAnchor="middle" className="parcel-name">
          {label}
        </text>
      </g>
      {/* rider */}
      <path className="torso" d="M18 -54 L34 -84" />
      <path className="arm" d="M32 -80 L44 -66 L46 -58" />
      <circle cx="38" cy="-94" r="9" className="head" />
      <path d="M29 -97 Q 38 -110 47 -97 Z M45 -98 L54 -96" className="cap" />
      {/* front leg */}
      <path className="leg" d="M18 -54 L36 -40 L34 -18">
        <animate attributeName="d" dur="0.6s" repeatCount="indefinite" values={LEG_A} />
      </path>
    </g>
  );
}

export default function Mailbox() {
  const [status, setStatus] = useState<Status>("idle");
  const [err, setErr] = useState("");
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [step, setStep] = useState(-1);
  const [tracking, setTracking] = useState("");
  const [copied, setCopied] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const name = draft.name;

  // restore an unsent draft
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (saved && typeof saved === "object") setDraft({ ...EMPTY, ...saved });
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (draft.name || draft.message) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      } catch {
        /* ignore */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [draft]);
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft((d) => ({ ...d, [k]: e.target.value }));

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  }

  const riding = status === "sending";

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (riding) svg.unpauseAnimations();
    else svg.pauseAnimations();
  }, [riding]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const payload: Record<string, string> = { ...(Object.fromEntries(new FormData(form).entries()) as Record<string, string>), topic: draft.topic };
    setStatus("sending");
    setErr("");
    setTracking(`PKT-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${new Date().getHours()}${new Date().getMinutes()}`);
    setStep(0);
    const timers = [700, 1600, 2500].map((ms, i) => setTimeout(() => setStep(i + 1), ms));
    const started = Date.now();

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      // let the courier finish the ride
      await new Promise((r) => setTimeout(r, Math.max(0, 3300 - (Date.now() - started))));
      if (res.ok) {
        setStep(4);
        setStatus("sent");
        form.reset();
        setDraft(EMPTY);
        localStorage.removeItem(DRAFT_KEY);
      } else if (res.status === 503) {
        setStep(4);
        setStatus("fallback");
        const topic = TOPICS.find((t) => t.id === draft.topic)?.label.replace(/^\S+\s/, "") ?? "Message";
        const subject = encodeURIComponent(`[${topic}] Portfolio message from ${payload.name}`);
        const body = encodeURIComponent(`${payload.message}\n\n— ${payload.name}${payload.company ? `, ${payload.company}` : ""} (${payload.email})`);
        window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`;
      } else {
        const j = await res.json().catch(() => ({}));
        setErr(
          j.error === "invalid"
            ? "Please fill in your name, a valid email and a message."
            : j.error === "rate_limited"
              ? "The courier needs a break. Try again in a few minutes."
              : "The courier got stopped on the road. Try again, or email me directly.",
        );
        setStatus("error");
        setStep(1);
      }
    } catch {
      setErr("Network error. The road is closed, so check your connection.");
      setStatus("error");
      setStep(1);
    } finally {
      timers.forEach(clearTimeout);
    }
  }

  const delivered = status === "sent" || status === "fallback";

  return (
    <section id="mailbox" className="zone zone-mail">
      <div className="zone-head">
        <span className="zone-kicker">✉️ ZONE 06 · MAILBOX AT THE GATE</span>
        <h2>Send me a message</h2>
      </div>
      <p className="zone-sub">
        Write your note and the farm courier cycles it to my farmhouse, past the firewall checkpoint, and it pops up in my Google Chat.
      </p>

      <div className="card courier-card">
        <svg ref={svgRef} className={`courier ${status}`} viewBox="0 0 640 230" role="img" aria-label="A courier on a bicycle carries your message to Rajeev's farmhouse">
          {/* ground */}
          <rect x="0" y="170" width="640" height="60" className="c-grass" />
          <rect x="0" y="178" width="640" height="22" rx="4" className="c-road" />
          <path d="M0 189 H640" className="c-roadline" />
          {/* hills + trees */}
          <path d="M0 172 C 90 120, 170 150, 260 140 S 420 110, 520 140 S 610 150, 640 135 L640 172 L0 172 Z" className="c-hill" />
          <text x="190" y="166" fontSize="26">🌳</text>
          <text x="400" y="160" fontSize="22">🌲</text>

          {/* visitor's cottage */}
          <g transform="translate(18 104)">
            <rect x="0" y="26" width="64" height="46" className="c-wall" />
            <path d="M-8 30 L32 -2 L72 30 Z" className="c-roof2" />
            <rect x="24" y="44" width="16" height="28" className="c-door" />
            <text x="32" y="-10" textAnchor="middle" className="c-label">YOU</text>
          </g>

          {/* firewall checkpoint */}
          <g transform="translate(300 178)">
            <rect x="-6" y="-58" width="12" height="58" className="c-post" />
            <g className="boom">
              <rect x="0" y="-52" width="90" height="8" rx="3" className="c-boom" />
            </g>
            <rect x="-34" y="-86" width="68" height="20" rx="4" className="c-fwsign" />
            <text x="0" y="-72" textAnchor="middle" className="c-fwtext">FIREWALL</text>
            <text x="46" y="-62" textAnchor="middle" className="c-allow">✓ allow 443</text>
          </g>

          {/* Rajeev's farmhouse + mailbox */}
          <g transform="translate(540 92)">
            <rect x="0" y="30" width="86" height="58" className="c-wall" />
            <path d="M-10 34 L43 -8 L96 34 Z" className="c-roof" />
            <rect x="12" y="46" width="20" height="16" className="c-window" />
            <rect x="52" y="56" width="20" height="32" className="c-door" />
            <text x="43" y="-16" textAnchor="middle" className="c-label">RAJEEV</text>
          </g>
          <g transform="translate(508 126)" className={`c-mailbox ${delivered ? "full" : ""}`}>
            <rect x="-3" y="18" width="6" height="36" className="c-post" />
            <rect x="-16" y="0" width="32" height="20" rx="8" className="c-mbox" />
            <rect x="12" y="-14" width="4" height="16" className="c-flag" />
          </g>
          <g className={`c-chat ${status === "sent" ? "on" : ""}`} transform="translate(560 44)">
            <rect x="-62" y="-22" width="124" height="30" rx="12" />
            <path d="M-6 8 L0 18 L6 8 Z" />
            <text x="0" y="-2" textAnchor="middle">💬 Google Chat ✓</text>
          </g>

          {/* the courier */}
          <g className={`c-ride ${status}`}>
            <g transform="translate(0 178)">
              <Cyclist name={name} riding={riding} />
            </g>
          </g>

          {/* flying envelope on delivery */}
          {delivered && (
            <text className="c-envelope" x="470" y="120" fontSize="20">
              ✉️
            </text>
          )}
          {status === "error" && (
            <text x="300" y="70" textAnchor="middle" className="c-blocked">
              ✗ stopped
            </text>
          )}
        </svg>

        <form
          ref={formRef}
          className="mail-form"
          onSubmit={onSubmit}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) formRef.current?.requestSubmit();
          }}
        >
          <fieldset className="topic-row">
            <legend>What&apos;s it about?</legend>
            {TOPICS.map((t) => (
              <button
                type="button"
                key={t.id}
                className={`chip ${draft.topic === t.id ? "on" : ""}`}
                aria-pressed={draft.topic === t.id}
                onClick={() => setDraft((d) => ({ ...d, topic: t.id }))}
              >
                {t.label}
              </button>
            ))}
          </fieldset>
          <div className="mail-row three">
            <label>
              Name
              <input name="name" required maxLength={80} placeholder="Ada Lovelace" autoComplete="name" value={draft.name} onChange={set("name")} />
            </label>
            <label>
              Email
              <input name="email" type="email" required maxLength={120} placeholder="you@company.com" autoComplete="email" value={draft.email} onChange={set("email")} />
            </label>
            <label>
              Company <span className="opt">(optional)</span>
              <input name="company" maxLength={80} placeholder="Acme Security" autoComplete="organization" value={draft.company} onChange={set("company")} />
            </label>
          </div>
          <label>
            <span className="msg-head">
              Message
              <span className={`count ${draft.message.length > 1900 ? "warn" : ""}`}>{draft.message.length}/2000</span>
            </span>
            <textarea
              name="message"
              required
              minLength={10}
              maxLength={2000}
              rows={5}
              placeholder={
                draft.topic === "job"
                  ? "Hi Rajeev, we're hiring for a SOC / security role…"
                  : draft.topic === "collab"
                    ? "Hi Rajeev, I'd like to build something together…"
                    : draft.topic === "security"
                      ? "Hi Rajeev, quick question about detection / SIEM / …"
                      : "Hi Rajeev, loved the tractor ride…"
              }
              value={draft.message}
              onChange={set("message")}
            />
          </label>
          <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden />

          <div className="parcel-label" aria-live="polite">
            <span>📦</span>
            <span>
              <small>PARCEL LABEL</small>
              <b>
                From {draft.name || "you"}
                {draft.company ? ` · ${draft.company}` : ""}
              </b>
              <i>{TOPICS.find((t) => t.id === draft.topic)?.label} → Rajeev&apos;s Google Chat</i>
            </span>
            {(draft.name || draft.message) && status === "idle" && <em>draft saved</em>}
          </div>

          <div className="mail-actions">
            <button className="btn-game big" disabled={status === "sending"}>
              {status === "sending" ? "🚲 Courier on the way…" : "🚲 Send with the courier"}
            </button>
            <span className="mono dim small kbd-hint">Ctrl/⌘ + Enter</span>
          </div>

          {step >= 0 && (
            <ol className={`tracking ${status}`} aria-live="polite">
              <li className="trk-id mono">tracking #{tracking}</li>
              {STEPS.map((st, i) => (
                <li key={st.text} className={step > i ? "done" : step === i ? (status === "error" ? "fail" : "now") : ""}>
                  <span>{st.icon}</span>
                  {i === 3 && status === "fallback" ? "Handed to your email app" : st.text}
                </li>
              ))}
            </ol>
          )}
          {status === "sent" && <p className="ok-msg">✓ Delivered! Your message is in Rajeev&apos;s Google Chat. I usually reply within a day 🌾</p>}
          {status === "fallback" && (
            <p className="ok-msg">
              📬 Delivered to the gate. Opening your email app to finish sending, or write to <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </p>
          )}
          {status === "error" && <p className="err-msg">✗ {err}</p>}

          <div className="quick-contact">
            <span className="mono dim small">or reach me directly:</span>
            <button type="button" className="btn-game ghost" onClick={copyEmail}>
              {copied ? "✓ Copied!" : "📋 Copy email"}
            </button>
            <a className="btn-game ghost" href={profile.links.linkedin} target="_blank" rel="noopener noreferrer">
              in LinkedIn
            </a>
            <a className="btn-game ghost" href="/Rajeev_Sharma_Resume.pdf" target="_blank" rel="noopener">
              📄 Resume
            </a>
          </div>
        </form>
      </div>
    </section>
  );
}
