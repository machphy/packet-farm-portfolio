"use client";

import { useEffect, useState } from "react";

const NAV = [
  { href: "#farmhouse", label: "Farmhouse", icon: "🏠" },
  { href: "#seasons", label: "Seasons", icon: "📅" },
  { href: "#skills", label: "Skills", icon: "🌱" },
  { href: "#harvest", label: "Harvest", icon: "🌾" },
  { href: "#trophies", label: "Trophies", icon: "🏆" },
  { href: "#mailbox", label: "Mailbox", icon: "✉️" },
];

export default function HUD({ repoCount, stars, base = "" }: { repoCount: number; stars: number; base?: string }) {
  const [theme, setTheme] = useState<"day" | "night">("day");
  const [clock, setClock] = useState("--:--");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setTheme((document.documentElement.dataset.theme as "day" | "night") || "day");
    const tick = () =>
      setClock(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);

  function toggle() {
    const next = theme === "day" ? "night" : "day";
    const root = document.documentElement;
    root.classList.remove("sunrise", "sunset");
    // force reflow so the animation restarts
    void root.offsetWidth;
    root.classList.add(next === "day" ? "sunrise" : "sunset");
    root.dataset.theme = next;
    localStorage.setItem("pf-theme", next);
    setTheme(next);
    window.setTimeout(() => root.classList.remove("sunrise", "sunset"), 3200);
  }

  return (
    <header className="hud">
      <a href={`${base}#top`} className="hud-player" aria-label="Back to top">
        <span className="hud-avatar">RS</span>
        <span className="hud-id">
          <b>machphy</b>
          <small>LVL 7 · SOC Analyst</small>
          <span className="xp" title="OSI layers mastered: 7/7">
            <i style={{ width: "100%" }} />
          </span>
        </span>
      </a>

      <div className="hud-stats">
        <span title="Public repositories">🌾 {repoCount}</span>
        <span title="Total stars">⭐ {stars}</span>
        <span title="Published CVEs">🛡️ 1 CVE</span>
        <span className="mono" title="Your local time">
          {theme === "day" ? "☀" : "🌙"} {clock}
        </span>
      </div>

      <nav className={`hud-nav ${open ? "open" : ""}`} aria-label="Sections">
        {NAV.map((n) => (
          <a key={n.href} href={`${base}${n.href}`} onClick={() => setOpen(false)}>
            <span aria-hidden>{n.icon}</span> {n.label}
          </a>
        ))}
        <a href="/Rajeev_Sharma_Resume.pdf" target="_blank" rel="noopener" className="hud-resume" onClick={() => setOpen(false)}>
          <span aria-hidden>📄</span> Resume
        </a>
      </nav>

      <div className="hud-actions">
        <button
          className={`daynight ${theme}`}
          onClick={toggle}
          aria-label={theme === "day" ? "Switch to night" : "Switch to day (sunrise)"}
          title={theme === "day" ? "Night mode" : "Sunrise"}
        >
          <span className="dn-track">
            <span className="dn-knob">{theme === "day" ? "☀️" : "🌙"}</span>
          </span>
        </button>
        <button className="hud-menu" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
          ☰
        </button>
      </div>
    </header>
  );
}
