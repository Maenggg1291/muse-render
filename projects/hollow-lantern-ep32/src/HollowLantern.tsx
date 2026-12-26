import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep32 — The Root Cellar Beneath Harrow Farm Where the Preserves Count Themselves.
// Night File 2.5D layered parallax fog/forest + vaulted stone root cellar in Coldbrook Township, western Massachusetts.

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pulse = (f: number, s: number) => 0.92 + 0.055 * Math.sin(f * 0.08 + s) + 0.025 * Math.sin(f * 0.15 + s * 2.1);
const flicker = (f: number, s: number) => 0.88 + 0.07 * Math.sin(f * 0.36 + s) + 0.05 * Math.sin(f * 1.05 + s * 1.9);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

type Cam = { x: number; y: number; z: number };
// Distinct slow pan/zoom direction per beat for 2.5D layered parallax
const CAMS: Record<string, [number, number, number, number, number, number]> = {
  casewall: [-18, 16, 6, -6, 1.0, 1.045],
  farmhouse: [-24, 22, 12, -12, 1.01, 1.1],
  steps: [26, -24, -10, 12, 1.01, 1.095],
  jars: [-20, 22, -12, 10, 1.02, 1.11],
  labels: [22, -22, 10, -10, 1.01, 1.095],
  shelves: [-18, 18, -8, 10, 1.01, 1.085],
  ledger: [18, -18, 12, -10, 1.01, 1.09],
  orchard: [-24, 24, 16, -16, 1.02, 1.11],
  lid: [16, -18, -14, 14, 1.02, 1.11],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.farmhouse;
  const e = 0.35 * clamp01(frame / Math.max(1, dur)) + 0.65 * smooth(frame / Math.max(1, dur));
  return { x: c[0] + (c[1] - c[0]) * e, y: c[2] + (c[3] - c[2]) * e, z: c[4] + (c[5] - c[4]) * e };
};
const Layer: React.FC<{ cam: Cam; depth: number; filter?: string; opacity?: number; children: React.ReactNode }> =
  ({ cam, depth, filter, opacity, children }) => (
    <g transform={`translate(${960 - cam.x * depth} ${540 - cam.y * depth}) scale(${Math.max(0.5, 1 + (cam.z - 1) * depth)}) translate(-960 -540)`} filter={filter} opacity={opacity}>
      {children}
    </g>
  );

const Defs: React.FC = () => (
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#050a15" /><stop offset="62%" stopColor="#0d1c33" /><stop offset="100%" stopColor="#1a2f47" />
    </linearGradient>
    <linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1c2c42" /><stop offset="56%" stopColor="#4c5f76" /><stop offset="100%" stopColor="#94a3b5" />
    </linearGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.92" /><stop offset="45%" stopColor="#ff9a2e" stopOpacity="0.34" /><stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="frostGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#d4ecff" stopOpacity="0.68" /><stop offset="55%" stopColor="#7eb8e8" stopOpacity="0.22" /><stop offset="100%" stopColor="#7eb8e8" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="clapboard" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#262d36" /><stop offset="50%" stopColor="#3c4652" /><stop offset="100%" stopColor="#1d232b" />
    </linearGradient>
    <linearGradient id="pineWood" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#2b2017" /><stop offset="50%" stopColor="#4c3827" /><stop offset="100%" stopColor="#1f1710" />
    </linearGradient>
    <linearGradient id="cellarPlank" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4d3523" /><stop offset="52%" stopColor="#342316" /><stop offset="100%" stopColor="#1c120b" />
    </linearGradient>
    <linearGradient id="fieldstone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#434d59" /><stop offset="50%" stopColor="#2c3540" /><stop offset="100%" stopColor="#181f28" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f0cb75" /><stop offset="48%" stopColor="#c4933b" /><stop offset="100%" stopColor="#6e4d18" />
    </linearGradient>
    <linearGradient id="zincLid" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#6e7880" /><stop offset="45%" stopColor="#b2bdc6" /><stop offset="100%" stopColor="#4e5861" />
    </linearGradient>
    <linearGradient id="copperMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#df9166" /><stop offset="50%" stopColor="#a85c38" /><stop offset="100%" stopColor="#592e1b" />
    </linearGradient>
    <linearGradient id="ironMetal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1c222b" /><stop offset="48%" stopColor="#3c4654" /><stop offset="100%" stopColor="#161b22" />
    </linearGradient>
    <linearGradient id="masonGlass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#4f8078" stopOpacity="0.62" /><stop offset="32%" stopColor="#a7d8cc" stopOpacity="0.28" /><stop offset="72%" stopColor="#6fa69b" stopOpacity="0.32" /><stop offset="100%" stopColor="#2a4a45" stopOpacity="0.68" />
    </linearGradient>
    <linearGradient id="brinePear" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#c99b44" stopOpacity="0.72" /><stop offset="100%" stopColor="#6e4516" stopOpacity="0.92" />
    </linearGradient>
    <linearGradient id="brinePlum" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#853542" stopOpacity="0.78" /><stop offset="100%" stopColor="#3d141d" stopOpacity="0.94" />
    </linearGradient>
    <linearGradient id="brineRoot" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#d9c698" stopOpacity="0.65" /><stop offset="100%" stopColor="#7a643b" stopOpacity="0.9" />
    </linearGradient>
    <linearGradient id="leatherSatchel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#5c3822" /><stop offset="55%" stopColor="#3d2314" /><stop offset="100%" stopColor="#21120a" />
    </linearGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ece2cb" /><stop offset="100%" stopColor="#cbbd9c" />
    </linearGradient>
    <linearGradient id="parchment" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f5edd8" /><stop offset="55%" stopColor="#e5d6b5" /><stop offset="100%" stopColor="#cbb88e" />
    </linearGradient>
    <linearGradient id="snowg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#aebfd2" /><stop offset="100%" stopColor="#5c708a" />
    </linearGradient>
    <clipPath id="polaroidClip">
      <rect x="-126" y="-108" width="252" height="222" />
    </clipPath>
    <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="blur14" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
    <filter id="blur28" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="28" /></filter>
  </defs>
);

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 32, n = 140, op = 0.84 }) => {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: n }, () => ({ x: rnd() * 2100 - 90, y: rnd() * 560 - 40, r: 0.8 + rnd() * 1.9, o: 0.25 + rnd() * 0.75 }));
  return <g opacity={op}>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe7f2" opacity={s.o} />)}</g>;
};

const Moon: React.FC<{ x?: number; y?: number; r?: number }> = ({ x = 1560, y = 165, r = 56 }) => (
  <g>
    <circle cx={x} cy={y} r={r * 2.6} fill="url(#moonGlow)" />
    <circle cx={x} cy={y} r={r} fill="#e6ebf2" />
    <circle cx={x - r * 0.34} cy={y - r * 0.18} r={r * 0.16} fill="#c9d2de" opacity="0.7" />
    <circle cx={x + r * 0.28} cy={y + r * 0.34} r={r * 0.12} fill="#c9d2de" opacity="0.6" />
  </g>
);

