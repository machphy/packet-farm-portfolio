import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Best-effort per-instance rate limit: 5 messages / 10 min per IP.
const hits = new Map<string, number[]>();
const WINDOW = 10 * 60 * 1000;
const LIMIT = 5;

function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  list.push(now);
  hits.set(ip, list);
  return list.length > LIMIT;
}

const clean = (s: unknown, max: number) =>
  typeof s === "string" ? s.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").trim().slice(0, max) : "";

export async function POST(req: Request) {
  const webhook = process.env.GOOGLE_CHAT_WEBHOOK_URL;
  if (!webhook) {
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  if (limited(ip)) return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }

  // Honeypot field: real users never fill it.
  if (clean(body.website, 200)) return NextResponse.json({ ok: true });

  const name = clean(body.name, 80);
  const email = clean(body.email, 120);
  const message = clean(body.message, 2000);
  const company = clean(body.company, 80);
  const topics: Record<string, string> = { job: "💼 Job / role", collab: "🤝 Collaboration", security: "🛡️ Security question", hi: "👋 Just saying hi" };
  const topic = topics[clean(body.topic, 20)] ?? "✉️ Message";
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  const text =
    `🌾 *New message from your Packet Farm portfolio*\n` +
    `*Topic:* ${topic}\n` +
    `*From:* ${name}${company ? ` (${company})` : ""} <${email}>\n` +
    `*IP:* ${ip}\n\n${message}\n\n` +
    `↩️ Reply: mailto:${encodeURIComponent(email)}`;

  const r = await fetch(webhook, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({ text }),
  });
  if (!r.ok) return NextResponse.json({ ok: false, error: "upstream" }, { status: 502 });
  return NextResponse.json({ ok: true });
}
