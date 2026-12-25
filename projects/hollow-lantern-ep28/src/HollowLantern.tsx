import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep28 — The Old Gristmill on Tanner Creek Where the Millstone Turns With No Water.
// Night File 2.5D layered parallax fog/forest + frozen January stone gristmill in central Pennsylvania.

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
  creek: [26, -24, -10, 12, 1.01, 1.09],
  mill: [-22, 24, 14, -14, 1.01, 1.1],
  wheel: [22, -20, -12, 10, 1.02, 1.11],
  millstone: [-24, 22, 10, -10, 1.01, 1.09],
  millhouse: [18, -18, -8, 10, 1.01, 1.08],
  ledger: [-18, 18, 12, -10, 1.01, 1.09],
  flour: [14, -16, 20, -20, 1.02, 1.11],
  sluice: [-24, 24, -14, 12, 1.01, 1.11],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.mill;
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
    <radialGradient id="flourGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff4d8" stopOpacity="0.65" /><stop offset="55%" stopColor="#ffb84d" stopOpacity="0.24" /><stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="fieldstone" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#262d36" /><stop offset="48%" stopColor="#414b57" /><stop offset="100%" stopColor="#1d232b" />
    </linearGradient>
    <linearGradient id="oakTimber" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#291f17" /><stop offset="50%" stopColor="#453426" /><stop offset="100%" stopColor="#1f1711" />
    </linearGradient>
    <linearGradient id="graniteStone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#909aa6" /><stop offset="48%" stopColor="#65707d" /><stop offset="100%" stopColor="#3c444f" />
    </linearGradient>
    <linearGradient id="ironMetal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1c222b" /><stop offset="48%" stopColor="#3c4654" /><stop offset="100%" stopColor="#161b22" />
    </linearGradient>
    <linearGradient id="rustIron" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#6e432e" /><stop offset="50%" stopColor="#472d22" /><stop offset="100%" stopColor="#241916" />
    </linearGradient>
    <linearGradient id="burlapGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#bfa57a" /><stop offset="55%" stopColor="#8c734d" /><stop offset="100%" stopColor="#524129" />
    </linearGradient>
    <linearGradient id="wheatGold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f5d57a" /><stop offset="55%" stopColor="#d4a03c" /><stop offset="100%" stopColor="#8a5f18" />
    </linearGradient>
    <linearGradient id="iceGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#eef6ff" /><stop offset="55%" stopColor="#9ec2e6" /><stop offset="100%" stopColor="#5b82ab" />
    </linearGradient>
    <linearGradient id="pondIce" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0f233b" /><stop offset="55%" stopColor="#1b3654" /><stop offset="100%" stopColor="#29486b" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 28, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(73);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 128 }) => {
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
  const rnd = mulberry32(202728);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={43} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={91} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep28 Tanner Creek Stone Gristmill Components ----------

const WaterwheelAssembly: React.FC<{ x: number; y: number; s: number; icicles?: boolean }> =
  ({ x, y, s, icicles = true }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Outer oak shrouds and rim */}
      <circle cx={0} cy={0} r={215} fill="none" stroke="url(#oakTimber)" strokeWidth={34} />
      <circle cx={0} cy={0} r={168} fill="none" stroke="#2c2118" strokeWidth={18} />
      <circle cx={0} cy={0} r={232} fill="none" stroke="#120e0a" strokeWidth={6} />
      {/* 12 oak spokes and snow-packed wooden buckets */}
      {Array.from({ length: 12 }).map((_, i) => {
        const ang = (i * 30 * Math.PI) / 180;
        const x1 = Math.cos(ang) * 38;
        const y1 = Math.sin(ang) * 38;
        const x2 = Math.cos(ang) * 218;
        const y2 = Math.sin(ang) * 218;
        const bx = Math.cos(ang) * 192;
        const by = Math.sin(ang) * 192;
        return (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#36281d" strokeWidth={13} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#17110c" strokeWidth={3} />
            <g transform={`translate(${bx} ${by}) rotate(${i * 30 + 20})`}>
              <rect x={-10} y={-24} width={20} height={48} rx={3} fill="#4a3829" stroke="#15100b" strokeWidth={3} />
              <rect x={-7} y={-18} width={14} height={14} rx={2} fill="#cddceb" opacity={0.82} />
            </g>
          </g>
        );
      })}
      {/* Seized rusty iron center hub and shaft */}
      <circle cx={0} cy={0} r={46} fill="url(#rustIron)" stroke="#140d0a" strokeWidth={7} />
      <circle cx={0} cy={0} r={22} fill="#212730" stroke="#7d4a31" strokeWidth={5} />
      {/* Hanging bluish winter icicles frozen solid onto lower wheel */}
      {icicles && (
        <g opacity={0.88}>
          <polygon points="-165,148 -154,268 -142,158" fill="url(#iceGrad)" />
          <polygon points="-112,188 -96,315 -80,198" fill="url(#iceGrad)" />
          <polygon points="-46,216 -32,340 -16,222" fill="url(#iceGrad)" />
          <polygon points="18,220 34,352 48,216" fill="url(#iceGrad)" />
          <polygon points="84,196 102,312 116,184" fill="url(#iceGrad)" />
          <polygon points="145,152 160,256 172,138" fill="url(#iceGrad)" />
          <polygon points="-216,38 -204,132 -192,48" fill="url(#iceGrad)" />
          <polygon points="196,42 210,145 222,36" fill="url(#iceGrad)" />
        </g>
      )}
    </g>
  );

const GristmillBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean }> =
  ({ x, y, s, frame, lit = true }) => {
    const glow = flicker(frame, 3.7);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Dry snow-choked timber headrace flume on trestle from left */}
        <rect x={-640} y={-88} width={355} height={54} fill="url(#oakTimber)" stroke="#120e0a" strokeWidth={6} />
        <polygon points="-648,-88 -285,-88 -285,-72 -648,-72" fill="#d0deed" opacity={0.92} />
        {[-585, -475, -365].map((px, i) => (
          <g key={i}>
            <line x1={px} y1={-34} x2={px - 14} y2={235} stroke="#261d16" strokeWidth={18} />
            <line x1={px + 28} y1={-34} x2={px + 42} y2={235} stroke="#1d1610" strokeWidth={14} />
            <line x1={px - 10} y1={85} x2={px + 34} y2={40} stroke="#2b2119" strokeWidth={8} />
          </g>
        ))}
        {/* Three-story rough fieldstone millhouse */}
        <rect x={-295} y={-285} width={660} height={520} fill="url(#fieldstone)" stroke="#11161d" strokeWidth={9} />
        {/* Fieldstone masonry courses */}
        {Array.from({ length: 11 }).map((_, r) => (
          <g key={r}>
            <line x1={-290} y1={-235 + r * 44} x2={360} y2={-235 + r * 44} stroke="#1c222b" strokeWidth={3.5} opacity={0.68} />
            {Array.from({ length: 7 }).map((__, c) => {
              const vx = -245 + c * 92 + (r % 2 === 0 ? 0 : 42);
              return vx < 345 ? <line key={c} x1={vx} y1={-279 + r * 44} x2={vx} y2={-235 + r * 44} stroke="#1c222b" strokeWidth={3} opacity={0.55} /> : null;
            })}
          </g>
        ))}
        {/* Steep slate gable roof with snow cap */}
        <polygon points="-355,-280 35,-495 425,-280" fill="#1e252e" stroke="#0d1117" strokeWidth={9} />
        <polygon points="-364,-286 35,-508 434,-286 410,-266 35,-476 -340,-266" fill="#cddbea" opacity={0.92} />
        {/* Cold unlit iron stovepipe */}
        <rect x={230} y={-530} width={36} height={160} fill="#1d232b" stroke="#0b0f14" strokeWidth={5} />
        <rect x={220} y={-542} width={56} height={15} rx={3} fill="#363e4a" stroke="#0b0f14" strokeWidth={4} />
        {/* Boarded upper casement windows */}
        {[-185, 115].map((wx, i) => (
          <g key={i}>
            <rect x={wx} y={-225} width={116} height={135} fill="#151b24" stroke="#0c1017" strokeWidth={7} />
            <rect x={wx + 8} y={-216} width={100} height={24} fill="#36281c" stroke="#140e0a" strokeWidth={3} />
            <rect x={wx + 8} y={-186} width={100} height={24} fill="#302419" stroke="#140e0a" strokeWidth={3} />
            <rect x={wx + 8} y={-156} width={100} height={24} fill="#36281c" stroke="#140e0a" strokeWidth={3} />
            <rect x={wx + 8} y={-126} width={100} height={24} fill="#2b2017" stroke="#140e0a" strokeWidth={3} />
            <rect x={wx - 6} y={-92} width={128} height={14} fill="#c4d3e3" opacity={0.85} />
          </g>
        ))}
        {/* Second-story hoist gable shutter */}
        <rect x={-18} y={-378} width={106} height={102} fill="#261c14" stroke="#0e0a07" strokeWidth={6} />
        <line x1={35} y1={-378} x2={35} y2={-276} stroke="#140f0a" strokeWidth={4} />
        <line x1={35} y1={-425} x2={35} y2={-382} stroke="#36281d" strokeWidth={12} />
        {/* Heavy oak loading door with iron hasp & rusted padlock */}
        <rect x={-52} y={-18} width={144} height={253} fill="#281d15" stroke="#0f0b08" strokeWidth={8} />
        <line x1={-16} y1={-18} x2={-16} y2={235} stroke="#17100b" strokeWidth={4} />
        <line x1={20} y1={-18} x2={20} y2={235} stroke="#17100b" strokeWidth={4} />
        <line x1={56} y1={-18} x2={56} y2={235} stroke="#17100b" strokeWidth={4} />
        <rect x={60} y={102} width={22} height={28} rx={4} fill="url(#rustIron)" stroke="#120c08" strokeWidth={3} />
        {/* Cracked basement slit pulsing warm amber */}
        {lit && <circle cx={215} cy={145} r={165} fill="url(#amberGlow)" opacity={0.62 * glow} />}
        <rect x={165} y={122} width={104} height={46} rx={4} fill={lit ? "#ffb84d" : "#111924"} opacity={lit ? 0.9 * glow : 0.95} stroke="#0e131a" strokeWidth={7} />
        <line x1={200} y1={122} x2={200} y2={168} stroke="#0e131a" strokeWidth={5} />
        <line x1={234} y1={122} x2={234} y2={168} stroke="#0e131a" strokeWidth={5} />
        {/* Frozen overshot waterwheel braced against the left stone wall */}
        <WaterwheelAssembly x={-315} y={62} s={0.72} icicles />
      </g>
    );
  };