const Sky: React.FC<{ dawn?: boolean }> = ({ dawn = false }) => (
  <g>
    <rect x="-260" y="-160" width="2440" height="1400" fill={dawn ? "url(#dawn)" : "url(#sky)"} />
    {!dawn && <Stars />}
  </g>
);

const PineBand: React.FC<{ seed: number; baseY: number; h: number; color: string; op?: number }> = ({ seed, baseY, h, color, op = 1 }) => {
  const rnd = mulberry32(seed);
  const trees: React.ReactNode[] = [];
  let x = -160; let i = 0;
  while (x < 2100) {
    const th = h * (0.62 + rnd() * 0.62);
    const tw = th * (0.4 + rnd() * 0.14);
    const cx = x + tw / 2;
    trees.push(
      <g key={i} fill={color}>
        <polygon points={`${cx},${baseY - th} ${cx - tw / 2},${baseY - th * 0.34} ${cx + tw / 2},${baseY - th * 0.34}`} />
        <polygon points={`${cx},${baseY - th * 0.82} ${cx - tw * 0.62},${baseY - th * 0.1} ${cx + tw * 0.62},${baseY - th * 0.1}`} />
        <polygon points={`${cx},${baseY - th * 0.6} ${cx - tw * 0.72},${baseY} ${cx + tw * 0.72},${baseY}`} />
      </g>
    );
    x += tw * (0.52 + rnd() * 0.34); i++;
  }
  return <g opacity={op}><rect x="-220" y={baseY - 4} width="2380" height="420" fill={color} />{trees}</g>;
};

const Fog: React.FC<{ frame: number; y?: number; op?: number; speed?: number; tint?: string }> =
  ({ frame, y = 780, op = 0.48, speed = 0.55, tint = "#b9c9dc" }) => {
    const rnd = mulberry32(83);
    const blobs = Array.from({ length: 16 }, () => ({ bx: rnd() * 2400 - 300, by: y + (rnd() - 0.5) * 150, rx: 240 + rnd() * 380, ry: 34 + rnd() * 52, ph: rnd() * 6.28 }));
    return (
      <g filter="url(#blur28)" opacity={op}>
        {blobs.map((b, i) => {
          const drift = ((frame * speed * (0.7 + (i % 5) * 0.14) + b.ph * 120) % 2800) - 500;
          return <ellipse key={i} cx={b.bx + drift * 0.24} cy={b.by + Math.sin(frame * 0.01 + b.ph) * 12} rx={b.rx} ry={b.ry} fill={tint} />;
        })}
      </g>
    );
  };

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 132 }) => {
  const rnd = mulberry32(seed);
  const branches = Array.from({ length: 8 }, (_, i) => ({
    x: (i % 2 === 0 ? -70 + rnd() * 290 : 1690 + rnd() * 290), y: rnd() * 940, len: 250 + rnd() * 400,
    ang: (i % 2 === 0 ? 18 + rnd() * 28 : 134 + rnd() * 28), ph: rnd() * 6.28,
  }));
  return (
    <g filter="url(#blur6)" opacity="0.54">
      {branches.map((b, i) => {
        const sway = Math.sin(frame * 0.014 + b.ph) * 7;
        const rad = (b.ang * Math.PI) / 180;
        const x2 = b.x + Math.cos(rad) * b.len, y2 = b.y + Math.sin(rad) * b.len * 0.42 + sway;
        const needles = Array.from({ length: 12 }, (_, j) => {
          const t = j / 11, nx = b.x + (x2 - b.x) * t, ny = b.y + (y2 - b.y) * t;
          const nl = 54 * (1 - t * 0.55);
          return <line key={j} x1={nx} y1={ny} x2={nx + (b.x < 960 ? nl * 0.55 : -nl * 0.55)} y2={ny + nl} stroke="#06101c" strokeWidth="7" strokeLinecap="round" />;
        });
        return <g key={i}><line x1={b.x} y1={b.y} x2={x2} y2={y2} stroke="#050d17" strokeWidth="17" strokeLinecap="round" />{needles}</g>;
      })}
    </g>
  );
};

const Lantern: React.FC<{ x: number; y: number; s?: number; frame: number; dim?: number }> = ({ x, y, s = 1, frame, dim = 1 }) => {
  const p = pulse(frame, x * 0.01) * dim;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="0" r={155} fill="url(#amberGlow)" opacity={0.85 * p} />
      <path d="M-34,-58 Q0,-92 34,-58" fill="none" stroke="#1c1410" strokeWidth="7" />
      <rect x="-38" y="-58" width="76" height="14" rx="5" fill="#241a12" />
      <rect x="-32" y="-44" width="64" height="86" rx="9" fill="#ffb84d" opacity={0.92 * p} />
      <ellipse cx="0" cy="2" rx="15" ry="30" fill="#fff0c4" opacity={0.95 * p} />
      <rect x="-32" y="-44" width="64" height="86" rx="9" fill="none" stroke="#241a12" strokeWidth="7" />
      <line x1="-11" y1="-44" x2="-11" y2="42" stroke="#241a12" strokeWidth="5" />
      <line x1="11" y1="-44" x2="11" y2="42" stroke="#241a12" strokeWidth="5" />
      <rect x="-40" y="42" width="80" height="15" rx="5" fill="#241a12" />
    </g>
  );
};

const SnowGround: React.FC<{ y?: number; dawn?: boolean }> = ({ y = 720, dawn = false }) => (
  <g>
    <rect x="-260" y={y} width="2440" height={1240 - y} fill={dawn ? "#93a3b5" : "url(#snowg)"} opacity="0.94" />
    <ellipse cx="420" cy={y + 80} rx="520" ry="48" fill={dawn ? "#b3c0ce" : "#c6d5e6"} opacity="0.4" />
    <ellipse cx="1480" cy={y + 95} rx="560" ry="52" fill={dawn ? "#b3c0ce" : "#c6d5e6"} opacity="0.35" />
  </g>
);

const Snowfall: React.FC<{ frame: number; n?: number; op?: number; speed?: number }> = ({ frame, n = 135, op = 0.8, speed = 1.9 }) => {
  const rnd = mulberry32(202732);
  const flakes = Array.from({ length: n }, () => ({ x: rnd() * 2200 - 140, y: rnd() * 1200, r: 1.5 + rnd() * 3.6, ph: rnd() * 6.28, v: 0.6 + rnd() * 0.85 }));
  return (
    <g opacity={op}>
      {flakes.map((f, i) => {
        const y = ((f.y + frame * speed * f.v) % 1240) - 80;
        const x = f.x + Math.sin(frame * 0.015 + f.ph) * 14;
        return <circle key={i} cx={x} cy={y} r={f.r} fill="#eef3fa" opacity={0.4 + (i % 5) * 0.11} />;
      })}
    </g>
  );
};

