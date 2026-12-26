"use client";

import { trophies } from "@/lib/data";
import { useInView } from "./useInView";

export default function Trophies() {
  const { ref, inView } = useInView<HTMLElement>();
  return (
    <section id="trophies" ref={ref} className={`zone zone-trophies ${inView ? "in" : ""}`}>
      <div className="zone-head">
        <span className="zone-kicker">🏆 ZONE 06 · TROPHY SHED</span>
        <h2>Achievements unlocked</h2>
      </div>
      <div className="shelf">
        {trophies.map((t, i) => {
          const inner = (
            <>
              <span className="trophy-icon">{t.icon}</span>
              <b>{t.title}</b>
              <p>{t.text}</p>
              <span className="unlock mono">ACHIEVEMENT UNLOCKED</span>
            </>
          );
          return t.href ? (
            <a key={t.title} href={t.href} target="_blank" rel="noopener noreferrer" className="trophy" style={{ transitionDelay: `${i * 0.1}s` }}>
              {inner}
            </a>
          ) : (
            <div key={t.title} className="trophy" style={{ transitionDelay: `${i * 0.1}s` }}>
              {inner}
            </div>
          );
        })}
      </div>
    </section>
  );
}
