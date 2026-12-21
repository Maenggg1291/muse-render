import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep18 — The Ice Harvesters Who Cut a Door in Lake Marrow.
// Night File 2.5D layered parallax system.

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pulse = (f: number, s: number) =>
  0.92 + 0.055 * Math.sin(f * 0.08 + s) + 0.025 * Math.sin(f * 0.15 + s * 2.1);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

type Cam = { x: number; y: number; z: number };

const CAMS: Record<string, [number, number, number, number, number, number]> = {
  casewall: [-26, 22, 10, -8, 1.0, 1.06],
  lake: [32, -36, -6, 8, 1.01, 1.08],
  icehouse: [-24, 22, 12, -10, 1.0, 1.08],
  saw: [18, -20, -10, 8, 1.02, 1.1],
  doorice: [-14, 16, 10, -12, 1.03, 1.11],
  lanterns: [22, -24, -8, 6, 1.01, 1.09],
  cabin: [-16, 14, -6, 8, 1.02, 1.09],
  ledger: [20, -18, 10, -10, 1.0, 1.08],
  thaw: [-18, 20, -12, 10, 1.03, 1.12],
  footprints: [24, -22, 8, -10, 1.01, 1.08],
};

const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] ?? CAMS.lake;
  const t = clamp01(frame / Math.max(1, dur));
  const e = 0.35 * t + 0.65 * smooth(t);
  return {
    x: c[0] + (c[1] - c[0]) * e,
    y: c[2] + (c[3] - c[2]) * e,
    z: c[4] + (c[5] - c[4]) * e,
  };
};

const Layer: React.FC<{
  cam: Cam;
  depth: number;
  filter?: string;
  opacity?: number;
  children: React.ReactNode;
}> = ({ cam, depth, filter, opacity, children }) => (
  <g
    transform={`translate(${960 - cam.x * depth} ${540 - cam.y * depth}) scale(${Math.max(0.5, 1 + (cam.z - 1) * depth)}) translate(-960 -540)`}
    filter={filter}
    opacity={opacity}
  >
    {children}
  </g>
);

const Defs: React.FC = () => (
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#040914" />
      <stop offset="58%" stopColor="#0c1b31" />
      <stop offset="100%" stopColor="#19304a" />
    </linearGradient>
    <linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1b2c44" />
      <stop offset="52%" stopColor="#455f7b" />
      <stop offset="100%" stopColor="#94abc0" />
    </linearGradient>
    <linearGradient id="lakeIce" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#12263b" />
      <stop offset="45%" stopColor="#0b1a2b" />
      <stop offset="100%" stopColor="#06101c" />
    </linearGradient>
    <linearGradient id="lakeDawn" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#758fa8" />
      <stop offset="48%" stopColor="#4d6882" />
      <stop offset="100%" stopColor="#31465c" />
    </linearGradient>
    <linearGradient id="iceBlockTop" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#cde2f2" />
      <stop offset="100%" stopColor="#7ba4c4" />
    </linearGradient>
    <linearGradient id="iceBlockSide" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#6c96b8" />
      <stop offset="100%" stopColor="#2d4c68" />
    </linearGradient>
    <linearGradient id="iceSlabGlow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#d7ecf9" stopOpacity="0.92" />
      <stop offset="55%" stopColor="#79a9ca" stopOpacity="0.82" />
      <stop offset="100%" stopColor="#ffb84d" stopOpacity="0.58" />
    </linearGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.88" />
      <stop offset="45%" stopColor="#ff9a2e" stopOpacity="0.34" />
      <stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="underIceGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff0c4" stopOpacity="0.92" />
      <stop offset="32%" stopColor="#ffb84d" stopOpacity="0.62" />
      <stop offset="68%" stopColor="#d97b1c" stopOpacity="0.24" />
      <stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" />
      <stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e9dfc8" />
      <stop offset="100%" stopColor="#cbbd9c" />
    </linearGradient>
    <linearGradient id="cedarWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#2a1c13" />
      <stop offset="50%" stopColor="#3c281b" />
      <stop offset="100%" stopColor="#1b110b" />
    </linearGradient>
    <linearGradient id="sawdust" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#cfa868" />
      <stop offset="100%" stopColor="#856232" />
    </linearGradient>
    <linearGradient id="snowg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#aebfd2" />
      <stop offset="100%" stopColor="#5f738c" />
    </linearGradient>
    <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="6" />
    </filter>
    <filter id="blur14" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="14" />
    </filter>
    <filter id="blur28" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="28" />
    </filter>
  </defs>
);

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({
  seed = 18,
  n = 135,
  op = 0.82,
}) => {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: n }, () => ({
    x: rnd() * 2100 - 90,
    y: rnd() * 540 - 40,
    r: 0.8 + rnd() * 1.9,
    o: 0.25 + rnd() * 0.75,
  }));
  return (
    <g opacity={op}>
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe7f2" opacity={s.o} />
      ))}
    </g>
  );
};

const Moon: React.FC<{ x?: number; y?: number; r?: number; op?: number }> = ({
  x = 1560,
  y = 164,
  r = 60,
  op = 1,
}) => (
  <g opacity={op}>
    <circle cx={x} cy={y} r={r * 2.7} fill="url(#moonGlow)" />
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

const Spruce: React.FC<{
  x: number;
  groundY: number;
  h: number;
  color?: string;
  snow?: boolean;
  op?: number;
}> = ({ x, groundY, h, color = "#0d201a", snow = true, op = 1 }) => {
  const w = h * 0.44;
  const tiers = [0, 1, 2, 3];
  return (
    <g opacity={op}>
      <rect x={x - h * 0.025} y={groundY - h * 0.1} width={h * 0.05} height={h * 0.12} fill="#1f1610" />
      {tiers.map((i) => {
        const t = i / 4;
        const ty = groundY - h * (0.06 + t * 0.78);
        const tw = w * (1 - t * 0.62);
        const top = ty - h * 0.34;
        return (
          <g key={i}>
            <polygon points={`${x},${top} ${x - tw / 2},${ty} ${x + tw / 2},${ty}`} fill={color} />
            {snow && (
              <polygon
                points={`${x},${top} ${x - tw * 0.3},${top + h * 0.16} ${x + tw * 0.3},${top + h * 0.16}`}
                fill="#d4e2ef"
                opacity="0.72"
              />
            )}
            {snow && (
              <path
                d={`M${x - tw / 2},${ty} Q${x},${ty - h * 0.05} ${x + tw / 2},${ty} L${x + tw / 2},${ty - h * 0.035} Q${x},${ty - h * 0.085} ${x - tw / 2},${ty - h * 0.035} Z`}
                fill="#c2d4e6"
                opacity="0.52"
              />
            )}
          </g>
        );
      })}
    </g>
  );
};

const PineBand: React.FC<{
  seed: number;
  baseY: number;
  h: number;
  color: string;
  op?: number;
}> = ({ seed, baseY, h, color, op = 1 }) => {
  const rnd = mulberry32(seed);
  const trees: React.ReactNode[] = [];
  let x = -180;
  let i = 0;
  while (x < 2140) {
    const th = h * (0.58 + rnd() * 0.66);
    const tw = th * (0.36 + rnd() * 0.14);
    const cx = x + tw / 2;
    trees.push(
      <g key={i} fill={color}>
        <polygon points={`${cx},${baseY - th} ${cx - tw / 2},${baseY - th * 0.34} ${cx + tw / 2},${baseY - th * 0.34}`} />
        <polygon points={`${cx},${baseY - th * 0.82} ${cx - tw * 0.62},${baseY - th * 0.1} ${cx + tw * 0.62},${baseY - th * 0.1}`} />
        <polygon points={`${cx},${baseY - th * 0.6} ${cx - tw * 0.72},${baseY} ${cx + tw * 0.72},${baseY}`} />
      </g>
    );
    x += tw * (0.5 + rnd() * 0.34);
    i++;
  }
  return (
    <g opacity={op}>
      <rect x="-240" y={baseY - 4} width="2420" height="360" fill={color} />
      {trees}
    </g>
  );
};

const Fog: React.FC<{
  frame: number;
  y?: number;
  op?: number;
  speed?: number;
  tint?: string;
}> = ({ frame, y = 760, op = 0.46, speed = 0.55, tint = "#b9c9dc" }) => {
  const rnd = mulberry32(41);
  const blobs = Array.from({ length: 16 }, () => ({
    bx: rnd() * 2400 - 300,
    by: y + (rnd() - 0.5) * 150,
    rx: 240 + rnd() * 380,
    ry: 34 + rnd() * 52,
    ph: rnd() * 6.28,
  }));
  return (
    <g filter="url(#blur28)" opacity={op}>
      {blobs.map((b, i) => {
        const drift = ((frame * speed * (0.7 + (i % 5) * 0.14) + b.ph * 120) % 2800) - 500;
        return (
          <ellipse
            key={i}
            cx={b.bx + drift * 0.24}
            cy={b.by + Math.sin(frame * 0.01 + b.ph) * 12}
            rx={b.rx}
            ry={b.ry}
            fill={tint}
          />
        );
      })}
    </g>
  );
};

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 99 }) => {
  const rnd = mulberry32(seed);
  const branches = Array.from({ length: 9 }, (_, i) => ({
    x: i % 2 === 0 ? -60 + rnd() * 320 : 1660 + rnd() * 320,
    y: rnd() * 980,
    len: 260 + rnd() * 420,
    ang: i % 2 === 0 ? 18 + rnd() * 30 : 132 + rnd() * 30,
    ph: rnd() * 6.28,
  }));
  return (
    <g filter="url(#blur6)" opacity="0.52">
      {branches.map((b, i) => {
        const sway = Math.sin(frame * 0.016 + b.ph) * 9;
        const rad = (b.ang * Math.PI) / 180;
        const x2 = b.x + Math.cos(rad) * b.len;
        const y2 = b.y + Math.sin(rad) * b.len * 0.42 + sway;
        const needles = Array.from({ length: 13 }, (_, j) => {
          const t = j / 12;
          const nx = b.x + (x2 - b.x) * t;
          const ny = b.y + (y2 - b.y) * t;
          const nl = 54 * (1 - t * 0.55);
          return (
            <line
              key={j}
              x1={nx}
              y1={ny}
              x2={nx + (b.x < 960 ? nl * 0.55 : -nl * 0.55)}
              y2={ny + nl}
              stroke="#06101c"
              strokeWidth="7"
              strokeLinecap="round"
            />
          );
        });
        return (
          <g key={i}>
            <line
              x1={b.x}
              y1={b.y}
              x2={x2}
              y2={y2}
              stroke="#050d17"
              strokeWidth="17"
              strokeLinecap="round"
            />
            {needles}
          </g>
        );
      })}
    </g>
  );
};