const Base: React.FC<{ frame: number; dur: number; kind: string; dawn?: boolean; snow?: boolean; fogOp?: number; moonX?: number; children: React.ReactNode }> =
  ({ frame, dur, kind, dawn = false, snow = true, fogOp, moonX = 1560, children }) => {
    const cam = getCam(kind, frame, dur);
    return (
      <g>
        <Sky dawn={dawn} />
        {!dawn && <Moon x={moonX} y={165} r={54} />}
        <Layer cam={cam} depth={0.22}><PineBand seed={53} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={103} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep32 Harrow Farm Stone Root Cellar Components ----------

const PreserveJar: React.FC<{
  x: number;
  y: number;
  s?: number;
  fillType?: "pear" | "plum" | "root";
  labelTop?: string;
  labelMid?: string;
  labelBot?: string;
  ticking?: boolean;
  warmLid?: boolean;
  frame?: number;
}> = ({ x, y, s = 1, fillType = "pear", labelTop = "JAN 9", labelMid = "", labelBot = "", ticking = false, warmLid = false, frame = 0 }) => {
  const brineUrl = fillType === "plum" ? "url(#brinePlum)" : fillType === "root" ? "url(#brineRoot)" : "url(#brinePear)";
  const tickLift = ticking ? (Math.sin(frame * 0.45) > 0.55 ? -2.2 : 0) : 0;
  const tickGlow = ticking ? (Math.sin(frame * 0.45) > 0.55 ? 0.9 : 0.25) : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {warmLid && <circle cx={0} cy={-95} r={115} fill="url(#amberGlow)" opacity={0.62 * pulse(frame, x * 0.02)} />}
      {/* Glass body shadow */}
      <ellipse cx={0} cy={104} rx={58} ry={11} fill="#05080d" opacity={0.65} />
      {/* Jar liquid / preserves fill */}
      <path d="M-50,-42 Q-52,10 -50,92 Q-50,104 -34,104 L34,104 Q50,104 50,92 Q52,10 50,-42 Z" fill={brineUrl} />
      {/* Preserved orchard fruit / root silhouettes */}
      <ellipse cx={-18} cy={52} rx={18} ry={24} fill="#26130b" opacity={0.45} />
      <ellipse cx={18} cy={62} rx={17} ry={22} fill="#26130b" opacity={0.42} />
      <ellipse cx={2} cy={16} rx={20} ry={18} fill="#2e180c" opacity={0.36} />
      <ellipse cx={-14} cy={-16} rx={15} ry={14} fill="#2e180c" opacity={0.32} />
      {/* Outer Mason glass shell */}
      <path d="M-36,-80 L-36,-64 Q-56,-54 -56,-34 L-56,88 Q-56,106 -34,106 L34,106 Q56,106 56,88 L56,-34 Q56,-54 36,-64 L36,-80 Z"
        fill="url(#masonGlass)" stroke="#243d39" strokeWidth={4} />
      {/* Vertical glass specular highlight */}
      <path d="M-40,-32 L-40,82" stroke="#d4f2eb" strokeWidth={5} strokeLinecap="round" opacity={0.35} />
      <path d="M36,-28 L36,74" stroke="#b3ded4" strokeWidth={3} strokeLinecap="round" opacity={0.22} />
      {/* Zinc screw lid */}
      <g transform={`translate(0 ${tickLift})`}>
        <rect x={-40} y={-102} width={80} height={24} rx={5} fill="url(#zincLid)" stroke={warmLid ? "#ffb84d" : "#262d34"} strokeWidth={warmLid ? 3.5 : 3.5} />
        <line x1={-36} y1={-90} x2={36} y2={-90} stroke="#424c54" strokeWidth={2.5} />
        <line x1={-36} y1={-84} x2={36} y2={-84} stroke="#424c54" strokeWidth={2} />
        <ellipse cx={0} cy={-102} rx={38} ry={6} fill="#cbd5de" opacity={0.75} />
      </g>
      {/* Crisp ticking ripple above zinc lid */}
      {ticking && tickGlow > 0.5 && (
        <g opacity={tickGlow}>
          <ellipse cx={0} cy={-114} rx={34} ry={9} fill="none" stroke="#ffd27d" strokeWidth={3.5} />
          <ellipse cx={0} cy={-122} rx={52} ry={13} fill="none" stroke="#ffb84d" strokeWidth={2} opacity={0.6} />
        </g>
      )}
      {/* Crisp cream paper gummed label */}
      <rect x={-44} y={-20} width={88} height={68} rx={3} fill="url(#parchment)" stroke="#756445" strokeWidth={2.5} />
      <line x1={-36} y1={-4} x2={36} y2={-4} stroke="#b5a482" strokeWidth={1.5} />
      <line x1={-36} y1={22} x2={36} y2={22} stroke="#b5a482" strokeWidth={1.5} />
      <text x={0} y={-7} textAnchor="middle" fontFamily="Georgia,serif" fontSize={12} fill="#262c42">{labelTop}</text>
      {labelMid && <text x={0} y={16} textAnchor="middle" fontFamily="Georgia,serif" fontSize={12} fontStyle="italic" fill="#5e241b">{labelMid}</text>}
      {labelBot && <text x={0} y={39} textAnchor="middle" fontFamily="Georgia,serif" fontSize={11} letterSpacing={1.4} fill="#362c1e">{labelBot}</text>}
    </g>
  );
};

const HarrowFarmhouse: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; sealed?: boolean }> =
  ({ x, y, s, frame, lit = true, sealed = false }) => {
    const glow = flicker(frame, 5.2);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Fieldstone foundation */}
        <rect x={-320} y={150} width={640} height={85} fill="url(#fieldstone)" stroke="#0f151d" strokeWidth={7} />
        {[-260, -170, -80, 10, 105, 200, 265].map((sx, i) => (
          <rect key={i} x={sx} y={162 + (i % 2) * 26} width={74} height={28} rx={4} fill="#353f4c" stroke="#151c24" strokeWidth={3} />
        ))}
        {/* Two-story gaunt clapboard timber farmhouse */}
        <rect x={-310} y={-215} width={620} height={368} fill="url(#clapboard)" stroke="#10151c" strokeWidth={9} />
        {Array.from({ length: 15 }).map((_, i) => (
          <line key={i} x1={-305} y1={-192 + i * 24} x2={305} y2={-192 + i * 24} stroke="#1a2029" strokeWidth={3} opacity={0.75} />
        ))}
        {/* Steep snow-heavy gable roof */}
        <polygon points="-375,-210 0,-435 375,-210" fill="#1a212b" stroke="#0d1117" strokeWidth={9} />
        <polygon points="-388,-216 0,-450 388,-216 362,-194 0,-412 -362,-194" fill="#cddbea" opacity={0.93} />
        {/* Cold brick chimney (no smoke) */}
        <rect x={-195} y={-440} width={58} height={155} fill="#4a2e28" stroke="#140c0a" strokeWidth={6} />
        <rect x={-205} y={-452} width={78} height={18} rx={2} fill="#5e3c34" stroke="#140c0a" strokeWidth={4} />
        {/* Upper frosted blind windows */}
        {[-190, 0, 190].map((wx, i) => (
          <g key={i} transform={`translate(${wx} -135)`}>
            <rect x={-42} y={-54} width={84} height={106} fill="#182636" stroke="#0e141c" strokeWidth={6} />
            <rect x={-36} y={-48} width={72} height={94} fill="#7d9cb8" opacity={0.22} />
            <line x1={0} y1={-54} x2={0} y2={52} stroke="#141a22" strokeWidth={5} />
            <line x1={-42} y1={-2} x2={42} y2={-2} stroke="#141a22" strokeWidth={5} />
            <rect x={-48} y={48} width={96} height={12} fill="#cad9e8" opacity={0.85} />
          </g>
        ))}
        {/* Sagging front porch on left/center */}
        <polygon points="-328,16 118,24 102,48 -338,40" fill="#1e2530" stroke="#0d1117" strokeWidth={6} />
        <polygon points="-332,12 122,20 116,30 -336,22" fill="#d2e0ee" opacity={0.9} />
        {[-292, -165, -38, 86].map((px, i) => (
          <rect key={i} x={px} y={38} width={16} height={128} fill="#2b2017" stroke="#110c08" strokeWidth={4} />
        ))}
        <rect x={-312} y={144} width={435} height={24} fill="#33261b" stroke="#110c08" strokeWidth={5} />
        {/* Dark boarded front door */}
        <rect x={-148} y={18} width={88} height={134} fill="#241a12" stroke="#0f0a07" strokeWidth={6} />
        {/* Slanted timber cellar bulkhead doors at right gable */}
        <g transform="translate(278 138)">
          {lit && <ellipse cx={72} cy={46} rx={165} ry={105} fill="url(#amberGlow)" opacity={0.68 * glow} />}
          {/* Fieldstone side cheek wall */}
          <polygon points="-10,18 148,96 -10,96" fill="url(#fieldstone)" stroke="#0f151d" strokeWidth={6} />
          {/* Slanted heavy wooden hatch doors */}
          <polygon points="-8,8 160,82 146,102 -22,28" fill="url(#pineWood)" stroke="#120c08" strokeWidth={7} />
          {/* Pulsing amber crack along the bulkhead seam */}
          {lit && <line x1={8} y1={18} x2={146} y2={82} stroke="#ffb84d" strokeWidth={6} opacity={0.92 * glow} />}
          {/* Snow drift on upper hatch */}
          <polygon points="-6,6 92,48 80,58 -16,16" fill="#d3e1ef" opacity={0.86} />
          {/* Copper county heritage seal when sealed at dawn */}
          {sealed && (
            <g transform="translate(88 54)">
              <circle cx={0} cy={0} r={16} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={3.5} />
              <circle cx={0} cy={0} r={8} fill="#fff0d4" opacity={0.65} />
            </g>
          )}
        </g>
      </g>
    );
  };

