import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep23 — The Clock Tower in Mercy Falls That Strikes Thirteen on New Year's Eve.
// Night File 2.5D layered parallax fog/forest + snowbound Vermont brick municipal clock tower.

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
  townsquare: [28, -26, -8, 10, 1.01, 1.09],
  tower: [-20, 22, 16, -16, 1.01, 1.1],
  clockface: [22, -20, -12, 10, 1.02, 1.11],
  gears: [-24, 22, 10, -10, 1.01, 1.09],
  keeperroom: [16, -16, -8, 10, 1.01, 1.08],
  ledger: [-18, 18, 10, -8, 1.01, 1.08],
  stairwell: [20, -18, 18, -18, 1.02, 1.11],
  thirteenth: [-24, 24, -14, 12, 1.01, 1.11],
  certificate: [18, -16, 10, -10, 1.0, 1.09],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.townsquare;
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
      <stop offset="0%" stopColor="#1f2f46" /><stop offset="56%" stopColor="#4f6076" /><stop offset="100%" stopColor="#94a3b5" />
    </linearGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.92" /><stop offset="45%" stopColor="#ff9a2e" stopOpacity="0.34" /><stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="dialGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff0c8" stopOpacity="0.95" /><stop offset="52%" stopColor="#ffb84d" stopOpacity="0.46" /><stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="frostDial" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#dce7f4" /><stop offset="72%" stopColor="#9fb4c9" /><stop offset="100%" stopColor="#657b94" />
    </radialGradient>
    <radialGradient id="litDial" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff5d6" /><stop offset="62%" stopColor="#ffd382" /><stop offset="100%" stopColor="#c78a3b" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="brickWall" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#26181a" /><stop offset="42%" stopColor="#48292b" /><stop offset="78%" stopColor="#351e20" /><stop offset="100%" stopColor="#1d1214" />
    </linearGradient>
    <linearGradient id="stoneTrim" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#586675" /><stop offset="50%" stopColor="#8595a6" /><stop offset="100%" stopColor="#4a5766" />
    </linearGradient>
    <linearGradient id="rustSteel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#26201c" /><stop offset="45%" stopColor="#4f3e32" /><stop offset="100%" stopColor="#1e1916" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f2d68a" /><stop offset="48%" stopColor="#b88b3a" /><stop offset="100%" stopColor="#5c4014" />
    </linearGradient>
    <linearGradient id="bronzeGong" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#d9b468" /><stop offset="45%" stopColor="#8f6729" /><stop offset="85%" stopColor="#543a16" /><stop offset="100%" stopColor="#2b1e0c" />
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
      <rect x="-118" y="-100" width="236" height="216" />
    </clipPath>
    <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="blur14" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
    <filter id="blur28" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="28" /></filter>
  </defs>
);

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 23, n = 140, op = 0.84 }) => {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: n }, () => ({ x: rnd() * 2100 - 90, y: rnd() * 560 - 40, r: 0.8 + rnd() * 1.9, o: 0.25 + rnd() * 0.75 }));
  return <g opacity={op}>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe7f2" opacity={s.o} />)}</g>;
};
const Moon: React.FC<{ x?: number; y?: number; r?: number }> = ({ x = 1560, y = 165, r = 56 }) => (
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
    const rnd = mulberry32(53);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 113 }) => {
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
  const rnd = mulberry32(202623);
  const flakes = Array.from({ length: n }, () => ({ x: rnd() * 2200 - 140, y: rnd() * 1200, r: 1.5 + rnd() * 3.6, ph: rnd() * 6.28, v: 0.6 + rnd() * 0.85 }));
  return <g opacity={op}>{flakes.map((f, i) => {
    const y = ((f.y + frame * speed * f.v) % 1240) - 80;
    const x = f.x + Math.sin(frame * 0.015 + f.ph) * 14;
    return <circle key={i} cx={x} cy={y} r={f.r} fill="#eef3fa" opacity={0.4 + (i % 5) * 0.11} />;
  })}</g>;
};

// ---------- Ep23 Mercy Falls Municipal Clock Tower Components ----------

const ROMANS = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];

const ClockDial: React.FC<{
  x: number; y: number; r?: number; frame: number;
  lit?: boolean; chained?: boolean; minuteVal?: number; hourVal?: number;
}> = ({ x, y, r = 180, frame, lit = false, chained = true, minuteVal = 58, hourVal = 11.967 }) => {
  const fl = flicker(frame, 1.8);
  const minDeg = minuteVal * 6;
  const hrDeg = (hourVal % 12) * 30;
  return (
    <g transform={`translate(${x} ${y})`}>
      {lit && <circle cx="0" cy="0" r={r * 1.95} fill="url(#dialGlow)" opacity={0.72 * fl} />}
      {/* Carved granite stone bezel ring */}
      <circle cx="0" cy="0" r={r * 1.13} fill="url(#stoneTrim)" stroke="#18212c" strokeWidth={Math.max(3, r * 0.032)} />
      <circle cx="0" cy="0" r={r * 1.04} fill="#1d2633" />
      {/* Frosted translucent glass dial */}
      <circle cx="0" cy="0" r={r} fill={lit ? "url(#litDial)" : "url(#frostDial)"} opacity={lit ? 0.96 * fl : 0.92} />
      {/* Inner iron glass muntins & minute track */}
      <circle cx="0" cy="0" r={r * 0.88} fill="none" stroke="#222d3a" strokeWidth={Math.max(1.5, r * 0.014)} opacity="0.65" />
      <circle cx="0" cy="0" r={r * 0.64} fill="none" stroke="#222d3a" strokeWidth={Math.max(1.2, r * 0.01)} opacity="0.45" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i * 6 * Math.PI) / 180;
        const major = i % 5 === 0;
        const r1 = r * (major ? 0.88 : 0.92);
        const r2 = r * 0.98;
        return (
          <line key={i}
            x1={Math.sin(a) * r1} y1={-Math.cos(a) * r1}
            x2={Math.sin(a) * r2} y2={-Math.cos(a) * r2}
            stroke="#17202b" strokeWidth={major ? Math.max(2, r * 0.022) : Math.max(1, r * 0.009)} opacity="0.82" />
        );
      })}
      {/* Roman numerals around the dial */}
      {ROMANS.map((rm, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const nr = r * 0.74;
        return (
          <text key={rm}
            x={Math.sin(a) * nr} y={-Math.cos(a) * nr + r * 0.055}
            textAnchor="middle" fontFamily="Georgia, serif"
            fontSize={r * 0.16} fontWeight="bold" fill="#151d26">
            {rm}
          </text>
        );
      })}
      {/* Frost rime patches clinging to outer glass */}
      <g fill="#eef4fa" opacity={lit ? 0.24 : 0.38}>
        <ellipse cx={-r * 0.56} cy={-r * 0.42} rx={r * 0.24} ry={r * 0.14} />
        <ellipse cx={r * 0.52} cy={r * 0.48} rx={r * 0.28} ry={r * 0.15} />
      </g>
      {/* Heavy wrought-iron hour hand */}
      <g transform={`rotate(${hrDeg})`}>
        <polygon points={`0,${-r * 0.56} ${r * 0.045},${-r * 0.1} ${r * 0.028},${r * 0.12} ${-r * 0.028},${r * 0.12} ${-r * 0.045},${-r * 0.1}`}
          fill="#10151c" stroke="#2a3542" strokeWidth={Math.max(1, r * 0.008)} />
      </g>
      {/* Heavy wrought-iron minute hand */}
      <g transform={`rotate(${minDeg})`}>
        <polygon points={`0,${-r * 0.84} ${r * 0.032},${-r * 0.12} ${r * 0.02},${r * 0.16} ${-r * 0.02},${r * 0.16} ${-r * 0.032},${-r * 0.12}`}
          fill="#0c1118" stroke="#2e3b4a" strokeWidth={Math.max(1, r * 0.008)} />
      </g>
      {/* Central iron boss cap */}
      <circle cx="0" cy="0" r={r * 0.072} fill="#1b232e" stroke="#4f5f73" strokeWidth={Math.max(1.5, r * 0.014)} />

      {/* Thick rusted iron chains & heavy padlock lashing hands at 11:58 */}
      {chained && (
        <g>
          <path d={`M${-r * 1.02},${-r * 0.36} Q${-r * 0.22},${-r * 0.48} ${r * 0.88},${-r * 0.72}`}
            fill="none" stroke="#4d3b2e" strokeWidth={Math.max(4, r * 0.055)} strokeDasharray={`${r * 0.09} ${r * 0.045}`} strokeLinecap="round" />
          <path d={`M${-r * 0.78},${-r * 0.84} Q${-r * 0.14},${-r * 0.28} ${r * 0.96},${r * 0.16}`}
            fill="none" stroke="#5e493a" strokeWidth={Math.max(4, r * 0.055)} strokeDasharray={`${r * 0.09} ${r * 0.045}`} strokeLinecap="round" />
          <path d={`M${-r * 1.02},${-r * 0.36} Q${-r * 0.22},${-r * 0.48} ${r * 0.88},${-r * 0.72}`}
            fill="none" stroke="#1d1510" strokeWidth={Math.max(1.5, r * 0.018)} strokeDasharray={`${r * 0.09} ${r * 0.045}`} opacity="0.65" />
          {/* Frozen iron padlock clamping the hands near twelve */}
          <g transform={`translate(${-r * 0.12} ${-r * 0.44}) rotate(-12)`}>
            <path d={`M${-r * 0.05},${-r * 0.04} Q0,${-r * 0.15} ${r * 0.05},${-r * 0.04}`}
              fill="none" stroke="#9aa8b8" strokeWidth={Math.max(2.5, r * 0.028)} />
            <rect x={-r * 0.085} y={-r * 0.04} width={r * 0.17} height={r * 0.16} rx={r * 0.025}
              fill="#544133" stroke="#1c140e" strokeWidth={Math.max(1.5, r * 0.018)} />
            <circle cx="0" cy={r * 0.04} r={r * 0.022} fill="#1c140e" />
          </g>
        </g>
      )}
    </g>
  );
};

