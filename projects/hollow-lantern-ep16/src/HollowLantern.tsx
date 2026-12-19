import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep16 — The County Snowplow That Plows One Extra Mile. Night File 2.5D fog/forest.
// Written by Muse after Neon + Hydrogen quota limits (19 Dec 2026).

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
const CAMS: Record<string, [number, number, number, number, number, number]> = {
  casewall: [-26, 22, 10, -8, 1.0, 1.06],
  route: [30, -34, -6, 8, 1.02, 1.09],
  yard: [-20, 18, 14, -16, 1.0, 1.08],
  mailbox: [16, -14, -8, 6, 1.03, 1.11],
  marker: [-12, 10, 8, -6, 1.04, 1.12],
  whiteout: [18, -16, 10, -10, 1.0, 1.07],
  cab: [-30, 26, -6, 8, 1.01, 1.08],
  extramile: [14, -18, -14, 12, 1.02, 1.09],
  figure: [-14, 12, 6, -8, 1.04, 1.11],
  plowbank: [20, -20, 8, -10, 1.0, 1.08],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.route;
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
      <stop offset="0%" stopColor="#27354d" /><stop offset="58%" stopColor="#5d6474" /><stop offset="100%" stopColor="#a08b74" />
    </linearGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.85" /><stop offset="45%" stopColor="#ff9a2e" stopOpacity="0.32" /><stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.5" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e9dfc8" /><stop offset="100%" stopColor="#cbbd9c" />
    </linearGradient>
    <linearGradient id="snowg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#aebfd2" /><stop offset="100%" stopColor="#5f738c" />
    </linearGradient>
    <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="blur14" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
    <filter id="blur28" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="28" /></filter>
  </defs>
);

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 7, n = 130, op = 0.8 }) => {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: n }, () => ({ x: rnd() * 2100 - 90, y: rnd() * 560 - 40, r: 0.8 + rnd() * 1.9, o: 0.25 + rnd() * 0.75 }));
  return <g opacity={op}>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe7f2" opacity={s.o} />)}</g>;
};
const Moon: React.FC<{ x?: number; y?: number; r?: number }> = ({ x = 1560, y = 168, r = 62 }) => (
  <g><circle cx={x} cy={y} r={r * 2.6} fill="url(#moonGlow)" /><circle cx={x} cy={y} r={r} fill="#e6ebf2" />
    <circle cx={x - r * 0.34} cy={y - r * 0.18} r={r * 0.16} fill="#c9d2de" opacity="0.7" />
    <circle cx={x + r * 0.28} cy={y + r * 0.34} r={r * 0.12} fill="#c9d2de" opacity="0.6" /></g>
);
const Sky: React.FC<{ dawn?: boolean }> = ({ dawn = false }) => (
  <g><rect x="-260" y="-160" width="2440" height="1400" fill={dawn ? "url(#dawn)" : "url(#sky)"} />
    {!dawn && <Stars />}</g>
);

