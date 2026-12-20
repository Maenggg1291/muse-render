import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep17 — The Carolers Who Sing the Third Verse. Night File 2.5D fog/forest.
// Written by Muse after Neon + Hydrogen quota limits (20 Dec 2026, reset ~2h41m).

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
  lane: [30, -34, -6, 8, 1.02, 1.09],
  house: [-20, 18, 14, -16, 1.0, 1.08],
  window: [16, -14, -8, 6, 1.03, 1.11],
  choir: [-12, 10, 8, -6, 1.04, 1.12],
  door: [18, -16, 10, -10, 1.0, 1.07],
  pantry: [-30, 26, -6, 8, 1.01, 1.08],
  piano: [14, -18, -14, 12, 1.02, 1.09],
  footprints: [-14, 12, 6, -8, 1.04, 1.11],
  songbook: [20, -20, 8, -10, 1.0, 1.08],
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

// ---------- Ep17 components ----------
const Snowfall: React.FC<{ frame: number; n?: number; op?: number; speed?: number }> = ({ frame, n = 140, op = 0.85, speed = 2.2 }) => {
  const rnd = mulberry32(1234);
  const flakes = Array.from({ length: n }, () => ({ x: rnd() * 2200 - 140, y: rnd() * 1200, r: 1.6 + rnd() * 4.2, ph: rnd() * 6.28, v: 0.6 + rnd() * 0.9 }));
  return <g opacity={op}>{flakes.map((f, i) => {
    const y = ((f.y + frame * speed * f.v) % 1240) - 80;
    const x = f.x + Math.sin(frame * 0.02 + f.ph) * 26 + frame * 0.35 * f.v % 200;
    return <circle key={i} cx={x} cy={y} r={f.r} fill="#eef3fa" opacity={0.45 + (i % 5) * 0.11} />;
  })}</g>;
};

const Lane: React.FC = () => (
  <g>
    <polygon points="560,1080 880,600 1040,600 1420,1080" fill="#5d6d82" />
    <polygon points="660,1080 915,605 1005,605 1300,1080" fill="#7e90a8" opacity="0.9" />
    <g stroke="#4a5a70" strokeWidth="14" opacity="0.5" fill="none"><path d="M800,1080 L945,610" /><path d="M1160,1080 L985,610" /></g>
    <g fill="#c9d8e8"><ellipse cx="520" cy="1020" rx="300" ry="74" opacity="0.85" /><ellipse cx="1440" cy="1020" rx="320" ry="78" opacity="0.85" /></g>
    {/* stone walls */}
    {[0,1,2,3,4,5].map(i => <g key={i} fill="#39424f"><ellipse cx={300 + i * 95} cy={900 - i * 42} rx={62 - i * 5} ry={30 - i * 2} /><ellipse cx={1620 - i * 95} cy={900 - i * 42} rx={62 - i * 5} ry={30 - i * 2} /></g>)}
  </g>
);

