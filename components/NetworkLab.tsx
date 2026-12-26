"use client";

import { useEffect, useRef, useState } from "react";
import { OSI } from "@/lib/data";

const PROTOS = {
  HTTPS: { port: 443, l7: "HTTP GET /portfolio", l6: "TLS 1.3 (AES-GCM)", l4: "TCP 51234 → 443" },
  DNS: { port: 53, l7: "DNS A? machphy.dev", l6: "plain (or DoH)", l4: "UDP 40001 → 53" },
  SSH: { port: 22, l7: "SSH shell", l6: "chacha20-poly1305", l4: "TCP 50022 → 22" },
} as const;
type Proto = keyof typeof PROTOS;

// step 0..6: sender L7→L1, 7..9: on the wire, 10..16: receiver L1→L7
const TOTAL = 17;

function hdrFor(n: number, p: Proto) {
  const d = PROTOS[p];
  switch (n) {
    case 7: return d.l7;
    case 6: return d.l6;
    case 5: return "session 0x7a";
    case 4: return d.l4;
    case 3: return "IP 10.0.0.7 → 10.0.1.20";
    case 2: return "ETH aa:bb:cc → 11:22:33";
    default: return "bits ~ 1 Gbps";
  }
}

const PORTS = [
  { p: 21, s: "ftp" }, { p: 22, s: "ssh" }, { p: 23, s: "telnet" }, { p: 25, s: "smtp" },
  { p: 53, s: "dns" }, { p: 80, s: "http" }, { p: 110, s: "pop3" }, { p: 135, s: "msrpc" },
  { p: 139, s: "netbios" }, { p: 143, s: "imap" }, { p: 443, s: "https" }, { p: 445, s: "smb" },
  { p: 993, s: "imaps" }, { p: 1433, s: "mssql" }, { p: 3306, s: "mysql" }, { p: 3389, s: "rdp" },
  { p: 5432, s: "postgres" }, { p: 5900, s: "vnc" }, { p: 6379, s: "redis" }, { p: 8080, s: "http-alt" },
];
const STATE: Record<number, "open" | "closed" | "filtered"> = {
  22: "open", 53: "open", 80: "open", 443: "open", 3306: "filtered", 23: "filtered", 445: "filtered", 3389: "filtered", 8080: "open",
};

type Conn = { id: number; proto: string; local: string; remote: string; state: string; flag?: boolean; blocked?: boolean };
const REMOTES = ["142.250.183.14:443", "140.82.112.3:443", "104.16.132.229:443", "13.107.42.14:443", "8.8.8.8:53", "1.1.1.1:53", "151.101.1.69:443"];
const STATES = ["ESTABLISHED", "ESTABLISHED", "ESTABLISHED", "SYN_SENT", "TIME_WAIT", "CLOSE_WAIT"];

