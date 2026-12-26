"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { featured } from "@/lib/data";
import Flow from "./Flow";
import type { Repo } from "@/lib/github";
import { useInView } from "./useInView";

const LANG_COLOR: Record<string, string> = {
  Python: "#3572A5", JavaScript: "#f1e05a", TypeScript: "#3178c6", HTML: "#e34c26", CSS: "#563d7c",
  Shell: "#89e051", Go: "#00ADD8", "DIGITAL Command Language": "#9a7b4f",
};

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
        <span className="zone-kicker">🌾 ZONE 04 · HARVEST (the silo)</span>
        <h2>Projects, harvested live from GitHub</h2>
      </div>
        <p className="zone-sub">
          The featured crops show how data flows through each tool. Below that, every public repo is a hay bale. The list refreshes from github.com/machphy every hour.
        </p>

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
                <Link href={`/projects/${f.repo}`} className="btn-game">
                  📖 Read case study →
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      <div className="repo-tools">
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
          <Link
            key={r.name}
            href={`/projects/${r.name}`}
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
              <span>case study →</span>
            </div>
          </Link>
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
