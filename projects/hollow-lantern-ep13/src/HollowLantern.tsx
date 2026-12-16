import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
  Sequence,
  Img,
  staticFile,
} from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// ---------- helpers ----------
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

// Smooth, subtle sine-based lantern & neon warmth (no high-frequency flicker)
const warmPulse = (f: number, s: number) =>
  0.92 + 0.055 * Math.sin(f * 0.08 + s) + 0.025 * Math.sin(f * 0.15 + s * 2.1);

// ---------- 2.5D parallax camera & layers ----------
const DEPTH = {
  FAR: 0.15,
  MID: 0.45,
  MAIN_BACK: 0.85,
  MAIN: 1.0,
  MAIN_FRONT: 1.15,
  FG: 1.72,
  FG_FOG: 1.95,
} as const;

type CamState = { x: number; y: number; z: number };

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smoothstep = (t: number) => t * t * (3 - 2 * t);
const easeCam = (t: number) => {
  const c = clamp01(t);
  return 0.35 * c + 0.65 * smoothstep(c);
};

const makeCam = (
  frame: number,
  f0: number,
  f1: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number
): CamState => {
  const raw = f1 === f0 ? 1 : (frame - f0) / (f1 - f0);
  const e = easeCam(raw);
  return {
    x: x0 + (x1 - x0) * e,
    y: y0 + (y1 - y0) * e,
    z: z0 + (z1 - z0) * e,
  };
};

const blendCam = (a: CamState, b: CamState, t: number): CamState => {
  const w = smoothstep(clamp01(t));
  return {
    x: a.x + (b.x - a.x) * w,
    y: a.y + (b.y - a.y) * w,
    z: a.z + (b.z - a.z) * w,
  };
};

const ParallaxLayer: React.FC<{
  cam: CamState;
  depth: number;
  children: React.ReactNode;
  filter?: string;
  opacity?: number;
}> = ({ cam, depth, children, filter, opacity }) => {
  const cx = 960;
  const cy = 540;
  const tx = -cam.x * depth;
  const ty = -cam.y * depth;
  const sc = Math.max(0.5, 1 + (cam.z - 1) * depth);
  return (
    <g
      transform={`translate(${cx + tx} ${cy + ty}) scale(${sc}) translate(${-cx} ${-cy})`}
      filter={filter}
      opacity={opacity}
    >
      {children}
    </g>
  );
};

// ---------- SVG building blocks (viewBox 1920x1080) ----------
const Defs: React.FC = () => (
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#060b16" />
      <stop offset="100%" stopColor="#14243f" />
    </linearGradient>
    <linearGradient
      id="skyWide25d"
      gradientUnits="userSpaceOnUse"
      x1="0"
      y1="0"
      x2="0"
      y2="1080"
    >
      <stop offset="0%" stopColor="#060b16" />
      <stop offset="100%" stopColor="#14243f" />
    </linearGradient>
    <linearGradient
      id="dawnSky25d"
      gradientUnits="userSpaceOnUse"
      x1="0"
      y1="0"
      x2="0"
      y2="1080"
    >
      <stop offset="0%" stopColor="#0b1424" />
      <stop offset="54%" stopColor="#23364f" />
      <stop offset="100%" stopColor="#5b6f84" />
    </linearGradient>
    <linearGradient id="asphaltGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#121d2c" />
      <stop offset="45%" stopColor="#0c1522" />
      <stop offset="100%" stopColor="#070d16" />
    </linearGradient>
    <linearGradient id="gravelGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#182536" />
      <stop offset="50%" stopColor="#101a28" />
      <stop offset="100%" stopColor="#080e17" />
    </linearGradient>
    <linearGradient id="chromeGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#46576c" />
      <stop offset="28%" stopColor="#93a7be" />
      <stop offset="52%" stopColor="#2c3a4b" />
      <stop offset="76%" stopColor="#6c8097" />
      <stop offset="100%" stopColor="#1e2937" />
    </linearGradient>
    <linearGradient id="chromeHorizGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1f2b3a" />
      <stop offset="22%" stopColor="#6d8199" />
      <stop offset="48%" stopColor="#2c3a4c" />
      <stop offset="74%" stopColor="#869bb4" />
      <stop offset="100%" stopColor="#1b2533" />
    </linearGradient>
    <linearGradient id="boothRedGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#7a1f1e" />
      <stop offset="45%" stopColor="#561414" />
      <stop offset="100%" stopColor="#2c0909" />
    </linearGradient>
    <linearGradient id="dinerWoodGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#140d08" />
      <stop offset="35%" stopColor="#251910" />
      <stop offset="75%" stopColor="#1b120b" />
      <stop offset="100%" stopColor="#100a06" />
    </linearGradient>
    <linearGradient id="copperCoinGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#d18b4e" />
      <stop offset="50%" stopColor="#94582c" />
      <stop offset="100%" stopColor="#4f2c14" />
    </linearGradient>
    <linearGradient id="silverCoinGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#d7e1ec" />
      <stop offset="55%" stopColor="#8ea0b3" />
      <stop offset="100%" stopColor="#475566" />
    </linearGradient>
    <linearGradient id="dollarGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#96a88a" />
      <stop offset="55%" stopColor="#6d8063" />
      <stop offset="100%" stopColor="#485741" />
    </linearGradient>
    <linearGradient id="headlightBeam" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#ffe7b0" stopOpacity="0.62" />
      <stop offset="45%" stopColor="#ffca72" stopOpacity="0.22" />
      <stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
    </linearGradient>
    <radialGradient id="moonglow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e9e7da" stopOpacity="0.52" />
      <stop offset="100%" stopColor="#e9e7da" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="lampglow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffcf7d" stopOpacity="0.86" />
      <stop offset="58%" stopColor="#ffb84d" stopOpacity="0.28" />
      <stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="neonAmberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffe4a3" stopOpacity="0.9" />
      <stop offset="42%" stopColor="#ffb84d" stopOpacity="0.4" />
      <stop offset="100%" stopColor="#ff8c26" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="coldAmberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff4cf" stopOpacity="0.9" />
      <stop offset="42%" stopColor="#ffb84d" stopOpacity="0.36" />
      <stop offset="100%" stopColor="#9ec2e8" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="deskGlow25d" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffca72" stopOpacity="0.62" />
      <stop offset="45%" stopColor="#ffb84d" stopOpacity="0.24" />
      <stop offset="100%" stopColor="#ff8c26" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="passSpill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffcf75" stopOpacity="0.62" />
      <stop offset="58%" stopColor="#ffb84d" stopOpacity="0.18" />
      <stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
    </linearGradient>
    <filter id="fgBlur25d" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="8" />
    </filter>
    <filter id="fogBlur25d" x="-20%" y="-40%" width="140%" height="180%">
      <feGaussianBlur stdDeviation="24" />
    </filter>
    <filter id="cloudBlur25d" x="-20%" y="-30%" width="140%" height="160%">
      <feGaussianBlur stdDeviation="16" />
    </filter>
    <filter id="steamBlur25d" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="7" />
    </filter>
  </defs>
);

const SkyWide: React.FC<{ fill?: string }> = ({ fill = "url(#skyWide25d)" }) => (
  <rect x="-460" y="-280" width="2840" height="1640" fill={fill} />
);

const Stars: React.FC<{
  seed: number;
  n?: number;
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
}> = ({ seed, n = 70, xMin = 0, xMax = 1920, yMin = 0, yMax = 480 }) => {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: n }, () => ({
    x: xMin + rnd() * (xMax - xMin),
    y: yMin + rnd() * (yMax - yMin),
    r: 0.8 + rnd() * 1.6,
    o: 0.25 + rnd() * 0.6,
  }));
  return (
    <g>
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe6f2" opacity={s.o} />
      ))}
    </g>
  );
};

const Moon: React.FC<{ x?: number; y?: number; r?: number; op?: number }> = ({
  x = 1560,
  y = 190,
  r = 74,
  op = 1,
}) => (
  <g opacity={op}>
    <circle cx={x} cy={y} r={r * 3.1} fill="url(#moonglow)" />
    <circle cx={x} cy={y} r={r} fill="#e9e7da" />
    <circle cx={x - r * 0.28} cy={y - r * 0.18} r={r * 0.16} fill="#cfccc0" opacity="0.6" />
    <circle cx={x + r * 0.3} cy={y + r * 0.34} r={r * 0.11} fill="#cfccc0" opacity="0.5" />
  </g>
);

const CloudBand: React.FC<{ frame: number; speed?: number; op?: number; tint?: string }> = ({
  frame,
  speed = 0.14,
  op = 0.34,
  tint = "#1a2e4d",
}) => {
  const span = 2800;
  const cloudDrift = (((frame * speed) % span) + span) % span;
  return (
    <g filter="url(#cloudBlur25d)" opacity={op}>
      {[-span, 0, span].map((off) => (
        <g key={off} transform={`translate(${cloudDrift + off} 0)`}>
          <ellipse cx="320" cy="210" rx="390" ry="44" fill={tint} />
          <ellipse cx="1080" cy="145" rx="460" ry="52" fill={tint} opacity="0.92" />
          <ellipse cx="1820" cy="250" rx="410" ry="42" fill={tint} opacity="0.86" />
          <ellipse cx="2460" cy="175" rx="360" ry="40" fill={tint} opacity="0.9" />
        </g>
      ))}
    </g>
  );
};

// Layered October pine country treeline band
const PineBand: React.FC<{
  seed: number;
  baseY: number;
  hMin: number;
  hMax: number;
  color: string;
  rimColor?: string;
  rimOp?: number;
  density?: number;
  xMin?: number;
  xMax?: number;
  bottomY?: number;
}> = ({
  seed,
  baseY,
  hMin,
  hMax,
  color,
  rimColor = "#3a5678",
  rimOp = 0.14,
  density = 46,
  xMin = -40,
  xMax = 1980,
  bottomY = 1084,
}) => {
  const rnd = mulberry32(seed);
  const trees = [];
  let x = xMin;
  while (x < xMax) {
    const h = hMin + rnd() * (hMax - hMin);
    const w = h * (0.28 + rnd() * 0.12);
    trees.push({ x, h, w });
    x += w * (0.54 + rnd() * 0.48) * (46 / density);
  }
  return (
    <g>
      {trees.map((t, i) => (
        <g key={i}>
          <polygon
            points={`${t.x},${baseY} ${t.x + t.w / 2},${baseY - t.h} ${t.x + t.w},${baseY}`}
            fill={color}
          />
          <polygon
            points={`${t.x - t.w * 0.12},${baseY - t.h * 0.34} ${t.x + t.w / 2},${baseY - t.h * 0.78} ${t.x + t.w * 1.12},${baseY - t.h * 0.34}`}
            fill={color}
            opacity="0.92"
          />
          <polygon
            points={`${t.x - t.w * 0.04},${baseY - t.h * 0.56} ${t.x + t.w / 2},${baseY - t.h * 0.94} ${t.x + t.w * 1.04},${baseY - t.h * 0.56}`}
            fill={color}
            opacity="0.95"
          />
          {rimOp > 0 && (
            <line
              x1={t.x + t.w / 2}
              y1={baseY - t.h}
              x2={t.x + t.w * 0.85}
              y2={baseY - t.h * 0.45}
              stroke={rimColor}
              strokeWidth="1.6"
              opacity={rimOp}
            />
          )}
          <rect
            x={t.x + t.w / 2 - 3}
            y={baseY - t.h * 0.12}
            width="6"
            height={t.h * 0.14}
            fill={color}
          />
        </g>
      ))}
      <rect
        x={xMin}
        y={baseY - 4}
        width={xMax - xMin}
        height={Math.max(0, bottomY - baseY + 4)}
        fill={color}
      />
    </g>
  );
};

// Deterministic drifting night fog motes / fine damp mist particles (smooth wrap, zero flicker)
const MistParticles: React.FC<{
  frame: number;
  seed: number;
  count?: number;
  windX?: number;
  driftY?: number;
  rMin?: number;
  rMax?: number;
  opMax?: number;
  tint?: string;
}> = ({
  frame,
  seed,
  count = 44,
  windX = -1.4,
  driftY = 0.45,
  rMin = 1.2,
  rMax = 3.0,
  opMax = 0.28,
  tint = "#b8cbe2",
}) => {
  const rnd = mulberry32(seed);
  const motes = Array.from({ length: count }, () => ({
    x0: rnd() * 2560,
    y0: rnd() * 1440,
    r: rMin + rnd() * (rMax - rMin),
    sp: 0.65 + rnd() * 0.7,
    ph: rnd() * Math.PI * 2,
    op: opMax * (0.35 + rnd() * 0.65),
  }));
  const W = 2560;
  const H = 1440;
  return (
    <g>
      {motes.map((m, i) => {
        const rawX = m.x0 + frame * windX * m.sp + Math.sin(frame * 0.018 + m.ph) * 20;
        const rawY = m.y0 + frame * driftY * m.sp + Math.cos(frame * 0.014 + m.ph) * 10;
        const x = (((rawX % W) + W) % W) - 320;
        const y = (((rawY % H) + H) % H) - 180;
        return <circle key={i} cx={x} cy={y} r={m.r} fill={tint} opacity={m.op} />;
      })}
    </g>
  );
};

// Smooth curling steam wisps for coffee cups, meatloaf, and kitchen pass window
const SteamWisp: React.FC<{
  x: number;
  y: number;
  frame: number;
  scale?: number;
  op?: number;
  tint?: string;
  phase?: number;
}> = ({ x, y, frame, scale = 1, op = 0.32, tint = "#e6edf5", phase = 0 }) => {
  const drift1 = Math.sin(frame * 0.032 + phase) * 12;
  const drift2 = Math.cos(frame * 0.026 + phase + 1.4) * 15;
  const rise = ((frame * 0.65 + phase * 18) % 60);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={op} filter="url(#steamBlur25d)">
      <path
        d={`M-10 0 Q ${-22 + drift1 * 0.5} -36 ${drift1} -76 Q ${18 + drift2 * 0.5} -112 ${drift2} -148`}
        stroke={tint}
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
        opacity="0.72"
      />
      <path
        d={`M12 -6 Q ${26 + drift2 * 0.4} -44 ${6 - drift1 * 0.6} -88 Q ${-16 + drift1 * 0.4} -124 ${drift1 * 0.8} -162`}
        stroke={tint}
        strokeWidth="9"
        strokeLinecap="round"
        fill="none"
        opacity="0.55"
      />
      <ellipse
        cx={drift1 * 0.4}
        cy={-42 - rise}
        rx="16"
        ry="26"
        fill={tint}
        opacity={0.35 * (1 - rise / 60)}
      />
    </g>
  );
};

// Soft Gaussian-blurred seamless drifting fog band for 2.5D depth layers
const SoftFog: React.FC<{
  frame: number;
  y: number;
  speed?: number;
  op?: number;
  scaleY?: number;
  tint?: string;
  phase?: number;
}> = ({
  frame,
  y,
  speed = 0.45,
  op = 0.16,
  scaleY = 1,
  tint = "#8fa5c4",
  phase = 0,
}) => {
  const span = 2800;
  const dx = (((frame * speed + phase) % span) + span) % span;
  return (
    <g opacity={op} filter="url(#fogBlur25d)">
      {[-span, 0, span].map((offset) => (
        <g
          key={offset}
          transform={`translate(${dx + offset} ${y}) scale(1 ${scaleY})`}
        >
          <ellipse cx="260" cy="0" rx="640" ry="64" fill={tint} />
          <ellipse cx="1040" cy="18" rx="760" ry="74" fill={tint} opacity="0.92" />
          <ellipse cx="1860" cy="-10" rx="680" ry="60" fill={tint} opacity="0.88" />
          <ellipse cx="2560" cy="12" rx="620" ry="56" fill={tint} opacity="0.94" />
        </g>
      ))}
    </g>
  );
};

const Lantern: React.FC<{
  x: number;
  y: number;
  s?: number;
  frame: number;
  brass?: boolean;
}> = ({ x, y, s = 1, frame, brass = false }) => {
  const fl = warmPulse(frame, 7);
  const frameCol = brass ? "#261c10" : "#0a0e14";
  const capCol = brass ? "#3a2a14" : "#05070a";
  const rimCol = brass ? "#9c7838" : "#1c2532";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="30" r="155" fill="url(#lampglow)" opacity={0.82 * fl} />
      <path d="M-26 -58 Q 0 -92 26 -58" stroke={capCol} strokeWidth="9" fill="none" />
      <rect x="-34" y="-60" width="68" height="12" rx="5" fill={capCol} />
      <rect x="-40" y="-48" width="80" height="118" rx="10" fill={frameCol} />
      <rect
        x="-28"
        y="-36"
        width="56"
        height="94"
        rx="7"
        fill="#ffb84d"
        opacity={0.82 + 0.18 * fl}
      />
      <ellipse cx="0" cy="26" rx="10" ry="24" fill="#ff9d2e" opacity={0.9 * fl} />
      <ellipse cx="0" cy="34" rx="5" ry="13" fill="#fff3c4" />
      <rect x="-44" y="70" width="88" height="12" rx="5" fill={capCol} />
      {brass && (
        <>
          <line x1="-30" y1="-54" x2="30" y2="-54" stroke={rimCol} strokeWidth="2.5" opacity="0.7" />
          <line x1="-38" y1="76" x2="38" y2="76" stroke={rimCol} strokeWidth="2.5" opacity="0.7" />
          <line x1="-28" y1="-36" x2="-28" y2="58" stroke={rimCol} strokeWidth="2" opacity="0.55" />
          <line x1="28" y1="-36" x2="28" y2="58" stroke={rimCol} strokeWidth="2" opacity="0.55" />
        </>
      )}
    </g>
  );
};

