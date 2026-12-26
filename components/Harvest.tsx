"use client";

import { useMemo, useState } from "react";
import { featured, type Featured } from "@/lib/data";
import type { Repo } from "@/lib/github";
import { useInView } from "./useInView";

const LANG_COLOR: Record<string, string> = {
  Python: "#3572A5", JavaScript: "#f1e05a", TypeScript: "#3178c6", HTML: "#e34c26", CSS: "#563d7c",
  Shell: "#89e051", Go: "#00ADD8", "DIGITAL Command Language": "#9a7b4f",
};

function Flow({ f, idx }: { f: Featured; idx: number }) {
  const W = 640;
  const n = f.flow.length;
  const gap = (W - 80) / (n - 1);
  const pts = f.flow.map((_, i) => 40 + i * gap);
  const path = `M${pts[0]} 60 L${pts[n - 1]} 60`;
  return (
    <svg className="flow" viewBox={`0 0 ${W} 130`} role="img" aria-label={`${f.title} data flow: ${f.flow.map((x) => x.label).join(" → ")}`}>
      <path d={path} className="flow-line" />
      <path d={path} className="flow-dash" />
      {[0, 1, 2].map((k) => (
        <circle key={k} r="6" className={`flow-pkt fp-${(idx + k) % 3}`}>
          <animateMotion dur="3.6s" begin={`${k * 1.2}s`} repeatCount="indefinite" path={path} />
        </circle>
      ))}
      {f.flow.map((node, i) => (
        <g key={node.id} transform={`translate(${pts[i]} 60)`} className="flow-node" style={{ animationDelay: `${i * 0.72}s` }}>
          <circle r="24" />
          <text y="7" textAnchor="middle" className="flow-icon">
            {node.icon}
          </text>
          <text y="46" textAnchor="middle" className="flow-label">
            {node.label}
          </text>
          {node.sub && (
            <text y="62" textAnchor="middle" className="flow-sub">
              {node.sub}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export default function Harvest({ repos }: { repos: Repo[] }) {
  const { ref, inView } = useInView<HTMLElement>(0.08);
  const [lang, setLang] = useState("All");
  const [sort, setSort] = useState<"stars" | "updated">("stars");
  const [q, setQ] = useState("");
  const [showAll, setShowAll] = useState(false);

  const langs = useMemo(() => {
    const m = new Map<string, number>();
    repos.forEach((r) => r.language && m.set(r.language, (m.get(r.language) ?? 0) + 1));
    return ["All", ...[...m.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l)];
  }, [repos]);

  const list = useMemo(() => {
    const ql = q.toLowerCase();
    return repos
      .filter((r) => lang === "All" || r.language === lang)
      .filter((r) => !ql || r.name.toLowerCase().includes(ql) || (r.description ?? "").toLowerCase().includes(ql))
      .sort((a, b) => (sort === "stars" ? b.stars - a.stars || +new Date(b.updated) - +new Date(a.updated) : +new Date(b.updated) - +new Date(a.updated)));
  }, [repos, lang, sort, q]);

  const visible = showAll ? list : list.slice(0, 18);
  const byName = new Map(repos.map((r) => [r.name, r]));

  return (
    <section id="harvest" ref={ref} className={`zone zone-harvest ${inView ? "in" : ""}`}>
      <div className="zone-head">
        <span className="zone-kicker">🌾 ZONE 05 · HARVEST (the silo)</span>
        <h2>Projects, harvested live from GitHub</h2>
        <p className="zone-sub">
          The featured crops show how data flows through each tool. Below that, every public repo is a hay bale. The list refreshes from github.com/machphy every hour.
        </p>
      </div>

      <div className="harvest-run" aria-hidden>
        <span className="mini-harvester">🚜💨</span>
      </div>

      <div className="featured">
        {featured.map((f, i) => {
          const r = byName.get(f.repo);
          return (
            <article key={f.repo} className="card feat" style={{ transitionDelay: `${i * 0.1}s` }}>
              <header>
                <h3>{f.title}</h3>
                {f.badge && <span className="badge">{f.badge}</span>}
                {r && <span className="mono dim">⭐ {r.stars}</span>}
              </header>
              <Flow f={f} idx={i} />
              <p>{f.blurb}</p>
              <div className="feat-foot">
                <div className="stack-tags">
                  {f.stack.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
                <a href={`https://github.com/machphy/${f.repo}`} target="_blank" rel="noopener noreferrer" className="btn-game ghost">
                  View code →
                </a>
              </div>
            </article>
          );
        })}
      </div>

      <div className="repo-tools" data-no-osi>
        <input
          type="search"
          placeholder="🔎 search the silo…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search repositories"
        />
        <div className="chips">
          {langs.slice(0, 8).map((l) => (
            <button key={l} className={`chip ${lang === l ? "on" : ""}`} onClick={() => setLang(l)}>
              {l !== "All" && <i style={{ background: LANG_COLOR[l] ?? "#999" }} />} {l}
            </button>
          ))}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value as "stars" | "updated")} aria-label="Sort">
          <option value="stars">⭐ Most stars</option>
          <option value="updated">🕒 Recently updated</option>
        </select>
      </div>

      <div className="bales">
        {visible.map((r, i) => (
          <a
            key={r.name}
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            className="bale"
            style={{ animationDelay: `${Math.min(i, 18) * 0.05}s` }}
          >
            <div className="bale-top">
              <span className="bale-name">{r.name.replace(/[-_]/g, " ")}</span>
              <span className="mono">⭐ {r.stars}</span>
            </div>
            <p>{r.description ?? "A crop from the early seasons: open it to see the code."}</p>
            <div className="bale-foot mono">
              {r.language && (
                <span>
                  <i style={{ background: LANG_COLOR[r.language] ?? "#999" }} /> {r.language}
                </span>
              )}
              <span>{new Date(r.updated).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
            </div>
          </a>
        ))}
      </div>
      {list.length > 18 && (
        <div className="center">
          <button className="btn-game" onClick={() => setShowAll((s) => !s)}>
            {showAll ? "Pack the silo ▲" : `Unload all ${list.length} bales ▼`}
          </button>
        </div>
      )}
    </section>
  );
}