const Snowfall: React.FC<{ frame: number; n?: number; op?: number; speed?: number }> = ({
  frame,
  n = 135,
  op = 0.78,
  speed = 2.0,
}) => {
  const rnd = mulberry32(1874);
  const flakes = Array.from({ length: n }, () => ({
    x: rnd() * 2200 - 140,
    y: rnd() * 1200,
    r: 1.5 + rnd() * 3.8,
    ph: rnd() * 6.28,
    v: 0.6 + rnd() * 0.9,
  }));
  return (
    <g opacity={op}>
      {flakes.map((f, i) => {
        const y = ((f.y + frame * speed * f.v) % 1240) - 80;
        const x = f.x + Math.sin(frame * 0.02 + f.ph) * 24 + ((frame * 0.32 * f.v) % 200);
        return <circle key={i} cx={x} cy={y} r={f.r} fill="#eef3fa" opacity={0.42 + (i % 5) * 0.11} />;
      })}
    </g>
  );
};

const Lantern: React.FC<{
  x: number;
  y: number;
  s?: number;
  frame: number;
  dim?: number;
}> = ({ x, y, s = 1, frame, dim = 1 }) => {
  const p = pulse(frame, x * 0.01) * dim;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="0" r={155} fill="url(#amberGlow)" opacity={0.86 * p} />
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

// ---------- Ep18 Lake Marrow components ----------

const FrozenLake: React.FC<{ y?: number; dawn?: boolean; grid?: boolean }> = ({
  y = 630,
  dawn = false,
  grid = false,
}) => (
  <g>
    <rect
      x="-260"
      y={y}
      width="2440"
      height={1240 - y}
      fill={dawn ? "url(#lakeDawn)" : "url(#lakeIce)"}
    />
    {/* snowy shoreline shelf */}
    <path
      d={`M-260,${y} Q320,${y + 28} 960,${y + 16} Q1560,${y + 30} 2180,${y} L2180,${y + 52} Q1520,${y + 72} 960,${y + 54} Q340,${y + 68} -260,${y + 48} Z`}
      fill={dawn ? "#c6d5e3" : "#7c94ad"}
      opacity="0.65"
    />
    {/* moonlight reflection shimmer across black ice */}
    {!dawn && (
      <g opacity="0.22" filter="url(#blur14)">
        <ellipse cx="1460" cy={y + 110} rx="220" ry="26" fill="#d9e8f7" />
        <ellipse cx="1420" cy={y + 210} rx="180" ry="20" fill="#c7dcf0" />
        <ellipse cx="1370" cy={y + 320} rx="130" ry="15" fill="#b4cce3" />
      </g>
    )}
    {/* delicate surface fractures */}
    <g stroke={dawn ? "#d4e3f0" : "#5e82a3"} strokeWidth="2.2" fill="none" opacity="0.34">
      <path d={`M120,${y + 170} L410,${y + 210} L620,${y + 190} L890,${y + 245}`} />
      <path d={`M1140,${y + 160} L1390,${y + 205} L1710,${y + 188}`} />
      <path d={`M290,${y + 350} L640,${y + 325} L980,${y + 375} L1420,${y + 340}`} />
    </g>
    {/* optional charcoal harvest grid */}
    {grid && (
      <g stroke="#293d54" strokeWidth="3.5" strokeDasharray="14 10" opacity="0.55">
        {[-3, -2, -1, 0, 1, 2, 3].map((k) => (
          <line key={k} x1={960 + k * 140} y1={y + 65} x2={960 + k * 290} y2={1120} />
        ))}
        {[0, 1, 2, 3, 4].map((r) => (
          <line key={r} x1={180 - r * 40} y1={y + 110 + r * 84} x2={1740 + r * 40} y2={y + 110 + r * 84} />
        ))}
      </g>
    )}
  </g>
);

const IceBlock: React.FC<{ x: number; y: number; w?: number; h?: number; d?: number; op?: number }> = ({
  x,
  y,
  w = 110,
  h = 68,
  d = 34,
  op = 0.94,
}) => (
  <g transform={`translate(${x} ${y})`} opacity={op}>
    {/* top translucent face */}
    <polygon
      points={`0,0 ${w},0 ${w + d},${-d * 0.65} ${d},${-d * 0.65}`}
      fill="url(#iceBlockTop)"
      stroke="#dbeeff"
      strokeWidth="2.5"
    />
    {/* front face */}
    <rect
      x="0"
      y="0"
      width={w}
      height={h}
      fill="url(#iceBlockSide)"
      stroke="#9cc1df"
      strokeWidth="2.5"
    />
    {/* right depth face */}
    <polygon
      points={`${w},0 ${w + d},${-d * 0.65} ${w + d},${h - d * 0.65} ${w},${h}`}
      fill="#385b7a"
      stroke="#8ab1d1"
      strokeWidth="2"
    />
    {/* internal ice sheen */}
    <line x1={w * 0.16} y1={h * 0.2} x2={w * 0.48} y2={h * 0.8} stroke="#e3f3ff" strokeWidth="3" opacity="0.45" />
    <line x1={w * 0.34} y1={h * 0.14} x2={w * 0.64} y2={h * 0.66} stroke="#e3f3ff" strokeWidth="2" opacity="0.3" />
  </g>
);

const IceSaw: React.FC<{
  x: number;
  y: number;
  s?: number;
  rot?: number;
  submerged?: boolean;
}> = ({ x, y, s = 1, rot = 0, submerged = false }) => {
  const bladeH = submerged ? 235 : 390;
  const teeth = Math.floor(bladeH / 22);
  const toothPath = Array.from({ length: teeth }, (_, i) => {
    const ty = 44 + i * 22;
    return `L30,${ty + 8} L10,${ty + 18} L28,${ty + 22}`;
  }).join(" ");
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      {/* wooden T-handle */}
      <rect x="-78" y="-36" width="156" height="24" rx="10" fill="#6b4a2d" stroke="#24160b" strokeWidth="4" />
      <rect x="-14" y="-14" width="28" height="62" rx="4" fill="#523720" stroke="#24160b" strokeWidth="4" />
      {/* frost on handle */}
      <path d="M-72,-36 Q0,-44 72,-36 L66,-26 Q0,-32 -66,-26 Z" fill="#dce9f5" opacity="0.72" />
      {/* steel blade */}
      <path
        d={`M-24,44 L26,44 ${toothPath} L-14,${44 + bladeH} Z`}
        fill="#7f95ab"
        stroke="#273645"
        strokeWidth="3.5"
      />
      <line x1="-10" y1="54" x2="-4" y2={34 + bladeH} stroke="#d4e4f2" strokeWidth="4" opacity="0.55" />
    </g>
  );
};