const BrickClockTower: React.FC<{
  x: number; y: number; s?: number; frame: number;
  dialLit?: boolean; chained?: boolean; doorLit?: boolean; minuteVal?: number;
}> = ({ x, y, s = 1, frame, dialLit = false, chained = true, doorLit = true, minuteVal = 58 }) => {
  const p = pulse(frame, 2.3);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Pyramidal slate spire roof & iron finial */}
      <line x1="0" y1="-930" x2="0" y2="-845" stroke="#18212b" strokeWidth="6" />
      <circle cx="0" cy="-912" r="9" fill="url(#brassMetal)" />
      <polygon points="0,-865 -148,-715 148,-715" fill="#172230" stroke="#0c121b" strokeWidth="6" />
      {/* Snow crust on slate roof */}
      <polygon points="0,-865 -148,-715 -114,-715 0,-840 114,-715 148,-715" fill="#dce7f3" opacity="0.88" />
      {/* Overhanging stone cornice */}
      <rect x="-156" y="-718" width="312" height="22" rx="3" fill="url(#stoneTrim)" stroke="#151d26" strokeWidth="5" />

      {/* Belfry / gong loft brick tier with arched wooden louvers */}
      <rect x="-132" y="-696" width="264" height="142" fill="url(#brickWall)" stroke="#140d0e" strokeWidth="6" />
      {[-74, 0, 74].map((lx, i) => (
        <g key={i} transform={`translate(${lx} -622)`}>
          <path d="M-24,52 L-24,-22 A24,24 0 0,1 24,-22 L24,52 Z" fill="#0d141e" stroke="#6f7e8f" strokeWidth="4" />
          {[-14, 0, 14, 28, 42].map((ly, j) => (
            <line key={j} x1="-20" y1={ly} x2="20" y2={ly} stroke="#283545" strokeWidth="4" />
          ))}
        </g>
      ))}

      {/* Upper clockface brick tier */}
      <rect x="-142" y="-554" width="284" height="224" fill="url(#brickWall)" stroke="#140d0e" strokeWidth="6" />
      <rect x="-148" y="-560" width="296" height="14" fill="url(#stoneTrim)" stroke="#161f29" strokeWidth="3" />
      <rect x="-148" y="-336" width="296" height="14" fill="url(#stoneTrim)" stroke="#161f29" strokeWidth="3" />
      {/* Limestone corner quoins */}
      {[-526, -482, -438, -394, -360].map((qy, i) => (
        <g key={i} fill="#768596" opacity="0.72">
          <rect x="-142" y={qy} width="18" height="20" />
          <rect x="124" y={qy} width="18" height="20" />
        </g>
      ))}
      {/* Main exterior frosted clock face */}
      <ClockDial x={0} y={-444} r={86} frame={frame} lit={dialLit} chained={chained} minuteVal={minuteVal} hourVal={minuteVal >= 60 ? 12.016 : 11.967} />

      {/* Lower tall brick shaft down to snowbound base */}
      <rect x="-136" y="-322" width="272" height="322" fill="url(#brickWall)" stroke="#140d0e" strokeWidth="6" />
      {/* Subtle horizontal brick mortar lines */}
      {[-288, -254, -220, -186, -152, -118, -84, -50].map((by, i) => (
        <line key={i} x1="-134" y1={by} x2="134" y2={by} stroke="#1c1113" strokeWidth="2.5" opacity="0.6" />
      ))}
      {/* Tall narrow lancet stairwell windows */}
      <path d="M-16,-276 A16,16 0 0,1 16,-276 L16,-212 L-16,-212 Z" fill={dialLit ? "#ffb84d" : "#111b29"} opacity={dialLit ? 0.72 * p : 0.92} stroke="#6d7c8d" strokeWidth="4" />
      {/* Gutted hollow municipal power meter box on right brick wall */}
      <g transform="translate(136 -132)">
        <rect x="0" y="-28" width="26" height="52" rx="3" fill="#2c3745" stroke="#10151c" strokeWidth="3.5" />
        <rect x="4" y="-20" width="16" height="34" fill="#0d131c" />
        <path d="M12,24 L12,56 M18,24 L24,50" fill="none" stroke="#5b7868" strokeWidth="2.5" />
      </g>
      {/* Heavy arched oak municipal entrance door */}
      <path d="M-54,0 L-54,-118 A54,54 0 0,1 54,-118 L54,0 Z" fill="#6f7e8f" stroke="#18212c" strokeWidth="5" />
      <path d="M-42,0 L-42,-112 A42,42 0 0,1 42,-112 L42,0 Z" fill="#2d1e15" stroke="#140d09" strokeWidth="4" />
      <line x1="0" y1="-152" x2="0" y2="0" stroke="#170f0b" strokeWidth="4" />
      {/* Transom glass over door */}
      <path d="M-36,-114 A36,36 0 0,1 36,-114 Z" fill={doorLit ? "#ffb84d" : "#162336"} opacity={doorLit ? 0.85 * p : 0.9} />
      {/* Granite foundation step & snow drift */}
      <rect x="-152" y="-12" width="304" height="18" fill="url(#stoneTrim)" stroke="#161f29" strokeWidth="4" />
      {doorLit && <Lantern x={-82} y={-52} s={0.48} frame={frame} />}
    </g>
  );
};

