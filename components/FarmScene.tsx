"use client";

import { useEffect, useState } from "react";

// Deterministic pseudo-random so server and client render the same stars.
function seeded(n: number) {
  let s = 1337;
  return Array.from({ length: n }, () => {
    s = (s * 16807) % 2147483647;
    const a = s / 2147483647;
    s = (s * 16807) % 2147483647;
    const b = s / 2147483647;
    s = (s * 16807) % 2147483647;
    return { x: a * 1600, y: b * 420, r: 0.6 + (s / 2147483647) * 1.6, d: (s % 50) / 10 };
  });
}
const STARS = seeded(140);
const FIREFLIES = seeded(18).map((p) => ({ ...p, y: 600 + (p.y / 420) * 260 }));

const CABLE =
  "M310 452 C 380 400, 440 400, 500 410 S 650 470, 800 468 S 960 410, 1040 412 S 1240 420, 1320 432";

const DIALOG = [
  "Welcome to Packet Farm! 🌾 I'm Rajeev, a SOC Analyst at Airtel.",
  "Every crop row out there is an OSI layer. The tractor carries packets, and the windmill routes them.",
  "Every building is clickable. Press ☀/🌙 to change the time of day, then scroll to walk through the farm.",
];

function Tag({ x, y, text, href, w }: { x: number; y: number; text: string; href: string; w: number }) {
  return (
    <a href={href} className="scene-tag" aria-label={text}>
      <g transform={`translate(${x} ${y})`}>
        <g className="tag-inner">
        <rect x={-w / 2} y={-14} width={w} height={22} rx={4} />
        <text x={0} y={2} textAnchor="middle">
          {text}
        </text>
        <path d="M-5 8 L0 15 L5 8 Z" />
        </g>
      </g>
    </a>
  );
}