// Retro diner wall clock (reads 3:11 or 3:13, or smoothly creeps between them)
const WallClock: React.FC<{
  x: number;
  y: number;
  r?: number;
  minute?: number;
  hour?: number;
}> = ({ x, y, r = 64, minute = 11, hour = 3 }) => {
  const minAng = (minute / 60) * 360 - 90;
  const hrAng = ((hour + minute / 60) / 12) * 360 - 90;
  const minRad = (minAng * Math.PI) / 180;
  const hrRad = (hrAng * Math.PI) / 180;
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx="0" cy="0" r={r + 8} fill="#1b2430" stroke="#7d92aa" strokeWidth="4" />
      <circle cx="0" cy="0" r={r} fill="#e8e1ce" stroke="#2a241c" strokeWidth="4" />
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2;
        const inner = k % 3 === 0 ? r * 0.72 : r * 0.82;
        return (
          <line
            key={k}
            x1={Math.cos(a) * inner}
            y1={Math.sin(a) * inner}
            x2={Math.cos(a) * (r * 0.92)}
            y2={Math.sin(a) * (r * 0.92)}
            stroke="#1a1714"
            strokeWidth={k % 3 === 0 ? 4 : 2}
          />
        );
      })}
      <line
        x1="0"
        y1="0"
        x2={Math.cos(hrRad) * r * 0.52}
        y2={Math.sin(hrRad) * r * 0.52}
        stroke="#14110e"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <line
        x1="0"
        y1="0"
        x2={Math.cos(minRad) * r * 0.78}
        y2={Math.sin(minRad) * r * 0.78}
        stroke="#14110e"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <circle cx="0" cy="0" r="5" fill="#7c201e" />
    </g>
  );
};

// Vintage chrome & amber-lit diner jukebox
const Jukebox: React.FC<{
  x: number;
  y: number;
  scale?: number;
  frame: number;
  dim?: boolean;
}> = ({ x, y, scale = 1, frame, dim = false }) => {
  const fl = dim ? 0.32 : warmPulse(frame, 14);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="110" rx="115" ry="18" fill="#04070c" opacity="0.7" />
      {!dim && (
        <ellipse cx="0" cy="-20" rx="135" ry="155" fill="url(#lampglow)" opacity={0.34 * fl} />
      )}
      {/* wooden/chrome arch body */}
      <path
        d="M-76 105 V-60 Q -76 -150 0 -150 Q 76 -150 76 -60 V105 Z"
        fill="#241510"
        stroke="#7b8fa6"
        strokeWidth="6"
      />
      {/* amber glowing outer neon arch */}
      <path
        d="M-64 95 V-56 Q -64 -136 0 -136 Q 64 -136 64 -56 V95"
        fill="none"
        stroke="#ffb84d"
        strokeWidth="10"
        opacity={0.78 * fl}
      />
      {/* inner red/amber vinyl selection arch */}
      <path
        d="M-46 -22 V-52 Q -46 -110 0 -110 Q 46 -110 46 -52 V-22 Z"
        fill="#161b26"
        stroke="#a0b3c7"
        strokeWidth="3"
      />
      {/* title strip bars */}
      {[0, 1, 2, 3].map((idx) => (
        <rect
          key={idx}
          x="-32"
          y={-84 + idx * 14}
          width="64"
          height="7"
          rx="2"
          fill="#e7d9b8"
          opacity={dim ? 0.25 : 0.68}
        />
      ))}
      {/* speaker grille & chrome ribs */}
      <rect x="-48" y="-8" width="96" height="94" rx="6" fill="#3a1914" stroke="#8599b0" strokeWidth="3" />
      {[-30, -15, 0, 15, 30].map((gx) => (
        <line key={gx} x1={gx} y1="-4" x2={gx} y2="82" stroke="#99aec4" strokeWidth="3" opacity="0.6" />
      ))}
      <circle cx="0" cy="36" r="18" fill="#ffb84d" opacity={0.45 * fl} />
    </g>
  );
};

