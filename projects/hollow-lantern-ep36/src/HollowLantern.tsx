import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep36 — The Winter Creamery on Alder Creek Where the Churns Turn in the Dark.
// Night File 2.5D layered parallax fog/forest + weathered clapboard winter creamery on frozen Alder Creek, Tamarack County, Vermont.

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
  creamery: [-24, 22, 12, -12, 1.01, 1.1],
  creek: [26, -24, -10, 12, 1.01, 1.095],
  churns: [-20, 22, -12, 10, 1.02, 1.11],
  frosthands: [22, -22, 10, -10, 1.01, 1.095],
  cans: [-18, 18, -8, 10, 1.01, 1.085],
  ledger: [18, -18, 12, -10, 1.01, 1.09],
  belts: [-22, 22, 18, -16, 1.02, 1.11],
  window: [16, -18, -14, 14, 1.02, 1.11],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.creamery;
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
      <stop offset="0%" stopColor="#f7f4ea" stopOpacity="0.78" /><stop offset="55%" stopColor="#bdd7ec" stopOpacity="0.28" /><stop offset="100%" stopColor="#7eb8e8" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="clapboardSiding" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#26211c" /><stop offset="50%" stopColor="#3c342c" /><stop offset="100%" stopColor="#1b1713" />
    </linearGradient>
    <linearGradient id="oakTimber" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#312317" /><stop offset="50%" stopColor="#593f29" /><stop offset="100%" stopColor="#23180f" />
    </linearGradient>
    <linearGradient id="oakBarrel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#694b31" /><stop offset="46%" stopColor="#4d3520" /><stop offset="100%" stopColor="#26190e" />
    </linearGradient>
    <linearGradient id="timberPlank" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4f3724" /><stop offset="52%" stopColor="#362417" /><stop offset="100%" stopColor="#1c120b" />
    </linearGradient>
    <linearGradient id="graniteStone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#434d59" /><stop offset="50%" stopColor="#2c3540" /><stop offset="100%" stopColor="#181f28" />
    </linearGradient>
    <linearGradient id="creekIce" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#182a40" /><stop offset="48%" stopColor="#26405c" /><stop offset="100%" stopColor="#0f1d2e" />
    </linearGradient>
    <linearGradient id="frostedPane" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#cfe3f4" stopOpacity="0.62" /><stop offset="50%" stopColor="#f2f6fa" stopOpacity="0.38" /><stop offset="100%" stopColor="#86accb" stopOpacity="0.64" />
    </linearGradient>
    <linearGradient id="warmAmberPane" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffd796" stopOpacity="0.84" /><stop offset="55%" stopColor="#ffb84d" stopOpacity="0.64" /><stop offset="100%" stopColor="#9c5c20" stopOpacity="0.72" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f0cb75" /><stop offset="48%" stopColor="#c4933b" /><stop offset="100%" stopColor="#6e4d18" />
    </linearGradient>
    <linearGradient id="tinCanPolished" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#7a8896" /><stop offset="35%" stopColor="#dbe5ee" /><stop offset="68%" stopColor="#a7b6c4" /><stop offset="100%" stopColor="#505d6b" />
    </linearGradient>
    <linearGradient id="tinCanRusted" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#3f3b38" /><stop offset="40%" stopColor="#66584d" /><stop offset="72%" stopColor="#4f3e34" /><stop offset="100%" stopColor="#2b2623" />
    </linearGradient>
    <linearGradient id="copperMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#df9166" /><stop offset="50%" stopColor="#a85c38" /><stop offset="100%" stopColor="#592e1b" />
    </linearGradient>
    <linearGradient id="ironMetal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1c222b" /><stop offset="48%" stopColor="#3c4654" /><stop offset="100%" stopColor="#161b22" />
    </linearGradient>
    <linearGradient id="leatherBelt" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#3d2415" /><stop offset="50%" stopColor="#663e24" /><stop offset="100%" stopColor="#26150b" />
    </linearGradient>
    <linearGradient id="leatherFolio" x1="0" y1="0" x2="1" y2="1">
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 36, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(91);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 136 }) => {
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
  const rnd = mulberry32(202736);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={57} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={109} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep36 Alder Creek Winter Creamery Components ----------

const FrostHandprint: React.FC<{ x: number; y: number; scale?: number; rot?: number; flip?: boolean; op?: number }> =
  ({ x, y, scale = 1, rot = 0, flip = false, op = 0.88 }) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -scale : scale} ${scale})`} opacity={op}>
      {/* Soft cream-white frost halo around pressed hand */}
      <circle cx={0} cy={-4} r={66} fill="url(#frostGlow)" opacity={0.72} filter="url(#blur6)" />
      {/* Open palm pad */}
      <path d="M-24,42 C-34,26 -35,-4 -24,-18 C-14,-28 16,-28 26,-16 C36,-2 33,26 22,42 C10,54 -12,54 -24,42 Z" fill="#f9f5e8" opacity={0.9} />
      {/* Thumb */}
      <path d="M-26,18 C-44,8 -54,-6 -48,-16 C-42,-24 -30,-16 -20,0 Z" fill="#f9f5e8" opacity={0.88} />
      {/* Index finger */}
      <rect x={-26} y={-76} width={12} height={60} rx={6} transform="rotate(-11 -20 -46)" fill="#fbf8ee" opacity={0.9} />
      {/* Middle finger */}
      <rect x={-8} y={-86} width={12} height={68} rx={6} transform="rotate(-2 -2 -52)" fill="#fbf8ee" opacity={0.92} />
      {/* Ring finger */}
      <rect x={10} y={-80} width={12} height={64} rx={6} transform="rotate(7 16 -48)" fill="#fbf8ee" opacity={0.9} />
      {/* Little finger */}
      <rect x={26} y={-64} width={11} height={50} rx={5.5} transform="rotate(16 31 -39)" fill="#fbf8ee" opacity={0.86} />
      {/* Subtle frost rime outline */}
      <circle cx={0} cy={12} r={24} fill="#ffffff" opacity={0.28} filter="url(#blur6)" />
    </g>
  );

const OakBarrelChurn: React.FC<{ x: number; y: number; scale?: number; frame: number; speed?: number; active?: boolean }> =
  ({ x, y, scale = 1, frame, speed = 1.1, active = true }) => {
    const angle = active ? (frame * speed) % 360 : 28;
    const rad = (angle * Math.PI) / 180;
    const crankX = Math.cos(rad) * 58;
    const crankY = Math.sin(rad) * 58;
    const staveShift = active ? ((frame * speed * 0.45) % 24) - 12 : 0;
    return (
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        {/* Heavy timber A-frame churn cradle */}
        <polygon points="-115,126 -72,-28 -44,-28 -82,126" fill="url(#oakTimber)" stroke="#120b07" strokeWidth={6} />
        <polygon points="115,126 72,-28 44,-28 82,126" fill="url(#oakTimber)" stroke="#120b07" strokeWidth={6} />
        <rect x={-122} y={114} width={244} height={24} rx={4} fill="url(#timberPlank)" stroke="#100a06" strokeWidth={5} />
        <rect x={-84} y={54} width={168} height={18} rx={3} fill="#3a2719" stroke="#100a06" strokeWidth={4} />
        {/* Iron cradle bearings */}
        <rect x={-82} y={-36} width={28} height={36} rx={4} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
        <rect x={54} y={-36} width={28} height={36} rx={4} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
        {/* Horizontal oak barrel drum */}
        <rect x={-74} y={-88} width={148} height={144} rx={24} fill="url(#oakBarrel)" stroke="#120b07" strokeWidth={7} />
        {/* Moving stave seams suggesting slow drum rotation */}
        {[-44, -18, 8, 34].map((sy, i) => (
          <line key={i} x1={-70} y1={sy + staveShift * 0.6} x2={70} y2={sy + staveShift * 0.6} stroke="#1f140c" strokeWidth={3.5} opacity={0.78} />
        ))}
        {/* Iron barrel hoops */}
        <rect x={-56} y={-90} width={14} height={148} fill="url(#ironMetal)" stroke="#0b0e13" strokeWidth={3} />
        <rect x={42} y={-90} width={14} height={148} fill="url(#ironMetal)" stroke="#0b0e13" strokeWidth={3} />
        {/* Latched oak lid & silver frost rime collar */}
        <rect x={-32} y={-98} width={64} height={22} rx={5} fill="#5c4028" stroke="#140d07" strokeWidth={4} />
        <rect x={-36} y={-99} width={72} height={8} rx={4} fill="#eaf3fa" opacity={0.86} />
        <rect x={-10} y={-104} width={20} height={14} rx={2} fill="url(#brassMetal)" stroke="#241807" strokeWidth={2.5} />
        {/* Frost rim along lower drum edge */}
        <ellipse cx={0} cy={-86} rx={58} ry={8} fill="#e8f2fa" opacity={0.55} />
        {/* Rotating iron paddle axle & exterior crank arm */}
        <circle cx={78} cy={-18} r={16} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
        <line x1={78} y1={-18} x2={78 + crankX} y2={-18 + crankY} stroke="url(#ironMetal)" strokeWidth={11} strokeLinecap="round" />
        <circle cx={78 + crankX} cy={-18 + crankY} r={11} fill="url(#oakTimber)" stroke="#120b07" strokeWidth={4} />
      </g>
    );
  };

const FrostedSixPaneWindow: React.FC<{ x: number; y: number; w?: number; h?: number; lit?: boolean; intensity?: number; frame: number; hands?: boolean }> =
  ({ x, y, w = 112, h = 136, lit = true, intensity = 1, frame, hands = false }) => {
    const glow = flicker(frame, x * 0.03) * intensity;
    return (
      <g transform={`translate(${x} ${y})`}>
        {lit && <ellipse cx={0} cy={0} rx={w * 1.35} ry={h * 1.15} fill="url(#amberGlow)" opacity={0.55 * glow} />}
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#141e2b" stroke="#120c08" strokeWidth={7} />
        {lit ? (
          <rect x={-w / 2 + 5} y={-h / 2 + 5} width={w - 10} height={h - 10} fill="url(#warmAmberPane)" opacity={0.92 * glow} />
        ) : (
          <rect x={-w / 2 + 5} y={-h / 2 + 5} width={w - 10} height={h - 10} fill="#1c2a3a" />
        )}
        <rect x={-w / 2 + 5} y={-h / 2 + 5} width={w - 10} height={h - 10} fill="url(#frostedPane)" opacity={lit ? 0.46 : 0.3} />
        {hands && lit && (
          <g opacity={0.78}>
            <FrostHandprint x={-w * 0.22} y={-h * 0.04} scale={0.22} rot={-8} />
            <FrostHandprint x={w * 0.22} y={h * 0.08} scale={0.22} rot={9} flip />
          </g>
        )}
        <line x1={0} y1={-h / 2} x2={0} y2={h / 2} stroke="#1a120c" strokeWidth={6} />
        <line x1={-w / 2} y1={-h / 6} x2={w / 2} y2={-h / 6} stroke="#1a120c" strokeWidth={5} />
        <line x1={-w / 2} y1={h / 6} x2={w / 2} y2={h / 6} stroke="#1a120c" strokeWidth={5} />
        <rect x={-w / 2 - 10} y={h / 2 - 2} width={w + 20} height={14} rx={2} fill="#cddbe8" stroke="#18202b" strokeWidth={3} />
      </g>
    );
  };

const CreameryBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; sealed?: boolean; hands?: boolean }> =
  ({ x, y, s, frame, lit = true, sealed = false, hands = true }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Granite creekside pilings & stonework foundation */}
      <rect x={-385} y={138} width={770} height={74} fill="url(#graniteStone)" stroke="#0e141c" strokeWidth={7} />
      {[-345, -210, -70, 70, 210, 320].map((px, i) => (
        <rect key={i} x={px} y={150} width={54} height={68} rx={4} fill="#303b48" stroke="#111720" strokeWidth={4} />
      ))}
      {/* Rear lean-to engine shed (cold, beltless, stripped of engine) */}
      <g transform="translate(365 25)">
        <polygon points="0,-60 150,-18 150,120 0,120" fill="#231c17" stroke="#0f0b08" strokeWidth={7} />
        <polygon points="-8,-68 162,-20 156,-6 -14,-54" fill="#cddbea" opacity={0.9} />
        <rect x={44} y={8} width={58} height={106} fill="#141920" stroke="#0c0f14" strokeWidth={5} />
        {/* Snapped exterior wall pulley stub */}
        <circle cx={116} cy={46} r={14} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
      </g>
      {/* Main weathered clapboard creamery hall */}
      <rect x={-375} y={-165} width={750} height={306} fill="url(#clapboardSiding)" stroke="#100c09" strokeWidth={9} />
      {Array.from({ length: 13 }).map((_, i) => (
        <line key={i} x1={-370} y1={-144 + i * 23} x2={370} y2={-144 + i * 23} stroke="#1a1410" strokeWidth={3} opacity={0.72} />
      ))}
      {/* Steep snow-laden gable roof with ridge cupola */}
      <polygon points="-435,-160 0,-365 435,-160" fill="#1b1815" stroke="#0d0b09" strokeWidth={9} />
      <polygon points="-448,-166 0,-380 448,-166 420,-144 0,-344 -420,-144" fill="#d0deec" opacity={0.94} />
      {/* Cold brick flue (no smoke) */}
      <rect x={220} y={-392} width={50} height={135} fill="#4a2e28" stroke="#140c0a" strokeWidth={6} />
      <rect x={211} y={-402} width={68} height={16} rx={2} fill="#5e3c34" stroke="#140c0a" strokeWidth={4} />
      {/* Timber dairy roof cupola */}
      <g transform="translate(0 -346)">
        <rect x={-48} y={-46} width={96} height={64} rx={4} fill="url(#oakTimber)" stroke="#120c08" strokeWidth={6} />
        <polygon points="-62,-46 0,-80 62,-46" fill="#cddbea" stroke="#141a22" strokeWidth={5} />
        {[-28, -14, 0].map((ly, j) => (
          <line key={j} x1={-32} y1={ly} x2={32} y2={ly} stroke={lit ? "#ffb84d" : "#0e1217"} strokeWidth={4} opacity={lit ? 0.58 : 0.85} />
        ))}
      </g>
      {/* Faded painted timber frieze board */}
      <rect x={-210} y={-148} width={420} height={36} fill="#1f1914" stroke="#110d0a" strokeWidth={3} />
      <text x={0} y={-123} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={3} fill="#c4bba6" opacity={0.78}>ALDER CREEK CREAMERY</text>
      {/* Three frosted six-pane creamery windows */}
      <FrostedSixPaneWindow x={-235} y={-24} w={118} h={140} lit={lit} frame={frame} hands={hands} />
      <FrostedSixPaneWindow x={45} y={-24} w={118} h={140} lit={lit} frame={frame} hands={hands} />
      <FrostedSixPaneWindow x={245} y={-24} w={118} h={140} lit={lit} frame={frame} hands={hands} />
      {/* Double receiving door on loading dock + exterior iron route-dispatch box */}
      <g transform="translate(-96 20)">
        <rect x={-54} y={-68} width={108} height={188} fill="url(#oakTimber)" stroke="#120c08" strokeWidth={7} />
        <line x1={0} y1={-68} x2={0} y2={120} stroke="#140d08" strokeWidth={5} />
        <rect x={-42} y={14} width={84} height={12} rx={2} fill="url(#ironMetal)" />
        <g transform="translate(68 -14)">
          <rect x={-18} y={-24} width={36} height={48} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
          <rect x={-11} y={-16} width={22} height={32} fill={sealed ? "#e8dfc8" : "#2b3847"} />
          {sealed && <circle cx={0} cy={6} r={6} fill="#2f6630" />}
        </g>
      </g>
      {/* Raised timber loading dock & empty wooden milk-can drying rack on far left */}
      <rect x={-412} y={118} width={814} height={26} fill="url(#timberPlank)" stroke="#120b07" strokeWidth={6} />
      <g transform="translate(-340 72)">
        <rect x={-66} y={-16} width={132} height={10} fill="#4a3423" stroke="#110c08" strokeWidth={3} />
        <rect x={-66} y={16} width={132} height={10} fill="#4a3423" stroke="#110c08" strokeWidth={3} />
        <rect x={-56} y={-26} width={12} height={72} fill="#362518" stroke="#110c08" strokeWidth={3} />
        <rect x={44} y={-26} width={12} height={72} fill="#362518" stroke="#110c08" strokeWidth={3} />
      </g>
      {/* Loading dock ramp steps */}
      <rect x={-165} y={144} width={136} height={20} fill="#402d1e" stroke="#110c08" strokeWidth={4} />
      <rect x={-180} y={164} width={164} height={22} fill="#362518" stroke="#110c08" strokeWidth={4} />
    </g>
  );

const DocumentCard: React.FC<{ x: number; y: number; s: number; rot?: number; title: string; lines: string[]; stamp: string; stampColor?: string }> =
  ({ x, y, s, rot = 0, title, lines, stamp, stampColor = "#a33327" }) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-330} y={-230} width={660} height={460} rx={10} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-166} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={2} fill="#33261a">{title}</text>
      <line x1={-290} y1={-138} x2={290} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
      {lines.map((l, i) => (
        <g key={i}>
          <line x1={-290} y1={-82 + i * 62} x2={290} y2={-82 + i * 62} stroke="#b3a37f" strokeWidth={2} />
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 10 148)">
        <rect x={-265} y={108} width={550} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={10} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep36 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "CREAMERY", fs: 23, ls: 1.6 },
    { x: 775, y: 308, r: 2, label: "CHURNS", fs: 25, ls: 2.0 },
    { x: 1145, y: 335, r: -2, label: "HANDPRINTS", fs: 21, ls: 1.4 },
    { x: 1515, y: 308, r: 2.5, label: "LEDGER", fs: 25, ls: 2.0 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={46} letterSpacing={3.5} fill="#e8dfc8">CASE FILE - CHURNS TURN IN DARK</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g transform="translate(0 40) scale(0.24)">
                <CreameryBuilding x={0} y={0} s={1} frame={frame} lit hands />
              </g>
            )}
            {i === 1 && (
              <g>
                <ellipse cx={0} cy={-10} rx={115} ry={95} fill="url(#amberGlow)" opacity={0.42} />
                <OakBarrelChurn x={-8} y={24} scale={0.76} frame={frame} speed={1.1} active />
              </g>
            )}
            {i === 2 && (
              <g>
                <rect x={-112} y={-92} width={224} height={192} fill="url(#warmAmberPane)" stroke="#1b130d" strokeWidth={8} />
                <rect x={-108} y={-88} width={216} height={184} fill="url(#frostedPane)" opacity={0.44} />
                <FrostHandprint x={-48} y={6} scale={0.62} rot={-10} op={0.92} />
                <FrostHandprint x={48} y={-4} scale={0.62} rot={12} flip op={0.92} />
                <line x1={0} y1={-92} x2={0} y2={100} stroke="#1a120c" strokeWidth={5} />
              </g>
            )}
            {i === 3 && (
              <g transform="translate(0 4) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="ALDER LEDGER" lines={["1894 ROUTE OPEN", "JAN 14, 1986 BLANK", "SHIFT UNCLOSED"]} stamp="DO NOT COUNT" />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={c.fs} letterSpacing={c.ls} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={29} letterSpacing={1.5} fill="#33261a">CLARA PRENTISS&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={21.5} fill="#2d334c">1. Never count the turning churns aloud</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={21.5} fill="#2d334c">2. Never taste anything left in a sealed can</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={21.5} fill="#2d334c">3. Never stop a churn with your bare hand</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={29} letterSpacing={1.2} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "ROUTE DECOMMISSIONED" : "DO NOT COUNT THE CHURNS"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const CreameryScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="creamery" fogOp={0.46} moonX={1580}>
    {/* Frozen Alder Creek bend at lower right */}
    <path d="M980,825 Q1380,810 2120,860 L2120,1140 L840,1140 Z" fill="url(#creekIce)" opacity={0.9} />
    <ellipse cx={1420} cy={900} rx={340} ry={44} fill="url(#amberGlow)" opacity={0.3 * pulse(frame, 1.4)} />
    {/* Snow-drifted wagon track leading to the creamery loading dock */}
    <path d="M80,1080 Q440,940 740,815 L895,815 Q635,945 340,1100 Z" fill="#8ea4bc" opacity={0.45} stroke="#364b63" strokeWidth={4} />
    <ellipse cx={395} cy={925} rx={210} ry={34} fill="#c4d6e8" opacity={0.5} />
    {/* Timber yard fence post & empty weathered sign */}
    <g transform="translate(215 760)">
      <rect x={-10} y={-55} width={20} height={140} fill="url(#oakTimber)" stroke="#110c08" strokeWidth={4} />
      <rect x={-64} y={-42} width={128} height={36} rx={3} fill="#2e2319" stroke="#110c08" strokeWidth={4} />
      <text x={0} y={-18} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} letterSpacing={1.5} fill="#c8bfaa">ALDER CREEK</text>
    </g>
    {/* Hero weathered clapboard winter creamery */}
    <CreameryBuilding x={1095} y={625} s={0.94} frame={frame} lit hands />
    <Lantern x={285} y={890} s={1.1} frame={frame} />
  </Base>
);

const CreekScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const rhythm = 0.52 + 0.48 * Math.sin(frame * 0.11);
  return (
    <Base frame={frame} dur={dur} kind="creek" fogOp={0.48} moonX={1485}>
      {/* Sweeping frozen Alder Creek locked beneath blue-black winter ice */}
      <path d="M-220,765 Q480,710 980,750 Q1480,790 2120,720 L2120,1140 L-220,1140 Z" fill="url(#creekIce)" stroke="#0d1826" strokeWidth={6} />
      <path d="M180,865 L520,895 L790,855 L1180,915 L1560,870" fill="none" stroke="#8fb3d4" strokeWidth={3} opacity={0.42} />
      <path d="M460,955 L880,940 L1290,995" fill="none" stroke="#8fb3d4" strokeWidth={2.5} opacity={0.34} />
      <path d="M-220,730 Q360,695 820,745 L820,805 Q320,775 -220,805 Z" fill="#c7d8ea" opacity={0.72} />
      {/* Rhythmic pulsing amber window light across dark creek ice */}
      <g opacity={0.45 + 0.35 * rhythm} filter="url(#blur6)">
        {[835, 868, 902, 938, 976].map((ry, i) => (
          <ellipse
            key={i}
            cx={910 + Math.sin(frame * 0.04 + i) * 14}
            cy={ry}
            rx={175 - i * 16}
            ry={11}
            fill="#ffb84d"
            opacity={0.72 - i * 0.1}
          />
        ))}
      </g>
      {/* Left granite creamery footings & hoarfrost-choked summer cooling-water intake pipe */}
      <g transform="translate(475 565)">
        <rect x={-260} y={-240} width={520} height={310} fill="url(#clapboardSiding)" stroke="#100c09" strokeWidth={8} />
        <FrostedSixPaneWindow x={45} y={-95} w={118} h={134} lit frame={frame} hands />
        <rect x={-275} y={55} width={550} height={165} fill="url(#graniteStone)" stroke="#0d121a" strokeWidth={8} />
        {/* Cracked rusted iron cooling-water pipe choked with white hoarfrost */}
        <polygon points="180,128 430,188 418,224 168,164" fill="url(#ironMetal)" stroke="#0a0e14" strokeWidth={6} />
        <line x1={230} y1={174} x2={375} y2={208} stroke="#070a0f" strokeWidth={5} />
        <ellipse cx={424} cy={206} rx={16} ry={22} fill="#eef5fc" stroke="#536b82" strokeWidth={4} />
        {[245, 295, 345, 395, 422].map((ix, j) => (
          <polygon key={j} points={`${ix},${168 + j * 11} ${ix + 12},${171 + j * 11} ${ix + 5},${214 + j * 14}`} fill="#d7ebff" opacity={0.86} />
        ))}
      </g>
      {/* Right rear lean-to engine shed — ajar door exposing empty concrete engine mounts & snapped wall pulley */}
      <g transform="translate(1415 565)">
        <polygon points="-195,-155 205,-80 205,210 -195,210" fill="#231c17" stroke="#0f0b08" strokeWidth={8} />
        <polygon points="-210,-164 220,-84 212,-66 -218,-146" fill="#d0deec" opacity={0.92} />
        <rect x={-125} y={-60} width={225} height={245} fill="#0c1118" stroke="#18202c" strokeWidth={6} />
        {/* Empty concrete engine pad & sheared anchor bolts */}
        <rect x={-102} y={118} width={178} height={60} rx={4} fill="url(#graniteStone)" stroke="#0a0e14" strokeWidth={5} />
        {[-74, -28, 18, 54].map((bx, j) => (
          <rect key={j} x={bx} y={102} width={10} height={18} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={2} />
        ))}
        {/* Snapped cast-iron wall pulley & cut leather belt stub */}
        <circle cx={-18} cy={14} r={34} fill="none" stroke="url(#ironMetal)" strokeWidth={9} />
        <circle cx={-18} cy={14} r={10} fill="#3c4654" />
        <path d="M-48,20 L-56,74 L-40,78 L-34,26 Z" fill="url(#leatherBelt)" stroke="#140b06" strokeWidth={3} />
        <text x={-12} y={156} textAnchor="middle" fontFamily="Georgia,serif" fontSize={15} fill="#9eb0c4">NO ENGINE</text>
        {/* Ajar iron-strapped shed door swung right */}
        <polygon points="100,-60 198,-32 198,214 100,185" fill="#2b211a" stroke="#0b0f14" strokeWidth={6} />
      </g>
      <Lantern x={255} y={890} s={1.08} frame={frame} />
    </Base>
  );
};

const ChurnsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 2.2);
  return (
    <Base frame={frame} dur={dur} kind="churns" fogOp={0.38}>
      {/* Long timber interior of the Alder Creek churn hall */}
      <rect x={70} y={40} width={1780} height={970} fill="#140f0b" stroke="#090604" strokeWidth={10} />
      {/* Slanted perspective side walls & exposed ceiling rafters */}
      <polygon points="70,40 540,210 540,735 70,985" fill="url(#clapboardSiding)" stroke="#0d0906" strokeWidth={7} />
      <polygon points="1850,40 1380,210 1380,735 1850,985" fill="url(#clapboardSiding)" stroke="#0d0906" strokeWidth={7} />
      <polygon points="70,985 1850,985 1380,735 540,735" fill="url(#timberPlank)" stroke="#0d0805" strokeWidth={7} />
      {[340, 620, 960, 1300, 1580].map((fx, i) => (
        <line key={i} x1={540 + i * 210} y1={735} x2={fx} y2={985} stroke="#140c07" strokeWidth={4} opacity={0.8} />
      ))}
      {/* Far end timber wall with amber frosted window */}
      <rect x={540} y={210} width={840} height={525} fill="#231a13" stroke="#0d0906" strokeWidth={7} />
      <FrostedSixPaneWindow x={960} y={390} w={210} h={215} lit intensity={1.1} frame={frame} hands />
      {/* Warm amber light spilling down the center churn aisle */}
      <ellipse cx={960} cy={670} rx={680} ry={220} fill="url(#amberGlow)" opacity={0.36 * glow} />
      {/* Exposed rafters & overhead disconnected iron line shaft */}
      {[120, 210, 300].map((ry, i) => (
        <line key={i} x1={120 + i * 160} y1={ry} x2={1800 - i * 160} y2={ry} stroke="#2a1d13" strokeWidth={16 - i * 3} />
      ))}
      <rect x={280} y={172} width={1360} height={16} rx={4} fill="url(#ironMetal)" stroke="#080b0f" strokeWidth={4} />
      {/* Overhead pulleys with cut limp leather drive belts dangling unconnected */}
      {[490, 795, 1125, 1430].map((px, i) => {
        const sway = Math.sin(frame * 0.03 + i * 1.1) * 8;
        return (
          <g key={i} transform={`translate(${px} 180)`}>
            <rect x={-26} y={-24} width={52} height={48} rx={6} fill="url(#ironMetal)" stroke="#080b0f" strokeWidth={4} />
            <path d={`M-16,22 Q${-18 + sway},108 ${-12 + sway * 1.4},182 L${4 + sway * 1.4},178 Q${-2 + sway},104 0,22 Z`} fill="url(#leatherBelt)" stroke="#140b06" strokeWidth={3} />
            <path d={`M10,22 Q${14 - sway * 0.7},86 ${18 - sway},146 L${30 - sway},138 Q${24 - sway * 0.7},82 22,22 Z`} fill="url(#leatherBelt)" stroke="#140b06" strokeWidth={3} />
          </g>
        );
      })}
      {/* Synchronized row of oak barrel churns turning slowly in unison */}
      <OakBarrelChurn x={765} y={595} scale={0.58} frame={frame} speed={1.15} active />
      <OakBarrelChurn x={1155} y={595} scale={0.58} frame={frame} speed={1.15} active />
      <OakBarrelChurn x={610} y={705} scale={0.82} frame={frame} speed={1.15} active />
      <OakBarrelChurn x={1310} y={705} scale={0.82} frame={frame} speed={1.15} active />
      <OakBarrelChurn x={960} y={790} scale={1.06} frame={frame} speed={1.15} active />
      <Lantern x={245} y={865} s={1.08} frame={frame} />
    </Base>
  );
};

const FrostHandsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 5.4);
  const progress = clamp01(frame / Math.max(1, dur * 0.8));
  const prints = [
    { x: 560, y: 315, s: 1.08, r: -14, flip: false, t: 0.05 },
    { x: 1320, y: 335, s: 1.12, r: 12, flip: true, t: 0.2 },
    { x: 760, y: 655, s: 1.16, r: -8, flip: true, t: 0.36 },
    { x: 1160, y: 645, s: 1.14, r: 9, flip: false, t: 0.52 },
    { x: 445, y: 660, s: 0.96, r: -18, flip: false, t: 0.68 },
    { x: 1475, y: 675, s: 0.98, r: 16, flip: true, t: 0.82 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="frosthands" fogOp={0.36}>
      {/* Extreme close-up of the frosted six-pane creamery window */}
      <rect x={75} y={45} width={1770} height={965} fill="#1b140e" stroke="#0c0805" strokeWidth={12} />
      <rect x={165} y={105} width={1590} height={775} fill="url(#warmAmberPane)" opacity={0.93 * glow} />
      {/* Spreading cream-white frost sheet across the inside of the glass */}
      <rect x={165} y={105} width={1590} height={775} fill="#f4f2e8" opacity={0.28 + 0.24 * progress} />
      <ellipse cx={540} cy={360} rx={360} ry={240} fill="url(#frostGlow)" opacity={0.48 + 0.3 * progress} />
      <ellipse cx={1360} cy={590} rx={380} ry={250} fill="url(#frostGlow)" opacity={0.48 + 0.3 * progress} />
      {/* Neat cream-white frost handprints pressing smoothly against the inner glass one by one */}
      {prints.map((p, i) => {
        const op = clamp01((progress - p.t) / 0.16);
        return (
          <g key={i} opacity={op}>
            <FrostHandprint x={p.x} y={p.y} scale={p.s * (0.94 + 0.06 * op)} rot={p.r} flip={p.flip} op={0.94} />
          </g>
        );
      })}
      {/* Heavy six-pane wooden mullions */}
      <rect x={946} y={96} width={28} height={792} fill="#231911" stroke="#0d0906" strokeWidth={4} opacity={0.86} />
      <rect x={158} y={482} width={1604} height={26} fill="#231911" stroke="#0d0906" strokeWidth={4} opacity={0.86} />
      {/* Frosted timber window sill */}
      <rect x={75} y={880} width={1770} height={110} fill="url(#oakTimber)" stroke="#0f0a06" strokeWidth={8} />
      <ellipse cx={640} cy={888} rx={260} ry={16} fill="#e6eef7" opacity={0.72} />
      <ellipse cx={1310} cy={888} rx={260} ry={16} fill="#e6eef7" opacity={0.72} />
      <Lantern x={245} y={860} s={1.08} frame={frame} />
    </Base>
  );
};

const MilkCan: React.FC<{ x: number; y: number; scale?: number; sealed?: boolean; frame?: number }> =
  ({ x, y, scale = 1, sealed = false, frame = 0 }) => (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* Cylindrical tin can body */}
      <rect x={-62} y={-95} width={124} height={210} rx={10} fill={sealed ? "url(#tinCanPolished)" : "url(#tinCanRusted)"} stroke="#12161c" strokeWidth={6} />
      {/* Tapered shoulder */}
      <polygon points="-62,-95 -36,-142 36,-142 62,-95" fill={sealed ? "url(#tinCanPolished)" : "url(#tinCanRusted)"} stroke="#12161c" strokeWidth={6} />
      {/* Neck collar */}
      <rect x={-36} y={-168} width={72} height={28} fill={sealed ? "#c7d4e0" : "#4b4139"} stroke="#12161c" strokeWidth={5} />
      {/* Side handles */}
      <path d="M-62,-82 Q-84,-68 -62,-44" fill="none" stroke="#1d242d" strokeWidth={8} strokeLinecap="round" />
      <path d="M62,-82 Q84,-68 62,-44" fill="none" stroke="#1d242d" strokeWidth={8} strokeLinecap="round" />
      {/* Bottom & mid strengthening hoops */}
      <rect x={-65} y={102} width={130} height={16} rx={3} fill="#252c35" />
      <rect x={-65} y={-100} width={130} height={12} rx={3} fill="#252c35" />
      {sealed ? (
        <g>
          {/* Tightly hammered mushroom tin lid + fresh cream-white frost collar */}
          <path d="M-48,-168 Q0,-196 48,-168 L44,-154 L-44,-154 Z" fill="#e6eff7" stroke="#1c2530" strokeWidth={5} />
          <ellipse cx={0} cy={-158} rx={48} ry={9} fill="#fbf8ee" opacity={0.94} />
          {/* Subtle cold cream-scent shimmer */}
          <ellipse cx={0} cy={-172} rx={58 + Math.sin(frame * 0.06) * 8} ry={18} fill="url(#frostGlow)" opacity={0.55} />
        </g>
      ) : (
        /* Hollow dark open mouth on empty rusted cans */
        <ellipse cx={0} cy={-168} rx={34} ry={9} fill="#0a0e14" stroke="#2c333c" strokeWidth={4} />
      )}
    </g>
  );

const CansScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 2.8);
  return (
    <Base frame={frame} dur={dur} kind="cans" fogOp={0.38}>
      {/* Receiving bay plank wall & heavy oak receiving bench */}
      <rect x={75} y={45} width={1770} height={955} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
      {Array.from({ length: 12 }).map((_, i) => (
        <line key={i} x1={75} y1={110 + i * 54} x2={1845} y2={110 + i * 54} stroke="#241b14" strokeWidth={4} opacity={0.72} />
      ))}
      <rect x={110} y={690} width={1700} height={290} fill="url(#timberPlank)" stroke="#110a06" strokeWidth={8} />
      {/* Background row of tall dented, rusted, lidless 10-gallon tin milk cans */}
      <MilkCan x={340} y={585} scale={0.95} sealed={false} />
      <MilkCan x={525} y={590} scale={0.92} sealed={false} />
      <MilkCan x={1425} y={590} scale={0.92} sealed={false} />
      <MilkCan x={1610} y={585} scale={0.95} sealed={false} />
      {/* Center weathered wooden creamery weighing scale */}
      <g transform="translate(960 680)">
        <ellipse cx={0} cy={-165} rx={360} ry={240} fill="url(#amberGlow)" opacity={0.34 * glow} />
        {/* Scale platform & iron beam column */}
        <rect x={-235} y={-24} width={470} height={58} rx={6} fill="url(#oakTimber)" stroke="#120b07" strokeWidth={7} />
        <rect x={-215} y={-36} width={430} height={18} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
        {/* Tall cast-iron balance pillar & brass sliding weight bar */}
        <rect x={175} y={-340} width={36} height={316} rx={5} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={5} />
        <rect x={115} y={-354} width={215} height={24} rx={4} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
        <rect x={245} y={-364} width={34} height={44} rx={4} fill="#5e4314" stroke="#1d1407" strokeWidth={3} />
        {/* Single squat, spotless sealed dairy can sitting squarely on the scale platform */}
        <MilkCan x={-18} y={-152} scale={1.18} sealed frame={frame} />
      </g>
      <Lantern x={245} y={850} s={1.08} frame={frame} />
    </Base>
  );
};

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.36}>
    {/* Clerk's pine alcove wall & slanted pine desk */}
    <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={80} y1={115 + i * 52} x2={1840} y2={115 + i * 52} stroke="#231a13" strokeWidth={4} opacity={0.7} />
    ))}
    <rect x={120} y={625} width={1680} height={335} fill="url(#timberPlank)" stroke="#120b07" strokeWidth={8} />
    <line x1={120} y1={720} x2={1800} y2={720} stroke="#21140b" strokeWidth={4} />
    <line x1={120} y1={825} x2={1800} y2={825} stroke="#21140b" strokeWidth={4} />
    {/* Latched tin route box behind ledger */}
    <g transform="translate(345 245) rotate(-5)">
      <rect x={-125} y={-68} width={250} height={136} rx={8} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={6} />
      <line x1={-125} y1={-18} x2={125} y2={-18} stroke="#0a0d12" strokeWidth={5} />
      <rect x={-18} y={-28} width={36} height={28} rx={3} fill="url(#brassMetal)" stroke="#1d1409" strokeWidth={3} />
    </g>
    {/* Open cloth-bound Alder Creek Creamery Ledger */}
    <g transform="translate(725 495) rotate(-2)">
      <rect x={-460} y={-250} width={920} height={500} rx={12} fill="#2e2923" stroke="#120f0c" strokeWidth={8} />
      <rect x={-436} y={-230} width={432} height={460} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-230} width={432} height={460} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-230} x2={0} y2={230} stroke="#6e5e44" strokeWidth={7} />
      <text x={-220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={1.4} fill="#33261a">ALDER CREEK LEDGER</text>
      <text x={220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={1.4} fill="#46566e">1894 MILK-ROUTE CHARTER</text>
      {["JAN 1964 - SHIFT CLOSED", "JAN 1978 - SHIFT CLOSED", "JAN 14, 1986 - A. BRAMWELL", "CLOSING LINE: BLANK", "ROUTE NEVER RETIRED"].map((l, i) => (
        <g key={i}>
          <line x1={-405} y1={-118 + i * 64} x2={-35} y2={-118 + i * 64} stroke="#b3a37f" strokeWidth={2} />
          <text x={-398} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={21} fill={i >= 2 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["WINTER ROUTE: ACTIVE", "DRIVE BELTS: CUT / DEAD", "CHURNS: TURNING UNISON", "STATUS: SHIFT UNCLOSED", "SIGN OFF: _____________"].map((l, i) => (
        <g key={i}>
          <line x1={35} y1={-118 + i * 64} x2={405} y2={-118 + i * 64} stroke="#b3a894" strokeWidth={2} />
          <text x={42} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={20.5} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Clara Prentiss's handwritten three-rule card weighted by tarnished brass route seal */}
    <g transform="translate(1455 478) rotate(3)">
      <rect x={-238} y={-198} width={476} height={396} rx={8} fill="url(#paper)" stroke="#4f402a" strokeWidth={5} />
      <text x={0} y={-134} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2} fill="#33261a">THREE RULES</text>
      <line x1={-202} y1={-108} x2={202} y2={-108} stroke="#8a7a5c" strokeWidth={3} />
      <text x={-205} y={-46} fontFamily="Georgia,serif" fontSize={21.5} fill="#2d334c">1. Never count churns aloud</text>
      <text x={-205} y={16} fontFamily="Georgia,serif" fontSize={21.5} fill="#2d334c">2. Never taste a sealed can</text>
      <text x={-205} y={78} fontFamily="Georgia,serif" fontSize={21.5} fill="#2d334c">3. Never stop with bare hand</text>
      <text x={0} y={152} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} fill="#8c2b22">— CLARA PRENTISS</text>
      {/* Tarnished brass route seal stamp resting on top-right corner */}
      <g transform="translate(132 -162) rotate(-18)">
        <circle cx={0} cy={0} r={34} fill="url(#brassMetal)" stroke="#3b290b" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#5e4314" strokeWidth={2.5} />
        <text x={0} y={5} textAnchor="middle" fontFamily="Georgia,serif" fontSize={13} fill="#3b290b">ROUTE</text>
      </g>
    </g>
    <Lantern x={275} y={830} s={1.08} frame={frame} />
  </Base>
);

const BeltsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.9);
  const fastAngle = (frame * 5.2) % 360;
  return (
    <Base frame={frame} dur={dur} kind="belts" fogOp={0.44}>
      {/* Dramatic interior hall looking upward at rafters, swaying severed belts, and accelerating foreground churn */}
      <rect x={70} y={40} width={1780} height={970} fill="#140e0a" stroke="#080604" strokeWidth={10} />
      {/* Exposed dark timber ceiling rafters */}
      {[120, 260, 410].map((ry, i) => (
        <rect key={i} x={70} y={ry} width={1780} height={28} fill="url(#oakTimber)" stroke="#0c0805" strokeWidth={5} />
      ))}
      {/* Overhead iron line shaft & uncoupled motionless pulleys */}
      <rect x={110} y={210} width={1700} height={24} rx={5} fill="url(#ironMetal)" stroke="#070a0e" strokeWidth={5} />
      {[380, 760, 1160, 1540].map((px, i) => {
        const sway = Math.sin(frame * 0.065 + i * 1.3) * 24;
        return (
          <g key={i} transform={`translate(${px} 222)`}>
            <circle cx={0} cy={0} r={54} fill="none" stroke="url(#ironMetal)" strokeWidth={14} />
            <line x1={-48} y1={0} x2={48} y2={0} stroke="#2b333e" strokeWidth={7} />
            <line x1={0} y1={-48} x2={0} y2={48} stroke="#2b333e" strokeWidth={7} />
            {/* Severed leather drive belts swaying freely in cold air */}
            <path d={`M-28,46 Q${-32 + sway},190 ${-16 + sway * 1.4},330 L${10 + sway * 1.4},320 Q${-4 + sway},185 -4,46 Z`} fill="url(#leatherBelt)" stroke="#140b06" strokeWidth={4} />
            <path d={`M14,46 Q${20 - sway * 0.8},155 ${28 - sway * 1.2},265 L${46 - sway * 1.2},252 Q${36 - sway * 0.8},150 32,46 Z`} fill="url(#leatherBelt)" stroke="#140b06" strokeWidth={4} />
          </g>
        );
      })}
      {/* Flaring honey-amber glow around the foreground accelerating oak barrel churn */}
      <ellipse cx={960} cy={725} rx={620} ry={290} fill="url(#amberGlow)" opacity={0.56 * glow} />
      {/* Glowing motion-arc rings sweeping around the spinning iron crank arm */}
      <g transform="translate(1105 692)">
        <circle cx={0} cy={0} r={108} fill="none" stroke="#ffb84d" strokeWidth={6} strokeDasharray="76 34" transform={`rotate(${fastAngle})`} opacity={0.78 * glow} />
        <circle cx={0} cy={0} r={134} fill="none" stroke="#ffd894" strokeWidth={3.5} strokeDasharray="48 56" transform={`rotate(${fastAngle * 0.8})`} opacity={0.52 * glow} />
      </g>
      <OakBarrelChurn x={960} y={725} scale={1.85} frame={frame} speed={5.2} active />
      {/* Foreground alcove timber rail */}
      <rect x={70} y={915} width={1780} height={85} fill="url(#timberPlank)" stroke="#100a06" strokeWidth={7} />
      <Lantern x={265} y={860} s={1.08} frame={frame} />
    </Base>
  );
};

const WindowScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.3);
  const pulseRing = (frame % 48) / 48;
  return (
    <Base frame={frame} dur={dur} kind="window" fogOp={0.4}>
      {/* Exterior loading dock clapboard wall */}
      <rect x={70} y={40} width={1780} height={970} fill="url(#clapboardSiding)" stroke="#0e0a07" strokeWidth={10} />
      {Array.from({ length: 15 }).map((_, i) => (
        <line key={i} x1={70} y1={95 + i * 58} x2={1850} y2={95 + i * 58} stroke="#19130e" strokeWidth={4} opacity={0.72} />
      ))}
      {/* Left-center glowing frosted front window crowded with cream-white frost handprints */}
      <g transform="translate(595 450)">
        <ellipse cx={0} cy={0} rx={420} ry={340} fill="url(#amberGlow)" opacity={0.62 * glow} />
        <rect x={-325} y={-285} width={650} height={570} fill="#18120c" stroke="#0c0805" strokeWidth={12} />
        <rect x={-298} y={-258} width={596} height={516} fill="url(#warmAmberPane)" opacity={0.95 * glow} />
        <rect x={-298} y={-258} width={596} height={516} fill="url(#frostedPane)" opacity={0.44} />
        <FrostHandprint x={-145} y={-115} scale={0.92} rot={-12} op={0.94} />
        <FrostHandprint x={140} y={-105} scale={0.95} rot={10} flip op={0.94} />
        <FrostHandprint x={-130} y={120} scale={0.98} rot={-6} flip op={0.92} />
        <FrostHandprint x={150} y={118} scale={0.92} rot={14} op={0.92} />
        {/* Rhythmic pulsing thump rings radiating from behind the glass */}
        <ellipse cx={0} cy={18} rx={95 + pulseRing * 185} ry={65 + pulseRing * 125} fill="none" stroke="#ffe7b0" strokeWidth={4} opacity={(1 - pulseRing) * 0.65} />
        <rect x={-10} y={-265} width={20} height={530} fill="#231911" opacity={0.82} />
        <rect x={-305} y={-8} width={610} height={18} fill="#231911" opacity={0.82} />
        <rect x={-355} y={282} width={710} height={36} fill="url(#oakTimber)" stroke="#100b07" strokeWidth={6} />
      </g>
      {/* Right-center exterior bolted iron route-dispatch box holding the embossed Decommissioning Order */}
      <g transform="translate(1355 485)">
        <rect x={-320} y={-280} width={640} height={560} rx={12} fill="url(#ironMetal)" stroke="#090c11" strokeWidth={10} />
        <text x={0} y={-228} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={2.8} fill="#c9d5e2">EXTERIOR ROUTE-DISPATCH BOX</text>
        <g transform="translate(0 18)">
          <rect x={-278} y={-215} width={556} height={425} rx={6} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
          <text x={0} y={-162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.4} fill="#2b2116">MILK-ROUTE DECOMMISSIONING</text>
          <line x1={-245} y1={-138} x2={245} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
          <text x={-236} y={-90} fontFamily="Georgia,serif" fontSize={21.5} fill="#2d334c">SITE: ALDER CREEK CREAMERY</text>
          <text x={-236} y={-40} fontFamily="Georgia,serif" fontSize={21.5} fill="#2d334c">1894 MILK ROUTE: REVOKED</text>
          <text x={-236} y={10} fontFamily="Georgia,serif" fontSize={21.5} fill="#2d334c">CLASS: DRY TIMBER STORAGE BARN</text>
          <text x={-236} y={60} fontFamily="Georgia,serif" fontSize={21.5} fill="#2f6630">NO CREAMERY NIGHT DECLARED</text>
          <g transform="rotate(-5 -15 135)">
            <rect x={-215} y={100} width={400} height={68} fill="none" stroke="#2f6630" strokeWidth={6} />
            <text x={-15} y={144} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={1.3} fill="#2f6630">ROUTE DECOMMISSIONED</text>
          </g>
        </g>
        <rect x={286} y={-30} width={44} height={74} rx={6} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
      </g>
      {/* Timber loading dock rail foreground with survey folio & brass county embosser */}
      <rect x={70} y={845} width={1780} height={165} fill="url(#timberPlank)" stroke="#120b07" strokeWidth={8} />
      <g transform="translate(1590 825) rotate(-4)">
        <rect x={-135} y={-42} width={270} height={95} rx={12} fill="url(#leatherFolio)" stroke="#140a05" strokeWidth={6} />
        <ellipse cx={-75} cy={-44} rx={36} ry={16} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={4} />
        <rect x={-89} y={-96} width={28} height={54} rx={8} fill="#362216" stroke="#120b07" strokeWidth={4} />
      </g>
      <Lantern x={235} y={865} s={1.04} frame={frame} />
    </Base>
  );
};

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="certificate" dawn fogOp={0.28}>
    {/* Frozen Alder Creek glinting steel-blue at pale winter dawn */}
    <path d="M-220,835 Q540,795 1120,840 Q1580,875 2120,820 L2120,1140 L-220,1140 Z" fill="#5e768f" opacity={0.86} />
    {/* Quiet unlit, dark timber barn at winter dawn with sealed route-dispatch box */}
    <CreameryBuilding x={495} y={655} s={0.64} frame={frame} lit={false} sealed hands={false} />
    {/* Dawn inspection inset showing still oak barrel churn & bone-dry tin can */}
    <g transform="translate(970 775) rotate(-3)">
      <rect x={-172} y={-108} width={344} height={216} rx={10} fill="#1b2430" stroke="#475569" strokeWidth={6} />
      <OakBarrelChurn x={-48} y={16} scale={0.42} frame={frame} active={false} />
      <MilkCan x={76} y={24} scale={0.34} sealed={false} />
      <text x={0} y={-62} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18.5} letterSpacing={1.3} fill="#cbd5e1">STILL CHURNS &amp; DRY CANS</text>
      <text x={0} y={88} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16.5} letterSpacing={1.1} fill="#94a3b8">ZERO MOTION AT DAWN</text>
      <g transform="translate(136 -84)">
        <circle cx={0} cy={0} r={34} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5d7b0" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Tamarack County Dry-Storage Reclassification Certificate */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="TAMARACK COUNTY REGISTER"
      lines={["ALDER CREEK CREAMERY PARCEL", "RECLASSIFIED: DRY STORAGE BARN", "1894 WINTER MILK ROUTE REVOKED"]}
      stamp="ROUTE DECOMMISSIONED"
      stampColor="#2f6630"
    />
    <Lantern x={245} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "creamery": return <CreameryScene frame={frame} dur={dur} />;
      case "creek": return <CreekScene frame={frame} dur={dur} />;
      case "churns": return <ChurnsScene frame={frame} dur={dur} />;
      case "frosthands": return <FrostHandsScene frame={frame} dur={dur} />;
      case "cans": return <CansScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "belts": return <BeltsScene frame={frame} dur={dur} />;
      case "window": return <WindowScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <CreameryScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-creamery.webp")} style={{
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
