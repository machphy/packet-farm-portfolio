import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import snapshot from "@/data/repos.json";
import { getRepos, type Repo } from "@/lib/github";
import { caseStudies, caseStudyByRepo } from "@/lib/caseStudies";
import { getReadme, parseReadme, inline, type Block } from "@/lib/readme";
import HUD from "@/components/HUD";
import Flow from "@/components/Flow";
import Farm3DLoader from "@/components/Farm3DLoader";

export const revalidate = 3600;
export const dynamicParams = true;

export function generateStaticParams() {
  return (snapshot as Repo[]).map((r) => ({ slug: r.name }));
}

const pretty = (name: string) => name.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).trim();

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cs = caseStudyByRepo.get(slug);
  const repo = (snapshot as Repo[]).find((r) => r.name === slug);
  const title = cs?.title ?? pretty(slug);
  return {
    title: `${title} · Case study · Rajeev Sharma`,
    description: cs?.tagline ?? repo?.description ?? `Case study of ${title} by Rajeev Sharma.`,
  };
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (b.t === "h") return b.level <= 2 ? <h3 key={i}>{b.text}</h3> : <h4 key={i}>{b.text}</h4>;
        if (b.t === "ul")
          return (
            <ul key={i}>
              {b.items.slice(0, 14).map((x, k) => (
                <li key={k}>{x}</li>
              ))}
            </ul>
          );
        if (b.t === "code")
          return (
            <pre key={i} className="cs-code">
              {b.text}
            </pre>
          );
        return <p key={i}>{b.text}</p>;
      })}
    </>
  );
}

/** Build a simple flow for repos without a hand-written one, from their language/topics. */
function autoFlow(repo: Repo) {
  const lang = repo.language ?? "Code";
  const web = ["HTML", "CSS", "JavaScript", "TypeScript"].includes(lang);
  return web
    ? [
        { id: "u", label: "Visitor", sub: "browser", icon: "🧑" },
        { id: "h", label: "HTML", sub: "structure", icon: "🧱" },
        { id: "c", label: "CSS", sub: "style", icon: "🎨" },
        { id: "j", label: "JS", sub: "behaviour", icon: "⚙️" },
        { id: "o", label: "Result", sub: "UI", icon: "✨" },
      ]
    : [
        { id: "i", label: "Input", sub: "data / logs", icon: "📥" },
        { id: "p", label: lang, sub: "processing", icon: "🛠️" },
        { id: "a", label: "Analysis", sub: "logic", icon: "🔍" },
        { id: "o", label: "Output", sub: "report / UI", icon: "📊" },
      ];
}