// Waitress Pearl silhouette: silver hair pinned tight in bun, diner uniform & apron, PEARL name tag, no detailed face
const WaitressSilhouette: React.FC<{
  x: number;
  y: number;
  scale?: number;
  holdPot?: boolean;
  holdPad?: boolean;
  raiseHand?: boolean;
  showTag?: boolean;
  frame?: number;
  opacity?: number;
  flipX?: boolean;
}> = ({
  x,
  y,
  scale = 1,
  holdPot = false,
  holdPad = false,
  raiseHand = false,
  showTag = true,
  frame = 0,
  opacity = 1,
  flipX = false,
}) => {
  const fl = warmPulse(frame, 21);
  const handSway = Math.sin(frame * 0.025) * 3;
  return (
    <g
      transform={`translate(${x} ${y}) scale(${flipX ? -scale : scale} ${scale})`}
      opacity={opacity}
    >
      {/* skirt / retro diner dress */}
      <path d="M-36 -38 Q 0 -48 36 -38 L52 135 Q 0 146 -52 135 Z" fill="#182230" />
      {/* pale apron tied over dress */}
      <path d="M-24 -36 H24 L38 118 Q 0 126 -38 118 Z" fill="#cfc7b4" opacity="0.86" />
      <rect x="-34" y="6" width="68" height="8" rx="3" fill="#bfb59f" opacity="0.9" />
      {/* collared waitress blouse & shoulders */}
      <path d="M-42 -84 Q 0 -100 42 -84 L38 -20 H-38 Z" fill="#1c2738" />
      <polygon points="-14,-90 0,-68 14,-90" fill="#d8d1c0" opacity="0.85" />
      {/* PEARL name tag */}
      {showTag && (
        <g transform="translate(8 -72)">
          <rect x="0" y="0" width="32" height="13" rx="2" fill="#efe7d2" stroke="#222a36" strokeWidth="1.2" />
          <text
            x="16"
            y="9.5"
            textAnchor="middle"
            fontFamily="monospace"
            fontWeight="bold"
            fontSize="7.5"
            letterSpacing="0.8"
            fill="#19202b"
          >
            PEARL
          </text>
        </g>
      )}
      {/* left arm */}
      <path d="M-40 -80 L-56 4 L-42 8 L-28 -68 Z" fill="#182230" />

      {/* optional glass coffee pot in right hand */}
      {holdPot && (
        <g>
          <path d="M36 -78 Q 66 -46 84 -24 L76 -12 Q 54 -32 28 -62 Z" fill="#182230" />
          {/* carafe handle & glass pot */}
          <g transform="translate(96 -6)">
            <path d="M-12 -14 Q -24 -8 -18 12" stroke="#0d1118" strokeWidth="5" fill="none" />
            <circle cx="0" cy="14" r="24" fill="#1f130c" stroke="#9db2c9" strokeWidth="2.5" opacity="0.92" />
            <path d="M-21 10 Q 0 18 21 10 A 23 23 0 0 1 -21 10 Z" fill="#0d0704" />
            <rect x="-11" y="-18" width="22" height="12" rx="2" fill="#0d1118" />
            <ellipse cx="-8" cy="4" rx="5" ry="9" fill="#ffe0a6" opacity={0.34 * fl} />
          </g>
        </g>
      )}

      {/* optional order pad & pencil */}
      {holdPad && (
        <g>
          <path d="M-38 -78 Q -58 -36 -38 -8 L-24 -12 Q -40 -36 -26 -68 Z" fill="#182230" />
          <path d="M36 -78 Q 52 -36 18 -14 L10 -24 Q 36 -42 26 -68 Z" fill="#182230" />
          <rect x="-34" y="-26" width="38" height="48" rx="2" fill="#ece2ca" stroke="#423728" strokeWidth="2" transform="rotate(-8 -15 -2)" />
          <line x1="-6" y1="-16" x2="22" y2="-32" stroke="#d49e3a" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}

      {/* optional raised hand signaling order ready */}
      {raiseHand && (
        <g transform={`translate(0 ${handSway})`}>
          <path d="M36 -80 Q 64 -112 78 -156 L90 -150 Q 74 -102 42 -66 Z" fill="#182230" />
          <ellipse cx="86" cy="-162" rx="9" ry="13" fill="#202a38" />
        </g>
      )}

      {/* faceless dark head & silver hair pinned tight in bun */}
      <g transform="translate(0 -116)">
        {/* silver bun at crown/back */}
        <circle cx="-18" cy="-22" r="14" fill="#b8c3cf" stroke="#5c6a7a" strokeWidth="2" />
        {/* tight silver hair contour */}
        <path
          d="M-25 -6 Q -26 -36 0 -38 Q 26 -36 25 -6 Q 18 -20 0 -20 Q -18 -20 -25 -6 Z"
          fill="#c4ced9"
        />
        {/* featureless dark oval face void */}
        <ellipse cx="0" cy="0" rx="19" ry="25" fill="#070b12" />
        <path d="M-22 -14 Q 0 -30 22 -14" stroke="#dde6f0" strokeWidth="2" opacity="0.55" fill="none" />
      </g>
    </g>
  );
};

// Tall faceless cook silhouette behind kitchen steam with tall pleated paper hat brushing ceiling
const CookSilhouette: React.FC<{
  x: number;
  y: number;
  scale?: number;
  frame: number;
  opacity?: number;
}> = ({ x, y, scale = 1, frame, opacity = 0.88 }) => {
  const sway = Math.sin(frame * 0.018) * 6;
  return (
    <g transform={`translate(${x + sway} ${y}) scale(${scale})`} opacity={opacity}>
      {/* broad impossibly tall dark torso & pale apron */}
      <path d="M-64 -60 Q 0 -86 64 -60 L74 185 H-74 Z" fill="#080c13" />
      <path d="M-42 -42 H42 L50 185 H-50 Z" fill="#cfc3a8" opacity="0.32" />
      {/* featureless tall dark head */}
      <ellipse cx="0" cy="-106" rx="26" ry="34" fill="#04070d" />
      {/* tall pleated paper cook's hat brushing ceiling */}
      <rect x="-32" y="-142" width="64" height="18" rx="3" fill="#dcd3be" opacity="0.82" />
      <path
        d="M-32 -140 L-42 -238 Q -20 -254 0 -248 Q 20 -254 42 -238 L32 -140 Z"
        fill="#e8dfc9"
        opacity="0.76"
      />
      {[-18, -6, 6, 18].map((px) => (
        <line key={px} x1={px} y1="-142" x2={px * 1.25} y2="-238" stroke="#9e9278" strokeWidth="2" opacity="0.55" />
      ))}
    </g>
  );
};

// Still faceless diner customer silhouette (seated or standing, optional synchronized head turn)
const CustomerSilhouette: React.FC<{
  x: number;
  y: number;
  scale?: number;
  headShift?: number;
  standing?: boolean;
  bodyColor?: string;
  rimColor?: string;
  opacity?: number;
}> = ({
  x,
  y,
  scale = 1,
  headShift = 0,
  standing = false,
  bodyColor = "#080d16",
  rimColor = "#ffb84d",
  opacity = 1,
}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
    {/* shoulders & torso */}
    <path
      d={
        standing
          ? "M-34 -34 Q 0 -50 34 -34 L40 120 H-40 Z"
          : "M-36 -24 Q 0 -42 36 -24 L42 68 H-42 Z"
      }
      fill={bodyColor}
    />
    <path
      d="M-32 -24 Q 0 -40 32 -24"
      stroke={rimColor}
      strokeWidth="2"
      opacity="0.28"
      fill="none"
    />
    {/* featureless head subtly shifting when turning in unison */}
    <g transform={`translate(${headShift} ${standing ? -72 : -58})`}>
      <ellipse cx="0" cy="0" rx="18" ry="23" fill="#04070d" />
      <path
        d="M-16 -6 Q -18 -22 0 -24 Q 18 -22 16 -6"
        stroke={rimColor}
        strokeWidth="1.8"
        opacity="0.24"
        fill="none"
      />
    </g>
  </g>
);

// Retro American semi-truck silhouette (front/rear/side-angled variants for highway, diner lot, forest lot & dawn ridge)
const SemiTruck: React.FC<{
  x: number;
  y: number;
  scale?: number;
  mode?: "front" | "rear" | "parked";
  frosted?: boolean;
  openDoor?: boolean;
  headlights?: boolean;
  frame?: number;
  opacity?: number;
}> = ({
  x,
  y,
  scale = 1,
  mode = "parked",
  frosted = false,
  openDoor = false,
  headlights = false,
  frame = 0,
  opacity = 1,
}) => {
  const fl = warmPulse(frame, 11);
  if (mode === "rear") {
    return (
      <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
        {/* trailer box receding down highway */}
        <rect x="-86" y="-145" width="172" height="145" rx="6" fill="#121c29" stroke="#2c3e54" strokeWidth="3" />
        <line x1="0" y1="-145" x2="0" y2="0" stroke="#080d14" strokeWidth="3" />
        {/* roof amber clearance markers */}
        {[-72, -16, 0, 16, 72].map((cx) => (
          <circle key={cx} cx={cx} cy="-138" r="3.5" fill="#ffb84d" opacity={0.85 * fl} />
        ))}
        {/* red taillights */}
        <circle cx="-64" cy="-16" r="14" fill="#d4352c" opacity="0.28" />
        <circle cx="64" cy="-16" r="14" fill="#d4352c" opacity="0.28" />
        <rect x="-74" y="-21" width="20" height="9" rx="3" fill="#e64238" />
        <rect x="54" y="-21" width="20" height="9" rx="3" fill="#e64238" />
        {/* mudflaps & dual tires */}
        <rect x="-78" y="0" width="32" height="32" rx="4" fill="#06090f" />
        <rect x="46" y="0" width="32" height="32" rx="4" fill="#06090f" />
        <rect x="-54" y="0" width="108" height="10" fill="#1c2736" />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      {/* ground shadow */}
      <ellipse cx="0" cy="52" rx="115" ry="16" fill="#03060b" opacity="0.72" />
      {/* twin vertical chrome exhaust stacks (silent — no exhaust) */}
      <rect x="-84" y="-146" width="10" height="122" rx="3" fill="#46586e" />
      <rect x="74" y="-146" width="10" height="122" rx="3" fill="#46586e" />
      {/* sleeper cab & trailer silhouette behind */}
      <rect x="-74" y="-128" width="148" height="126" rx="10" fill="#101926" stroke="#26364a" strokeWidth="3" />
      {/* 5 amber cab roof clearance lights */}
      {[-52, -16, 0, 16, 52].map((cx) => (
        <circle key={cx} cx={cx} cy="-118" r="4" fill="#ffb84d" opacity={0.85 * fl} />
      ))}
      {/* split windshield (frosted from inside when parked at Mile 313) */}
      <rect
        x="-58"
        y="-104"
        width="53"
        height="42"
        rx="4"
        fill={frosted ? "#8ea8c6" : "#18283d"}
        opacity={frosted ? 0.56 : 0.85}
      />
      <rect
        x="5"
        y="-104"
        width="53"
        height="42"
        rx="4"
        fill={frosted ? "#8ea8c6" : "#18283d"}
        opacity={frosted ? 0.56 : 0.85}
      />
      {frosted && (
        <path
          d="M-54 -98 L-14 -72 M10 -96 L48 -70 M-48 -68 L-10 -94"
          stroke="#d5e5f7"
          strokeWidth="2"
          opacity="0.4"
        />
      )}
      {/* optional open cab door standing ajar with faint cab light */}
      {openDoor && (
        <g>
          <polygon points="-74,-100 -116,-88 -116,12 -74,4" fill="#152132" stroke="#31455e" strokeWidth="3" />
          <polygon points="-78,-94 -110,-84 -110,-48 -78,-54" fill="#738ba8" opacity="0.38" />
          <rect x="-66" y="-44" width="22" height="32" fill="#ffcf7d" opacity={0.22 * fl} />
        </g>
      )}
      {/* hood & vertical chrome grille */}
      <rect x="-64" y="-52" width="128" height="72" rx="6" fill="#162233" stroke="#2c3e55" strokeWidth="3" />
      <rect x="-36" y="-42" width="72" height="54" rx="4" fill="#0b111a" stroke="#6d829b" strokeWidth="3" />
      {[-24, -12, 0, 12, 24].map((gx) => (
        <line key={gx} x1={gx} y1="-40" x2={gx} y2="10" stroke="#7d92ab" strokeWidth="2.5" opacity="0.7" />
      ))}
      {/* chrome bumper with empty plateless bracket */}
      <rect x="-82" y="14" width="164" height="18" rx="4" fill="url(#chromeHorizGrad)" />
      <rect x="-14" y="18" width="28" height="11" rx="1" fill="#070b12" stroke="#53657a" strokeWidth="1.2" />
      {/* headlights & optional beams */}
      <rect x="-74" y="-14" width="24" height="14" rx="3" fill={headlights ? "#fff2c2" : "#3a495c"} />
      <rect x="50" y="-14" width="24" height="14" rx="3" fill={headlights ? "#fff2c2" : "#3a495c"} />
      {headlights && (
        <>
          <circle cx="-62" cy="-7" r="46" fill="url(#lampglow)" opacity={0.78 * fl} />
          <circle cx="62" cy="-7" r="46" fill="url(#lampglow)" opacity={0.78 * fl} />
        </>
      )}
      {/* tires */}
      <rect x="-82" y="28" width="28" height="26" rx="5" fill="#05080e" />
      <rect x="54" y="28" width="28" height="26" rx="5" fill="#05080e" />
    </g>
  );
};

// Blurred foreground October pine branches & needles framing outer edges (moves fastest in FG layer)
const ForegroundPineBranches: React.FC<{
  frame: number;
  variant?: "highway" | "diner" | "forest" | "ridge" | "lantern";
}> = ({ frame, variant = "forest" }) => {
  const windAmp = variant === "highway" || variant === "ridge" ? 14 : 8;
  const swayL = Math.sin(frame * 0.021) * windAmp;
  const swayR = Math.sin(frame * 0.024 + 1.3) * windAmp;
  const heavy = variant === "forest" || variant === "highway";

  return (
    <g>
      {/* Left dark foreground pine trunk & needle-heavy boughs */}
      <path
        d={`M-240 -220 H56 L${38 + swayL * 0.25} 1380 H-240 Z`}
        fill="#03060b"
      />
      {[120, 340, 580, 820].map((by, idx) => {
        const reach = (heavy ? 310 : 230) - idx * 14;
        const sw = swayL * (0.6 + idx * 0.16);
        return (
          <g key={`lb${idx}`}>
            <path
              d={`M-40 ${by} Q ${reach * 0.55} ${by + 36 + sw * 0.5} ${reach + sw} ${by + 115 + sw}`}
              stroke="#03060b"
              strokeWidth={30 - idx * 3}
              fill="none"
              strokeLinecap="round"
            />
            <path
              d={`M${reach * 0.32} ${by + 24} L${reach * 0.65 + sw * 0.7} ${by - 24 + sw * 0.4}`}
              stroke="#04080f"
              strokeWidth="16"
              strokeLinecap="round"
            />
            <path
              d={`M${reach * 0.52} ${by + 48} L${reach * 0.85 + sw * 0.8} ${by + 18 + sw * 0.6}`}
              stroke="#050b13"
              strokeWidth="12"
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Right dark foreground pine trunk & needle-heavy boughs */}
      <path
        d={`M2160 -220 H1864 L${1882 + swayR * 0.25} 1380 H2160 Z`}
        fill="#03060b"
      />
      {[150, 390, 630, 860].map((by, idx) => {
        const reach = (heavy ? 315 : 235) - idx * 12;
        const sw = swayR * (0.6 + idx * 0.16);
        return (
          <g key={`rb${idx}`}>
            <path
              d={`M1960 ${by} Q ${1920 - reach * 0.55} ${by + 34 + sw * 0.5} ${1920 - reach + sw} ${by + 112 + sw}`}
              stroke="#03060b"
              strokeWidth={28 - idx * 3}
              fill="none"
              strokeLinecap="round"
            />
            <path
              d={`M${1920 - reach * 0.35} ${by + 24} L${1920 - reach * 0.65 + sw * 0.7} ${by - 26 + sw * 0.4}`}
              stroke="#04080f"
              strokeWidth="15"
              strokeLinecap="round"
            />
            <path
              d={`M${1920 - reach * 0.54} ${by + 48} L${1920 - reach * 0.86 + sw * 0.8} ${by + 16 + sw * 0.6}`}
              stroke="#050b13"
              strokeWidth="12"
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Lower blurred pine needle fringe */}
      <path
        d={`M-340 1260 Q 140 ${1030 + swayL * 0.3} 480 1215 Q 960 1145 1460 1225 Q 1810 ${1020 + swayR * 0.3} 2260 1265 V1460 H-340 Z`}
        fill="#03060b"
        opacity="0.92"
      />
    </g>
  );
};

// ---------- 2.5D proportional camera rigs (differing direction per beat) ----------
const getCasewallCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const t1 = d * 0.34;
  const t2 = d * 0.69;
  const bw = Math.min(36, d * 0.08);
  const half = bw * 0.5;
  const b1 = makeCam(frame, 0, t1 + half, -78, 52, -8, 6, 1.0, 1.08);
  const b2 = makeCam(frame, t1 - half, t2 + half, 52, -62, 6, -14, 1.08, 1.01);
  const b3 = makeCam(frame, t2 - half, d, -62, 115, -14, 48, 1.01, 1.15);
  if (frame < t1 - half) return b1;
  if (frame <= t1 + half) return blendCam(b1, b2, (frame - (t1 - half)) / bw);
  if (frame < t2 - half) return b2;
  if (frame <= t2 + half) return blendCam(b2, b3, (frame - (t2 - half)) / bw);
  return b3;
};

const getHighwayCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Push forward right-to-left down the foggy night highway toward the Mile 313 glow
  const b1 = makeCam(frame, 0, mid + half, 86, -10, 10, -4, 1.0, 1.09);
  const b2 = makeCam(frame, mid - half, d, -10, -76, -4, -14, 1.09, 1.17);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getDinerCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.52;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Sweeping drift left-to-right across the gravel lot & parked trucks toward the Starlite Diner
  const b1 = makeCam(frame, 0, mid + half, -96, 18, -10, 4, 1.0, 1.07);
  const b2 = makeCam(frame, mid - half, d, 18, 82, 4, -8, 1.07, 1.15);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getParkingCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Slow glide forward along the red vinyl booths toward Pearl and the jukebox
  const b1 = makeCam(frame, 0, mid + half, -58, 14, 34, 8, 1.0, 1.08);
  const b2 = makeCam(frame, mid - half, d, 14, 70, 8, -16, 1.08, 1.15);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getInteriorCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(38, d * 0.1);
  const half = bw * 0.5;
  // Smooth pan left-to-right across Walter & Ray's booth toward the 3:11 clock and jukebox
  const b1 = makeCam(frame, 0, mid + half, -68, 6, -6, 6, 1.02, 1.08);
  const b2 = makeCam(frame, mid - half, d, 6, 74, 6, 10, 1.08, 1.13);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getDoorCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(38, d * 0.1);
  const half = bw * 0.5;
  // Slow creeping push-in tilting upward from the ticket spike toward the tall cook silhouette
  const b1 = makeCam(frame, 0, mid + half, 26, 4, 34, -4, 1.0, 1.08);
  const b2 = makeCam(frame, mid - half, d, 4, -20, -4, -30, 1.08, 1.16);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getForestCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.48;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Glide left-to-right past the plateless trucks toward the tall aproned figure in the pines
  const b1 = makeCam(frame, 0, mid + half, -88, 12, 8, -4, 1.0, 1.09);
  const b2 = makeCam(frame, mid - half, d, 12, 82, -4, -12, 1.09, 1.18);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getCounterCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.52;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Ominous slow push-in toward the chrome counter, steaming meatloaf, Pearl & 3:13 clock
  const b1 = makeCam(frame, 0, mid + half, 42, 4, 22, -6, 1.0, 1.09);
  const b2 = makeCam(frame, mid - half, d, 4, -26, -6, -22, 1.09, 1.18);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getRidgeCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Sweeping right-to-left dawn highway drift over pine country ridge
  const b1 = makeCam(frame, 0, mid + half, 94, -12, -14, 2, 1.02, 1.08);
  const b2 = makeCam(frame, mid - half, d, -12, -88, 2, -16, 1.08, 1.14);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getLanternCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(38, d * 0.1);
  const half = bw * 0.5;
  // Intimate slow pull-in settling from the brass lantern & neon down to coffee, coins & receipt
  const b1 = makeCam(frame, 0, mid + half, -28, 6, -24, 4, 1.0, 1.07);
  const b2 = makeCam(frame, mid - half, d, 6, 30, 4, 22, 1.07, 1.14);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

// ---------- 2.5D parallax scenes ----------

// 1 & 11. CASEWALL: Mile 313 state police evidence archive board
const Casewall25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCasewallCam(frame, dur);
  const dustRnd = mulberry32(419);
  const dustMotes = Array.from({ length: 28 }, () => ({
    x: -200 + dustRnd() * 2320,
    y: 80 + dustRnd() * 900,
    r: 1.2 + dustRnd() * 2.1,
    sp: 0.14 + dustRnd() * 0.28,
    ph: dustRnd() * Math.PI * 2,
    op: 0.12 + dustRnd() * 0.24,
  }));
  const cordSwayL = Math.sin(frame * 0.014) * 6;
  const cordSwayR = Math.sin(frame * 0.017 + 1.4) * 5;

  const polaroids = [
    { x: 300, y: 295, rot: -4, label: "STARLITE DINER", kind: "diner" },
    { x: 720, y: 278, rot: 3, label: "MILE 313", kind: "mile" },
    { x: 1140, y: 305, rot: -2, label: "THE RECEIPT", kind: "receipt" },
    { x: 520, y: 602, rot: 2, label: "COFFEE CUP", kind: "coffee" },
    { x: 960, y: 590, rot: -3, label: "PINE COUNTRY", kind: "pines" },
  ] as const;

  return (
    <>
      {/* FAR (0.15): deep archive room backdrop */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <rect x="-460" y="-280" width="2840" height="1640" fill="#0d0c0b" />
        <ellipse cx="1650" cy="180" rx="680" ry="380" fill="#14243f" opacity="0.22" />
      </ParallaxLayer>

      {/* MID (0.45): dark timber archive wall planks + cool room haze */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <rect x="-460" y="-280" width="2840" height="1640" fill="#151311" />
        {[-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <rect key={i} x="-460" y={140 + i * 160} width="2840" height="5" fill="#0d0b0a" />
        ))}
        <rect x="-140" y="-280" width="46" height="1640" fill="#100d0b" />
        <rect x="2010" y="-280" width="46" height="1640" fill="#100d0b" />
        <SoftFog frame={frame} y={560} speed={0.2} op={0.08} scaleY={1.1} tint="#8b9ab0" phase={200} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): wall mounting rail + cast board shadow */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <rect x="-420" y="64" width="2760" height="16" fill="#0d0906" opacity="0.85" />
        <rect x="-420" y="968" width="2760" height="22" fill="#0c0805" opacity="0.9" />
        <rect x="198" y="108" width="1560" height="860" fill="#070504" opacity="0.62" />
      </ParallaxLayer>

      {/* MAIN (1.0): Mile 313 archive board, 5 Polaroids, laminated menu & receipt motifs, red string, pushpins, warning stamp */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="180" y="90" width="1560" height="860" fill="#231b13" stroke="#473723" strokeWidth="8" />
        <rect x="196" y="106" width="1528" height="828" fill="none" stroke="#312519" strokeWidth="2" opacity="0.7" />
        <text
          x="960"
          y="175"
          textAnchor="middle"
          fontFamily="Georgia,serif"
          fontSize="52"
          letterSpacing="9"
          fill="#e8dcc0"
        >
          OCTOBER 1987
        </text>
        <text
          x="960"
          y="225"
          textAnchor="middle"
          fontFamily="monospace"
          fontSize="26"
          letterSpacing="6"
          fill="#b09a72"
        >
          CASE FILE - MILE 313
        </text>

        {/* Pinned warped laminated diner menu motif on left board margin */}
        <g transform="translate(216 614) rotate(-5)">
          <rect x="5" y="7" width="208" height="252" rx="6" fill="#0b0704" opacity="0.42" />
          <rect x="0" y="0" width="208" height="252" rx="6" fill="#e6d9bb" stroke="#857154" strokeWidth="3" />
          {/* faint plastic lamination sheen */}
          <polygon points="0,0 135,0 42,252 0,252" fill="#ffffff" opacity="0.08" />
          <rect x="12" y="16" width="184" height="30" fill="#6b1b1a" />
          <text
            x="104"
            y="36"
            textAnchor="middle"
            fontFamily="monospace"
            fontWeight="bold"
            fontSize="13"
            letterSpacing="1.8"
            fill="#f2e6ca"
          >
            STARLITE MENU
          </text>
          {[
            ["BLACK COFFEE", ".35"],
            ["CHERRY PIE", ".78"],
            ["EGGS & TOAST", ".85"],
            ["BLUE PLATE", ".95"],
          ].map((row, k) => (
            <g key={k}>
              <text x="18" y={74 + k * 24} fontFamily="monospace" fontSize="11.5" fill="#3a2d1f">
                {row[0]}
              </text>
              <text x="188" y={74 + k * 24} textAnchor="end" fontFamily="monospace" fontSize="11.5" fill="#3a2d1f">
                {row[1]}
              </text>
            </g>
          ))}
          <line x1="16" y1="168" x2="192" y2="168" stroke="#6b1b1a" strokeWidth="1.5" />
          <text x="104" y="188" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="11" fill="#2c4469">
            HOUSE RULES (BACK)
          </text>
          <text x="104" y="206" textAnchor="middle" fontFamily="monospace" fontSize="9.5" fill="#2c4469">
            1. ORDER ONLY WRITTEN
          </text>
          <text x="104" y="221" textAnchor="middle" fontFamily="monospace" fontSize="9.5" fill="#2c4469">
            2. NO THIRD REFILL
          </text>
          <text x="104" y="236" textAnchor="middle" fontFamily="monospace" fontSize="9.5" fill="#2c4469">
            3. PAY EXACT CHANGE
          </text>
          <circle cx="104" cy="10" r="8" fill="#c62f2f" />
        </g>

        {/* Pinned Starlite Diner cash register receipt motif on upper-right board margin */}
        <g transform="translate(1512 264) rotate(5)">
          <rect x="5" y="7" width="170" height="244" fill="#0a0604" opacity="0.42" />
          <path
            d="M0 0 H170 V236 L158 244 L146 236 L134 244 L122 236 L110 244 L98 236 L86 244 L74 236 L62 244 L50 236 L38 244 L26 236 L14 244 L0 236 Z"
            fill="#efe6d2"
            stroke="#73634b"
            strokeWidth="2"
          />
          <text x="85" y="34" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="13" fill="#261e16">
            STARLITE DINER
          </text>
          <text x="85" y="51" textAnchor="middle" fontFamily="monospace" fontSize="11" fill="#4f4030">
            MILE 313  03:13 AM
          </text>
          <line x1="16" y1="62" x2="154" y2="62" stroke="#7d6d55" strokeWidth="1.5" strokeDasharray="4 3" />
          <text x="18" y="88" fontFamily="monospace" fontSize="11.5" fill="#2f251b">
            1 COFFEE
          </text>
          <text x="152" y="88" textAnchor="end" fontFamily="monospace" fontSize="11.5" fill="#2f251b">
            0.35
          </text>
          <text x="18" y="110" fontFamily="monospace" fontSize="11.5" fill="#2f251b">
            1 CHERRY PIE
          </text>
          <text x="152" y="110" textAnchor="end" fontFamily="monospace" fontSize="11.5" fill="#2f251b">
            0.78
          </text>
          <line x1="16" y1="126" x2="154" y2="126" stroke="#7d6d55" strokeWidth="1.5" />
          <text x="18" y="150" fontFamily="monospace" fontWeight="bold" fontSize="13" fill="#261e16">
            TOTAL
          </text>
          <text x="152" y="150" textAnchor="end" fontFamily="monospace" fontWeight="bold" fontSize="13" fill="#261e16">
            $1.13
          </text>
          <text x="85" y="182" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="12" fill="#8f2422">
            PAID IN FULL
          </text>
          <text x="85" y="206" textAnchor="middle" fontFamily="monospace" fontSize="9.5" fill="#2e4a73">
            BURNED DOWN 1963
          </text>
          <text x="85" y="222" textAnchor="middle" fontFamily="monospace" fontSize="9.5" fill="#2e4a73">
            EXACT CHANGE
          </text>
          <circle cx="85" cy="12" r="8" fill="#c62f2f" />
        </g>

        {polaroids.map((p, i) => (
          <g key={i} transform={`rotate(${p.rot} ${p.x + 150} ${p.y + 130})`}>
            <rect x={p.x + 8} y={p.y + 10} width="300" height="300" fill="#0c0805" opacity="0.45" />
            <rect x={p.x} y={p.y} width="300" height="300" fill="#efe9da" />
            <rect x={p.x + 22} y={p.y + 22} width="256" height="210" fill="#0c1728" />

            {p.kind === "diner" && (
              <>
                <circle cx={p.x + 234} cy={p.y + 54} r="14" fill="#dfd9c6" opacity="0.72" />
                <polygon points={`${p.x + 26},${p.y + 180} ${p.x + 56},${p.y + 84} ${p.x + 86},${p.y + 180}`} fill="#08121f" />
                <polygon points={`${p.x + 214},${p.y + 180} ${p.x + 244},${p.y + 80} ${p.x + 274},${p.y + 180}`} fill="#08121f" />
                <rect x={p.x + 22} y={p.y + 180} width="256" height="52" fill="#172436" />
                {/* chrome diner body & glowing amber windows */}
                <rect x={p.x + 52} y={p.y + 126} width="196" height="58" rx="6" fill="#5e728a" stroke="#182230" strokeWidth="3" />
                <rect x={p.x + 66} y={p.y + 138} width="54" height="28" fill="#ffb84d" opacity={0.86 * warmPulse(frame, i + 2)} />
                <rect x={p.x + 130} y={p.y + 138} width="54" height="28" fill="#ffb84d" opacity={0.86 * warmPulse(frame, i + 2)} />
                <rect x={p.x + 194} y={p.y + 138} width="40" height="28" fill="#ffb84d" opacity={0.86 * warmPulse(frame, i + 2)} />
                {/* rooftop amber STARLITE sign */}
                <circle cx={p.x + 150} cy={p.y + 108} r="46" fill="url(#neonAmberGlow)" opacity={0.55 * warmPulse(frame, 3)} />
                <rect x={p.x + 92} y={p.y + 98} width="116" height="22" rx="3" fill="#1b140d" stroke="#ffb84d" strokeWidth="2.5" />
                <text x={p.x + 150} y={p.y + 114} textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="13" fill="#ffcf7d">
                  STARLITE
                </text>
              </>
            )}

            {p.kind === "mile" && (
              <>
                <rect x={p.x + 22} y={p.y + 156} width="256" height="76" fill="#101c2d" />
                <polygon points={`${p.x + 118},${p.y + 156} ${p.x + 162},${p.y + 156} ${p.x + 218},${p.y + 232} ${p.x + 58},${p.y + 232}`} fill="#08101c" />
                <line x1={p.x + 140} y1={p.y + 162} x2={p.x + 138} y2={p.y + 228} stroke="#ffb84d" strokeWidth="3" strokeDasharray="8 8" opacity="0.7" />
                <circle cx={p.x + 150} cy={p.y + 142} r="38" fill="url(#lampglow)" opacity={0.56 * warmPulse(frame, 8)} />
                {/* green highway mile marker 313 */}
                <rect x={p.x + 192} y={p.y + 116} width="8" height="84" fill="#3a495c" />
                <rect x={p.x + 174} y={p.y + 92} width="44" height="58" rx="3" fill="#1b4d38" stroke="#c8d6cc" strokeWidth="2" />
                <text x={p.x + 196} y={p.y + 110} textAnchor="middle" fontFamily="monospace" fontSize="9" fill="#e8f0ea">
                  MILE
                </text>
                <text x={p.x + 196} y={p.y + 134} textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="18" fill="#e8f0ea">
                  313
                </text>
              </>
            )}

            {p.kind === "receipt" && (
              <>
                <rect x={p.x + 22} y={p.y + 22} width="256" height="210" fill="#141a24" />
                <rect x={p.x + 86} y={p.y + 42} width="128" height="168" fill="#efe6d0" transform={`rotate(-3 ${p.x + 150} ${p.y + 126})`} />
                <text x={p.x + 150} y={p.y + 74} textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="12" fill="#241c14">
                  3:13 AM
                </text>
                <line x1={p.x + 102} y1={p.y + 92} x2={p.x + 198} y2={p.y + 92} stroke="#5a4b39" strokeWidth="2" />
                <line x1={p.x + 102} y1={p.y + 114} x2={p.x + 188} y2={p.y + 114} stroke="#5a4b39" strokeWidth="2" />
                <text x={p.x + 150} y={p.y + 154} textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="22" fill="#7d1f1d">
                  $1.13
                </text>
                <text x={p.x + 150} y={p.y + 184} textAnchor="middle" fontFamily="monospace" fontSize="10" fill="#2c466e">
                  EXACT CHANGE
                </text>
              </>
            )}

            {p.kind === "coffee" && (
              <>
                <rect x={p.x + 22} y={p.y + 152} width="256" height="80" fill="#241911" />
                <circle cx={p.x + 150} cy={p.y + 128} r="58" fill="url(#lampglow)" opacity={0.46 * warmPulse(frame, 14)} />
                {/* ceramic diner mug & saucer */}
                <ellipse cx={p.x + 150} cy={p.y + 178} rx="58" ry="13" fill="#cfc7b4" />
                <path d={`M${p.x + 114} ${p.y + 124} H${p.x + 186} L${p.x + 178} ${p.y + 174} H${p.x + 122} Z`} fill="#e7dfd0" stroke="#7d7261" strokeWidth="2" />
                <path d={`M${p.x + 184} ${p.y + 134} Q ${p.x + 206} ${p.y + 148} ${p.x + 180} ${p.y + 164}`} stroke="#e7dfd0" strokeWidth="7" fill="none" />
                <ellipse cx={p.x + 150} cy={p.y + 124} rx="34" ry="8" fill="#1e120a" />
                {/* steam curls */}
                <path d={`M${p.x + 138} ${p.y + 112} Q ${p.x + 128} ${p.y + 84} ${p.x + 144} ${p.y + 56}`} stroke="#dbe6f2" strokeWidth="4" fill="none" opacity="0.55" />
                <path d={`M${p.x + 160} ${p.y + 110} Q ${p.x + 172} ${p.y + 82} ${p.x + 156} ${p.y + 52}`} stroke="#dbe6f2" strokeWidth="3.5" fill="none" opacity="0.45" />
              </>
            )}

            {p.kind === "pines" && (
              <>
                <circle cx={p.x + 198} cy={p.y + 62} r="18" fill="#dfd9c6" opacity="0.72" />
                <polygon points={`${p.x + 26},${p.y + 182} ${p.x + 68},${p.y + 72} ${p.x + 110},${p.y + 182}`} fill="#07111e" />
                <polygon points={`${p.x + 172},${p.y + 182} ${p.x + 216},${p.y + 66} ${p.x + 264},${p.y + 182}`} fill="#07111e" />
                <rect x={p.x + 22} y={p.y + 174} width="256" height="58" fill="#121f31" />
                {/* faint amber apron silhouette between pines */}
                <circle cx={p.x + 142} cy={p.y + 142} r="28" fill="url(#lampglow)" opacity={0.44 * warmPulse(frame, 18)} />
                <rect x={p.x + 132} y={p.y + 112} width="20" height="62" rx="4" fill="#060a12" />
                <rect x={p.x + 136} y={p.y + 126} width="12" height="38" fill="#ffb84d" opacity="0.34" />
              </>
            )}

            <text
              x={p.x + 150}
              y={p.y + 272}
              textAnchor="middle"
              fontFamily="monospace"
              fontSize="17"
              letterSpacing="1.6"
              fill="#5d4d34"
            >
              {p.label}
            </text>
          </g>
        ))}

        {/* red evidence string connecting Polaroids */}
        <path
          d="M454 431 L874 424 L1294 451 L1114 726 L674 738 Z"
          fill="none"
          stroke="#120604"
          strokeWidth="6"
          opacity="0.35"
        />
        <path
          d="M450 425 L870 418 L1290 445 L1110 720 L670 732 Z"
          fill="none"
          stroke="#c62f2f"
          strokeWidth="5"
          opacity="0.85"
        />
        {[
          [450, 425],
          [870, 418],
          [1290, 445],
          [1110, 720],
          [670, 732],
        ].map((q, i) => (
          <g key={i}>
            <circle cx={q[0] + 2} cy={q[1] + 3} r="13" fill="#0e0604" opacity="0.45" />
            <circle cx={q[0]} cy={q[1]} r="13" fill="#c62f2f" />
            <circle cx={q[0] - 3} cy={q[1] - 3} r="3.5" fill="#f08080" opacity="0.55" />
          </g>
        ))}

        {/* Red warning stamp */}
        <g transform="rotate(-7 1425 818)">
          <rect
            x="1145"
            y="772"
            width="560"
            height="92"
            fill="none"
            stroke="#c62f2f"
            strokeWidth="7"
          />
          <text
            x="1425"
            y="828"
            textAnchor="middle"
            fontFamily="monospace"
            fontWeight="bold"
            fontSize="26"
            letterSpacing="2.2"
            fill="#c62f2f"
          >
            ORDER ONLY WHAT IS WRITTEN
          </text>
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): lantern on lower-left desk ledge + floating dust motes */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <rect x="-340" y="906" width="760" height="380" fill="#0d0906" />
        <rect x="-340" y="906" width="760" height="6" fill="#23180e" opacity="0.8" />
        <Lantern x={240} y={820} s={1.15} frame={frame} brass />
        <g fill="#f0d9a8">
          {dustMotes.map((m, i) => {
            const mx = m.x + Math.sin(frame * 0.012 + m.ph) * 24 + frame * m.sp * 0.25;
            const my = m.y + Math.cos(frame * 0.01 + m.ph) * 14;
            return <circle key={i} cx={mx} cy={my} r={m.r} opacity={m.op} />;
          })}
        </g>
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground desk-lamp glow, hanging strings, dark shelf silhouettes */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <path
          d="M-360 -220 H110 V140 H158 V235 H108 V480 H148 V560 H100 V1320 H-360 Z"
          fill="#060403"
          opacity="0.94"
        />
        <path
          d={`M196 -200 Q ${196 + cordSwayL * 0.5} 120 ${196 + cordSwayL} 410`}
          stroke="#4d1412"
          strokeWidth="5"
          fill="none"
          opacity="0.85"
        />
        <rect
          x={188 + cordSwayL}
          y="404"
          width="16"
          height="28"
          rx="3"
          fill="#1a120c"
          opacity="0.9"
        />
        <circle
          cx="105"
          cy="895"
          r="340"
          fill="url(#deskGlow25d)"
          opacity={0.55 * warmPulse(frame, 11)}
        />
        <path
          d="M2340 -220 H1830 V175 H1778 V255 H1835 V610 H1790 V685 H1842 V1320 H2340 Z"
          fill="#060403"
          opacity="0.94"
        />
        <path
          d={`M1756 -200 Q ${1756 + cordSwayR * 0.5} 90 ${1756 + cordSwayR} 340`}
          stroke="#19120d"
          strokeWidth="4"
          fill="none"
          opacity="0.82"
        />
        <circle
          cx="1965"
          cy="920"
          r="290"
          fill="url(#deskGlow25d)"
          opacity={0.28 * warmPulse(frame, 13)}
        />
      </ParallaxLayer>

      {/* FG_FOG (1.95): soft drifting atmospheric mist clearly crossing in front of the case wall */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={660} speed={0.52} op={0.14} scaleY={1.05} tint="#96a8c0" phase={140} />
        <SoftFog frame={frame} y={330} speed={-0.34} op={0.09} scaleY={0.85} tint="#a8b4c4" phase={920} />
      </ParallaxLayer>
    </>
  );
};

// 2. HIGHWAY: Foggy night highway, semi truck silhouette/headlights, mile markers 311/312/313, pine layers, amber glow far in fog, road reflectors
const Highway25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getHighwayCam(frame, dur);
  const fl = warmPulse(frame, 4);
  const truckDrift = Math.sin(frame * 0.025) * 4;

  return (
    <>
      {/* FAR (0.15): midnight October sky, pale moon, drifting fog clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={211} n={48} xMin={-360} xMax={2280} yMin={-180} yMax={380} />
        <Moon x={430} y={185} r={66} op={0.52} />
        <CloudBand frame={frame} speed={0.28} op={0.48} />
      </ParallaxLayer>

      {/* MID (0.45): pine country hills + distant pine treeline + warm amber diner glow beyond trees */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 710 Q 120 530 620 630 Q 1140 690 1640 580 T 2380 685 V1380 H-460 Z"
          fill="#0c1829"
        />
        {/* warm amber light glowing beyond the trees where no exit should be */}
        <circle cx="1290" cy="675" r="245" fill="url(#neonAmberGlow)" opacity={0.48 * fl} />
        <circle cx="1290" cy="685" r="85" fill="#ffb84d" opacity={0.22 * fl} filter="url(#fogBlur25d)" />
        <PineBand
          seed={511}
          baseY={745}
          hMin={165}
          hMax={320}
          color="#091524"
          density={44}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={715} speed={0.62} op={0.3} scaleY={1.08} tint="#8faac9" phase={300} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): dense pines lining both sides of the night highway */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <PineBand
          seed={512}
          baseY={815}
          hMin={230}
          hMax={420}
          color="#06101c"
          density={36}
          xMin={-460}
          xMax={780}
          bottomY={1380}
        />
        <PineBand
          seed={513}
          baseY={820}
          hMin={230}
          hMax={430}
          color="#06101c"
          density={36}
          xMin={1180}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={765} speed={-0.52} op={0.28} scaleY={1.0} tint="#9db6d4" phase={980} />
      </ParallaxLayer>

      {/* MAIN (1.0): wet night highway, unmarked right ramp, road reflectors, mile markers 311/312/313, semi truck headlights */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* dark pine-country shoulder & ground */}
        <rect x="-460" y="768" width="2840" height="640" fill="#091320" />
        {/* two-lane highway vanishing into fog */}
        <polygon points="880,768 1040,768 1760,1380 180,1380" fill="url(#asphaltGrad)" />
        {/* unmarked exit ramp curving right toward the amber glow beyond the pines */}
        <path
          d="M1012 785 Q 1165 780 1320 755 L1340 778 Q 1185 818 1068 855 Z"
          fill="#101b2b"
          opacity="0.88"
        />
        {/* white shoulder lines */}
        <line x1="884" y1="770" x2="240" y2="1380" stroke="#7089a6" strokeWidth="6" opacity="0.45" />
        <line x1="1036" y1="770" x2="1700" y2="1380" stroke="#7089a6" strokeWidth="6" opacity="0.45" />
        {/* dashed amber center line & glowing road reflectors */}
        {[0, 1, 2, 3, 4, 5].map((k) => {
          const t = k / 5;
          const y1 = 785 + t * 440;
          const y2 = y1 + 18 + t * 38;
          return (
            <g key={`dash${k}`}>
              <line
                x1="960"
                y1={y1}
                x2="960"
                y2={y2}
                stroke="#ffb84d"
                strokeWidth={3 + t * 6}
                opacity={0.28 + t * 0.52}
              />
              {/* glowing amber/white road reflectors */}
              <circle cx="960" cy={y1} r={2.2 + t * 3.5} fill="#ffdf94" opacity={0.4 + t * 0.5} />
              <circle cx={884 - t * 460} cy={y1} r={2 + t * 3} fill="#b8d0eb" opacity={0.35 + t * 0.4} />
              <circle cx={1036 + t * 460} cy={y1} r={2 + t * 3} fill="#ffb84d" opacity={0.35 + t * 0.45} />
            </g>
          );
        })}

        {/* Mile markers along right shoulder: 311 (near), 312 (mid), 313 (far near amber glow) */}
        {[
          { x: 1475, y: 890, s: 1.08, num: "311" },
          { x: 1250, y: 810, s: 0.72, num: "312" },
          { x: 1118, y: 760, s: 0.48, num: "313" },
        ].map((m) => (
          <g key={m.num} transform={`translate(${m.x} ${m.y}) scale(${m.s})`}>
            <rect x="-5" y="0" width="10" height="150" fill="#2c3a4c" />
            <rect
              x="-34"
              y="-56"
              width="68"
              height="86"
              rx="4"
              fill="#174734"
              stroke="#c9d8cd"
              strokeWidth="3"
            />
            <text
              x="0"
              y="-30"
              textAnchor="middle"
              fontFamily="monospace"
              fontSize="14"
              letterSpacing="1.5"
              fill="#e4efe7"
            >
              MILE
            </text>
            <text
              x="0"
              y="10"
              textAnchor="middle"
              fontFamily="monospace"
              fontWeight="bold"
              fontSize="28"
              fill={m.num === "313" ? "#ffcf7d" : "#eef5f0"}
            >
              {m.num}
            </text>
            {m.num === "313" && (
              <circle cx="0" cy="-12" r="56" fill="url(#lampglow)" opacity={0.44 * fl} />
            )}
          </g>
        ))}

        {/* Semi-truck headlights cutting forward through thick October fog */}
        <g transform={`translate(${765 + truckDrift} 855)`}>
          {/* bright twin headlight cones sweeping into the fog ahead */}
          <polygon points="-25,-25 220,-125 320,-75 45,25" fill="url(#headlightBeam)" opacity={0.42 * fl} />
          <polygon points="85,-25 350,-115 445,-55 125,30" fill="url(#headlightBeam)" opacity={0.38 * fl} />
          <SemiTruck x={0} y={0} scale={1.18} mode="rear" frame={frame} />
          {/* warm cabin dashboard & mirror glow */}
          <circle cx="-112" cy="-76" r="14" fill="url(#lampglow)" opacity={0.45 * fl} />
          <circle cx="112" cy="-76" r="14" fill="url(#lampglow)" opacity={0.45 * fl} />
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): drifting mist motes lit by headlights */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <MistParticles frame={frame} seed={519} count={52} windX={-3.6} driftY={0.6} opMax={0.32} />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground pine branches moving fastest */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundPineBranches frame={frame} variant="highway" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): thick night highway fog rolling across the road */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={845} speed={-1.15} op={0.34} scaleY={1.18} tint="#96b0cf" phase={420} />
        <SoftFog frame={frame} y={625} speed={-1.45} op={0.28} scaleY={1.08} tint="#acc5e2" phase={1320} />
        <SoftFog frame={frame} y={390} speed={-0.9} op={0.18} scaleY={0.9} tint="#8faac9" phase={840} />
      </ParallaxLayer>
    </>
  );
};

// 3. DINER: Retro roadside diner exterior, chrome trim, amber neon sign STARLITE, steamed glowing windows, red booths inside, parked semi trucks with frosted windshields, gravel lot, brass lantern by door, fog
const Diner25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getDinerCam(frame, dur);
  const fl = warmPulse(frame, 6);
  const gravelRnd = mulberry32(613);
  const pebbles = Array.from({ length: 65 }, () => ({
    x: -240 + gravelRnd() * 2400,
    y: 815 + gravelRnd() * 265,
    rx: 2 + gravelRnd() * 4.5,
    op: 0.14 + gravelRnd() * 0.2,
  }));

  return (
    <>
      {/* FAR (0.15): starlit October night sky, pale moon, slow clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={212} n={88} xMin={-360} xMax={2280} yMin={-180} yMax={520} />
        <Moon x={1590} y={175} r={66} />
        <CloudBand frame={frame} speed={0.14} op={0.34} />
      </ParallaxLayer>

      {/* MID (0.45): pine country treeline encircling the gravel clearing + valley mist */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 700 Q 140 540 640 640 Q 1160 705 1660 605 T 2380 705 V1380 H-460 Z"
          fill="#0c1829"
        />
        <PineBand
          seed={521}
          baseY={755}
          hMin={165}
          hMax={320}
          color="#081320"
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={725} speed={0.26} op={0.24} scaleY={0.98} tint="#89a3c4" phase={360} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): closer pines + parked semi-trucks nose-in along tree line with frosted windshields & silent stacks */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <PineBand
          seed={522}
          baseY={820}
          hMin={210}
          hMax={370}
          color="#050e17"
          density={36}
          xMin={-460}
          xMax={860}
          bottomY={1380}
        />
        <PineBand
          seed={523}
          baseY={820}
          hMin={195}
          hMax={345}
          color="#06101b"
          density={34}
          xMin={1650}
          xMax={2380}
          bottomY={1380}
        />
        {/* parked semi trucks along left & far tree line with frosted windshields */}
        <SemiTruck x={235} y={765} scale={0.78} mode="parked" frosted frame={frame} opacity={0.92} />
        <SemiTruck x={455} y={755} scale={0.72} mode="parked" frosted frame={frame} opacity={0.88} />
        <SemiTruck x={1745} y={760} scale={0.74} mode="parked" frosted frame={frame} opacity={0.86} />
        <SoftFog frame={frame} y={785} speed={-0.3} op={0.24} scaleY={0.98} tint="#93adc9" phase={1140} />
      </ParallaxLayer>

      {/* MAIN (1.0): Gravel parking lot + retro Starlite Diner exterior with chrome trim, amber neon sign, steamed glowing windows, red booths & brass door lantern */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="-460" y="790" width="2840" height="620" fill="url(#gravelGrad)" />
        {/* subtle gravel speckles */}
        {pebbles.map((pb, i) => (
          <ellipse key={i} cx={pb.x} cy={pb.y} rx={pb.rx} ry={pb.rx * 0.45} fill="#445973" opacity={pb.op} />
        ))}
        {/* warm amber light pools cast onto the gravel from diner windows */}
        <ellipse cx="1095" cy="870" rx="540" ry="62" fill="url(#lampglow)" opacity={0.34 * fl} />

        {/* Retro long low chrome roadside diner */}
        <g transform="translate(535 375)">
          {/* rooftop amber neon sign halo & steel mounting frame */}
          <ellipse cx="545" cy="18" rx="340" ry="115" fill="url(#neonAmberGlow)" opacity={0.56 * fl} />
          <line x1="340" y1="68" x2="340" y2="112" stroke="#18202c" strokeWidth="8" />
          <line x1="750" y1="68" x2="750" y2="112" stroke="#18202c" strokeWidth="8" />
          <rect
            x="295"
            y="-28"
            width="500"
            height="98"
            rx="14"
            fill="#14110e"
            stroke="#ffb84d"
            strokeWidth="6"
            opacity={0.94}
          />
          <rect
            x="308"
            y="-16"
            width="474"
            height="74"
            rx="9"
            fill="none"
            stroke="#ffe19e"
            strokeWidth="2.5"
            opacity={0.78 * fl}
          />
          <text
            x="545"
            y="40"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontWeight="bold"
            fontSize="56"
            letterSpacing="12"
            fill="#ffcf75"
            opacity={0.92 * fl}
          >
            STARLITE
          </text>

          {/* rounded Deco diner roofline & chrome awning */}
          <path
            d="M28 118 Q 28 96 68 96 H1022 Q 1062 96 1062 118 L1080 158 H10 Z"
            fill="url(#chromeGrad)"
            stroke="#131c28"
            strokeWidth="4"
          />
          {/* crimson retro accent stripe along fascia */}
          <rect x="22" y="136" width="1046" height="18" fill="#6b1a19" />
          <rect x="22" y="152" width="1046" height="6" fill="#9fb3c9" opacity="0.7" />

          {/* stainless steel diner body */}
          <rect x="30" y="158" width="1030" height="275" rx="6" fill="url(#chromeHorizGrad)" stroke="#131c28" strokeWidth="5" />
          {/* fluted chrome lower paneling */}
          <rect x="30" y="330" width="1030" height="103" fill="url(#chromeGrad)" stroke="#162130" strokeWidth="3" />
          {[0, 1, 2, 3, 4].map((rib) => (
            <line
              key={rib}
              x1="34"
              y1={346 + rib * 18}
              x2="1056"
              y2={346 + rib * 18}
              stroke="#192433"
              strokeWidth="2.5"
              opacity="0.65"
            />
          ))}

          {/* wide steamed glowing amber windows showing red vinyl booths inside */}
          {[78, 320, 682, 868].map((wx, idx) => {
            const ww = idx < 2 ? 216 : 164;
            return (
              <g key={`win${idx}`}>
                <rect x={wx} y="182" width={ww} height="136" rx="6" fill="#ffb84d" opacity={0.82 * fl} />
                {/* warm interior upper shadow & pendant lamps */}
                <rect x={wx} y="182" width={ww} height="34" fill="#3a2110" opacity="0.45" />
                <circle cx={wx + ww * 0.5} cy="212" r="10" fill="#fff2c2" opacity={0.9 * fl} />
                {/* red vinyl booth backs visible through steamed glass */}
                <rect x={wx + 14} y="256" width={ww * 0.28} height="62" rx="4" fill="#6b1818" opacity="0.86" />
                <rect x={wx + ww * 0.68} y="256" width={ww * 0.28} height="62" rx="4" fill="#6b1818" opacity="0.86" />
                {/* still faceless customer silhouette in booth */}
                {idx !== 2 && (
                  <g opacity="0.62">
                    <ellipse cx={wx + ww * 0.34} cy="252" rx="11" ry="14" fill="#18120c" />
                    <path d={`M${wx + ww * 0.22} 316 Q ${wx + ww * 0.34} 266 ${wx + ww * 0.46} 316 Z`} fill="#18120c" />
                  </g>
                )}
                {/* steam condensation sheen over window glass */}
                <ellipse cx={wx + ww * 0.5} cy="288" rx={ww * 0.46} ry="34" fill="#fff1cf" opacity="0.22" />
                {/* chrome window frame */}
                <rect x={wx} y="182" width={ww} height="136" rx="6" fill="none" stroke="#182332" strokeWidth="8" />
                <rect x={wx + 4} y="186" width={ww - 8} height="128" rx="4" fill="none" stroke="#8ea3ba" strokeWidth="2" />
              </g>
            );
          })}

          {/* hand-painted OPEN ALL NIGHT sign in right-center window */}
          <g transform="translate(708 228)">
            <rect x="0" y="0" width="112" height="44" rx="3" fill="#1b140d" stroke="#f0d9a8" strokeWidth="2" opacity="0.88" />
            <text x="56" y="19" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="13" fill="#ffcf75">
              OPEN
            </text>
            <text x="56" y="36" textAnchor="middle" fontFamily="monospace" fontSize="11.5" fill="#f2e6ca">
              ALL NIGHT
            </text>
          </g>

          {/* chrome diner entry vestibule & door */}
          <rect x="556" y="176" width="108" height="257" rx="4" fill="#1b2430" stroke="#8da2b9" strokeWidth="5" />
          <rect x="572" y="196" width="76" height="124" rx="3" fill="#ffb84d" opacity={0.76 * fl} />
          <rect x="572" y="196" width="76" height="124" rx="3" fill="none" stroke="#121924" strokeWidth="5" />
          <rect x="632" y="330" width="12" height="42" rx="3" fill="#9fb4ca" />

          {/* steady brass lantern mounted beside/above the diner door */}
          <path d="M556 172 L528 172 L528 190" stroke="#121821" strokeWidth="5" fill="none" />
          <circle cx="528" cy="226" r="140" fill="url(#lampglow)" opacity={0.55 * fl} />
          <Lantern x={528} y={218} s={0.46} frame={frame} brass />

          {/* concrete entry steps */}
          <rect x="536" y="432" width="148" height="16" fill="#3a4a5e" stroke="#16202e" strokeWidth="2" />
          <rect x="524" y="448" width="172" height="16" fill="#2c3a4c" stroke="#141e2b" strokeWidth="2" />
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): fine night fog motes lit by amber neon */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <MistParticles frame={frame} seed={529} count={36} windX={-1.8} driftY={0.4} opMax={0.28} tint="#f0d9a8" />
      </ParallaxLayer>

      {/* FG (1.72): blurred dark pine boughs framing edges */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundPineBranches frame={frame} variant="diner" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): October fog drifting clearly in front of the Starlite Diner */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={845} speed={0.54} op={0.28} scaleY={1.15} tint="#8da6c7" phase={1040} />
        <SoftFog frame={frame} y={695} speed={0.72} op={0.24} scaleY={1.0} tint="#a8c1df" phase={380} />
        <SoftFog frame={frame} y={540} speed={-0.42} op={0.16} scaleY={0.86} tint="#93accb" phase={1620} />
      </ParallaxLayer>
    </>
  );
};

// 4. PARKING: Diner interior entry — red vinyl booths, still faceless customers alone with untouched plates, waitress Pearl (silver hair, PEARL tag, no detailed face), laminated menu, jukebox, coffee steam
const Parking25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getParkingCam(frame, dur);
  const fl = warmPulse(frame, 10);

  return (
    <>
      {/* FAR (0.15): dark foggy pine country visible outside steamed front windows */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <PineBand seed={531} baseY={540} hMin={150} hMax={280} color="#07111e" density={38} xMin={-300} xMax={2220} bottomY={740} />
        <SoftFog frame={frame} y={480} speed={0.35} op={0.32} scaleY={0.95} tint="#8ea9c8" phase={420} />
      </ParallaxLayer>

      {/* MID (0.45): steamed diner windows along far wall, amber neon glow outside, ceiling pendants */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        {/* dark paneled diner upper wall & ceiling */}
        <rect x="-460" y="-260" width="2840" height="390" fill="#121924" />
        <rect x="-460" y="575" width="2840" height="820" fill="#18120c" />
        {/* steamed window panes along back wall */}
        {[80, 480, 880, 1280].map((wx, i) => (
          <g key={`bw${i}`}>
            <rect x={wx} y="150" width="360" height="390" fill="#92aecf" opacity="0.12" />
            <ellipse cx={wx + 180} cy="450" rx="165" ry="68" fill="#d9e6f5" opacity="0.12" filter="url(#fogBlur25d)" />
            <rect x={wx} y="150" width="360" height="390" fill="none" stroke="#46576c" strokeWidth="10" />
            <line x1={wx} y1="215" x2={wx + 360} y2="215" stroke="#1b2430" strokeWidth="8" />
          </g>
        ))}
        {/* chrome wall wainscoting & ceiling strip */}
        <rect x="-460" y="540" width="2840" height="42" fill="url(#chromeGrad)" />
        {/* warm amber hanging diner globe lamps */}
        {[340, 780, 1220, 1620].map((lx, idx) => (
          <g key={`gl${idx}`}>
            <line x1={lx} y1="-220" x2={lx} y2="185" stroke="#222c3a" strokeWidth="5" />
            <circle cx={lx} cy="215" r="145" fill="url(#lampglow)" opacity={0.36 * fl} />
            <circle cx={lx} cy="212" r="24" fill="#ffda8e" opacity={0.92 * fl} />
          </g>
        ))}
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): retro checkered floor, glowing jukebox on far right, distant red booths & still faceless customers */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        {/* dark muted checkered tile floor */}
        <rect x="-460" y="745" width="2840" height="680" fill="#11151d" />
        {Array.from({ length: 14 }, (_, col) =>
          Array.from({ length: 4 }, (_, row) => {
            if ((col + row) % 2 !== 0) return null;
            return (
              <rect
                key={`tile${col}-${row}`}
                x={-260 + col * 185}
                y={750 + row * 95}
                width="185"
                height="95"
                fill="#242934"
                opacity="0.48"
              />
            );
          })
        )}

        {/* Vintage glowing jukebox on right wall */}
        <Jukebox x={1695} y={645} scale={1.15} frame={frame} />

        {/* Back row of red vinyl booths with still faceless solo customers & untouched plates */}
        {[240, 610, 980].map((bx, i) => (
          <g key={`rb${i}`} transform={`translate(${bx} 560)`}>
            {/* red vinyl booth back */}
            <rect x="-125" y="18" width="250" height="190" rx="14" fill="url(#boothRedGrad)" stroke="#1c0909" strokeWidth="5" />
            {/* vertical stitched vinyl pleats */}
            {[-75, -25, 25, 75].map((px) => (
              <line key={px} x1={px} y1="26" x2={px} y2="200" stroke="#360b0b" strokeWidth="3" />
            ))}
            {/* solo motionless faceless customer */}
            <CustomerSilhouette x={-48 + (i % 2) * 92} y={88} scale={0.92} opacity={0.92} />
            {/* Formica table with chrome edge */}
            <rect x="-118" y="156" width="236" height="18" rx="4" fill="#c7bea9" stroke="#7d90a6" strokeWidth="4" />
            <rect x="-14" y="174" width="28" height="105" fill="#4f6075" />
            {/* full untouched plate cooling in front of customer */}
            <ellipse cx={-48 + (i % 2) * 92} cy="153" rx="34" ry="8" fill="#e8e2d3" stroke="#7d7362" strokeWidth="1.5" />
            <ellipse cx={-48 + (i % 2) * 92} cy="150" rx="22" ry="5" fill="#4f3524" />
            {/* coffee cup */}
            <rect x={16 - (i % 2) * 65} y="138" width="18" height="18" rx="2" fill="#e7dfd0" />
          </g>
        ))}
      </ParallaxLayer>

      {/* MAIN (1.0): Foreground red booth & table with steaming coffee cup + laminated menu, and Waitress Pearl with silver hair bun & PEARL name tag */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* Waitress Pearl standing beside the foreground booth/counter with coffee pot */}
        <WaitressSilhouette
          x={1335}
          y={675}
          scale={1.68}
          holdPot
          showTag
          frame={frame}
        />

        {/* Foreground left red vinyl booth & table close to camera */}
        <g transform="translate(415 735)">
          {/* booth bench & table */}
          <rect x="-320" y="95" width="760" height="28" rx="6" fill="#d3cab5" stroke="#8599b0" strokeWidth="6" />
          <rect x="-320" y="123" width="760" height="295" fill="#17110b" />
          <ellipse cx="45" cy="96" rx="275" ry="26" fill="url(#lampglow)" opacity={0.28 * fl} />

          {/* ceramic coffee cup on saucer with rising steam */}
          <ellipse cx="-65" cy="92" rx="46" ry="11" fill="#d6cebc" stroke="#7a705f" strokeWidth="2" />
          <path d="M-92 50 H-38 L-44 88 H-86 Z" fill="#eee7d7" stroke="#7a705f" strokeWidth="2" />
          <path d="M-40 58 Q -22 68 -43 80" stroke="#eee7d7" strokeWidth="6" fill="none" />
          <ellipse cx="-65" cy="50" rx="26" ry="6" fill="#1b1008" />
          <SteamWisp x={-65} y={44} frame={frame} scale={0.78} op={0.34} phase={2} />

          {/* laminated diner menu lying beside the cup with blue-ink house rules on back */}
          <g transform="translate(40 58) rotate(-4)">
            <polygon points="0,38 220,26 254,74 28,86" fill="#e8dcc0" stroke="#6d5c45" strokeWidth="3" />
            <polygon points="8,42 120,36 138,76 26,82" fill="#ffffff" opacity="0.12" />
            <line x1="28" y1="50" x2="196" y2="42" stroke="#2c4973" strokeWidth="3" opacity="0.82" />
            <line x1="36" y1="62" x2="198" y2="54" stroke="#2c4973" strokeWidth="3" opacity="0.82" />
            <line x1="44" y1="74" x2="206" y2="66" stroke="#2c4973" strokeWidth="3" opacity="0.82" />
          </g>
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): gentle warm indoor dust & coffee steam haze */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <MistParticles frame={frame} seed={539} count={28} windX={0.5} driftY={-0.6} opMax={0.22} tint="#f2dfb6" />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground booth edges & top ceiling fascia */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <rect x="-360" y="-220" width="2640" height="145" fill="#06080d" opacity="0.92" />
        <rect x="-360" y="-220" width="150" height="1540" fill="#070505" opacity="0.92" />
        <rect x="1950" y="-220" width="210" height="1540" fill="#070505" opacity="0.92" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): subtle drifting damp rain-scented diner haze */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={840} speed={0.34} op={0.14} scaleY={0.92} tint="#9cb2cc" phase={460} />
        <SoftFog frame={frame} y={560} speed={-0.24} op={0.09} scaleY={0.82} tint="#b2c2d6" phase={1120} />
      </ParallaxLayer>
    </>
  );
};

// 5. INTERIOR: Booth with two truck drivers (Walter + Ray silhouettes, no detailed faces), wall clock reading 3:11, menu with old prices, coffee cups, jukebox
const Interior25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getInteriorCam(frame, dur);
  const fl = warmPulse(frame, 8);

  return (
    <>
      {/* FAR (0.15): outside October night sky & pale moon beyond steamed booth window */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <rect x="-460" y="-280" width="2840" height="1640" fill="#0b1627" />
        <Stars seed={214} n={42} xMin={120} xMax={1100} yMin={60} yMax={420} />
        <Moon x={540} y={230} r={34} op={0.76} />
      </ParallaxLayer>

      {/* MID (0.45): pine treeline & drifting amber-lit night fog outside the booth window */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <PineBand seed={541} baseY={620} hMin={150} hMax={265} color="#06101c" density={38} xMin={120} xMax={1180} bottomY={740} />
        <SoftFog frame={frame} y={500} speed={0.42} op={0.34} scaleY={1.0} tint="#94aecf" phase={300} />
        <circle cx="840" cy="360" r="140" fill="url(#neonAmberGlow)" opacity={0.28 * fl} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): Diner interior wall, window frame, wall clock reading 3:11, vintage jukebox & distant quiet booths */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        {/* interior walls around the large booth window (x=220..1080, y=130..615) */}
        <rect x="-460" y="-280" width="2840" height="410" fill="#17120e" />
        <rect x="-460" y="615" width="2840" height="800" fill="#19130d" />
        <rect x="-460" y="130" width="680" height="485" fill="#17120e" />
        <rect x="1080" y="130" width="1300" height="485" fill="#17120e" />
        {/* chrome trim strip along wall */}
        <rect x="-460" y="595" width="2840" height="24" fill="url(#chromeGrad)" />

        {/* steamed window glass & mullions */}
        <rect x="220" y="130" width="860" height="465" fill="#99b6d6" opacity="0.11" />
        <path d="M220 595 Q 420 520 650 565 Q 890 505 1080 595 Z" fill="#d2e2f2" opacity="0.16" />
        <rect x="644" y="130" width="12" height="465" fill="#2c3a4c" />
        <rect x="220" y="130" width="860" height="465" fill="none" stroke="#53667d" strokeWidth="12" />

        {/* Wall clock reading 3:11 */}
        <WallClock x={1285} y={285} r={76} hour={3} minute={11} />
        <text
          x="1285"
          y="404"
          textAnchor="middle"
          fontFamily="monospace"
          fontSize="16"
          letterSpacing="3"
          fill="#c4b596"
          opacity="0.72"
        >
          03:11
        </text>

        {/* Vintage jukebox on right wall */}
        <Jukebox x={1650} y={620} scale={1.32} frame={frame} />

        {/* Framed old Starlite menu board on wall between clock & jukebox */}
        <g transform="translate(1190 432)">
          <rect x="0" y="0" width="190" height="145" rx="4" fill="#12141a" stroke="#6c8097" strokeWidth="5" />
          <text x="95" y="28" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="14" fill="#ffcf75">
            DAILY SPECIALS
          </text>
          <text x="16" y="58" fontFamily="monospace" fontSize="12" fill="#e6dcc4">
            COFFEE ....... .35
          </text>
          <text x="16" y="84" fontFamily="monospace" fontSize="12" fill="#e6dcc4">
            CHERRY PIE ... .78
          </text>
          <text x="16" y="110" fontFamily="monospace" fontSize="12" fill="#e6dcc4">
            BLUE PLATE ... .95
          </text>
          <text x="95" y="132" textAnchor="middle" fontFamily="monospace" fontSize="10" fill="#a89878">
            EST. 1954 - MILE 313
          </text>
        </g>
      </ParallaxLayer>

      {/* MAIN (1.0): Foreground red vinyl booth with Walter & Ray Delgado silhouettes (no detailed faces), table, coffee cups, pie & laminated menu */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* warm amber pendant lamp hanging directly above the booth table */}
        <line x1="650" y1="-160" x2="650" y2="270" stroke="#1e2734" strokeWidth="6" />
        <path d="M598 308 Q 650 250 702 308 Z" fill="#5e1918" stroke="#8599b0" strokeWidth="4" />
        <circle cx="650" cy="335" r="240" fill="url(#lampglow)" opacity={0.44 * fl} />

        {/* left red vinyl booth seat (Walter's side) */}
        <path d="M90 515 Q 105 495 155 495 H255 V980 H90 Z" fill="url(#boothRedGrad)" stroke="#1d0808" strokeWidth="6" />
        {/* right red vinyl booth seat (Ray's side) */}
        <path d="M1045 495 H1145 Q 1195 495 1210 515 V980 H1045 Z" fill="url(#boothRedGrad)" stroke="#1d0808" strokeWidth="6" />

        {/* Walter Boone silhouette (left, trucker cap & work jacket, no detailed face) */}
        <g transform="translate(328 648)">
          <path d="M-54 10 Q -20 -36 42 -22 L66 135 H-68 Z" fill="#09101b" />
          {/* leaning arm resting on booth table */}
          <path d="M24 38 L124 68 L118 86 L12 64 Z" fill="#09101b" />
          {/* faceless dark head + trucker cap brim */}
          <ellipse cx="0" cy="-64" rx="28" ry="34" fill="#050910" />
          <path d="M-30 -78 Q 0 -106 32 -78 Z" fill="#18273c" />
          <path d="M18 -78 L58 -72 L52 -64 L16 -68 Z" fill="#18273c" />
          <path d="M24 -56 Q 30 -36 22 -24" stroke="#ffb84d" strokeWidth="2.5" opacity={0.35 * fl} fill="none" />
        </g>

        {/* Ray Delgado silhouette (right, broader truck driver leaning forward across table, no detailed face) */}
        <g transform="translate(962 638)">
          <path d="M-46 -26 Q 18 -46 66 -8 L78 145 H-74 Z" fill="#080e18" />
          {/* broad forearm leaning forward whispering */}
          <path d="M-28 24 L-144 68 L-136 86 L-14 54 Z" fill="#080e18" />
          {/* faceless dark head */}
          <ellipse cx="-14" cy="-70" rx="30" ry="36" fill="#04080f" />
          <path d="M-40 -62 Q -46 -40 -36 -26" stroke="#ffb84d" strokeWidth="2.5" opacity={0.36 * fl} fill="none" />
        </g>

        {/* chrome-trimmed Formica booth table */}
        <rect x="260" y="732" width="780" height="32" rx="6" fill="#dcd4c0" stroke="#7d92aa" strokeWidth="6" />
        <rect x="615" y="764" width="70" height="320" fill="#46576c" />
        <rect x="260" y="764" width="780" height="12" fill="#0e141e" opacity="0.65" />

        {/* Walter's steaming coffee cup & half-eaten slice of cherry pie */}
        <g transform="translate(470 728)">
          <ellipse cx="0" cy="4" rx="32" ry="7" fill="#cbc3b0" />
          <path d="M-18 -26 H18 L14 2 H-14 Z" fill="#efe8d8" stroke="#6f6657" strokeWidth="2" />
          <path d="M16 -20 Q 28 -12 14 -3" stroke="#efe8d8" strokeWidth="4.5" fill="none" />
          <SteamWisp x={0} y={-30} frame={frame} scale={0.55} op={0.32} phase={4} />
        </g>
        <g transform="translate(560 728)">
          <ellipse cx="0" cy="4" rx="44" ry="9" fill="#efe8d8" stroke="#7a7060" strokeWidth="2" />
          {/* cherry pie wedge */}
          <polygon points="-24,0 24,-2 8,-22" fill="#c79558" />
          <polygon points="-20,0 20,-2 6,-15" fill="#7d191e" />
        </g>

        {/* Ray's stone-cold coffee cup (no steam) */}
        <g transform="translate(810 728)">
          <ellipse cx="0" cy="4" rx="32" ry="7" fill="#cbc3b0" />
          <path d="M-18 -26 H18 L14 2 H-14 Z" fill="#e6dfd0" stroke="#6f6657" strokeWidth="2" />
          <path d="M-16 -20 Q -28 -12 -14 -3" stroke="#e6dfd0" strokeWidth="4.5" fill="none" />
        </g>

        {/* Open laminated menu in center of booth table with old 1963 prices */}
        <g transform="translate(658 696)">
          <polygon points="-44,36 44,36 62,10 -28,10" fill="#e8dcc2" stroke="#75634b" strokeWidth="2.5" />
          <line x1="-22" y1="18" x2="46" y2="18" stroke="#5c4b37" strokeWidth="2.2" />
          <line x1="-26" y1="25" x2="42" y2="25" stroke="#5c4b37" strokeWidth="2.2" />
          <line x1="-30" y1="31" x2="26" y2="31" stroke="#7d2220" strokeWidth="2" />
        </g>
      </ParallaxLayer>

      {/* FG (1.72): blurred dark booth ceiling beam & side partitions */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <rect x="-360" y="-220" width="2640" height="155" fill="#070504" opacity="0.92" />
        <rect x="-360" y="-220" width="145" height="1540" fill="#070504" opacity="0.92" />
        <rect x="1940" y="-220" width="210" height="1540" fill="#070504" opacity="0.92" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): subtle drifting diner atmospheric mist */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={820} speed={0.28} op={0.12} scaleY={0.9} tint="#9aa9bd" phase={400} />
      </ParallaxLayer>
    </>
  );
};

// 6. DOOR: Kitchen pass window / kitchen door, order tickets on a spike, tall cook silhouette with paper hat behind steam, amber light, waitress writing a name on a pad
const Door25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getDoorCam(frame, dur);
  const fl = warmPulse(frame, 12);

  return (
    <>
      {/* FAR (0.15): deep amber-lit kitchen interior beyond pass window */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <rect x="-460" y="-280" width="2840" height="1640" fill="#171009" />
        <ellipse cx="960" cy="460" rx="520" ry="340" fill="url(#lampglow)" opacity={0.44 * fl} />
        {/* distant exhaust hood & hanging pans silhouette */}
        <polygon points="620,160 1300,160 1240,295 680,295" fill="#0e0c0a" />
        {[760, 860, 1080, 1170].map((px) => (
          <g key={px}>
            <line x1={px} y1="295" x2={px} y2="355" stroke="#18120c" strokeWidth="4" />
            <circle cx={px} cy="376" r="24" fill="#140f0a" />
          </g>
        ))}
      </ParallaxLayer>

      {/* MID (0.45): billowing kitchen steam + impossibly tall cook silhouette wearing paper hat brushing ceiling */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <CookSilhouette x={955} y={455} scale={1.36} frame={frame} opacity={0.84} />
        {/* heavy luminous kitchen steam swirling in front of the cook */}
        <SteamWisp x={820} y={620} frame={frame} scale={1.75} op={0.34} tint="#ffe7bc" phase={1} />
        <SteamWisp x={975} y={615} frame={frame} scale={1.9} op={0.38} tint="#ffdfaa" phase={3.2} />
        <SteamWisp x={1115} y={620} frame={frame} scale={1.6} op={0.3} tint="#ffe7bc" phase={5.4} />
        <SoftFog frame={frame} y={530} speed={0.35} op={0.22} scaleY={0.88} tint="#e3c898" phase={200} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): Retro diner tile kitchen wall, swinging kitchen door on left, stainless kitchen pass window aperture */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        {/* tiled kitchen partition wall around pass window (x=540..1380, y=220..650) */}
        <rect x="-460" y="-280" width="2840" height="500" fill="#1a1612" />
        <rect x="-460" y="650" width="2840" height="780" fill="#19140f" />
        <rect x="-460" y="220" width="1000" height="430" fill="#1a1612" />
        <rect x="1380" y="220" width="1000" height="430" fill="#1a1612" />

        {/* subtle diner wall tile grid lines */}
        {Array.from({ length: 24 }, (_, c) => (
          <line key={`vc${c}`} x1={-320 + c * 110} y1="-120" x2={-320 + c * 110} y2="1180" stroke="#0f0c09" strokeWidth="2" opacity="0.55" />
        ))}
        {Array.from({ length: 12 }, (_, r) => (
          <line key={`hr${r}`} x1="-460" y1={-40 + r * 95} x2="2380" y2={-40 + r * 95} stroke="#0f0c09" strokeWidth="2" opacity="0.55" />
        ))}

        {/* Swinging stainless kitchen door on left with round porthole window & amber spill underneath */}
        <g transform="translate(155 215)">
          <rect x="0" y="0" width="290" height="755" rx="6" fill="#252c36" stroke="#10151d" strokeWidth="10" />
          <rect x="20" y="420" width="250" height="315" fill="url(#chromeGrad)" opacity="0.82" />
          {/* porthole window glowing amber */}
          <circle cx="145" cy="185" r="68" fill="#ffb84d" opacity={0.62 * fl} stroke="#5e728a" strokeWidth="10" />
          <circle cx="145" cy="185" r="56" fill="url(#lampglow)" opacity={0.48 * fl} />
          {/* amber spill under door bottom seam */}
          <rect x="-12" y="752" width="314" height="14" fill="#ffe29c" opacity={0.62 * fl} />
          <ellipse cx="145" cy="770" rx="215" ry="26" fill="url(#coldAmberGlow)" opacity={0.42 * fl} />
        </g>

        {/* Stainless pass window frame & glowing amber heat lamps */}
        <rect x="540" y="220" width="840" height="430" fill="none" stroke="url(#chromeHorizGrad)" strokeWidth="16" />
        {/* amber heat-lamp cones casting light down across the pass shelf */}
        {[720, 960, 1200].map((hx) => (
          <g key={`hl${hx}`}>
            <polygon points={`${hx - 48},245 ${hx + 48},245 ${hx + 165},650 ${hx - 165},650`} fill="url(#passSpill)" opacity={0.42 * fl} />
            <path d={`M${hx - 36} 252 Q ${hx} 214 ${hx + 36} 252 Z`} fill="#4d5e73" stroke="#151d28" strokeWidth="3" />
            <ellipse cx={hx} cy="252" rx="22" ry="7" fill="#fff0ba" opacity={0.9 * fl} />
          </g>
        ))}

        {/* Stainless pass counter shelf */}
        <rect x="505" y="640" width="910" height="34" rx="4" fill="url(#chromeHorizGrad)" stroke="#141c27" strokeWidth="4" />
      </ParallaxLayer>

      {/* MAIN (1.0): Order tickets impaled on metal spike + Waitress Pearl writing Ray's name on her pad */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* Hanging order ticket rail along upper pass window */}
        <rect x="560" y="290" width="800" height="10" fill="#5e7187" />
        {[615, 695, 785, 895, 1020, 1125, 1225].map((tx, idx) => (
          <g key={`tk${idx}`} transform={`translate(${tx} 298) rotate(${(idx % 3 - 1) * 4})`}>
            <rect x="-24" y="0" width="48" height="72" fill="#ece2c8" stroke="#6e604c" strokeWidth="1.5" />
            <line x1="-16" y1="16" x2="16" y2="16" stroke="#3b3126" strokeWidth="2.2" />
            <line x1="-16" y1="30" x2="12" y2="30" stroke="#3b3126" strokeWidth="2" />
            <line x1="-16" y1="44" x2="14" y2="44" stroke="#852624" strokeWidth="2" />
          </g>
        ))}

        {/* Metal ticket spike on the pass counter with stacked skewered order tickets */}
        <g transform="translate(745 640)">
          <ellipse cx="0" cy="0" rx="42" ry="12" fill="#46586d" stroke="#151d28" strokeWidth="3" />
          <line x1="0" y1="0" x2="0" y2="-135" stroke="#9eb2c9" strokeWidth="6" strokeLinecap="round" />
          {/* stacked skewered tickets */}
          {[
            { y: -22, rot: -10 },
            { y: -38, rot: 7 },
            { y: -56, rot: -4 },
            { y: -76, rot: 12 },
          ].map((st, idx) => (
            <g key={idx} transform={`translate(0 ${st.y}) rotate(${st.rot})`}>
              <polygon points="-44,12 44,10 54,-10 -34,-8" fill="#efe6cf" stroke="#75664e" strokeWidth="1.8" />
              <line x1="-26" y1="2" x2="28" y2="0" stroke="#473c2e" strokeWidth="2" />
            </g>
          ))}
        </g>

        {/* Waitress Pearl in right foreground writing slowly on her order pad */}
        <WaitressSilhouette
          x={1475}
          y={730}
          scale={1.85}
          holdPad
          showTag
          frame={frame}
        />

        {/* Crisp close-up foreground note pad motif (lower-right) showing Ray Delgado's name + PAID IN FULL */}
        <g transform="translate(1150 725) rotate(-4)">
          <rect x="6" y="8" width="218" height="260" rx="5" fill="#080604" opacity="0.52" />
          <rect x="0" y="0" width="218" height="260" rx="5" fill="#efe5cc" stroke="#5c4e3a" strokeWidth="3" />
          <rect x="0" y="0" width="218" height="34" rx="4" fill="#6d1c1b" />
          <text x="109" y="23" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="14" letterSpacing="2" fill="#f5ead0">
            GUEST CHECK
          </text>
          {[68, 102, 136, 170, 204, 236].map((ly) => (
            <line key={ly} x1="16" y1={ly} x2="202" y2={ly} stroke="#9fb0c4" strokeWidth="1.4" opacity="0.7" />
          ))}
          <text x="22" y="94" fontFamily="Georgia, serif" fontStyle="italic" fontSize="22" fill="#1e2530">
            Ray Delgado
          </text>
          <text x="22" y="130" fontFamily="monospace" fontSize="15" fill="#3a4556">
            OCT 1987  03:11
          </text>
          <text x="22" y="196" fontFamily="Georgia, serif" fontWeight="bold" fontSize="20" fill="#7c1f1d">
            PAID IN FULL
          </text>
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): warm rising kitchen steam curling across foreground */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <SteamWisp x={890} y={760} frame={frame} scale={1.45} op={0.22} tint="#ffe5b8" phase={6} />
      </ParallaxLayer>

      {/* FG (1.72): blurred dark diner soffit & doorway frame posts */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <rect x="-360" y="-220" width="2640" height="135" fill="#060504" opacity="0.92" />
        <rect x="-360" y="-220" width="160" height="1540" fill="#060403" opacity="0.94" />
        <rect x="1925" y="-220" width="230" height="1540" fill="#060403" opacity="0.94" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): warm steam & cool fog drifting across front */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={940} speed={0.42} op={0.18} scaleY={0.88} tint="#9ab4d4" phase={700} />
        <SoftFog frame={frame} y={700} speed={-0.28} op={0.12} scaleY={0.8} tint="#c9b492" phase={140} />
      </ParallaxLayer>
    </>
  );
};

