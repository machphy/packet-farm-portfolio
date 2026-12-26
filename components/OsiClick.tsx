"use client";

import { useEffect, useRef, useState } from "react";
import { OSI } from "@/lib/data";

type Burst = { id: number; x: number; y: number };

/**
 * Click anywhere (outside links, buttons, inputs) and a packet gets encapsulated
 * from L7 down to L1, then falls into the soil as bits.
 */
export default function OsiClick() {
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [layer, setLayer] = useState<number | null>(null);
  const idRef = useRef(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function onDown(e: PointerEvent) {
      const t = e.target as HTMLElement;
      if (t.closest("a,button,input,textarea,select,label,[data-no-osi]")) return;
      if (e.button !== 0) return;
      const id = ++idRef.current;
      setBursts((b) => [...b.slice(-2), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 2600);

      // walk the inspector from L7 → L1
      if (timer.current) window.clearInterval(timer.current);
      let n = 7;
      setLayer(7);
      timer.current = window.setInterval(
        () => {
          n--;
          if (n < 1) {
            if (timer.current) window.clearInterval(timer.current);
            window.setTimeout(() => setLayer(null), 900);
            return;
          }
          setLayer(n);
        },
        reduce ? 60 : 210,
      );
    }
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);

  const cur = OSI.find((l) => l.n === layer);

  return (
    <>
      <div className="osi-layer-fx" aria-hidden>
        {bursts.map((b) => (
          <div key={b.id} className="osi-burst" style={{ left: b.x, top: b.y }}>
            {OSI.map((l, i) => (
              <span key={l.n} className="osi-chip" style={{ animationDelay: `${i * 0.21}s`, background: l.color }}>
                L{l.n} {l.hdr}
              </span>
            ))}
            <span className="osi-seed" style={{ animationDelay: "1.55s" }}>
              0101
            </span>
            <span className="osi-ripple" style={{ animationDelay: "1.9s" }} />
          </div>
        ))}
      </div>
      <div className={`osi-inspector ${cur ? "show" : ""}`} role="status" aria-live="polite">
        {cur && (
          <>
            <b style={{ color: cur.color }}>
              L{cur.n} · {cur.name}
            </b>
            <span className="mono">
              {cur.pdu}: {cur.hdr}
            </span>
            <small>🌾 {cur.farm}</small>
            <span className="osi-mini">
              {OSI.map((l) => (
                <i key={l.n} className={l.n >= cur.n ? "on" : ""} style={{ background: l.n >= cur.n ? l.color : undefined }} />
              ))}
            </span>
          </>
        )}
      </div>
    </>
  );
}