export default async function CaseStudyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const repos = await getRepos();
  const repo = repos.find((r) => r.name === slug) ?? (snapshot as Repo[]).find((r) => r.name === slug);
  if (!repo) notFound();

  const cs = caseStudyByRepo.get(slug);
  const stars = repos.reduce((s, r) => s + r.stars, 0);
  const order = [...caseStudies.map((c) => c.repo), ...repos.filter((r) => !caseStudyByRepo.has(r.name)).sort((a, b) => b.stars - a.stars).map((r) => r.name)];
  const idx = order.indexOf(slug);
  const prev = idx > 0 ? order[idx - 1] : null;
  const next = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;

  let blocks: Block[] = [];
  let summary = repo.description ?? "";
  if (!cs) {
    const md = await getReadme(slug);
    if (md) {
      blocks = parseReadme(md, 36);
      // the first heading is usually the title; drop it
      if (blocks[0]?.t === "h") blocks = blocks.slice(1);
      if (!summary) {
        const p = blocks.find((b) => b.t === "p");
        if (p && p.t === "p") summary = p.text;
      }
    }
  }
  const title = cs?.title ?? pretty(slug);
  const updated = new Date(repo.updated).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

  return (
    <>
      <Farm3DLoader mode="showcase" />
      <HUD repoCount={repos.length} stars={stars} base="/" />
      <main className="cs">
        <nav className="cs-crumbs mono">
          <Link href="/#harvest">← back to the harvest</Link>
          <span>/</span>
          <span>case studies</span>
          <span>/</span>
          <b>{slug}</b>
        </nav>

        <header className="cs-hero">
          <div className="zone-head cs-sign">
            <span className="zone-kicker">🌾 CROP REPORT · CASE STUDY</span>
            <h1>{title}</h1>
          </div>
          <div className="card cs-intro">
            <p className="cs-tagline">{cs?.tagline ?? (summary ? inline(summary) : "A crop from the early seasons on my farm. Here's what it is and how it's built.")}</p>
            <div className="cs-meta">
              {cs && (
                <span>
                  <small>Role</small>
                  {cs.role}
                </span>
              )}
              <span>
                <small>Type</small>
                {cs?.kind ?? (repo.language ? `${repo.language} project` : "Project")}
              </span>
              <span>
                <small>Year</small>
                {cs?.year ?? new Date(repo.updated).getFullYear()}
              </span>
              <span>
                <small>Stars</small>⭐ {repo.stars}
              </span>
              <span>
                <small>Last tended</small>
                {updated}
              </span>
            </div>
            <div className="cs-actions">
              {cs?.badge && <span className="badge">{cs.badge}</span>}
              <a className="btn-game" href={repo.url} target="_blank" rel="noopener noreferrer">
                View code on GitHub →
              </a>
              {repo.homepage && (
                <a className="btn-game ghost" href={repo.homepage} target="_blank" rel="noopener noreferrer">
                  {repo.homepage.includes("pypi.org") ? "PyPI package" : "Live demo"} ↗
                </a>
              )}
              {cs?.links
                .filter((l) => l.href !== repo.url)
                .map((l) => (
                  <a key={l.href} className="btn-game ghost" href={l.href} target="_blank" rel="noopener noreferrer">
                    {l.label} ↗
                  </a>
                ))}
            </div>
          </div>
        </header>

        <section className="card cs-block">
          <h2>🔀 Architecture: the irrigation map</h2>
          <Flow f={{ title, flow: cs?.flow?.length ? cs.flow : autoFlow(repo) }} />
          <p className="dim">{cs?.flowNote ?? "How data or the user's request flows through the project, from input to result."}</p>
        </section>

        {cs ? (
          <>
            <div className="cs-grid">
              <section className="card cs-block">
                <h2>🪨 The problem: soil test</h2>
                {cs.problem.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </section>
              <section className="card cs-block">
                <h2>🌾 Results: the harvest</h2>
                <ul className="cs-checks">
                  {cs.results.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </section>
            </div>

            <section className="card cs-block">
              <h2>🚜 My approach: ploughing plan</h2>
              <ol className="cs-steps">
                {cs.approach.map((a, i) => (
                  <li key={a.step}>
                    <span className="cs-step-n">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <b>{a.step}</b>
                      <p>{a.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="card cs-block">
              <h2>🐛 Challenges: pests in the field</h2>
              <div className="cs-challenges">
                {cs.challenges.map((c) => (
                  <div key={c.title} className="cs-challenge">
                    <b>{c.title}</b>
                    <p>{c.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            <div className="cs-grid">
              <section className="card cs-block">
                <h2>🧠 What I learned</h2>
                <ul className="cs-checks">
                  {cs.learned.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </section>
              <section className="card cs-block">
                <h2>🧰 Tools in the shed</h2>
                <div className="stack-tags">
                  {cs.stack.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
              </section>
            </div>
          </>
        ) : (
          <>
            <section className="card cs-block cs-readme">
              <h2>📖 Field notes (from the README)</h2>
              {blocks.length ? <Blocks blocks={blocks} /> : <p>This repo doesn&apos;t have a README yet. Open the code on GitHub to look around.</p>}
              <p className="mono dim small">Generated automatically from the project&apos;s README on GitHub, refreshed daily.</p>
            </section>
            <section className="card cs-block">
              <h2>🧰 Tools in the shed</h2>
              <div className="stack-tags">
                {repo.language && <span>{repo.language}</span>}
                {repo.topics.map((t) => (
                  <span key={t}>{t}</span>
                ))}
                <span>Git & GitHub</span>
              </div>
            </section>
          </>
        )}

        <nav className="cs-next">
          {prev ? (
            <Link className="btn-game ghost" href={`/projects/${prev}`}>
              ← {pretty(prev)}
            </Link>
          ) : (
            <span />
          )}
          <Link className="btn-game" href="/#harvest">
            🌾 All projects
          </Link>
          {next ? (
            <Link className="btn-game ghost" href={`/projects/${next}`}>
              {pretty(next)} →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </main>
    </>
  );
}