// 7. FOREST: Foggy back parking lot, pine trees, plateless parked trucks with open cab doors, tall aproned figure between pines raising one hand, diner windows glowing behind
const Forest25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getForestCam(frame, dur);
  const fl = warmPulse(frame, 15);
  const handLift = Math.sin(frame * 0.028) * 5;

  return (
    <>
      {/* FAR (0.15): deep night sky, stars, pale moon */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={215} n={78} xMin={-360} xMax={2280} yMin={-180} yMax={480} />
        <Moon x={1490} y={175} r={58} />
        <CloudBand frame={frame} speed={0.16} op={0.36} />
      </ParallaxLayer>

      {/* MID (0.45): tall pine forest wall + diner windows glowing warmly in fog behind/left */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <PineBand
          seed={551}
          baseY={785}
          hMin={340}
          hMax={610}
          color="#0a1626"
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        {/* Starlite Diner glowing amber windows visible behind through the fog on the left */}
        <g transform="translate(155 595)" opacity="0.88">
          <ellipse cx="220" cy="80" rx="280" ry="120" fill="url(#neonAmberGlow)" opacity={0.46 * fl} />
          <rect x="0" y="38" width="440" height="125" rx="6" fill="#2c3a4c" stroke="#101824" strokeWidth="4" />
          {[28, 132, 236, 336].map((wx) => (
            <rect key={wx} x={wx} y="58" width="84" height="58" rx="3" fill="#ffb84d" opacity={0.82 * fl} />
          ))}
          {/* faint silhouette watching from inside steamed window */}
          <ellipse cx="278" cy="86" rx="10" ry="14" fill="#18120c" opacity="0.65" />
        </g>
        <SoftFog frame={frame} y={715} speed={0.44} op={0.28} scaleY={0.98} tint="#89a3c4" phase={260} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): dense pines framing the back lot + tall aproned figure between pine trunks raising one hand */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <PineBand
          seed={552}
          baseY={865}
          hMin={300}
          hMax={530}
          color="#06101c"
          density={34}
          xMin={-460}
          xMax={920}
          bottomY={1380}
        />
        <PineBand
          seed={553}
          baseY={865}
          hMin={300}
          hMax={530}
          color="#06101c"
          density={34}
          xMin={1340}
          xMax={2380}
          bottomY={1380}
        />

        {/* Tall aproned figure standing motionless between the pine trunks, apron glowing faintly amber, raising one hand */}
        <g transform="translate(1155 680)">
          {/* faint amber glow emanating from apron in the fog */}
          <ellipse cx="0" cy="25" rx="115" ry="155" fill="url(#lampglow)" opacity={0.34 * fl} />
          {/* impossibly tall dark silhouette */}
          <path d="M-36 -110 Q 0 -132 36 -110 L48 165 H-48 Z" fill="#04080f" />
          {/* faintly amber-glowing apron */}
          <path d="M-26 -72 H26 L36 142 Q 0 150 -36 142 Z" fill="#ffb84d" opacity={0.32 * fl} />
          {/* featureless dark head */}
          <ellipse cx="0" cy="-148" rx="20" ry="28" fill="#03060c" />
          {/* one raised arm & open hand signaling order ready */}
          <g transform={`translate(0 ${handLift})`}>
            <path d="M30 -102 Q 66 -144 82 -196 L94 -190 Q 76 -132 38 -86 Z" fill="#04080f" />
            <ellipse cx="90" cy="-204" rx="10" ry="15" fill="#050a12" />
            <path d="M84 -198 Q 92 -214 96 -202" stroke="#ffb84d" strokeWidth="2.5" opacity={0.48 * fl} fill="none" />
          </g>
        </g>

        <SoftFog frame={frame} y={800} speed={-0.38} op={0.26} scaleY={1.0} tint="#9bb5d4" phase={960} />
      </ParallaxLayer>

      {/* MAIN (1.0): foggy back gravel lot, plateless parked semi-trucks with open cab doors, towering close pine trunks */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="-460" y="795" width="2840" height="620" fill="url(#gravelGrad)" />
        {/* faint amber spill from diner behind */}
        <ellipse cx="420" cy="875" rx="390" ry="62" fill="url(#lampglow)" opacity={0.22 * fl} />

        {/* Plateless parked trucks with open cab doors & frosted windshields */}
        <SemiTruck x={580} y={830} scale={1.12} mode="parked" frosted openDoor frame={frame} />
        <SemiTruck x={885} y={810} scale={0.96} mode="parked" frosted openDoor frame={frame} opacity={0.92} />
        <SemiTruck x={1520} y={835} scale={1.08} mode="parked" frosted openDoor frame={frame} opacity={0.94} />

        {/* towering close dark pine trunks framing the back parking lot */}
        {[145, 360, 1745].map((tx, i) => (
          <g key={tx}>
            <rect x={tx} y="-140" width={54 + (i % 2) * 16} height="1320" fill="#050b13" />
            <rect x={tx + 4} y="-140" width="7" height="1320" fill="#5e7fa6" opacity="0.18" />
          </g>
        ))}
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): drifting forest lot mist particles */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <MistParticles frame={frame} seed={559} count={48} windX={-2.8} driftY={0.5} opMax={0.3} />
      </ParallaxLayer>

      {/* FG (1.72): blurred dark foreground pine branches moving fastest */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundPineBranches frame={frame} variant="forest" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): dense forest fog rolling clearly across the lot & trees */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={890} speed={0.62} op={0.32} scaleY={1.14} tint="#8ea7c7" phase={620} />
        <SoftFog frame={frame} y={670} speed={-0.48} op={0.26} scaleY={1.0} tint="#a8c1df" phase={1420} />
      </ParallaxLayer>
    </>
  );
};