const VaultedCellarBackdrop: React.FC<{ deep?: boolean }> = ({ deep = false }) => (
  <g>
    {/* Dark stone cellar outer enclosure */}
    <rect x={80} y={60} width={1760} height={930} fill="#11161f" stroke="#070a0f" strokeWidth={10} />
    {/* Rough fieldstone wall blocks */}
    {Array.from({ length: 8 }).map((_, row) =>
      Array.from({ length: 12 }).map((__, col) => (
        <rect
          key={`${row}-${col}`}
          x={96 + col * 146 + (row % 2) * 32 - 20}
          y={74 + row * 108}
          width={136}
          height={96}
          rx={6}
          fill={((row + col) % 3 === 0) ? "#1d2531" : ((row + col) % 2 === 0 ? "#242e3b" : "#18202a")}
          stroke="#0d1219"
          strokeWidth={5}
        />
      ))
    )}
    {/* Central vaulted fieldstone archway */}
    <path d="M510,950 L510,435 A450,310 0 0,1 1410,435 L1410,950 Z" fill="#090e16" stroke="#313d4d" strokeWidth={24} />
    <path d="M510,950 L510,435 A450,310 0 0,1 1410,435 L1410,950 Z" fill="none" stroke="#0b1018" strokeWidth={9} />
    {deep && (
      <g>
        <path d="M685,880 L685,485 A275,205 0 0,1 1235,485 L1235,880 Z" fill="#060a10" stroke="#222c38" strokeWidth={16} />
        <path d="M815,820 L815,530 A145,120 0 0,1 1105,530 L1105,820 Z" fill="#04070c" stroke="#17202b" strokeWidth={10} />
      </g>
    )}
    {/* Damp flagstone cellar floor */}
    <polygon points="80,990 1840,990 1650,765 270,765" fill="#1a222d" stroke="#0b1017" strokeWidth={7} />
    {[390, 620, 860, 1100, 1340, 1550].map((fx, i) => (
      <line key={i} x1={fx} y1={765} x2={fx + (fx - 960) * 0.25} y2={990} stroke="#0f151d" strokeWidth={4} opacity={0.8} />
    ))}
    <line x1={210} y1={840} x2={1710} y2={840} stroke="#0f151d" strokeWidth={4} opacity={0.75} />
    <line x1={145} y1={915} x2={1775} y2={915} stroke="#0f151d" strokeWidth={4} opacity={0.75} />
  </g>
);

