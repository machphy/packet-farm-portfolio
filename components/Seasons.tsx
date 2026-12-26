"use client";

import { useEffect, useRef, useState } from "react";
import { seasons } from "@/lib/data";

export default function Seasons() {
  const ref = useRef<HTMLElement | null>(null);
  const [p, setP] = useState(0);

  useEffect(() => {
    function onScroll() {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const prog = (vh - r.top) / (r.height + vh * 0.4);
      setP(Math.max(0, Math.min(1, prog)));
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // seasons listed newest first; the tractor drives oldest → newest
  const ordered = [...seasons].reverse();

  return (
    <section id="seasons" ref={ref} className="zone zone-seasons">
      <div className="zone-head">
        <span className="zone-kicker">📅 ZONE 02 · SEASONS</span>
        <h2>Career road</h2>
        <p className="zone-sub">Scroll and the tractor drives from sowing to harvest.</p>
      </div>

      <div className="road" aria-hidden>
        <div className="road-line" />
        <div className="road-done" style={{ width: `${p * 100}%` }} />
        <div className="road-tractor" style={{ left: `calc(${p * 100}% - 28px)` }}>
          🚜
        </div>
        {ordered.map((s, i) => (
          <span
            key={s.role}
            className={`road-stop ${p >= i / (ordered.length - 1) - 0.02 ? "reached" : ""}`}
            style={{ left: `${(i / (ordered.length - 1)) * 100}%` }}
          >
            {s.crop}
          </span>
        ))}
      </div>

      <div className="season-grid">
        {ordered.map((s, i) => (
          <article
            key={s.role}
            className={`card season ${p >= i / (ordered.length - 1) - 0.05 ? "lit" : ""}`}
          >
            <div className="season-tag">
              <span>{s.crop}</span> {s.season}
            </div>
            <h3>{s.role}</h3>
            <p className="mono dim">
              {s.org} · {s.period}
            </p>
            <ul>
              {s.points.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