export default function FarmScene() {
  const [line, setLine] = useState(0);
  const [typed, setTyped] = useState("");

  useEffect(() => {
    const full = DIALOG[line];
    let i = 0;
    setTyped("");
    const id = setInterval(() => {
      i++;
      setTyped(full.slice(0, i));
      if (i >= full.length) clearInterval(id);
    }, 22);
    return () => clearInterval(id);
  }, [line]);

  return (
    <section className="scene" id="top" aria-label="Packet Farm: interactive farm world">
      <div className="sky sky-day" />
      <div className="sky sky-dawn" />
      <div className="sky sky-night" />

      <svg className="world" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" role="img" aria-label="A farm where tractors carry network packets">
        <defs>
          <pattern id="wheat" width="16" height="40" patternUnits="userSpaceOnUse">
            <rect width="16" height="40" className="soil-a" />
            <path d="M8 40 L8 12" className="stalk" />
            <ellipse cx="8" cy="10" rx="3" ry="7" className="grain" />
            <path d="M2 40 L3 22" className="stalk thin" />
            <ellipse cx="3" cy="20" rx="2" ry="5" className="grain" />
          </pattern>
          <pattern id="greens" width="20" height="40" patternUnits="userSpaceOnUse">
            <rect width="20" height="40" className="soil-b" />
            <path d="M10 40 C 6 30, 4 26, 2 22 M10 40 C 14 30, 16 26, 18 22 M10 40 L10 20" className="leaf" />
          </pattern>
          <pattern id="stubble" width="10" height="40" patternUnits="userSpaceOnUse">
            <rect width="10" height="40" className="soil-c" />
            <path d="M3 40 L3 33 M7 40 L7 35" className="stubble" />
          </pattern>
          <radialGradient id="sunGlow">
            <stop offset="0%" stopColor="#fff7c2" />
            <stop offset="45%" stopColor="#ffd34d" />
            <stop offset="100%" stopColor="#ffb300" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="moonGlow">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#e6ecff" />
            <stop offset="100%" stopColor="#9fb4ff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="beam" x1="0" x2="1">
            <stop offset="0%" stopColor="#fff6b0" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#fff6b0" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="beamL" x1="1" x2="0">
            <stop offset="0%" stopColor="#fff6b0" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#fff6b0" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* stars */}
        <g className="stars">
          {STARS.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} style={{ animationDelay: `${s.d}s` }} />
          ))}
        </g>

        {/* sun & moon */}
        <g className="sun">
          <circle cx="1080" cy="170" r="150" fill="url(#sunGlow)" />
          <circle cx="1080" cy="170" r="58" className="sun-core" />
        </g>
        <g className="moon">
          <circle cx="1080" cy="160" r="110" fill="url(#moonGlow)" opacity="0.5" />
          <circle cx="1080" cy="160" r="42" fill="#f4f6ff" />
          <circle cx="1065" cy="150" r="8" fill="#d9def0" />
          <circle cx="1095" cy="172" r="5" fill="#d9def0" />
          <circle cx="1086" cy="138" r="4" fill="#d9def0" />
        </g>

        {/* clouds */}
        <g className="clouds">
          <g className="cloud c1">
            <ellipse cx="0" cy="0" rx="70" ry="24" />
            <ellipse cx="40" cy="-14" rx="44" ry="26" />
            <ellipse cx="-34" cy="-8" rx="36" ry="20" />
          </g>
          <g className="cloud c2">
            <ellipse cx="0" cy="0" rx="90" ry="26" />
            <ellipse cx="46" cy="-16" rx="50" ry="28" />
            <ellipse cx="-40" cy="-10" rx="40" ry="22" />
          </g>
          <g className="cloud c3">
            <ellipse cx="0" cy="0" rx="60" ry="18" />
            <ellipse cx="28" cy="-12" rx="34" ry="20" />
          </g>
        </g>

        {/* birds by day, bats-ish shapes at night */}
        <g className="birds">
          <path d="M0 0 q 8 -8 16 0 q 8 -8 16 0" />
          <path d="M40 20 q 6 -6 12 0 q 6 -6 12 0" />
          <path d="M-30 30 q 6 -6 12 0 q 6 -6 12 0" />
        </g>

        {/* far hills */}
        <path className="hill-far" d="M0 520 C 200 430, 380 470, 560 450 S 900 400, 1100 440 S 1450 420, 1600 450 L1600 640 L0 640 Z" />
        <path className="hill-mid" d="M0 560 C 160 500, 340 520, 520 510 S 860 480, 1080 500 S 1420 480, 1600 510 L1600 660 L0 660 Z" />

        {/* trees */}
        {[60, 110, 620, 660, 960, 1520, 1560].map((x, i) => (
          <g key={x} className="tree" transform={`translate(${x} ${505 + (i % 2) * 10})`}>
            <rect x="-4" y="0" width="8" height="26" className="trunk" />
            <circle cx="0" cy="-8" r="22" className="leaves" />
            <circle cx="-12" cy="2" r="14" className="leaves" />
            <circle cx="12" cy="2" r="14" className="leaves" />
          </g>
        ))}

        {/* network cable + poles */}
        <path d={CABLE} className="cable" />
        <path d={CABLE} className="cable-glow" />
        {[500, 1040].map((x) => (
          <g key={x} className="pole" transform={`translate(${x} 410)`}>
            <rect x="-3" y="0" width="6" height="110" />
            <rect x="-22" y="4" width="44" height="5" />
            <circle cx="-18" cy="2" r="3" className="insul" />
            <circle cx="18" cy="2" r="3" className="insul" />
          </g>
        ))}

        {/* packets on the cable */}
        <g className="packets">
          {[0, 1.3, 2.6, 3.9].map((b, i) => (
            <g key={i}>
              <rect x="-9" y="-7" width="18" height="14" rx="3" className={`pkt pkt-${i % 3}`}>
                <animateMotion dur="5.2s" begin={`${b}s`} repeatCount="indefinite" path={CABLE} rotate="auto" />
              </rect>
            </g>
          ))}
          {/* reply traffic */}
          {[0.6, 3].map((b, i) => (
            <rect key={i} x="-7" y="-6" width="14" height="12" rx="3" className="pkt pkt-ack">
              <animateMotion dur="5.2s" begin={`${b}s`} repeatCount="indefinite" path={CABLE} keyPoints="1;0" keyTimes="0;1" calcMode="linear" />
            </rect>
          ))}
          {/* malicious packet dropped at the router */}
          <g className="pkt-bad">
            <rect x="-9" y="-7" width="18" height="14" rx="3">
              <animateMotion dur="6s" repeatCount="indefinite" path={CABLE} keyPoints="1;0.52;0.52" keyTimes="0;0.6;1" calcMode="linear" />
              <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.6;0.66;1" dur="6s" repeatCount="indefinite" />
            </rect>
          </g>
          <g transform="translate(880 500)" className="drop-flash">
            <text textAnchor="middle" className="drop-text">
              DROP 23/tcp
              <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.58;0.62;0.85;1" dur="6s" repeatCount="indefinite" />
            </text>
          </g>
        </g>

        {/* farmhouse = client */}
        <g className="house" transform="translate(250 440)">
          <rect x="-10" y="20" width="130" height="80" className="wall" />
          <path d="M-22 24 L55 -30 L132 24 Z" className="roof" />
          <rect x="18" y="44" width="26" height="22" className="window" />
          <rect x="74" y="54" width="26" height="46" className="door" />
          <rect x="90" y="-18" width="14" height="30" className="chimney" />
          <circle cx="97" cy="-30" r="7" className="smoke s1" />
          <circle cx="104" cy="-46" r="9" className="smoke s2" />
        </g>

        {/* windmill = router / firewall */}
        <a href="#skills" className="clickable">
          <g transform="translate(800 470)">
            <path d="M-26 0 L-10 -150 L10 -150 L26 0 Z" className="mill-tower" />
            <rect x="-12" y="-40" width="24" height="40" className="door" />
            <g transform="translate(0 -152)">
              <g className="blades">
                {[0, 90, 180, 270].map((a) => (
                  <g key={a} transform={`rotate(${a})`}>
                    <rect x="-5" y="-110" width="10" height="110" className="blade-arm" />
                    <rect x="5" y="-108" width="22" height="80" className="blade-sail" />
                  </g>
                ))}
              </g>
              <circle r="10" className="hub" />
            </g>
          </g>
        </a>

        {/* barn = SOC */}
        <a href="#seasons" className="clickable">
          <g transform="translate(1060 440)">
            <rect x="0" y="20" width="150" height="90" className="barn-wall" />
            <path d="M-12 26 L30 -26 L120 -26 L162 26 Z" className="barn-roof" />
            <path d="M50 110 L50 56 L100 56 L100 110 M50 56 L100 110 M100 56 L50 110" className="barn-door" />
            <rect x="58" y="-12" width="34" height="22" className="barn-sign" />
            <text x="75" y="4" textAnchor="middle" className="barn-text">SOC</text>
            <circle cx="20" cy="40" r="5" className="siren" />
          </g>
        </a>

        {/* silo = server */}
        <a href="#harvest" className="clickable">
          <g transform="translate(1320 380)">
            <rect x="-36" y="20" width="72" height="150" rx="6" className="silo" />
            <path d="M-36 22 Q 0 -30 36 22 Z" className="silo-cap" />
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={-18 + i * 9} cy={150} r="3" className={`led led-${i}`} />
            ))}
            {[50, 80, 110].map((y) => (
              <line key={y} x1="-36" x2="36" y1={y} y2={y} className="silo-band" />
            ))}
          </g>
        </a>

        {/* scene tags */}
        <Tag x={305} y={392} w={150} text="CLIENT 10.0.0.7" href="#farmhouse" />
        <Tag x={800} y={270} w={140} text="ROUTER + FW" href="#skills" />
        <Tag x={1135} y={392} w={120} text="SOC · BARN" href="#seasons" />
        <Tag x={1320} y={360} w={170} text="SERVER :443 · REPOS" href="#harvest" />

        {/* field rows = OSI layers */}
        <g className="field">
          {Array.from({ length: 7 }).map((_, i) => (
            <g key={i}>
              <rect x="0" y={620 + i * 40} width="1600" height="40" fill={i % 2 ? "url(#greens)" : "url(#wheat)"} />
              <text x="14" y={646 + i * 40} className="row-label">
                L{7 - i}
              </text>
            </g>
          ))}
          {/* harvested strip that grows behind the harvester */}
          <rect x="0" y="820" width="1600" height="40" fill="url(#stubble)" className="harvested" />
        </g>

        {/* tractor: row L4 (transport) */}
        <g className="tractor-run">
          <g transform="translate(0 702)">
            <polygon points="150,8 520,-40 520,70" fill="url(#beam)" className="beam" />
            {/* trailer with packets */}
            <g transform="translate(-170 0)">
              <rect x="0" y="0" width="120" height="34" rx="3" className="trailer" />
              <rect x="6" y="-26" width="34" height="26" className="crate c-http" />
              <text x="23" y="-9" textAnchor="middle" className="crate-t">HTTP</text>
              <rect x="44" y="-26" width="34" height="26" className="crate c-tcp" />
              <text x="61" y="-9" textAnchor="middle" className="crate-t">TCP</text>
              <rect x="82" y="-26" width="34" height="26" className="crate c-ip" />
              <text x="99" y="-9" textAnchor="middle" className="crate-t">IP</text>
              <g transform="translate(30 40)" className="wheel">
                <circle r="13" />
                <path d="M-13 0 H13 M0 -13 V13" />
              </g>
              <g transform="translate(92 40)" className="wheel">
                <circle r="13" />
                <path d="M-13 0 H13 M0 -13 V13" />
              </g>
              <rect x="120" y="18" width="40" height="4" className="hitch" />
            </g>
            {/* tractor body */}
            <rect x="0" y="-6" width="120" height="40" rx="6" className="t-body" />
            <rect x="80" y="-10" width="60" height="30" rx="5" className="t-hood" />
            <path d="M8 -6 L14 -62 L70 -62 L76 -6 Z" className="t-cab" />
            <path d="M20 -52 L24 -14 L62 -14 L66 -52 Z" className="t-glass" />
            <rect x="118" y="-34" width="6" height="26" className="t-pipe" />
            <circle cx="121" cy="-44" r="6" className="puff p1" />
            <circle cx="128" cy="-60" r="9" className="puff p2" />
            <circle cx="140" cy="-6" r="5" className="t-light" />
            <g transform="translate(36 38)" className="wheel big">
              <circle r="34" />
              <circle r="12" className="rim" />
              <path d="M-34 0 H34 M0 -34 V34 M-24 -24 L24 24 M24 -24 L-24 24" />
            </g>
            <g transform="translate(118 50)" className="wheel">
              <circle r="20" />
              <circle r="7" className="rim" />
              <path d="M-20 0 H20 M0 -20 V20" />
            </g>
            <text x="60" y="20" textAnchor="middle" className="t-label">PKT-07</text>
          </g>
        </g>

        {/* harvester on row L1, moving right → left */}
        <g className="harvester-run">
          <g transform="translate(0 806)">
            <polygon points="-60,10 -420,-30 -420,60" fill="url(#beamL)" className="beam" />
            <rect x="-70" y="-6" width="40" height="44" rx="4" className="h-header" />
            <g transform="translate(-50 -4)">
              <g className="reel">
                <circle r="24" className="reel-ring" />
                <path d="M-24 0 H24 M0 -24 V24 M-17 -17 L17 17 M17 -17 L-17 17" />
              </g>
            </g>
            <rect x="-30" y="-20" width="170" height="56" rx="8" className="h-body" />
            <rect x="40" y="-62" width="90" height="44" rx="6" className="h-tank" />
            <path d="M-20 -20 L-8 -72 L40 -72 L46 -20 Z" className="h-cab" />
            <path d="M-8 -62 L-2 -28 L34 -28 L38 -62 Z" className="t-glass" />
            <path d="M130 -50 L190 -78" className="h-auger" />
            <circle cx="-34" cy="-6" r="5" className="t-light" />
            <text x="65" y="16" textAnchor="middle" className="t-label">REPO HARVESTER</text>
            <g transform="translate(10 40)" className="wheel big">
              <circle r="28" />
              <circle r="10" className="rim" />
              <path d="M-28 0 H28 M0 -28 V28" />
            </g>
            <g transform="translate(118 46)" className="wheel">
              <circle r="20" />
              <circle r="7" className="rim" />
              <path d="M-20 0 H20 M0 -20 V20" />
            </g>
          </g>
        </g>

        {/* fireflies */}
        <g className="fireflies">
          {FIREFLIES.map((f, i) => (
            <circle key={i} cx={f.x} cy={f.y} r={2.4} style={{ animationDelay: `${f.d}s` }} />
          ))}
        </g>

        {/* foreground fence = firewall */}
        <g className="fence">
          <rect x="0" y="606" width="1600" height="6" />
          <rect x="0" y="590" width="1600" height="5" />
          {Array.from({ length: 41 }).map((_, i) => (
            <rect key={i} x={i * 40} y="578" width="8" height="44" rx="2" />
          ))}
          <g transform="translate(560 584)">
            <rect x="0" y="-4" width="250" height="22" rx="3" className="fence-sign" />
            <text x="125" y="11" textAnchor="middle" className="fence-text">
              FIREWALL · allow 443 · deny 23
            </text>
          </g>
        </g>
      </svg>

      {/* NPC dialog box */}
      <div className="dialog" role="dialog" aria-live="polite" aria-label="Intro">
        <div className="dialog-avatar" aria-hidden>
          🧑‍🌾
        </div>
        <div className="dialog-body">
          <div className="dialog-name">
            RAJEEV <span>· SOC Analyst · LVL 7</span>
          </div>
          <p className="dialog-text">
            {typed}
            <span className="caret">▌</span>
          </p>
          <div className="dialog-actions">
            {line < DIALOG.length - 1 ? (
              <button className="btn-game" onClick={() => setLine((l) => l + 1)}>
                ▶ Next
              </button>
            ) : (
              <a className="btn-game" href="#farmhouse">
                ▶ Start tour
              </a>
            )}
            <a className="btn-game ghost" href="#harvest">
              🌾 See repos
            </a>
            <a className="btn-game ghost" href="#mailbox">
              ✉ Send message
            </a>
            <a className="btn-game ghost" href="/Rajeev_Sharma_Resume.pdf" target="_blank" rel="noopener">
              📄 Resume
            </a>
          </div>
        </div>
      </div>
      <div className="scroll-hint" aria-hidden>
        scroll to explore the farm ↓
      </div>
    </section>
  );
}
