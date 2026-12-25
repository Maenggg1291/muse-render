import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep25 — The Rope Ferry at Harrow Bend That Crosses the River After It Freezes.
// Night File 2.5D layered parallax fog/forest + frozen northern river and hand-pulled rope ferry landing.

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
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

type Cam = { x: number; y: number; z: number };
// Distinct slow pan/zoom direction per beat for 2.5D layered parallax
const CAMS: Record<string, [number, number, number, number, number, number]> = {
  casewall: [-16, 16, 6, -6, 1.0, 1.042],
  riverbank: [28, -26, -6, 8, 1.01, 1.085],
  ferry: [-24, 24, 14, -12, 1.01, 1.095],
  cable: [18, -16, 22, -20, 1.02, 1.1],
  ice: [-26, 22, -12, 14, 1.01, 1.095],
  ferrymanhouse: [20, -22, 10, -10, 1.01, 1.085],
  ledger: [-16, 18, -10, 10, 1.02, 1.09],
  crossing: [24, -22, 12, -14, 1.01, 1.1],
  bell: [-20, 20, -14, 12, 1.02, 1.095],
  certificate: [18, -18, 10, -8, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.riverbank;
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
      <stop offset="0%" stopColor="#1c2d45" /><stop offset="56%" stopColor="#4c5f78" /><stop offset="100%" stopColor="#92a4b8" />
    </linearGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.92" /><stop offset="45%" stopColor="#ff9a2e" stopOpacity="0.34" /><stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="riverIce" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#35516f" /><stop offset="45%" stopColor="#6f8fae" /><stop offset="100%" stopColor="#9bb6cf" />
    </linearGradient>
    <linearGradient id="blackIce" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0d1d2e" /><stop offset="55%" stopColor="#1c3550" /><stop offset="100%" stopColor="#2e4d6c" />
    </linearGradient>
    <linearGradient id="cedarWood" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#211710" /><stop offset="50%" stopColor="#3b291d" /><stop offset="100%" stopColor="#1b120c" />
    </linearGradient>
    <linearGradient id="stoneTrim" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#475566" /><stop offset="50%" stopColor="#728396" /><stop offset="100%" stopColor="#3c4857" />
    </linearGradient>
    <linearGradient id="rustSteel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#26201c" /><stop offset="45%" stopColor="#523e30" /><stop offset="100%" stopColor="#1c1714" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f2d68a" /><stop offset="48%" stopColor="#b88b3a" /><stop offset="100%" stopColor="#5c4014" />
    </linearGradient>
    <linearGradient id="patinaBronze" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#5f8072" /><stop offset="52%" stopColor="#3b574b" /><stop offset="100%" stopColor="#21332c" />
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
    <clipPath id="polaroidPhotoClip">
      <rect x="-132" y="-112" width="264" height="236" />
    </clipPath>
    <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="blur14" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
    <filter id="blur28" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="28" /></filter>
  </defs>
);

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 25, n = 140, op = 0.84 }) => {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: n }, () => ({ x: rnd() * 2100 - 90, y: rnd() * 560 - 40, r: 0.8 + rnd() * 1.9, o: 0.25 + rnd() * 0.75 }));
  return <g opacity={op}>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe7f2" opacity={s.o} />)}</g>;
};
const Moon: React.FC<{ x?: number; y?: number; r?: number }> = ({ x = 1560, y = 165, r = 54 }) => (
  <g><circle cx={x} cy={y} r={r * 2.6} fill="url(#moonGlow)" /><circle cx={x} cy={y} r={r} fill="#e6ebf2" />
    <circle cx={x - r * 0.34} cy={y - r * 0.18} r={r * 0.16} fill="#c9d2de" opacity="0.7" />
    <circle cx={x + r * 0.28} cy={y + r * 0.34} r={r * 0.12} fill="#c9d2de" opacity="0.6" /></g>
);
const Sky: React.FC<{ dawn?: boolean }> = ({ dawn = false }) => (
  <g><rect x="-260" y="-160" width="2440" height="1400" fill={dawn ? "url(#dawn)" : "url(#sky)"} />
    {!dawn && <Stars />}</g>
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
    const rnd = mulberry32(59);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 127 }) => {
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
      <circle cx="0" cy="0" r={160} fill="url(#amberGlow)" opacity={0.85 * p} />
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
  const rnd = mulberry32(202725);
  const flakes = Array.from({ length: n }, () => ({ x: rnd() * 2200 - 140, y: rnd() * 1200, r: 1.5 + rnd() * 3.6, ph: rnd() * 6.28, v: 0.6 + rnd() * 0.85 }));
  return <g opacity={op}>{flakes.map((f, i) => {
    const y = ((f.y + frame * speed * f.v) % 1240) - 80;
    const x = f.x + Math.sin(frame * 0.015 + f.ph) * 14;
    return <circle key={i} cx={x} cy={y} r={f.r} fill="#eef3fa" opacity={0.4 + (i % 5) * 0.11} />;
  })}</g>;
};