const House: React.FC<{ x: number; y: number; s?: number; frame: number; dark?: boolean }> = ({ x, y, s = 1, frame, dark = false }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx="0" cy="-260" r="430" fill="url(#amberGlow)" opacity={dark ? 0.18 : 0.5 * pulse(frame, 2)} />
    <rect x="-380" y="-420" width="760" height="420" fill="#3d2f28" />
    {[0,1,2,3,4,5,6].map(i => <line key={i} x1="-380" y1={-420 + i * 62} x2="380" y2={-420 + i * 62} stroke="#2a201b" strokeWidth="7" />)}
    <polygon points="-450,-420 0,-640 450,-420" fill="#241a16" />
    <polygon points="-450,-420 0,-640 450,-420 380,-420 0,-580 -380,-420" fill="#d7e2ee" opacity="0.95" />
    <rect x="230" y="-610" width="74" height="150" fill="#574a42" />
    <path d="M267,-620 Q240,-700 285,-760 Q320,-810 295,-880" fill="none" stroke="#b9c9dc" strokeWidth="26" strokeLinecap="round" opacity="0.35" />
    {/* windows with candles */}
    {[-260, 190].map((wx, i) => (
      <g key={i}>
        <rect x={wx} y="-350" width="150" height="190" fill={dark ? "#16202e" : "#ffb84d"} opacity={dark ? 1 : 0.88 * pulse(frame, i * 3)} stroke="#1c1410" strokeWidth="10" />
        <line x1={wx + 75} y1="-350" x2={wx + 75} y2="-160" stroke="#1c1410" strokeWidth="8" />
        <line x1={wx} y1="-255" x2={wx + 150} y2="-255" stroke="#1c1410" strokeWidth="8" />
        {!dark && <g><rect x={wx + 62} y="-205" width="26" height="44" fill="#f2e4c4" /><ellipse cx={wx + 75} cy="-222" rx="11" ry="22" fill="#fff0c4" opacity={pulse(frame, i)} /></g>}
        <path d={`M${wx},-350 Q${wx + 75},-382 ${wx + 150},-350 L${wx + 150},-332 Q${wx + 75},-360 ${wx},-332 Z`} fill="#d7e2ee" />
      </g>
    ))}
    {/* door + wreath */}
    <rect x="-72" y="-320" width="144" height="320" fill="#24382e" stroke="#141f19" strokeWidth="9" />
    <circle cx="48" cy="-150" r="11" fill="#c8a24a" />
    <g transform="translate(0 -238)">
      <circle cx="0" cy="0" r="52" fill="none" stroke="#1d4630" strokeWidth="30" />
      <circle cx="0" cy="0" r="52" fill="none" stroke="#2a6b46" strokeWidth="12" strokeDasharray="10 14" />
      {[-40,-14,14,40].map((bx,i) => <circle key={i} cx={bx} cy={i % 2 ? 44 : -44} r="9" fill="#b03a32" />)}
      <polygon points="0,58 -26,96 0,84 26,96" fill="#b03a32" />
    </g>
    <rect x="-120" y="-18" width="240" height="20" fill="#57402a" />
    <Lantern x={-430} y={-330} s={0.72} frame={frame} />
    <Lantern x={430} y={-330} s={0.72} frame={frame} />
  </g>
);

const Singer: React.FC<{ x: number; y: number; s?: number; frame: number; flip?: boolean; book?: boolean }> =
  ({ x, y, s = 1, frame, flip = false, book = true }) => (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx="0" cy="6" rx="86" ry="16" fill="#c9d8e8" opacity="0.7" />
      <g fill="#050b13">
        <circle cx="0" cy="-238" r="30" />
        <path d="M-44,0 Q-50,-170 -20,-214 L20,-214 Q50,-170 44,0 Q0,18 -44,0 Z" />
        <path d="M-20,-196 Q-88,-140 -92,-72 L-64,-64 Q-56,-124 -10,-166 Z" />
        <path d="M20,-196 Q84,-152 96,-96 L68,-86 Q54,-140 10,-166 Z" />
      </g>
      <path d="M-34,-252 Q0,-278 34,-252 L30,-230 Q0,-248 -30,-230 Z" fill="#d7e2ee" opacity="0.85" />
      <rect x="-30" y="-214" width="60" height="26" rx="10" fill="#6e2a2a" />
      {book && <g transform="translate(0 -128) rotate(-3)">
        <path d="M0,0 L-62,-16 L-62,44 L0,60 Z" fill="#e9dfc8" /><path d="M0,0 L62,-16 L62,44 L0,60 Z" fill="#ded0ae" />
        <path d="M0,0 L-62,-16 L-62,44 L0,60 L62,44 L62,-16 Z" fill="none" stroke="#4a3b26" strokeWidth="6" />
        {[-34,-12,10].map((ly,i) => <g key={i} stroke="#5a4a33" strokeWidth="5"><line x1="-48" y1={ly + 14} x2="-14" y2={ly + 22} /><line x1="14" y1={ly + 22} x2="48" y2={ly + 14} /></g>)}
      </g>}
      <Lantern x={112} y={-78} s={0.58} frame={frame} />
    </g>
  );

