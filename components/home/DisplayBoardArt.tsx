/**
 * A tri-fold science-fair display board drawn in the flat style of the
 * category icons. Decorative only: blank papers and abstract charts, no text.
 */
const paper = { blue: "#5c8df0", teal: "#48c9b0", yellow: "#f2c94c", coral: "#f07a6b", purple: "#b07be0", green: "#3fb68b" };

function Pin({ x, y, color }: { x: number; y: number; color: string }) {
  return <g>
    <circle cx={x} cy={y + 1.5} r={6} fill="#000" fillOpacity={0.15} />
    <circle cx={x} cy={y} r={6} fill={color} />
    <circle cx={x - 2} cy={y - 2} r={1.8} fill="#fff" fillOpacity={0.7} />
  </g>;
}

function Note({ x, y, w, h, fill, pin, tilt = 0, skew = 0 }: { x: number; y: number; w: number; h: number; fill: string; pin: string; tilt?: number; skew?: number }) {
  const cx = x + w / 2, cy = y + h / 2;
  return <g transform={`translate(${cx} ${cy}) rotate(${tilt}) skewY(${skew}) translate(${-cx} ${-cy})`}>
    <rect x={x + 2} y={y + 3} width={w} height={h} rx={2} fill="#000" fillOpacity={0.08} />
    <rect x={x} y={y} width={w} height={h} rx={2} fill={fill} />
    <Pin x={x + w / 2} y={y + 9} color={pin} />
  </g>;
}

export function DisplayBoardArt({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 720 560" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="dba-left" x1="0" x2="1"><stop offset="0" stopColor="#e4e4df" /><stop offset="1" stopColor="#efefea" /></linearGradient>
      <linearGradient id="dba-right" x1="0" x2="1"><stop offset="0" stopColor="#f6f6f3" /><stop offset="1" stopColor="#ecece7" /></linearGradient>
      <linearGradient id="dba-plant" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0f6b4b" /><stop offset="1" stopColor="#2f9a72" /></linearGradient>
      <linearGradient id="dba-lab" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5b2a86" /><stop offset="1" stopColor="#8a55bd" /></linearGradient>
    </defs>

    <ellipse cx={360} cy={528} rx={300} ry={16} fill="#000" fillOpacity={0.07} />

    {/* Side panels angle towards the viewer, so their outer edges are taller. */}
    <path d="M60 22 L232 62 L232 470 L72 526 Z" fill="url(#dba-left)" stroke="#d3d3cc" strokeWidth={2} strokeLinejoin="round" />
    <path d="M488 62 L660 22 L648 526 L488 470 Z" fill="url(#dba-right)" stroke="#d3d3cc" strokeWidth={2} strokeLinejoin="round" />
    <rect x={232} y={62} width={256} height={408} fill="#f8f8f6" stroke="#d3d3cc" strokeWidth={2} />
    <path d="M232 62 V470 M488 62 V470" stroke="#c9c9c2" strokeWidth={2} />

    {/* Left panel: notes follow the perspective, from the top edge's slope to the bottom edge's. */}
    <Note x={92} y={72} w={108} h={92} fill={paper.blue} pin="#e0483e" skew={7} />
    <Note x={92} y={200} w={108} h={92} fill={paper.teal} pin="#2f6fdb" skew={-1.5} />
    <Note x={92} y={328} w={108} h={92} fill={paper.yellow} pin="#f2a33a" skew={-10} />

    {/* Centre panel: a blank title banner, two charts and two photo cards. */}
    <rect x={262} y={84} width={196} height={30} rx={4} fill="#1d1f2b" />
    <g>
      <rect x={256} y={134} width={112} height={92} rx={3} fill="#000" fillOpacity={0.08} transform="translate(2 3)" />
      <rect x={256} y={134} width={112} height={92} rx={3} fill="#fff" stroke="#e2e2dc" />
      <path d="M268 214 H358 M268 196 H358 M268 178 H358 M268 160 H358" stroke="#ecece6" strokeWidth={2} />
      {[[274, 34, paper.blue], [290, 22, paper.coral], [306, 44, paper.teal], [322, 30, paper.yellow], [338, 56, paper.coral]].map(([x, h, fill]) =>
        <rect key={x as number} x={x as number} y={214 - (h as number)} width={11} height={h as number} rx={1.5} fill={fill as string} />)}
      <Pin x={312} y={142} color="#e0483e" />
    </g>
    <g transform="rotate(4 422 180)">
      <rect x={378} y={136} width={88} height={88} rx={3} fill="#fff" />
      <rect x={384} y={142} width={76} height={70} rx={2} fill="url(#dba-plant)" />
      <g fill="none" stroke="#8fe0bd" strokeWidth={3.5} strokeLinecap="round">
        <path d="M422 204 V178" />
        <path d="M422 182 c-4 -12 -16 -13 -20 -10 c4 10 15 13 20 10z" fill="#8fe0bd" fillOpacity={0.5} />
        <path d="M422 176 c4 -12 16 -13 20 -10 c-4 10 -15 13 -20 10z" fill="#8fe0bd" fillOpacity={0.5} />
        <path d="M398 204 h48" />
      </g>
      <Pin x={422} y={144} color="#2f6fdb" />
    </g>
    <g transform="rotate(-3 312 300)">
      <rect x={262} y={258} width={98} height={84} rx={3} fill="#fff" />
      <rect x={268} y={264} width={86} height={66} rx={2} fill="url(#dba-lab)" />
      <g fill="none" stroke="#d6b6f5" strokeWidth={3.5} strokeLinejoin="round">
        <path d="M304 276 h14 M307 276 v14 l-13 24 h34 l-13 -24 v-14" />
        <path d="M298 306 h26 l4 8 h-34z" fill="#d6b6f5" fillOpacity={0.5} stroke="none" />
      </g>
      <Pin x={311} y={266} color="#f2a33a" />
    </g>
    <g>
      <rect x={376} y={256} width={96} height={88} rx={3} fill="#000" fillOpacity={0.08} transform="translate(2 3)" />
      <rect x={376} y={256} width={96} height={88} rx={3} fill="#fff" stroke="#e2e2dc" />
      <path d="M386 334 H462 M386 334 V272" stroke="#c9c9c2" strokeWidth={2} />
      <path d="M390 324 L408 306 L424 314 L444 288 L458 280" fill="none" stroke={paper.coral} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M390 328 L410 318 L428 322 L446 304 L458 302" fill="none" stroke={paper.blue} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
      <Pin x={424} y={264} color={paper.green} />
    </g>
    <Note x={264} y={372} w={92} h={74} fill={paper.teal} pin="#e0483e" />
    <Note x={378} y={370} w={92} h={76} fill={paper.purple} pin={paper.green} tilt={2} />

    {/* Right panel */}
    <Note x={520} y={72} w={108} h={92} fill={paper.yellow} pin="#2f6fdb" skew={-7} />
    <Note x={520} y={200} w={108} h={92} fill={paper.blue} pin={paper.green} skew={1.5} />
    <Note x={520} y={328} w={108} h={92} fill={paper.coral} pin={paper.green} skew={10} />
  </svg>;
}