const HarvesterFigure: React.FC<{
  x: number;
  y: number;
  s?: number;
  frame: number;
  flip?: boolean;
  op?: number;
}> = ({ x, y, s = 1, frame, flip = false, op = 0.94 }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} opacity={op}>
    {/* snow dust around boots — deliberately NO lantern reflection on ice below */}
    <ellipse cx="0" cy="4" rx="56" ry="11" fill="#132234" opacity="0.65" />
    <g fill="#050b13">
      {/* oilskin brimmed hat */}
      <ellipse cx="0" cy="-248" rx="48" ry="12" />
      <path d="M-26,-248 Q0,-284 26,-248 Z" />
      {/* head & heavy oilskin coat */}
      <circle cx="0" cy="-232" r="23" />
      <path d="M-42,0 L-34,-176 Q-24,-210 0,-212 Q24,-210 34,-176 L46,0 Q0,14 -42,0 Z" />
      {/* arms */}
      <path d="M-28,-192 Q-68,-132 -62,-62 L-40,-58 Q-44,-120 -14,-166 Z" />
      <path d="M28,-192 Q68,-136 74,-68 L52,-64 Q44,-120 14,-166 Z" />
    </g>
    {/* frost crust on shoulders */}
    <path d="M-36,-202 Q0,-218 36,-202 L30,-188 Q0,-200 -30,-188 Z" fill="#c7d8e8" opacity="0.62" />
    {/* amber kerosene lantern held low beside knee */}
    <Lantern x={76} y={-44} s={0.54} frame={frame} />
  </g>
);

const BaseLake: React.FC<{
  frame: number;
  dur: number;
  kind: string;
  dawn?: boolean;
  grid?: boolean;
  fogOp?: number;
  snowOp?: number;
  children: React.ReactNode;
}> = ({
  frame,
  dur,
  kind,
  dawn = false,
  grid = false,
  fogOp = 0.44,
  snowOp = 0.78,
  children,
}) => {
  const cam = getCam(kind, frame, dur);
  return (
    <g>
      <Sky dawn={dawn} />
      <Moon op={dawn ? 0.28 : 1} />
      <Layer cam={cam} depth={0.25}>
        <PineBand seed={31} baseY={590} h={280} color={dawn ? "#293c52" : "#0b1a2b"} op={0.95} />
      </Layer>
      <Layer cam={cam} depth={0.55}>
        <PineBand seed={77} baseY={650} h={330} color={dawn ? "#1b2d3b" : "#0a1c17"} />
      </Layer>
      <FrozenLake y={630} dawn={dawn} grid={grid} />
      <Layer cam={cam} depth={1}>
        {children}
      </Layer>
      <Fog
        frame={frame}
        y={800}
        op={fogOp}
        speed={0.55}
        tint={dawn ? "#cedbe8" : "#b9c9dc"}
      />
      <Layer cam={cam} depth={1.7}>
        <ForegroundBranches frame={frame} />
      </Layer>
      <Snowfall frame={frame} n={140} op={snowOp} speed={2.1} />
    </g>
  );
};

// ---------- Ep18 Scenes ----------