// 8. COUNTER: Climax at diner counter — plate of meatloaf steaming, customers turning heads in unison, chrome counter with no reflections, Pearl with coffee pot, wall clock 3:13, jukebox, fog at windows
const Counter25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCounterCam(frame, dur);
  const fl = warmPulse(frame, 17);
  // Smooth creeping minute hand settling onto 3:13 & synchronized customer head turn
  const clockMin = interpolate(frame, [0, dur * 0.45, dur * 0.6], [11.5, 12.8, 13], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const headTurn = interpolate(frame, [dur * 0.15, dur * 0.55], [0, -12], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <>
      {/* FAR (0.15): thick October fog pressing right against the diner windows */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <PineBand seed={561} baseY={520} hMin={160} hMax={300} color="#06101c" density={36} xMin={-360} xMax={2280} bottomY={740} />
        <SoftFog frame={frame} y={420} speed={0.55} op={0.44} scaleY={1.25} tint="#9db6d4" phase={200} />
      </ParallaxLayer>

      {/* MID (0.45): steamed diner back windows, stopped vintage jukebox, retro wall clock at 3:13 */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        {/* dark diner interior backdrop */}
        <rect x="-460" y="-260" width="2840" height="395" fill="#131822" />
        <rect x="-460" y="535" width="2840" height="860" fill="#17120d" />
        {/* foggy windows along left and right rear wall */}
        <rect x="60" y="135" width="520" height="385" fill="#9eb8d6" opacity="0.16" stroke="#4f637a" strokeWidth="10" />
        <rect x="1340" y="135" width="520" height="385" fill="#9eb8d6" opacity="0.16" stroke="#4f637a" strokeWidth="10" />
        <SoftFog frame={frame} y={400} speed={-0.36} op={0.28} scaleY={0.95} tint="#b2cae4" phase={880} />

        {/* central paneled back-bar wall housing the 3:13 wall clock */}
        <rect x="580" y="120" width="760" height="430" fill="#1b1510" stroke="#5c6e85" strokeWidth="6" />
        <WallClock x={960} y={248} r={82} hour={3} minute={clockMin} />
        <text
          x="960"
          y="372"
          textAnchor="middle"
          fontFamily="monospace"
          fontWeight="bold"
          fontSize="20"
          letterSpacing="4"
          fill="#ffcf75"
          opacity={0.85 * fl}
        >
          03:13
        </text>

        {/* Jukebox stopped mid-song on far right (dimmed) */}
        <Jukebox x={1725} y={595} scale={1.18} frame={frame} dim />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): Diner back counter, coffee urns, pie dome & Pearl behind counter holding third-refill coffee pot */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        {/* stainless back bar & coffee urns */}
        <rect x="440" y="540" width="1040" height="240" fill="#202833" stroke="#5b6f86" strokeWidth="4" />
        <rect x="530" y="455" width="76" height="86" rx="8" fill="url(#chromeHorizGrad)" />
        <rect x="620" y="470" width="64" height="70" rx="6" fill="url(#chromeHorizGrad)" />
        {/* glass pie dome */}
        <path d="M1260 540 A 52 46 0 0 1 1364 540 Z" fill="#cde0f2" opacity="0.22" stroke="#8ea3ba" strokeWidth="2.5" />
        <rect x="1252" y="538" width="120" height="10" fill="#8ea3ba" />

        {/* Waitress Pearl behind the counter holding the coffee pot */}
        <WaitressSilhouette
          x={965}
          y={585}
          scale={1.52}
          holdPot
          showTag
          frame={frame}
        />

        {/* overhead warm amber pendant lamps casting tense climax light */}
        {[480, 960, 1440].map((lx) => (
          <g key={`cl${lx}`}>
            <line x1={lx} y1="-160" x2={lx} y2="180" stroke="#18202c" strokeWidth="5" />
            <circle cx={lx} cy="215" r="195" fill="url(#lampglow)" opacity={0.38 * fl} />
            <circle cx={lx} cy="205" r="24" fill="#ffda8e" opacity={0.9 * fl} />
          </g>
        ))}
      </ParallaxLayer>

      {/* MAIN (1.0): Long gleaming chrome counter (NO customer reflections!), customers turning heads in unison, steaming plate of meatloaf & third coffee refill */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* Six faceless customers turning their heads in perfect unison toward Ray's plate on the left */}
        {[
          { x: 1120, y: 675, sc: 1.15 },
          { x: 1275, y: 682, sc: 1.18 },
          { x: 1435, y: 688, sc: 1.2 },
          { x: 1595, y: 695, sc: 1.22 },
          { x: 255, y: 690, sc: 1.18 },
        ].map((c, idx) => (
          <CustomerSilhouette
            key={`cust${idx}`}
            x={c.x}
            y={c.y}
            scale={c.sc}
            headShift={idx === 4 ? -headTurn : headTurn}
            rimColor="#ffb84d"
          />
        ))}

        {/* Ray Delgado hunched forward over his meatloaf plate on left-center */}
        <g transform="translate(530 692)">
          <path d="M-62 -20 Q 0 -46 62 -16 L70 110 H-70 Z" fill="#070c15" />
          <ellipse cx="14" cy="-58" rx="28" ry="33" fill="#04070d" />
          <path d="M-12 -52 Q 20 -30 48 -42" stroke="#ffb84d" strokeWidth="2.4" opacity={0.3 * fl} fill="none" />
        </g>

        {/* Long gleaming CHROME DINER COUNTER — reflects amber lamps & plates, ZERO reflections of the customers */}
        <rect x="-120" y="758" width="2160" height="58" fill="url(#chromeGrad)" stroke="#151e2b" strokeWidth="4" />
        <rect x="-120" y="816" width="2160" height="290" fill="#18202c" />
        {/* chrome horizontal trim bars on lower counter front */}
        <rect x="-120" y="836" width="2160" height="12" fill="#8499b0" opacity="0.65" />
        <rect x="-120" y="870" width="2160" height="8" fill="#5e728a" opacity="0.55" />
        {/* empty chrome mirror sheen (strictly lamp light only — no human figures reflected) */}
        <ellipse cx="480" cy="786" rx="180" ry="12" fill="#ffcf75" opacity={0.28 * fl} />
        <ellipse cx="960" cy="786" rx="210" ry="12" fill="#ffcf75" opacity={0.3 * fl} />
        <ellipse cx="1440" cy="786" rx="180" ry="12" fill="#ffcf75" opacity={0.24 * fl} />

        {/* Red vinyl swivel counter stools */}
        {[310, 560, 810, 1140, 1390, 1640].map((sx) => (
          <g key={`st${sx}`} transform={`translate(${sx} 910)`}>
            <rect x="-10" y="18" width="20" height="155" fill="url(#chromeHorizGrad)" />
            <ellipse cx="0" cy="8" rx="64" ry="20" fill="url(#boothRedGrad)" stroke="#1c0808" strokeWidth="4" />
            <ellipse cx="0" cy="2" rx="56" ry="11" fill="#8f2422" opacity="0.55" />
          </g>
        ))}

        {/* Center-left focal prop: steaming plate of meatloaf (burnt edges, heavy pepper) + third refill coffee cup */}
        <g transform="translate(690 756)">
          <ellipse cx="0" cy="6" rx="92" ry="18" fill="#090d14" opacity="0.55" />
          <ellipse cx="0" cy="0" rx="88" ry="18" fill="#ede6d6" stroke="#786e5e" strokeWidth="3" />
          {/* thick slice of Sunday meatloaf with seared dark edges & heavy pepper */}
          <path d="M-54 -4 Q -46 -34 0 -36 Q 46 -34 54 -4 Q 0 10 -54 -4 Z" fill="#522618" stroke="#240e07" strokeWidth="4" />
          <path d="M-44 -14 Q 0 -28 44 -14" stroke="#1c0a04" strokeWidth="5" fill="none" opacity="0.85" />
          {/* heavy black pepper specks */}
          {[-28, -14, -4, 8, 20, 32, -18, 4, 24].map((px, k) => (
            <circle key={k} cx={px} cy={-10 - (k % 3) * 6} r="2.1" fill="#120906" />
          ))}
          {/* rich rising meatloaf steam */}
          <SteamWisp x={-16} y={-34} frame={frame} scale={1.1} op={0.44} phase={1.5} />
          <SteamWisp x={18} y={-32} frame={frame} scale={0.95} op={0.38} phase={3.8} />

          {/* Third refill coffee cup steaming right beside the meatloaf */}
          <g transform="translate(132 -6)">
            <ellipse cx="0" cy="10" rx="34" ry="8" fill="#d8d0be" />
            <path d="M-20 -26 H20 L16 8 H-16 Z" fill="#f0e9da" stroke="#73695a" strokeWidth="2" />
            <path d="M18 -18 Q 32 -10 16 0" stroke="#f0e9da" strokeWidth="5" fill="none" />
            <ellipse cx="0" cy="-26" rx="19" ry="5" fill="#140b06" />
            <SteamWisp x={0} y={-30} frame={frame} scale={0.62} op={0.36} phase={5.1} />
          </g>
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): rising haze & dim dust motes */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <MistParticles frame={frame} seed={569} count={32} windX={0.6} driftY={-0.7} opMax={0.22} tint="#f2ddb4" />
      </ParallaxLayer>

      {/* FG (1.72): blurred overhead diner soffit & side frames */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <rect x="-360" y="-220" width="2640" height="145" fill="#06080d" opacity="0.92" />
        <rect x="-360" y="-220" width="140" height="1540" fill="#06080d" opacity="0.92" />
        <rect x="1950" y="-220" width="210" height="1540" fill="#06080d" opacity="0.92" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): cold outside fog seeping visibly across front of scene */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={855} speed={0.58} op={0.24} scaleY={1.1} tint="#94aecf" phase={820} />
        <SoftFog frame={frame} y={620} speed={-0.52} op={0.18} scaleY={0.96} tint="#acc5e3" phase={260} />
      </ParallaxLayer>
    </>
  );
};

// 9. RIDGE: Gray dawn highway, truck driving away, mile markers repeating 313 then normal, amber diner glow shrinking in rear-view mirror, pine ridge, fog thinning
const Ridge25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getRidgeCam(frame, dur);
  const fl = warmPulse(frame, 13);
  // Amber diner glow shrinking smoothly in the rear-view mirror as Walter drives away
  const glowScale = interpolate(frame, [0, dur], [1.0, 0.28], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fogThinOp = interpolate(frame, [0, dur], [0.32, 0.14], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <>
      {/* FAR (0.15): gray dawn sky brightening over pine country, fading stars, pale dawn clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide fill="url(#dawnSky25d)" />
        <Stars seed={217} n={34} xMin={-360} xMax={2280} yMin={-180} yMax={300} />
        {/* pale gray-gold dawn glow breaking above the distant ridge */}
        <ellipse cx="960" cy="610" rx="1120" ry="260" fill="#7c91a8" opacity="0.28" filter="url(#fogBlur25d)" />
        <CloudBand frame={frame} speed={0.2} op={0.34} tint="#394d66" />
      </ParallaxLayer>

      {/* MID (0.45): long pine ridge silhouetted against gray dawn sky */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 725 L120 555 L580 635 L1020 525 L1460 630 L1920 545 L2380 665 V1380 H-460 Z"
          fill="#152336"
        />
        <PineBand
          seed={571}
          baseY={690}
          hMin={110}
          hMax={220}
          color="#0e1a2b"
          density={46}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={670} speed={0.36} op={fogThinOp} scaleY={0.96} tint="#9cb4cc" phase={420} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): closer pine ridge flanks along the gray dawn highway */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <PineBand
          seed={572}
          baseY={755}
          hMin={170}
          hMax={320}
          color="#091321"
          density={40}
          xMin={-460}
          xMax={720}
          bottomY={1380}
        />
        <PineBand
          seed={573}
          baseY={755}
          hMin={170}
          hMax={320}
          color="#091321"
          density={40}
          xMin={1240}
          xMax={2380}
          bottomY={1380}
        />
      </ParallaxLayer>

      {/* MAIN (1.0): Gray dawn highway, semi-truck driving away, repeating 313 mile markers then normal 314, rear-view mirror with shrinking amber diner glow */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="-460" y="745" width="2840" height="660" fill="#111d2d" />
        {/* receding gray dawn asphalt highway */}
        <polygon points="875,745 1045,745 1740,1380 200,1380" fill="#182434" />
        <line x1="880" y1="748" x2="260" y2="1380" stroke="#7c93ad" strokeWidth="5" opacity="0.48" />
        <line x1="1040" y1="748" x2="1680" y2="1380" stroke="#7c93ad" strokeWidth="5" opacity="0.48" />
        {[0, 1, 2, 3, 4, 5].map((k) => {
          const t = k / 5;
          const y1 = 762 + t * 440;
          const y2 = y1 + 18 + t * 38;
          return (
            <line
              key={`rd${k}`}
              x1="960"
              y1={y1}
              x2="960"
              y2={y2}
              stroke="#d9b468"
              strokeWidth={3 + t * 6}
              opacity={0.35 + t * 0.45}
            />
          );
        })}

        {/* Highway mile markers: repeating 313, 313, 313, then normal 314 ahead in clearing dawn */}
        {[
          { x: 1525, y: 905, s: 1.05, num: "313" },
          { x: 1320, y: 830, s: 0.78, num: "313" },
          { x: 1185, y: 785, s: 0.56, num: "313" },
          { x: 1096, y: 752, s: 0.38, num: "314" },
        ].map((m, idx) => (
          <g key={`rm${idx}`} transform={`translate(${m.x} ${m.y}) scale(${m.s})`}>
            <rect x="-5" y="0" width="10" height="145" fill="#354659" />
            <rect
              x="-34"
              y="-56"
              width="68"
              height="86"
              rx="4"
              fill="#1a4e3a"
              stroke="#d0ddd4"
              strokeWidth="3"
            />
            <text x="0" y="-30" textAnchor="middle" fontFamily="monospace" fontSize="14" fill="#e6f0e9">
              MILE
            </text>
            <text
              x="0"
              y="10"
              textAnchor="middle"
              fontFamily="monospace"
              fontWeight="bold"
              fontSize="28"
              fill={m.num === "314" ? "#e6f5ec" : "#f2e5c4"}
            >
              {m.num}
            </text>
          </g>
        ))}

        {/* Walter's semi-truck driving steadily away toward the gray dawn horizon */}
        <SemiTruck x={932} y={765} scale={0.62} mode="rear" frame={frame} />

        {/* Truck chrome rear-view mirror framing the road behind & shrinking amber Starlite glow */}
        <g transform="translate(310 280)">
          {/* chrome mounting bracket */}
          <path d="M-210 -40 L-120 -40 L-120 190 L-210 190" stroke="#4f6278" strokeWidth="14" fill="none" />
          {/* mirror housing */}
          <rect x="-126" y="-82" width="212" height="314" rx="22" fill="#18222e" stroke="#7d92aa" strokeWidth="8" />
          {/* mirror glass showing foggy pines & receding highway behind */}
          <rect x="-110" y="-66" width="180" height="282" rx="14" fill="#0d1828" />
          <polygon points="-110,108 70,108 70,216 -110,216" fill="#142234" />
          <polygon points="-32,108 -6,108 32,216 -74,216" fill="#0b131f" />
          {/* pine silhouettes in mirror */}
          <polygon points="-110,110 -78,44 -46,110" fill="#07101c" />
          <polygon points="10,110 42,38 70,110" fill="#07101c" />
          {/* amber diner glow shrinking in the rear-view mirror */}
          <g transform={`translate(-20 96) scale(${glowScale})`}>
            <circle cx="0" cy="0" r="68" fill="url(#neonAmberGlow)" opacity={0.85 * fl} />
            <rect x="-16" y="-8" width="32" height="14" rx="2" fill="#ffb84d" opacity={0.92 * fl} />
          </g>
          {/* subtle mirror glass sheen */}
          <line x1="-92" y1="-48" x2="48" y2="-48" stroke="#c8dcf0" strokeWidth="3" opacity="0.22" />
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): thinning morning mist motes */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <MistParticles frame={frame} seed={579} count={34} windX={-3.2} driftY={0.35} opMax={fogThinOp} />
      </ParallaxLayer>

      {/* FG (1.72): blurred dark pine boughs framing edges */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundPineBranches frame={frame} variant="ridge" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): thinning gray dawn fog clearing across the highway */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={825} speed={-0.78} op={fogThinOp} scaleY={1.1} tint="#a8bed6" phase={520} />
        <SoftFog frame={frame} y={625} speed={-0.96} op={fogThinOp * 0.8} scaleY={0.95} tint="#bed0e4" phase={1240} />
      </ParallaxLayer>
    </>
  );
};

// 10. LANTERN: Close-up amber neon sign / brass lantern + coffee cup steam, exact-change coins (dollar, dime, three pennies), paper receipt, morning fog
const Lantern25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getLanternCam(frame, dur);
  const swing = Math.sin(frame * 0.02) * 2.2;
  const fl = warmPulse(frame, 18);

  return (
    <>
      {/* FAR (0.15): pale early morning fog sky over pine country */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide fill="url(#dawnSky25d)" />
        <Stars seed={218} n={26} xMin={-360} xMax={2280} yMin={-180} yMax={340} />
      </ParallaxLayer>

      {/* MID (0.45): foggy morning pines & soft close-up amber STARLITE neon glow behind window mist */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <PineBand
          seed={581}
          baseY={840}
          hMin={240}
          hMax={480}
          color="#0a1626"
          density={40}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        {/* Close-up soft amber STARLITE neon sign glowing through morning fog */}
        <g transform="translate(1325 320)" opacity="0.82">
          <ellipse cx="0" cy="0" rx="340" ry="135" fill="url(#neonAmberGlow)" opacity={0.56 * fl} />
          <rect x="-255" y="-66" width="510" height="128" rx="16" fill="#17120e" stroke="#ffb84d" strokeWidth="6" />
          <text
            x="0"
            y="22"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontWeight="bold"
            fontSize="68"
            letterSpacing="12"
            fill="#ffcf75"
            opacity={0.92 * fl}
          >
            STARLITE
          </text>
        </g>
        <SoftFog frame={frame} y={760} speed={0.34} op={0.28} scaleY={1.0} tint="#9db5cf" phase={300} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): Warm diner counter surface catching amber lantern & neon reflection */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <rect x="-460" y="750" width="2840" height="650" fill="#19130d" />
        <rect x="-460" y="750" width="2840" height="24" fill="url(#chromeGrad)" />
        <ellipse cx="960" cy="885" rx="680" ry="110" fill="url(#lampglow)" opacity={0.28 * fl} />
      </ParallaxLayer>

      {/* MAIN (1.0): Close-up brass lantern overhead, steaming ceramic coffee cup, exact-change payment (dollar bill, dime, three pennies) & warm paper receipt */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* overhead dark eave beam & hook holding large swaying brass lantern */}
        <rect x="-460" y="-120" width="2840" height="150" fill="#120d08" />
        <path d="M560 30 V165 Q 560 198 545 208" stroke="#0d1118" strokeWidth="11" fill="none" strokeLinecap="round" />
        <g transform={`translate(560 385) rotate(${swing} 0 -180)`}>
          <Lantern x={0} y={0} s={1.95} frame={frame} brass />
        </g>

        {/* Close-up steaming ceramic diner coffee cup on saucer */}
        <g transform="translate(650 855)">
          <ellipse cx="0" cy="48" rx="125" ry="26" fill="#090705" opacity="0.55" />
          <ellipse cx="0" cy="42" rx="118" ry="24" fill="#d8d0be" stroke="#756a5a" strokeWidth="3" />
          <path d="M-74 -66 H74 L60 34 H-60 Z" fill="#efe8d9" stroke="#756a5a" strokeWidth="3.5" />
          <path d="M70 -44 Q 112 -22 64 10" stroke="#efe8d9" strokeWidth="14" fill="none" strokeLinecap="round" />
          <ellipse cx="0" cy="-66" rx="72" ry="16" fill="#1a1009" stroke="#d8d0be" strokeWidth="4" />
          <ellipse cx="-18" cy="-66" rx="34" ry="6" fill="#ffcf75" opacity={0.24 * fl} />
          <SteamWisp x={-18} y={-76} frame={frame} scale={1.35} op={0.42} phase={2.2} />
          <SteamWisp x={22} y={-74} frame={frame} scale={1.15} op={0.34} phase={4.6} />
        </g>

        {/* Exact change laid beside cup: folded dollar bill ($1), silver dime (10c), and three copper pennies */}
        <g transform="translate(970 865)">
          {/* folded dollar bill */}
          <g transform="rotate(-7)">
            <rect x="-86" y="-42" width="190" height="92" rx="4" fill="#090705" opacity="0.45" transform="translate(6 8)" />
            <rect x="-86" y="-42" width="190" height="92" rx="4" fill="url(#dollarGrad)" stroke="#33402e" strokeWidth="3" />
            <rect x="-74" y="-32" width="166" height="72" fill="none" stroke="#c8d6bd" strokeWidth="2" opacity="0.65" />
            <ellipse cx="9" cy="4" rx="28" ry="24" fill="#51634a" stroke="#c8d6bd" strokeWidth="1.8" />
            <text x="9" y="12" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="26" fill="#dfe8d5">
              $1
            </text>
            <text x="-62" y="-12" fontFamily="Georgia, serif" fontWeight="bold" fontSize="14" fill="#dfe8d5">
              1
            </text>
            <text x="80" y="30" textAnchor="end" fontFamily="Georgia, serif" fontWeight="bold" fontSize="14" fill="#dfe8d5">
              1
            </text>
          </g>

          {/* silver dime (10 cents) */}
          <g transform="translate(128 -10)">
            <ellipse cx="3" cy="5" rx="24" ry="15" fill="#080604" opacity="0.5" />
            <ellipse cx="0" cy="0" rx="24" ry="15" fill="url(#silverCoinGrad)" stroke="#eef4fa" strokeWidth="1.8" />
            <text x="0" y="4" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="11" fill="#2a3542">
              10c
            </text>
          </g>

          {/* three copper pennies (3 cents -> total $1.13 exact change) */}
          {[
            { cx: 112, cy: 36 },
            { cx: 162, cy: 26 },
            { cx: 146, cy: 62 },
          ].map((cn, idx) => (
            <g key={`pen${idx}`} transform={`translate(${cn.cx} ${cn.cy})`}>
              <ellipse cx="3" cy="5" rx="26" ry="16" fill="#080604" opacity="0.52" />
              <ellipse cx="0" cy="0" rx="26" ry="16" fill="url(#copperCoinGrad)" stroke="#e6a667" strokeWidth="1.8" />
              <ellipse cx="0" cy="0" rx="20" ry="11" fill="none" stroke="#f0c38e" strokeWidth="1" opacity="0.5" />
              <text x="0" y="4" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="10.5" fill="#f5dbb5">
                1c
              </text>
            </g>
          ))}
        </g>

        {/* Warm paper diner receipt with faded blue ink fourth line */}
        <g transform="translate(1310 645) rotate(6)">
          <rect x="8" y="10" width="236" height="328" fill="#080604" opacity="0.5" />
          <path
            d="M0 0 H236 V318 L220 328 L204 318 L188 328 L172 318 L156 328 L140 318 L124 328 L108 318 L92 328 L76 318 L60 328 L44 318 L28 328 L12 318 L0 328 Z"
            fill="#f2e9d4"
            stroke="#7d6e56"
            strokeWidth="2.5"
          />
          <text x="118" y="40" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="18" fill="#241c14">
            STARLITE DINER
          </text>
          <text x="118" y="64" textAnchor="middle" fontFamily="monospace" fontSize="14" fill="#4f4030">
            MILE 313   03:13 AM
          </text>
          <line x1="20" y1="80" x2="216" y2="80" stroke="#7d6d55" strokeWidth="2" strokeDasharray="5 4" />
          <text x="22" y="114" fontFamily="monospace" fontSize="15" fill="#2b2219">
            1 COFFEE
          </text>
          <text x="214" y="114" textAnchor="end" fontFamily="monospace" fontSize="15" fill="#2b2219">
            0.35
          </text>
          <text x="22" y="144" fontFamily="monospace" fontSize="15" fill="#2b2219">
            1 CHERRY PIE
          </text>
          <text x="214" y="144" textAnchor="end" fontFamily="monospace" fontSize="15" fill="#2b2219">
            0.78
          </text>
          <line x1="20" y1="166" x2="216" y2="166" stroke="#7d6d55" strokeWidth="2" />
          <text x="22" y="198" fontFamily="monospace" fontWeight="bold" fontSize="18" fill="#241c14">
            TOTAL
          </text>
          <text x="214" y="198" textAnchor="end" fontFamily="monospace" fontWeight="bold" fontSize="18" fill="#241c14">
            $1.13
          </text>
          <text x="118" y="232" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="14" fill="#8c2320">
            PAID IN FULL
          </text>
          {/* faded blue ink fourth line */}
          <text x="118" y="270" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="13.5" fill="#2e4c78">
            Third refill refused.
          </text>
          <text x="118" y="292" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="13.5" fill="#2e4c78">
            See you next October.
          </text>
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): soft morning mist motes catching amber glow */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <MistParticles frame={frame} seed={589} count={36} windX={-1.2} driftY={-0.4} opMax={0.26} tint="#f2dfb8" />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground pine needles framing outer edges */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundPineBranches frame={frame} variant="lantern" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): quiet morning fog drifting across the foreground */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={840} speed={0.44} op={0.24} scaleY={1.08} tint="#9db3cc" phase={320} />
        <SoftFog frame={frame} y={620} speed={-0.34} op={0.18} scaleY={0.9} tint="#b2c6de" phase={1120} />
      </ParallaxLayer>
    </>
  );
};