const Base: React.FC<{ frame: number; dur: number; kind: string; dawn?: boolean; snow?: boolean; fogOp?: number; moonX?: number; groundY?: number; children: React.ReactNode }> =
  ({ frame, dur, kind, dawn = false, snow = true, fogOp, moonX = 1560, groundY = 670, children }) => {
    const cam = getCam(kind, frame, dur);
    return (
      <g>
        <Sky dawn={dawn} />
        {!dawn && <Moon x={moonX} y={165} r={54} />}
        <Layer cam={cam} depth={0.22}><PineBand seed={41} baseY={620} h={280} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={89} baseY={695} h={340} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={groundY} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep25 Harrow Bend Rope Ferry Reusable Elements ----------

const FrozenRiverSheet: React.FC<{ y?: number; dawn?: boolean }> = ({ y = 635, dawn = false }) => (
  <g>
    <rect x="-220" y={y} width="2360" height={1160 - y} fill={dawn ? "#7b93ab" : "url(#riverIce)"} />
    <path d={`M-180,${y + 40} Q480,${y + 18} 980,${y + 44} T2120,${y + 34}`} fill="none" stroke="#c8dcf0" strokeWidth="3" opacity="0.45" />
    <path d={`M-120,${y + 125} Q560,${y + 92} 1180,${y + 140} T2060,${y + 115}`} fill="none" stroke="#182c42" strokeWidth="3" opacity="0.38" />
    <path d={`M240,${y + 210} L520,${y + 245} L760,${y + 220} L1120,${y + 270} L1580,${y + 235}`} fill="none" stroke="#d9e8f5" strokeWidth="2.5" opacity="0.42" />
    <ellipse cx="960" cy={y + 85} rx="780" ry="34" fill="#d9e6f2" opacity="0.18" />
  </g>
);

const TimberSlip: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <polygon points="-460,260 220,260 110,-60 -320,-60" fill="#2c2017" stroke="#120c08" strokeWidth="7" />
    {Array.from({ length: 8 }).map((_, i) => {
      const py = -35 + i * 36;
      const lx = -325 - i * 16;
      const rx = 115 + i * 13;
      return <line key={i} x1={lx} y1={py} x2={rx} y2={py} stroke="#140d08" strokeWidth="5" />;
    })}
    <polygon points="-310,-60 105,-60 120,-34 -330,-34" fill="#c6d5e6" opacity="0.72" />
    {/* Iron mooring bollard */}
    <rect x="-250" y="-135" width="44" height="105" rx="8" fill="url(#rustSteel)" stroke="#120e0c" strokeWidth="5" />
    <rect x="-266" y="-148" width="76" height="22" rx="9" fill="url(#rustSteel)" stroke="#120e0c" strokeWidth="5" />
    <rect x="-260" y="-154" width="64" height="10" rx="5" fill="#d7e4f2" opacity="0.82" />
  </g>
);

const WetFootprint: React.FC<{ x: number; y: number; s?: number; rot?: number; frame: number; phase: number }> = ({ x, y, s = 1, rot = 0, frame, phase }) => {
  const wisp = Math.sin(frame * 0.05 + phase) * 8;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <ellipse cx="0" cy="0" rx="28" ry="13" fill="#091524" opacity="0.88" />
      <ellipse cx="20" cy="0" rx="16" ry="11" fill="#0d2036" opacity="0.92" />
      <ellipse cx="-22" cy="0" rx="12" ry="9" fill="#0a192b" opacity="0.9" />
      <ellipse cx="4" cy="-2" rx="16" ry="4" fill="#6d91b5" opacity="0.35" />
      <path d={`M-6,-10 Q${wisp - 8},-34 ${wisp * 0.6},-58`} fill="none" stroke="#d5e4f5" strokeWidth="5" strokeLinecap="round" opacity="0.34" filter="url(#blur6)" />
    </g>
  );
};