const MillstoneUnit: React.FC<{ x: number; y: number; s: number; frame: number; turning?: boolean; trembling?: boolean }> =
  ({ x, y, s, frame, turning = true, trembling = false }) => {
    const angle = turning ? -(frame * (trembling ? 0.95 : 0.35)) % 360 : 0;
    const shakeX = trembling ? Math.sin(frame * 1.4) * 3.5 : 0;
    const shakeY = trembling ? Math.cos(frame * 1.7) * 2.2 : 0;
    return (
      <g transform={`translate(${x + shakeX} ${y + shakeY}) scale(${s})`}>
        {turning && <circle cx={0} cy={-40} r={340} fill="url(#flourGlow)" opacity={(trembling ? 0.85 : 0.52) * pulse(frame, 1.9)} />}
        {/* Uncoupled motionless iron drive spindle hanging beneath the floor cut */}
        <rect x={-16} y={135} width={32} height={175} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={5} />
        <rect x={-52} y={208} width={104} height={28} rx={4} fill="url(#rustIron)" stroke="#0d1117" strokeWidth={5} />
        <line x1={-40} y1={182} x2={40} y2={182} stroke="#8595a6" strokeWidth={3} strokeDasharray="8 6" opacity={0.65} />
        {/* White flour ring dusting the oak floor around the vat */}
        <ellipse cx={0} cy={176} rx={360} ry={78} fill="none" stroke="#f2eee4" strokeWidth={trembling ? 36 : 24} opacity={0.84} />
        <ellipse cx={0} cy={176} rx={360} ry={78} fill="none" stroke="#ffffff" strokeWidth={trembling ? 14 : 9} opacity={0.92} filter="url(#blur6)" />
        {/* Timber millstone curb base */}
        <path d="M-245,-12 L-245,130 A245,62 0 0,0 245,130 L245,-12 Z" fill="url(#oakTimber)" stroke="#140f0b" strokeWidth={8} />
        {[-180, -110, -40, 40, 110, 180].map((sx, i) => (
          <line key={i} x1={sx} y1={24} x2={sx} y2={155} stroke="#1a130e" strokeWidth={4} opacity={0.65} />
        ))}
        {/* Iron tension hoops around curb */}
        <path d="M-245,42 A245,58 0 0,0 245,42" fill="none" stroke="url(#ironMetal)" strokeWidth={12} />
        <path d="M-245,108 A245,58 0 0,0 245,108" fill="none" stroke="url(#ironMetal)" strokeWidth={12} />
        {/* Rotating upper granite buhr runner stone visible inside open curb top */}
        <g transform="translate(0 -12) scale(1 0.38)">
          <circle cx={0} cy={0} r={228} fill="url(#graniteStone)" stroke={trembling ? "#ffb84d" : "#242b33"} strokeWidth={trembling ? 14 : 10} />
          <g transform={`rotate(${angle})`}>
            {Array.from({ length: 16 }).map((_, i) => {
              const a = (i * 22.5 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={Math.cos(a) * 58}
                  y1={Math.sin(a) * 58}
                  x2={Math.cos(a + 0.25) * 214}
                  y2={Math.sin(a + 0.25) * 214}
                  stroke="#363e47"
                  strokeWidth={7}
                  strokeLinecap="round"
                />
              );
            })}
            <circle cx={0} cy={0} r={195} fill="none" stroke="#a6b0bc" strokeWidth={5} strokeDasharray="18 14" opacity={0.75} />
          </g>
          {/* Central stone eye */}
          <circle cx={0} cy={0} r={52} fill="#14181f" stroke="#2c333d" strokeWidth={8} />
        </g>
        {/* Timber horse frame & bare empty wooden grain hopper above */}
        <line x1={-175} y1={-32} x2={-135} y2={-230} stroke="#36281c" strokeWidth={18} />
        <line x1={175} y1={-32} x2={135} y2={-230} stroke="#36281c" strokeWidth={18} />
        <rect x={-155} y={-236} width={310} height={24} fill="#2d2117" stroke="#120d09" strokeWidth={5} />
        <polygon points="-135,-360 135,-360 66,-195 -66,-195" fill="#4f3b29" stroke="#17110b" strokeWidth={8} />
        <ellipse cx={0} cy={-360} rx={135} ry={22} fill="#1b140e" stroke="#695039" strokeWidth={6} />
        {/* Empty hopper shoe */}
        <polygon points="-38,-195 38,-195 24,-142 -24,-142" fill="#3a2b1d" stroke="#140e0a" strokeWidth={5} />
        {/* Wooden meal spout on right sifting fresh white flour */}
        <polygon points="228,45 342,96 326,128 214,82" fill="#4a3828" stroke="#15100b" strokeWidth={6} />
        {turning && (
          <g>
            <path d="M326,118 Q336,154 334,178 L352,178 Q350,150 340,115 Z" fill="#f5f2ea" opacity={0.85} />
            {Array.from({ length: 10 }).map((_, i) => {
              const t = ((frame * 0.03 + i / 10) % 1);
              const px = 332 + Math.sin(frame * 0.08 + i * 1.9) * 16;
              const py = 116 + t * 68;
              return <circle key={i} cx={px} cy={py} r={2.5 + (i % 3)} fill="#ffffff" opacity={0.9 - t * 0.6} />;
            })}
          </g>
        )}
      </g>
    );
  };

