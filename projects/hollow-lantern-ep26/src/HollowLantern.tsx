import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep26 — The Maple Sugar Shack in the Blackpine Hills Where the Sap Boils Without a Fire.
// Night File 2.5D layered parallax fog/forest + snowbound northern Vermont hillside maple sugarhouse.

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
  sugarbush: [28, -26, -10, 12, 1.01, 1.09],
  shack: [-22, 24, 14, -14, 1.01, 1.1],
  evaporator: [22, -20, -12, 10, 1.02, 1.11],
  buckets: [-24, 22, 10, -10, 1.01, 1.09],
  sugarhouse: [18, -18, -8, 10, 1.01, 1.08],
  ledger: [-18, 18, 12, -10, 1.01, 1.09],
  steam: [14, -16, 22, -22, 1.02, 1.11],
  drawcan: [-24, 24, -14, 12, 1.01, 1.11],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.shack;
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
    <radialGradient id="steamGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff0cc" stopOpacity="0.72" /><stop offset="52%" stopColor="#ffb84d" stopOpacity="0.28" /><stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="cedarWall" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#26211d" /><stop offset="48%" stopColor="#3c342d" /><stop offset="100%" stopColor="#1d1916" />
    </linearGradient>
    <linearGradient id="brickSeal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#3b1f1c" /><stop offset="50%" stopColor="#63322a" /><stop offset="100%" stopColor="#2d1715" />
    </linearGradient>
    <linearGradient id="galvTin" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#586778" /><stop offset="45%" stopColor="#9cb0c4" /><stop offset="75%" stopColor="#6d7e91" /><stop offset="100%" stopColor="#3c4857" />
    </linearGradient>
    <linearGradient id="steelArch" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1c222b" /><stop offset="48%" stopColor="#364150" /><stop offset="100%" stopColor="#161b22" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f2d68a" /><stop offset="48%" stopColor="#b88b3a" /><stop offset="100%" stopColor="#5c4014" />
    </linearGradient>
    <linearGradient id="syrupGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffb84d" /><stop offset="35%" stopColor="#c96b18" /><stop offset="100%" stopColor="#4f1e07" />
    </linearGradient>
    <linearGradient id="icePlug" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#eef6ff" /><stop offset="55%" stopColor="#9ec2e6" /><stop offset="100%" stopColor="#5b82ab" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 26, n = 140, op = 0.84 }) => {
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 126 }) => {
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
  const rnd = mulberry32(202726);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={41} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={89} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep26 Blackpine Hills Maple Sugar Shack Components ----------

const SteamPlumes: React.FC<{ x: number; y: number; frame: number; count?: number; spread?: number; height?: number; warm?: boolean; op?: number }> =
  ({ x, y, frame, count = 9, spread = 160, height = 260, warm = false, op = 0.55 }) => (
    <g filter="url(#blur14)" opacity={op}>
      {Array.from({ length: count }).map((_, i) => {
        const t = ((frame * 0.0085 + i / count) % 1);
        const cx = x + Math.sin(frame * 0.02 + i * 1.7) * (spread * 0.35 + t * 48) + ((i % 3) - 1) * (spread * 0.28);
        const cy = y - t * height;
        const rx = 38 + t * 88;
        const ry = 22 + t * 44;
        const o = Math.sin(t * Math.PI);
        return <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill={warm ? "#f5dec0" : "#dbe7f5"} opacity={o * 0.85} />;
      })}
    </g>
  );

const SapBucket: React.FC<{ x: number; y: number; s?: number; tilt?: number; lidOpen?: boolean }> =
  ({ x, y, s = 1, tilt = 0, lidOpen = false }) => (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      <rect x={-16} y={-52} width={32} height={10} rx={4} fill="#394452" />
      <polygon points="-34,-42 34,-42 26,48 -26,48" fill="url(#galvTin)" stroke="#1b2430" strokeWidth={4} />
      <line x1={-31} y1={-16} x2={31} y2={-16} stroke="#3c4959" strokeWidth={3} />
      <line x1={-28} y1={20} x2={28} y2={20} stroke="#3c4959" strokeWidth={3} />
      {lidOpen ? (
        <g>
          <ellipse cx={0} cy={-42} rx={34} ry={10} fill="#182230" stroke="#7c91a8" strokeWidth={3} />
          <polygon points="-22,-42 -8,-48 6,-38 18,-45 10,-36 -14,-37" fill="#dce9f7" opacity={0.8} />
          <path d="M-36,-46 Q-58,-92 -12,-104 L26,-84 Z" fill="url(#galvTin)" stroke="#1b2430" strokeWidth={4} />
        </g>
      ) : (
        <path d="M-40,-42 Q0,-64 40,-42 L36,-34 Q0,-52 -36,-34 Z" fill="#899eb5" stroke="#1b2430" strokeWidth={4} />
      )}
    </g>
  );

const MapleTrunk: React.FC<{ x: number; baseY: number; w: number; h: number; bucketSide?: number; tilt?: number; seed?: number }> =
  ({ x, baseY, w, h, bucketSide = 1, tilt = 5, seed = 11 }) => {
    const rnd = mulberry32(seed);
    return (
      <g>
        <path d={`M${x - w * 0.65},${baseY} Q${x - w * 0.45},${baseY - h * 0.45} ${x - w * 0.36},${baseY - h} L${x + w * 0.36},${baseY - h} Q${x + w * 0.45},${baseY - h * 0.45} ${x + w * 0.65},${baseY} Z`} fill="#141c26" stroke="#080e16" strokeWidth={4} />
        <line x1={x - w * 0.14} y1={baseY - h * 0.9} x2={x - w * 0.18} y2={baseY - 24} stroke="#243140" strokeWidth={3} opacity={0.65} />
        <line x1={x + w * 0.16} y1={baseY - h * 0.85} x2={x + w * 0.22} y2={baseY - 40} stroke="#0a111a" strokeWidth={3} opacity={0.7} />
        <line x1={x - w * 0.3} y1={baseY - h * 0.68} x2={x - w * 1.9 - rnd() * 40} y2={baseY - h * 0.88} stroke="#141c26" strokeWidth={Math.max(8, w * 0.22)} strokeLinecap="round" />
        <line x1={x + w * 0.3} y1={baseY - h * 0.74} x2={x + w * 1.8 + rnd() * 40} y2={baseY - h * 0.94} stroke="#141c26" strokeWidth={Math.max(8, w * 0.2)} strokeLinecap="round" />
        {bucketSide !== 0 && (
          <g>
            <line x1={x + bucketSide * (w * 0.42)} y1={baseY - h * 0.36} x2={x + bucketSide * (w * 0.68)} y2={baseY - h * 0.35} stroke="#5d6b7a" strokeWidth={7} strokeLinecap="round" />
            <SapBucket x={x + bucketSide * (w * 0.72)} y={baseY - h * 0.35 + 48 * (w / 70)} s={Math.max(0.45, w / 86)} tilt={tilt} />
          </g>
        )}
      </g>
    );
  };

const SugarShackBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; steaming?: boolean }> =
  ({ x, y, s, frame, lit = true, steaming = true }) => {
    const glow = flicker(frame, 4.2);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {steaming && <SteamPlumes x={40} y={-405} frame={frame} count={10} spread={170} height={240} op={0.58} />}
        {/* Open empty woodshed on left */}
        <polygon points="-580,-120 -360,-210 -360,210 -580,210" fill="#181513" stroke="#0d0b0a" strokeWidth={7} />
        <line x1={-555} y1={-110} x2={-555} y2={210} stroke="#362c24" strokeWidth={16} />
        <line x1={-460} y1={-148} x2={-460} y2={210} stroke="#2a221c" strokeWidth={12} />
        <polygon points="-600,-112 -350,-218 -342,-196 -592,-94" fill="#c6d5e6" opacity={0.86} />
        <rect x={-565} y={192} width={205} height={22} fill="#8fa4ba" opacity={0.75} />
        {/* Main timber sugar shack */}
        <rect x={-360} y={-230} width={760} height={440} fill="url(#cedarWall)" stroke="#120f0d" strokeWidth={8} />
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1={-360 + i * 64} y1={-230} x2={-360 + i * 64} y2={210} stroke="#1a1512" strokeWidth={4} opacity={0.75} />
        ))}
        {/* Roof + heavy snow cap */}
        <polygon points="-420,-225 20,-420 460,-225" fill="#23201e" stroke="#0e0c0b" strokeWidth={8} />
        <polygon points="-426,-230 20,-432 466,-230 446,-212 20,-402 -406,-212" fill="#cad8e8" opacity={0.9} />
        {/* Capped cold iron chimney flue */}
        <rect x={235} y={-495} width={44} height={200} fill="#1f252e" stroke="#0c1016" strokeWidth={6} />
        <rect x={222} y={-508} width={70} height={18} rx={4} fill="#3e332c" stroke="#0c1016" strokeWidth={5} />
        {/* Roof cupola with closed wooden louvers */}
        <rect x={-95} y={-450} width={230} height={92} fill="#2b241e" stroke="#100d0b" strokeWidth={7} />
        <polygon points="-122,-446 20,-502 162,-446" fill="#231e1a" stroke="#100d0b" strokeWidth={7} />
        <polygon points="-128,-450 20,-510 168,-450 154,-438 20,-490 -114,-438" fill="#c6d5e6" opacity={0.88} />
        {Array.from({ length: 5 }).map((_, i) => (
          <g key={i}>
            <rect x={-74} y={-432 + i * 14} width={188} height={9} fill="#18130f" />
            {steaming && <line x1={-70} y1={-424 + i * 14} x2={110} y2={-424 + i * 14} stroke="#dbe8f7" strokeWidth={2.5} opacity={0.55 * pulse(frame, i)} />}
          </g>
        ))}
        {/* Plank door with padlock */}
        <rect x={-265} y={-75} width={146} height={285} fill="#221912" stroke="#0e0a07" strokeWidth={7} />
        <line x1={-228} y1={-75} x2={-228} y2={210} stroke="#140e0a" strokeWidth={4} />
        <line x1={-192} y1={-75} x2={-192} y2={210} stroke="#140e0a" strokeWidth={4} />
        <line x1={-156} y1={-75} x2={-156} y2={210} stroke="#140e0a" strokeWidth={4} />
        <rect x={-146} y={62} width={22} height={26} rx={4} fill="#5a6775" stroke="#0e0a07" strokeWidth={3} />
        {/* Frosted 6-pane window pulsing warm amber */}
        {lit && <circle cx={125} cy={-35} r={195} fill="url(#amberGlow)" opacity={0.58 * glow} />}
        <rect x={30} y={-115} width={190} height={160} fill={lit ? "#ffb84d" : "#152233"} opacity={lit ? 0.88 * glow : 0.95} stroke="#120e0b" strokeWidth={8} />
        <line x1={93} y1={-115} x2={93} y2={45} stroke="#120e0b" strokeWidth={6} />
        <line x1={157} y1={-115} x2={157} y2={45} stroke="#120e0b" strokeWidth={6} />
        <line x1={30} y1={-35} x2={220} y2={-35} stroke="#120e0b" strokeWidth={6} />
        <rect x={22} y={45} width={206} height={16} fill="#c6d5e6" opacity={0.85} />
        {/* Exterior gathering pipe entry */}
        <rect x={392} y={-10} width={85} height={24} fill="url(#galvTin)" stroke="#121821" strokeWidth={4} />
      </g>
    );
  };

