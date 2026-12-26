"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const Farm3D = dynamic(() => import("./Farm3D"), { ssr: false });

function canRun3D() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const conn = (navigator as any).connection;
  if (conn?.saveData) return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Loads the Three.js farm after the page is interactive; the SVG farm stays as the fallback. */
export default function Farm3DLoader({ mode = "drive" }: { mode?: "drive" | "showcase" }) {
  const [go, setGo] = useState(false);
  useEffect(() => {
    if (!canRun3D()) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const idle = (window as any).requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 300));
    idle(() => setGo(true));
  }, []);
  if (!go) return null;
  return (
    <Farm3D
      mode={mode}
      onReady={() => {
        // give the first frame a moment, then fade the SVG farm out
        setTimeout(() => {
          document.querySelector(".scene")?.classList.add("three-on");
          document.documentElement.classList.add("three-world");
        }, 250);
      }}
    />
  );
}