const DocumentCard: React.FC<{ x: number; y: number; s: number; rot?: number; title: string; lines: string[]; stamp: string; stampColor?: string }> =
  ({ x, y, s, rot = 0, title, lines, stamp, stampColor = "#a33327" }) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-330} y={-230} width={660} height={460} rx={10} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-166} textAnchor="middle" fontFamily="Georgia,serif" fontSize={33} letterSpacing={2.2} fill="#33261a">{title}</text>
      <line x1={-290} y1={-138} x2={290} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
      {lines.map((l, i) => (
        <g key={i}>
          <line x1={-290} y1={-82 + i * 62} x2={290} y2={-82 + i * 62} stroke="#b3a37f" strokeWidth={2} />
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={28} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 10 148)">
        <rect x={-265} y={108} width={550} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={10} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep32 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "CELLAR" },
    { x: 775, y: 308, r: 2, label: "JARS" },
    { x: 1145, y: 335, r: -2, label: "LABELS" },
    { x: 1515, y: 308, r: 2.5, label: "LEDGER" },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={48} letterSpacing={4} fill="#e8dfc8">CASE FILE - JARS COUNT THEMSELVES</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g>
                <path d="M-92,114 L-92,-10 A92,76 0 0,1 92,-10 L92,114 Z" fill="#182230" stroke="#3c4959" strokeWidth={12} />
                <circle cx={0} cy={40} r={54} fill="url(#amberGlow)" opacity={0.75 * pulse(frame, 1.1)} />
                {[38, 56, 74, 92].map((sy, k) => (
                  <rect key={k} x={-56 - k * 8} y={sy} width={112 + k * 16} height={14} fill="#364252" stroke="#121820" strokeWidth={2.5} />
                ))}
              </g>
            )}
            {i === 1 && (
              <g>
                <rect x={-126} y={56} width={252} height={18} fill="url(#cellarPlank)" />
                <PreserveJar x={-68} y={10} s={0.44} fillType="pear" labelTop="1984" frame={frame} />
                <PreserveJar x={0} y={10} s={0.44} fillType="plum" labelTop="2027" ticking frame={frame} />
                <PreserveJar x={68} y={10} s={0.44} fillType="root" labelTop="JAN 9" frame={frame} />
              </g>
            )}
            {i === 2 && (
              <g>
                <PreserveJar x={0} y={14} s={0.95} fillType="pear" labelTop="JAN 9" labelMid="E. WARD" labelBot="|||||" frame={frame} />
              </g>
            )}
            {i === 3 && (
              <g transform="translate(0 2) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="HARROW CELLAR LOG" lines={["JAN 1978 - E. WARD", "JAN 9, 2027 - TALLY", "KEEPER: ______"]} stamp="DO NOT COUNT" />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={2.5} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={1.5} fill="#33261a">MARTHA HARROW&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">1. Never count the jars back</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">2. Never open a jar bearing your name</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">3. Never carry a jar up after dark</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={closing ? 29 : 31} letterSpacing={1.2} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "SEALED HERITAGE STORE" : "DO NOT COUNT THE JARS"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const FarmhouseScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="farmhouse" fogOp={0.46} moonX={1580}>
    {/* Drifted stone wall & snow-buried drive leading up to Harrow Farm */}
    <path d="M-220,975 Q320,860 720,815 L1120,815 Q1540,865 2120,965 L2120,1140 L-220,1140 Z" fill="#8298b0" opacity={0.85} />
    <path d="M120,1040 Q480,915 785,840 L965,840 Q720,930 520,1080 Z" fill="#b8cbe0" opacity={0.55} />
    {/* Collapsed hay barn ribs half-buried in snow on left background */}
    <g transform="translate(465 695)" opacity={0.88}>
      <polygon points="-210,120 -165,-40 40,-10 175,120" fill="#18202b" stroke="#0c1118" strokeWidth={7} />
      <line x1={-155} y1={-32} x2={-110} y2={120} stroke="#2e2319" strokeWidth={10} />
      <line x1={-52} y1={-22} x2={-22} y2={120} stroke="#2e2319" strokeWidth={10} />
      <line x1={38} y1={-8} x2={82} y2={120} stroke="#2e2319" strokeWidth={10} />
      <ellipse cx={-10} cy={125} rx={230} ry={34} fill="#b7cae0" opacity={0.78} />
    </g>
    {/* Gaunt two-story Harrow Farmhouse with pulsing amber cellar bulkhead */}
    <HarrowFarmhouse x={1125} y={635} s={1.0} frame={frame} lit />
    {/* Low fieldstone boundary wall at lower left */}
    <g transform="translate(215 845)">
      {[-120, -40, 42, 122, 198].map((wx, i) => (
        <rect key={i} x={wx} y={(i % 2) * 10} width={76} height={38} rx={7} fill="url(#fieldstone)" stroke="#0f151d" strokeWidth={4} />
      ))}
    </g>
    <Lantern x={305} y={885} s={1.1} frame={frame} />
  </Base>
);

const StepsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const orbit = frame * 0.015;
  const orbX = 995 + Math.cos(orbit) * 320;
  const orbY = 745 + Math.sin(orbit) * 64;
  const orbPulse = pulse(frame, 3.1);
  return (
    <Base frame={frame} dur={dur} kind="steps" fogOp={0.5} moonX={1485}>
      {/* Unmarked smooth winter snowfield surrounding the foundation */}
      <path d="M-220,805 Q460,745 1020,775 Q1540,805 2120,745 L2120,1140 L-220,1140 Z" fill="#8ea3ba" opacity={0.88} />
      <ellipse cx={995} cy={835} rx={480} ry={82} fill="#c1d3e6" opacity={0.38} />
      {/* Farmhouse gable & fieldstone foundation wall anchoring left/back */}
      <rect x={240} y={135} width={660} height={585} fill="url(#clapboard)" stroke="#0f151c" strokeWidth={9} />
      {Array.from({ length: 16 }).map((_, i) => (
        <line key={i} x1={246} y1={168 + i * 28} x2={894} y2={168 + i * 28} stroke="#1a2029" strokeWidth={3} opacity={0.75} />
      ))}
      <rect x={225} y={595} width={695} height={185} fill="url(#fieldstone)" stroke="#0d1219" strokeWidth={8} />
      {/* Recessed fieldstone cellar stairwell + heavy slanted timber bulkhead doors */}
      <g transform="translate(915 585)">
        {/* Stone cheek walls framing the cellar steps */}
        <polygon points="-25,20 345,170 345,255 -25,255" fill="url(#fieldstone)" stroke="#0d1219" strokeWidth={8} />
        <polygon points="-15,10 355,158 320,188 -50,40" fill="url(#pineWood)" stroke="#120c08" strokeWidth={8} />
        {/* Center seam between twin bulkhead doors */}
        <line x1={165} y1={84} x2={132} y2={114} stroke="#0f0a06" strokeWidth={6} />
        {/* Iron hasp & padlock */}
        <rect x={140} y={96} width={28} height={36} rx={4} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
        {/* Recessed stone entry lip */}
        <polygon points="325,180 420,180 445,245 315,245" fill="#2c3644" stroke="#0d1219" strokeWidth={6} />
        {/* Drifted snow resting cleanly atop upper hatch */}
        <polygon points="-10,6 225,102 200,118 -34,24" fill="#d3e2f0" opacity={0.88} />
      </g>
      {/* Solitary disembodied amber lantern glow circling the cellar steps in unmarked snow */}
      <ellipse cx={orbX} cy={orbY + 56} rx={104} ry={24} fill="url(#amberGlow)" opacity={0.5 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={126} fill="url(#amberGlow)" opacity={0.86 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={22} fill="#ffe9b0" opacity={0.95 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={10} fill="#ffffff" opacity={0.92} />
      <Lantern x={275} y={890} s={1.1} frame={frame} />
    </Base>
  );
};

const JarsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const tickIdx = Math.floor(frame / 18) % 6;
  const fillOrder: ("pear" | "plum" | "root")[] = ["pear", "plum", "root", "pear", "root", "plum"];
  const labels = ["1979", "1988", "1996", "2011", "2024", "JAN 9"];
  return (
    <Base frame={frame} dur={dur} kind="jars" fogOp={0.4}>
      <VaultedCellarBackdrop />
      {/* Heavy damp pine shelves running across the vaulted cellar */}
      {[330, 560, 785].map((sy, tier) => (
        <g key={tier}>
          <rect x={190} y={sy} width={1540} height={34} rx={4} fill="url(#cellarPlank)" stroke="#120b07" strokeWidth={6} />
          {/* Wooden shelf support brackets */}
          {[330, 760, 1180, 1590].map((bx, k) => (
            <polygon key={k} points={`${bx},${sy + 34} ${bx + 26},${sy + 34} ${bx},${sy + 92}`} fill="#24170e" stroke="#0d0805" strokeWidth={4} />
          ))}
        </g>
      ))}
      {/* Upper shelf row of preserve jars */}
      {[365, 555, 745, 935, 1125, 1315, 1505].map((jx, i) => (
        <PreserveJar key={`u-${i}`} x={jx} y={248} s={0.76} fillType={fillOrder[i % 3]} labelTop={labels[i % 6]} ticking={i === (tickIdx + 2) % 7} frame={frame} />
      ))}
      {/* Middle hero shelf row — lids ticking softly one by one in sequence */}
      {[410, 625, 840, 1055, 1270, 1485].map((jx, i) => (
        <PreserveJar
          key={`m-${i}`}
          x={jx}
          y={462}
          s={0.92}
          fillType={fillOrder[i]}
          labelTop={labels[i]}
          labelMid={i === 5 ? "HARROW" : ""}
          ticking={i === tickIdx}
          frame={frame}
        />
      ))}
      {/* Lower shelf row & wooden crate */}
      {[560, 790, 1020, 1250, 1480].map((jx, i) => (
        <PreserveJar key={`l-${i}`} x={jx} y={692} s={0.86} fillType={fillOrder[(i + 1) % 3]} labelTop="STORE" ticking={i === (tickIdx + 4) % 5} frame={frame} />
      ))}
      <Lantern x={300} y={725} s={1.08} frame={frame} />
    </Base>
  );
};

const LabelsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="labels" fogOp={0.38}>
    {/* Intimate cellar wall & close-up damp pine shelf */}
    <rect x={95} y={75} width={1730} height={895} fill="#141820" stroke="#090c11" strokeWidth={10} />
    {/* Subtle stone mortar background */}
    {[220, 420, 620].map((my, i) => (
      <line key={i} x1={95} y1={my} x2={1825} y2={my} stroke="#1f2733" strokeWidth={5} />
    ))}
    {/* Heavy pine shelf plank in lower foreground */}
    <polygon points="95,970 1825,970 1765,715 155,715" fill="url(#cellarPlank)" stroke="#120b07" strokeWidth={8} />
    <line x1={140} y1={810} x2={1780} y2={810} stroke="#21140b" strokeWidth={4} />
    {/* Three large close-up Mason preserve jars displaying archaic hand-inked labels */}
    <PreserveJar
      x={495}
      y={545}
      s={2.15}
      fillType="pear"
      labelTop="RUSSET PEARS"
      labelMid="JAN 1984"
      labelBot="| | | |"
      frame={frame}
    />
    <PreserveJar
      x={965}
      y={530}
      s={2.35}
      fillType="plum"
      labelTop="E. WARD"
      labelMid="JAN 1978"
      labelBot="| | | | |  ___"
      ticking
      frame={frame}
    />
    <PreserveJar
      x={1435}
      y={545}
      s={2.15}
      fillType="root"
      labelTop="COLDBROOK"
      labelMid="JAN 2027"
      labelBot="| | |  ___"
      frame={frame}
    />
    {/* Frost crystal glints along shelf rim */}
    <circle cx={680} cy={740} r={44} fill="url(#frostGlow)" opacity={0.45} />
    <circle cx={1265} cy={748} r={48} fill="url(#frostGlow)" opacity={0.42} />
    <Lantern x={245} y={840} s={1.08} frame={frame} />
  </Base>
);

const ShelvesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  // Expectant 1-2-3 tick sequence, then silent 4th beat waiting for an answer
  const beat = Math.floor(frame / 22) % 4;
  const slideShift = Math.sin(frame * 0.04) * 3.5;
  return (
    <Base frame={frame} dur={dur} kind="shelves" fogOp={0.46}>
      <VaultedCellarBackdrop deep />
      {/* Left dusty empty bare pine shelves (cobwebbed & stripped) */}
      {[370, 560, 745].map((sy, i) => (
        <g key={i}>
          <rect x={125} y={sy} width={370} height={28} rx={3} fill="url(#cellarPlank)" stroke="#120b07" strokeWidth={5} />
          <path d={`M145,${sy} Q225,${sy - 42} 310,${sy}`} fill="none" stroke="#8b99a8" strokeWidth={2} opacity={0.28} />
        </g>
      ))}
      {/* Right foreground cleared pine shelf holding the THREE newly appeared jars */}
      <rect x={1150} y={625} width={660} height={38} rx={4} fill="url(#cellarPlank)" stroke="#120b07" strokeWidth={7} />
      <rect x={1150} y={405} width={660} height={30} rx={3} fill="url(#cellarPlank)" stroke="#120b07" strokeWidth={6} />
      {/* Three aligned quart jars ticking 1 -> 2 -> 3 -> expectant empty 4th spot */}
      <PreserveJar x={1280 + slideShift} y={518} s={1.0} fillType="pear" labelTop="ONE" labelMid="JAN 9" ticking={beat === 0} frame={frame} />
      <PreserveJar x={1465} y={518} s={1.0} fillType="plum" labelTop="TWO" labelMid="JAN 9" ticking={beat === 1} frame={frame} />
      <PreserveJar x={1650} y={518} s={1.0} fillType="root" labelTop="THREE" labelMid="JAN 9" ticking={beat === 2} frame={frame} />
      {/* Empty fourth chalk-dusted outline space on the left end of the plank */}
      <ellipse cx={1192} cy={618} rx={34} ry={8} fill="none" stroke="#9eb2c7" strokeDasharray="6 6" strokeWidth={2.5} opacity={beat === 3 ? 0.85 : 0.35} />
      {/* Ankle-deep cellar floor mist pooling across flagstones */}
      <ellipse cx={960} cy={875} rx={640} ry={66} fill="#b7cae0" opacity={0.28} filter="url(#blur14)" />
      <Lantern x={335} y={845} s={1.08} frame={frame} />
    </Base>
  );
};

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.38}>
    {/* Vaulted stone cellar backdrop & plank worktable */}
    <VaultedCellarBackdrop />
    <rect x={140} y={640} width={1640} height={310} fill="url(#cellarPlank)" stroke="#120b07" strokeWidth={8} />
    <line x1={140} y1={725} x2={1780} y2={725} stroke="#21140b" strokeWidth={4} />
    <line x1={140} y1={825} x2={1780} y2={825} stroke="#21140b" strokeWidth={4} />
    {/* Open salt-stained oilcloth-bound Harrow Cellar Pantry Ledger */}
    <g transform="translate(725 485) rotate(-2)">
      <rect x={-460} y={-250} width={920} height={500} rx={12} fill="#2e2d29" stroke="#12110f" strokeWidth={8} />
      <rect x={-436} y={-230} width={432} height={460} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-230} width={432} height={460} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-230} x2={0} y2={230} stroke="#6e5e44" strokeWidth={7} />
      <text x={-220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={1.8} fill="#33261a">HARROW CELLAR LOG</text>
      <text x={220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={1.8} fill="#46566e">WINTER TALLY</text>
      {["NOV 1976 - PEARS", "JAN 1977 - ROOTS", "JAN 1978 - E. WARD", "ANSWERED COUNT", "CELLAR EMPTIED"].map((l, i) => (
        <g key={i}>
          <line x1={-405} y1={-118 + i * 64} x2={-35} y2={-118 + i * 64} stroke="#b3a37f" strokeWidth={2} />
          <text x={-398} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={23} fill={i >= 2 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["JAN 9, 1989 - UNCOUNTED", "JAN 9, 2008 - UNCOUNTED", "JAN 9, 2026 - UNCOUNTED", "JAN 9, 2027 - PENDING", "KEEPER: ____________"].map((l, i) => (
        <g key={i}>
          <line x1={35} y1={-118 + i * 64} x2={405} y2={-118 + i * 64} stroke="#b3a894" strokeWidth={2} />
          <text x={42} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={21} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Martha Harrow's three rules card weighted by an antique zinc canning ring */}
    <g transform="translate(1455 470) rotate(3)">
      <rect x={-235} y={-195} width={470} height={390} rx={8} fill="url(#paper)" stroke="#4f402a" strokeWidth={5} />
      <text x={0} y={-132} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2} fill="#33261a">THREE RULES</text>
      <line x1={-200} y1={-106} x2={200} y2={-106} stroke="#8a7a5c" strokeWidth={3} />
      <text x={-202} y={-44} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">1. Never count jars back</text>
      <text x={-202} y={18} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">2. Never open named jar</text>
      <text x={-202} y={80} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">3. Never carry up at night</text>
      <text x={0} y={152} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} fill="#8c2b22">— MARTHA HARROW</text>
      {/* Zinc screw lid paperweight at top right corner */}
      <g transform="translate(115 -168)">
        <ellipse cx={0} cy={0} rx={48} ry={22} fill="url(#zincLid)" stroke="#2b343d" strokeWidth={5} />
        <ellipse cx={0} cy={-4} rx={32} ry={12} fill="#d2dce6" opacity={0.6} />
      </g>
    </g>
    <Lantern x={275} y={825} s={1.08} frame={frame} />
  </Base>
);

const OrchardScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const tightOrbit = frame * 0.034;
  const orbX = 960 + Math.cos(tightOrbit) * 165;
  const orbY = 565 + Math.sin(tightOrbit) * 28;
  const orbPulse = pulse(frame, 2.4);
  const waveIdx = Math.floor(frame / 10) % 5;
  return (
    <Base frame={frame} dur={dur} kind="orchard" fogOp={0.52} moonX={960}>
      {/* Snowy hillside & dead skeletal winter apple orchard seen through open bulkhead */}
      <path d="M350,645 Q660,555 960,580 Q1260,605 1570,545 L1570,760 L350,760 Z" fill="#90a5bc" opacity={0.86} />
      {/* Gnarled leafless apple trees along the ridge */}
      {[565, 815, 1145, 1385].map((tx, i) => (
        <g key={i} transform={`translate(${tx} ${585 - (i % 2) * 22})`} stroke="#0a121c" strokeLinecap="round" fill="none">
          <path d="M0,0 Q-6,-75 4,-145" strokeWidth={15} />
          <path d="M0,-95 Q-52,-145 -84,-168" strokeWidth={9} />
          <path d="M2,-105 Q48,-155 82,-175" strokeWidth={9} />
          <path d="M-28,-135 Q-58,-182 -42,-215" strokeWidth={6} />
          <path d="M36,-142 Q66,-186 54,-220" strokeWidth={6} />
        </g>
      ))}
      {/* Tightly circling amber lantern orb right above the top cellar step */}
      <ellipse cx={orbX} cy={orbY + 42} rx={96} ry={22} fill="url(#amberGlow)" opacity={0.58 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={126} fill="url(#amberGlow)" opacity={0.9 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={22} fill="#ffebba" opacity={0.95} />
      {/* Dark interior stone bulkhead doorway framing the snowy orchard view */}
      <rect x={-120} y={-80} width={520} height={1160} fill="url(#fieldstone)" stroke="#080c12" strokeWidth={10} />
      <rect x={1520} y={-80} width={520} height={1160} fill="url(#fieldstone)" stroke="#080c12" strokeWidth={10} />
      <rect x={390} y={-80} width={1140} height={205} fill="#141922" stroke="#080c12" strokeWidth={10} />
      {/* Propped angled wooden bulkhead doors on left & right of opening */}
      <polygon points="395,120 495,165 495,710 395,760" fill="url(#pineWood)" stroke="#120c08" strokeWidth={8} />
      <polygon points="1525,120 1425,165 1425,710 1525,760" fill="url(#pineWood)" stroke="#120c08" strokeWidth={8} />
      {/* Descending stone steps inside foreground with chorus of rapidly ticking jars below */}
      {[640, 695, 750, 805].map((sy, i) => (
        <rect key={i} x={410 - i * 16} y={sy} width={1100 + i * 32} height={48} fill="#252e3a" stroke="#0d121a" strokeWidth={6} />
      ))}
      <rect x={340} y={850} width={1240} height={240} fill="url(#cellarPlank)" stroke="#110a07" strokeWidth={8} />
      {/* Chorus of jars ticking in rapid converging waves along the foreground cellar sill */}
      {[530, 745, 960, 1175, 1390].map((jx, i) => (
        <PreserveJar key={i} x={jx} y={855} s={0.78} fillType={i % 2 === 0 ? "pear" : "plum"} labelTop="JAN 9" ticking={i === waveIdx || i === (waveIdx + 1) % 5} frame={frame} />
      ))}
      <Lantern x={285} y={860} s={1.06} frame={frame} />
    </Base>
  );
};

const LidScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const sealGlow = pulse(frame, 4.3);
  return (
    <Base frame={frame} dur={dur} kind="lid" fogOp={0.42}>
      {/* Dramatic close-up across the weathered plank cellar worktable */}
      <VaultedCellarBackdrop />
      <polygon points="90,975 1830,975 1755,525 165,525" fill="url(#cellarPlank)" stroke="#120b07" strokeWidth={8} />
      {/* Surveyor's closed brown leather satchel on left-center */}
      <g transform="translate(615 735) rotate(-3)">
        <rect x={-235} y={-95} width={470} height={215} rx={18} fill="url(#leatherSatchel)" stroke="#140a05" strokeWidth={7} />
        <path d="M-235,-25 Q0,35 235,-25" fill="none" stroke="#1c0f08" strokeWidth={7} />
        {/* Brass buckle straps */}
        <rect x={-135} y={-95} width={34} height={155} rx={4} fill="#2e190d" stroke="#120904" strokeWidth={4} />
        <rect x={101} y={-95} width={34} height={155} rx={4} fill="#2e190d" stroke="#120904" strokeWidth={4} />
        <rect x={-140} y={14} width={44} height={36} rx={5} fill="none" stroke="url(#brassMetal)" strokeWidth={7} />
        <rect x={96} y={14} width={44} height={36} rx={5} fill="none" stroke="url(#brassMetal)" strokeWidth={7} />
      </g>
      {/* Single untouched quart jar resting squarely atop the satchel — named DAVID HOLLIS */}
      <PreserveJar
        x={615}
        y={495}
        s={1.85}
        fillType="root"
        labelTop="DAVID HOLLIS"
        labelMid="JAN 9, 2027"
        labelBot="TALLY: ____"
        ticking
        warmLid
        frame={frame}
      />
      {/* Official County Agricultural Preservation Closure Order drafted right beside the jar */}
      <g transform="translate(1330 645) rotate(2)">
        <rect x={-315} y={-245} width={630} height={470} rx={8} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={6} />
        <text x={0} y={-184} textAnchor="middle" fontFamily="Georgia,serif" fontSize={28} letterSpacing={2} fill="#2b2116">AGRICULTURAL CLOSURE ORDER</text>
        <line x1={-275} y1={-158} x2={275} y2={-158} stroke="#8a7a5c" strokeWidth={3} />
        <text x={-265} y={-104} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">SITE: HARROW FARM ROOT CELLAR</text>
        <text x={-265} y={-50} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">WINTER STORE: FORMALLY CLOSED</text>
        <text x={-265} y={4} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">ENTRY: DAYLIGHT · TWO WITNESSES</text>
        <text x={-265} y={58} fontFamily="Georgia,serif" fontSize={24} fill="#2f6630">NO COUNTING SEASON DECLARED</text>
        {/* Emerald-green official seal box */}
        <g transform="rotate(-5 -50 140)">
          <rect x={-240} y={102} width={380} height={74} fill="none" stroke="#2f6630" strokeWidth={6} />
          <text x={-50} y={149} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={1.4} fill="#2f6630">SEALED HERITAGE VAULT</text>
        </g>
        {/* Heavy brass county embosser stamp resting on lower-right corner */}
        <g transform="translate(205 130)">
          <circle cx={0} cy={0} r={52} fill="url(#amberGlow)" opacity={0.35 * sealGlow} />
          <ellipse cx={0} cy={18} rx={48} ry={22} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={5} />
          <rect x={-18} y={-58} width={36} height={76} rx={10} fill="#362216" stroke="#120b07" strokeWidth={5} />
          <ellipse cx={0} cy={-60} rx={26} ry={12} fill="#4d3120" stroke="#120b07" strokeWidth={4} />
        </g>
      </g>
      <Lantern x={245} y={865} s={1.04} frame={frame} />
    </Base>
  );
};

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="certificate" dawn fogOp={0.28}>
    {/* Quiet unlit Harrow Farmhouse at pale steel-blue winter dawn with copper-sealed bulkhead */}
    <HarrowFarmhouse x={485} y={665} s={0.68} frame={frame} lit={false} sealed />
    {/* Morning cutaway inset showing bare dusty empty cellar shelves & copper heritage seal */}
    <g transform="translate(970 770) rotate(-3)">
      <rect x={-165} y={-105} width={330} height={210} rx={10} fill="#1b2430" stroke="#475569" strokeWidth={6} />
      <rect x={-142} y={-36} width={284} height={18} fill="url(#cellarPlank)" />
      <rect x={-142} y={32} width={284} height={18} fill="url(#cellarPlank)" />
      <text x={0} y={-58} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19} letterSpacing={1.4} fill="#cbd5e1">EMPTY DUSTY SHELVES</text>
      <text x={0} y={82} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} letterSpacing={1.2} fill="#94a3b8">ZERO JARS AT DAWN</text>
      {/* Stamped copper county heritage seal pinned to frame corner */}
      <g transform="translate(132 -84)">
        <circle cx={0} cy={0} r={34} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5d7b0" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Coldbrook County Register Filing designating Sealed Heritage Store */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="COLDBROOK COUNTY REGISTER"
      lines={["HARROW FARM ROOT CELLAR", "DAYLIGHT · TWO WITNESSES", "WINTER STORE CLOSED"]}
      stamp="SEALED HERITAGE STORE"
      stampColor="#2f6630"
    />
    <Lantern x={255} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "farmhouse": return <FarmhouseScene frame={frame} dur={dur} />;
      case "steps": return <StepsScene frame={frame} dur={dur} />;
      case "jars": return <JarsScene frame={frame} dur={dur} />;
      case "labels": return <LabelsScene frame={frame} dur={dur} />;
      case "shelves": return <ShelvesScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "orchard": return <OrchardScene frame={frame} dur={dur} />;
      case "lid": return <LidScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <FarmhouseScene frame={frame} dur={dur} />;
    }
  };
  return <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><Defs />{render()}</svg>;
};