// snow-covered fir tree
const Fir: React.FC<{ x: number; groundY: number; h: number; color?: string; snow?: boolean; lights?: boolean; tag?: boolean; frame?: number; op?: number }> =
  ({ x, groundY, h, color = "#10241c", snow = true, lights = false, tag = false, frame = 0, op = 1 }) => {
    const w = h * 0.46;
    const tiers = [0, 1, 2, 3];
    const rnd = mulberry32(Math.round(x * 3 + h));
    const bulbs = lights ? Array.from({ length: 26 }, () => {
      const t = rnd(); const y = groundY - h * 0.12 - t * h * 0.8;
      const half = w * 0.5 * (1 - t * 0.78);
      return { cx: x + (rnd() * 2 - 1) * half, cy: y, r: 4 + rnd() * 5, ph: rnd() * 6.28 };
    }) : [];
    return (
      <g opacity={op}>
        <rect x={x - h * 0.025} y={groundY - h * 0.1} width={h * 0.05} height={h * 0.12} fill="#2a1c12" />
        {tiers.map((i) => {
          const t = i / 4;
          const ty = groundY - h * (0.06 + t * 0.78);
          const tw = w * (1 - t * 0.62);
          const top = ty - h * 0.34;
          return (
            <g key={i}>
              <polygon points={`${x},${top} ${x - tw / 2},${ty} ${x + tw / 2},${ty}`} fill={color} />
              {snow && <polygon points={`${x},${top} ${x - tw * 0.3},${top + h * 0.16} ${x + tw * 0.3},${top + h * 0.16}`} fill="#d7e2ee" opacity="0.75" />}
              {snow && <path d={`M${x - tw / 2},${ty} Q${x},${ty - h * 0.05} ${x + tw / 2},${ty} L${x + tw / 2},${ty - h * 0.035} Q${x},${ty - h * 0.085} ${x - tw / 2},${ty - h * 0.035} Z`} fill="#c9d8e8" opacity="0.55" />}
            </g>
          );
        })}
        {bulbs.map((b, i) => (
          <g key={i}><circle cx={b.cx} cy={b.cy} r={b.r * 3.2} fill="url(#amberGlow)" opacity={0.7 * pulse(frame, b.ph)} />
            <circle cx={b.cx} cy={b.cy} r={b.r} fill="#ffd9a0" opacity={pulse(frame, b.ph)} /></g>
        ))}
        {tag && (
          <g transform={`translate(${x + w * 0.22} ${groundY - h * 0.52}) rotate(6)`}>
            <line x1="0" y1="-34" x2="0" y2="0" stroke="#cbbd9c" strokeWidth="4" />
            <rect x="-34" y="0" width="68" height="92" rx="6" fill="#b02a24" />
            <circle cx="0" cy="14" r="7" fill="#e9dfc8" />
            <line x1="-20" y1="40" x2="20" y2="40" stroke="#f2d8d5" strokeWidth="5" opacity="0.85" />
            <line x1="-20" y1="60" x2="14" y2="60" stroke="#f2d8d5" strokeWidth="5" opacity="0.7" />
          </g>
        )}
      </g>
    );
  };