const CasewallScene: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({
  frame,
  dur,
  closing = false,
}) => {
  const cam = getCam("casewall", frame, dur);
  const cards = [
    { x: 340, y: 315, r: -3.5, label: "LAKE MARROW", kind: "lake" },
    { x: 755, y: 270, r: 2.5, label: "THE ICE DOOR", kind: "doorice" },
    { x: 1170, y: 315, r: -2, label: "TALLY LEDGER", kind: "ledger" },
    { x: 1580, y: 275, r: 3.5, label: "FOUR LANTERNS", kind: "lanterns" },
  ];
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#0f151f" />
      <rect x="-260" y="-160" width="2440" height="1400" fill="#1b2636" opacity="0.56" />
      {/* subtle corkboard / archive panel lines */}
      <g stroke="#243347" strokeWidth="2" opacity="0.35">
        {[180, 420, 660, 900].map((ly) => (
          <line key={ly} x1="-100" y1={ly} x2="2020" y2={ly} />
        ))}
      </g>
      <Layer cam={cam} depth={1}>
        <text
          x="960"
          y="148"
          textAnchor="middle"
          fontFamily="Georgia, serif"
          fontSize="52"
          letterSpacing="7"
          fill="#e8e2d0"
        >
          CASE FILE — LAKE MARROW, 1974
        </text>
        <line x1="360" y1="164" x2="1560" y2="164" stroke="#8a2f2b" strokeWidth="4" />

        {/* red investigation strings */}
        <polyline
          points="340,248 755,204 1170,248 1580,208"
          fill="none"
          stroke="#b03a32"
          strokeWidth="4.5"
          opacity="0.86"
        />
        <polyline
          points="340,248 1170,248 1400,710"
          fill="none"
          stroke="#b03a32"
          strokeWidth="3"
          opacity="0.52"
        />
        <line x1="755" y1="204" x2="620" y2="650" stroke="#b03a32" strokeWidth="3" opacity="0.5" />

        {cards.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y + 62}) rotate(${c.r})`}>
            <rect x="-148" y="-124" width="296" height="320" fill="#e9e4d6" />
            <rect x="-128" y="-104" width="256" height="226" fill="#0b1a2e" />

            {c.kind === "lake" && (
              <g>
                <circle cx="72" cy="-58" r="18" fill="#e6ebf2" />
                <polygon points="-128,16 -84,-52 -42,16" fill="#091a16" />
                <polygon points="-58,16 -8,-64 38,16" fill="#0d221c" />
                <polygon points="36,16 84,-48 128,16" fill="#091a16" />
                <rect x="-128" y="16" width="256" height="106" fill="#132940" />
                <g transform="translate(-76 48) scale(0.5)">
                  <IceBlock x={0} y={0} />
                  <IceBlock x={118} y={14} />
                </g>
                <circle cx="62" cy="76" r="36" fill="url(#amberGlow)" opacity={0.85 * pulse(frame, 1)} />
                <circle cx="62" cy="76" r="6" fill="#ffb84d" />
              </g>
            )}

            {c.kind === "doorice" && (
              <g>
                <rect x="-128" y="22" width="256" height="100" fill="#0d1e33" />
                {/* glowing black-water rectangular hole */}
                <polygon points="-78,94 -48,46 16,46 -12,94" fill="#04080f" stroke="#7aa4c4" strokeWidth="4" />
                <ellipse cx="-30" cy="74" rx="40" ry="20" fill="url(#underIceGlow)" opacity={0.9 * pulse(frame, 2)} />
                {/* upright glowing door-shaped ice slab */}
                <polygon
                  points="18,-72 86,-66 86,86 18,92"
                  fill="url(#iceSlabGlow)"
                  stroke="#e3f3ff"
                  strokeWidth="4"
                />
                <circle cx="52" cy="12" r="78" fill="url(#amberGlow)" opacity={0.35 * pulse(frame, 4)} />
              </g>
            )}

            {c.kind === "ledger" && (
              <g transform="translate(0 12)">
                <rect x="-128" y="-116" width="256" height="226" fill="#231912" />
                <circle cx="0" cy="-10" r="110" fill="url(#amberGlow)" opacity={0.55 * pulse(frame, 3)} />
                <path d="M0,-62 L-96,-76 L-96,60 L0,76 Z" fill="#e9dfc8" />
                <path d="M0,-62 L96,-76 L96,60 L0,76 Z" fill="#d8c9a7" />
                <path
                  d="M0,-62 L-96,-76 L-96,60 L0,76 L96,60 L96,-76 Z"
                  fill="none"
                  stroke="#4a3b26"
                  strokeWidth="6"
                />
                {[-36, -12, 12, 36].map((ly, j) => (
                  <g key={j} stroke="#5a4a33" strokeWidth="4">
                    <line x1="-78" y1={ly} x2="-16" y2={ly + 8} />
                    <line x1="16" y1={ly + 8} x2="78" y2={ly} />
                  </g>
                ))}
                <circle cx="54" cy="22" r="24" fill="#3a4a5c" opacity="0.35" />
                <text x="-46" y="-44" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fill="#4a3b26">
                  1923
                </text>
              </g>
            )}

            {c.kind === "lanterns" && (
              <g>
                <rect x="-128" y="18" width="256" height="104" fill="#0d1e33" />
                <ellipse cx="0" cy="88" rx="90" ry="26" fill="url(#underIceGlow)" opacity={0.75 * pulse(frame, 5)} />
                {[-82, -30, 32, 84].map((fx, j) => (
                  <g key={j} transform={`translate(${fx} 78)`}>
                    <rect x="-12" y="-66" width="24" height="66" rx="6" fill="#050b13" />
                    <circle cx="0" cy="-76" r="10" fill="#050b13" />
                    <circle cx="14" cy="-18" r="26" fill="url(#amberGlow)" opacity={0.9 * pulse(frame, j * 1.4)} />
                    <circle cx="14" cy="-18" r="5" fill="#ffb84d" />
                  </g>
                ))}
              </g>
            )}

            <text
              x="0"
              y="168"
              textAnchor="middle"
              fontFamily="Georgia, serif"
              fontSize="26"
              letterSpacing="3"
              fill="#2f2c26"
            >
              {c.label}
            </text>
            {/* red thumbtack */}
            <circle cx="0" cy="-124" r="13" fill="#b03a32" />
            <circle cx="-4" cy="-128" r="4" fill="#e8a49e" />
          </g>
        ))}

        {/* Harlan Voss's Three Rules card */}
        <g transform="translate(615 760) rotate(-1.6)">
          <rect x="-390" y="-116" width="780" height="232" fill="url(#paper)" stroke="#8a7554" strokeWidth="4" />
          <text x="0" y="-66" textAnchor="middle" fontFamily="Georgia, serif" fontSize="32" fill="#4a3b26">
            HARLAN VOSS — LAKE MARROW RULES
          </text>
          <text x="0" y="-14" textAnchor="middle" fontFamily="Georgia, serif" fontSize="28" fill="#5a4a33">
            1. Cut only square blocks, never tall as a man.
          </text>
          <text x="0" y="34" textAnchor="middle" fontFamily="Georgia, serif" fontSize="28" fill="#5a4a33">
            2. Never look down into open black water.
          </text>
          <text x="0" y="82" textAnchor="middle" fontFamily="Georgia, serif" fontSize="28" fill="#5a4a33">
            3. Bury unfinished cuts in dry pine sawdust.
          </text>
        </g>

        {/* DO NOT LOOK DOWN red archive stamp */}
        <g transform={`translate(1410 755) rotate(${closing ? -7 : -5})`}>
          <rect x="-320" y="-68" width="640" height="136" fill="none" stroke="#b03a32" strokeWidth="8" opacity="0.92" />
          <rect x="-306" y="-54" width="612" height="108" fill="none" stroke="#b03a32" strokeWidth="2.5" opacity="0.65" />
          <text
            x="0"
            y={closing ? 4 : 15}
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="44"
            letterSpacing="4"
            fill="#cc4b42"
          >
            DO NOT LOOK DOWN
          </text>
          {closing && (
            <text
              x="0"
              y="40"
              textAnchor="middle"
              fontFamily="Georgia, serif"
              fontSize="20"
              letterSpacing="5"
              fill="#cc4b42"
              opacity="0.88"
            >
              LAKE MARROW — CLOSED 1974
            </text>
          )}
        </g>

        <Lantern x={156} y={840} s={0.9} frame={frame} />
        <Lantern x={1764} y={840} s={0.9} frame={frame} />
      </Layer>
      <Fog frame={frame} y={990} op={0.24} speed={0.4} />
      <Layer cam={cam} depth={1.7}>
        <ForegroundBranches frame={frame} seed={71} />
      </Layer>
    </g>
  );
};

const LakeScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <BaseLake frame={frame} dur={dur} kind="lake" grid>
    {/* framing shoreline spruces */}
    <Spruce x={190} groundY={700} h={420} />
    <Spruce x={370} groundY={680} h={310} color="#091813" />
    <Spruce x={1730} groundY={700} h={450} />
    <Spruce x={1540} groundY={675} h={300} color="#091813" />

    {/* wooden harvest skid on left stacked with square ice blocks */}
    <g transform="translate(360 760)">
      <ellipse cx="210" cy="146" rx="260" ry="28" fill="#040a12" opacity="0.58" />
      {/* wooden runners */}
      <path d="M-20,136 L420,136 Q465,134 485,102" fill="none" stroke="#4a3320" strokeWidth="16" strokeLinecap="round" />
      <rect x="20" y="108" width="380" height="18" fill="#5e4128" stroke="#26180d" strokeWidth="3" />
      {/* stacked translucent 2ft square ice blocks */}
      <IceBlock x={30} y={42} w={116} h={68} d={34} />
      <IceBlock x={156} y={42} w={116} h={68} d={34} />
      <IceBlock x={282} y={42} w={116} h={68} d={34} />
      <IceBlock x={92} y={-28} w={116} h={68} d={34} />
      <IceBlock x={218} y={-28} w={116} h={68} d={34} />
      <Lantern x={445} y={76} s={0.74} frame={frame} />
    </g>

    {/* fresh square blocks & iron tongs / pike pole on right */}
    <g transform="translate(1220 790)">
      <ellipse cx="140" cy="112" rx="210" ry="24" fill="#040a12" opacity="0.52" />
      <IceBlock x={0} y={32} w={112} h={66} d={32} />
      <IceBlock x={126} y={44} w={112} h={66} d={32} />
      <IceBlock x={58} y={-32} w={112} h={66} d={32} />
      {/* pike pole leaning across snow */}
      <line x1="-110" y1="112" x2="290" y2="30" stroke="#63462c" strokeWidth="12" strokeLinecap="round" />
      <polygon points="290,30 326,22 300,44" fill="#9fb5c9" />
      {/* iron ice tongs */}
      <path d="M-40,100 Q-10,55 24,84 M16,104 Q-10,55 -36,80" fill="none" stroke="#222a33" strokeWidth="9" strokeLinecap="round" />
      <Lantern x={-64} y={54} s={0.68} frame={frame} />
    </g>
  </BaseLake>
);

const IcehouseScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("icehouse", frame, dur);
  return (
    <g>
      {/* cedar timber interior background */}
      <rect x="-260" y="-160" width="2440" height="1400" fill="url(#cedarWall)" />
      {/* cedar wall planks */}
      <g stroke="#140c07" strokeWidth="5" opacity="0.72">
        {Array.from({ length: 16 }, (_, i) => (
          <line key={i} x1="-260" y1={i * 78} x2="2180" y2={i * 78} />
        ))}
      </g>

      {/* far back wall: tools, gable vent, hanging saws */}
      <Layer cam={cam} depth={0.4}>
        {/* narrow gable vent letting in cold blue night */}
        <rect x="820" y="96" width="280" height="90" fill="#0d1e36" stroke="#1c110a" strokeWidth="12" />
        {[0, 1, 2, 3].map((i) => (
          <line key={i} x1="820" y1={116 + i * 20} x2="1100" y2={116 + i * 20} stroke="#2a1c13" strokeWidth="6" />
        ))}
        {/* vertical cedar support beams */}
        {[240, 660, 1260, 1680].map((bx, i) => (
          <rect key={i} x={bx} y="-80" width="46" height="1180" fill="#1d120b" />
        ))}
        {/* hanging ice saws & knotted rope on back wall */}
        <IceSaw x={810} y={310} s={0.58} rot={4} />
        <IceSaw x={960} y={300} s={0.62} rot={-3} />
        <IceSaw x={1110} y={315} s={0.58} rot={5} />
        <g transform="translate(1380 320)" fill="none" stroke="#bfa47a" strokeWidth="8">
          <ellipse cx="0" cy="40" rx="44" ry="62" />
          <ellipse cx="6" cy="46" rx="34" ry="50" opacity="0.75" />
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={-38 + k * 36} cy="86" r="7" fill="#bfa47a" />
          ))}
        </g>
      </Layer>

      {/* mid-depth tiered stacks of ice blocks bedded in pine sawdust */}
      <Layer cam={cam} depth={0.72}>
        <rect x="-200" y="760" width="2320" height="440" fill="#23160d" />
        {/* left massive ice stack */}
        {[0, 1, 2].map((row) =>
          [0, 1, 2].map((col) => (
            <IceBlock
              key={`l-${row}-${col}`}
              x={150 + col * 145}
              y={710 - row * 94}
              w={134}
              h={82}
              d={38}
              op={0.9}
            />
          ))
        )}
        {/* right massive ice stack */}
        {[0, 1, 2].map((row) =>
          [0, 1, 2].map((col) => (
            <IceBlock
              key={`r-${row}-${col}`}
              x={1320 + col * 145}
              y={710 - row * 94}
              w={134}
              h={82}
              d={38}
              op={0.9}
            />
          ))
        )}
        {/* golden-tan pine sawdust packed along base of stacks */}
        <path
          d="M-140,860 Q180,740 480,820 Q720,880 960,840 Q1240,790 1560,750 Q1840,780 2120,860 L2120,1180 L-140,1180 Z"
          fill="url(#sawdust)"
          opacity="0.92"
        />
      </Layer>

      {/* main subject: foreground workbench, saw being filed, canvas sacks, hanging lanterns */}
      <Layer cam={cam} depth={1}>
        {/* overhead timber rafters */}
        <rect x="-220" y="34" width="2360" height="40" fill="#170e08" />
        {/* hanging lanterns from rafters */}
        <line x1="600" y1="74" x2="600" y2="255" stroke="#170e08" strokeWidth="6" />
        <Lantern x={600} y={310} s={0.92} frame={frame} />
        <line x1="1320" y1="74" x2="1320" y2="255" stroke="#170e08" strokeWidth="6" />
        <Lantern x={1320} y={310} s={0.92} frame={frame} />

        {/* foreground sawdust mounds & canvas sacks */}
        <g transform="translate(650 830)">
          <ellipse cx="0" cy="56" rx="92" ry="64" fill="#9e8763" stroke="#52422c" strokeWidth="5" />
          <path d="M-38,-2 Q0,-34 38,-2" fill="none" stroke="#52422c" strokeWidth="6" />
          <text x="0" y="64" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#3b2c1a">
            PINE SAWDUST
          </text>
        </g>
        <g transform="translate(1250 845)">
          <ellipse cx="0" cy="50" rx="88" ry="60" fill="#a8906a" stroke="#52422c" strokeWidth="5" />
          <path d="M-34,-4 Q0,-32 34,-4" fill="none" stroke="#52422c" strokeWidth="6" />
        </g>

        {/* foreground cedar sawhorse & long saw laid horizontally for filing */}
        <g transform="translate(960 800)">
          <rect x="-250" y="0" width="500" height="30" fill="#4f3420" stroke="#1c110a" strokeWidth="5" />
          <line x1="-190" y1="30" x2="-225" y2="165" stroke="#3b2617" strokeWidth="22" />
          <line x1="190" y1="30" x2="225" y2="165" stroke="#3b2617" strokeWidth="22" />
          <g transform="translate(-210 -8) rotate(-90) scale(0.92)">
            <IceSaw x={0} y={0} />
          </g>
        </g>
      </Layer>

      {/* cold ice-vapor fog crossing in front of subject */}
      <Fog frame={frame} y={840} op={0.34} speed={0.42} tint="#c6d6e6" />

      {/* blurred foreground cedar eaves & spruce needles fastest */}
      <Layer cam={cam} depth={1.7}>
        <ForegroundBranches frame={frame} seed={33} />
      </Layer>
    </g>
  );
};

const SawScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const knock = Math.sin(frame * 0.24) > 0.72 ? 1 : 0;
  const rippleR = 24 + ((frame * 2.4) % 90);
  const rippleOp = (1 - ((frame * 2.4) % 90) / 90) * 0.65;
  return (
    <BaseLake frame={frame} dur={dur} kind="saw" grid fogOp={0.48}>
      <Spruce x={210} groundY={680} h={390} />
      <Spruce x={1710} groundY={690} h={430} />

      {/* long narrow saw channel cut diagonally across thick black lake ice */}
      <g transform="translate(960 820)">
        {/* warm eerie faint golden glow deep inside the cut */}
        <ellipse cx="0" cy="40" rx="180" ry="64" fill="url(#underIceGlow)" opacity={0.42 * pulse(frame, 2)} />

        {/* thick ice rim cross-section along channel walls */}
        <polygon points="-24,-150 28,-150 86,210 -78,210" fill="#4f7596" opacity="0.88" />
        {/* deep open black water inside cut */}
        <polygon points="-14,-146 18,-146 64,210 -56,210" fill="#040a12" />
        {/* subtle knock ripples on black water inside channel */}
        <ellipse
          cx="4"
          cy="36"
          rx={rippleR * 0.55}
          ry={rippleR * 0.2}
          fill="none"
          stroke="#ffb84d"
          strokeWidth="3"
          opacity={rippleOp}
        />

        {/* wet white ice chips / snow shavings heaped on both edges */}
        <g fill="#d5e4f2" opacity="0.85">
          <ellipse cx="-68" cy="-40" rx="54" ry="18" />
          <ellipse cx="-94" cy="48" rx="68" ry="22" />
          <ellipse cx="74" cy="-18" rx="58" ry="18" />
          <ellipse cx="106" cy="76" rx="74" ry="24" />
        </g>

        {/* long steel ice saw plunged deep into the channel */}
        <g transform={`translate(${knock * 2} ${-188 + knock * 3})`}>
          <IceSaw x={0} y={0} s={1.18} rot={-5} submerged />
        </g>

        {/* amber lantern resting on snow beside cut */}
        <Lantern x={-310} y={14} s={0.88} frame={frame} />
        {/* spare ice block already cut on right */}
        <IceBlock x={260} y={-20} w={122} h={72} d={34} />
      </g>
    </BaseLake>
  );
};

const DoorIceScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 3.1);
  return (
    <BaseLake frame={frame} dur={dur} kind="doorice" fogOp={0.46}>
      <Spruce x={190} groundY={675} h={360} />
      <Spruce x={1740} groundY={685} h={410} />

      <g transform="translate(960 800)">
        {/* luminous golden-amber aura radiating beneath the rectangular opening */}
        <ellipse cx="-95" cy="48" rx="340" ry="118" fill="url(#underIceGlow)" opacity={0.76 * glow} />

        {/* 20-inch thick ice rim framing the 6ft x 3ft rectangular cut */}
        <polygon
          points="-270,-54 44,-54 98,136 -218,136"
          fill="#557fa3"
          stroke="#b6d6ee"
          strokeWidth="4"
        />
        {/* deep open black water inside rectangular doorway */}
        <polygon points="-248,-40 28,-40 76,120 -202,120" fill="#040912" />
        {/* two chiseled hinge notches along left edge */}
        <rect x="-254" y="-12" width="18" height="22" fill="#040912" />
        <rect x="-226" y="64" width="18" height="22" fill="#040912" />
        {/* golden glow rising from underwater depths */}
        <ellipse cx="-88" cy="44" rx="145" ry="52" fill="url(#underIceGlow)" opacity={0.85 * glow} />

        {/* upright man-sized door-shaped ice slab standing vertically in the snow */}
        <g transform="translate(155 -28)">
          {/* radiant halo behind upright ice door */}
          <ellipse cx="0" cy="-140" rx="220" ry="260" fill="url(#amberGlow)" opacity={0.44 * glow} />
          <ellipse cx="0" cy="-140" rx="165" ry="220" fill="url(#moonGlow)" opacity={0.58} />
          {/* 3D ice door slab thickness edge */}
          <polygon
            points="92,-318 128,-302 128,118 92,134"
            fill="#4d799c"
            stroke="#c9e4f7"
            strokeWidth="3"
          />
          {/* main translucent glowing ice door face */}
          <polygon
            points="-92,-318 92,-318 92,134 -92,134"
            fill="url(#iceSlabGlow)"
            stroke="#e8f5ff"
            strokeWidth="5"
          />
          {/* internal frozen bubbles & vertical frost veins */}
          <path d="M-42,-280 L-22,-110 L-56,74" fill="none" stroke="#ffffff" strokeWidth="3.5" opacity="0.52" />
          <path d="M36,-250 L18,-40 L48,100" fill="none" stroke="#ffe5b5" strokeWidth="3" opacity="0.5" />
          {/* snow mound bracing the base */}
          <ellipse cx="14" cy="134" rx="146" ry="24" fill="#c9d9e8" opacity="0.82" />
        </g>

        {/* rising cold-warm mist curling up from the open rectangular cut */}
        <g filter="url(#blur14)" opacity="0.38">
          <ellipse cx="-90" cy={-26 - Math.sin(frame * 0.03) * 14} rx="145" ry="42" fill="#f2dfc0" />
          <ellipse cx="-60" cy={-96 - Math.cos(frame * 0.025) * 16} rx="110" ry="34" fill="#d9e7f5" />
        </g>
      </g>
    </BaseLake>
  );
};

const LanternsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 4.2);
  const ringShift = (frame * 0.55) % 40;
  return (
    <BaseLake frame={frame} dur={dur} kind="lanterns" fogOp={0.52}>
      <Spruce x={170} groundY={670} h={340} />
      <Spruce x={1750} groundY={675} h={370} />

      {/* fifth light rising from underneath the black ice: pale honey concentric rings */}
      <g transform="translate(960 850)">
        <ellipse cx="0" cy="0" rx="460" ry="138" fill="url(#underIceGlow)" opacity={0.82 * glow} />
        {[0, 1, 2].map((k) => {
          const rx = 140 + k * 95 + ringShift;
          const ry = 42 + k * 28 + ringShift * 0.3;
          return (
            <ellipse
              key={k}
              cx="0"
              cy="0"
              rx={rx}
              ry={ry}
              fill="none"
              stroke="#ffd78c"
              strokeWidth="4"
              opacity={(0.46 - k * 0.12) * glow}
            />
          );
        })}

        {/* rectangular cut & upright ice door at center */}
        <polygon points="-130,-42 40,-42 74,48 -98,48" fill="#050b14" stroke="#9ac1de" strokeWidth="3.5" />
        <ellipse cx="-30" cy="4" rx="76" ry="26" fill="url(#underIceGlow)" opacity={0.95 * glow} />
        <polygon
          points="56,-214 148,-214 148,46 56,46"
          fill="url(#iceSlabGlow)"
          stroke="#e2f2ff"
          strokeWidth="4"
        />
      </g>

      {/* four oilskin harvester figures surrounding the ice door in the fog */}
      <HarvesterFigure x={450} y={890} s={0.96} frame={frame} />
      <HarvesterFigure x={715} y={825} s={0.86} frame={frame} />
      <HarvesterFigure x={1235} y={825} s={0.86} frame={frame} flip />
      <HarvesterFigure x={1490} y={890} s={0.96} frame={frame} flip />
    </BaseLake>
  );
};

const CabinScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("cabin", frame, dur);
  const p = pulse(frame, 1.7);
  const drip = (frame * 0.45) % 90;
  return (
    <g>
      <Sky />
      <Moon x={1440} y={205} r={46} />
      <Layer cam={cam} depth={0.25}>
        <PineBand seed={52} baseY={620} h={280} color="#0b1a2b" />
      </Layer>
      <Layer cam={cam} depth={0.55}>
        <PineBand seed={88} baseY={690} h={340} color="#081713" />
      </Layer>
      <rect x="-260" y="670" width="2440" height="540" fill="url(#snowg)" opacity="0.88" />

      {/* four distant amber lanterns halted along the snowy treeline */}
      <Layer cam={cam} depth={0.82}>
        {[520, 790, 1130, 1390].map((lx, i) => (
          <g key={i} transform={`translate(${lx} ${715 + (i % 2) * 18})`}>
            <rect x="-15" y="-92" width="30" height="92" rx="8" fill="#050b13" opacity="0.86" />
            <circle cx="0" cy="-106" r="13" fill="#050b13" opacity="0.86" />
            <Lantern x={24} y={-24} s={0.34} frame={frame} />
          </g>
        ))}
      </Layer>

      {/* warm mist outside the frosted pane */}
      <Fog frame={frame} y={770} op={0.36} speed={0.45} />

      {/* shore cabin timber window frame + melting frost + indoor sill lamp */}
      <Layer cam={cam} depth={1}>
        {/* dark cabin interior wall surrounding window opening */}
        <path
          d="M-240,-140 L2160,-140 L2160,1220 L-240,1220 Z M300,115 L1620,115 L1620,885 L300,885 Z"
          fill="#1b120c"
          fillRule="evenodd"
        />
        {/* timber plank grain on interior cabin wall */}
        <g stroke="#110a06" strokeWidth="5" opacity="0.7">
          {[40, 200, 380, 560, 740, 960].map((wy) => (
            <line key={wy} x1="-200" y1={wy} x2="2120" y2={wy} />
          ))}
        </g>

        {/* melting frost clouds clinging to window corners */}
        <g fill="#dce8f4" opacity="0.46" filter="url(#blur14)">
          <ellipse cx="385" cy="200" rx="175" ry="105" />
          <ellipse cx="1535" cy="210" rx="180" ry="110" />
          <ellipse cx="420" cy="835" rx="220" ry="92" />
          <ellipse cx="1500" cy="835" rx="220" ry="92" />
        </g>

        {/* wet thaw streaks running down the steaming window glass */}
        <g stroke="#d4e6f5" strokeWidth="3.5" strokeLinecap="round" opacity="0.42">
          {[430, 590, 760, 1080, 1270, 1460].map((sx, i) => (
            <line
              key={i}
              x1={sx}
              y1={170 + ((i * 65 + drip) % 240)}
              x2={sx}
              y2={290 + ((i * 65 + drip) % 240)}
            />
          ))}
        </g>

        {/* window mullions & heavy sill */}
        <rect x="300" y="115" width="1320" height="770" fill="none" stroke="#2c1d13" strokeWidth="28" />
        <line x1="960" y1="115" x2="960" y2="885" stroke="#261910" strokeWidth="26" />
        <line x1="300" y1="500" x2="1620" y2="500" stroke="#261910" strokeWidth="22" />
        <rect x="250" y="875" width="1420" height="44" rx="6" fill="#3a271a" stroke="#170f09" strokeWidth="5" />

        {/* porch thermometer mounted outside right frame reading -20° */}
        <g transform="translate(1548 590)">
          <rect x="-24" y="-82" width="48" height="164" rx="16" fill="#cfd6dc" stroke="#39434d" strokeWidth="4" />
          <rect x="-5" y="-56" width="10" height="104" rx="5" fill="#707e8c" />
          <rect x="-5" y="16" width="10" height="32" rx="4" fill="#b8342c" />
          <circle cx="0" cy="54" r="11" fill="#b8342c" />
          <text x="0" y="-62" textAnchor="middle" fontFamily="Georgia, serif" fontSize="16" fill="#1e2730">
            -20°
          </text>
        </g>

        {/* warm amber lamp on the wooden cabin sill */}
        <Lantern x={430} y={815} s={0.95} frame={frame} />
        {/* warm glow from iron stove off-left */}
        <circle cx="140" cy="860" r="340" fill="url(#amberGlow)" opacity={0.42 * p} />
      </Layer>

      {/* subtle steaming mist across the glass in front */}
      <Fog frame={frame} y={880} op={0.22} speed={0.35} tint="#e3d6c1" />
      <Layer cam={cam} depth={1.7}>
        <ForegroundBranches frame={frame} seed={63} />
      </Layer>
    </g>
  );
};

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("ledger", frame, dur);
  const p = pulse(frame, 2.4);
  return (
    <g>
      {/* dark weathered cabin table surface */}
      <rect x="-260" y="-160" width="2440" height="1400" fill="#140e0a" />
      <g stroke="#241911" strokeWidth="6" opacity="0.65">
        {Array.from({ length: 14 }, (_, i) => (
          <line key={i} x1="-260" y1={i * 92} x2="2180" y2={i * 92} />
        ))}
      </g>

      {/* background dented tin box & shadows */}
      <Layer cam={cam} depth={0.55}>
        <g transform="translate(1540 210) rotate(6)">
          <rect x="-175" y="-85" width="350" height="170" rx="12" fill="#2d3640" stroke="#171d24" strokeWidth="6" />
          <rect x="-165" y="-75" width="330" height="34" rx="6" fill="#3f4b57" />
          <rect x="-32" y="-32" width="64" height="22" rx="4" fill="#827762" />
        </g>
      </Layer>

      {/* main subject: closeup of open 1923 clothbound tally ledger */}
      <Layer cam={cam} depth={1}>
        <circle cx="960" cy="510" r="720" fill="url(#amberGlow)" opacity={0.44 * p} />

        <g transform="translate(990 520) rotate(-1.5)">
          {/* clothbound hardcover backing */}
          <rect x="-566" y="-338" width="1132" height="676" rx="14" fill="#2b211a" stroke="#120c08" strokeWidth="8" />
          {/* left & right aged ledger pages */}
          <path d="M0,-312 L-534,-318 L-534,310 L0,318 Z" fill="url(#paper)" stroke="#8a7656" strokeWidth="4" />
          <path d="M0,-312 L534,-318 L534,310 L0,318 Z" fill="#dfd2b4" stroke="#8a7656" strokeWidth="4" />
          {/* center gutter shadow */}
          <rect x="-14" y="-312" width="28" height="630" fill="#5e4c36" opacity="0.28" />

          {/* LEFT PAGE: 50 winters tally columns */}
          <text x="-268" y="-254" textAnchor="middle" fontFamily="Georgia, serif" fontSize="34" letterSpacing="3" fill="#3d301e">
            LAKE MARROW — 1923
          </text>
          <line x1="-490" y1="-228" x2="-46" y2="-228" stroke="#7d342c" strokeWidth="3.5" />
          <text x="-470" y="-192" fontFamily="Georgia, serif" fontSize="22" fill="#594832">
            DATE
          </text>
          <text x="-295" y="-192" fontFamily="Georgia, serif" fontSize="22" fill="#594832">
            DEPTH
          </text>
          <text x="-168" y="-192" fontFamily="Georgia, serif" fontSize="22" fill="#594832">
            BLOCKS
          </text>
          {/* ruled lines */}
          {[0, 1, 2, 3, 4, 5, 6].map((r) => (
            <line
              key={r}
              x1="-490"
              y1={-172 + r * 64}
              x2="-46"
              y2={-172 + r * 64}
              stroke="#9c8a6c"
              strokeWidth="2"
              opacity="0.7"
            />
          ))}
          <line x1="-325" y1="-218" x2="-325" y2="236" stroke="#9c8a6c" strokeWidth="2" opacity="0.65" />
          <line x1="-195" y1="-218" x2="-195" y2="236" stroke="#9c8a6c" strokeWidth="2" opacity="0.65" />

          {[
            ["JAN 12", '18"', "36 SQ"],
            ["JAN 14", '19"', "42 SQ"],
            ["JAN 16", '20"', "44 SQ"],
            ["JAN 18", '20"', "38 SQ"],
            ["JAN 19", '20"', "1 DOOR"],
            ["JAN 20", "—", "4 LOST"],
          ].map((row, idx) => (
            <g key={idx} fontFamily="Georgia, serif" fontSize="25" fill={idx >= 4 ? "#8a2b24" : "#4a3c29"}>
              <text x="-475" y={-128 + idx * 64}>
                {row[0]}
              </text>
              <text x="-295" y={-128 + idx * 64}>
                {row[1]}
              </text>
              <text x="-178" y={-128 + idx * 64}>
                {row[2]}
              </text>
            </g>
          ))}

          {/* RIGHT PAGE: water-buckled note by Arthur Voss */}
          <ellipse cx="330" cy="120" rx="165" ry="135" fill="#5e707d" opacity="0.22" filter="url(#blur14)" />
          <ellipse cx="145" cy="-140" rx="90" ry="62" fill="#5e707d" opacity="0.16" filter="url(#blur6)" />
          <text x="268" y="-254" textAnchor="middle" fontFamily="Georgia, serif" fontSize="32" letterSpacing="2" fill="#7d2b24">
            ARTHUR VOSS — JAN 20, 1923
          </text>
          <line x1="48" y1="-228" x2="490" y2="-228" stroke="#7d342c" strokeWidth="3.5" />

          <g fontFamily="Georgia, serif" fontSize="27" fontStyle="italic" fill="#3b3126">
            <text x="58" y="-160">Four saws standing in the snow.</text>
            <text x="58" y="-110">Four lanterns beside the hole.</text>
            <text x="58" y="-44" fill="#7d2b24">
              Do not slide the tall slab back whole —
            </text>
            <text x="58" y="4" fill="#7d2b24">
              a shut door still keeps its frame.
            </text>
            <text x="58" y="76">1. Break the door back into squares.</text>
            <text x="58" y="128">2. Keep your eyes off the black water.</text>
            <text x="58" y="180">3. Bury the thaw in dry pine sawdust</text>
            <text x="92" y="226">before midnight.</text>
          </g>

          {/* wooden pencil resting diagonally on lower right page */}
          <g transform="translate(360 255) rotate(-18)">
            <rect x="-150" y="-9" width="265" height="18" rx="3" fill="#b88435" stroke="#452f11" strokeWidth="3" />
            <polygon points="115,-9 148,0 115,9" fill="#dfc496" />
            <polygon points="136,-3 148,0 136,3" fill="#242424" />
          </g>
        </g>

        {/* warm kerosene lantern on left edge of table */}
        <Lantern x={245} y={705} s={1.08} frame={frame} />
      </Layer>

      <Fog frame={frame} y={1000} op={0.18} speed={0.3} tint="#d4c0a1" />
      <Layer cam={cam} depth={1.7}>
        <ForegroundBranches frame={frame} seed={84} />
      </Layer>
    </g>
  );
};

const ThawScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 5.4);
  const rnd = mulberry32(909);
  const sawdustGrains = Array.from({ length: 65 }, () => ({
    x: 960 + (rnd() - 0.5) * 420,
    y: 720 + rnd() * 210,
    r: 2.5 + rnd() * 5,
    ph: rnd() * 6.28,
  }));
  const steamRise = (frame * 1.4) % 140;
  return (
    <BaseLake frame={frame} dur={dur} kind="thaw" fogOp={0.54} snowOp={0.72}>
      <Spruce x={180} groundY={670} h={350} />
      <Spruce x={1740} groundY={675} h={380} />

      <g transform="translate(960 830)">
        {/* intense blazing golden lamp underneath the melting rim */}
        <ellipse cx="0" cy="24" rx="520" ry="175" fill="url(#underIceGlow)" opacity={0.95 * glow} />

        {/* spiderweb of unnatural midnight thaw cracks radiating across wet black ice */}
        <g stroke="#04080f" strokeWidth="6" fill="none" opacity="0.88">
          <path d="M-240,-10 L-390,-55 L-530,-30" />
          <path d="M-210,75 L-380,128 L-560,115" />
          <path d="M235,-16 L410,-64 L560,-42" />
          <path d="M210,82 L390,140 L550,120" />
          <path d="M-40,-82 L-110,-152 L-190,-168" />
          <path d="M85,-80 L175,-148 L280,-156" />
        </g>
        {/* amber glow leaking up through the cracks */}
        <g stroke="#ffb84d" strokeWidth="2.5" fill="none" opacity={0.75 * glow}>
          <path d="M-240,-10 L-390,-55" />
          <path d="M-210,75 L-380,128" />
          <path d="M235,-16 L410,-64" />
          <path d="M210,82 L390,140" />
        </g>

        {/* softening steaming rectangular black-water opening */}
        <polygon
          points="-255,-74 235,-74 295,112 -215,112"
          fill="#050b14"
          stroke="#ffb84d"
          strokeWidth="6"
        />
        <ellipse cx="10" cy="18" rx="220" ry="74" fill="url(#underIceGlow)" opacity={0.96 * glow} />

        {/* two eerie pale silhouette hands gripping the far glowing rim */}
        <g fill="#7d8f9e" opacity="0.72">
          <path d="M-112,-74 Q-108,-102 -96,-98 Q-92,-78 -86,-102 Q-76,-100 -74,-78 Q-66,-96 -58,-88 L-62,-62 L-112,-62 Z" />
          <path d="M84,-74 Q88,-102 100,-98 Q104,-78 110,-102 Q120,-100 122,-78 Q130,-96 138,-88 L134,-62 L84,-62 Z" />
        </g>

        {/* tall ice door slab being sawed back into three square blocks */}
        <g transform="translate(-145 -22)">
          <IceBlock x={0} y={24} w={118} h={70} d={30} />
          <IceBlock x={134} y={14} w={118} h={70} d={30} />
          <IceBlock x={268} y={4} w={118} h={70} d={30} />
          {/* saw cutting clean seam between squares */}
          <IceSaw x={256} y={-200} s={0.95} rot={8} submerged />
        </g>

        {/* ripped canvas sacks + golden-tan pine sawdust burying the steaming seam */}
        <g transform="translate(-410 56) rotate(-14)">
          <ellipse cx="0" cy="0" rx="82" ry="52" fill="#9c835e" stroke="#473722" strokeWidth="4" />
          <text x="0" y="8" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fill="#362717">
            SAWDUST
          </text>
        </g>
        <g transform="translate(425 46) rotate(12)">
          <ellipse cx="0" cy="0" rx="82" ry="52" fill="#a68c64" stroke="#473722" strokeWidth="4" />
          <text x="0" y="8" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fill="#362717">
            SAWDUST
          </text>
        </g>

        {/* thick drift of dry pine sawdust pouring over the front rim */}
        <path
          d="M-340,126 Q-180,58 10,82 Q185,54 360,124 Q190,164 0,160 Q-180,166 -340,126 Z"
          fill="url(#sawdust)"
          opacity="0.94"
        />

        {/* animated warm steam plumes rising into twenty-below air */}
        <g filter="url(#blur14)" opacity="0.46">
          <ellipse cx="-100" cy={-80 - steamRise} rx="130" ry="48" fill="#f7e2be" />
          <ellipse cx="80" cy={-130 - ((steamRise + 55) % 140)} rx="150" ry="52" fill="#e6ecf5" />
          <ellipse cx="0" cy={-50 - ((steamRise + 95) % 140)} rx="170" ry="44" fill="#ffe1ab" />
        </g>

        <Lantern x={-480} y={-20} s={0.8} frame={frame} />
        <Lantern x={480} y={-20} s={0.8} frame={frame} />
      </g>

      {/* scattering pine sawdust particles */}
      <g opacity="0.82">
        {sawdustGrains.map((g, i) => (
          <circle
            key={i}
            cx={g.x + Math.sin(frame * 0.04 + g.ph) * 14}
            cy={g.y + ((frame * 1.3 + i * 11) % 60) - 30}
            r={g.r}
            fill="#d4ae6a"
          />
        ))}
      </g>
    </BaseLake>
  );
};

const FootprintsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const bootRing = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return {
      x: 960 + Math.cos(a) * 355,
      y: 785 + Math.sin(a) * 100,
      deg: (a * 180) / Math.PI + 90,
    };
  });
  return (
    <BaseLake frame={frame} dur={dur} kind="footprints" dawn fogOp={0.34} snowOp={0.48}>
      {/* distant shore cabin silhouette tucked at the right treeline */}
      <g transform="translate(1540 650) scale(0.45)">
        <rect x="-150" y="-140" width="300" height="140" fill="#232c38" />
        <polygon points="-185,-140 0,-230 185,-140" fill="#171f29" />
        <polygon points="-185,-140 0,-230 185,-140 140,-140 0,-202 -140,-140" fill="#d9e4ef" />
        <rect x="65" y="-215" width="34" height="65" fill="#2c3540" />
        <rect x="-45" y="-95" width="90" height="54" fill="#ffb84d" opacity={0.52 * pulse(frame, 1)} />
      </g>

      <Spruce x={180} groundY={680} h={370} color="#172830" />
      <Spruce x={1750} groundY={690} h={410} color="#172830" />

      {/* center refrozen seam: three locked square blocks sealed under frozen pine sawdust ridge */}
      <g transform="translate(960 785)">
        <polygon
          points="-210,-52 210,-52 246,54 -246,54"
          fill="#55728c"
          stroke="#c8d8e8"
          strokeWidth="4"
        />
        {/* three locked square divisions */}
        <line x1="-70" y1="-52" x2="-82" y2="54" stroke="#2c4257" strokeWidth="4" />
        <line x1="70" y1="-52" x2="82" y2="54" stroke="#2c4257" strokeWidth="4" />
        {/* frozen ridge of pine sawdust sealing the three squares */}
        <path
          d="M-235,44 Q-120,16 0,32 Q125,14 235,44 Q115,70 0,66 Q-120,72 -235,44 Z"
          fill="url(#sawdust)"
          opacity="0.88"
        />
      </g>

      {/* four sets of hobnailed boot prints circling the seam and marching toward the treeline */}
      <g fill="#26384c" opacity="0.82">
        {bootRing.map((b, i) => (
          <ellipse
            key={i}
            cx={b.x}
            cy={b.y}
            rx="22"
            ry="10"
            transform={`rotate(${b.deg} ${b.x} ${b.y})`}
          />
        ))}
        {/* parallel tracks marching toward shore cabin treeline and halting evenly */}
        {[0, 1, 2, 3].map((track) =>
          Array.from({ length: 7 }, (_, step) => {
            const t = step / 6;
            const px = 1140 + track * 34 + t * 290;
            const py = 740 - t * 62 + (step % 2 ? 7 : -7);
            return (
              <ellipse
                key={`${track}-${step}`}
                cx={px}
                cy={py}
                rx={16 - t * 6}
                ry={7 - t * 2.5}
                transform={`rotate(-14 ${px} ${py})`}
                opacity={0.78 - t * 0.25}
              />
            );
          })
        )}
      </g>

      {/* single bare, wet pair of footprints emerging from refrozen rim, taking half a step, stopping dead */}
      <g transform="translate(930 895)" fill="#182738" opacity="0.9">
        {/* left bare footprint */}
        <g transform="translate(-44 0) rotate(-8)">
          <ellipse cx="0" cy="14" rx="16" ry="26" />
          <ellipse cx="2" cy="-20" rx="19" ry="16" />
          {[-14, -6, 2, 10, 17].map((tx, i) => (
            <circle key={i} cx={tx} cy={-40 + Math.abs(i - 2) * 2} r={4.5 - i * 0.35} />
          ))}
        </g>
        {/* right bare footprint — half a step forward, stopping dead at unbroken glass */}
        <g transform="translate(46 24) rotate(6)">
          <ellipse cx="0" cy="14" rx="16" ry="26" />
          <ellipse cx="-2" cy="-20" rx="19" ry="16" />
          {[-17, -10, -2, 6, 14].map((tx, i) => (
            <circle key={i} cx={tx} cy={-40 + Math.abs(i - 2) * 2} r={3.5 + i * 0.3} />
          ))}
        </g>
      </g>

      {/* dim spent lantern resting on the snow to the left */}
      <Lantern x={335} y={840} s={0.62} frame={frame} dim={0.35} />
    </BaseLake>
  );
};

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({
  kind,
  frame,
  dur,
  index,
}) => {
  const render = () => {
    switch (kind) {
      case "casewall":
        return <CasewallScene frame={frame} dur={dur} closing={index > 0} />;
      case "lake":
        return <LakeScene frame={frame} dur={dur} />;
      case "icehouse":
        return <IcehouseScene frame={frame} dur={dur} />;
      case "saw":
        return <SawScene frame={frame} dur={dur} />;
      case "doorice":
        return <DoorIceScene frame={frame} dur={dur} />;
      case "lanterns":
        return <LanternsScene frame={frame} dur={dur} />;
      case "cabin":
        return <CabinScene frame={frame} dur={dur} />;
      case "ledger":
        return <LedgerScene frame={frame} dur={dur} />;
      case "thaw":
        return <ThawScene frame={frame} dur={dur} />;
      case "footprints":
        return <FootprintsScene frame={frame} dur={dur} />;
      default:
        return <LakeScene frame={frame} dur={dur} />;
    }
  };
  return (
    <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <Defs />
      {render()}
    </svg>
  );
};

const CaptionLayer: React.FC = () => {
  const frame = useCurrentFrame();
  const cap = CAPTIONS.find((c) => frame >= c.start && frame < c.end);
  if (!cap) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 64 }}>
      <div
        style={{
          maxWidth: 1400,
          textAlign: "center",
          fontFamily: "Georgia, 'Times New Roman', serif",
          fontSize: 44,
          lineHeight: 1.3,
          color: "#f2eee2",
          textShadow: "0 2px 14px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,1)",
          background: "rgba(0,0,0,0.38)",
          borderRadius: 12,
          padding: "10px 26px",
        }}
      >
        {cap.text}
      </div>
    </AbsoluteFill>
  );
};

export const HollowLantern: React.FC = () => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  const fadeOut = interpolate(frame, [TOTAL_FRAMES - 45, TOTAL_FRAMES - 1], [1, 0], {
    extrapolateLeft: "clamp",
  });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeIn * fadeOut }}>
      {SCENES.map((s, i) => (
        <Sequence key={i} from={s.start} durationInFrames={s.dur} premountFor={30}>
          <SceneInner kind={s.kind} dur={s.dur} overlap={i > 0 ? 18 : 0} index={i} />
        </Sequence>
      ))}
      {frame < 200 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 22 }}>
          <div
            style={{
              fontFamily: "Georgia, serif",
              letterSpacing: 14,
              fontSize: 40,
              color: "#e8e4d8",
              opacity: interpolate(frame, [12, 40, 170, 200], [0, 1, 1, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              textShadow: "0 2px 16px rgba(0,0,0,0.9)",
            }}
          >
            HOLLOW LANTERN
          </div>
        </AbsoluteFill>
      )}
      {frame >= 3900 && frame < 4140 && (
        <AbsoluteFill
          style={{
            opacity: interpolate(frame, [3900, 3930, 4110, 4140], [0, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <Img
            src={staticFile("simulasi-lake.webp")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${interpolate(frame, [3900, 4140], [1.03, 1.1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}) translate(${interpolate(frame, [3900, 4140], [18, -18], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}px, ${interpolate(frame, [3900, 4140], [6, -6], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}px)`,
            }}
          />
        </AbsoluteFill>
      )}
      <CaptionLayer />
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(0,0,0,0.5) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

const SceneInner: React.FC<{ kind: string; dur: number; overlap: number; index: number }> = ({
  kind,
  dur,
  overlap,
  index,
}) => {
  const frame = useCurrentFrame();
  const op = overlap > 0 ? interpolate(frame, [0, overlap], [0, 1], { extrapolateRight: "clamp" }) : 1;
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <SceneVisual kind={kind} frame={frame} dur={dur} index={index} />
    </AbsoluteFill>
  );
};
