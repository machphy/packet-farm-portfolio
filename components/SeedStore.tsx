"use client";

import { useState } from "react";
import { seedPackets, toolbelt } from "@/lib/data";
import { useInView } from "./useInView";

export default function SeedStore() {
  const { ref, inView } = useInView<HTMLElement>(0.12);
  const [flipped, setFlipped] = useState<number | null>(null);

  return (
    <section id="skills" ref={ref} className={`zone zone-skills ${inView ? "in" : ""}`}>
      <div className="zone-head">
        <span className="zone-kicker">🌱 ZONE 03 · SEED STORE</span>
        <h2>Skills &amp; toolkit</h2>
      </div>
      <p className="zone-sub">
        Every skill I use is a seed packet on the shelf. Flip one to see where I actually grew it. These are real work items from my resume, not made-up percentages.
      </p>

      <div className="packets">
        {seedPackets.map((p, i) => (
          <button
            key={p.name}
            className={`packet ${flipped === i ? "flipped" : ""}`}
            style={{ ["--pc" as string]: p.color, transitionDelay: `${i * 0.08}s` }}
            onClick={() => setFlipped((f) => (f === i ? null : i))}
            aria-pressed={flipped === i}
            aria-label={`${p.name}: show proof`}
          >
            <span className="packet-inner">
              <span className="packet-face front">
                <span className="packet-crimp" aria-hidden />
                <span className="packet-band">
                  <span className="packet-crop" aria-hidden>
                    {p.crop}
                  </span>
                  <span className="packet-variety mono">{p.variety}</span>
                </span>
                <span className="packet-name">{p.name}</span>
                <span className="packet-skills">
                  {p.skills.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </span>
                <span className="packet-foot mono">🌱 grown at: {p.grownAt} · tap to flip ↻</span>
              </span>
              <span className="packet-face back">
                <span className="packet-crimp" aria-hidden />
                <span className="packet-back-title">
                  {p.crop} Planting notes: where I used it
                </span>
                <span className="packet-proof">
                  {p.proof.map((x) => (
                    <span key={x}>✅ {x}</span>
                  ))}
                </span>
                <span className="packet-foot mono">↻ tap to flip back</span>
              </span>
            </span>
          </button>
        ))}
      </div>

      <div className="conveyor" aria-label="Daily toolbelt">
        <span className="conveyor-label mono">🧰 daily toolbelt → silo</span>
        <div className="conveyor-belt">
          <div className="conveyor-track">
            {[...toolbelt, ...toolbelt].map((t, i) => (
              <span key={i} className="crate-tag">
                📦 {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