const Choir: React.FC<{ frame: number; y?: number; s?: number; spread?: number }> = ({ frame, y = 960, s = 1, spread = 1 }) => (
  <g>
    <Singer x={960 - 430 * spread} y={y - 40} s={s * 0.86} frame={frame} />
    <Singer x={960 - 215 * spread} y={y} s={s} frame={frame} />
    <Singer x={960} y={y - 64} s={s * 1.08} frame={frame} />
    <Singer x={960 + 215 * spread} y={y} s={s} frame={frame} flip />
    <Singer x={960 + 430 * spread} y={y - 40} s={s * 0.86} frame={frame} flip />
    {/* breath cloud */}
    <g filter="url(#blur14)" opacity="0.4"><ellipse cx="960" cy={y - 300 * s} rx={520 * spread} ry="58" fill="#dfe8f2" /></g>
  </g>
);

const Base: React.FC<{ frame: number; dur: number; kind: string; children: React.ReactNode }> = ({ frame, dur, kind, children }) => {
  const cam = getCam(kind, frame, dur);
  return (
    <g>
      <Sky /><Moon />
      <Layer cam={cam} depth={0.25}><PineBand seed={31} baseY={640} h={300} color="#0b1a2b" op={0.95} /></Layer>
      <Layer cam={cam} depth={0.55}><PineBand seed={77} baseY={720} h={360} color="#0a1c14" /></Layer>
      <SnowGround y={660} />
      <Layer cam={cam} depth={1}>{children}</Layer>
      <Fog frame={frame} y={800} op={0.42} speed={0.55} />
      <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
      <Snowfall frame={frame} n={150} op={0.8} speed={2.2} />
    </g>
  );
};

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cam = getCam("casewall", frame, dur);
  const cards = [
    { x: 300, y: 300, r: -4, label: "TALLOW LANE", kind: "house" },
    { x: 640, y: 250, r: 3, label: "THE CHOIR", kind: "choir" },
    { x: 980, y: 310, r: -2, label: "SONGBOOK", kind: "book" },
    { x: 1320, y: 250, r: 4, label: "THE DOOR", kind: "door" },
    { x: 1620, y: 320, r: -3, label: "THIRD VERSE", kind: "lantern" },
  ];
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#10151f" />
      <rect x="-260" y="-160" width="2440" height="1400" fill="#1c2735" opacity="0.55" />
      <Layer cam={cam} depth={1}>
        <text x="960" y="152" textAnchor="middle" fontFamily="Georgia, serif" fontSize="54" letterSpacing="7" fill="#e8e2d0">CASE FILE — TALLOW LANE</text>
        <line x1="420" y1="166" x2="1500" y2="166" stroke="#8a2f2b" strokeWidth="4" />
        {cards.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y + 58}) rotate(${c.r})`}>
            <rect x="-132" y="-118" width="264" height="300" fill="#e9e4d6" />
            <rect x="-114" y="-100" width="228" height="216" fill="#0d1c33" />
            {c.kind === "house" && <g transform="translate(0 110) scale(0.26)"><House x={0} y={0} frame={frame} /></g>}
            {c.kind === "choir" && <g transform="translate(-403 10) scale(0.42)"><Choir frame={frame} y={240} s={1.35} spread={0.42} /></g>}
            {c.kind === "book" && <g transform="translate(0 6) scale(1.15)"><path d="M0,-40 L-84,-62 L-84,52 L0,74 Z" fill="#e9dfc8" /><path d="M0,-40 L84,-62 L84,52 L0,74 Z" fill="#ded0ae" /><path d="M0,-40 L-84,-62 L-84,52 L0,74 L84,52 L84,-62 Z" fill="none" stroke="#4a3b26" strokeWidth="7" />{[-34,-8,18].map((ly,j) => <g key={j} stroke="#5a4a33" strokeWidth="6"><line x1="-64" y1={ly} x2="-16" y2={ly + 10} /><line x1="16" y1={ly + 10} x2="64" y2={ly} /></g>)}</g>}
            {c.kind === "door" && <g><rect x="-52" y="-92" width="104" height="208" fill="#24382e" stroke="#141f19" strokeWidth="7" /><circle cx="0" cy="-34" r="34" fill="none" stroke="#1d4630" strokeWidth="20" /><circle cx="34" cy="28" r="8" fill="#c8a24a" /><rect x="-52" y="104" width="104" height="10" fill="#ffb84d" opacity="0.9" /></g>}
            {c.kind === "lantern" && <g><Fir x={-72} groundY={110} h={180} /><Fir x={78} groundY={110} h={160} /><Lantern x={0} y={0} s={0.72} frame={frame} /></g>}
            <text x="0" y="156" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" letterSpacing="3" fill="#33302a">{c.label}</text>
            <circle cx="0" cy="-118" r="13" fill="#b03a32" /><circle cx="-4" cy="-122" r="4" fill="#e8a49e" />
          </g>
        ))}
        <polyline points="300,240 640,190 980,250 1320,190 1620,260" fill="none" stroke="#b03a32" strokeWidth="4" opacity="0.85" />
        <polyline points="300,240 980,250 1620,260" fill="none" stroke="#b03a32" strokeWidth="3" opacity="0.5" />
        <g transform="translate(620 742) rotate(-2)">
          <rect x="-360" y="-118" width="720" height="236" fill="url(#paper)" />
          <text x="0" y="-66" textAnchor="middle" fontFamily="Georgia, serif" fontSize="34" fill="#4a3b26">CHRISTMAS EVE RULES — A. PRICE</text>
          <text x="0" y="-12" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fill="#5a4a33">1. Never count the carolers.</text>
          <text x="0" y="36" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fill="#5a4a33">2. Never sing along.</text>
          <text x="0" y="84" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fill="#5a4a33">3. Never open the door on the third verse.</text>
        </g>
        <g transform={`translate(1400 742) rotate(${closing ? -7 : -5})`}>
          <rect x="-340" y="-62" width="680" height="124" fill="none" stroke="#b03a32" strokeWidth="7" opacity="0.9" />
          <text x="0" y="16" textAnchor="middle" fontFamily="Georgia, serif" fontSize="40" letterSpacing="3" fill="#c94f46">{closing ? "DO NOT SING ALONG" : "THIRD VERSE"}</text>
        </g>
        <Lantern x={176} y={880} s={0.95} frame={frame} />
        <Lantern x={1760} y={880} s={0.95} frame={frame} />
      </Layer>
      <Fog frame={frame} y={1000} op={0.22} speed={0.4} />
    </g>
  );
};

const LaneScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="lane">
    <Lane />
    <House x={360} y={880} s={0.62} frame={frame} />
    <House x={1560} y={880} s={0.62} frame={frame} />
    <Fir x={760} groundY={900} h={420} lights frame={frame} />
    <Fir x={1180} groundY={910} h={460} lights frame={frame} />
  </Base>
);
const HouseScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="house">
    <House x={880} y={990} s={1.05} frame={frame} />
    <Fir x={1580} groundY={1000} h={640} lights frame={frame} />
    <Fir x={260} groundY={960} h={500} />
  </Base>
);
const WindowScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("window", frame, dur);
  return (
    <g>
      <Sky /><Moon x={1500} y={180} r={54} />
      <Layer cam={cam} depth={0.5}><PineBand seed={55} baseY={700} h={340} color="#0a1c14" /></Layer>
      <SnowGround y={680} />
      <Layer cam={cam} depth={1}><Choir frame={frame} y={930} s={1.02} /></Layer>
      {/* interior window frame + frost */}
      <g>
        <path d="M0,0 L1920,0 L1920,1080 L0,1080 Z M300,120 L1620,120 L1620,1080 L300,1080 Z" fill="#17110d" fillRule="evenodd" opacity="0.98" />
        <rect x="300" y="120" width="1320" height="30" fill="#2a201b" />
        <line x1="960" y1="120" x2="960" y2="1080" stroke="#17110d" strokeWidth="34" />
        <g fill="#dfe8f2" opacity="0.5" filter="url(#blur14)">
          <ellipse cx="380" cy="220" rx="180" ry="110" /><ellipse cx="1540" cy="240" rx="190" ry="120" />
          <ellipse cx="420" cy="980" rx="240" ry="120" /><ellipse cx="1500" cy="980" rx="250" ry="120" />
        </g>
        <g transform="translate(180 880)"><rect x="-26" y="0" width="52" height="120" fill="#f2e4c4" /><ellipse cx="0" cy="-34" rx="20" ry="44" fill="#ffb84d" opacity={pulse(frame, 1)} /><circle cx="0" cy="-30" r="130" fill="url(#amberGlow)" opacity={0.8 * pulse(frame, 1)} /></g>
      </g>
      <Fog frame={frame} y={860} op={0.32} speed={0.6} />
      <Snowfall frame={frame} n={110} op={0.7} />
    </g>
  );
};
const ChoirScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const t = smooth(frame / Math.max(1, dur));
  return (
    <Base frame={frame} dur={dur} kind="choir">
      <Lane />
      <House x={960} y={760} s={0.58} frame={frame} dark />
      <Choir frame={frame} y={920 + t * 70} s={0.92 + t * 0.22} />
      <Fir x={250} groundY={980} h={580} /><Fir x={1680} groundY={980} h={600} />
    </Base>
  );
};
const DoorScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("door", frame, dur);
  const shake = Math.sin(frame * 0.35) * (frame % 240 < 60 ? 2.2 : 0.4);
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#2b1f16" />
      <Layer cam={cam} depth={1}>
        <g transform={`translate(${960 + shake} 560)`}>
          <circle cx="0" cy="-120" r="560" fill="url(#amberGlow)" opacity={0.4 * pulse(frame, 3)} />
          <rect x="-330" y="-470" width="660" height="1010" fill="#24382e" stroke="#101a14" strokeWidth="18" />
          {[0,1,2,3].map(i => <rect key={i} x={-330 + i * 165} y="-470" width="10" height="1010" fill="#18261e" />)}
          <rect x="-230" y="-400" width="460" height="300" fill="#0d1c33" stroke="#101a14" strokeWidth="14" />
          <g filter="url(#blur6)" opacity="0.9">
            <circle cx="-110" cy="-260" r="62" fill="none" stroke="#0a120d" strokeWidth="34" />
            <circle cx="110" cy="-260" r="62" fill="none" stroke="#0a120d" strokeWidth="34" />
            <circle cx="0" cy="-300" r="66" fill="none" stroke="#0a120d" strokeWidth="34" />
          </g>
          <circle cx="0" cy="-250" r="105" fill="none" stroke="#1d4630" strokeWidth="44" opacity="0.95" />
          <circle cx="248" cy="60" r="30" fill="#c8a24a" /><circle cx="248" cy="60" r="62" fill="url(#amberGlow)" opacity={0.7 * pulse(frame, 5)} />
          <rect x="-330" y="512" width="660" height="26" fill="#ffb84d" opacity={0.95 * pulse(frame, 2)} />
          <g fill="#dfe8f2" opacity="0.22" filter="url(#blur14)"><ellipse cx="-200" cy="-380" rx="110" ry="46" /><ellipse cx="200" cy="-380" rx="110" ry="46" /></g>
        </g>
        <Lantern x={300} y={860} s={1.0} frame={frame} />
        <Lantern x={1620} y={860} s={1.0} frame={frame} />
      </Layer>
      <Fog frame={frame} y={1020} op={0.2} speed={0.35} />
    </g>
  );
};
const PantryScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("pantry", frame, dur);
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#17110d" />
      <Layer cam={cam} depth={1}>
        <circle cx="960" cy="500" r="640" fill="url(#amberGlow)" opacity={0.45 * pulse(frame, 1)} />
        {/* shelves */}
        {[300, 520, 740].map((sy, i) => (
          <g key={i}>
            <rect x="240" y={sy} width="1440" height="26" fill="#57402a" />
            {[0,1,2,3,4,5,6,7].map(j => (
              <g key={j}><rect x={300 + j * 175} y={sy - 118} width="92" height="118" rx="10" fill={j % 3 ? "#33404f" : "#6e4a2a"} opacity="0.92" />
              <rect x={300 + j * 175} y={sy - 118} width="92" height="24" fill="#c8a24a" opacity="0.8" /></g>
            ))}
          </g>
        ))}
        {/* recipe card */}
        <g transform="translate(960 540) rotate(-2)">
          <rect x="-430" y="-250" width="860" height="500" fill="url(#paper)" stroke="#8a7350" strokeWidth="6" />
          <text x="0" y="-176" textAnchor="middle" fontFamily="Georgia, serif" fontSize="44" fill="#4a3b26">GINGERBREAD — A. PRICE</text>
          <line x1="-360" y1="-140" x2="360" y2="-140" stroke="#8a2f2b" strokeWidth="4" />
          <text x="0" y="-70" textAnchor="middle" fontFamily="Georgia, serif" fontSize="38" fill="#5a4a33">1. Never count the carolers.</text>
          <text x="0" y="4" textAnchor="middle" fontFamily="Georgia, serif" fontSize="38" fill="#5a4a33">2. Never sing along.</text>
          <text x="0" y="78" textAnchor="middle" fontFamily="Georgia, serif" fontSize="38" fill="#5a4a33">3. Never open the door on the third verse.</text>
          <text x="0" y="168" textAnchor="middle" fontFamily="Georgia, serif" fontSize="33" fontStyle="italic" fill="#8a2f2b">Give them a sound that is not a voice.</text>
        </g>
        <g transform="translate(300 900)"><rect x="-24" y="0" width="48" height="110" fill="#f2e4c4" /><ellipse cx="0" cy="-30" rx="18" ry="40" fill="#ffb84d" opacity={pulse(frame, 2)} /></g>
        <g transform="translate(1620 900)"><rect x="-24" y="0" width="48" height="110" fill="#f2e4c4" /><ellipse cx="0" cy="-30" rx="18" ry="40" fill="#ffb84d" opacity={pulse(frame, 4)} /></g>
      </Layer>
      <Fog frame={frame} y={1020} op={0.16} speed={0.3} />
    </g>
  );
};
const PianoScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("piano", frame, dur);
  const press = (i: number) => (Math.sin(frame * 0.22 + i * 1.7) > 0.55 ? 10 : 0);
  return (
    <g>
      <Sky /><Moon x={1560} y={170} r={50} />
      <Layer cam={cam} depth={0.5}><PineBand seed={61} baseY={690} h={330} color="#0a1c14" /></Layer>
      <SnowGround y={670} />
      <Layer cam={cam} depth={1}><Choir frame={frame} y={850} s={0.78} spread={1.15} /></Layer>
      {/* parlor frame + piano */}
      <g>
        <path d="M0,0 L1920,0 L1920,1080 L0,1080 Z M220,110 L1700,110 L1700,760 L220,760 Z" fill="#17110d" fillRule="evenodd" opacity="0.96" />
        <g transform="translate(960 1080)">
          <rect x="-620" y="-330" width="1240" height="330" fill="#120d0a" />
          <rect x="-620" y="-330" width="1240" height="44" fill="#2a201b" />
          {Array.from({ length: 28 }, (_, i) => (
            <rect key={i} x={-600 + i * 43} y={-286 + press(i)} width="38" height="190" fill="#e9e4d6" stroke="#8a8070" strokeWidth="2" />
          ))}
          {Array.from({ length: 20 }, (_, i) => (
            <rect key={i} x={-566 + i * 60} y={-286 + press(i + 9)} width="26" height="118" fill="#0a0a0a" />
          ))}
          <g transform="translate(-480 -430)"><rect x="-22" y="0" width="44" height="100" fill="#f2e4c4" /><ellipse cx="0" cy="-28" rx="17" ry="38" fill="#ffb84d" opacity={pulse(frame, 1)} /><circle cx="0" cy="-24" r="120" fill="url(#amberGlow)" opacity={0.75 * pulse(frame, 1)} /></g>
          <g transform="translate(480 -430)"><rect x="-22" y="0" width="44" height="100" fill="#f2e4c4" /><ellipse cx="0" cy="-28" rx="17" ry="38" fill="#ffb84d" opacity={pulse(frame, 3)} /></g>
          {/* sheet music */}
          <g transform="translate(0 -470) rotate(-1)">
            <rect x="-190" y="-120" width="380" height="240" fill="#e9dfc8" />
            {[0,1,2,3].map(r => <g key={r}>{[0,1,2,3,4].map(l => <line key={l} x1="-160" y1={-80 + r * 52 + l * 7} x2="160" y2={-80 + r * 52 + l * 7} stroke="#5a4a33" strokeWidth="2.4" />)}
              {[0,1,2,3,4,5].map(n => <ellipse key={n} cx={-130 + n * 52} cy={-66 + r * 52 + ((n * 7 + r * 3) % 22)} rx="9" ry="6" fill="#33302a" transform={`rotate(-18 ${-130 + n * 52} ${-66 + r * 52})`} />)}</g>)}
          </g>
        </g>
      </g>
      <Fog frame={frame} y={880} op={0.3} speed={0.55} />
      <Snowfall frame={frame} n={100} op={0.65} />
    </g>
  );
};
const FootprintsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="footprints">
    <House x={960} y={820} s={0.82} frame={frame} />
    <g fill="#42536a" opacity="0.85">
      {Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * Math.PI * 2;
        const rx = 620, ry = 150;
        return <ellipse key={i} cx={960 + Math.cos(a) * rx} cy={900 + Math.sin(a) * ry} rx="34" ry="15" transform={`rotate(${a * 57.3 + 90} ${960 + Math.cos(a) * rx} ${900 + Math.sin(a) * ry})`} />;
      })}
      {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={960 + (i % 2 ? 42 : -42)} cy={1010 + i * 4} rx="30" ry="14" opacity={1 - i * 0.1} />)}
    </g>
    <Lantern x={330} y={760} s={0.6} frame={frame} dim={0.5} />
    <Fir x={1640} groundY={980} h={600} />
  </Base>
);
const SongbookScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="songbook">
    <House x={960} y={780} s={0.72} frame={frame} dark />
    <g transform="translate(960 930) rotate(-2)">
      <ellipse cx="0" cy="130" rx="560" ry="52" fill="#c9d8e8" opacity="0.9" />
      <path d="M0,-190 L-430,-250 L-430,90 L0,150 Z" fill="#e9dfc8" />
      <path d="M0,-190 L430,-250 L430,90 L0,150 Z" fill="#ded0ae" />
      <path d="M0,-190 L-430,-250 L-430,90 L0,150 L430,90 L430,-250 Z" fill="none" stroke="#4a3b26" strokeWidth="14" />
      <text x="-215" y="-160" textAnchor="middle" fontFamily="Georgia, serif" fontSize="40" letterSpacing="4" fill="#4a3b26">VERSE TWO</text>
      <text x="215" y="-160" textAnchor="middle" fontFamily="Georgia, serif" fontSize="40" letterSpacing="4" fill="#8a2f2b">VERSE THREE</text>
      {[-90,-30,30].map((ly,i) => <g key={i} stroke="#5a4a33" strokeWidth="8"><line x1="-370" y1={ly} x2="-70" y2={ly + 34} /><line x1="70" y1={ly + 34} x2="370" y2={ly} /></g>)}
      <text x="215" y="86" textAnchor="middle" fontFamily="Georgia, serif" fontSize="34" fontStyle="italic" fill="#8a2f2b">Jonah Price — tenor, not yet</text>
      <g fill="#dfe8f2" opacity="0.65" filter="url(#blur14)"><ellipse cx="-330" cy="-210" rx="170" ry="52" /><ellipse cx="340" cy="-220" rx="180" ry="56" /></g>
    </g>
    <Lantern x={330} y={820} s={0.85} frame={frame} />
    <Lantern x={1600} y={820} s={0.85} frame={frame} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "lane": return <LaneScene frame={frame} dur={dur} />;
      case "house": return <HouseScene frame={frame} dur={dur} />;
      case "window": return <WindowScene frame={frame} dur={dur} />;
      case "choir": return <ChoirScene frame={frame} dur={dur} />;
      case "door": return <DoorScene frame={frame} dur={dur} />;
      case "pantry": return <PantryScene frame={frame} dur={dur} />;
      case "piano": return <PianoScene frame={frame} dur={dur} />;
      case "footprints": return <FootprintsScene frame={frame} dur={dur} />;
      case "songbook": return <SongbookScene frame={frame} dur={dur} />;
      default: return <LaneScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-carolers.webp")} style={{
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
