"use client";

import { useEffect, useState } from "react";

/**
 * Entry sequence: the visitor arrives at the farm's security gate.
 * The guard scans them (everything runs locally, nothing is sent anywhere),
 * grants access, and the wooden gates swing open onto the farm.
 */
function visitorInfo() {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Unknown OS";
  return { browser, os, screen: `${window.screen.width}×${window.screen.height}`, tz: Intl.DateTimeFormat().resolvedOptions().timeZone };
}

export default function SecurityGate() {
  const [phase, setPhase] = useState<"hidden" | "scan" | "granted" | "open">("hidden");
  const [lines, setLines] = useState<string[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (sessionStorage.getItem("pf-gate") === "1" || reduce) {
      root.classList.remove("gate-pending");
      return;
    }
    const v = visitorInfo();
    const script = [
      "🚜 Visitor approaching the farm gate…",
      `🔎 Fingerprint: ${v.browser} · ${v.os} · ${v.screen}`,
      `🕓 Timezone: ${v.tz}`,
      "🤝 TLS 1.3 handshake with gate guard … ✓",
      "🦠 Scanning boots for malware … clean ✓",
      "🧱 Firewall rule: allow visitor → farm:443 ✓",
      "🔐 Unlocking gate …",
    ];
    setPhase("scan");
    root.classList.remove("gate-pending");
    root.style.overflow = "hidden";
    const timers: number[] = [];
    script.forEach((l, i) => timers.push(window.setTimeout(() => setLines((x) => [...x, l]), 250 + i * 380)));
    const tGrant = 250 + script.length * 380 + 150;
    timers.push(window.setTimeout(() => setPhase("granted"), tGrant));
    timers.push(window.setTimeout(() => setPhase("open"), tGrant + 900));
    timers.push(window.setTimeout(() => finish(), tGrant + 2600));
    return () => timers.forEach(clearTimeout);
  }, []);

  function finish() {
    sessionStorage.setItem("pf-gate", "1");
    document.documentElement.style.overflow = "";
    setPhase("hidden");
  }

  if (phase === "hidden") return null;

  return (
    <div className={`gate gate-${phase}`} role="dialog" aria-label="Security gate">
      <div className="gate-sky" />
      <div className="gate-scanbeam" aria-hidden />
      <div className="gate-door left" aria-hidden>
        <span className="plank" />
        <span className="plank" />
        <span className="plank" />
        <span className="brace" />
        <span className="gate-sign">PACKET FARM</span>
      </div>
      <div className="gate-door right" aria-hidden>
        <span className="plank" />
        <span className="plank" />
        <span className="plank" />
        <span className="brace" />
        <span className="gate-sign">AUTHORIZED ONLY</span>
      </div>
      <div className={`gate-lock ${phase !== "scan" ? "unlocked" : ""}`} aria-hidden>
        {phase === "scan" ? "🔒" : "🔓"}
      </div>

      <div className="gate-console mono">
        <div className="gate-title">🛡️ FARM GATE · SECURITY CHECKPOINT</div>
        {lines.map((l) => (
          <div key={l} className="gate-line">
            {l}
          </div>
        ))}
        {phase !== "scan" && <div className="gate-granted">ACCESS GRANTED: welcome to the farm, visitor 🌾</div>}
        <span className="caret">▌</span>
      </div>
      <p className="gate-privacy mono">all checks run in your browser · nothing is collected</p>

      <button className="gate-skip" onClick={finish}>
        Skip ⏭
      </button>
    </div>
  );
}
