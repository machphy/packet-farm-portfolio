import type { FlowNode } from "@/lib/data";

export default function Flow({ f, idx = 0 }: { f: { title: string; flow: FlowNode[] }; idx?: number }) {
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