const LandingBellUnit: React.FC<{ x: number; y: number; s?: number; frame: number; swing?: number }> = ({ x, y, s = 1, frame, swing = 12 }) => {
  const ang = Math.sin(frame * 0.14) * swing;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Cedar post */}
      <rect x="-36" y="-220" width="72" height="580" fill="url(#cedarWood)" stroke="#0f0a06" strokeWidth="7" />
      <rect x="-150" y="-190" width="230" height="32" rx="6" fill="url(#cedarWood)" stroke="#0f0a06" strokeWidth="6" />
      <rect x="-150" y="-200" width="230" height="14" rx="5" fill="#c9d9eb" opacity="0.8" />
      {/* Iron bracket */}
      <path d="M-95,-158 L-95,-118" stroke="#1e1916" strokeWidth="10" />
      {/* Swinging brass bell */}
      <g transform={`translate(-95 -118) rotate(${ang})`}>
        <path d="M-24,0 C-30,45 -58,76 -66,104 L66,104 C58,76 30,45 24,0 Z" fill="url(#brassMetal)" stroke="#2b1e0c" strokeWidth="6" />
        <ellipse cx="0" cy="104" rx="66" ry="14" fill="#6b4a18" stroke="#2b1e0c" strokeWidth="5" />
        <circle cx={ang * 0.6} cy="112" r="14" fill="#3a2810" />
      </g>
      {/* Riveted bronze charter plaque */}
      <rect x="-56" y="42" width="112" height="154" rx="6" fill="url(#patinaBronze)" stroke="#17241e" strokeWidth="5" />
      <circle cx="-42" cy="56" r="4" fill="#b88b3a" /><circle cx="42" cy="56" r="4" fill="#b88b3a" />
      <circle cx="-42" cy="182" r="4" fill="#b88b3a" /><circle cx="42" cy="182" r="4" fill="#b88b3a" />
      <text x="0" y="84" textAnchor="middle" fontFamily="Georgia,serif" fontSize="14" fill="#d8e3da">CHARTER 1894</text>
      <text x="0" y="112" textAnchor="middle" fontFamily="Georgia,serif" fontSize="13" fill="#d8e3da">HARROW BEND</text>
      <text x="0" y="138" textAnchor="middle" fontFamily="Georgia,serif" fontSize="13" fill="#d8e3da">ROUTE FOUR</text>
      <text x="0" y="166" textAnchor="middle" fontFamily="Georgia,serif" fontSize="11" fill="#f0d99d">UNTIL VACATED</text>
    </g>
  );
};

// ---------- 10 Distinct Ep25 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  // Polaroid card centers kept well inside corkboard (x=170..1750) so nothing clips at right edge
  const cards = [
    { x: 400, y: 335, r: -3, label: "FERRY" },
    { x: 770, y: 305, r: 2, label: "CABLE" },
    { x: 1150, y: 335, r: -2, label: "ICE" },
    { x: 1520, y: 305, r: 3, label: "LEDGER" },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={88} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={88} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={174} textAnchor="middle" fontFamily="Georgia,serif" fontSize={54} letterSpacing={6} fill="#e8dfc8">
        CASE FILE - THE FROZEN CROSSING
      </text>
      <polyline points="400,225 770,195 1150,225 1520,195" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-146} y={-126} width={292} height={322} fill="#ece2cb" stroke="#18120c" strokeWidth={3} />
          <rect x={-132} y={-112} width={264} height={236} fill="#0c1c32" />
          <g clipPath="url(#polaroidPhotoClip)">
            {i === 0 && (
              <g>
                <rect x={-132} y={14} width={264} height={110} fill="#3c5a78" />
                <polygon points="-95,62 95,62 72,96 -72,96" fill="#182738" stroke="#0b1521" strokeWidth={4} />
                <line x1={-60} y1={66} x2={-50} y2={92} stroke="#4c6985" strokeWidth={3} />
                <line x1={0} y1={66} x2={0} y2={92} stroke="#4c6985" strokeWidth={3} />
                <line x1={60} y1={66} x2={50} y2={92} stroke="#4c6985" strokeWidth={3} />
                <circle cx={28} cy={-10} r={54} fill="url(#amberGlow)" opacity={0.9} />
                <rect x={19} y={-22} width={18} height={26} rx={3} fill="#ffb84d" stroke="#241a12" strokeWidth={3} />
              </g>
            )}
            {i === 1 && (
              <g>
                <rect x={-72} y={-88} width={24} height={212} fill="url(#rustSteel)" />
                <circle cx={-60} cy={-60} r={22} fill="none" stroke="#7d6450" strokeWidth={6} />
                <path d="M-40,-60 L22,-66 L34,-54 M22,-66 L42,-74" fill="none" stroke="#9aa8b8" strokeWidth={5} />
                <line x1={38} y1={-65} x2={130} y2={-78} stroke="#d5e2f0" strokeWidth={3} strokeDasharray="8 10" opacity={0.65} />
                <circle cx={68} cy={-86} r={2.5} fill="#dfe7f2" /><circle cx={96} cy={-40} r={2} fill="#dfe7f2" />
              </g>
            )}
            {i === 2 && (
              <g>
                <rect x={-132} y={-20} width={264} height={144} fill="#89a6c2" />
                <circle cx={64} cy={-50} r={46} fill="url(#amberGlow)" opacity={0.85} />
                <rect x={57} y={-62} width={14} height={20} rx={3} fill="#ffb84d" />
                {[-82, -46, -12, 22].map((fx, k) => (
                  <ellipse key={k} cx={fx} cy={78 - k * 20} rx={15} ry={7} fill="#0a1728" opacity={0.9} />
                ))}
              </g>
            )}
            {i === 3 && (
              <g>
                <rect x={-106} y={-78} width={212} height={164} rx={4} fill="url(#parchment)" stroke="#3d2c1c" strokeWidth={5} />
                <line x1={0} y1={-78} x2={0} y2={86} stroke="#8a7a5c" strokeWidth={3} />
                <line x1={-90} y1={-46} x2={-14} y2={-46} stroke="#78684c" strokeWidth={4} />
                <line x1={-90} y1={-22} x2={-22} y2={-22} stroke="#78684c" strokeWidth={4} />
                <line x1={14} y1={-46} x2={90} y2={-46} stroke="#23374d" strokeWidth={4} />
                <line x1={14} y1={-22} x2={82} y2={-22} stroke="#23374d" strokeWidth={4} />
                <rect x={18} y={14} width={74} height={32} fill="none" stroke="#a33327" strokeWidth={4} />
                <text x={55} y={36} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} fill="#a33327">PAID</text>
              </g>
            )}
          </g>
          <circle cx={0} cy={-110} r={9} fill="#a33327" stroke="#42120e" strokeWidth={2} />
          <text x={0} y={170} textAnchor="middle" fontFamily="Georgia,serif" fontSize={32} letterSpacing={3} fill="#33261a">
            {c.label}
          </text>
        </g>
      ))}
      <g transform="translate(600 725)">
        <rect x={-340} y={-112} width={680} height={224} fill="url(#paper)" stroke="#2a2016" strokeWidth={4} />
        <text x={0} y={-62} textAnchor="middle" fontFamily="Georgia,serif" fontSize={32} fill="#33261a">
          GIDEON TRAFTON&apos;S RULES
        </text>
        <text x={-312} y={-8} fontFamily="Georgia,serif" fontSize={26} fill="#2f324a">1. Never answer the ferry bell</text>
        <text x={-312} y={36} fontFamily="Georgia,serif" fontSize={26} fill="#2f324a">2. Never step where lantern passed</text>
        <text x={-312} y={80} fontFamily="Georgia,serif" fontSize={26} fill="#2f324a">3. Never pay the fare in advance</text>
      </g>
      <g transform="translate(1335 725) rotate(-6)">
        <rect x={-310} y={-74} width={620} height={148} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={14} textAnchor="middle" fontFamily="Georgia,serif" fontSize={36} letterSpacing={2} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "CHARTER VACATED - CLOSED" : "DO NOT ANSWER THE BELL"}
        </text>
      </g>
      <Lantern x={240} y={880} s={1.0} frame={frame} />
      <Lantern x={1690} y={880} s={1.0} frame={frame} />
    </Base>
  );
};

const RiverbankScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="riverbank" fogOp={0.44} groundY={620}>
    <FrozenRiverSheet y={635} />
    {/* Distant western bell post silhouette across the ice */}
    <g transform="translate(1480 570)" opacity={0.85}>
      <rect x={-8} y={-90} width={16} height={120} fill="#0c1724" />
      <rect x={-40} y={-82} width={44} height={9} fill="#0c1724" />
      <circle cx={-32} cy={-60} r={10} fill="#3a3324" />
      <circle cx={-32} cy={-60} r={34 + Math.sin(frame * 0.12) * 10} fill="none" stroke="#d5e4f5" strokeWidth={2.5} opacity={0.35} />
    </g>
    {/* Steep east bank snow bluff + timber landing slip */}
    <polygon points="-220,540 520,645 360,1080 -220,1080" fill="#7c93ad" />
    <TimberSlip x={480} y={760} s={1.08} />
    <Lantern x={285} y={815} s={1.08} frame={frame} />
  </Base>
);

const FerryScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glideX = interpolate(frame, [0, Math.max(1, dur)], [1380, 1020], { extrapolateRight: "clamp" });
  const swayY = Math.sin(frame * 0.045) * 9;
  return (
    <Base frame={frame} dur={dur} kind="ferry" fogOp={0.46} groundY={620}>
      <FrozenRiverSheet y={625} />
      {/* Clear wind-swept black ice patch revealing the sunken 1958 cedar barge ribs */}
      <ellipse cx={640} cy={835} rx={390} ry={135} fill="url(#blackIce)" stroke="#8ca8c4" strokeWidth={4} opacity={0.94} />
      <g transform="translate(640 835) rotate(-8)" opacity={0.82}>
        <polygon points="-270,-52 250,-42 290,34 -240,56" fill="#121e2b" stroke="#2d4359" strokeWidth={6} />
        {[-200, -135, -70, -5, 60, 125, 190].map((rx, i) => (
          <line key={i} x1={rx} y1={-44} x2={rx + 14} y2={42} stroke="#3c2d21" strokeWidth={11} />
        ))}
        <line x1={-240} y1={0} x2={250} y2={-4} stroke="#2a2017" strokeWidth={14} />
        {/* Ice glaze streaks over the sunken hull */}
        <line x1={-260} y1={-16} x2={220} y2={22} stroke="#9ec0de" strokeWidth={5} opacity={0.35} />
        <line x1={-140} y1={-48} x2={160} y2={-28} stroke="#c8dff2" strokeWidth={4} opacity={0.3} />
      </g>
      {/* Timber landing edge in left foreground */}
      <TimberSlip x={170} y={840} s={0.95} />
      {/* Unattached amber oil lantern gliding 4 feet above solid ice at deck-rail height */}
      <ellipse cx={glideX} cy={695} rx={140} ry={28} fill="url(#amberGlow)" opacity={0.55 * pulse(frame, 2)} />
      <Lantern x={glideX} y={545 + swayY} s={0.86} frame={frame} />
    </Base>
  );
};

const CableScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const tremor = Math.sin(frame * 0.45) * 2.5;
  const rnd = mulberry32(404);
  const frostBits = Array.from({ length: 18 }, () => ({ x: 560 + rnd() * 240, y: 270 + rnd() * 260, v: 1.4 + rnd() * 1.6 }));
  return (
    <Base frame={frame} dur={dur} kind="cable" fogOp={0.42} moonX={1480}>
      <FrozenRiverSheet y={760} />
      {/* Granite bulkhead & tall rusted steel anchor stanchion */}
      <rect x={230} y={710} width={520} height={370} fill="url(#stoneTrim)" stroke="#1b242e" strokeWidth={8} />
      <rect x={445} y={205} width={66} height={540} fill="url(#rustSteel)" stroke="#14100e" strokeWidth={7} />
      <polygon points="445,740 511,740 610,740 511,520" fill="url(#rustSteel)" stroke="#14100e" strokeWidth={6} />
      {/* Empty iron pulley wheel shivering on its pin */}
      <g transform={`translate(548 ${272 + tremor})`}>
        <circle cx={0} cy={0} r={58} fill="#261f1a" stroke="#664f3e" strokeWidth={12} />
        <circle cx={0} cy={0} r={16} fill="#8a6c54" />
        <line x1={-50} y1={0} x2={50} y2={0} stroke="#4f3e32" strokeWidth={8} />
        <line x1={0} y1={-50} x2={0} y2={50} stroke="#4f3e32" strokeWidth={8} />
      </g>
      {/* Frayed 3-foot severed cable stub coated in frost */}
      <path d="M598,272 Q665,282 725,318" fill="none" stroke="#7d8a96" strokeWidth={11} strokeLinecap="round" />
      <path d="M725,318 L764,302 M725,318 L772,324 M725,318 L758,342" fill="none" stroke="#c8d8e8" strokeWidth={4} strokeLinecap="round" />
      {/* Faint shimmering tension arcs in the empty starry night where the unseen rope groans */}
      <path d={`M610,262 Q1260,${210 + tremor * 3} 1960,285`} fill="none" stroke="#d5e6f7" strokeWidth={3} strokeDasharray="16 20" opacity={0.34} />
      <path d={`M610,276 Q1260,${226 + tremor * 3} 1960,298`} fill="none" stroke="#ffb84d" strokeWidth={2} strokeDasharray="10 26" opacity={0.22} />
      {/* Frost crystals shaking loose from the empty pulley */}
      {frostBits.map((b, i) => {
        const fy = 285 + ((b.y + frame * b.v * 2.2) % 380);
        return <circle key={i} cx={b.x + Math.sin(frame * 0.08 + i) * 6} cy={fy} r={2.5} fill="#e6f0fa" opacity={0.75} />;
      })}
      <Lantern x={320} y={845} s={1.08} frame={frame} />
    </Base>
  );
};

const IceScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const prints = [
    { x: 1120, y: 655, s: 0.45, rot: -18 },
    { x: 1055, y: 685, s: 0.54, rot: -14 },
    { x: 990, y: 722, s: 0.64, rot: -16 },
    { x: 915, y: 764, s: 0.76, rot: -12 },
    { x: 830, y: 814, s: 0.9, rot: -15 },
    { x: 735, y: 874, s: 1.06, rot: -11 },
    { x: 635, y: 942, s: 1.24, rot: -13 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="ice" fogOp={0.5} groundY={600}>
      <FrozenRiverSheet y={610} />
      {/* Orange pool cast by hovering lantern with NO hull beneath it */}
      <ellipse cx={1230} cy={635} rx={210} ry={44} fill="url(#amberGlow)" opacity={0.72 * pulse(frame, 4)} />
      <Lantern x={1230} y={488 + Math.sin(frame * 0.05) * 6} s={0.92} frame={frame} />
      {/* Straight line of dark steaming wet bootprints thawing across solid snow-dusted ice */}
      {prints.map((p, i) => (
        <WetFootprint key={i} x={p.x} y={p.y} s={p.s} rot={p.rot} frame={frame} phase={i * 1.1} />
      ))}
      {/* Dry granite landing sill on lower left where Owen steps back */}
      <polygon points="-220,780 420,835 330,1080 -220,1080" fill="url(#stoneTrim)" stroke="#1a2430" strokeWidth={8} />
      <polygon points="-220,770 425,826 420,842 -220,792" fill="#d3e0ed" opacity={0.8} />
      <Lantern x={215} y={890} s={1.0} frame={frame} />
    </Base>
  );
};

const FerrymanHouseScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ferrymanhouse" fogOp={0.38}>
    {/* Weathered cedar shanty interior wall & roof rafters */}
    <rect x={140} y={110} width={1640} height={860} fill="#1b140f" stroke="#0c0907" strokeWidth={12} />
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={140} y1={170 + i * 70} x2={1780} y2={170 + i * 70} stroke="#2b2018" strokeWidth={5} />
    ))}
    {/* Frosted window showing moonlit pines outside */}
    <rect x={260} y={220} width={340} height={290} fill="#142942" stroke="#2e2016" strokeWidth={14} />
    <line x1={430} y1={220} x2={430} y2={510} stroke="#2e2016" strokeWidth={10} />
    <line x1={260} y1={365} x2={600} y2={365} stroke="#2e2016" strokeWidth={10} />
    {/* Dead cast-iron potbelly stove */}
    <g transform="translate(460 720)">
      <rect x={-18} y={-480} width={36} height={310} fill="#181c24" />
      <ellipse cx={0} cy={-65} rx={105} ry={120} fill="#1b2029" stroke="#0b0e14" strokeWidth={8} />
      <rect x={-112} y={55} width={224} height={28} rx={8} fill="#12161d" />
      <rect x={-48} y={-95} width={96} height={70} rx={6} fill="#11141a" stroke="#3c4654" strokeWidth={4} />
    </g>
    {/* Coiled hemp hauling rope hung on cedar pegs + shelf of dry brass oil lamps */}
    <g transform="translate(960 320)">
      <rect x={-210} y={-105} width={420} height={20} fill="#362519" />
      {[-130, 0, 130].map((lx, i) => (
        <g key={i} transform={`translate(${lx} -145)`}>
          <rect x={-22} y={-18} width={44} height={46} rx={6} fill="#7d6435" stroke="#241a10" strokeWidth={4} />
          <rect x={-28} y={28} width={56} height={12} rx={3} fill="#3a2914" />
        </g>
      ))}
      {[0, 1, 2, 3, 4].map((r) => (
        <ellipse key={r} cx={0} cy={130} rx={110 - r * 14} ry={145 - r * 18} fill="none" stroke={r % 2 === 0 ? "#8d7550" : "#6c583a"} strokeWidth={15} />
      ))}
    </g>
    {/* Notched cedar fare post inside the doorway with frost-cleared coin hollow */}
    <g transform="translate(1430 690)">
      <rect x={-78} y={-230} width={156} height={510} rx={10} fill="url(#cedarWood)" stroke="#0e0a06" strokeWidth={8} />
      <ellipse cx={0} cy={-224} rx={72} ry={24} fill="#463223" stroke="#18100a" strokeWidth={5} />
      {/* Frost rim around the post top, with the shallow coin hollow brushed dark and waiting */}
      <ellipse cx={0} cy={-224} rx={66} ry={20} fill="none" stroke="#c8d9eb" strokeWidth={8} opacity={0.75} />
      <ellipse cx={0} cy={-224} rx={34} ry={11} fill="#120c08" stroke="#6b5038" strokeWidth={3} />
      <circle cx={0} cy={-224} r={75} fill="url(#amberGlow)" opacity={0.45 * pulse(frame, 6)} />
      <text x={0} y={-110} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={3} fill="#d9cbb0">FARE POST</text>
      <text x={0} y={-76} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} fill="#a8987d">NO ADVANCE COIN</text>
    </g>
    <Lantern x={840} y={845} s={1.02} frame={frame} />
  </Base>
);

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.35}>
    {/* Slanted oak desk */}
    <polygon points="80,960 1840,960 1720,340 200,340" fill="#2a1d13" stroke="#110b06" strokeWidth={10} />
    {/* Open leather-bound crossing ledger */}
    <g transform="translate(960 565) rotate(-1.5)">
      <rect x={-620} y={-330} width={1240} height={630} rx={14} fill="#361f16" stroke="#140b07" strokeWidth={10} />
      <rect x={-590} y={-305} width={580} height={580} fill="url(#parchment)" />
      <rect x={10} y={-305} width={580} height={580} fill="url(#paper)" />
      <line x1={0} y1={-305} x2={0} y2={275} stroke="#5e4c36" strokeWidth={9} />
      {/* Left page: Jan 2, 1958 final entries */}
      <text x={-300} y={-248} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2} fill="#3b2c1d">
        HARROW BEND CROSSING
      </text>
      <line x1={-555} y1={-226} x2={-45} y2={-226} stroke="#8a7a5c" strokeWidth={3} />
      {[
        "JAN 2, 1958 - C. BEAUDOIN",
        "JAN 2, 1958 - R. THIBAULT",
        "JAN 2, 1958 - M. GAGNON",
        "JAN 2, 1958 - MAIL CARRIER",
        "CABLE CUT - G. TRAFTON",
      ].map((line, i) => (
        <g key={i}>
          <line x1={-555} y1={-152 + i * 74} x2={-45} y2={-152 + i * 74} stroke="#bba987" strokeWidth={2} />
          <text x={-545} y={-166 + i * 74} fontFamily="Georgia,serif" fontSize={26} fill="#5e4e3a">{line}</text>
        </g>
      ))}
      {/* Right page: Wet fresh 2027 entry for Owen Prescott */}
      <text x={300} y={-248} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2} fill="#25364a">
        PASSENGER ROLL - ROUTE 4
      </text>
      <line x1={45} y1={-226} x2={555} y2={-226} stroke="#8a7a5c" strokeWidth={3} />
      <line x1={45} y1={-148} x2={555} y2={-148} stroke="#bba987" strokeWidth={2} />
      <text x={55} y={-164} fontFamily="Georgia,serif" fontSize={28} fill="#172b42">DATE: JAN 2, 2027</text>
      <line x1={45} y1={-66} x2={555} y2={-66} stroke="#bba987" strokeWidth={2} />
      <text x={55} y={-82} fontFamily="Georgia,serif" fontSize={34} fontWeight="bold" fill="#0e1f33">OWEN PRESCOTT</text>
      <line x1={45} y1={16} x2={555} y2={16} stroke="#bba987" strokeWidth={2} />
      <text x={55} y={0} fontFamily="Georgia,serif" fontSize={25} fill="#2e4661">GRANT VOUCHER: TWO DOLLARS</text>
      {/* Damp river-water blotch + PAID stamp */}
      <ellipse cx={335} cy={135} rx={155} ry={76} fill="#2e4c6b" opacity={0.22} filter="url(#blur6)" />
      <g transform="translate(335 135) rotate(-7)">
        <rect x={-165} y={-52} width={330} height={104} fill="none" stroke="#1e4263" strokeWidth={7} />
        <text x={0} y={14} textAnchor="middle" fontFamily="Georgia,serif" fontSize={44} letterSpacing={5} fill="#1e4263">
          FARE PAID
        </text>
      </g>
    </g>
    <Lantern x={275} y={850} s={1.06} frame={frame} />
  </Base>
);

const CrossingScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="crossing" fogOp={0.48} groundY={620}>
    <FrozenRiverSheet y={625} />
    {/* East timber ramp ascending toward shanty porch */}
    <TimberSlip x={980} y={760} s={1.25} />
    {/* Hovering amber lantern arrived directly at the head of the east ramp */}
    <ellipse cx={1060} cy={690} rx={210} ry={48} fill="url(#amberGlow)" opacity={0.78 * pulse(frame, 3)} />
    <Lantern x={1060} y={530 + Math.sin(frame * 0.06) * 7} s={1.05} frame={frame} />
    {/* Wet footprints climbing the snow-dusted timber planks toward the shanty threshold */}
    {[
      { x: 1030, y: 695, s: 0.65 },
      { x: 985, y: 745, s: 0.78 },
      { x: 940, y: 805, s: 0.92 },
      { x: 890, y: 872, s: 1.08 },
    ].map((fp, i) => (
      <WetFootprint key={i} x={fp.x} y={fp.y} s={fp.s} rot={-32} frame={frame} phase={i * 1.4} />
    ))}
    {/* Frost-framed shanty window border framing the viewer's perspective */}
    <rect x={-40} y={-40} width={280} height={1160} fill="#140e0a" />
    <rect x={1680} y={-40} width={280} height={1160} fill="#140e0a" />
    <rect x={-40} y={-40} width={2000} height={170} fill="#140e0a" />
    <rect x={-40} y={940} width={2000} height={180} fill="#140e0a" />
    <line x1={960} y1={130} x2={960} y2={940} stroke="#1d140e" strokeWidth={18} />
    <line x1={240} y1={520} x2={1680} y2={520} stroke="#1d140e" strokeWidth={18} />
  </Base>
);

const BellScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const ringR = 95 + ((frame * 2.4) % 160);
  const ringOp = 1 - ((frame * 2.4) % 160) / 160;
  return (
    <Base frame={frame} dur={dur} kind="bell" fogOp={0.44} groundY={640}>
      <FrozenRiverSheet y={655} />
      {/* Dry stone bulkhead in foreground right */}
      <rect x={760} y={760} width={1180} height={340} fill="url(#stoneTrim)" stroke="#1b242e" strokeWidth={8} />
      {/* Hovering amber lantern nearby at the ramp */}
      <Lantern x={440} y={565 + Math.sin(frame * 0.05) * 8} s={0.95} frame={frame} />
      {/* Concentric acoustic ripples from the self-ringing brass bell */}
      <circle cx={930} cy={415} r={ringR} fill="none" stroke="#f2d68a" strokeWidth={4} opacity={ringOp * 0.55} />
      <circle cx={930} cy={415} r={ringR * 0.65} fill="none" stroke="#dce8f5" strokeWidth={3} opacity={ringOp * 0.4} />
      {/* Hero landing bell + riveted bronze 1894 charter plaque */}
      <LandingBellUnit x={1095} y={525} s={1.45} frame={frame} swing={15} />
      {/* Owen's flashlight/lantern beam illuminating the charter plaque from dry stone */}
      <circle cx={1095} cy={695} r={195} fill="url(#amberGlow)" opacity={0.42 * pulse(frame, 8)} />
    </Base>
  );
};

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const retreatT = clamp01(frame / Math.max(1, dur));
  const lanternX = 580 - retreatT * 310;
  const lanternS = 0.78 - retreatT * 0.44;
  const lanternDim = Math.max(0.15, 1 - retreatT * 0.85);
  return (
    <Base frame={frame} dur={dur} kind="certificate" dawn fogOp={0.3} groundY={620}>
      <FrozenRiverSheet y={630} dawn />
      {/* Retreating amber lantern drifting back across solid ice toward western pines */}
      <Lantern x={lanternX} y={540} s={lanternS} frame={frame} dim={lanternDim} />
      {/* Dry stone bulkhead holding the open survey folio + Certificate of Charter Vacation */}
      <polygon points="620,1080 1980,1080 1980,720 740,720" fill="url(#stoneTrim)" stroke="#23303d" strokeWidth={8} />
      <g transform="translate(1240 545) rotate(1.5)">
        <rect x={-420} y={-295} width={840} height={590} rx={12} fill="#212a36" stroke="#0d121a" strokeWidth={10} />
        <rect x={-388} y={-268} width={776} height={536} rx={4} fill="url(#parchment)" />
        <rect x={-368} y={-248} width={736} height={496} fill="none" stroke="#7d6c4d" strokeWidth={3} />
        <text x={0} y={-196} textAnchor="middle" fontFamily="Georgia,serif" fontSize={32} letterSpacing={3} fill="#2a2016">
          CERTIFICATE OF CHARTER VACATION
        </text>
        <line x1={-330} y1={-172} x2={330} y2={-172} stroke="#8a7a5c" strokeWidth={3} />
        <text x={-322} y={-120} fontFamily="Georgia,serif" fontSize={26} fill="#2e394a">ALDER COUNTY PUBLIC ROPE CROSSING</text>
        <text x={-322} y={-72} fontFamily="Georgia,serif" fontSize={26} fill="#2e394a">SITE: HARROW BEND — ROUTE FOUR</text>
        <text x={-322} y={-24} fontFamily="Georgia,serif" fontSize={26} fill="#2e394a">STATUS: CLOSED TIMBERLAND / NO PASSAGE</text>
        <text x={-322} y={24} fontFamily="Georgia,serif" fontSize={26} fill="#2e394a">VOUCHER: VOIDED BY COUNTY SURVEYOR</text>
        <line x1={-322} y1={110} x2={40} y2={110} stroke="#5a4c3a" strokeWidth={3} />
        <text x={-312} y={96} fontFamily="Georgia,serif" fontSize={30} fontStyle="italic" fill="#182b40">Owen Prescott, PE</text>
        <text x={-312} y={142} fontFamily="Georgia,serif" fontSize={20} fill="#5a4c3a">ALDER COUNTY BRIDGE &amp; SHORE SURVEYOR</text>
        {/* Raised brass county embossing seal */}
        <g transform="translate(225 130)">
          <circle cx={0} cy={0} r={74} fill="url(#brassMetal)" stroke="#614316" strokeWidth={5} />
          <circle cx={0} cy={0} r={58} fill="none" stroke="#fff0c4" strokeWidth={3} strokeDasharray="6 4" />
          <text x={0} y={-8} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} fontWeight="bold" fill="#3a270b">ALDER CO.</text>
          <text x={0} y={16} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} fontWeight="bold" fill="#3a270b">SEAL</text>
        </g>
        {/* Green VACATED stamp */}
        <g transform="translate(-85 190) rotate(-6)">
          <rect x={-165} y={-34} width={330} height={68} fill="none" stroke="#3d6b35" strokeWidth={6} />
          <text x={0} y={12} textAnchor="middle" fontFamily="Georgia,serif" fontSize={34} letterSpacing={4} fill="#3d6b35">
            VACATED
          </text>
        </g>
      </g>
    </Base>
  );
};

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "riverbank": return <RiverbankScene frame={frame} dur={dur} />;
      case "ferry": return <FerryScene frame={frame} dur={dur} />;
      case "cable": return <CableScene frame={frame} dur={dur} />;
      case "ice": return <IceScene frame={frame} dur={dur} />;
      case "ferrymanhouse": return <FerrymanHouseScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "crossing": return <CrossingScene frame={frame} dur={dur} />;
      case "bell": return <BellScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <RiverbankScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-ferry.webp")} style={{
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