const EvaporatorUnit: React.FC<{ x: number; y: number; s: number; frame: number; boiling?: boolean }> =
  ({ x, y, s, frame, boiling = true }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {boiling && <circle cx={0} cy={-165} r={340} fill="url(#steamGlow)" opacity={0.78 * pulse(frame, 2.3)} />}
      {boiling && <SteamPlumes x={0} y={-150} frame={frame} count={11} spread={440} height={260} warm op={0.62} />}
      {/* Overhead galvanized steam hood */}
      <polygon points="-380,-380 380,-380 440,-220 -440,-220" fill="#202a36" stroke="#0d131a" strokeWidth={8} />
      <rect x={-95} y={-500} width={190} height={122} fill="#18212b" stroke="#0d131a" strokeWidth={7} />
      {/* Stainless flue pans on top of arch */}
      <rect x={-390} y={-135} width={780} height={95} rx={6} fill="url(#galvTin)" stroke="#111821" strokeWidth={8} />
      {/* Boiling liquid surface */}
      <rect x={-365} y={-155} width={730} height={30} rx={12} fill={boiling ? "#ffe2a6" : "#8fa9c4"} opacity={boiling ? 0.92 : 0.78} />
      {boiling && Array.from({ length: 14 }).map((_, i) => {
        const bx = -320 + i * 50;
        const by = -152 - Math.abs(Math.sin(frame * 0.16 + i * 1.3)) * 18;
        const r = 6 + (i % 3) * 4;
        return <circle key={i} cx={bx} cy={by} r={r} fill="#fff3d1" opacity={0.85} />;
      })}
      {/* Steel arch body */}
      <rect x={-410} y={-40} width={820} height={290} rx={8} fill="url(#steelArch)" stroke="#0d1118" strokeWidth={9} />
      {/* Bricked-up cold frosted firebox opening */}
      <rect x={-165} y={10} width={330} height={215} rx={10} fill="url(#brickSeal)" stroke="#0d1118" strokeWidth={9} />
      {Array.from({ length: 6 }).map((_, r) => (
        <g key={r}>
          <line x1={-160} y1={45 + r * 32} x2={160} y2={45 + r * 32} stroke="#8ca1b8" strokeWidth={4} opacity={0.82} />
          {Array.from({ length: 4 }).map((__, c) => {
            const vx = -110 + c * 74 + (r % 2 === 0 ? 0 : 34);
            return vx < 152 ? <line key={c} x1={vx} y1={13 + r * 32} x2={vx} y2={45 + r * 32} stroke="#8ca1b8" strokeWidth={3.5} opacity={0.78} /> : null;
          })}
        </g>
      ))}
      {/* Frost rime across the cold bricks */}
      <path d="M-155,20 L-95,38 L-130,68 L-45,52 M95,180 L150,152 L115,212" stroke="#dce9f7" strokeWidth={5} fill="none" opacity={0.72} strokeLinecap="round" />
      {/* Front brass draw-off spout */}
      <rect x={388} y={-96} width={68} height={24} rx={5} fill="url(#brassMetal)" stroke="#1b1408" strokeWidth={4} />
      <circle cx={426} cy={-106} r={14} fill="url(#brassMetal)" stroke="#1b1408" strokeWidth={4} />
    </g>
  );

