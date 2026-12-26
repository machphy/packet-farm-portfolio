"use client";

import { profile } from "@/lib/data";
import { useInView } from "./useInView";

const ABILITIES = [
  { icon: "📡", k: "Monitor", v: "IBM QRadar alert triage & investigation" },
  { icon: "🔍", k: "Investigate", v: "Firewall, WAF, AD & EDR log correlation" },
  { icon: "🦅", k: "Hunt", v: "CrowdStrike Falcon Advanced Search" },
  { icon: "🤖", k: "Automate", v: "Cortex XSOAR playbooks in Python" },
  { icon: "🗡️", k: "Break", v: "OWASP Top 10 with Burp Suite · 1 CVE" },
];

export default function Farmhouse() {
  const { ref, inView } = useInView<HTMLElement>();
  return (
    <section id="farmhouse" ref={ref} className={`zone zone-house ${inView ? "in" : ""}`}>
      <div className="zone-head">
        <span className="zone-kicker">🏠 ZONE 01 · FARMHOUSE</span>
        <h2>Player profile</h2>
      </div>
        <p className="zone-sub">The farmer who keeps the packets in line.</p>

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
          <div className="abilities">
            {ABILITIES.map((a, n) => (
              <div key={a.k} className="ability" style={{ transitionDelay: `${n * 0.1}s` }}>
                <span className="ability-icon" aria-hidden>
                  {a.icon}
                </span>
                <b>{a.k}</b>
                <small>{a.v}</small>
              </div>
            ))}
          </div>
          <div className="char-links">
            <a href="/Rajeev_Sharma_Resume.pdf" target="_blank" rel="noopener" className="btn-game" download>
              📄 Download resume
            </a>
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
          <div className="terminal">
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
              QRadar · CrowdStrike Falcon · Cortex XSOAR · Burp Suite{"\n"}
              <span className="p">$</span> sudo tail -f /var/log/alerts{"\n"}
              <span className="ok">[ok]</span> offense#4471 · PA-FW deny burst · false positive, closed{"\n"}
              <span className="warn">[!!]</span> Falcon: suspicious cmdline on srv-07 · escalated to L2{"\n"}
              <span className="p">$</span> <span className="caret">▌</span>
            </pre>
          </div>
        </article>
      </div>
    </section>
  );
}