const GearWheel: React.FC<{
  x: number; y: number; r: number; teeth: number; angle: number; color?: string;
}> = ({ x, y, r, teeth, angle, color = "url(#brassMetal)" }) => {
  const pts: string[] = [];
  const inner = r * 0.87;
  const outer = r * 1.03;
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.28) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.78) / teeth) * Math.PI * 2;
    pts.push(`${(Math.cos(a0) * inner).toFixed(1)},${(Math.sin(a0) * inner).toFixed(1)}`);
    pts.push(`${(Math.cos(a1) * outer).toFixed(1)},${(Math.sin(a1) * outer).toFixed(1)}`);
    pts.push(`${(Math.cos(a2) * outer).toFixed(1)},${(Math.sin(a2) * outer).toFixed(1)}`);
    pts.push(`${(Math.cos(a3) * inner).toFixed(1)},${(Math.sin(a3) * inner).toFixed(1)}`);
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <polygon points={pts.join(" ")} fill={color} stroke="#2b1e0c" strokeWidth="4" />
      <circle cx="0" cy="0" r={r * 0.72} fill="#101824" stroke="#3b2b12" strokeWidth="5" />
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <line key={deg}
          x1="0" y1="0"
          x2={Math.cos((deg * Math.PI) / 180) * r * 0.72}
          y2={Math.sin((deg * Math.PI) / 180) * r * 0.72}
          stroke={color} strokeWidth={Math.max(8, r * 0.11)} />
      ))}
      <circle cx="0" cy="0" r={r * 0.22} fill={color} stroke="#2b1e0c" strokeWidth="4" />
      <circle cx="0" cy="0" r={r * 0.08} fill="#18202b" />
    </g>
  );
};

// ---------- Base Scene Wrapper ----------