export default function NetworkLab() {
  const [proto, setProto] = useState<Proto>("HTTPS");
  const [step, setStep] = useState(-1);
  const [sel, setSel] = useState(7);
  const runRef = useRef<number | null>(null);

  const [leds, setLeds] = useState<boolean[]>(() => Array(24).fill(false));
  const [conns, setConns] = useState<Conn[]>([]);
  const [scan, setScan] = useState(-1);
  const cid = useRef(0);

  // switch LEDs + connection table ticker
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mk = (): Conn => {
      const id = ++cid.current;
      const bad = id % 7 === 0;
      return {
        id,
        proto: bad ? "tcp" : Math.random() > 0.8 ? "udp" : "tcp",
        local: `10.0.0.7:${49152 + ((id * 7919) % 16000)}`,
        remote: bad ? "185.220.101.7:4444" : REMOTES[id % REMOTES.length],
        state: bad ? "ESTABLISHED" : STATES[id % STATES.length],
        flag: bad,
      };
    };
    setConns(Array.from({ length: 6 }, mk));
    if (reduce) return;
    const a = setInterval(() => setLeds((l) => l.map((_, i) => (i % 5 === 3 ? false : Math.random() > 0.45))), 180);
    const b = setInterval(() => {
      setConns((c) => {
        const next = c.map((x) => (x.flag && !x.blocked ? { ...x, blocked: true, state: "BLOCKED by SOC" } : x));
        return [mk(), ...next].slice(0, 7);
      });
    }, 1700);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, []);

  function send() {
    if (runRef.current) clearInterval(runRef.current);
    let s = 0;
    setStep(0);
    runRef.current = window.setInterval(() => {
      s++;
      if (s >= TOTAL) {
        if (runRef.current) clearInterval(runRef.current);
        setStep(TOTAL);
        return;
      }
      setStep(s);
    }, 380);
  }

  function runScan() {
    let i = 0;
    setScan(0);
    const id = setInterval(() => {
      i++;
      setScan(i);
      if (i >= PORTS.length) clearInterval(id);
    }, 110);
  }

  const senderActive = step >= 0 && step <= 6 ? 7 - step : null;
  const onWire = step >= 7 && step <= 9;
  const recvActive = step >= 10 && step <= 16 ? step - 9 : null;
  // headers present on the packet right now
  const hdrCount = step < 0 ? 0 : step <= 6 ? step + 1 : step <= 9 ? 7 : Math.max(0, 7 - (step - 9));
  const shownLayers = OSI.slice(0, hdrCount).map((l) => l.n);
  const selLayer = OSI.find((l) => l.n === sel)!;

  return (
    <section id="lab" className="zone zone-lab">
      <div className="zone-head">
        <span className="zone-kicker">🔌 ZONE 04 · NETWORK LAB (inside the windmill)</span>
        <h2>Watch a packet travel</h2>
        <p className="zone-sub">Encapsulation down the stack, across the switch, and decapsulation back up. Every layer has a farm job.</p>
      </div>

      <div className="lab-grid">
        <article className="card osi-journey" data-no-osi>
          <div className="lab-controls">
            {(Object.keys(PROTOS) as Proto[]).map((p) => (
              <button key={p} className={`chip ${proto === p ? "on" : ""}`} onClick={() => setProto(p)}>
                {p} :{PROTOS[p].port}
              </button>
            ))}
            <button className="btn-game" onClick={send}>
              🚜 Send packet
            </button>
          </div>

          <div className="stacks">
            <div className="stack">
              <div className="stack-title">💻 Farmhouse (client)</div>
              {OSI.map((l) => (
                <button
                  key={l.n}
                  className={`layer ${senderActive === l.n ? "active" : ""} ${sel === l.n ? "sel" : ""}`}
                  style={{ ["--c" as string]: l.color }}
                  onClick={() => setSel(l.n)}
                >
                  <b>L{l.n}</b> {l.name}
                  {senderActive === l.n && <em className="mono">+ {hdrFor(l.n, proto)}</em>}
                </button>
              ))}
            </div>

            <div className="wire">
              <div className={`wire-line ${onWire ? "hot" : ""}`} />
              <div className="switch-box">
                <span>🔀</span>
                <small>SW-01 · Gi0/{onWire ? 12 : "–"}</small>
              </div>
              <div className={`wire-pkt ${onWire ? "go" : ""} step-${step}`}>
                {shownLayers.length ? `${shownLayers.length} hdrs` : "idle"}
              </div>
            </div>

            <div className="stack">
              <div className="stack-title">🏭 Silo (server)</div>
              {OSI.map((l) => (
                <button
                  key={l.n}
                  className={`layer ${recvActive === l.n ? "active" : ""} ${sel === l.n ? "sel" : ""}`}
                  style={{ ["--c" as string]: l.color }}
                  onClick={() => setSel(l.n)}
                >
                  <b>L{l.n}</b> {l.name}
                  {recvActive === l.n && <em className="mono">− strip</em>}
                </button>
              ))}
            </div>
          </div>

          <div className="pkt-preview mono" aria-live="polite">
            {hdrCount === 0 ? (
              <span className="dim">Packet is empty. Press “Send packet”.</span>
            ) : (
              [...OSI.slice(0, hdrCount)].reverse().map((l) => (
                <span key={l.n} style={{ background: l.color }}>
                  L{l.n}: {hdrFor(l.n, proto)}
                </span>
              ))
            )}
            {step === TOTAL && <span className="ok-pill">✓ delivered · 200 OK</span>}
          </div>

          <div className="layer-info">
            <b style={{ color: selLayer.color }}>
              Layer {selLayer.n}: {selLayer.name}
            </b>{" "}
            · PDU: {selLayer.pdu} · e.g. <span className="mono">{hdrFor(selLayer.n, proto)}</span>
            <br />
            <span>🌾 On the farm: {selLayer.farm}</span>
          </div>
        </article>

        <article className="card switch-panel" data-no-osi>
          <h3>🔀 Core switch · SW-01</h3>
          <div className="ports">
            {leds.map((on, i) => (
              <span
                key={i}
                className={`port ${on ? "on" : ""} ${i % 5 === 3 ? "down" : ""} vlan-${i % 3}`}
                title={`Gi0/${i + 1} · VLAN ${[10, 20, 30][i % 3]} · ${i % 5 === 3 ? "down" : "up"}`}
              >
                <i />
                <small>{i + 1}</small>
              </span>
            ))}
          </div>
          <div className="legend mono">
            <span><i className="vlan-0" /> VLAN10 users</span>
            <span><i className="vlan-1" /> VLAN20 servers</span>
            <span><i className="vlan-2" /> VLAN30 SOC</span>
          </div>

          <h3>📡 Live connections</h3>
          <div className="conns mono">
            <div className="conn head">
              <span>Proto</span>
              <span>Local</span>
              <span>Remote</span>
              <span>State</span>
            </div>
            {conns.map((c) => (
              <div key={c.id} className={`conn ${c.flag ? "bad" : ""} ${c.blocked ? "blocked" : ""}`}>
                <span>{c.proto}</span>
                <span>{c.local}</span>
                <span>{c.remote}</span>
                <span>{c.state}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="card scan-panel" data-no-osi>
          <div className="scan-head">
            <h3>🎯 nmap -sS farm.local</h3>
            <button className="btn-game" onClick={runScan}>
              ▶ Scan
            </button>
          </div>
          <div className="scan-grid mono">
            {PORTS.map((p, i) => {
              const st = scan > i ? STATE[p.p] ?? "closed" : scan === -1 ? "idle" : "pending";
              return (
                <span key={p.p} className={`sp ${st}`} title={`${p.p}/tcp ${p.s}: ${st}`}>
                  <b>{p.p}</b>
                  <small>{p.s}</small>
                  <em>{st === "idle" || st === "pending" ? "…" : st}</em>
                </span>
              );
            })}
          </div>
          <p className="mono dim small">
            {scan >= PORTS.length
              ? "Nmap done: 1 IP address (1 host up). 5 open, 4 filtered. 23/tcp filtered by the farm fence ✓"
              : "SYN scan of the 20 most common ports. Open ports are gates in the fence."}
          </p>
        </article>
      </div>
    </section>
  );
}
