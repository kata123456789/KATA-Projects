import type { ReactNode } from "react";

/**
 * Category art in the style of the project placeholder covers: a two-tone
 * gradient with a soft highlight and a line motif, cropped to a circle.
 * Admin-added categories without a motif fall back to a neutral letter circle.
 */
const palettes: Readonly<Record<string, readonly [string, string]>> = {
  biology: ["#0f6b4b", "#3fb68b"],
  chemistry: ["#5b2a86", "#b07be0"],
  physics: ["#16367a", "#5c8df0"],
  "computer-science": ["#1d1f2b", "#48c9b0"],
  engineering: ["#7a3b10", "#f0a04b"],
  "agricultural-science": ["#4d5b12", "#b9cf4a"],
  "environmental-science": ["#0b5563", "#4fc0d0"],
  mathematics: ["#7a1838", "#f07a9b"],
  "animal-sciences": ["#6b4210", "#f2c063"],
  "biomedical-sciences": ["#7f1d1d", "#f87171"],
  "earth-sciences": ["#44403c", "#d6a77a"],
  energy: ["#2e2a12", "#facc15"],
  "plant-sciences": ["#0f6b4b", "#3fb68b"],
  "astronomy-space-sciences": ["#1e1b4b", "#a5b4fc"],
  "social-sciences": ["#1e293b", "#fb7185"],
};