const Base: React.FC<{ frame: number; dur: number; kind: string; dawn?: boolean; snow?: boolean; fogOp?: number; moonX?: number; children: React.ReactNode }> =
  ({ frame, dur, kind, dawn = false, snow = true, fogOp, moonX = 1560, children }) => {
    const cam = getCam(kind, frame, dur);
    return (
      <g>
        <Sky dawn={dawn} />
        {!dawn && <Moon x={moonX} y={165} r={54} />}
        <Layer cam={cam} depth={0.22}><PineBand seed={39} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={85} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- 10 Distinct Ep23 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cam = getCam("casewall", frame, dur);
  const cards = [
    { x: 360, y: 288, r: -3.2, label: "TOWER", kind: "tower" },
    { x: 760, y: 248, r: 2.4, label: "CLOCKFACE", kind: "clockface" },
    { x: 1160, y: 294, r: -2.0, label: "GEARS", kind: "gears" },
    { x: 1560, y: 254, r: 3.0, label: "LEDGER", kind: "ledger" },
  ];
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#10151f" />
      <rect x="-260" y="-160" width="2440" height="1400" fill="#1c2735" opacity="0.55" />
      <Layer cam={cam} depth={1}>
        <text x="960" y="144" textAnchor="middle" fontFamily="Georgia, serif" fontSize="50" letterSpacing="6" fill="#e8e2d0">CASE FILE - THE THIRTEENTH STRIKE</text>
        <line x1="280" y1="162" x2="1640" y2="162" stroke="#8a2f2b" strokeWidth="4" />
        {cards.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y + 56}) rotate(${c.r})`}>
            <rect x="-136" y="-118" width="272" height="302" fill="#e9e4d6" />
            <rect x="-118" y="-100" width="236" height="216" fill="#0d1c33" />
            <g clipPath="url(#polaroidClip)">
              {c.kind === "tower" && (
                <g transform="translate(0 112) scale(0.22)">
                  <BrickClockTower x={0} y={0} frame={frame} dialLit={!closing} chained={!closing} minuteVal={closing ? 61 : 58} />
                </g>
              )}
              {c.kind === "clockface" && (
                <g transform="translate(0 8)">
                  <ClockDial x={0} y={0} r={82} frame={frame} lit={!closing} chained={!closing} minuteVal={closing ? 61 : 58} hourVal={closing ? 12.016 : 11.967} />
                </g>
              )}
              {c.kind === "gears" && (
                <g transform="translate(0 12)">
                  <rect x="-118" y="-112" width="236" height="216" fill="#121c2b" />
                  <GearWheel x={-36} y={-10} r={54} teeth={14} angle={closing ? 12 : frame * 0.12} />
                  <GearWheel x={44} y={32} r={42} teeth={12} angle={closing ? -18 : -frame * 0.16} />
                  <line x1="48" y1="-96" x2="48" y2="96" stroke="#b88b3a" strokeWidth="6" />
                  <circle cx="48" cy="78" r="18" fill="url(#brassMetal)" />
                </g>
              )}
              {c.kind === "ledger" && (
                <g transform="translate(0 14)">
                  <rect x="-98" y="-68" width="196" height="136" rx="4" fill="#3a2318" stroke="#180e0a" strokeWidth="4" />
                  <rect x="-90" y="-60" width="88" height="120" fill="url(#paper)" />
                  <rect x="2" y="-60" width="88" height="120" fill="#dfd2b4" />
                  <text x="-46" y="-32" textAnchor="middle" fontFamily="Georgia, serif" fontSize="13" fontWeight="bold" fill="#3b2d1b">1963 LOG</text>
                  <line x1="-78" y1="-14" x2="-14" y2="-14" stroke="#47596e" strokeWidth="2.5" />
                  <line x1="-78" y1="6" x2="-14" y2="6" stroke="#47596e" strokeWidth="2.5" />
                  <line x1="-78" y1="26" x2="-24" y2="26" stroke="#47596e" strokeWidth="2.5" />
                  <text x="46" y="-32" textAnchor="middle" fontFamily="Georgia, serif" fontSize="12" fontWeight="bold" fill="#8a2f2b">RELIEF</text>
                  <line x1="14" y1="-10" x2="78" y2="-10" stroke="#5a4932" strokeWidth="2.5" />
                  <line x1="14" y1="10" x2="78" y2="10" stroke="#5a4932" strokeWidth="2.5" />
                  <line x1="14" y1="30" x2="78" y2="30" stroke="#8a2f2b" strokeWidth="3" />
                </g>
              )}
            </g>
            {/* Labels safely centered and well inside the 272px polaroid card */}
            <text x="0" y="158" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" letterSpacing="2" fill="#33302a">{c.label}</text>
            <circle cx="0" cy="-118" r="13" fill="#b03a32" /><circle cx="-4" cy="-122" r="4" fill="#e8a49e" />
          </g>
        ))}
        {/* Connecting red investigation string */}
        <polyline points="360,226 760,186 1160,232 1560,192" fill="none" stroke="#b03a32" strokeWidth="4" opacity="0.88" />
        <polyline points="360,226 1160,232 1560,192" fill="none" stroke="#b03a32" strokeWidth="3" opacity="0.52" />

        {/* Walter Baines's three consistent clock-tower rules */}
        <g transform="translate(590 744) rotate(-1.6)">
          <rect x="-414" y="-124" width="828" height="248" fill="url(#paper)" />
          <text x="0" y="-72" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" fill="#4a3b26">CLOCK TOWER RULES — W. BAINES</text>
          <text x="0" y="-16" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#5a4a33">1. Never count the strikes out loud.</text>
          <text x="0" y="32" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#5a4a33">2. Never set your watch by the tower after dark.</text>
          <text x="0" y="80" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#5a4a33">3. Never sign the keeper's ledger on the last page.</text>
        </g>

        {/* Warning stamp */}
        <g transform={`translate(1415 744) rotate(${closing ? -5.5 : -4})`}>
          <rect x="-325" y="-62" width="650" height="124" fill="none" stroke="#b03a32" strokeWidth="7" opacity="0.92" />
          <text x="0" y="12" textAnchor="middle" fontFamily="Georgia, serif" fontSize={closing ? 27 : 27} letterSpacing="1.8" fill="#c94f46">
            {closing ? "CERTIFIED PRESERVED - JAN 1" : "DO NOT COUNT THE STRIKES ALOUD"}
          </text>
        </g>

        {/* Closing stamped preservation charter pinned to board */}
        {closing && (
          <g transform="translate(1082 608) rotate(7) scale(0.58)">
            <rect x="-140" y="-62" width="280" height="124" rx="8" fill="url(#parchment)" stroke="#5c4724" strokeWidth="5" />
            <rect x="-122" y="-48" width="244" height="96" fill="none" stroke="#2c445c" strokeWidth="3" />
            <text x="0" y="-10" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fontWeight="bold" fill="#233447">COUNTY PRESERVATION</text>
            <text x="0" y="22" textAnchor="middle" fontFamily="Georgia, serif" fontSize="16" fontWeight="bold" fill="#8f2c26">JAN 1 — RELIEF FILED</text>
            <circle cx="88" cy="18" r="20" fill="url(#brassMetal)" stroke="#5c4014" strokeWidth="3" />
            <circle cx="0" cy="-62" r="14" fill="#b03a32" />
          </g>
        )}

        <Lantern x={144} y={890} s={0.92} frame={frame} />
        <Lantern x={1776} y={890} s={0.92} frame={frame} />
      </Layer>
      <Fog frame={frame} y={1000} op={0.24} speed={0.4} />
    </g>
  );
};

const TownsquareScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const p = pulse(frame, 1.5);
  return (
    <Base frame={frame} dur={dur} kind="townsquare" moonX={1520} fogOp={0.46}>
      {/* Towering Mercy Falls brick clock tower rising at the northern center of the square */}
      <BrickClockTower x={965} y={735} s={0.56} frame={frame} dialLit={false} chained doorLit={false} />

      {/* Left shuttered red-brick Vermont storefronts (all windows latched dark) */}
      <g transform="translate(310 810)">
        <rect x="-280" y="-235" width="380" height="235" fill="#2b1b1d" stroke="#120b0c" strokeWidth="6" />
        <polygon points="-296,-235 -90,-315 116,-235" fill="#182330" stroke="#0d131c" strokeWidth="5" />
        <path d="M-292,-235 L-90,-315 L112,-235 L86,-235 L-90,-299 L-266,-235 Z" fill="#dce7f3" opacity="0.92" />
        {[-225, -135, -45, 35].map((wx, i) => (
          <g key={i}>
            <rect x={wx} y="-185" width="48" height="68" fill="#111a26" stroke="#42332c" strokeWidth="4" />
            <line x1={wx + 24} y1="-185" x2={wx + 24} y2="-117" stroke="#2c221d" strokeWidth="5" />
          </g>
        ))}
        <rect x="-240" y="-76" width="300" height="16" fill="#3a2a24" />
      </g>

      {/* Right clerk's office clapboard porch with one warm amber lantern */}
      <g transform="translate(1610 845)">
        <rect x="-150" y="-245" width="360" height="245" fill="#2a221d" stroke="#120e0b" strokeWidth="6" />
        <polygon points="-166,-245 30,-320 226,-245" fill="#192330" stroke="#0c121a" strokeWidth="5" />
        <path d="M-162,-245 L30,-320 L222,-245 L192,-245 L30,-304 L-132,-245 Z" fill="#dce7f3" opacity="0.92" />
        {/* Clerk's Office wooden sign */}
        <rect x="-118" y="-228" width="212" height="30" rx="3" fill="#d9ceb6" stroke="#2b2119" strokeWidth="3.5" />
        <text x="-12" y="-207" textAnchor="middle" fontFamily="Georgia, serif" fontSize="16" fontWeight="bold" letterSpacing="2" fill="#2a2017">TOWN CLERK</text>
        {/* Closed dark parlor shutters */}
        <rect x="-108" y="-176" width="54" height="72" fill="#121b28" stroke="#3c2f27" strokeWidth="4" />
        <rect x="28" y="-176" width="54" height="72" fill="#121b28" stroke="#3c2f27" strokeWidth="4" />
        {/* Porch posts and warm amber lantern */}
        <rect x="-136" y="-102" width="12" height="102" fill="#3e3128" />
        <rect x="96" y="-102" width="12" height="102" fill="#3e3128" />
        <rect x="-152" y="-108" width="272" height="12" fill="#46382d" />
        <Lantern x={-96} y={-78} s={0.48} frame={frame} />
        <ellipse cx="-82" cy="14" rx="140" ry="32" fill="url(#amberGlow)" opacity={0.34 * p} />
      </g>

      {/* Deserted snow-dusted wooden octagonal bandstand in center-left of the green */}
      <g transform="translate(650 855)">
        <rect x="-102" y="-34" width="204" height="34" fill="#2a3542" stroke="#131921" strokeWidth="4" />
        {[-88, -32, 32, 88].map((px, i) => (
          <rect key={i} x={px - 5} y="-134" width="10" height="100" fill="#3a4757" stroke="#141b24" strokeWidth="2.5" />
        ))}
        <rect x="-98" y="-66" width="196" height="10" fill="#323e4d" />
        <polygon points="-124,-134 0,-196 124,-134" fill="#1b2634" stroke="#0d131c" strokeWidth="5" />
        <polygon points="-124,-134 0,-196 124,-134 94,-134 0,-180 -94,-134" fill="#dce7f3" opacity="0.94" />
      </g>

      {/* Snow-covered footpaths converging across the Vermont town common toward the tower */}
      <polygon points="480,1080 915,740 1015,740 1320,1080" fill="#9fb3c9" opacity="0.58" />
      {/* Vintage iron streetlamp on left path */}
      <g transform="translate(460 945)">
        <rect x="-6" y="-230" width="12" height="235" fill="#1a212b" />
        <rect x="-18" y="-242" width="36" height="14" rx="3" fill="#242e3b" />
        <Lantern x={0} y={-262} s={0.44} frame={frame} dim={0.82} />
      </g>
    </Base>
  );
};

const TowerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const p = pulse(frame, 1.9);
  return (
    <Base frame={frame} dur={dur} kind="tower" moonX={1580} fogOp={0.54}>
      {/* Snow drifts & low stone boundary wall flanking the tower base */}
      <rect x="-120" y="885" width="760" height="44" fill="#4b5a6b" stroke="#1c2530" strokeWidth="5" />
      <rect x="1280" y="885" width="760" height="44" fill="#4b5a6b" stroke="#1c2530" strokeWidth="5" />
      <path d="M-120,885 Q260,864 640,885 Z" fill="#dce7f3" opacity="0.92" />
      <path d="M1280,885 Q1660,864 2040,885 Z" fill="#dce7f3" opacity="0.92" />

      {/* Bare winter maples framing the massive brick shaft */}
      {[360, 1550].map((tx, i) => (
        <g key={i} transform={`translate(${tx} 910)`} stroke="#141e2b" strokeLinecap="round" fill="none">
          <line x1="0" y1="0" x2={i === 0 ? -12 : 14} y2="-290" strokeWidth="18" />
          <line x1="0" y1="-150" x2={i === 0 ? 110 : -110} y2="-270" strokeWidth="9" />
          <line x1="0" y1="-190" x2={i === 0 ? -95 : 95} y2="-335" strokeWidth="8" />
          <line x1={i === 0 ? -12 : 14} y1="-260" x2={i === 0 ? 60 : -60} y2="-380" strokeWidth="6" />
        </g>
      ))}

      {/* Hero towering Mercy Falls brick clock tower */}
      <BrickClockTower x={960} y={965} s={1.06} frame={frame} dialLit={false} chained doorLit />

      {/* Warm amber lantern pool spilling across the frosted granite entrance step */}
      <ellipse cx="960" cy="978" rx="285" ry="52" fill="url(#amberGlow)" opacity={0.42 * p} />
    </Base>
  );
};

const ClockfaceScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  // Subtle micro-shudder on the frozen chained hands at 11:58
  const twitch = Math.sin(frame * 0.25) > 0.94 ? 0.25 : 0;
  return (
    <Base frame={frame} dur={dur} kind="clockface" moonX={1640} fogOp={0.56}>
      {/* Upper brick masonry facade of the tower behind the giant clock dial */}
      <rect x="460" y="70" width="1000" height="1060" fill="url(#brickWall)" stroke="#140d0e" strokeWidth="9" />
      {Array.from({ length: 16 }, (_, i) => (
        <line key={i} x1="464" y1={115 + i * 62} x2="1456" y2={115 + i * 62} stroke="#1b1012" strokeWidth="3.5" opacity="0.65" />
      ))}
      {/* Carved limestone corner quoins */}
      {[120, 240, 360, 480, 600, 720, 840].map((qy, i) => (
        <g key={i} fill="#768596" stroke="#1e2733" strokeWidth="3" opacity="0.82">
          <rect x="460" y={qy} width="46" height="54" />
          <rect x="1414" y={qy} width="46" height="54" />
        </g>
      ))}
      {/* Heavy snow-dusted limestone cornice ledge above dial */}
      <rect x="424" y="54" width="1072" height="36" rx="4" fill="url(#stoneTrim)" stroke="#151d26" strokeWidth="6" />
      <path d="M428,54 Q960,12 1492,54 Z" fill="#dce7f3" opacity="0.92" />

      {/* Monumental hero frosted glass clock dial locked at 11:58 with thick padlocked chains */}
      <ClockDial x={960} y={535} r={345} frame={frame} lit={false} chained minuteVal={58 + twitch} hourVal={11.967} />

      {/* Anchor eyebolts drilled into the stone masonry holding the chains */}
      {[{ x: 580, y: 405 }, { x: 1292, y: 280 }, { x: 678, y: 238 }, { x: 1310, y: 592 }].map((pt, i) => (
        <circle key={i} cx={pt.x} cy={pt.y} r="18" fill="#403228" stroke="#140f0c" strokeWidth="5" />
      ))}
    </Base>
  );
};

const GearsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("gears", frame, dur);
  const p = pulse(frame, 2.2);
  // Single sudden ratchet pawl tick mid-scene
  const pawlTick = clamp01((frame - 320) / 16) * (1 - clamp01((frame - 344) / 24)) * 9;
  const rnd = mulberry32(2305);
  const dust = Array.from({ length: 44 }, () => ({
    x: 420 + rnd() * 1080, y: 180 + rnd() * 720, r: 1.5 + rnd() * 3.1, ph: rnd() * 6.28,
  }));
  return (
    <g>
      <Sky /><Moon x={1480} y={185} r={48} />
      {/* Interior arched brick clockwork chamber */}
      <Layer cam={cam} depth={0.75}>
        <path d="M-240,-140 L2160,-140 L2160,1220 L-240,1220 Z M1330,115 A145,145 0 0,1 1620,115 L1620,565 L1330,565 Z"
          fill="#1b1214" fillRule="evenodd" />
        {/* Brick courses inside chamber */}
        {Array.from({ length: 14 }, (_, i) => (
          <line key={i} x1="-200" y1={60 + i * 76} x2="2120" y2={60 + i * 76} stroke="#110b0c" strokeWidth="3" opacity="0.65" />
        ))}
        {/* Frosted lancet mullions */}
        <line x1="1475" y1="-30" x2="1475" y2="565" stroke="#2a3542" strokeWidth="14" />
        <line x1="1330" y1="295" x2="1620" y2="295" stroke="#2a3542" strokeWidth="12" />
      </Layer>

      {/* Main monumental brass clockwork frame & interlocking gears */}
      <Layer cam={cam} depth={1}>
        {/* Cast-iron A-frame uprights */}
        <rect x="440" y="180" width="44" height="780" fill="#1e2733" stroke="#0c1118" strokeWidth="6" />
        <rect x="1310" y="180" width="44" height="780" fill="#1e2733" stroke="#0c1118" strokeWidth="6" />
        <rect x="415" y="160" width="964" height="40" rx="5" fill="#263140" stroke="#0c1118" strokeWidth="6" />
        <rect x="415" y="790" width="964" height="36" rx="5" fill="#263140" stroke="#0c1118" strokeWidth="6" />

        {/* Vertical hoarfrost-coated weight cables dropping into the weight shaft */}
        {[580, 620, 1210, 1248].map((cx, i) => (
          <line key={i} x1={cx} y1="190" x2={cx} y2="1080" stroke="#a6bdd4" strokeWidth="6" strokeDasharray="16 4" opacity="0.78" />
        ))}

        {/* Monumental interlocking brass cogwheels */}
        <GearWheel x={760} y={485} r={215} teeth={24} angle={6 + pawlTick * 0.15} />
        <GearWheel x={1095} y={395} r={148} teeth={18} angle={-14 - pawlTick * 0.25} />
        <GearWheel x={1080} y={665} r={116} teeth={14} angle={22 + pawlTick * 0.35} />

        {/* Rusted welded steel locking collar clamped across the main drive pinion (1964) */}
        <g transform="translate(760 485) rotate(-14)">
          <rect x="-118" y="-36" width="236" height="72" rx="10" fill="url(#rustSteel)" stroke="#120e0b" strokeWidth="7" />
          <circle cx="-86" cy="0" r="14" fill="#6d7b8a" stroke="#181e26" strokeWidth="4" />
          <circle cx="86" cy="0" r="14" fill="#6d7b8a" stroke="#181e26" strokeWidth="4" />
          <text x="0" y="8" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fontWeight="bold" letterSpacing="2" fill="#d9cbb0">LOCKED 1964</text>
        </g>

        {/* Brass ratchet pawl ticking sharply */}
        <g transform={`translate(932 325) rotate(${-18 - pawlTick})`}>
          <polygon points="0,-10 112,-4 118,12 0,14" fill="url(#brassMetal)" stroke="#2b1d0b" strokeWidth="4" />
          <circle cx="0" cy="2" r="14" fill="#3a2c18" stroke="#140f08" strokeWidth="4" />
        </g>

        {/* Bound brass pendulum pinned tightly by braided iron cable against oak timber */}
        <g transform="translate(1495 160) rotate(-12)">
          <rect x="-8" y="0" width="16" height="680" fill="#8f6d2e" stroke="#241908" strokeWidth="4" />
          <circle cx="0" cy="705" r="76" fill="url(#brassMetal)" stroke="#2b1e0c" strokeWidth="7" />
          <circle cx="0" cy="705" r="50" fill="none" stroke="#fff0c4" strokeWidth="3" opacity="0.45" />
        </g>
        <path d="M1354,675 Q1485,735 1675,710" fill="none" stroke="#687a8c" strokeWidth="10" strokeDasharray="14 6" />

        {/* Timber floor & oak safety railing */}
        <rect x="-240" y="940" width="2400" height="240" fill="#261b14" stroke="#120c09" strokeWidth="6" />
        <Lantern x={285} y={845} s={1.12} frame={frame} />

        {/* Swirling frost dust motes illuminated by lantern beam */}
        <g opacity={0.78 * p}>
          {dust.map((d, i) => (
            <circle key={i} cx={d.x + Math.sin(frame * 0.02 + d.ph) * 18} cy={d.y + Math.cos(frame * 0.018 + d.ph) * 14}
              r={d.r} fill="#ffebc2" opacity={0.38 + (i % 4) * 0.14} />
          ))}
        </g>
      </Layer>
      <Fog frame={frame} y={960} op={0.34} speed={0.42} />
    </g>
  );
};

const KeeperroomScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("keeperroom", frame, dur);
  return (
    <g>
      <Sky /><Moon x={1485} y={145} r={46} />
      <Layer cam={cam} depth={0.42}><PineBand seed={66} baseY={585} h={275} color="#0a1c14" /></Layer>
      <SnowGround y={575} />
      {/* Snowy Mercy Falls square visible far below through the arched keeper's window */}
      <Layer cam={cam} depth={0.8}>
        <rect x="640" y="545" width="120" height="44" fill="#261b1c" />
        <rect x="1150" y="538" width="145" height="52" fill="#2a221d" />
      </Layer>
      <Snowfall frame={frame} n={85} op={0.58} />

      {/* Timber-paneled keeper's watch room interior */}
      <g>
        <path d="M0,0 L1920,0 L1920,1080 L0,1080 Z M310,545 L310,225 A650,155 0 0,1 1610,225 L1610,545 Z"
          fill="#1b140f" fillRule="evenodd" opacity="0.98" />
        <line x1="960" y1="70" x2="960" y2="545" stroke="#241b14" strokeWidth="22" />
        <line x1="310" y1="315" x2="1610" y2="315" stroke="#241b14" strokeWidth="18" />
        {/* Frosted glass corners */}
        <g fill="#dfe8f2" opacity="0.48" filter="url(#blur14)">
          <ellipse cx="385" cy="185" rx="145" ry="68" /><ellipse cx="1535" cy="185" rx="155" ry="72" />
          <ellipse cx="395" cy="515" rx="175" ry="60" /><ellipse cx="1525" cy="515" rx="175" ry="60" />
        </g>
        {/* Scarred pine keeper's worktable foreground */}
        <rect x="0" y="545" width="1920" height="535" fill="#2b1f17" />
        <rect x="0" y="545" width="1920" height="24" fill="#443124" />

        {/* Walter Baines's yellowed handwritten three-rules index card pinned prominently */}
        <g transform="translate(885 785) rotate(-1.5)">
          <rect x="-392" y="-168" width="784" height="336" rx="6" fill="url(#paper)" stroke="#4c3d28" strokeWidth="6" />
          <circle cx="0" cy="-152" r="12" fill="#a8352e" />
          <text x="0" y="-102" textAnchor="middle" fontFamily="Georgia, serif" fontSize="28" fontWeight="bold" fill="#3f311f">MERCY FALLS RULES — WALTER BAINES</text>
          <line x1="-320" y1="-84" x2="320" y2="-84" stroke="#7d694b" strokeWidth="3" />
          <text x="0" y="-34" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fill="#2e3f52">1. Never count the strikes out loud.</text>
          <text x="0" y="16" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fill="#2e3f52">2. Never set your watch by the tower after dark.</text>
          <text x="0" y="66" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fill="#2e3f52">3. Never sign the keeper's ledger on the last page.</text>
          <rect x="-252" y="96" width="504" height="44" fill="none" stroke="#992e28" strokeWidth="3.5" />
          <text x="0" y="125" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fontWeight="bold" letterSpacing="1.8" fill="#992e28">UNCLOSED YEAR WAITING FOR RELIEF</text>
        </g>

        {/* Face-down antique brass pocket watch & chain resting on right side of desk */}
        <g transform="translate(1545 785)">
          <path d="M-84,48 Q-128,118 20,104 Q115,92 86,28" fill="none" stroke="url(#brassMetal)" strokeWidth="7" strokeDasharray="10 5" />
          <rect x="-18" y="-92" width="36" height="24" rx="5" fill="url(#brassMetal)" stroke="#3e2c10" strokeWidth="4" />
          <circle cx="0" cy="-104" r="18" fill="none" stroke="url(#brassMetal)" strokeWidth="6" />
          <circle cx="0" cy="0" r="82" fill="url(#brassMetal)" stroke="#3b280e" strokeWidth="7" />
          <circle cx="0" cy="0" r="64" fill="none" stroke="#5e4218" strokeWidth="3" />
          <text x="0" y="6" textAnchor="middle" fontFamily="Georgia, serif" fontSize="16" fontWeight="bold" letterSpacing="2" fill="#3b280e">W. BAINES</text>
        </g>

        <Lantern x={275} y={765} s={1.24} frame={frame} />
      </g>
      <Fog frame={frame} y={1030} op={0.18} speed={0.32} />
    </g>
  );
};

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("ledger", frame, dur);
  const p = pulse(frame, 3.1);
  return (
    <g>
      <Sky /><Moon x={1530} y={145} r={44} />
      <Layer cam={cam} depth={0.42}><PineBand seed={68} baseY={585} h={275} color="#0a1c14" /></Layer>
      <SnowGround y={575} />
      <Snowfall frame={frame} n={90} op={0.58} />
      {/* Interior watch-room window framing */}
      <g>
        <path d="M0,0 L1920,0 L1920,1080 L0,1080 Z M260,82 L1660,82 L1660,510 L260,510 Z" fill="#18120e" fillRule="evenodd" opacity="0.98" />
        <rect x="260" y="82" width="1400" height="24" fill="#2d2119" />
        <line x1="960" y1="82" x2="960" y2="510" stroke="#221913" strokeWidth="22" />
        <g fill="#dce9f6" opacity="0.5" filter="url(#blur14)">
          <ellipse cx="320" cy="140" rx="185" ry="88" /><ellipse cx="1600" cy="145" rx="195" ry="90" />
        </g>
        {/* Keeper's pine desk */}
        <rect x="0" y="510" width="1920" height="570" fill="#2a1e16" />
        <rect x="0" y="510" width="1920" height="24" fill="#423023" />

        {/* Hero open cloth-bound 1963 Midnight Keeper's Ledger */}
        <g transform="translate(880 765) rotate(-1.1)">
          <rect x="-495" y="-212" width="990" height="414" rx="8" fill="#3a2318" stroke="#180e0a" strokeWidth="8" />
          <rect x="-470" y="-192" width="466" height="374" fill="url(#paper)" />
          <rect x="4" y="-192" width="466" height="374" fill="#dfd2b4" />
          <line x1="0" y1="-194" x2="0" y2="184" stroke="#634f35" strokeWidth="6" />

          {/* Left page: Harlan Preece's unfinished 1963 entry */}
          <text x="-237" y="-140" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#4a3b26" fontWeight="bold">1963 MIDNIGHT LEDGER</text>
          <line x1="-420" y1="-120" x2="-54" y2="-120" stroke="#45566b" strokeWidth="3" />
          <text x="-237" y="-74" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fill="#354457">DEC 30, 1963 — CHIMES: 12 — CLEAR</text>
          <text x="-237" y="-28" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fill="#354457">DEC 31, 1963 — 11:58 PM</text>
          <text x="-237" y="18" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fontStyle="italic" fill="#354457">Sleet on escapement wheel. Climbing...</text>
          <text x="-237" y="72" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fontWeight="bold" fill="#8a2f2b">[ENTRY UNFINISHED — H. PREECE]</text>
          <text x="-237" y="128" textAnchor="middle" fontFamily="Georgia, serif" fontSize="17" fontStyle="italic" fill="#5e4b34">Mechanism pinned Jan 1, 1964.</text>

          {/* Right page: Relief Keeper column with four Dec 31 disappearances + waiting bottom line */}
          <text x="237" y="-140" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#8a2f2b" fontWeight="bold">RELIEF KEEPER ROLL</text>
          <line x1="54" y1="-120" x2="420" y2="-120" stroke="#8a2f2b" strokeWidth="3" />
          <text x="237" y="-76" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fill="#423525">DEC 31, 1971 — R. COLE (SURVEYOR)</text>
          <text x="237" y="-32" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fill="#423525">DEC 31, 1984 — D. VANE (REPORTER)</text>
          <text x="237" y="12" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fill="#423525">DEC 31, 1999 — H. KERR (TIMBER)</text>
          <text x="237" y="56" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fill="#423525">DEC 31, 2014 — M. SULLIVAN</text>
          {/* Final blank ruled line waiting at the bottom of the last page */}
          <text x="237" y="124" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fontWeight="bold" fill="#8a2f2b" opacity={0.78 * p}>DEC 31 — ______________________</text>
          <text x="237" y="156" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" fontStyle="italic" fill="#70593c">DO NOT SIGN LAST PAGE</text>
        </g>

        {/* Glass inkwell, fountain nib pen, and tarnished brass paperweight on right */}
        <g transform="translate(1570 760)">
          <rect x="-46" y="-26" width="92" height="82" rx="10" fill="#182738" stroke="#536b82" strokeWidth="4" />
          <rect x="-26" y="-48" width="52" height="24" rx="4" fill="url(#brassMetal)" stroke="#38260e" strokeWidth="4" />
          <ellipse cx="0" cy="18" rx="34" ry="22" fill="#0b111c" opacity="0.88" />
          {/* Fountain pen resting untouched */}
          <line x1="-88" y1="98" x2="105" y2="54" stroke="#18120e" strokeWidth="12" strokeLinecap="round" />
          <polygon points="105,54 134,47 110,63" fill="url(#brassMetal)" />
        </g>

        <Lantern x={205} y={785} s={1.2} frame={frame} />
      </g>
      <Fog frame={frame} y={1035} op={0.18} speed={0.32} />
    </g>
  );
};

const StairwellScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("stairwell", frame, dur);
  const swing = Math.sin(frame * 0.085) * 14;
  return (
    <g>
      {/* Deep cylindrical dark brick stairwell shaft */}
      <rect x="-260" y="-160" width="2440" height="1400" fill="#0b1019" />
      <Layer cam={cam} depth={0.5}>
        <ellipse cx="960" cy="540" rx="820" ry="620" fill="#1f1416" />
        {/* Curved brick masonry arcs wrapping the spiral well */}
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M140,${80 + i * 74} Q960,${145 + i * 74} 1780,${80 + i * 74}`}
            fill="none" stroke="#110a0c" strokeWidth="5" opacity="0.7" />
        ))}
      </Layer>

      {/* Overhead gear deck grating & swinging pendulum silhouette */}
      <Layer cam={cam} depth={0.75}>
        <ellipse cx="960" cy="110" rx="460" ry="120" fill="#0d1828" stroke="#2d3a4a" strokeWidth="8" />
        <g transform={`translate(960 10) rotate(${swing})`} opacity="0.72">
          <line x1="0" y1="0" x2="0" y2="215" stroke="#8f6b2e" strokeWidth="10" />
          <circle cx="0" cy="225" r="42" fill="#b88b3a" />
        </g>
      </Layer>

      {/* Narrow winding stone-and-timber spiral stairwell wrapping around central iron newel */}
      <Layer cam={cam} depth={1}>
        {/* Jammed swelled oak ground door deep at the bottom of the stairwell */}
        <g transform="translate(960 915)">
          <path d="M-110,145 L-110,-65 A110,110 0 0,1 110,-65 L110,145 Z" fill="#2c1d14" stroke="#120b08" strokeWidth="8" />
          <line x1="0" y1="-170" x2="0" y2="145" stroke="#140c09" strokeWidth="6" />
          {/* Cold silver frost beam & snow draft leaking around jammed door seam */}
          <path d="M-110,145 L-110,-65 A110,110 0 0,1 110,-65 L110,145" fill="none" stroke="#dce9f7" strokeWidth="6" opacity="0.65" filter="url(#blur6)" />
        </g>

        {/* Central wrought-iron spiral newel column */}
        <rect x="928" y="-80" width="64" height="1240" fill="#222c38" stroke="#0d121a" strokeWidth="6" />

        {/* Winding left & right stone/oak spiral treads */}
        {[
          { y: 220, side: -1, w: 460 }, { y: 315, side: -1, w: 510 }, { y: 415, side: -1, w: 560 },
          { y: 520, side: -1, w: 610 }, { y: 635, side: -1, w: 650 }, { y: 760, side: -1, w: 680 },
          { y: 265, side: 1, w: 460 }, { y: 365, side: 1, w: 510 }, { y: 470, side: 1, w: 560 },
          { y: 580, side: 1, w: 610 }, { y: 700, side: 1, w: 650 }, { y: 825, side: 1, w: 680 },
        ].map((st, i) => (
          <g key={i}>
            <polygon
              points={st.side < 0
                ? `928,${st.y} ${928 - st.w},${st.y + 42} ${928 - st.w},${st.y + 84} 928,${st.y + 34}`
                : `992,${st.y} ${992 + st.w},${st.y + 42} ${992 + st.w},${st.y + 84} 992,${st.y + 34}`}
              fill={st.side < 0 ? "#382c24" : "#2f251f"} stroke="#140f0c" strokeWidth="4.5" />
            {/* Frost rime along stair edge */}
            <line
              x1={st.side < 0 ? 928 : 992} y1={st.y}
              x2={st.side < 0 ? 928 - st.w : 992 + st.w} y2={st.y + 42}
              stroke="#bfd3e8" strokeWidth="3" opacity="0.45" />
          </g>
        ))}

        {/* Curving frost-rimmed iron handrails */}
        <path d="M928,180 C680,260 440,390 300,720" fill="none" stroke="#8ea4bc" strokeWidth="10" strokeLinecap="round" />
        <path d="M992,220 C1240,310 1480,450 1620,780" fill="none" stroke="#8ea4bc" strokeWidth="10" strokeLinecap="round" />

        {/* Caleb's warm amber lantern carried mid-stairwell */}
        <Lantern x={615} y={625} s={1.08} frame={frame} />

        {/* Subtle close-up inset of Caleb's wristwatch stuttering backward toward 11:58 (Rule 2!) */}
        <g transform="translate(1485 775) rotate(-8)">
          <rect x="-34" y="-145" width="68" height="290" rx="14" fill="#2b1e16" stroke="#120c08" strokeWidth="5" />
          <circle cx="0" cy="0" r="88" fill="#c7d1dc" stroke="#313c4a" strokeWidth="8" />
          <circle cx="0" cy="0" r="74" fill="#f0eadb" stroke="#242e3a" strokeWidth="3" />
          <rect x="84" y="-14" width="16" height="28" rx="4" fill="#9aa8b8" stroke="#252f3b" strokeWidth="3" />
          {/* Watch hands stuttering backward toward 11:58 */}
          <line x1="0" y1="0" x2="-3" y2="-38" stroke="#18202b" strokeWidth="6" strokeLinecap="round" />
          <line x1="0" y1="0" x2={-16 - Math.sin(frame * 0.22) * 3} y2="-56" stroke="#8a2f2b" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="0" cy="0" r="6" fill="#18202b" />
          <text x="0" y="34" textAnchor="middle" fontFamily="Georgia, serif" fontSize="14" fontWeight="bold" fill="#8a2f2b">11:58</text>
        </g>
      </Layer>

      {/* Cold white fog curling up through the stairwell in front of steps */}
      <Fog frame={frame} y={890} op={0.56} speed={0.7} tint="#c9d9eb" />
    </g>
  );
};

const ThirteenthScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const progress = clamp01(frame / Math.max(1, dur));
  const fl = flicker(frame, 2.9);
  // Hands sweep smoothly from 11:58 straight onto 12:00
  const minVal = 58 + smooth(clamp01(progress * 2.2)) * 2;
  // Gong strike rings pulse during first 65%, then hammer draws back and freezes at 13th peak
  const strikePulse = progress < 0.68 ? (frame % 48) / 48 : 0;
  const hammerAngle = progress < 0.68
    ? -14 - Math.abs(Math.sin((frame / 48) * Math.PI)) * 34
    : -52 + Math.sin(frame * 0.55) * 1.1; // suspended trembling at peak of 13th arc!

  return (
    <Base frame={frame} dur={dur} kind="thirteenth" moonX={1610} fogOp={0.5}>
      {/* Arched brick-and-timber belfry loft interior framing the midnight climax */}
      <rect x="280" y="35" width="1360" height="1060" fill="#171012" stroke="#0b0809" strokeWidth="8" opacity="0.9" />
      {/* Slatted belfry louver openings letting moonlight & snow fog stream inside */}
      {[340, 1440].map((lx, i) => (
        <g key={i} transform={`translate(${lx} 165)`}>
          <path d="M-70,380 L-70,0 A70,70 0 0,1 70,0 L70,380 Z" fill="#14263d" stroke="#536273" strokeWidth="6" />
          {[20, 80, 140, 200, 260, 320].map((ly, j) => (
            <line key={j} x1="-64" y1={ly} x2="64" y2={ly} stroke="#1d2c3f" strokeWidth="10" />
          ))}
        </g>
      ))}

      {/* Giant translucent glowing amber clock dial shining from behind the gears */}
      <ClockDial x={960} y={645} r={285} frame={frame} lit chained={false} minuteVal={minVal} hourVal={11.967 + smooth(clamp01(progress * 2.2)) * 0.033} />

      {/* Moving brass gear silhouettes turning steadily across lower edge of glowing dial */}
      <GearWheel x={675} y={845} r={145} teeth={18} angle={frame * 0.35} />
      <GearWheel x={1245} y={845} r={145} teeth={18} angle={-frame * 0.35} />

      {/* Heavy oak belfry crossbeam & massive cast-bronze tower gong overhead */}
      <rect x="330" y="95" width="1260" height="44" fill="#2d1f16" stroke="#120c08" strokeWidth="6" />
      <g transform="translate(960 250)">
        <rect x="-18" y="-120" width="36" height="90" fill="#3a291d" stroke="#140e09" strokeWidth="5" />
        {/* Massive cast-bronze striking gong */}
        <path d="M-112,72 C-98,-48 -68,-78 0,-78 C68,-78 98,-48 112,72 L138,108 L-138,108 Z"
          fill="url(#bronzeGong)" stroke="#1e1509" strokeWidth="7" />
        <ellipse cx="0" cy="108" rx="138" ry="20" fill="#4f3815" stroke="#1e1509" strokeWidth="5" />
        {/* Acoustic resonance rings pulsing on strikes 1–12 */}
        {progress < 0.68 && (
          <g fill="none" stroke="#ffe4a3">
            <circle cx="0" cy="40" r={140 + strikePulse * 260} strokeWidth="5" opacity={(1 - strikePulse) * 0.65 * fl} />
            <circle cx="0" cy="40" r={100 + ((strikePulse + 0.5) % 1) * 240} strokeWidth="3.5" opacity={(1 - ((strikePulse + 0.5) % 1)) * 0.45 * fl} />
          </g>
        )}
      </g>

      {/* Heavy cast-bronze striking hammer cocked back & frozen at the peak of the 13th arc */}
      <g transform={`translate(1225 250) rotate(${hammerAngle})`}>
        <rect x="-145" y="-12" width="155" height="24" rx="5" fill="#4f3b28" stroke="#18110b" strokeWidth="5" />
        <circle cx="0" cy="0" r="22" fill="#2b3645" stroke="#0f151d" strokeWidth="5" />
        {/* Heavy bronze hammer head */}
        <rect x="-175" y="-36" width="52" height="72" rx="10" fill="url(#brassMetal)" stroke="#241908" strokeWidth="5" />
      </g>

      <Lantern x={375} y={885} s={0.96} frame={frame} />
    </Base>
  );
};

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const progress = clamp01(frame / Math.max(1, dur));
  const dawnActive = progress > 0.58;
  const sealed = progress > 0.25;
  const sealScale = sealed ? 1 + (1 - smooth(clamp01((progress - 0.25) / 0.14))) * 0.22 : 0;
  // Clock hands outside click gently from 12:00 past midnight to 12:01!
  const minuteHand = 60 + smooth(clamp01((progress - 0.32) / 0.25)) * 1;

  return (
    <Base frame={frame} dur={dur} kind="certificate" dawn={dawnActive} snow={!dawnActive} fogOp={0.28} moonX={1520}>
      {/* Background arched opening showing the tower dial easing quietly past midnight to 12:01 */}
      <g transform="translate(1495 365)">
        <ClockDial x={0} y={0} r={178} frame={frame} lit={!dawnActive} chained={false} minuteVal={minuteHand} hourVal={12.016} />
      </g>

      {/* Timber keeper's table foreground */}
      <rect x="-240" y="590" width="2400" height="580" fill="#2b1f17" stroke="#140e0a" strokeWidth="6" />
      <rect x="-240" y="590" width="2400" height="24" fill="#443124" />

      {/* Untouched closed 1963 Midnight Ledger pushed safely aside on the left */}
      <g transform="translate(360 795) rotate(-8)">
        <rect x="-145" y="-185" width="290" height="370" rx="8" fill="#3a2318" stroke="#180e0a" strokeWidth="7" />
        <rect x="-122" y="-162" width="244" height="324" fill="none" stroke="#8f6b32" strokeWidth="3.5" />
        <text x="0" y="-42" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fontWeight="bold" fill="#d9c396">1963 LEDGER</text>
        <text x="0" y="14" textAnchor="middle" fontFamily="Georgia, serif" fontSize="16" letterSpacing="2" fill="#b89f72">CLOSED — UNTOUCHED</text>
      </g>

      {/* Hero Official County Historic Preservation Certificate slipped into brass municipal frame */}
      <g transform="translate(1015 675) rotate(-1.2)">
        {/* Heavy brass municipal inspection frame border */}
        <rect x="-415" y="-295" width="830" height="590" rx="12" fill="url(#brassMetal)" stroke="#2e200a" strokeWidth="8" />
        {/* Official cream parchment certificate */}
        <rect x="-382" y="-264" width="764" height="528" rx="4" fill="url(#parchment)" stroke="#5c4724" strokeWidth="4" />
        <rect x="-358" y="-242" width="716" height="484" fill="none" stroke="#2c445c" strokeWidth="3.5" />
        <rect x="-348" y="-232" width="696" height="464" fill="none" stroke="#8c6d32" strokeWidth="1.8" />

        <text x="0" y="-176" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" letterSpacing="3.5" fill="#2c445c" fontWeight="bold">STATE OF VERMONT • COUNTY REGISTRY</text>
        <text x="0" y="-124" textAnchor="middle" fontFamily="Georgia, serif" fontSize="34" fontWeight="bold" letterSpacing="2" fill="#1e2a38">HISTORIC PRESERVATION CERTIFICATE</text>
        <line x1="-295" y1="-100" x2="295" y2="-100" stroke="#7d6438" strokeWidth="3" />

        <text x="0" y="-46" textAnchor="middle" fontFamily="Georgia, serif" fontSize="26" fontWeight="bold" fill="#3a2a16">MERCY FALLS MUNICIPAL CLOCK TOWER</text>
        <text x="0" y="6" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fill="#233447">EFFECTIVE DATE: JANUARY 1</text>
        <text x="0" y="54" textAnchor="middle" fontFamily="Georgia, serif" fontSize="21" fontWeight="bold" fill="#8f2c26">ACTIVE PRESERVATION — DEMOLITION GRANT VOID</text>

        <line x1="-290" y1="138" x2="40" y2="138" stroke="#4a3b26" strokeWidth="2.5" />
        <text x="-125" y="124" textAnchor="middle" fontFamily="Georgia, serif" fontSize="25" fontStyle="italic" fill="#1e324a">Caleb Halstead</text>
        <text x="-125" y="168" textAnchor="middle" fontFamily="Georgia, serif" fontSize="16" letterSpacing="1.5" fill="#4f402a">COUNTY PRESERVATION INSPECTOR</text>

        {/* Gleaming raised brass county embosser seal stamped into lower-right corner */}
        {sealed && (
          <g transform={`translate(215 112) scale(${sealScale})`}>
            <polygon points="-24,48 -42,118 -8,96 14,122 22,52" fill="#94322b" stroke="#471612" strokeWidth="3" />
            <circle cx="0" cy="0" r="68" fill="url(#brassMetal)" stroke="#4f3710" strokeWidth="5" />
            <circle cx="0" cy="0" r="54" fill="none" stroke="#fff0c4" strokeWidth="2.5" strokeDasharray="6 4" />
            <text x="0" y="-12" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" fontWeight="bold" fill="#36240a">COUNTY SEAL</text>
            <text x="0" y="12" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" fontWeight="bold" fill="#36240a">VERMONT</text>
            <text x="0" y="34" textAnchor="middle" fontFamily="Georgia, serif" fontSize="13" fontWeight="bold" fill="#5e3e12">JAN 1</text>
          </g>
        )}
      </g>

      <Lantern x={175} y={845} s={1.08} frame={frame} dim={dawnActive ? 0.65 : 1} />
    </Base>
  );
};

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "townsquare": return <TownsquareScene frame={frame} dur={dur} />;
      case "tower": return <TowerScene frame={frame} dur={dur} />;
      case "clockface": return <ClockfaceScene frame={frame} dur={dur} />;
      case "gears": return <GearsScene frame={frame} dur={dur} />;
      case "keeperroom": return <KeeperroomScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "stairwell": return <StairwellScene frame={frame} dur={dur} />;
      case "thirteenth": return <ThirteenthScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <TownsquareScene frame={frame} dur={dur} />;
    }
  };
  return (
    <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <Defs />{render()}
    </svg>
  );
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
          <Img src={staticFile("simulasi-clocktower.webp")} style={{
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