const DocumentCard: React.FC<{ x: number; y: number; s: number; rot?: number; title: string; lines: string[]; stamp: string; stampColor?: string }> =
  ({ x, y, s, rot = 0, title, lines, stamp, stampColor = "#a33327" }) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-330} y={-230} width={660} height={460} rx={10} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-166} textAnchor="middle" fontFamily="Georgia,serif" fontSize={34} letterSpacing={2.5} fill="#33261a">{title}</text>
      <line x1={-290} y1={-138} x2={290} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
      {lines.map((l, i) => (
        <g key={i}>
          <line x1={-290} y1={-82 + i * 62} x2={290} y2={-82 + i * 62} stroke="#b3a37f" strokeWidth={2} />
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={29} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 10 148)">
        <rect x={-255} y={108} width={530} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={10} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep28 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "MILL" },
    { x: 775, y: 308, r: 2, label: "WHEEL" },
    { x: 1145, y: 335, r: -2, label: "STONE" },
    { x: 1515, y: 308, r: 2.5, label: "LEDGER" },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={54} letterSpacing={5} fill="#e8dfc8">CASE FILE - THE TURNING STONE</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && <g transform="translate(14 34) scale(0.22)"><GristmillBuilding x={0} y={0} s={1} frame={frame} /></g>}
            {i === 1 && <g transform="translate(0 4) scale(0.38)"><WaterwheelAssembly x={0} y={0} s={1} icicles /></g>}
            {i === 2 && <g transform="translate(0 18) scale(0.28)"><MillstoneUnit x={0} y={0} s={1} frame={frame} /></g>}
            {i === 3 && (
              <g transform="translate(0 2) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="GRIST LEDGER" lines={["JAN 5, 1968 - ARTHUR", "JAN 5, 2027 - GRIND", "NEXT MILLER: ______"]} stamp="WATERLESS TURN" />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={2.5} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={32} letterSpacing={1.5} fill="#33261a">GIDEON VARNER&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">1. Never feed the hopper in ice</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">2. Never step inside the flour ring</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">3. Never stop the stone bare-handed</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={closing ? 30 : 34} letterSpacing={1.4} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "WATERLESS MONUMENT FILED" : "STAY OUTSIDE THE RING"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const CreekScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const orbit = frame * 0.012;
  const orbX = 1040 + Math.cos(orbit) * 340;
  const orbY = 745 + Math.sin(orbit) * 62;
  const orbPulse = pulse(frame, 2.7);
  return (
    <Base frame={frame} dur={dur} kind="creek" fogOp={0.5} moonX={1510}>
      {/* Wide frozen millpond and curving Tanner Creek channel */}
      <path d="M-220,940 Q320,860 660,720 Q980,625 1440,665 Q1760,695 2120,765 L2120,1040 Q1580,995 1020,985 Q420,975 -220,1080 Z" fill="url(#pondIce)" stroke="#6c89a8" strokeWidth={5} />
      {/* Ice stress fractures and moon reflection */}
      <path d="M480,820 L690,775 L820,810 M1150,740 L1380,715 L1520,760" stroke="#7ea2c4" strokeWidth={3} fill="none" opacity={0.48} />
      <ellipse cx={1485} cy={740} rx={74} ry={16} fill="#dce8f5" opacity={0.28} />
      {/* Distant dark stone gristmill silhouette on the far upper bank */}
      <g transform="translate(1240 592) scale(0.28)" opacity={0.85}>
        <GristmillBuilding x={0} y={0} s={1} frame={frame} lit={false} />
      </g>
      {/* Snow-covered towpath bank and frosted reeds in left foreground */}
      <path d="M-240,785 Q240,810 540,945 L540,1140 L-240,1140 Z" fill="#899eb5" opacity={0.85} />
      {[120, 165, 225, 310, 385, 445].map((rx, i) => (
        <g key={i}>
          <line x1={rx} y1={910 + (i % 3) * 20} x2={rx + (i % 2 === 0 ? 18 : -16)} y2={785 + (i % 3) * 18} stroke="#233245" strokeWidth={6} strokeLinecap="round" />
          <ellipse cx={rx + (i % 2 === 0 ? 18 : -16)} cy={785 + (i % 3) * 18} rx={7} ry={18} fill="#364659" />
        </g>
      ))}
      {/* Solitary disembodied amber lantern glow circling slowly around the millpond rim */}
      <ellipse cx={orbX} cy={orbY + 52} rx={96} ry={22} fill="url(#amberGlow)" opacity={0.45 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={115} fill="url(#amberGlow)" opacity={0.82 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={22} fill="#ffe9b0" opacity={0.95 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={10} fill="#ffffff" opacity={0.9} />
      {/* Surveyor's lantern along the snowy towpath */}
      <Lantern x={305} y={885} s={1.1} frame={frame} />
    </Base>
  );
};

const MillScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="mill" fogOp={0.44} moonX={1580}>
    {/* Frozen Tanner Creek bed beneath the stone mill bank */}
    <path d="M-220,910 Q480,875 980,900 Q1520,925 2120,885 L2120,1120 L-220,1120 Z" fill="url(#pondIce)" opacity={0.9} />
    <path d="M-220,860 Q320,835 640,868 L640,930 L-220,950 Z" fill="#899eb5" opacity={0.8} />
    {/* Rocky limestone bank on right supporting the stone mill */}
    <polygon points="560,720 1980,690 2120,930 520,920" fill="#2d3642" stroke="#141921" strokeWidth={7} />
    <GristmillBuilding x={1055} y={625} s={1.04} frame={frame} lit />
    <Lantern x={300} y={875} s={1.1} frame={frame} />
  </Base>
);

const WheelScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="wheel" fogOp={0.44} moonX={1490}>
    {/* Northern fieldstone mill wall on right */}
    <rect x={1150} y={90} width={770} height={880} fill="url(#fieldstone)" stroke="#11161d" strokeWidth={10} />
    {Array.from({ length: 14 }).map((_, r) => (
      <g key={r}>
        <line x1={1155} y1={145 + r * 58} x2={1920} y2={145 + r * 58} stroke="#1b222b" strokeWidth={4} opacity={0.72} />
        <line x1={1340 + (r % 2) * 90} y1={87 + r * 58} x2={1340 + (r % 2) * 90} y2={145 + r * 58} stroke="#1b222b" strokeWidth={3.5} opacity={0.62} />
      </g>
    ))}
    {/* Stone masonry wheel pit wall and icy steps on left */}
    <polygon points="80,580 510,580 510,980 80,980" fill="#262e38" stroke="#11161d" strokeWidth={9} />
    {[625, 695, 765, 835].map((sy, i) => (
      <g key={i}>
        <rect x={235 + i * 52} y={sy} width={275 - i * 52} height={46} fill="#3a4452" stroke="#151b22" strokeWidth={5} />
        <rect x={235 + i * 52} y={sy} width={275 - i * 52} height={11} fill="#cde0f2" opacity={0.75} />
      </g>
    ))}
    {/* Dry frozen tailrace cobbles below */}
    <rect x={510} y={840} width={700} height={140} fill="#182330" stroke="#0d131a" strokeWidth={7} />
    {[575, 650, 740, 825, 920, 1020, 1110].map((cx, i) => (
      <ellipse key={i} cx={cx} cy={900 + (i % 2) * 22} rx={36 + (i % 3) * 10} ry={18} fill="#394657" stroke="#171f29" strokeWidth={4} />
    ))}
    {/* Seized rusty iron drive axle entering fieldstone wall */}
    <rect x={855} y={456} width={335} height={58} fill="url(#rustIron)" stroke="#140d0a" strokeWidth={7} />
    <ellipse cx={1162} cy={485} rx={26} ry={46} fill="#252c36" stroke="#6e432e" strokeWidth={6} />
    {/* Massive 16-foot frozen oak overshot wheel locked in icicles */}
    <WaterwheelAssembly x={855} y={485} s={1.48} icicles />
    {/* Dry overhead flume spout frozen solid */}
    <rect x={555} y={132} width={390} height={64} fill="url(#oakTimber)" stroke="#120d09" strokeWidth={7} />
    <polygon points="885,196 902,312 918,196" fill="url(#iceGrad)" opacity={0.85} />
    <polygon points="920,196 934,274 946,196" fill="url(#iceGrad)" opacity={0.82} />
    <Lantern x={365} y={850} s={1.12} frame={frame} />
  </Base>
);

const MillstoneScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="millstone" fogOp={0.44}>
    {/* Dark timber millhouse interior */}
    <rect x={110} y={85} width={1700} height={875} fill="#161412" stroke="#0b0908" strokeWidth={10} />
    {Array.from({ length: 17 }).map((_, i) => (
      <line key={i} x1={160 + i * 98} y1={85} x2={160 + i * 98} y2={960} stroke="#231e19" strokeWidth={4} opacity={0.75} />
    ))}
    {/* Frosted casement window showing night-blue winter sky */}
    <rect x={190} y={195} width={210} height={265} fill="#132942" stroke="#0c0a08" strokeWidth={9} />
    <line x1={295} y1={195} x2={295} y2={460} stroke="#0c0a08" strokeWidth={6} />
    <line x1={190} y1={328} x2={400} y2={328} stroke="#0c0a08" strokeWidth={6} />
    {/* Scarred oak plank deck */}
    <rect x={110} y={690} width={1700} height={270} fill="#281e16" stroke="#110c08" strokeWidth={6} />
    {[745, 815, 890].map((py, i) => (
      <line key={i} x1={110} y1={py} x2={1810} y2={py} stroke="#17110c" strokeWidth={4} />
    ))}
    {/* Turning granite buhrstone with empty hopper, uncoupled spindle & white flour ring */}
    <MillstoneUnit x={995} y={625} s={1.12} frame={frame} turning />
    <Lantern x={335} y={870} s={1.06} frame={frame} />
  </Base>
);

const MillhouseScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const printOp = 0.55 + 0.35 * Math.sin(frame * 0.045);
  return (
    <Base frame={frame} dur={dur} kind="millhouse" fogOp={0.46}>
      {/* Timber millhouse walls & whitewashed vertical posts */}
      <rect x={110} y={90} width={1700} height={860} fill="#151412" stroke="#0a0908" strokeWidth={10} />
      {[340, 860, 1260, 1680].map((px, i) => (
        <rect key={i} x={px} y={90} width={44} height={860} fill="#2e2923" stroke="#120f0c" strokeWidth={5} />
      ))}
      {/* Hanging stiff canvas bolting cloths on upper beam */}
      {[1340, 1455, 1570].map((cx, i) => {
        const sway = Math.sin(frame * 0.03 + i * 1.3) * 2.2;
        return (
          <g key={i} transform={`translate(${cx} 165) rotate(${sway})`}>
            <rect x={-38} y={0} width={76} height={195} rx={4} fill="#cfc6b2" stroke="#453d30" strokeWidth={5} opacity={0.85} />
            <line x1={-22} y1={22} x2={-22} y2={175} stroke="#9c927d" strokeWidth={3} />
            <line x1={20} y1={22} x2={20} y2={175} stroke="#9c927d" strokeWidth={3} />
          </g>
        );
      })}
      {/* Iron stone picks & carved wooden meal scoops on wall rack */}
      <rect x={1325} y={435} width={315} height={24} fill="#36281c" stroke="#140e0a" strokeWidth={4} />
      {[1375, 1465, 1560].map((tx, i) => (
        <g key={i} transform={`translate(${tx} 458)`}>
          <line x1={0} y1={0} x2={0} y2={118} stroke="#59432d" strokeWidth={9} strokeLinecap="round" />
          {i < 2 ? (
            <path d="M-38,112 Q0,96 38,112 L28,126 Q0,114 -28,126 Z" fill="url(#ironMetal)" stroke="#12161c" strokeWidth={4} />
          ) : (
            <ellipse cx={0} cy={126} rx={26} ry={34} fill="#6b5035" stroke="#1f150c" strokeWidth={4} />
          )}
        </g>
      ))}
      {/* Oak plank walkway */}
      <polygon points="110,950 1810,950 1760,715 160,715" fill="#261d16" stroke="#100b08" strokeWidth={6} />
      <line x1={140} y1={790} x2={1780} y2={790} stroke="#16100c" strokeWidth={4} />
      <line x1={122} y1={870} x2={1798} y2={870} stroke="#16100c" strokeWidth={4} />
      {/* Turning millstone curb on left-center */}
      <MillstoneUnit x={590} y={640} s={0.92} frame={frame} turning />
      {/* Wooden hopper ladder + untied burlap sack brimming with golden winter wheat */}
      <g transform="translate(1065 510) rotate(-9)">
        <line x1={-34} y1={-190} x2={-34} y2={245} stroke="#4a3726" strokeWidth={14} />
        <line x1={34} y1={-190} x2={34} y2={245} stroke="#4a3726" strokeWidth={14} />
        {[-145, -80, -15, 50, 115, 180].map((ry, i) => (
          <line key={i} x1={-34} y1={ry} x2={34} y2={ry} stroke="#36271a" strokeWidth={10} />
        ))}
      </g>
      {/* Brimming untied burlap wheat sack */}
      <g transform="translate(1205 715)">
        <path d="M-76,95 Q-92,-15 -56,-95 L56,-95 Q92,-15 76,95 Z" fill="url(#burlapGrad)" stroke="#241b10" strokeWidth={7} />
        <ellipse cx={0} cy={-95} rx={58} ry={22} fill="url(#wheatGold)" stroke="#5c4729" strokeWidth={6} />
        <text x={0} y={14} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={2} fill="#362816">VARNER</text>
      </g>
      {/* Two pale white flour boot prints stopping cleanly outside the white ring */}
      <g opacity={printOp}>
        <ellipse cx={975} cy={835} rx={36} ry={15} fill="#efeae0" transform="rotate(-14 975 835)" />
        <ellipse cx={1020} cy={825} rx={15} ry={12} fill="#efeae0" transform="rotate(-14 1020 825)" />
        <ellipse cx={1088} cy={865} rx={36} ry={15} fill="#efeae0" transform="rotate(-8 1088 865)" />
        <ellipse cx={1133} cy={860} rx={15} ry={12} fill="#efeae0" transform="rotate(-8 1133 860)" />
      </g>
      <Lantern x={1485} y={855} s={1.06} frame={frame} />
    </Base>
  );
};

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.38}>
    {/* Heavy sloping oak tally desk */}
    <rect x={140} y={130} width={1640} height={810} fill="#191410" stroke="#0c0907" strokeWidth={10} />
    <rect x={170} y={640} width={1580} height={290} fill="#2e2116" stroke="#120c08" strokeWidth={8} />
    <line x1={170} y1={720} x2={1750} y2={720} stroke="#1e150e" strokeWidth={4} />
    <line x1={170} y1={815} x2={1750} y2={815} stroke="#1e150e" strokeWidth={4} />
    {/* Open leather-bound Varner grist ledger */}
    <g transform="translate(725 485) rotate(-2)">
      <rect x={-460} y={-250} width={920} height={500} rx={12} fill="#3c2f24" stroke="#140e09" strokeWidth={8} />
      <rect x={-436} y={-230} width={432} height={460} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-230} width={432} height={460} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-230} x2={0} y2={230} stroke="#6e5e44" strokeWidth={7} />
      <text x={-220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={2} fill="#33261a">VARNER GRIST LEDGER</text>
      <text x={220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={2} fill="#4a586b">FLOUR-DUST ENTRIES</text>
      {["OCT 1961 - 18 BU", "NOV 1965 - 22 BU", "OCT 1967 - 15 BU", "JAN 5, 1968 - ARTHUR", "MILL SHUTTERED"].map((l, i) => (
        <g key={i}>
          <line x1={-405} y1={-118 + i * 64} x2={-35} y2={-118 + i * 64} stroke="#b3a37f" strokeWidth={2} />
          <text x={-398} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={24} fill={i >= 3 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["JAN 5, 1974 - UNPAID", "JAN 5, 1999 - UNPAID", "JAN 5, 2026 - UNPAID", "JAN 5, 2027 - TONIGHT", "NEXT MILLER: _______"].map((l, i) => (
        <g key={i}>
          <line x1={35} y1={-118 + i * 64} x2={405} y2={-118 + i * 64} stroke="#b3a894" strokeWidth={2} />
          <text x={42} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={23} fill="#4d5c73">{l}</text>
        </g>
      ))}
    </g>
    {/* Folded Gideon Varner rules card weighted by cast-iron scale weight */}
    <g transform="translate(1455 470) rotate(3)">
      <rect x={-235} y={-195} width={470} height={390} rx={8} fill="url(#paper)" stroke="#4f402a" strokeWidth={5} />
      <text x={0} y={-132} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2} fill="#33261a">THREE RULES</text>
      <line x1={-200} y1={-106} x2={200} y2={-106} stroke="#8a7a5c" strokeWidth={3} />
      <text x={-198} y={-44} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">1. Never feed in frozen ice</text>
      <text x={-198} y={18} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">2. Never step in flour ring</text>
      <text x={-198} y={80} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">3. Never stop bare-handed</text>
      <text x={0} y={152} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} fill="#8c2b22">— GIDEON VARNER</text>
      {/* Heavy cast-iron scale weight pinning top corner */}
      <g transform="translate(95 -172)">
        <polygon points="-48,28 -36,-22 36,-22 48,28" fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={5} />
        <circle cx={0} cy={-36} r={16} fill="none" stroke="#3c4654" strokeWidth={7} />
        <text x={0} y={12} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} fill="#b8c4d1">10 LB</text>
      </g>
    </g>
    <Lantern x={275} y={825} s={1.08} frame={frame} />
  </Base>
);

const FlourScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const expand = smooth(clamp01(frame / Math.max(1, dur))) * 58;
  const rnd = mulberry32(808);
  const motes = Array.from({ length: 28 }, () => ({ x: 320 + rnd() * 1280, y: 200 + rnd() * 680, r: 2 + rnd() * 3.5, ph: rnd() * 6.28 }));
  return (
    <Base frame={frame} dur={dur} kind="flour" fogOp={0.56}>
      {/* Dramatic low interior shot across oak grinding floor */}
      <rect x={95} y={80} width={1730} height={880} fill="#141312" stroke="#090807" strokeWidth={10} />
      <polygon points="95,960 1825,960 1740,625 180,625" fill="#261d15" stroke="#0f0b08" strokeWidth={7} />
      {[690, 765, 855].map((py, i) => (
        <line key={i} x1={120} y1={py} x2={1800} y2={py} stroke="#17110c" strokeWidth={4} />
      ))}
      {/* Amber glow slipping through cracked basement slit across floor */}
      <polygon points="150,480 1240,680 1240,860 150,590" fill="url(#amberGlow)" opacity={0.44 * flicker(frame, 5.2)} />
      {/* Trembling violently turning millstone */}
      <MillstoneUnit x={940} y={530} s={1.16} frame={frame} turning trembling />
      {/* Expanding encroaching white flour ring creeping toward viewer */}
      <ellipse cx={940} cy={745} rx={485 + expand} ry={115 + expand * 0.32} fill="none" stroke="#f5f1e6" strokeWidth={28} opacity={0.86} />
      <ellipse cx={940} cy={745} rx={485 + expand} ry={115 + expand * 0.32} fill="none" stroke="#ffffff" strokeWidth={12} opacity={0.92} filter="url(#blur6)" />
      {/* Tilted untied burlap wheat sack spilling golden kernels near foreground */}
      <g transform="translate(1485 755) rotate(-26)">
        <path d="M-74,90 Q-88,-10 -54,-92 L54,-92 Q88,-10 74,90 Z" fill="url(#burlapGrad)" stroke="#241b10" strokeWidth={7} />
        <ellipse cx={0} cy={-92} rx={56} ry={22} fill="url(#wheatGold)" stroke="#5c4729" strokeWidth={6} />
      </g>
      {/* Spilled golden wheat kernels across dark oak planks */}
      {[1310, 1345, 1378, 1405, 1435, 1362, 1392, 1420, 1295, 1330].map((kx, i) => (
        <ellipse key={i} cx={kx} cy={835 + (i % 4) * 14} rx={9} ry={4.5} fill="#e8be5a" transform={`rotate(${(i * 37) % 180} ${kx} ${835 + (i % 4) * 14})`} />
      ))}
      {/* Swirling white flour dust motes in the air */}
      <g opacity={0.7}>
        {motes.map((m, i) => (
          <circle key={i} cx={m.x + Math.sin(frame * 0.03 + m.ph) * 18} cy={m.y - ((frame * 0.5 + i * 24) % 140)} r={m.r} fill="#f7f4eb" />
        ))}
      </g>
      <Lantern x={300} y={875} s={1.06} frame={frame} />
    </Base>
  );
};

const SluiceScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="sluice" fogOp={0.44} moonX={1520}>
    {/* Open oak mill loading doorway on left revealing a wide clean swept gap through the flour ring */}
    <rect x={95} y={145} width={455} height={745} fill="url(#fieldstone)" stroke="#11161d" strokeWidth={9} />
    <rect x={165} y={280} width={255} height={470} fill="#141210" stroke="#0d0a08" strokeWidth={8} />
    {/* Broken flour ring visible inside doorway with wide clean swept break */}
    <path d="M185,685 A125,38 0 0,1 268,660" fill="none" stroke="#f5f1e6" strokeWidth={16} />
    <path d="M335,660 A125,38 0 0,1 405,685" fill="none" stroke="#f5f1e6" strokeWidth={16} />
    {/* Long wooden broom leaning outside the doorway */}
    <g transform="translate(468 565) rotate(12)">
      <line x1={0} y1={-210} x2={0} y2={155} stroke="#5e462d" strokeWidth={12} strokeLinecap="round" />
      <polygon points="-42,145 42,145 58,215 -58,215" fill="#9c8049" stroke="#362814" strokeWidth={5} />
    </g>
    {/* Frozen snow-banked stone headrace channel & chained ice-locked iron sluice gate */}
    <polygon points="560,645 1860,645 1920,940 520,940" fill="url(#pondIce)" stroke="#627e9c" strokeWidth={6} />
    <rect x={685} y={420} width={118} height={355} fill="url(#fieldstone)" stroke="#11161d" strokeWidth={8} />
    <rect x={1235} y={420} width={118} height={355} fill="url(#fieldstone)" stroke="#11161d" strokeWidth={8} />
    {/* Heavy iron sluice gate frame & vertical rack */}
    <rect x={785} y={245} width={468} height={48} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={7} />
    <rect x={805} y={293} width={28} height={455} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={5} />
    <rect x={1205} y={293} width={28} height={455} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={5} />
    {/* Closed wooden-and-iron sluice gate locked solid in bluish ice */}
    <rect x={833} y={475} width={372} height={270} fill="url(#oakTimber)" stroke="#120d09" strokeWidth={8} />
    {[530, 585, 640, 695].map((gy, i) => (
      <line key={i} x1={833} y1={gy} x2={1205} y2={gy} stroke="#18120c" strokeWidth={6} />
    ))}
    <polygon points="845,475 868,615 892,475" fill="url(#iceGrad)" opacity={0.85} />
    <polygon points="1030,475 1062,648 1094,475" fill="url(#iceGrad)" opacity={0.86} />
    <polygon points="1135,475 1160,595 1184,475" fill="url(#iceGrad)" opacity={0.82} />
    {/* Threaded lifting stem & chained iron handwheel */}
    <rect x={1004} y={165} width={30} height={315} fill="url(#rustIron)" stroke="#0d1117" strokeWidth={5} />
    <circle cx={1019} cy={225} r={76} fill="none" stroke="url(#rustIron)" strokeWidth={16} />
    <line x1={943} y1={225} x2={1095} y2={225} stroke="#472d22" strokeWidth={10} />
    <line x1={1019} y1={149} x2={1019} y2={301} stroke="#472d22" strokeWidth={10} />
    {/* Heavy rusted chains locking the wheel to the timber */}
    {Array.from({ length: 8 }).map((_, i) => (
      <ellipse key={i} cx={952 - i * 16} cy={262 + i * 28} rx={12} ry={18} fill="none" stroke="#7a4c36" strokeWidth={6} transform={`rotate(28 ${952 - i * 16} ${262 + i * 28})`} />
    ))}
    {/* Wired silver county dry-site metal survey tag on sluice wheel */}
    <g transform="translate(1118 295) rotate(-8)">
      <path d="M-24,-54 Q8,-36 0,0" fill="none" stroke="#d5e2f0" strokeWidth={4} />
      <rect x={-52} y={0} width={104} height={58} rx={8} fill="#b2c2d4" stroke="#283442" strokeWidth={5} />
      <text x={0} y={27} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} fill="#182029">COUNTY</text>
      <text x={0} y={48} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} fill="#8c2b22">DRY SITE</text>
    </g>
    {/* Snowbank foreground with emptied burlap sack and unground winter wheat scattered across the frozen creek bank */}
    <path d="M980,825 Q1380,760 1920,790 L1920,1080 L920,1080 Z" fill="#b7c9dc" opacity={0.94} />
    <g transform="translate(1545 835) rotate(72)">
      <path d="M-56,70 Q-66,-10 -44,-70 L44,-70 Q66,-10 56,70 Z" fill="url(#burlapGrad)" stroke="#241b10" strokeWidth={6} />
    </g>
    {[1160, 1215, 1255, 1290, 1325, 1365, 1405, 1435, 1235, 1280, 1345, 1388, 1460, 1190, 1310].map((wx, i) => (
      <ellipse key={i} cx={wx} cy={875 + (i % 5) * 16} rx={10} ry={4.8} fill="#e8be5a" stroke="#7d5616" strokeWidth={1.5} transform={`rotate(${(i * 41) % 180} ${wx} ${875 + (i % 5) * 16})`} />
    ))}
    <Lantern x={595} y={865} s={1.06} frame={frame} />
  </Base>
);

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="certificate" dawn fogOp={0.28}>
    {/* Quiet silent stone gristmill at pale steel-blue winter dawn — dark slit, motionless wheel */}
    <GristmillBuilding x={505} y={665} s={0.68} frame={frame} lit={false} />
    {/* Closed Varner grist ledger bound with wired silver county dry seal */}
    <g transform="translate(1045 770) rotate(-5)">
      <rect x={-180} y={-95} width={360} height={190} rx={10} fill="#36291f" stroke="#120c08" strokeWidth={7} />
      <line x1={-145} y1={-95} x2={-145} y2={95} stroke="#1f1610" strokeWidth={6} />
      <rect x={-110} y={-44} width={245} height={58} fill="none" stroke="#a33327" strokeWidth={5} />
      <text x={12} y={-6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} fill="#a33327">CHARTER REVOKED</text>
      {/* Wired silver county lead seal */}
      <path d="M180,-12 Q235,12 220,66" fill="none" stroke="#c8d6e6" strokeWidth={5} />
      <circle cx={218} cy={72} r={22} fill="#95a7ba" stroke="#2d3845" strokeWidth={5} />
      <text x={218} y={78} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} fill="#182029">PA</text>
    </g>
    {/* Official County Historic Register Filing designating a Waterless Stone Monument */}
    <DocumentCard
      x={1360}
      y={445}
      s={0.96}
      rot={2}
      title="COUNTY HISTORIC REGISTER"
      lines={["TANNER CREEK, PENNSYLVANIA", "VARNER STONE GRISTMILL", "PERMANENT DRY REGISTRY"]}
      stamp="WATERLESS MONUMENT - DRY"
      stampColor="#2f6630"
    />
    <Lantern x={270} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "creek": return <CreekScene frame={frame} dur={dur} />;
      case "mill": return <MillScene frame={frame} dur={dur} />;
      case "wheel": return <WheelScene frame={frame} dur={dur} />;
      case "millstone": return <MillstoneScene frame={frame} dur={dur} />;
      case "millhouse": return <MillhouseScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "flour": return <FlourScene frame={frame} dur={dur} />;
      case "sluice": return <SluiceScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <MillScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-gristmill.webp")} style={{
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
