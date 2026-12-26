"use client";

import { profile } from "@/lib/data";
import { useInView } from "./useInView";

const ATTR = [
  { k: "DETECT", v: 92 },
  { k: "RESPOND", v: 86 },
  { k: "HUNT", v: 76 },
  { k: "EXPLOIT", v: 80 },
  { k: "AUTOMATE", v: 84 },
];

export default function Farmhouse() {
  const { ref, inView } = useInView<HTMLElement>();
  return (
    <section id="farmhouse" ref={ref} className={`zone zone-house ${inView ? "in" : ""}`}>
      <div className="zone-head">
        <span className="zone-kicker">🏠 ZONE 01 · FARMHOUSE</span>
        <h2>Player profile</h2>
        <p className="zone-sub">The farmer who keeps the packets in line.</p>
      </div>

      <div className="house-grid">
        <article className="card char-card">
          <div className="char-top">
            <div className="char-portrait" aria-hidden>
              <span>🧑‍🌾</span>
              <i className="shield">🛡️</i>
            </div>
            <div>
              <h3>{profile.name}</h3>
              <p className="char-class">{profile.title}</p>
              <p className="mono dim">
                📍 {profile.location} · 🏢 Guild: {profile.company}
              </p>
            </div>
          </div>
          <div className="attrs">
            {ATTR.map((a, i) => (
              <div key={a.k} className="attr">
                <span className="mono">{a.k}</span>
                <span className="bar">
                  <i style={{ width: inView ? `${a.v}%` : 0, transitionDelay: `${i * 0.12}s` }} />
                </span>
                <b className="mono">{a.v}</b>
              </div>
            ))}
          </div>
          <div className="char-links">
            <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className="btn-game ghost">
              GitHub
            </a>
            <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" className="btn-game ghost">
              LinkedIn
            </a>
            <a href={profile.links.tryhackme} target="_blank" rel="noopener noreferrer" className="btn-game ghost">
              TryHackMe
            </a>
            <a href={profile.links.credly} target="_blank" rel="noopener noreferrer" className="btn-game ghost">
              Credly
            </a>
          </div>
        </article>

        <article className="card lore">
          <h3>📖 Lore</h3>
          <p className="quote">“{profile.tagline}”</p>
          <p>{profile.summary}</p>
          <div className="stat-tiles">
            {profile.stats.map((s) => (
              <div key={s.label} className="tile">
                <b>{s.value}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
          <div className="terminal" data-no-osi>
            <div className="term-bar">
              <i />
              <i />
              <i />
              <span>rajeev@packet-farm:~</span>
            </div>
            <pre>
              <span className="p">$</span> whoami{"\n"}
              rajeev · soc-analyst · cve-hunter{"\n"}
              <span className="p">$</span> cat focus.txt{"\n"}
              SIEM triage · EDR/NDR hunts · SOAR playbooks · AppSec{"\n"}
              <span className="p">$</span> sudo tail -f /var/log/alerts{"\n"}
              <span className="ok">[ok]</span> offense#4471 closed · false positive tuned{"\n"}
              <span className="warn">[!!]</span> beaconing 60s → 185.x.x.x · escalated L2{"\n"}
              <span className="p">$</span> <span className="caret">▌</span>
            </pre>
          </div>
        </article>
      </div>
    </section>
  );
}
