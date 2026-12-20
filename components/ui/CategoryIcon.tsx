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