const CaptionLayer: React.FC = () => {
  const frame = useCurrentFrame();
  const cap = CAPTIONS.find((c) => frame >= c.start && frame < c.end);
  if (!cap) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 64 }}>
      <div style={{
        maxWidth: 1400, textAlign: "center", fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: 44, lineHeight: 1.3, color: "#f2eee2",
        textShadow: "0 2px 14px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,1)",
        background: "rgba(0,0,0,0.38)", borderRadius: 12, padding: "10px 26px",
      }}>{cap.text}</div>
    </AbsoluteFill>
  );
};

export const HollowLantern: React.FC = () => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  const fadeOut = interpolate(frame, [TOTAL_FRAMES - 45, TOTAL_FRAMES - 1], [1, 0], { extrapolateLeft: "clamp" });
  const ctaStart = TOTAL_FRAMES - 240;
  const ctaOpacity = frame >= ctaStart
    ? interpolate(frame, [ctaStart, ctaStart + 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeIn * fadeOut }}>
      {SCENES.map((s, i) => (
        <Sequence key={i} from={s.start} durationInFrames={s.dur} premountFor={30}>
          <SceneInner kind={s.kind} dur={s.dur} overlap={i > 0 ? 18 : 0} index={i} />
        </Sequence>
      ))}
      {frame < 180 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 22 }}>
          <div style={{
            fontFamily: "Georgia, serif", letterSpacing: 14, fontSize: 40, color: "#e8e4d8",
            opacity: interpolate(frame, [12, 36, 145, 175], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            textShadow: "0 2px 16px rgba(0,0,0,0.9)",
          }}>HOLLOW LANTERN</div>
        </AbsoluteFill>
      )}
      {frame >= 3900 && frame < 4140 && (
        <AbsoluteFill style={{ opacity: interpolate(frame, [3900, 3930, 4110, 4140], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <Img src={staticFile("simulasi-cellar.webp")} style={{
            width: "100%", height: "100%", objectFit: "cover",
            transform: `scale(${interpolate(frame, [3900, 4140], [1.03, 1.1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}) translate(${interpolate(frame, [3900, 4140], [18, -18], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px, ${interpolate(frame, [3900, 4140], [6, -6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
          }} />
        </AbsoluteFill>
      )}
      {ctaOpacity > 0 && (
        <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 230, pointerEvents: "none" }}>
          <div style={{
            opacity: ctaOpacity,
            fontFamily: "Georgia, 'Times New Roman', serif",
            fontSize: 28,
            letterSpacing: 1.4,
            color: "#f7e7c8",
            background: "rgba(6, 12, 22, 0.72)",
            border: "1px solid rgba(255, 184, 77, 0.55)",
            borderRadius: 10,
            padding: "9px 24px",
            textShadow: "0 2px 10px rgba(0,0,0,0.95)",
          }}>
            Subscribe — a new original horror story every night at 8 PM ET
          </div>
        </AbsoluteFill>
      )}
      <CaptionLayer />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(0,0,0,0.5) 100%)" }} />
    </AbsoluteFill>
  );
};

const SceneInner: React.FC<{ kind: string; dur: number; overlap: number; index: number }> = ({ kind, dur, overlap, index }) => {
  const frame = useCurrentFrame();
  const op = overlap > 0 ? interpolate(frame, [0, overlap], [0, 1], { extrapolateRight: "clamp" }) : 1;
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <SceneVisual kind={kind} frame={frame} dur={dur} index={index} />
    </AbsoluteFill>
  );
};