// Drawn on a 1000 x 1000 canvas centred on (500, 500), inside the visible circle.
const c = 500;
const motifs: Readonly<Record<string, (accent: string) => ReactNode>> = {
  biology: a => <g fill="none" stroke={a} strokeWidth={26} opacity={0.9}>
    <ellipse cx={c} cy={c} rx={260} ry={190} />
    <circle cx={c + 40} cy={c - 20} r={70} fill={a} fillOpacity={0.35} />
    <circle cx={c - 130} cy={c + 70} r={18} fill={a} />
    <circle cx={c + 150} cy={c + 90} r={24} fill={a} />
    <circle cx={c - 90} cy={c - 100} r={14} fill={a} />
  </g>,
  chemistry: a => <g fill="none" stroke={a} strokeWidth={26} strokeLinejoin="round">
    <path d={`M${c - 70} ${c - 250} h140 M${c - 50} ${c - 250} v170 l-170 300 h440 l-170 -300 v-170`} />
    <path d={`M${c - 175} ${c + 140} h350 l50 80 h-450 z`} fill={a} fillOpacity={0.4} stroke="none" />
    <circle cx={c - 20} cy={c + 60} r={20} /><circle cx={c + 40} cy={c} r={14} /><circle cx={c + 5} cy={c - 60} r={10} />
  </g>,
  physics: a => <g fill="none" stroke={a} strokeWidth={24}>
    <ellipse cx={c} cy={c} rx={290} ry={100} />
    <ellipse cx={c} cy={c} rx={290} ry={100} transform={`rotate(60 ${c} ${c})`} />
    <ellipse cx={c} cy={c} rx={290} ry={100} transform={`rotate(-60 ${c} ${c})`} />
    <circle cx={c} cy={c} r={42} fill={a} />
  </g>,
  "computer-science": a => <g fill="none" stroke={a} strokeWidth={32} strokeLinecap="round" strokeLinejoin="round">
    <path d={`M${c - 150} ${c - 160} l-160 160 l160 160 M${c + 150} ${c - 160} l160 160 l-160 160 M${c + 60} ${c - 210} l-120 420`} />
  </g>,
  engineering: a => <>
    <g fill={a}>
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={c - 32} y={c - 290} width={64} height={90} rx={10} transform={`rotate(${i * 30} ${c} ${c})`} />)}
      <circle cx={c} cy={c} r={215} />
    </g>
    <circle cx={c} cy={c} r={85} fill="#0003" />
  </>,
  "agricultural-science": a => <g fill="none" stroke={a} strokeWidth={26} strokeLinecap="round">
    <path d={`M${c} ${c + 200} v-270`} />
    <path d={`M${c} ${c - 20} c-40 -140 -190 -150 -230 -120 c40 120 170 150 230 120z`} fill={a} fillOpacity={0.55} />
    <path d={`M${c} ${c - 80} c40 -140 190 -150 230 -120 c-40 120 -170 150 -230 120z`} fill={a} fillOpacity={0.55} />
    <path d={`M${c - 300} ${c + 200} h600 M${c - 240} ${c + 260} h480`} />
  </g>,
  "environmental-science": a => <g fill="none" stroke={a} strokeWidth={24}>
    <circle cx={c} cy={c} r={240} />
    <ellipse cx={c} cy={c} rx={110} ry={240} />
    <path d={`M${c - 240} ${c} h480 M${c - 205} ${c - 120} h410 M${c - 205} ${c + 120} h410`} />
  </g>,
  mathematics: a => <>
    <g fill="none" stroke={a} strokeWidth={12} opacity={0.5}>
      {Array.from({ length: 7 }, (_, i) => <path key={`v${i}`} d={`M${c - 300 + i * 100} ${c - 240} v480`} />)}
      {Array.from({ length: 5 }, (_, i) => <path key={`h${i}`} d={`M${c - 300} ${c - 240 + i * 120} h600`} />)}
    </g>
    <path d={`M${c - 300} ${c + 170} C${c - 150} ${c + 170} ${c - 90} ${c - 220} ${c} ${c - 30} S${c + 200} ${c + 100} ${c + 300} ${c - 200}`}
      fill="none" stroke={a} strokeWidth={30} strokeLinecap="round" />
  </>,
  "animal-sciences": a => <g fill={a}>
    <ellipse cx={c} cy={c + 110} rx={150} ry={125} />
    <ellipse cx={c - 205} cy={c - 40} rx={62} ry={80} transform={`rotate(-25 ${c - 205} ${c - 40})`} />
    <ellipse cx={c - 85} cy={c - 170} rx={62} ry={82} transform={`rotate(-8 ${c - 85} ${c - 170})`} />
    <ellipse cx={c + 85} cy={c - 170} rx={62} ry={82} transform={`rotate(8 ${c + 85} ${c - 170})`} />
    <ellipse cx={c + 205} cy={c - 40} rx={62} ry={80} transform={`rotate(25 ${c + 205} ${c - 40})`} />
  </g>,
  "biomedical-sciences": a => <g fill="none" stroke={a} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round">
    <path d={`M${c} ${c + 220} C${c - 120} ${c + 130} ${c - 270} ${c + 20} ${c - 270} ${c - 100} C${c - 270} ${c - 200} ${c - 190} ${c - 250} ${c - 120} ${c - 250} C${c - 60} ${c - 250} ${c - 20} ${c - 215} ${c} ${c - 170} C${c + 20} ${c - 215} ${c + 60} ${c - 250} ${c + 120} ${c - 250} C${c + 190} ${c - 250} ${c + 270} ${c - 200} ${c + 270} ${c - 100} C${c + 270} ${c + 20} ${c + 120} ${c + 130} ${c} ${c + 220} Z`} fill={a} fillOpacity={0.25} />
    <path d={`M${c - 300} ${c - 10} H${c - 140} L${c - 90} ${c - 110} L${c - 20} ${c + 110} L${c + 40} ${c - 60} L${c + 80} ${c - 10} H${c + 300}`} />
  </g>,
  "earth-sciences": a => <g fill="none" stroke={a} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round">
    <path d={`M${c - 300} ${c + 40} L${c - 120} ${c - 220} L${c - 20} ${c - 80} L${c + 90} ${c - 250} L${c + 300} ${c + 40} Z`} fill={a} fillOpacity={0.3} />
    <path d={`M${c - 150} ${c - 175} l30 40 l35 -25 M${c + 60} ${c - 205} l30 45 l40 -30`} />
    <path d={`M${c - 300} ${c + 120} q75 -30 150 0 t150 0 t150 0 t150 0`} />
    <path d={`M${c - 300} ${c + 200} q75 -30 150 0 t150 0 t150 0 t150 0`} opacity={0.6} />
  </g>,
  energy: a => <path d={`M${c + 60} ${c - 290} L${c - 190} ${c + 40} H${c - 10} L${c - 70} ${c + 290} L${c + 190} ${c - 50} H${c + 10} Z`}
    fill={a} fillOpacity={0.85} stroke={a} strokeWidth={22} strokeLinejoin="round" />,
  "plant-sciences": a => <g fill="none" stroke={a} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round">
    <path d={`M${c - 230} ${c + 230} C${c - 250} ${c - 60} ${c - 60} ${c - 260} ${c + 250} ${c - 250} C${c + 260} ${c + 60} ${c + 60} ${c + 250} ${c - 230} ${c + 230} Z`} fill={a} fillOpacity={0.3} />
    <path d={`M${c - 230} ${c + 230} L${c + 170} ${c - 170} M${c - 60} ${c + 60} H${c + 110} M${c - 60} ${c + 60} V${c - 110} M${c + 50} ${c - 50} H${c + 190} M${c + 50} ${c - 50} V${c - 190}`} />
  </g>,
  "astronomy-space-sciences": a => <g>
    <circle cx={c} cy={c} r={150} fill={a} fillOpacity={0.35} stroke={a} strokeWidth={26} />
    <ellipse cx={c} cy={c} rx={300} ry={90} fill="none" stroke={a} strokeWidth={26} transform={`rotate(-20 ${c} ${c})`} />
    <g fill={a}>
      <circle cx={c - 250} cy={c - 230} r={18} /><circle cx={c + 230} cy={c - 260} r={14} />
      <circle cx={c + 280} cy={c + 210} r={18} /><circle cx={c - 200} cy={c + 260} r={12} />
    </g>
  </g>,
  "social-sciences": a => <g fill="none" stroke={a} strokeWidth={26} strokeLinejoin="round" strokeLinecap="round">
    <path d={`M${c - 290} ${c - 200} h330 a40 40 0 0 1 40 40 v170 a40 40 0 0 1 -40 40 h-190 l-90 80 v-80 h-50 a40 40 0 0 1 -40 -40 v-170 a40 40 0 0 1 40 -40 z`} fill={a} fillOpacity={0.3} />
    <path d={`M${c + 140} ${c - 60} h110 a40 40 0 0 1 40 40 v170 a40 40 0 0 1 -40 40 h-40 v80 l-90 -80 h-170 a40 40 0 0 1 -40 -40 v-30`} />
  </g>,
};

export function CategoryIcon({ slug, name }: { slug: string; name: string }) {
  const palette = palettes[slug];
  const motif = motifs[slug];
  if (!palette || !motif) {
    return <span className="category-icon category-icon-fallback" aria-hidden="true">{name.trim().charAt(0).toLocaleUpperCase() || "?"}</span>;
  }
  const [dark, accent] = palette;
  return <span className="category-icon category-art" aria-hidden="true"
    style={{ background: `linear-gradient(135deg, ${dark}, color-mix(in srgb, ${accent} 55%, ${dark}))` }}>
    <svg viewBox="0 0 1000 1000">
      <circle cx={260} cy={220} r={340} fill="#fff" fillOpacity={0.06} />
      <g transform={`translate(${c} ${c}) scale(0.9) translate(${-c} ${-c})`}>{motif(accent)}</g>
    </svg>
  </span>;
}