const DocumentCard: React.FC<{ x: number; y: number; s: number; rot?: number; title: string; lines: string[]; stamp: string; stampColor?: string }> =
  ({ x, y, s, rot = 0, title, lines, stamp, stampColor = "#a33327" }) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-330} y={-230} width={660} height={460} rx={10} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-166} textAnchor="middle" fontFamily="Georgia,serif" fontSize={36} letterSpacing={3} fill="#33261a">{title}</text>
      <line x1={-290} y1={-138} x2={290} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
      {lines.map((l, i) => (
        <g key={i}>
          <line x1={-290} y1={-82 + i * 62} x2={290} y2={-82 + i * 62} stroke="#b3a37f" strokeWidth={2} />
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={31} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 20 148)">
        <rect x={-230} y={108} width={500} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={20} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={28} letterSpacing={1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep26 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "SHACK" },
    { x: 775, y: 308, r: 2, label: "EVAPORATOR" },
    { x: 1145, y: 335, r: -2, label: "BUCKETS" },
    { x: 1515, y: 308, r: 2.5, label: "LEDGER" },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={54} letterSpacing={5} fill="#e8dfc8">CASE FILE - THE JANUARY BOIL</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && <g transform="translate(0 28) scale(0.22)"><SugarShackBuilding x={0} y={0} s={1} frame={frame} /></g>}
            {i === 1 && <g transform="translate(0 18) scale(0.26)"><EvaporatorUnit x={0} y={0} s={1} frame={frame} /></g>}
            {i === 2 && (
              <g>
                <MapleTrunk x={-48} baseY={120} w={42} h={210} bucketSide={1} tilt={7} seed={21} />
                <MapleTrunk x={58} baseY={120} w={36} h={200} bucketSide={-1} tilt={-6} seed={31} />
              </g>
            )}
            {i === 3 && (
              <g transform="translate(0 2) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="BOILING LEDGER" lines={["JAN 3, 1971 - EZRA", "JAN 3, 2027 - BOIL", "TASTER: ________"]} stamp="OUT OF SEASON" />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={2.5} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={32} letterSpacing={1.5} fill="#33261a">HARLAN ALDRIDGE&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={27} fill="#2d334c">1. Never tap before the March thaw</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={27} fill="#2d334c">2. Never open cupola vents after dark</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={27} fill="#2d334c">3. Never taste the January syrup</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-310} y={-72} width={620} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={34} letterSpacing={1.8} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "CERTIFIED FOR MARCH 15" : "NEVER TASTE JANUARY"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const SugarbushScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="sugarbush" fogOp={0.5} moonX={1520}>
    {/* Sloped snowy ridge path */}
    <path d="M-200,980 Q650,740 1260,645 L2120,600 L2120,1120 L-200,1120 Z" fill="#899eb5" opacity={0.55} />
    <path d="M740,1080 Q910,820 1015,675 L1085,675 Q1020,835 1140,1080 Z" fill="#6f849c" opacity={0.55} />
    {/* Distant amber gleam on the high ridge */}
    <circle cx={1055} cy={650} r={80} fill="url(#amberGlow)" opacity={0.52 * flicker(frame, 1.4)} />
    <SteamPlumes x={1055} y={635} frame={frame} count={6} spread={90} height={160} op={0.4} />
    {/* Marching hillside rock maples with crooked empty sap buckets */}
    <MapleTrunk x={250} baseY={960} w={92} h={740} bucketSide={1} tilt={8} seed={12} />
    <MapleTrunk x={580} baseY={860} w={74} h={620} bucketSide={1} tilt={-6} seed={24} />
    <MapleTrunk x={820} baseY={780} w={56} h={490} bucketSide={-1} tilt={5} seed={36} />
    <MapleTrunk x={1290} baseY={815} w={68} h={560} bucketSide={-1} tilt={-8} seed={48} />
    <MapleTrunk x={1610} baseY={930} w={96} h={760} bucketSide={-1} tilt={7} seed={60} />
    <Lantern x={340} y={890} s={1.1} frame={frame} />
  </Base>
);

const ShackScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="shack" fogOp={0.44} moonX={1580}>
    <MapleTrunk x={210} baseY={890} w={76} h={650} bucketSide={1} tilt={6} seed={71} />
    <MapleTrunk x={1730} baseY={900} w={82} h={670} bucketSide={-1} tilt={-5} seed={83} />
    <SugarShackBuilding x={990} y={660} s={1.06} frame={frame} lit steaming />
    <Lantern x={315} y={875} s={1.1} frame={frame} />
  </Base>
);

const EvaporatorScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="evaporator" fogOp={0.46}>
    {/* Dark timber interior walls */}
    <rect x={120} y={90} width={1680} height={850} fill="#161412" stroke="#0b0908" strokeWidth={10} />
    {Array.from({ length: 18 }).map((_, i) => (
      <line key={i} x1={160 + i * 94} y1={90} x2={160 + i * 94} y2={940} stroke="#231e19" strokeWidth={4} opacity={0.75} />
    ))}
    {/* Frosted side window showing night blue */}
    <rect x={190} y={220} width={220} height={260} fill="#142942" stroke="#0d0b09" strokeWidth={9} />
    <line x1={300} y1={220} x2={300} y2={480} stroke="#0d0b09" strokeWidth={6} />
    <line x1={190} y1={350} x2={410} y2={350} stroke="#0d0b09" strokeWidth={6} />
    {/* Dirt floor */}
    <rect x={120} y={760} width={1680} height={180} fill="#1e1a17" />
    <EvaporatorUnit x={990} y={625} s={1.14} frame={frame} boiling />
    <Lantern x={340} y={870} s={1.05} frame={frame} />
  </Base>
);

const BucketsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="buckets" fogOp={0.44} moonX={1480}>
    {/* Shack cedar side wall on left */}
    <rect x={80} y={140} width={540} height={780} fill="url(#cedarWall)" stroke="#100d0b" strokeWidth={9} />
    {Array.from({ length: 8 }).map((_, i) => (
      <line key={i} x1={140 + i * 64} y1={140} x2={140 + i * 64} y2={920} stroke="#191410" strokeWidth={5} />
    ))}
    {/* Cracked wooden gathering trough on timber stilts */}
    <rect x={680} y={660} width={44} height={220} fill="#261d16" />
    <rect x={1090} y={660} width={44} height={220} fill="#261d16" />
    <polygon points="635,515 1185,515 1145,675 675,675" fill="#3a2d22" stroke="#140e0a" strokeWidth={8} />
    <ellipse cx={910} cy={515} rx={275} ry={34} fill="#1b1510" stroke="#4f3e30" strokeWidth={6} />
    {/* Dry snow and cracked staves */}
    <ellipse cx={910} cy={520} rx={220} ry={18} fill="#b7c9dc" opacity={0.45} />
    <path d="M845,555 L865,610 L852,665 M1020,545 L1004,615" stroke="#0f0b08" strokeWidth={5} fill="none" />
    {/* Galvanized feed pipe plugged solid with milky winter ice */}
    <rect x={540} y={565} width={155} height={42} fill="url(#galvTin)" stroke="#151d26" strokeWidth={5} />
    <ellipse cx={622} cy={586} rx={36} ry={28} fill="url(#icePlug)" stroke="#d6ebff" strokeWidth={4} />
    <polygon points="602,608 616,668 628,608" fill="#cbe3fa" opacity={0.85} />
    <polygon points="628,605 638,650 648,605" fill="#cbe3fa" opacity={0.78} />
    {/* Large foreground rock maple with open empty frosted bucket */}
    <MapleTrunk x={1520} baseY={960} w={175} h={920} bucketSide={0} seed={92} />
    <line x1={1445} y1={520} x2={1360} y2={526} stroke="#5d6b7a" strokeWidth={12} strokeLinecap="round" />
    <SapBucket x={1345} y={615} s={1.95} tilt={-5} lidOpen />
    <Lantern x={420} y={875} s={1.08} frame={frame} />
  </Base>
);

const SugarhouseScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const stepOp = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(frame * 0.04));
  return (
    <Base frame={frame} dur={dur} kind="sugarhouse" fogOp={0.5}>
      <rect x={110} y={95} width={1700} height={855} fill="#141312" stroke="#090807" strokeWidth={10} />
      {Array.from({ length: 16 }).map((_, i) => (
        <line key={i} x1={170 + i * 104} y1={95} x2={170 + i * 104} y2={950} stroke="#221d18" strokeWidth={4} />
      ))}
      {/* Weeping frosted windows */}
      {[1290, 1540].map((wx, i) => (
        <g key={i}>
          <rect x={wx} y={175} width={175} height={240} fill="#17304d" stroke="#0c0a08" strokeWidth={8} />
          <line x1={wx + 88} y1={175} x2={wx + 88} y2={415} stroke="#0c0a08" strokeWidth={6} />
          <line x1={wx} y1={295} x2={wx + 175} y2={295} stroke="#0c0a08" strokeWidth={6} />
          <circle cx={wx + 42} cy={260 + (frame * 0.25 + i * 30) % 120} r={5} fill="#ffb84d" opacity={0.75} />
          <circle cx={wx + 132} cy={220 + (frame * 0.2 + i * 45) % 150} r={4} fill="#ffb84d" opacity={0.7} />
        </g>
      ))}
      {/* Hanging sugarhouse tools: carved sap yoke, brass skimmers, grading tubes */}
      <g transform="translate(1490 505)">
        <path d="M-190,10 Q-95,-42 0,-18 Q95,-42 190,10 L178,34 Q95,-6 0,14 Q-95,-6 -178,34 Z" fill="#4f3923" stroke="#181008" strokeWidth={5} />
      </g>
      {[1270, 1345, 1420].map((tx, i) => {
        const sway = Math.sin(frame * 0.035 + i * 1.4) * 2.5;
        return (
          <g key={i} transform={`translate(${tx} 565) rotate(${sway})`}>
            <line x1={0} y1={0} x2={0} y2={135} stroke="url(#brassMetal)" strokeWidth={8} strokeLinecap="round" />
            <ellipse cx={0} cy={156} rx={28} ry={22} fill="url(#brassMetal)" stroke="#241808" strokeWidth={4} />
            <circle cx={-9} cy={152} r={3} fill="#1a1208" /><circle cx={9} cy={152} r={3} fill="#1a1208" /><circle cx={0} cy={164} r={3} fill="#1a1208" />
          </g>
        );
      })}
      {/* Plank walkway floor */}
      <polygon points="880,950 1810,950 1750,740 1050,740" fill="#261d16" stroke="#100b08" strokeWidth={6} />
      <line x1={1050} y1={805} x2={1775} y2={805} stroke="#16100c" strokeWidth={4} />
      <line x1={965} y1={875} x2={1795} y2={875} stroke="#16100c" strokeWidth={4} />
      {/* Two glistening wet boot prints fading on dry floorboards */}
      <g opacity={stepOp}>
        <ellipse cx={1245} cy={835} rx={38} ry={16} fill="#6ea0c9" transform="rotate(-12 1245 835)" />
        <ellipse cx={1292} cy={828} rx={16} ry={13} fill="#6ea0c9" transform="rotate(-12 1292 828)" />
        <ellipse cx={1395} cy={792} rx={36} ry={15} fill="#6ea0c9" transform="rotate(-8 1395 792)" />
        <ellipse cx={1440} cy={788} rx={15} ry={12} fill="#6ea0c9" transform="rotate(-8 1440 788)" />
      </g>
      {/* Glowing steaming evaporator on left-center */}
      <EvaporatorUnit x={630} y={640} s={0.95} frame={frame} boiling />
      <Lantern x={1095} y={865} s={1.05} frame={frame} />
    </Base>
  );
};

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.38}>
    {/* Heavy timber workbench */}
    <rect x={140} y={130} width={1640} height={810} fill="#191410" stroke="#0c0907" strokeWidth={10} />
    <rect x={170} y={640} width={1580} height={290} fill="#2e2116" stroke="#120c08" strokeWidth={8} />
    <line x1={170} y1={720} x2={1750} y2={720} stroke="#1e150e" strokeWidth={4} />
    <line x1={170} y1={815} x2={1750} y2={815} stroke="#1e150e" strokeWidth={4} />
    {/* Open canvas-bound boiling ledger */}
    <g transform="translate(725 485) rotate(-2)">
      <rect x={-460} y={-250} width={920} height={500} rx={12} fill="#3c2f24" stroke="#140e09" strokeWidth={8} />
      <rect x={-436} y={-230} width={432} height={460} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-230} width={432} height={460} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-230} x2={0} y2={230} stroke="#6e5e44" strokeWidth={7} />
      <text x={-220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={2} fill="#33261a">ALDRIDGE BOIL LOG</text>
      <text x={220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={2} fill="#243554">JANUARY ENTRIES</text>
      {["MAR 1958 - 44 GAL", "MAR 1964 - 51 GAL", "APR 1969 - 38 GAL", "JAN 3, 1971 - EZRA", "FIREBOX SEALED"].map((l, i) => (
        <g key={i}>
          <line x1={-405} y1={-118 + i * 64} x2={-35} y2={-118 + i * 64} stroke="#b3a37f" strokeWidth={2} />
          <text x={-398} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={24} fill={i >= 3 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["JAN 3, 1972 - 12 GAL", "JAN 3, 1998 - 14 GAL", "JAN 3, 2026 - 11 GAL", "JAN 3, 2027 - TONIGHT", "TASTER: __________"].map((l, i) => (
        <g key={i}>
          <line x1={35} y1={-118 + i * 64} x2={405} y2={-118 + i * 64} stroke="#9fb1c9" strokeWidth={2} />
          <text x={42} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={24} fill="#213b66">{l}</text>
        </g>
      ))}
    </g>
    {/* Pinned rules card under brass hydrometer on right */}
    <g transform="translate(1455 470) rotate(3)">
      <rect x={-235} y={-195} width={470} height={390} rx={8} fill="url(#paper)" stroke="#4f402a" strokeWidth={5} />
      <text x={0} y={-132} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2} fill="#33261a">THREE RULES</text>
      <line x1={-200} y1={-106} x2={200} y2={-106} stroke="#8a7a5c" strokeWidth={3} />
      <text x={-198} y={-44} fontFamily="Georgia,serif" fontSize={25} fill="#2d334c">1. Never tap before March</text>
      <text x={-198} y={18} fontFamily="Georgia,serif" fontSize={25} fill="#2d334c">2. Never vent after dark</text>
      <text x={-198} y={80} fontFamily="Georgia,serif" fontSize={25} fill="#2d334c">3. Never taste Jan. syrup</text>
      <text x={0} y={152} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} fill="#8c2b22">— HARLAN ALDRIDGE</text>
      {/* Heavy brass hydrometer tube lying across top */}
      <g transform="translate(40 -175) rotate(-14)">
        <rect x={-150} y={-20} width={300} height={40} rx={18} fill="url(#brassMetal)" stroke="#2b1e0a" strokeWidth={5} />
        <rect x={115} y={-14} width={44} height={28} rx={6} fill="#7d5c20" stroke="#2b1e0a" strokeWidth={4} />
      </g>
    </g>
    <Lantern x={275} y={825} s={1.08} frame={frame} />
  </Base>
);

const SteamScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const yankL = Math.sin(frame * 0.24) * 14;
  const yankR = Math.sin(frame * 0.28 + 1.1) * 16;
  return (
    <Base frame={frame} dur={dur} kind="steam" fogOp={0.62}>
      {/* Upward dramatic perspective into sugarhouse rafters & peaked cupola */}
      <rect x={90} y={60} width={1740} height={920} fill="#101722" />
      {/* Sloped timber rafters converging toward roof cupola */}
      <polygon points="90,560 720,175 1200,175 1830,560 1830,980 90,980" fill="#171411" stroke="#0a0807" strokeWidth={10} />
      {[-540, -320, -120, 120, 320, 540].map((dx, i) => (
        <line key={i} x1={960 + dx * 0.42} y1={185} x2={960 + dx * 1.45} y2={620} stroke="#2b221a" strokeWidth={24} />
      ))}
      {/* Closed wooden roof cupola louvers overhead */}
      <rect x={685} y={105} width={550} height={155} fill="#231c16" stroke="#0d0a08" strokeWidth={9} />
      {Array.from({ length: 6 }).map((_, i) => (
        <g key={i}>
          <rect x={712} y={124 + i * 21} width={496} height={13} fill="#15100c" />
          <line x1={716} y1={139 + i * 21} x2={1204} y2={139 + i * 21} stroke="#d9e7f7" strokeWidth={3} opacity={0.55 * pulse(frame, i)} />
        </g>
      ))}
      {/* Two iron vent chains rattling and straining downward */}
      {[795, 1125].map((cx, idx) => {
        const yank = idx === 0 ? yankL : yankR;
        return (
          <g key={idx}>
            {Array.from({ length: 14 }).map((_, j) => {
              const lx = cx + Math.sin(j * 0.45 + frame * 0.22 + idx) * (j * 0.9);
              const ly = 262 + j * 34 + yank * (j / 14);
              return <ellipse key={j} cx={lx} cy={ly} rx={9} ry={18} fill="none" stroke="#8595a6" strokeWidth={5} />;
            })}
            <circle cx={cx + Math.sin(frame * 0.22 + idx) * 10} cy={748 + yank} r={24} fill="none" stroke="#a6b6c7" strokeWidth={8} />
          </g>
        );
      })}
      {/* Intense amber pan glow from below + billowing steam clouds */}
      <circle cx={960} cy={950} r={540} fill="url(#amberGlow)" opacity={0.85 * pulse(frame, 4)} />
      <SteamPlumes x={960} y={880} frame={frame} count={16} spread={820} height={680} warm op={0.72} />
      <SteamPlumes x={960} y={760} frame={frame + 40} count={12} spread={640} height={540} op={0.55} />
      <Lantern x={315} y={890} s={1.0} frame={frame} />
    </Base>
  );
};

const DrawcanScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const dropY = (frame * 2.2) % 95;
  const ribbonW = 18 + Math.sin(frame * 0.14) * 2.5;
  return (
    <Base frame={frame} dur={dur} kind="drawcan" fogOp={0.44}>
      <rect x={120} y={100} width={1680} height={850} fill="#141312" stroke="#0a0908" strokeWidth={10} />
      <circle cx={960} cy={560} r={420} fill="url(#amberGlow)" opacity={0.72 * pulse(frame, 3.1)} />
      {/* Front corner of stainless finishing pan */}
      <rect x={120} y={195} width={775} height={240} rx={8} fill="url(#galvTin)" stroke="#111821" strokeWidth={9} />
      <rect x={120} y={435} width={740} height={360} fill="url(#steelArch)" stroke="#0d1118" strokeWidth={9} />
      {/* Brass draw-off valve turned open a quarter inch */}
      <rect x={890} y={295} width={135} height={44} rx={8} fill="url(#brassMetal)" stroke="#241808" strokeWidth={6} />
      <rect x={978} y={325} width={40} height={54} rx={6} fill="url(#brassMetal)" stroke="#241808" strokeWidth={5} />
      <g transform="translate(950 282) rotate(26)">
        <rect x={-14} y={-64} width={28} height={68} rx={8} fill="url(#brassMetal)" stroke="#241808" strokeWidth={5} />
        <rect x={-48} y={-74} width={96} height={22} rx={10} fill="#d9b159" stroke="#241808" strokeWidth={5} />
      </g>
      {/* Pouring dark amber syrup ribbon */}
      <path d={`M${998 - ribbonW / 2},378 Q${998 - 6},495 ${998 - ribbonW * 0.4},610 L${998 + ribbonW * 0.4},610 Q${998 + 6},495 ${998 + ribbonW / 2},378 Z`} fill="url(#syrupGrad)" />
      <line x1={994} y1={386} x2={994} y2={602} stroke="#ffe3a3" strokeWidth={4} opacity={0.75} />
      {/* Wooden stool */}
      <rect x={810} y={825} width={410} height={38} rx={6} fill="#362618" stroke="#140d08" strokeWidth={6} />
      <rect x={855} y={863} width={40} height={115} fill="#24180f" />
      <rect x={1135} y={863} width={40} height={115} fill="#24180f" />
      {/* Tin draw-off can */}
      <rect x={865} y={565} width={290} height={260} rx={12} fill="url(#galvTin)" stroke="#131b24" strokeWidth={8} />
      <ellipse cx={1010} cy={565} rx={145} ry={34} fill="#3e1b08" stroke="#7c91a8" strokeWidth={7} />
      <ellipse cx={1010} cy={572} rx={122} ry={22} fill="#c46616" opacity={0.9} />
      <ellipse cx={998} cy={574} rx={32 + Math.sin(frame * 0.16) * 6} ry={8} fill="#ffb84d" opacity={0.85} />
      {/* Tin tasting ladle balanced temptingly across the rim */}
      <g transform="translate(1155 552) rotate(-14)">
        <line x1={-40} y1={16} x2={265} y2={-64} stroke="url(#galvTin)" strokeWidth={14} strokeLinecap="round" />
        <path d="M-92,16 Q-42,74 8,16 Z" fill="url(#galvTin)" stroke="#18222e" strokeWidth={5} />
        <ellipse cx={-42} cy={16} rx={48} ry={12} fill="#8a3f0c" />
      </g>
      <circle cx={1112} cy={584 + dropY} r={6} fill="#ffb84d" opacity={1 - dropY / 95} />
      <SteamPlumes x={1010} y={540} frame={frame} count={7} spread={180} height={210} warm op={0.5} />
      <Lantern x={335} y={875} s={1.05} frame={frame} />
    </Base>
  );
};

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="certificate" dawn fogOp={0.28}>
    {/* Quiet sugar shack at pale winter dawn — no steam, cold windows */}
    <SugarShackBuilding x={520} y={670} s={0.74} frame={frame} lit={false} steaming={false} />
    {/* Closed ledger bound with wired lead state seal */}
    <g transform="translate(1070 765) rotate(-5)">
      <rect x={-180} y={-95} width={360} height={190} rx={10} fill="#36291f" stroke="#120c08" strokeWidth={7} />
      <line x1={-145} y1={-95} x2={-145} y2={95} stroke="#1f1610" strokeWidth={6} />
      <rect x={-110} y={-44} width={245} height={58} fill="none" stroke="#a33327" strokeWidth={5} />
      <text x={12} y={-6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} fill="#a33327">OUT OF SEASON - VOID</text>
      {/* Wired silver lead inspection tag */}
      <path d="M180,-12 Q235,12 220,66" fill="none" stroke="#c8d6e6" strokeWidth={5} />
      <circle cx={218} cy={72} r={22} fill="#95a7ba" stroke="#2d3845" strokeWidth={5} />
      <text x={218} y={78} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} fill="#182029">VT</text>
    </g>
    {/* Official State Agricultural Certification Form dated strictly March 15 */}
    <DocumentCard
      x={1360}
      y={445}
      s={0.96}
      rot={2}
      title="STATE SUGARBUSH CERTIFICATE"
      lines={["BLACKPINE HILLS, VERMONT", "ALDRIDGE SUGARBUSH", "LAWFUL SEASONAL RUN ONLY"]}
      stamp="MARCH 15 - SEASONAL RUN"
      stampColor="#2f6630"
    />
    <Lantern x={270} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "sugarbush": return <SugarbushScene frame={frame} dur={dur} />;
      case "shack": return <ShackScene frame={frame} dur={dur} />;
      case "evaporator": return <EvaporatorScene frame={frame} dur={dur} />;
      case "buckets": return <BucketsScene frame={frame} dur={dur} />;
      case "sugarhouse": return <SugarhouseScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "steam": return <SteamScene frame={frame} dur={dur} />;
      case "drawcan": return <DrawcanScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <ShackScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-sugarshack.webp")} style={{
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