// perspective rows of firs either side of a lane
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
  ({ frame, y = 760, op = 0.5, speed = 0.55, tint = "#b9c9dc" }) => {
    const rnd = mulberry32(41);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 99 }) => {
  const rnd = mulberry32(seed);
  const branches = Array.from({ length: 9 }, (_, i) => ({
    x: (i % 2 === 0 ? -60 + rnd() * 320 : 1660 + rnd() * 320), y: rnd() * 980, len: 260 + rnd() * 420,
    ang: (i % 2 === 0 ? 18 + rnd() * 30 : 132 + rnd() * 30), ph: rnd() * 6.28,
  }));
  return (
    <g filter="url(#blur6)" opacity="0.5">
      {branches.map((b, i) => {
        const sway = Math.sin(frame * 0.016 + b.ph) * 9;
        const rad = (b.ang * Math.PI) / 180;
        const x2 = b.x + Math.cos(rad) * b.len, y2 = b.y + Math.sin(rad) * b.len * 0.42 + sway;
        const needles = Array.from({ length: 13 }, (_, j) => {
          const t = j / 12, nx = b.x + (x2 - b.x) * t, ny = b.y + (y2 - b.y) * t;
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
      <circle cx="0" cy="0" r={150} fill="url(#amberGlow)" opacity={0.85 * p} />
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

const TallFigure: React.FC<{ x: number; y: number; s?: number; op?: number; frame?: number }> =
  ({ x, y, s = 1, op = 0.92, frame = 0 }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
      <g fill="#050b13">
        <ellipse cx="0" cy="-252" rx="58" ry="14" />
        <circle cx="0" cy="-232" r="27" />
        <path d="M-36,0 Q-42,-168 -16,-208 L16,-208 Q42,-168 36,0 Q0,16 -36,0 Z" />
        <path d="M-18,-192 Q-84,-120 -76,-44 L-50,-40 Q-54,-108 -8,-162 Z" />
        <path d="M18,-192 Q82,-140 92,-76 L66,-68 Q52,-128 8,-162 Z" />
      </g>
      <path d="M-40,-206 Q0,-226 40,-206 L34,-188 Q0,-204 -34,-188 Z" fill="#d7e2ee" opacity="0.8" />
      <Lantern x={104} y={-52} s={0.62} frame={frame} />
    </g>
  );

// wooden sales shack
const SnowGround: React.FC<{ y?: number; dawn?: boolean }> = ({ y = 900, dawn = false }) => (
  <g><rect x="-260" y={y} width="2440" height={1240 - y} fill={dawn ? "#8d99a8" : "url(#snowg)"} opacity="0.92" /></g>
);

// ---------- scenes ----------

// ---------- Ep16 components ----------
const Snowfall: React.FC<{ frame: number; n?: number; op?: number; speed?: number }> = ({ frame, n = 140, op = 0.85, speed = 2.2 }) => {
  const rnd = mulberry32(1234);
  const flakes = Array.from({ length: n }, () => ({ x: rnd() * 2200 - 140, y: rnd() * 1200, r: 1.6 + rnd() * 4.2, ph: rnd() * 6.28, v: 0.6 + rnd() * 0.9 }));
  return <g opacity={op}>{flakes.map((f, i) => {
    const y = ((f.y + frame * speed * f.v) % 1240) - 80;
    const x = f.x + Math.sin(frame * 0.02 + f.ph) * 26 + frame * 0.35 * f.v % 200;
    return <circle key={i} cx={x} cy={y} r={f.r} fill="#eef3fa" opacity={0.45 + (i % 5) * 0.11} />;
  })}</g>;
};

const Road: React.FC<{ banks?: boolean; tracks?: boolean }> = ({ banks = true, tracks = true }) => (
  <g>
    <polygon points="560,1080 880,600 1040,600 1420,1080" fill="#5d6d82" />
    <polygon points="660,1080 915,605 1005,605 1300,1080" fill="#7e90a8" opacity="0.9" />
    {tracks && <g stroke="#4a5a70" strokeWidth="16" opacity="0.55" fill="none">
      <path d="M800,1080 L945,610" /><path d="M1160,1080 L985,610" /></g>}
    {banks && <g fill="#c9d8e8">
      <path d="M420,1080 L860,600 L900,600 L640,1080 Z" opacity="0.9" />
      <path d="M1500,1080 L1060,600 L1020,600 L1280,1080 Z" opacity="0.9" />
      <ellipse cx="560" cy="1020" rx="260" ry="70" opacity="0.8" />
      <ellipse cx="1420" cy="1020" rx="280" ry="74" opacity="0.8" /></g>}
  </g>
);

const Plow: React.FC<{ x: number; y: number; s?: number; frame: number; spray?: boolean }> = ({ x, y, s = 1, frame, spray = true }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx="60" cy="-210" r="330" fill="url(#amberGlow)" opacity={0.55 * pulse(frame, 4)} />
    {/* headlight cone */}
    <polygon points="330,-150 980,-60 980,60 330,-70" fill="#ffe9b8" opacity="0.16" />
    {/* dump bed */}
    <rect x="-430" y="-300" width="470" height="190" rx="10" fill="#b85a18" />
    <rect x="-430" y="-330" width="470" height="42" rx="10" fill="#8f430f" />
    <path d="M-430,-330 Q-200,-372 40,-330 L40,-300 L-430,-300 Z" fill="#d7e2ee" />
    {[0,1,2,3].map(i => <line key={i} x1={-400 + i * 115} y1="-292" x2={-400 + i * 115} y2="-118" stroke="#7c3a0d" strokeWidth="10" opacity="0.8" />)}
    <text x="-195" y="-196" textAnchor="middle" fontFamily="Georgia, serif" fontSize="44" letterSpacing="3" fill="#f7e8d2">HARROW CO.</text>
    <text x="-195" y="-148" textAnchor="middle" fontFamily="Georgia, serif" fontSize="34" letterSpacing="4" fill="#f7e8d2">ROUTE 6</text>
    {/* cab */}
    <path d="M52,-110 L52,-310 L210,-310 L300,-196 L330,-110 Z" fill="#c9641c" />
    <path d="M76,-286 L196,-286 L262,-204 L76,-204 Z" fill="#b9d2e4" opacity="0.92" />
    <rect x="52" y="-196" width="150" height="86" fill="#a34e12" opacity="0.85" />
    <circle cx="322" cy="-128" r="17" fill="#ffe9b8" />
    <circle cx="322" cy="-128" r="44" fill="url(#amberGlow)" opacity={0.9 * pulse(frame, 1)} />
    {/* beacon */}
    <rect x="118" y="-344" width="46" height="34" rx="8" fill="#ffb84d" opacity={pulse(frame, 7)} />
    <circle cx="141" cy="-327" r="95" fill="url(#amberGlow)" opacity={0.85 * pulse(frame, 7)} />
    {/* chassis + wheels */}
    <rect x="-440" y="-116" width="780" height="34" fill="#20242c" />
    {[-330, -150, 190].map((wx, i) => (
      <g key={i}><circle cx={wx} cy="-52" r="56" fill="#11151c" /><circle cx={wx} cy="-52" r="26" fill="#5a6675" /><circle cx={wx} cy="-52" r="10" fill="#2c333e" /></g>
    ))}
    {/* blade */}
    <path d="M356,-196 L520,-150 L520,6 L356,-30 Q330,-112 356,-196 Z" fill="#39424f" />
    <path d="M356,-196 L520,-150 L520,-118 L362,-158 Z" fill="#d7e2ee" opacity="0.85" />
    <line x1="330" y1="-140" x2="400" y2="-120" stroke="#20242c" strokeWidth="16" />
    {spray && <g fill="#eef3fa">{Array.from({ length: 26 }, (_, i) => {
      const t = ((frame * 0.03 + i * 0.37) % 1);
      return <circle key={i} cx={520 + t * 330} cy={-40 - Math.sin(t * Math.PI) * 190 + (i % 5) * 14} r={5 + t * 15} opacity={0.75 * (1 - t)} />;
    })}</g>}
  </g>
);

const Mailbox: React.FC<{ x: number; y: number; s?: number; flag?: number; open?: boolean }> = ({ x, y, s = 1, flag = 1, open = false }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-14" y="-190" width="28" height="200" fill="#3a2c1e" />
    <path d="M-105,-190 L-105,-268 Q-105,-330 0,-330 Q105,-330 105,-268 L105,-190 Z" fill="#2c3542" />
    <path d="M-105,-268 Q-105,-330 0,-330 Q105,-330 105,-268 L84,-268 Q84,-306 0,-306 Q-84,-306 -84,-268 Z" fill="#d7e2ee" opacity="0.9" />
    {open
      ? <g><ellipse cx="0" cy="-252" rx="72" ry="58" fill="#0a0e14" /><rect x="-52" y="-292" width="104" height="76" rx="6" fill="#e9dfc8" transform="rotate(-4)" />
          <line x1="-36" y1="-264" x2="36" y2="-264" stroke="#5a4a33" strokeWidth="6" /><line x1="-36" y1="-240" x2="24" y2="-240" stroke="#5a4a33" strokeWidth="6" /></g>
      : <g><circle cx="0" cy="-252" r="13" fill="#c8a24a" /><text x="0" y="-208" textAnchor="middle" fontFamily="Georgia, serif" fontSize="40" letterSpacing="4" fill="#e8e2d0">2701</text></g>}
    <g transform={`translate(112 -300) rotate(${-78 * flag})`}>
      <rect x="-7" y="-92" width="14" height="96" fill="#8a2f2b" />
      <rect x="-7" y="-132" width="58" height="44" rx="6" fill="#b03a32" />
    </g>
    <ellipse cx="0" cy="8" rx="130" ry="22" fill="#c9d8e8" opacity="0.85" />
  </g>
);

const MarkerSign: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-11" y="-330" width="22" height="340" fill="#4a515c" />
    <rect x="-92" y="-452" width="184" height="150" rx="12" fill="#14532d" stroke="#e8e2d0" strokeWidth="7" />
    <text x="0" y="-386" textAnchor="middle" fontFamily="Georgia, serif" fontSize="34" letterSpacing="4" fill="#e8e2d0">MILE</text>
    <text x="0" y="-322" textAnchor="middle" fontFamily="Georgia, serif" fontSize="72" fill="#ffffff">27</text>
    <g transform="translate(0 -252) rotate(-2)">
      <rect x="-150" y="-40" width="300" height="80" rx="8" fill="#e9dfc8" stroke="#4a3b26" strokeWidth="6" />
      <text x="0" y="13" textAnchor="middle" fontFamily="Georgia, serif" fontSize="38" letterSpacing="3" fill="#4a3b26">TURNAROUND</text>
    </g>
    <path d="M-92,-452 Q0,-478 92,-452 L92,-434 Q0,-458 -92,-434 Z" fill="#d7e2ee" />
    <ellipse cx="0" cy="8" rx="120" ry="20" fill="#c9d8e8" opacity="0.85" />
  </g>
);

const Garage: React.FC<{ x: number; y: number; s?: number; frame: number }> = ({ x, y, s = 1, frame }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx="0" cy="-230" r="400" fill="url(#amberGlow)" opacity={0.5 * pulse(frame, 2)} />
    <rect x="-470" y="-380" width="940" height="380" fill="#33404f" />
    {[0,1,2,3,4,5].map(i => <line key={i} x1="-470" y1={-380 + i * 64} x2="470" y2={-380 + i * 64} stroke="#232e3a" strokeWidth="7" />)}
    <polygon points="-530,-380 0,-540 530,-380" fill="#232e3a" />
    <polygon points="-530,-380 0,-540 530,-380 460,-380 0,-500 -460,-380" fill="#d7e2ee" opacity="0.9" />
    <g transform="translate(0 -438)"><rect x="-300" y="-42" width="600" height="84" rx="8" fill="#57402a" stroke="#241a12" strokeWidth="6" />
      <text x="0" y="15" textAnchor="middle" fontFamily="Georgia, serif" fontSize="42" letterSpacing="4" fill="#f2e4c4">HARROW COUNTY YARD</text></g>
    <rect x="-400" y="-300" width="330" height="300" fill="#46566a" stroke="#1c242f" strokeWidth="9" />
    {[0,1,2,3].map(i => <line key={i} x1="-400" y1={-300 + i * 76} x2="-70" y2={-300 + i * 76} stroke="#2c3846" strokeWidth="8" />)}
    <rect x="30" y="-300" width="180" height="150" fill="#ffb84d" opacity={0.85 * pulse(frame, 3)} stroke="#1c242f" strokeWidth="9" />
    <line x1="120" y1="-300" x2="120" y2="-150" stroke="#1c242f" strokeWidth="8" />
    <rect x="280" y="-320" width="130" height="320" fill="#2a3442" stroke="#171f29" strokeWidth="8" />
    <circle cx="386" cy="-160" r="10" fill="#c8a24a" />
    <Lantern x={-452} y={-330} s={0.7} frame={frame} />
  </g>
);

const Base: React.FC<{ frame: number; dur: number; kind: string; children: React.ReactNode; white?: boolean }> = ({ frame, dur, kind, children, white = false }) => {
  const cam = getCam(kind, frame, dur);
  return (
    <g>
      <Sky /><Moon />
      <Layer cam={cam} depth={0.25}><PineBand seed={31} baseY={640} h={300} color="#0b1a2b" op={0.95} /></Layer>
      <Layer cam={cam} depth={0.55}><PineBand seed={77} baseY={720} h={360} color="#0a1c14" /></Layer>
      <SnowGround y={660} />
      <Layer cam={cam} depth={1}>{children}</Layer>
      <Fog frame={frame} y={800} op={white ? 0.75 : 0.42} speed={white ? 1.1 : 0.55} />
      <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
      <Snowfall frame={frame} n={white ? 320 : 150} op={white ? 0.95 : 0.8} speed={white ? 4.4 : 2.2} />
      {white && <rect x="-260" y="-160" width="2440" height="1400" fill="#dfe8f2" opacity={0.2 + 0.07 * Math.sin(frame * 0.02)} />}
    </g>
  );
};

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cam = getCam("casewall", frame, dur);
  const cards = [
    { x: 300, y: 300, r: -4, label: "ROUTE 6", kind: "plow" },
    { x: 640, y: 250, r: 3, label: "MILE 27", kind: "marker" },
    { x: 980, y: 310, r: -2, label: "BOX 2701", kind: "mailbox" },
    { x: 1320, y: 250, r: 4, label: "COUNTY YARD", kind: "yard" },
    { x: 1620, y: 320, r: -3, label: "EXTRA MILE", kind: "road" },
  ];
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#10151f" />
      <rect x="-260" y="-160" width="2440" height="1400" fill="#1c2735" opacity="0.55" />
      <Layer cam={cam} depth={1}>
        <text x="960" y="152" textAnchor="middle" fontFamily="Georgia, serif" fontSize="54" letterSpacing="7" fill="#e8e2d0">CASE FILE — HARROW COUNTY</text>
        <line x1="420" y1="166" x2="1500" y2="166" stroke="#8a2f2b" strokeWidth="4" />
        {cards.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y + 58}) rotate(${c.r})`}>
            <rect x="-132" y="-118" width="264" height="300" fill="#e9e4d6" />
            <rect x="-114" y="-100" width="228" height="216" fill="#0d1c33" />
            {c.kind === "plow" && <g transform="translate(0 96) scale(0.24)"><Plow x={0} y={0} frame={frame} spray={false} /></g>}
            {c.kind === "marker" && <g transform="translate(0 112) scale(0.42)"><MarkerSign x={0} y={0} /></g>}
            {c.kind === "mailbox" && <g transform="translate(0 112) scale(0.55)"><Mailbox x={0} y={0} /></g>}
            {c.kind === "yard" && <g transform="translate(0 110) scale(0.2)"><Garage x={0} y={0} frame={frame} /></g>}
            {c.kind === "road" && <g><circle cx="62" cy="-58" r="24" fill="#e6ebf2" /><polygon points="-40,116 -8,-40 14,-40 52,116" fill="#77879c" /><Fir x={-76} groundY={110} h={170} /><Fir x={84} groundY={110} h={150} /><Lantern x={0} y={-6} s={0.34} frame={frame} /></g>}
            <text x="0" y="156" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" letterSpacing="3" fill="#33302a">{c.label}</text>
            <circle cx="0" cy="-118" r="13" fill="#b03a32" /><circle cx="-4" cy="-122" r="4" fill="#e8a49e" />
          </g>
        ))}
        <polyline points="300,240 640,190 980,250 1320,190 1620,260" fill="none" stroke="#b03a32" strokeWidth="4" opacity="0.85" />
        <polyline points="300,240 980,250 1620,260" fill="none" stroke="#b03a32" strokeWidth="3" opacity="0.5" />
        <g transform="translate(620 742) rotate(-2)">
          <rect x="-360" y="-118" width="720" height="236" fill="url(#paper)" />
          <text x="0" y="-66" textAnchor="middle" fontFamily="Georgia, serif" fontSize="34" fill="#4a3b26">WINTER RULES — R. CALLOWAY</text>
          <text x="0" y="-12" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fill="#5a4a33">1. Turn at twenty seven.</text>
          <text x="0" y="36" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fill="#5a4a33">2. Never drive a mile you did not plow.</text>
          <text x="0" y="84" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fill="#5a4a33">3. Answer the radio with your route only.</text>
        </g>
        <g transform={`translate(1400 742) rotate(${closing ? -7 : -5})`}>
          <rect x="-340" y="-62" width="680" height="124" fill="none" stroke="#b03a32" strokeWidth="7" opacity="0.9" />
          <text x="0" y="16" textAnchor="middle" fontFamily="Georgia, serif" fontSize="40" letterSpacing="3" fill="#c94f46">{closing ? "DO NOT ACCEPT THE ROUTE" : "TURN AT 27"}</text>
        </g>
        <Lantern x={176} y={880} s={0.95} frame={frame} />
        <Lantern x={1760} y={880} s={0.95} frame={frame} />
      </Layer>
      <Fog frame={frame} y={1000} op={0.22} speed={0.4} />
    </g>
  );
};

const RouteScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="route">
    <Road />
    <Fir x={330} groundY={980} h={560} /><Fir x={1600} groundY={990} h={600} />
    <Plow x={880} y={1000} s={1.02} frame={frame} />
  </Base>
);
const YardScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="yard">
    <Garage x={760} y={960} s={0.98} frame={frame} />
    <Plow x={1390} y={1010} s={0.72} frame={frame} spray={false} />
    <MarkerSign x={240} y={1000} s={0.62} />
  </Base>
);
const MailboxScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const flag = 0.5 + 0.5 * Math.sin(frame * 0.008);
  return (
    <Base frame={frame} dur={dur} kind="mailbox">
      <Road />
      <Mailbox x={620} y={1000} s={1.25} flag={flag} />
      <Lantern x={1030} y={640} s={0.55} frame={frame} />
      <Fir x={1560} groundY={980} h={620} /><Fir x={300} groundY={900} h={430} />
    </Base>
  );
};
const MarkerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="marker">
    <Road />
    <MarkerSign x={560} y={1010} s={1.12} />
    <Mailbox x={1400} y={960} s={0.85} flag={1} />
    <TallFigure x={1010} y={700} s={0.62} frame={frame} op={0.75} />
  </Base>
);
const WhiteoutScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="whiteout" white>
    <Road banks={false} tracks={false} />
    <Plow x={900} y={1010} s={1.05} frame={frame} />
    <MarkerSign x={1560} y={950} s={0.7} />
  </Base>
);
const CabScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("cab", frame, dur);
  return (
    <g>
      <Sky /><Moon x={1250} y={190} r={52} />
      <Layer cam={cam} depth={0.5}><PineBand seed={55} baseY={700} h={340} color="#0a1c14" /></Layer>
      <SnowGround y={680} />
      <Layer cam={cam} depth={1}>
        <Road />
        <Mailbox x={1380} y={920} s={0.95} flag={1} open />
        <TallFigure x={1010} y={690} s={0.58} frame={frame} op={0.8} />
      </Layer>
      {/* cab frame */}
      <g>
        <path d="M0,0 L1920,0 L1920,1080 L0,1080 Z M240,150 L1680,150 L1780,1080 L140,1080 Z" fill="#0d1117" fillRule="evenodd" opacity="0.97" />
        <rect x="240" y="150" width="1440" height="26" fill="#1c242f" />
        <circle cx="560" cy="1010" r="190" fill="none" stroke="#05080d" strokeWidth="42" />
        <line x1="560" y1="1010" x2="560" y2="850" stroke="#05080d" strokeWidth="30" />
        <g transform="translate(1420 930)">
          <rect x="-150" y="-80" width="300" height="160" rx="16" fill="#151b24" stroke="#39424f" strokeWidth="6" />
          <circle cx="-86" cy="0" r="34" fill="#232e3a" /><circle cx="86" cy="0" r="34" fill="#232e3a" />
          <rect x="-40" y="-52" width="80" height="34" fill="#ffb84d" opacity={0.75 * pulse(frame, 9)} />
          <text x="0" y="58" textAnchor="middle" fontFamily="Georgia, serif" fontSize="28" letterSpacing="3" fill="#e8e2d0">ROUTE 6</text>
        </g>
        <circle cx="960" cy="120" r="70" fill="url(#amberGlow)" opacity={0.8 * pulse(frame, 7)} />
      </g>
      <Fog frame={frame} y={860} op={0.35} speed={0.6} />
      <Snowfall frame={frame} n={110} op={0.7} />
    </g>
  );
};
const ExtramileScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const t = smooth(frame / Math.max(1, dur));
  return (
    <Base frame={frame} dur={dur} kind="extramile">
      <Road />
      <Fir x={300} groundY={1000} h={640} /><Fir x={1630} groundY={1000} h={660} />
      <Mailbox x={1450} y={900} s={0.8} flag={1} open />
      <TallFigure x={960 + Math.sin(frame * 0.01) * 18} y={660 + t * 150} s={0.55 + t * 0.5} frame={frame} op={0.9} />
    </Base>
  );
};
const FigureScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="figure">
    <Road />
    <MarkerSign x={420} y={990} s={0.95} />
    <Plow x={700} y={1030} s={0.86} frame={frame} spray={false} />
    <TallFigure x={1420} y={980} s={1.55} frame={frame} op={0.96} />
  </Base>
);
const PlowbankScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const t = smooth(frame / Math.max(1, dur));
  return (
    <Base frame={frame} dur={dur} kind="plowbank">
      <Road />
      <Plow x={760} y={1020} s={0.95} frame={frame} />
      <g fill="#d7e2ee">
        <ellipse cx={1330} cy={930 - t * 60} rx={300 + t * 130} ry={90 + t * 130} opacity="0.96" />
        <ellipse cx={1180} cy={980 - t * 30} rx={220 + t * 90} ry={70 + t * 80} opacity="0.95" />
        <ellipse cx={1500} cy={990 - t * 24} rx={230 + t * 80} ry={66 + t * 70} opacity="0.95" />
      </g>
      <g opacity={1 - t * 0.85}><TallFigure x={1520} y={820} s={1.0} frame={frame} op={0.9} /></g>
      <MarkerSign x={300} y={980} s={0.8} />
    </Base>
  );
};

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "route": return <RouteScene frame={frame} dur={dur} />;
      case "yard": return <YardScene frame={frame} dur={dur} />;
      case "mailbox": return <MailboxScene frame={frame} dur={dur} />;
      case "marker": return <MarkerScene frame={frame} dur={dur} />;
      case "whiteout": return <WhiteoutScene frame={frame} dur={dur} />;
      case "cab": return <CabScene frame={frame} dur={dur} />;
      case "extramile": return <ExtramileScene frame={frame} dur={dur} />;
      case "figure": return <FigureScene frame={frame} dur={dur} />;
      case "plowbank": return <PlowbankScene frame={frame} dur={dur} />;
      default: return <RouteScene frame={frame} dur={dur} />;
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
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeIn * fadeOut }}>
      {SCENES.map((s, i) => (
        <Sequence key={i} from={s.start} durationInFrames={s.dur} premountFor={30}>
          <SceneInner kind={s.kind} dur={s.dur} overlap={i > 0 ? 18 : 0} index={i} />
        </Sequence>
      ))}
      {frame < 200 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 22 }}>
          <div style={{
            fontFamily: "Georgia, serif", letterSpacing: 14, fontSize: 40, color: "#e8e4d8",
            opacity: interpolate(frame, [12, 40, 170, 200], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            textShadow: "0 2px 16px rgba(0,0,0,0.9)",
          }}>HOLLOW LANTERN</div>
        </AbsoluteFill>
      )}
      {frame >= 3900 && frame < 4140 && (
        <AbsoluteFill style={{ opacity: interpolate(frame, [3900, 3930, 4110, 4140], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <Img src={staticFile("simulasi-snowplow.webp")} style={{
            width: "100%", height: "100%", objectFit: "cover",
            transform: `scale(${interpolate(frame, [3900, 4140], [1.03, 1.1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}) translate(${interpolate(frame, [3900, 4140], [18, -18], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px, ${interpolate(frame, [3900, 4140], [6, -6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
          }} />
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