// ---------- scene router ----------
const SceneVisual: React.FC<{ kind: string; frame: number; dur: number }> = ({
  kind,
  frame,
  dur,
}) => {
  const renderScene = () => {
    switch (kind) {
      case "casewall":
        return <Casewall25D frame={frame} dur={dur} />;
      case "highway":
        return <Highway25D frame={frame} dur={dur} />;
      case "diner":
        return <Diner25D frame={frame} dur={dur} />;
      case "parking":
        return <Parking25D frame={frame} dur={dur} />;
      case "interior":
        return <Interior25D frame={frame} dur={dur} />;
      case "door":
        return <Door25D frame={frame} dur={dur} />;
      case "forest":
        return <Forest25D frame={frame} dur={dur} />;
      case "counter":
        return <Counter25D frame={frame} dur={dur} />;
      case "ridge":
        return <Ridge25D frame={frame} dur={dur} />;
      case "lantern":
        return <Lantern25D frame={frame} dur={dur} />;
      default:
        return <Forest25D frame={frame} dur={dur} />;
    }
  };

  return (
    <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <Defs />
      {renderScene()}
    </svg>
  );
};

// ---------- captions ----------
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

// ---------- main ----------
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
          <SceneInner kind={s.kind} dur={s.dur} overlap={i > 0 ? 18 : 0} />
        </Sequence>
      ))}
      {/* opening channel title overlay (first ~5.5s: visible 12-170, fade out by 200) */}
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
            src={staticFile("simulasi-diner.webp")}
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
      {/* vignette */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(0,0,0,0.5) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

const SceneInner: React.FC<{ kind: string; dur: number; overlap: number }> = ({
  kind,
  dur,
  overlap,
}) => {
  const frame = useCurrentFrame();
  const op =
    overlap > 0
      ? interpolate(frame, [0, overlap], [0, 1], { extrapolateRight: "clamp" })
      : 1;
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <SceneVisual kind={kind} frame={frame} dur={dur} />
    </AbsoluteFill>
  );
};
