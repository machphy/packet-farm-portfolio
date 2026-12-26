"use client";

import { skillFields } from "@/lib/data";
import { useInView } from "./useInView";

const CROPS = ["🌾", "🌽", "🥕", "🌻", "🥬", "🍅"];

export default function Fields() {
  const { ref, inView } = useInView<HTMLElement>(0.15);
  return (
    <section id="fields" ref={ref} className={`zone zone-fields ${inView ? "in" : ""}`}>
      <div className="zone-head">
        <span className="zone-kicker">🌱 ZONE 03 · FIELDS</span>
        <h2>Skill crops</h2>
        <p className="zone-sub">Each plot is a skill tree. Taller crops mean more time in the field.</p>
      </div>
      <div className="plots">
        {skillFields.map((f, fi) => (
          <article key={f.name} className="card plot">
            <header>
              <h3>
                {CROPS[fi % CROPS.length]} {f.name}
              </h3>
              <span className="layer-pill">{f.layer}</span>
            </header>
            <div className="crop-rows">
              {f.items.map((it, i) => (
                <div key={it.n} className="crop" title={`${it.n}: ${it.lvl}%`}>
                  <div className="crop-soil">
                    <div
                      className="crop-stalk"
                      style={{
                        height: inView ? `${it.lvl}%` : "4%",
                        transitionDelay: `${fi * 0.08 + i * 0.1}s`,
                      }}
                    >
                      <span>{CROPS[fi % CROPS.length]}</span>
                    </div>
                  </div>
                  <small>{it.n}</small>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
