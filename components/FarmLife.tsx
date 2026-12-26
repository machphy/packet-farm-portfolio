/**
 * A strip of farm life placed between zones: fence, grass, and animals going
 * about their day. Pure CSS animation; decorative only.
 */
type Walker = { e: string; dur: number; delay: number; dir?: "l" | "r"; peck?: boolean; size?: number };
type Prop = { e: string; left: string; size?: number; sway?: boolean };

const VARIANTS: { walkers: Walker[]; props: Prop[]; sign?: string }[] = [
  {
    sign: "🐔 coop · port 8080",
    walkers: [
      { e: "🐔", dur: 26, delay: 0, peck: true },
      { e: "🐓", dur: 32, delay: -9, peck: true },
      { e: "🐤", dur: 20, delay: -4, peck: true, size: 22 },
      { e: "🐤", dur: 21, delay: -5, peck: true, size: 20 },
    ],
    props: [
      { e: "🌻", left: "4%", sway: true }, { e: "🌻", left: "7%", sway: true, size: 40 },
      { e: "🌾", left: "52%", sway: true }, { e: "🌻", left: "91%", sway: true }, { e: "🌾", left: "95%", sway: true },
    ],
  },
  {
    sign: "🐄 pasture · VLAN 20",
    walkers: [
      { e: "🐄", dur: 60, delay: 0, dir: "l", size: 46 },
      { e: "🐑", dur: 44, delay: -12, size: 36 },
      { e: "🐑", dur: 46, delay: -15, size: 32 },
    ],
    props: [
      { e: "🌳", left: "3%", size: 70 }, { e: "🪵", left: "30%" }, { e: "🌳", left: "88%", size: 64 }, { e: "🌼", left: "60%", sway: true },
    ],
  },
  {
    sign: "🎃 patch · honeypot",
    walkers: [
      { e: "🐕", dur: 18, delay: 0, size: 36 },
      { e: "🐈", dur: 30, delay: -10, dir: "l", size: 30 },
    ],
    props: [
      { e: "🎃", left: "12%" }, { e: "🎃", left: "16%", size: 26 }, { e: "🧑‍🌾", left: "46%", size: 56 },
      { e: "🐦‍⬛", left: "49%", size: 22 }, { e: "🎃", left: "80%" }, { e: "🌽", left: "92%", sway: true },
    ],
  },
  {
    sign: "🦆 pond · buffer pool",
    walkers: [
      { e: "🦆", dur: 34, delay: 0, dir: "l" },
      { e: "🦆", dur: 36, delay: -3, dir: "l", size: 22 },
      { e: "🐐", dur: 40, delay: -20, size: 36 },
    ],
    props: [
      { e: "🌷", left: "8%", sway: true }, { e: "🪣", left: "24%" }, { e: "🍎", left: "70%" }, { e: "🌳", left: "74%", size: 66 }, { e: "🌷", left: "94%", sway: true },
    ],
  },
  {
    sign: "🐝 apiary · worker threads",
    walkers: [
      { e: "🐖", dur: 50, delay: 0, size: 38 },
      { e: "🐇", dur: 14, delay: -6, size: 26 },
    ],
    props: [
      { e: "🍯", left: "10%" }, { e: "🌻", left: "14%", sway: true }, { e: "🧺", left: "56%" }, { e: "🌻", left: "86%", sway: true }, { e: "🌻", left: "90%", sway: true, size: 40 },
    ],
  },
];

export default function FarmLife({ variant = 0 }: { variant?: number }) {
  const v = VARIANTS[variant % VARIANTS.length];
  return (
    <div className="farmlife" aria-hidden>
      <div className="fl-fence" />
      {v.sign && <span className="fl-sign">{v.sign}</span>}
      {v.props.map((p, i) => (
        <span
          key={i}
          className={`fl-prop ${p.sway ? "sway" : ""}`}
          style={{ left: p.left, fontSize: p.size ?? 32, animationDelay: `${i * 0.4}s` }}
        >
          {p.e}
        </span>
      ))}
      {v.walkers.map((w, i) => (
        <span
          key={i}
          className={`fl-walker ${w.dir === "l" ? "to-left" : "to-right"}`}
          style={{ animationDuration: `${w.dur}s`, animationDelay: `${w.delay}s` }}
        >
          <span className={`fl-body ${w.peck ? "peck" : "step"}`} style={{ fontSize: w.size ?? 30 }}>
            {w.e}
          </span>
          <span className="fl-zz">z</span>
        </span>
      ))}
      <span className="fl-butterfly">🦋</span>
      <span className="fl-firefly f1" />
      <span className="fl-firefly f2" />
      <span className="fl-firefly f3" />
    </div>
  );
}
