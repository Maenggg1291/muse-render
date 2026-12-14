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

// Smooth, subtle sine-based lantern warmth (no high-frequency flicker)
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
    <linearGradient id="waterDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0d1d32" />
      <stop offset="35%" stopColor="#081322" />
      <stop offset="100%" stopColor="#03070e" />
    </linearGradient>
    <linearGradient id="churchClapboard" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#465363" />
      <stop offset="28%" stopColor="#7a8896" />
      <stop offset="56%" stopColor="#9aa7b4" />
      <stop offset="84%" stopColor="#5e6c7c" />
      <stop offset="100%" stopColor="#323d4b" />
    </linearGradient>
    <linearGradient id="churchRoof" x1="0" y1="0" x2="1" y2="0.2">
      <stop offset="0%" stopColor="#0d1520" />
      <stop offset="50%" stopColor="#263648" />
      <stop offset="100%" stopColor="#0a1018" />
    </linearGradient>
    <linearGradient id="bronzeBell" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#12100d" />
      <stop offset="30%" stopColor="#3c3324" />
      <stop offset="58%" stopColor="#584932" />
      <stop offset="82%" stopColor="#262016" />
      <stop offset="100%" stopColor="#0d0b09" />
    </linearGradient>
    <radialGradient id="moonglow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e9e7da" stopOpacity="0.5" />
      <stop offset="100%" stopColor="#e9e7da" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="lampglow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffcf7d" stopOpacity="0.85" />
      <stop offset="60%" stopColor="#ffb84d" stopOpacity="0.26" />
      <stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="deskGlow25d" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffca72" stopOpacity="0.62" />
      <stop offset="45%" stopColor="#ffb84d" stopOpacity="0.24" />
      <stop offset="100%" stopColor="#ff8c26" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="windowReflect" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.65" />
      <stop offset="55%" stopColor="#ffb84d" stopOpacity="0.18" />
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
  </defs>
);

const SkyWide: React.FC = () => (
  <rect x="-420" y="-260" width="2760" height="1600" fill="url(#skyWide25d)" />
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

const Moon: React.FC<{ x?: number; y?: number; r?: number }> = ({
  x = 1560,
  y = 190,
  r = 74,
}) => (
  <g>
    <circle cx={x} cy={y} r={r * 3.1} fill="url(#moonglow)" />
    <circle cx={x} cy={y} r={r} fill="#e9e7da" />
    <circle cx={x - r * 0.28} cy={y - r * 0.18} r={r * 0.16} fill="#cfccc0" opacity="0.6" />
    <circle cx={x + r * 0.3} cy={y + r * 0.34} r={r * 0.11} fill="#cfccc0" opacity="0.5" />
  </g>
);

const CloudBand: React.FC<{ frame: number; speed?: number; op?: number }> = ({
  frame,
  speed = 0.14,
  op = 0.34,
}) => {
  const cloudDrift = (frame * speed) % 2800;
  return (
    <g filter="url(#cloudBlur25d)" opacity={op}>
      {[-2800, 0, 2800].map((off) => (
        <g key={off} transform={`translate(${cloudDrift + off} 0)`}>
          <ellipse cx="320" cy="210" rx="390" ry="44" fill="#1a2e4d" />
          <ellipse cx="1080" cy="145" rx="460" ry="52" fill="#1e3456" />
          <ellipse cx="1820" cy="250" rx="410" ry="42" fill="#172844" />
          <ellipse cx="2460" cy="175" rx="360" ry="40" fill="#1b3050" />
        </g>
      ))}
    </g>
  );
};

// Jagged pine treeline band
const PineBand: React.FC<{
  seed: number;
  baseY: number;
  hMin: number;
  hMax: number;
  color: string;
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
    const w = h * (0.3 + rnd() * 0.12);
    trees.push({ x, h, w });
    x += w * (0.55 + rnd() * 0.5) * (46 / density);
  }
  return (
    <g fill={color}>
      {trees.map((t, i) => (
        <g key={i}>
          <polygon
            points={`${t.x},${baseY} ${t.x + t.w / 2},${baseY - t.h} ${t.x + t.w},${baseY}`}
          />
          <polygon
            points={`${t.x - t.w * 0.12},${baseY - t.h * 0.34} ${t.x + t.w / 2},${baseY - t.h * 0.78} ${t.x + t.w * 1.12},${baseY - t.h * 0.34}`}
            opacity="0.9"
          />
          <rect
            x={t.x + t.w / 2 - 3}
            y={baseY - t.h * 0.12}
            width="6"
            height={t.h * 0.14}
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

// Lakeside reeds and cattails with gentle sine breeze sway
const ReedBand: React.FC<{
  seed: number;
  baseY: number;
  hMin: number;
  hMax: number;
  color: string;
  bladeColor?: string;
  count?: number;
  xMin?: number;
  xMax?: number;
  frame: number;
  swayAmp?: number;
  bottomY?: number;
}> = ({
  seed,
  baseY,
  hMin,
  hMax,
  color,
  bladeColor,
  count = 48,
  xMin = -420,
  xMax = 2340,
  frame,
  swayAmp = 6,
  bottomY = 1420,
}) => {
  const rnd = mulberry32(seed);
  const reeds = Array.from({ length: count }, () => ({
    x: xMin + rnd() * (xMax - xMin),
    h: hMin + rnd() * (hMax - hMin),
    lean: (rnd() - 0.5) * 34,
    w: 3.2 + rnd() * 3.6,
    ph: rnd() * Math.PI * 2,
    dir: rnd() > 0.5 ? 1 : -1,
    hasCattail: rnd() > 0.42,
  }));
  const bCol = bladeColor ?? color;
  return (
    <g>
      {reeds.map((r, i) => {
        const sway = Math.sin(frame * 0.017 + r.ph) * swayAmp;
        const topX = r.x + r.lean + sway;
        const topY = baseY - r.h;
        const midX = r.x + (r.lean + sway) * 0.48;
        const midY = baseY - r.h * 0.52;
        const headX = r.x + (r.lean + sway) * 0.84;
        const headY = baseY - r.h * 0.84;
        return (
          <g key={i}>
            <path
              d={`M${r.x} ${baseY + 20} Q ${midX} ${midY} ${topX} ${topY}`}
              stroke={color}
              strokeWidth={r.w}
              fill="none"
              strokeLinecap="round"
            />
            {/* narrow arching reed blades */}
            <path
              d={`M${r.x + r.dir * 4} ${baseY + 8} Q ${midX + r.dir * 26} ${midY + 12} ${midX + r.dir * 66} ${midY + 62}`}
              stroke={bCol}
              strokeWidth={r.w * 0.78}
              fill="none"
              strokeLinecap="round"
            />
            <path
              d={`M${r.x - r.dir * 3} ${baseY + 10} Q ${midX - r.dir * 22} ${midY - 8} ${midX - r.dir * 54} ${midY + 38}`}
              stroke={bCol}
              strokeWidth={r.w * 0.65}
              fill="none"
              strokeLinecap="round"
            />
            {/* dark cattail head near reed tip */}
            {r.hasCattail && (
              <line
                x1={headX}
                y1={headY + 14}
                x2={headX + (topX - headX) * 0.45}
                y2={headY - 14}
                stroke={color}
                strokeWidth={r.w * 2.5}
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
      <rect
        x={xMin - 40}
        y={baseY - 4}
        width={xMax - xMin + 80}
        height={Math.max(0, bottomY - baseY + 20)}
        fill={color}
      />
    </g>
  );
};

// Moonlit glassy reservoir water surface with smooth drifting ripples
const WaterSurface: React.FC<{
  yTop: number;
  height?: number;
  moonX?: number;
  frame: number;
  seed?: number;
}> = ({ yTop, height = 740, moonX = 960, frame, seed = 701 }) => {
  const rnd = mulberry32(seed);
  const ripples = Array.from({ length: 34 }, (_, i) => {
    const t = i / 33;
    return {
      y: yTop + 12 + t * t * Math.min(480, height - 28),
      x: -360 + rnd() * 2640,
      w: 55 + t * 180 + rnd() * 90,
      ph: rnd() * Math.PI * 2,
      op: 0.08 + rnd() * 0.14,
    };
  });
  return (
    <g>
      <rect x="-480" y={yTop} width="2880" height={height} fill="url(#waterDark)" />
      {/* pale moonlight column shimmering down the dark lake */}
      {Array.from({ length: 16 }, (_, i) => {
        const t = i / 15;
        const ry = yTop + 14 + t * t * 390;
        const rw = 26 + t * 145 + Math.sin(frame * 0.025 + i * 0.9) * 14;
        const rx = moonX + Math.sin(frame * 0.018 + i * 1.3) * (8 + t * 12);
        return (
          <ellipse
            key={`m${i}`}
            cx={rx}
            cy={ry}
            rx={rw}
            ry={2.2 + t * 2.8}
            fill="#c9d7e8"
            opacity={0.18 - t * 0.1}
          />
        );
      })}
      {/* subtle ambient lake ripples */}
      {ripples.map((rp, i) => {
        const dx = Math.sin(frame * 0.02 + rp.ph) * 16;
        return (
          <line
            key={`r${i}`}
            x1={rp.x + dx}
            y1={rp.y}
            x2={rp.x + rp.w + dx}
            y2={rp.y}
            stroke="#5a7699"
            strokeWidth="1.8"
            opacity={rp.op}
          />
        );
      })}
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

const Lantern: React.FC<{ x: number; y: number; s?: number; frame: number }> = ({
  x,
  y,
  s = 1,
  frame,
}) => {
  const fl = warmPulse(frame, 7);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="30" r="155" fill="url(#lampglow)" opacity={0.82 * fl} />
      <path d="M-26 -58 Q 0 -92 26 -58" stroke="#05070a" strokeWidth="9" fill="none" />
      <rect x="-34" y="-60" width="68" height="12" rx="5" fill="#05070a" />
      <rect x="-40" y="-48" width="80" height="118" rx="10" fill="#0a0e14" />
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
      <rect x="-44" y="70" width="88" height="12" rx="5" fill="#05070a" />
    </g>
  );
};

// Blurred foreground lakeside reeds & branches framing outer edges (moves fastest in FG layer)
const ForegroundReedFraming: React.FC<{
  frame: number;
  variant?: "church" | "lakeshore" | "dock" | "belltower" | "floodedstreet";
}> = ({ frame, variant = "church" }) => {
  const swayL = Math.sin(frame * 0.017) * 14;
  const swayR = Math.sin(frame * 0.019 + 1.3) * 14;
  const leftCols =
    variant === "lakeshore" ? [-110, 12, 118, 210] : [-100, 26, 126];
  const rightCols =
    variant === "lakeshore" ? [1715, 1815, 1920, 2040] : [1795, 1900, 2020];

  if (variant === "belltower") {
    return (
      <g>
        {/* dark foreground wooden belfry corner posts & overhead crossbeam */}
        <path d="M-360 -220 H145 L110 1380 H-360 Z" fill="#030406" opacity="0.95" />
        <path d="M2320 -220 H1775 L1810 1380 H2320 Z" fill="#030406" opacity="0.95" />
        <polygon points="-320,-220 2280,-220 2280,22 1620,68 300,68 -320,22" fill="#030406" opacity="0.92" />
      </g>
    );
  }

  return (
    <g>
      {/* Left blurred tall lakeside reeds & cattails */}
      {leftCols.map((cx, idx) => {
        const sw = swayL * (0.7 + idx * 0.2);
        const topY = variant === "floodedstreet" ? 260 + idx * 80 : 120 + idx * 70;
        return (
          <g key={`l${idx}`}>
            <path
              d={`M${cx} 1380 Q ${cx + 26 + sw * 0.5} 760 ${cx + 58 + sw} ${topY}`}
              stroke="#030508"
              strokeWidth={22 - idx * 3}
              fill="none"
              strokeLinecap="round"
            />
            {/* blurred cattail tip */}
            <line
              x1={cx + 50 + sw * 0.85}
              y1={topY + 125}
              x2={cx + 56 + sw * 0.95}
              y2={topY + 30}
              stroke="#020407"
              strokeWidth={34 - idx * 4}
              strokeLinecap="round"
            />
            <path
              d={`M${cx + 18 + sw * 0.4} ${540 + idx * 70} Q ${cx + 145 + sw} ${470 + idx * 55} ${cx + 245 + sw * 1.15} ${640 + idx * 65}`}
              stroke="#030508"
              strokeWidth="18"
              fill="none"
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Right blurred tall lakeside reeds & cattails */}
      {rightCols.map((cx, idx) => {
        const sw = swayR * (0.7 + idx * 0.2);
        const topY = variant === "floodedstreet" ? 280 + idx * 80 : 135 + idx * 65;
        return (
          <g key={`r${idx}`}>
            <path
              d={`M${cx} 1380 Q ${cx - 24 + sw * 0.5} 750 ${cx - 56 + sw} ${topY}`}
              stroke="#030508"
              strokeWidth={22 - idx * 3}
              fill="none"
              strokeLinecap="round"
            />
            <line
              x1={cx - 48 + sw * 0.85}
              y1={topY + 120}
              x2={cx - 54 + sw * 0.95}
              y2={topY + 28}
              stroke="#020407"
              strokeWidth={32 - idx * 4}
              strokeLinecap="round"
            />
            <path
              d={`M${cx - 18 + sw * 0.4} ${520 + idx * 75} Q ${cx - 145 + sw} ${455 + idx * 60} ${cx - 245 + sw * 1.1} ${625 + idx * 68}`}
              stroke="#030508"
              strokeWidth="18"
              fill="none"
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Lower blurred dark bank / reed fringe */}
      <path
        d={`M-340 1280 Q 120 ${1045 + swayL * 0.4} 460 1225 Q 960 1165 1480 1230 Q 1820 ${1035 + swayR * 0.4} 2260 1280 V1460 H-340 Z`}
        fill="#020406"
        opacity="0.88"
      />
    </g>
  );
};

// Reusable half-submerged white wooden church & steeple silhouette rising from foggy reservoir water
const DistantSteepleSilhouette: React.FC<{
  x: number;
  y: number;
  scale?: number;
  wallColor?: string;
  roofColor?: string;
  glowWindows?: boolean;
  reflectWater?: boolean;
  frame?: number;
}> = ({
  x,
  y,
  scale = 1,
  wallColor = "#3c4b5d",
  roofColor = "#131e2c",
  glowWindows = true,
  reflectWater = true,
  frame = 0,
}) => {
  const fl = warmPulse(frame, 12);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* half-submerged nave body */}
      <rect x="-86" y="-82" width="172" height="82" fill={wallColor} />
      {/* pitched chapel roof */}
      <polygon points="-98,-78 0,-138 98,-78" fill={roofColor} />
      {/* square belfry base & open bell arch */}
      <rect x="-30" y="-216" width="60" height="94" fill={wallColor} />
      <path d="M-16 -142 V-186 A16 16 0 0 1 16 -186 V-142 Z" fill="#070e17" />
      {/* dark visible bell inside belfry arch */}
      <path d="M-9 -160 L-5 -180 L5 -180 L9 -160 Z" fill="#1e1912" />
      {/* tall pointed spire */}
      <polygon points="-36,-214 0,-340 36,-214" fill={roofColor} />
      {/* slightly tilted iron cross on spire */}
      <g transform="translate(0 -340) rotate(-4)">
        <rect x="-2.2" y="-36" width="4.4" height="38" fill="#1c2735" />
        <rect x="-12" y="-26" width="24" height="4" fill="#1c2735" />
      </g>
      {/* glowing arched windows */}
      {glowWindows && (
        <>
          {[-46, 0, 46].map((wx, idx) => (
            <g key={idx}>
              <circle
                cx={wx}
                cy="-44"
                r="38"
                fill="url(#lampglow)"
                opacity={0.42 * fl}
              />
              <path
                d={`M${wx - 9} -20 V-52 A9 9 0 0 1 ${wx + 9} -52 V-20 Z`}
                fill="#ffb84d"
                opacity={0.86 * fl}
              />
            </g>
          ))}
        </>
      )}
      {/* waterline shadow & golden shimmer reflections */}
      <rect x="-105" y="-3" width="210" height="6" fill="#040a12" opacity="0.82" />
      {reflectWater && glowWindows && (
        <g opacity={0.45 * fl}>
          {[-46, 0, 46].map((wx, idx) => (
            <rect
              key={idx}
              x={wx - 10}
              y="4"
              width="20"
              height="110"
              fill="url(#windowReflect)"
            />
          ))}
        </g>
      )}
    </g>
  );
};

// ---------- 2.5D proportional camera rigs (differing per kind) ----------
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

const getChurchCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.52;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Pan left-to-right while tilting slightly upward along the drowned white steeple
  const b1 = makeCam(frame, 0, mid + half, -86, 30, 26, -14, 1.0, 1.08);
  const b2 = makeCam(frame, mid - half, d, 30, 62, -14, -36, 1.08, 1.15);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getLakeshoreCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.48;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Pan right-to-left gliding over the foggy reeds and moonlit reservoir
  const b1 = makeCam(frame, 0, mid + half, 82, -16, 12, -2, 1.0, 1.09);
  const b2 = makeCam(frame, mid - half, d, -16, -68, -2, -12, 1.09, 1.18);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getDockCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Gentle sweeping drift left-to-right advancing along the wooden boat dock
  const b1 = makeCam(frame, 0, mid + half, -96, 18, -8, 6, 1.02, 1.08);
  const b2 = makeCam(frame, mid - half, d, 18, 84, 6, -6, 1.08, 1.16);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getBelltowerCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(38, d * 0.1);
  const half = bw * 0.5;
  // Steep upward tilt along the taut bell rope toward the dark bronze bell in the belfry
  const b1 = makeCam(frame, 0, mid + half, 18, -10, 56, -12, 1.0, 1.08);
  const b2 = makeCam(frame, mid - half, d, -10, -24, -12, -58, 1.08, 1.17);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getFloodedStreetCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Slow eerie skiff push forward down the drowned main street toward the glowing steeple
  const b1 = makeCam(frame, 0, mid + half, -48, 8, 14, 2, 1.0, 1.1);
  const b2 = makeCam(frame, mid - half, d, 8, 42, 2, -16, 1.1, 1.2);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

// ---------- 2.5D parallax scenes ----------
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
    { x: 300, y: 300, rot: -4, label: "ALDERWICK 1963", kind: "church" },
    { x: 720, y: 280, rot: 3, label: "STONEWEIR LAKE", kind: "lakeshore" },
    { x: 1140, y: 310, rot: -2, label: "BELFRY ROPE", kind: "belltower" },
    { x: 520, y: 600, rot: 2, label: "FLOODED STREET", kind: "floodedstreet" },
    { x: 980, y: 590, rot: -3, label: "EAST BOAT DOCK", kind: "dock" },
  ] as const;

  return (
    <>
      {/* FAR (0.15): deep archive room backdrop */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <rect x="-460" y="-280" width="2840" height="1640" fill="#0f0c09" />
        <ellipse cx="1650" cy="180" rx="680" ry="380" fill="#14243f" opacity="0.16" />
      </ParallaxLayer>

      {/* MID (0.45): overscanned dark wood wall planks + background haze */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <rect x="-460" y="-280" width="2840" height="1640" fill="#171310" />
        {[-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <rect key={i} x="-460" y={140 + i * 160} width="2840" height="5" fill="#0e0b08" />
        ))}
        <rect x="-140" y="-280" width="46" height="1640" fill="#110d0a" />
        <rect x="2010" y="-280" width="46" height="1640" fill="#110d0a" />
        <SoftFog frame={frame} y={560} speed={0.2} op={0.07} scaleY={1.1} tint="#8b8378" phase={200} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): wall mounting rail + cast board shadow */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <rect x="-420" y="64" width="2760" height="16" fill="#0d0906" opacity="0.85" />
        <rect x="-420" y="968" width="2760" height="22" fill="#0c0805" opacity="0.9" />
        <rect x="198" y="108" width="1560" height="860" fill="#070504" opacity="0.62" />
      </ParallaxLayer>

      {/* MAIN (1.0): Ep8 drowned-town case board, header, polaroids, red string, pushpins, warning stamp */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="180" y="90" width="1560" height="860" fill="#241b12" stroke="#4a3820" strokeWidth="8" />
        <rect x="196" y="106" width="1528" height="828" fill="none" stroke="#322518" strokeWidth="2" opacity="0.7" />
        <text
          x="960"
          y="175"
          textAnchor="middle"
          fontFamily="Georgia,serif"
          fontSize="54"
          letterSpacing="10"
          fill="#e8dcc0"
        >
          DROWNED 1963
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
          CASE FILE - CHURCH BELL
        </text>

        {polaroids.map((p, i) => (
          <g key={i} transform={`rotate(${p.rot} ${p.x + 150} ${p.y + 130})`}>
            <rect x={p.x + 8} y={p.y + 10} width="300" height="300" fill="#0c0805" opacity="0.45" />
            <rect x={p.x} y={p.y} width="300" height="300" fill="#efe9da" />
            <rect x={p.x + 22} y={p.y + 22} width="256" height="210" fill="#0c1522" />
            {p.kind === "church" && (
              <>
                <circle cx={p.x + 226} cy={p.y + 62} r="17" fill="#dfd9c6" opacity="0.78" />
                {/* drowned white church & steeple */}
                <rect x={p.x + 88} y={p.y + 144} width="124" height="46" fill="#778596" />
                <polygon
                  points={`${p.x + 80},${p.y + 146} ${p.x + 150},${p.y + 114} ${p.x + 220},${p.y + 146}`}
                  fill="#1c2a3a"
                />
                <rect x={p.x + 132} y={p.y + 82} width="36" height="58" fill="#8d9bab" />
                <path
                  d={`M${p.x + 142} ${p.y + 122} V${p.y + 98} A8 8 0 0 1 ${p.x + 158} ${p.y + 98} V${p.y + 122} Z`}
                  fill="#070e17"
                />
                <polygon
                  points={`${p.x + 128},${p.y + 84} ${p.x + 150},${p.y + 42} ${p.x + 172},${p.y + 84}`}
                  fill="#1a2636"
                />
                <line x1={p.x + 150} y1={p.y + 28} x2={p.x + 150} y2={p.y + 44} stroke="#cfd7df" strokeWidth="2.5" />
                <line x1={p.x + 143} y1={p.y + 34} x2={p.x + 157} y2={p.y + 34} stroke="#cfd7df" strokeWidth="2.2" />
                {/* warm arched church windows */}
                {[114, 150, 186].map((wx) => (
                  <rect
                    key={wx}
                    x={p.x + wx - 5}
                    y={p.y + 158}
                    width="10"
                    height="22"
                    rx="4"
                    fill="#ffb84d"
                    opacity={0.85 * warmPulse(frame, i + 2)}
                  />
                ))}
                {/* dark reservoir water line */}
                <rect x={p.x + 22} y={p.y + 188} width="256" height="44" fill="#07111e" />
                <rect x={p.x + 108} y={p.y + 194} width="84" height="24" fill="#ffb84d" opacity="0.22" />
              </>
            )}
            {p.kind === "lakeshore" && (
              <>
                <circle cx={p.x + 76} cy={p.y + 66} r="16" fill="#dfd9c6" opacity="0.74" />
                {/* distant pine treeline & steeple across lake */}
                <path
                  d={`M${p.x + 22} ${p.y + 156} L${p.x + 56} ${p.y + 128} L${p.x + 92} ${p.y + 148} L${p.x + 132} ${p.y + 122} L${p.x + 206} ${p.y + 138} L${p.x + 278} ${p.y + 126} V${p.y + 162} H${p.x + 22} Z`}
                  fill="#0a1624"
                />
                <polygon
                  points={`${p.x + 174},${p.y + 122} ${p.x + 184},${p.y + 82} ${p.x + 194},${p.y + 122}`}
                  fill="#607082"
                />
                <rect x={p.x + 168} y={p.y + 122} width="32" height="36" fill="#516071" />
                <rect x={p.x + 22} y={p.y + 156} width="256" height="76" fill="#071220" />
                <ellipse cx={p.x + 76} cy={p.y + 184} rx="22" ry="4" fill="#d2dceb" opacity="0.34" />
                {/* reeds in foreground */}
                {[0, 1, 2, 3, 4, 5, 6].map((s) => (
                  <path
                    key={s}
                    d={`M${p.x + 30 + s * 36} ${p.y + 232} Q ${p.x + 38 + s * 36} ${p.y + 182} ${p.x + 28 + s * 36} ${p.y + 148}`}
                    stroke="#04080c"
                    strokeWidth="4.5"
                    fill="none"
                  />
                ))}
              </>
            )}
            {p.kind === "belltower" && (
              <>
                {/* arched belfry silhouette & bronze bell + hanging rope */}
                <rect x={p.x + 22} y={p.y + 22} width="256" height="210" fill="#0a121d" />
                <path
                  d={`M${p.x + 72} ${p.y + 232} V${p.y + 104} A78 78 0 0 1 ${p.x + 228} ${p.y + 104} V${p.y + 232} Z`}
                  fill="#152438"
                />
                <rect x={p.x + 86} y={p.y + 68} width="128" height="12" fill="#18120c" />
                <path
                  d={`M${p.x + 126} ${p.y + 82} L${p.x + 174} ${p.y + 82} L${p.x + 190} ${p.y + 158} L${p.x + 110} ${p.y + 158} Z`}
                  fill="#3b3123"
                  stroke="#0b0907"
                  strokeWidth="3"
                />
                <circle cx={p.x + 150} cy={p.y + 160} r="8" fill="#1b1610" />
                {/* taut hemp rope */}
                <line x1={p.x + 108} y1={p.y + 78} x2={p.x + 108} y2={p.y + 232} stroke="#a6906c" strokeWidth="4" />
              </>
            )}
            {p.kind === "floodedstreet" && (
              <>
                <rect x={p.x + 22} y={p.y + 158} width="256" height="74" fill="#071220" />
                {/* submerged left & right roof gables */}
                <polygon
                  points={`${p.x + 26},${p.y + 162} ${p.x + 76},${p.y + 112} ${p.x + 116},${p.y + 162}`}
                  fill="#192534"
                />
                <polygon
                  points={`${p.x + 186},${p.y + 162} ${p.x + 228},${p.y + 116} ${p.x + 274},${p.y + 162}`}
                  fill="#192534"
                />
                {/* iron streetlamp top */}
                <path
                  d={`M${p.x + 68} ${p.y + 186} V${p.y + 132} Q ${p.x + 68} ${p.y + 118} ${p.x + 82} ${p.y + 122}`}
                  stroke="#0a1118"
                  strokeWidth="4"
                  fill="none"
                />
                {/* distant glowing church down the drowned street */}
                <polygon
                  points={`${p.x + 138},${p.y + 110} ${p.x + 150},${p.y + 62} ${p.x + 162},${p.y + 110}`}
                  fill="#677789"
                />
                <rect x={p.x + 128} y={p.y + 110} width="44" height="48" fill="#526274" />
                <rect
                  x={p.x + 144}
                  y={p.y + 124}
                  width="12"
                  height="26"
                  rx="4"
                  fill="#ffb84d"
                  opacity={0.86 * warmPulse(frame, i + 4)}
                />
                <rect x={p.x + 142} y={p.y + 162} width="16" height="58" fill="#ffb84d" opacity="0.28" />
              </>
            )}
            {p.kind === "dock" && (
              <>
                <rect x={p.x + 22} y={p.y + 138} width="256" height="94" fill="#071220" />
                {/* wooden dock planks */}
                <polygon
                  points={`${p.x + 92},${p.y + 148} ${p.x + 154},${p.y + 148} ${p.x + 190},${p.y + 232} ${p.x + 48},${p.y + 232}`}
                  fill="#24190f"
                />
                {/* moored rowboat */}
                <path
                  d={`M${p.x + 178} ${p.y + 176} Q ${p.x + 224} ${p.y + 194} ${p.x + 258} ${p.y + 174} L${p.x + 244} ${p.y + 198} L${p.x + 190} ${p.y + 198} Z`}
                  fill="#18120c"
                />
                {/* hanging dock lantern glow */}
                <rect x={p.x + 86} y={p.y + 84} width="9" height="98" fill="#18110b" />
                <circle
                  cx={p.x + 106}
                  cy={p.y + 116}
                  r="42"
                  fill="url(#lampglow)"
                  opacity={0.82 * warmPulse(frame, i + 5)}
                />
                <rect x={p.x + 100} y={p.y + 104} width="12" height="22" rx="3" fill="#ffb84d" />
              </>
            )}
            <text
              x={p.x + 150}
              y={p.y + 272}
              textAnchor="middle"
              fontFamily="monospace"
              fontSize="18"
              letterSpacing="2"
              fill="#5d4d34"
            >
              {p.label}
            </text>
          </g>
        ))}

        <path
          d="M454 436 L874 426 L1294 456 L1134 726 L674 736 Z"
          fill="none"
          stroke="#120604"
          strokeWidth="6"
          opacity="0.35"
        />
        <path
          d="M450 430 L870 420 L1290 450 L1130 720 L670 730 Z"
          fill="none"
          stroke="#c62f2f"
          strokeWidth="5"
          opacity="0.85"
        />
        {[
          [450, 430],
          [870, 420],
          [1290, 450],
          [1130, 720],
          [670, 730],
        ].map((q, i) => (
          <g key={i}>
            <circle cx={q[0] + 2} cy={q[1] + 3} r="13" fill="#0e0604" opacity="0.45" />
            <circle cx={q[0]} cy={q[1]} r="13" fill="#c62f2f" />
            <circle cx={q[0] - 3} cy={q[1] - 3} r="3.5" fill="#f08080" opacity="0.55" />
          </g>
        ))}

        {/* Two-line red rubber stamp: well within board margins, zero text overflow */}
        <g transform="rotate(-7 1460 822)">
          <rect
            x="1235"
            y="766"
            width="450"
            height="112"
            fill="none"
            stroke="#c62f2f"
            strokeWidth="7"
          />
          <text
            x="1460"
            y="814"
            textAnchor="middle"
            fontFamily="monospace"
            fontWeight="bold"
            fontSize="32"
            letterSpacing="4"
            fill="#c62f2f"
          >
            DO NOT COUNT
          </text>
          <text
            x="1460"
            y="856"
            textAnchor="middle"
            fontFamily="monospace"
            fontWeight="bold"
            fontSize="32"
            letterSpacing="4"
            fill="#c62f2f"
          >
            TO THIRTEEN
          </text>
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): lantern on lower-left desk ledge + floating dust motes */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <rect x="-340" y="906" width="760" height="380" fill="#0d0906" />
        <rect x="-340" y="906" width="760" height="6" fill="#23180e" opacity="0.8" />
        <Lantern x={240} y={820} s={1.15} frame={frame} />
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
        <SoftFog frame={frame} y={660} speed={0.52} op={0.14} scaleY={1.05} tint="#96a4b8" phase={140} />
        <SoftFog frame={frame} y={330} speed={-0.34} op={0.09} scaleY={0.85} tint="#a89e92" phase={920} />
      </ParallaxLayer>
    </>
  );
};

// Half-submerged white wooden church with tall steeple, arched belfry with visible bell, cross on spire, glowing arched windows, water & fog
const Church25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getChurchCam(frame, dur);
  const fl = warmPulse(frame, 5);

  return (
    <>
      {/* FAR (0.15): night sky, stars, pale moon, drifting clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={101} n={88} xMin={-360} xMax={2280} yMin={-180} yMax={540} />
        <Moon x={1540} y={175} r={68} />
        <CloudBand frame={frame} speed={0.14} op={0.34} />
      </ParallaxLayer>

      {/* MID (0.45): distant valley hills + tall pine treeline + reservoir fog */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 725 Q 140 555 620 655 Q 1120 715 1640 620 T 2380 715 V1380 H-460 Z"
          fill="#0b1523"
        />
        <PineBand
          seed={301}
          baseY={755}
          hMin={155}
          hMax={290}
          color="#08121d"
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={735} speed={0.22} op={0.2} scaleY={0.95} tint="#7e94b3" phase={260} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): dark distant shoreline pines + misty lake water behind church */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <PineBand
          seed={302}
          baseY={785}
          hMin={120}
          hMax={240}
          color="#060f16"
          density={38}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <WaterSurface yTop={768} height={660} moonX={1510} frame={frame} seed={711} />
        <SoftFog frame={frame} y={765} speed={-0.3} op={0.24} scaleY={0.98} tint="#8ea4c2" phase={1040} />
      </ParallaxLayer>

      {/* MAIN (1.0): half-submerged white clapboard Alderwick Parish Church with tall steeple, belfry bell, cross & glowing windows */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* glassy dark foreground water & reflections */}
        <WaterSurface yTop={812} height={620} moonX={1480} frame={frame} seed={712} />

        {/* Alderwick Parish Church centered in the foggy basin */}
        <g transform="translate(650 76)">
          {/* dark cast water shadow below half-submerged foundation */}
          <ellipse cx="320" cy="746" rx="345" ry="26" fill="#03070e" opacity="0.82" />

          {/* main white clapboard nave body (half-submerged at y=740) */}
          <rect
            x="40"
            y="490"
            width="560"
            height="252"
            fill="url(#churchClapboard)"
            stroke="#1b2634"
            strokeWidth="4"
          />
          {/* horizontal clapboard wood siding lines */}
          {Array.from({ length: 13 }, (_, i) => {
            const cy = 508 + i * 18;
            return (
              <line
                key={i}
                x1="42"
                y1={cy}
                x2="598"
                y2={cy}
                stroke="#2e3b4a"
                strokeWidth="1.8"
                opacity="0.58"
              />
            );
          })}
          {/* damp dark-green reservoir algae/waterline stain along lower boards */}
          <rect x="40" y="698" width="560" height="44" fill="#0d1e22" opacity="0.72" />

          {/* pitched cedar-shingle nave roof & front gable */}
          <polygon
            points="6,500 320,336 634,500 612,516 28,516"
            fill="url(#churchRoof)"
            stroke="#090f17"
            strokeWidth="4"
          />
          <polygon
            points="44,496 320,356 596,496"
            fill="url(#churchClapboard)"
            stroke="#1e2a38"
            strokeWidth="3"
          />
          {/* round gable attic rose window */}
          <circle cx="320" cy="442" r="24" fill="#ffb84d" opacity={0.42 * fl} stroke="#1a2431" strokeWidth="5" />
          <line x1="320" y1="418" x2="320" y2="466" stroke="#1a2431" strokeWidth="4" />
          <line x1="296" y1="442" x2="344" y2="442" stroke="#1a2431" strokeWidth="4" />

          {/* tall square wooden steeple base */}
          <rect
            x="232"
            y="292"
            width="176"
            height="112"
            fill="url(#churchClapboard)"
            stroke="#192432"
            strokeWidth="4"
          />
          {[0, 1, 2, 3, 4].map((r) => (
            <line
              key={r}
              x1="234"
              y1={312 + r * 18}
              x2="406"
              y2={312 + r * 18}
              stroke="#2e3b4a"
              strokeWidth="1.6"
              opacity="0.55"
            />
          ))}
          {/* steeple cornice ledge */}
          <rect x="218" y="286" width="204" height="14" rx="2" fill="#324152" stroke="#0c131c" strokeWidth="3" />

          {/* open arched belfry tier */}
          <rect
            x="244"
            y="168"
            width="152"
            height="118"
            fill="url(#churchClapboard)"
            stroke="#182230"
            strokeWidth="4"
          />
          {/* dark arched belfry opening */}
          <path
            d="M276 286 V218 A44 44 0 0 1 364 218 V286 Z"
            fill="#060c15"
            stroke="#1b2635"
            strokeWidth="5"
          />
          {/* timber yoke beam & clearly visible suspended bronze church bell */}
          <rect x="274" y="196" width="92" height="10" fill="#21180f" />
          <path
            d="M300 206 L340 206 L354 264 Q 320 272 286 264 Z"
            fill="url(#bronzeBell)"
            stroke="#0a0907"
            strokeWidth="3"
          />
          <circle cx="320" cy="268" r="7" fill="#18130d" />
          {/* belfry upper cornice */}
          <rect x="228" y="156" width="184" height="15" rx="2" fill="#2f3e50" stroke="#0b121b" strokeWidth="3" />

          {/* tall slender wooden spire */}
          <polygon
            points="242,158 320,-34 398,158"
            fill="url(#churchRoof)"
            stroke="#090f17"
            strokeWidth="4"
          />
          <line x1="320" y1="-32" x2="320" y2="158" stroke="#42556b" strokeWidth="2.5" opacity="0.4" />

          {/* crooked iron cross crowning the spire */}
          <g transform="translate(320 -34) rotate(-5)">
            <rect x="-4" y="-58" width="8" height="62" fill="#131b25" stroke="#47596e" strokeWidth="1.2" />
            <rect x="-22" y="-42" width="44" height="7" fill="#131b25" stroke="#47596e" strokeWidth="1.2" />
          </g>

          {/* three tall glowing arched nave windows (warm amber, dark mullions, subtle silhouettes) */}
          {[148, 320, 492].map((wx, idx) => (
            <g key={idx}>
              <circle
                cx={wx}
                cy="622"
                r="118"
                fill="url(#lampglow)"
                opacity={0.44 * fl}
              />
              {/* arched window frame */}
              <path
                d={`M${wx - 36} 696 V584 A36 36 0 0 1 ${wx + 36} 584 V696 Z`}
                fill="#141e2a"
                stroke="#0a1018"
                strokeWidth="4"
              />
              {/* glowing golden glass */}
              <path
                d={`M${wx - 28} 688 V586 A28 28 0 0 1 ${wx + 28} 586 V688 Z`}
                fill="#ffb84d"
                opacity={0.82 * fl}
              />
              {/* faint motionless figure silhouette behind glass */}
              <ellipse cx={wx} cy="640" rx="11" ry="15" fill="#2a190a" opacity="0.42" />
              <path
                d={`M${wx - 18} 688 Q ${wx} 652 ${wx + 18} 688 Z`}
                fill="#2a190a"
                opacity="0.46"
              />
              {/* window crossbars */}
              <line x1={wx} y1="558" x2={wx} y2="688" stroke="#18212b" strokeWidth="4" />
              <line x1={wx - 28} y1="612" x2={wx + 28} y2="612" stroke="#18212b" strokeWidth="4" />
              <line x1={wx - 28} y1="652" x2={wx + 28} y2="652" stroke="#18212b" strokeWidth="4" />
              {/* shimmering reflection of glowing window in black reservoir water */}
              <rect
                x={wx - 32}
                y="748"
                width="64"
                height="215"
                fill="url(#windowReflect)"
                opacity={0.62 * fl}
              />
            </g>
          ))}
        </g>

        {/* weathered timber mooring post emerging from water on left with warm amber lantern */}
        <g transform="translate(470 742)">
          <rect x="-14" y="18" width="28" height="220" fill="#18120c" stroke="#090604" strokeWidth="3" />
          <ellipse cx="0" cy="112" rx="46" ry="8" fill="#050b13" opacity="0.7" />
          <circle cx="0" cy="2" r="175" fill="url(#lampglow)" opacity={0.44 * fl} />
          <Lantern x={0} y={-4} s={0.56} frame={frame} />
        </g>

        {/* shoreline reed clusters flanking the submerged church edges */}
        <ReedBand
          seed={304}
          baseY={955}
          hMin={145}
          hMax={265}
          color="#060d12"
          bladeColor="#0a161c"
          count={36}
          xMin={-460}
          xMax={540}
          frame={frame}
          swayAmp={4.5}
          bottomY={1400}
        />
        <ReedBand
          seed={305}
          baseY={960}
          hMin={150}
          hMax={275}
          color="#060d12"
          bladeColor="#0a161c"
          count={34}
          xMin={1420}
          xMax={2380}
          frame={frame}
          swayAmp={4.5}
          bottomY={1400}
        />
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): close dark reed clusters along bottom corners */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <ReedBand
          seed={306}
          baseY={1165}
          hMin={165}
          hMax={305}
          color="#04090c"
          bladeColor="#071117"
          count={26}
          xMin={-480}
          xMax={2400}
          frame={frame}
          swayAmp={7}
          bottomY={1460}
        />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground lakeside reeds moving fastest */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundReedFraming frame={frame} variant="church" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): layered fog bands drifting clearly IN FRONT of the half-submerged church */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={850} speed={0.58} op={0.3} scaleY={1.15} tint="#89a1c1" phase={860} />
        <SoftFog frame={frame} y={690} speed={0.74} op={0.25} scaleY={1.02} tint="#a6bddc" phase={320} />
        <SoftFog frame={frame} y={420} speed={-0.44} op={0.18} scaleY={0.88} tint="#93accb" phase={1540} />
      </ParallaxLayer>
    </>
  );
};

// Foggy moonlit lakeshore with swaying reeds, dark pine forest, glassy water reflections, and distant church steeple
const Lakeshore25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getLakeshoreCam(frame, dur);
  const fl = warmPulse(frame, 11);

  return (
    <>
      {/* FAR (0.15): night sky, stars, pale moon, clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={102} n={84} xMin={-360} xMax={2280} yMin={-160} yMax={520} />
        <Moon x={430} y={180} r={66} />
        <CloudBand frame={frame} speed={0.12} op={0.34} />
      </ParallaxLayer>

      {/* MID (0.45): pine ridge + distant half-submerged church steeple rising from misty reservoir */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 665 Q 240 520 820 620 Q 1420 670 2380 565 V1380 H-460 Z"
          fill="#0a1422"
        />
        <PineBand
          seed={321}
          baseY={675}
          hMin={145}
          hMax={275}
          color="#08121d"
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <DistantSteepleSilhouette
          x={1115}
          y={688}
          scale={0.76}
          wallColor="#5c6c7f"
          roofColor="#172332"
          glowWindows
          reflectWater
          frame={frame}
        />
        <SoftFog frame={frame} y={675} speed={0.25} op={0.26} scaleY={1.0} tint="#89a1c1" phase={420} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): moonlit glassy reservoir surface with ripples & low drifting lake mist */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <WaterSurface yTop={682} height={740} moonX={460} frame={frame} seed={721} />
        {/* golden glow reflection column reaching across the dark basin from the distant steeple */}
        <rect
          x="1068"
          y="692"
          width="94"
          height="260"
          fill="url(#windowReflect)"
          opacity={0.44 * fl}
        />
        <SoftFog frame={frame} y={735} speed={-0.32} op={0.27} scaleY={0.96} tint="#9bb3d1" phase={1180} />
      </ParallaxLayer>

      {/* MAIN (1.0): muddy exposed drawdown bank, swaying lakeshore reeds, timber survey post with hanging brass lantern */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* dark exposed shoreline bank curving across lower frame */}
        <path
          d="M-460 880 Q 120 845 580 915 Q 980 978 1480 925 Q 1920 865 2380 895 V1420 H-460 Z"
          fill="#090f13"
        />
        <path
          d="M-460 910 Q 140 878 600 946 Q 990 1004 1490 950 Q 1940 898 2380 922 V1420 H-460 Z"
          fill="#0c1216"
        />

        {/* left reed & cattail clusters */}
        <ReedBand
          seed={323}
          baseY={945}
          hMin={225}
          hMax={420}
          color="#081116"
          bladeColor="#101f26"
          count={38}
          xMin={-420}
          xMax={690}
          frame={frame}
          swayAmp={6.5}
          bottomY={1400}
        />
        {/* right reed & cattail clusters */}
        <ReedBand
          seed={324}
          baseY={955}
          hMin={230}
          hMax={435}
          color="#081116"
          bladeColor="#101f26"
          count={38}
          xMin={1280}
          xMax={2360}
          frame={frame}
          swayAmp={6.5}
          bottomY={1400}
        />

        {/* weathered timber shoreline depth-marker post with hanging amber lantern */}
        <g transform="translate(650 640)">
          <rect x="-14" y="0" width="28" height="340" fill="#1b140d" stroke="#0c0805" strokeWidth="3" />
          {/* subtle drawdown depth ticks on post */}
          {[80, 120, 160, 200, 240].map((ty) => (
            <rect key={ty} x="-12" y={ty} width="12" height="3" fill="#8b7f6c" opacity="0.55" />
          ))}
          <path d="M12 42 L68 42 L68 62" stroke="#101318" strokeWidth="6" fill="none" />
          <circle cx="68" cy="110" r="210" fill="url(#lampglow)" opacity={0.48 * fl} />
          <Lantern x={68} y={102} s={0.65} frame={frame} />
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): close overhanging dark shoreline reeds */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <ReedBand
          seed={325}
          baseY={1160}
          hMin={280}
          hMax={510}
          color="#04090c"
          bladeColor="#081218"
          count={16}
          xMin={-440}
          xMax={440}
          frame={frame}
          swayAmp={9}
          bottomY={1460}
        />
        <ReedBand
          seed={326}
          baseY={1165}
          hMin={280}
          hMax={510}
          color="#04090c"
          bladeColor="#081218"
          count={16}
          xMin={1480}
          xMax={2360}
          frame={frame}
          swayAmp={9}
          bottomY={1460}
        />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground reeds sweeping fastest */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundReedFraming frame={frame} variant="lakeshore" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): layered fog bands drifting clearly IN FRONT of the water and reeds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={840} speed={0.62} op={0.29} scaleY={1.18} tint="#89a1c1" phase={740} />
        <SoftFog frame={frame} y={670} speed={0.76} op={0.27} scaleY={1.04} tint="#a8c0df" phase={220} />
        <SoftFog frame={frame} y={540} speed={-0.46} op={0.18} scaleY={0.86} tint="#93accb" phase={1460} />
      </ParallaxLayer>
    </>
  );
};

// Weathered wooden boat dock with moored rowboat/skiff, hanging brass lantern, foggy moonlit lake & distant steeple
const Dock25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getDockCam(frame, dur);
  const fl = warmPulse(frame, 8);
  const boatBob = Math.sin(frame * 0.025) * 5;
  const boatTilt = Math.sin(frame * 0.02 + 0.8) * 1.1;

  return (
    <>
      {/* FAR (0.15): night sky, stars, moon, drifting clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={103} n={85} xMin={-360} xMax={2280} yMin={-160} yMax={520} />
        <Moon x={1590} y={175} r={66} />
        <CloudBand frame={frame} speed={0.15} op={0.35} />
      </ParallaxLayer>

      {/* MID (0.45): pine ridge + distant half-submerged church steeple across the foggy basin */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 660 Q 160 520 640 605 Q 1160 665 1660 580 T 2380 655 V1380 H-460 Z"
          fill="#0b1523"
        />
        <PineBand
          seed={331}
          baseY={670}
          hMin={145}
          hMax={270}
          color="#08121d"
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <DistantSteepleSilhouette
          x={1085}
          y={678}
          scale={0.72}
          wallColor="#5a6a7d"
          roofColor="#152130"
          glowWindows
          reflectWater
          frame={frame}
        />
        <SoftFog frame={frame} y={670} speed={0.24} op={0.24} scaleY={0.95} tint="#849bb9" phase={360} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): moonlit glassy reservoir surface & separating mist */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <WaterSurface yTop={670} height={760} moonX={1540} frame={frame} seed={731} />
        <rect
          x="1042"
          y="682"
          width="86"
          height="245"
          fill="url(#windowReflect)"
          opacity={0.42 * fl}
        />
        <SoftFog frame={frame} y={740} speed={-0.3} op={0.23} scaleY={0.96} tint="#8ea4c2" phase={1120} />
      </ParallaxLayer>

      {/* MAIN (1.0): weathered timber boat dock extending into the water, hanging dock lantern, moored wooden skiff */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* cast dock shadow onto dark water */}
        <polygon points="730,725 1030,725 1290,1360 360,1360" fill="#03060b" opacity="0.65" />

        {/* dock support pilings driven into water */}
        {[
          { x: 755, y: 698, w: 18, h: 120 },
          { x: 965, y: 698, w: 18, h: 120 },
          { x: 670, y: 760, w: 24, h: 195 },
          { x: 1020, y: 760, w: 24, h: 195 },
          { x: 540, y: 865, w: 30, h: 280 },
          { x: 1098, y: 865, w: 30, h: 280 },
        ].map((p, idx) => (
          <g key={idx}>
            <rect x={p.x} y={p.y} width={p.w} height={p.h} fill="#140e09" stroke="#080503" strokeWidth="2" />
            <ellipse cx={p.x + p.w / 2} cy={p.y + p.h - 24} rx={p.w * 1.6} ry="5" fill="#46607d" opacity="0.22" />
          </g>
        ))}

        {/* perspective wooden dock deck */}
        <polygon
          points="755,722 978,722 1185,1340 420,1340"
          fill="#22170e"
          stroke="#0d0905"
          strokeWidth="4"
        />
        {/* individual perspective timber planks across dock */}
        {Array.from({ length: 16 }, (_, i) => {
          const t = (i / 15) ** 1.35;
          const py = 728 + t * 590;
          const xL = 752 - t * 324;
          const xR = 980 + t * 202;
          return (
            <line
              key={i}
              x1={xL}
              y1={py}
              x2={xR}
              y2={py}
              stroke="#0c0805"
              strokeWidth={2.2 + t * 3.5}
              opacity="0.86"
            />
          );
        })}

        {/* warm lantern glow pool spilled onto wet dock boards */}
        <ellipse cx="760" cy="860" rx="220" ry="72" fill="url(#lampglow)" opacity={0.36 * fl} />

        {/* tall outer dock piling post with iron arm & glowing brass lantern */}
        <g transform="translate(658 518)">
          <rect x="-18" y="0" width="36" height="420" fill="#1c130c" stroke="#0a0704" strokeWidth="4" />
          {/* coiled mooring rope around post */}
          <rect x="-21" y="295" width="42" height="10" rx="4" fill="#6f5c41" />
          <rect x="-21" y="309" width="42" height="10" rx="4" fill="#635139" />
          <path d="M16 48 L88 48 L88 70" stroke="#0e1116" strokeWidth="7" fill="none" />
          <circle cx="88" cy="126" r="220" fill="url(#lampglow)" opacity={0.52 * fl} />
          <Lantern x={88} y={118} s={0.78} frame={frame} />
        </g>

        {/* moored wooden skiff / rowboat gently bobbing beside the right edge of the dock */}
        <g transform={`translate(1320 ${878 + boatBob}) rotate(${boatTilt})`}>
          {/* gentle water ripple rings around hull */}
          <ellipse cx="40" cy="68" rx="235" ry="26" fill="none" stroke="#5b789a" strokeWidth="2.4" opacity="0.28" />
          <ellipse cx="40" cy="72" rx="275" ry="34" fill="none" stroke="#496280" strokeWidth="1.6" opacity="0.18" />
          {/* boat interior hull */}
          <path
            d="M-190 12 Q 20 -26 250 16 L210 62 Q 15 84 -158 58 Z"
            fill="#140e09"
            stroke="#090604"
            strokeWidth="4"
          />
          {/* wooden bench thwarts */}
          <rect x="-85" y="14" width="24" height="44" rx="2" fill="#2c1f14" />
          <rect x="28" y="10" width="26" height="48" rx="2" fill="#2c1f14" />
          <rect x="132" y="16" width="22" height="40" rx="2" fill="#2c1f14" />
          {/* pair of wooden oars resting across thwarts */}
          <line x1="-130" y1="22" x2="175" y2="34" stroke="#58432d" strokeWidth="8" strokeLinecap="round" />
          <ellipse cx="184" cy="35" rx="26" ry="9" fill="#4d3926" />
          <line x1="-115" y1="42" x2="155" y2="26" stroke="#4a3724" strokeWidth="7" strokeLinecap="round" />
          {/* outer curved wooden gunwale & hull flank */}
          <path
            d="M-196 14 Q 20 44 256 18 L216 74 Q 20 96 -160 66 Z"
            fill="#241910"
            stroke="#0b0704"
            strokeWidth="4"
          />
          <path d="M-182 38 Q 20 62 238 40" stroke="#130d08" strokeWidth="3" fill="none" />
        </g>

        {/* slack hemp mooring rope tying skiff bow to dock piling */}
        <path
          d={`M1032 820 Q 1085 ${875 + boatBob * 0.5} 1134 ${888 + boatBob}`}
          stroke="#7c684b"
          strokeWidth="5"
          fill="none"
        />
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): close dark shoreline reeds near bottom corners */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <ReedBand
          seed={333}
          baseY={1185}
          hMin={150}
          hMax={275}
          color="#04080b"
          bladeColor="#081116"
          count={24}
          xMin={-480}
          xMax={420}
          frame={frame}
          swayAmp={6}
          bottomY={1460}
        />
        <ReedBand
          seed={334}
          baseY={1190}
          hMin={145}
          hMax={265}
          color="#04080b"
          bladeColor="#081116"
          count={22}
          xMin={1580}
          xMax={2400}
          frame={frame}
          swayAmp={6}
          bottomY={1460}
        />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground reeds moving fastest */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundReedFraming frame={frame} variant="dock" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): layered fog bands drifting clearly IN FRONT of dock & skiff */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={845} speed={0.56} op={0.28} scaleY={1.16} tint="#89a1c1" phase={1040} />
        <SoftFog frame={frame} y={700} speed={0.72} op={0.25} scaleY={1.02} tint="#a6bddc" phase={380} />
        <SoftFog frame={frame} y={560} speed={-0.44} op={0.16} scaleY={0.84} tint="#93accb" phase={1620} />
      </ParallaxLayer>
    </>
  );
};

// Steep upward view inside the wooden church bell tower toward the massive dark bronze bell & taut hemp rope
const Belltower25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getBelltowerCam(frame, dur);
  const fl = warmPulse(frame, 6);
  // Subtle eerie micro-vibration hum on the taut rope & bell rim (smooth low sine, no flicker)
  const ropeHum = Math.sin(frame * 0.22) * 1.4;

  return (
    <>
      {/* FAR (0.15): deep night sky, stars, pale moon visible through belfry arches, clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={104} n={95} xMin={-360} xMax={2280} yMin={-220} yMax={680} />
        <Moon x={430} y={245} r={74} />
        <CloudBand frame={frame} speed={0.16} op={0.36} />
      </ParallaxLayer>

      {/* MID (0.45): far misty pine crowns low outside the belfry arches + night mist */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <PineBand
          seed={341}
          baseY={1140}
          hMin={260}
          hMax={480}
          color="#08121d"
          density={32}
          xMin={-460}
          xMax={2380}
          bottomY={1460}
        />
        <SoftFog frame={frame} y={540} speed={0.28} op={0.22} scaleY={1.05} tint="#88a0bf" phase={480} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): interior wooden belfry wall with wide open gothic arch framing the foggy sky */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        {/* dark weathered timber belfry surround with tall central arch cutout */}
        <path
          d="M-460 -260 H2380 V1420 H-460 Z M540 1420 V460 A420 420 0 0 1 1380 460 V1420 Z"
          fill="#110e0b"
          fillRule="evenodd"
        />
        {/* interior horizontal wooden louver/plank seams on belfry walls */}
        {Array.from({ length: 16 }, (_, i) => (
          <g key={i} opacity="0.55">
            <rect x="-460" y={-140 + i * 96} width="1000" height="4" fill="#070504" />
            <rect x="1380" y={-140 + i * 96} width="1000" height="4" fill="#070504" />
          </g>
        ))}
        {/* diagonal timber roof rafters converging upward */}
        <polygon points="340,-240 420,-240 720,240 650,240" fill="#18120c" />
        <polygon points="1580,-240 1500,-240 1200,240 1270,240" fill="#18120c" />
        <rect x="380" y="90" width="1160" height="34" fill="#140f0a" stroke="#080604" strokeWidth="3" />
      </ParallaxLayer>

      {/* MAIN (1.0): massive cast-bronze church bell on timber yoke, wooden wheel, & taut frayed hemp rope descending into darkness */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* heavy timber headstock beam & iron brackets */}
        <rect x="440" y="190" width="1040" height="58" rx="4" fill="#1c140d" stroke="#0a0704" strokeWidth="5" />
        <rect x="860" y="172" width="200" height="92" rx="6" fill="#241a11" stroke="#0b0805" strokeWidth="5" />
        {/* heavy iron straps bolting bell crown to yoke */}
        <rect x="896" y="166" width="22" height="106" fill="#121417" />
        <rect x="1002" y="166" width="22" height="106" fill="#121417" />

        {/* large spoked wooden bell-ringing wheel on left of yoke */}
        <g transform="translate(690 220)">
          <circle cx="0" cy="0" r="145" fill="none" stroke="#2a1e13" strokeWidth="22" />
          <circle cx="0" cy="0" r="145" fill="none" stroke="#0c0805" strokeWidth="4" />
          {[0, 45, 90, 135].map((ang) => (
            <line
              key={ang}
              x1={Math.cos((ang * Math.PI) / 180) * -140}
              y1={Math.sin((ang * Math.PI) / 180) * -140}
              x2={Math.cos((ang * Math.PI) / 180) * 140}
              y2={Math.sin((ang * Math.PI) / 180) * 140}
              stroke="#241910"
              strokeWidth="12"
            />
          ))}
        </g>

        {/* taut frayed hemp bell rope dropping straight down into black water below */}
        <g transform={`translate(${ropeHum} 0)`}>
          <rect x="546" y="218" width="18" height="1220" fill="#7d6a4d" stroke="#2d2316" strokeWidth="3" />
          {/* diagonal hemp twist marks along rope */}
          {Array.from({ length: 34 }, (_, i) => (
            <line
              key={i}
              x1="546"
              y1={236 + i * 34}
              x2="564"
              y2={252 + i * 34}
              stroke="#463826"
              strokeWidth="3"
            />
          ))}
          {/* subtle stray frayed hemp fibers */}
          <path d="M546 610 L534 624 M564 780 L578 796 M546 930 L535 948" stroke="#8d7859" strokeWidth="2.2" />
        </g>

        {/* massive dark cast-bronze bell hanging motionless in center */}
        <g transform={`translate(${960 + ropeHum * 0.4} 262)`}>
          {/* bell shoulder & flared waist */}
          <path
            d="M-128 0 Q -146 190 -248 345 Q -262 372 -246 392 Q 0 426 246 392 Q 262 372 248 345 Q 146 190 128 0 Z"
            fill="url(#bronzeBell)"
            stroke="#0b0907"
            strokeWidth="6"
          />
          {/* cast inscription relief rings */}
          <path d="M-142 98 Q 0 118 142 98" fill="none" stroke="#18140e" strokeWidth="5" opacity="0.8" />
          <path d="M-212 308 Q 0 338 212 308" fill="none" stroke="#18140e" strokeWidth="6" opacity="0.82" />
          <path d="M-228 338 Q 0 370 228 338" fill="none" stroke="#756144" strokeWidth="2.5" opacity="0.34" />
          {/* dark hollow underside mouth of bell */}
          <ellipse cx="0" cy="390" rx="236" ry="42" fill="#090806" stroke="#2d251b" strokeWidth="4" />
          {/* heavy cast-iron clapper hanging dead still inside bell */}
          <rect x="-12" y="250" width="24" height="165" fill="#181614" />
          <circle cx="0" cy="422" r="34" fill="#231e19" stroke="#0a0807" strokeWidth="4" />
          <circle cx="-9" cy="414" r="9" fill="#524636" opacity="0.45" />
        </g>

        {/* warm upward amber lantern light rising from skiff below */}
        <circle cx="960" cy="1160" r="480" fill="url(#lampglow)" opacity={0.34 * fl} />
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): drifting mist inside belfry catching amber lantern glow */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <SoftFog frame={frame} y={320} speed={0.48} op={0.22} scaleY={0.9} tint="#9bb3d1" phase={620} />
      </ParallaxLayer>

      {/* FG (1.72): dark blurred belfry corner posts & overhead beam */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundReedFraming frame={frame} variant="belltower" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): dense fog drifting across belfry arch, bronze bell & taut rope */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={200} speed={0.65} op={0.32} scaleY={1.1} tint="#a6bddc" phase={240} />
        <SoftFog frame={frame} y={640} speed={-0.46} op={0.24} scaleY={1.0} tint="#8ea4c2" phase={1320} />
        <SoftFog frame={frame} y={960} speed={0.54} op={0.24} scaleY={1.05} tint="#89a1c1" phase={880} />
      </ParallaxLayer>
    </>
  );
};

// Submerged main street of Alderwick: half-drowned clapboard rooftops, brick chimneys, tilted iron streetlamp tops & glowing church above waterline
const FloodedStreet25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getFloodedStreetCam(frame, dur);
  const fl = warmPulse(frame, 9);

  return (
    <>
      {/* FAR (0.15): deep night sky, stars, pale moon, clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={105} n={86} xMin={-360} xMax={2280} yMin={-160} yMax={520} />
        <Moon x={380} y={175} r={66} />
        <CloudBand frame={frame} speed={0.14} op={0.34} />
      </ParallaxLayer>

      {/* MID (0.45): valley ridges + dark pines + horizon fog */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 660 Q 180 510 720 605 Q 1300 660 2380 545 V1380 H-460 Z"
          fill="#0a1422"
        />
        <PineBand
          seed={351}
          baseY={660}
          hMin={135}
          hMax={255}
          color="#08121d"
          density={40}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={645} speed={0.24} op={0.24} scaleY={0.95} tint="#88a0bf" phase={500} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): glassy flooded avenue water + glowing white church steeple rising ahead down the drowned street */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <WaterSurface yTop={640} height={780} moonX={420} frame={frame} seed={751} />
        {/* Alderwick Parish Church centered at the end of the submerged main street */}
        <DistantSteepleSilhouette
          x={960}
          y={676}
          scale={1.15}
          wallColor="#7b8a9b"
          roofColor="#192534"
          glowWindows
          reflectWater
          frame={frame}
        />
        <SoftFog frame={frame} y={690} speed={-0.3} op={0.24} scaleY={0.96} tint="#9bb3d1" phase={980} />
      </ParallaxLayer>

      {/* MAIN (1.0): submerged clapboard rooftops, brick chimneys & tilted iron streetlamps lining left & right of flooded street */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* Left far submerged storefront roof + chimney */}
        <g transform="translate(480 688)">
          <rect x="0" y="-22" width="188" height="44" fill="#2c3846" stroke="#0d141e" strokeWidth="3" />
          <polygon points="-14,-20 94,-88 202,-20" fill="#131c28" stroke="#080d14" strokeWidth="3" />
          <rect x="138" y="-96" width="26" height="58" fill="#241b18" stroke="#0b0807" strokeWidth="2" />
          <rect x="78" y="-50" width="32" height="32" fill="#08101a" stroke="#445466" strokeWidth="3" />
          <rect x="-10" y="22" width="208" height="48" fill="#050b13" opacity="0.62" />
        </g>

        {/* Right far submerged clapboard house roof + chimney */}
        <g transform="translate(1248 692)">
          <rect x="0" y="-18" width="196" height="40" fill="#2b3745" stroke="#0d141e" strokeWidth="3" />
          <polygon points="-14,-16 98,-92 210,-16" fill="#141e2b" stroke="#080d14" strokeWidth="3" />
          <rect x="28" y="-94" width="28" height="56" fill="#261c19" stroke="#0b0807" strokeWidth="2" />
          <rect x="84" y="-48" width="30" height="30" fill="#08101a" stroke="#445466" strokeWidth="3" />
          <rect x="-10" y="22" width="216" height="48" fill="#050b13" opacity="0.62" />
        </g>

        {/* Left mid-ground half-drowned clapboard gable & dormer */}
        <g transform="translate(95 760)">
          <rect x="24" y="-36" width="340" height="72" fill="#3a4756" stroke="#0e1620" strokeWidth="4" />
          {[0, 1, 2].map((r) => (
            <line key={r} x1="26" y1={-16 + r * 18} x2="362" y2={-16 + r * 18} stroke="#1d2834" strokeWidth="2" />
          ))}
          <polygon points="-10,-32 194,-168 398,-32" fill="#141e2b" stroke="#080d14" strokeWidth="4" />
          <polygon points="28,-32 194,-144 360,-32" fill="#445364" />
          {/* dark empty attic gable window */}
          <rect x="166" y="-96" width="56" height="62" fill="#070d16" stroke="#222e3c" strokeWidth="5" />
          <line x1="194" y1="-96" x2="194" y2="-34" stroke="#222e3c" strokeWidth="4" />
          <line x1="166" y1="-65" x2="222" y2="-65" stroke="#222e3c" strokeWidth="4" />
          {/* weathered brick chimney */}
          <rect x="292" y="-176" width="44" height="104" fill="#291d1a" stroke="#0c0807" strokeWidth="3" />
          <rect x="286" y="-184" width="56" height="12" fill="#1e1513" />
          {/* waterline shadow reflection */}
          <rect x="-6" y="34" width="400" height="78" fill="#040911" opacity="0.72" />
        </g>

        {/* Right mid-ground half-drowned clapboard gable & brick chimney */}
        <g transform="translate(1415 768)">
          <rect x="20" y="-32" width="360" height="68" fill="#374453" stroke="#0e1620" strokeWidth="4" />
          {[0, 1, 2].map((r) => (
            <line key={r} x1="22" y1={-14 + r * 18} x2="378" y2={-14 + r * 18} stroke="#1d2834" strokeWidth="2" />
          ))}
          <polygon points="-14,-28 200,-162 414,-28" fill="#131c28" stroke="#080d14" strokeWidth="4" />
          <polygon points="24,-28 200,-138 376,-28" fill="#404f60" />
          <rect x="172" y="-92" width="56" height="60" fill="#070d16" stroke="#222e3c" strokeWidth="5" />
          <rect x="52" y="-172" width="46" height="102" fill="#281c19" stroke="#0c0807" strokeWidth="3" />
          <rect x="46" y="-180" width="58" height="12" fill="#1d1412" />
          <rect x="-10" y="34" width="420" height="78" fill="#040911" opacity="0.72" />
        </g>

        {/* Tilted rusted iron streetlamp tops breaking the black waterline along left & right curbs */}
        {[
          { x: 645, y: 745, h: 120, tilt: 7, dir: 1 },
          { x: 1275, y: 748, h: 120, tilt: -6, dir: -1 },
          { x: 515, y: 868, h: 185, tilt: 9, dir: 1 },
          { x: 1412, y: 874, h: 185, tilt: -8, dir: -1 },
        ].map((sl, idx) => (
          <g key={idx} transform={`translate(${sl.x} ${sl.y}) rotate(${sl.tilt})`}>
            <ellipse cx="0" cy="4" rx="28" ry="5" fill="#4e6a89" opacity="0.28" />
            <rect x="-5" y={-sl.h} width="10" height={sl.h + 12} fill="#0e141c" stroke="#283647" strokeWidth="1.5" />
            {/* curved iron gooseneck & hollow shattered lantern cage */}
            <path
              d={`M0 ${-sl.h} Q 0 ${-sl.h - 28} ${sl.dir * 34} ${-sl.h - 22}`}
              stroke="#0e141c"
              strokeWidth="7"
              fill="none"
            />
            <polygon
              points={`${sl.dir * 22},${-sl.h - 20} ${sl.dir * 46},${-sl.h - 20} ${sl.dir * 42},${-sl.h + 4} ${sl.dir * 26},${-sl.h + 4}`}
              fill="#152130"
              stroke="#080c12"
              strokeWidth="2.5"
            />
          </g>
        ))}

        {/* shimmering golden window reflection stretching straight down the flooded street */}
        <rect
          x="876"
          y="690"
          width="168"
          height="390"
          fill="url(#windowReflect)"
          opacity={0.48 * fl}
        />

        {/* dark wooden skiff bow silhouette entering bottom center with warm low lantern glint */}
        <g transform="translate(960 1070)">
          <polygon points="-240,140 -140,-18 0,-78 140,-18 240,140" fill="#0d0906" stroke="#22170e" strokeWidth="6" />
          <circle cx="0" cy="-24" r="145" fill="url(#lampglow)" opacity={0.32 * fl} />
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): close dark protruding brick chimney & streetlamp silhouette on outer bottom corners */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <rect x="-240" y="920" width="160" height="360" fill="#06090e" />
        <rect x="2000" y="910" width="160" height="370" fill="#06090e" />
        <SoftFog frame={frame} y={890} speed={0.45} op={0.22} scaleY={0.95} tint="#8fa7c6" phase={420} />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground reeds & mist framing */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundReedFraming frame={frame} variant="floodedstreet" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): layered fog bands drifting across the sunken rooftops & church */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={820} speed={0.6} op={0.3} scaleY={1.15} tint="#89a1c1" phase={640} />
        <SoftFog frame={frame} y={660} speed={0.74} op={0.26} scaleY={1.0} tint="#a6bddc" phase={180} />
        <SoftFog frame={frame} y={480} speed={-0.44} op={0.18} scaleY={0.86} tint="#93accb" phase={1420} />
      </ParallaxLayer>
    </>
  );
};

// ---------- scenes ----------
const SceneVisual: React.FC<{ kind: string; frame: number; dur: number }> = ({
  kind,
  frame,
  dur,
}) => {
  if (kind === "casewall") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <Casewall25D frame={frame} dur={dur} />
      </svg>
    );
  }
  if (kind === "church") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <Church25D frame={frame} dur={dur} />
      </svg>
    );
  }
  if (kind === "lakeshore") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <Lakeshore25D frame={frame} dur={dur} />
      </svg>
    );
  }
  if (kind === "dock") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <Dock25D frame={frame} dur={dur} />
      </svg>
    );
  }
  if (kind === "belltower") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <Belltower25D frame={frame} dur={dur} />
      </svg>
    );
  }
  if (kind === "floodedstreet") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <FloodedStreet25D frame={frame} dur={dur} />
      </svg>
    );
  }

  // Proportional camera rigs for interior (dam office) & lantern close-up
  const d = Math.max(1, dur);
  const progress = easeCam(frame / d);
  const zoom =
    kind === "lantern"
      ? 1.02 + 0.08 * progress
      : kind === "interior"
        ? 1.01 + 0.065 * progress
        : 1.0 + 0.07 * progress;
  const panX =
    kind === "interior"
      ? -24 + 48 * progress
      : kind === "lantern"
        ? 14 - 28 * progress
        : 0;
  const panY = kind === "lantern" ? -8 + 16 * progress : 0;
  const cx = 960;
  const cy = 540;
  const fl = warmPulse(frame, 5);

  return (
    <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <Defs />
      <g
        transform={`translate(${cx + panX} ${cy + panY}) scale(${zoom}) translate(${-cx} ${-cy})`}
      >
        {kind === "interior" && (
          <>
            {/* darkened timber dam-office wall planks */}
            <rect x="-120" y="-80" width="2160" height="1240" fill="#100c08" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <rect key={i} x="-120" y={110 + i * 108} width="2160" height="4" fill="#080604" />
            ))}
            <rect x="-120" y="880" width="2160" height="280" fill="#140d07" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect key={"f" + i} x={140 + i * 300} y="880" width="4" height="280" fill="#090603" />
            ))}

            {/* frost-rimmed dam-office window overlooking Stoneweir Reservoir & distant drowned steeple */}
            <rect x="260" y="145" width="460" height="545" fill="#101f34" />
            <circle cx="348" cy="242" r="24" fill="#dfd9c6" opacity="0.72" />
            {/* distant pine shore */}
            <path d="M260 560 L345 455 L425 520 L515 445 L625 515 L720 465 L720 565 L260 565 Z" fill="#08121c" />
            {/* dark reservoir lake through window */}
            <rect x="260" y="555" width="460" height="135" fill="#071220" />
            <ellipse cx="348" cy="605" rx="34" ry="5" fill="#d3dceb" opacity="0.28" />
            {/* distant white church steeple rising out of foggy lake */}
            <polygon points="558,476 582,404 606,476" fill="#233346" />
            <line x1="582" y1="386" x2="582" y2="408" stroke="#c8d2dd" strokeWidth="2.5" />
            <line x1="574" y1="394" x2="590" y2="394" stroke="#c8d2dd" strokeWidth="2.2" />
            <rect x="562" y="476" width="40" height="48" fill="#6b7a8c" />
            <rect x="536" y="518" width="92" height="42" fill="#5e6d7e" />
            {[558, 582, 606].map((wx) => (
              <rect
                key={wx}
                x={wx - 4}
                y="530"
                width="8"
                height="20"
                rx="3"
                fill="#ffb84d"
                opacity={0.86 * fl}
              />
            ))}
            <rect x="554" y="562" width="56" height="92" fill="url(#windowReflect)" opacity={0.44 * fl} />
            {/* drifting silver lake fog outside window */}
            <rect
              x="260"
              y="535"
              width="460"
              height="155"
              fill="#9ab2cf"
              opacity={0.18 + 0.03 * Math.sin(frame * 0.04)}
            />
            {/* wooden window muntins & heavy frame */}
            <rect x="483" y="145" width="14" height="545" fill="#120c07" />
            <rect x="260" y="410" width="460" height="14" fill="#120c07" />
            <rect x="242" y="128" width="496" height="580" fill="none" stroke="#060403" strokeWidth="16" />

            {/* dam-office wall clock reading 02:17 */}
            <circle cx="990" cy="285" r="76" fill="#dfd7c4" stroke="#2c2012" strokeWidth="12" />
            {Array.from({ length: 12 }, (_, idx) => {
              const a = (idx * 30 * Math.PI) / 180;
              return (
                <line
                  key={idx}
                  x1={990 + Math.sin(a) * 58}
                  y1={285 - Math.cos(a) * 58}
                  x2={990 + Math.sin(a) * 66}
                  y2={285 - Math.cos(a) * 66}
                  stroke="#3b2f21"
                  strokeWidth="3"
                />
              );
            })}
            {/* hour hand near 2 + minute hand at 17 */}
            <path d="M990 285 L1026 268" stroke="#14100b" strokeWidth="7" strokeLinecap="round" />
            <path d="M990 285 L1042 296" stroke="#14100b" strokeWidth="5" strokeLinecap="round" />
            <circle cx="990" cy="285" r="6" fill="#14100b" />

            {/* oak desk, tin lockbox, open Alderwick Parish Church ledger & brass lantern */}
            <rect x="1150" y="660" width="690" height="28" fill="#21150b" />
            <rect x="1204" y="688" width="26" height="212" fill="#170e06" />
            <rect x="1748" y="688" width="26" height="212" fill="#170e06" />
            {/* salvaged tin lockbox */}
            <rect x="1175" y="624" width="84" height="36" rx="3" fill="#2c343d" stroke="#12161b" strokeWidth="3" />
            {/* open leather-bound church ledger with handwritten lines */}
            <polygon points="1276,660 1378,634 1484,660" fill="#ddd2bc" opacity="0.92" />
            <line x1="1378" y1="634" x2="1378" y2="660" stroke="#756145" strokeWidth="3" />
            <line x1="1312" y1="650" x2="1364" y2="646" stroke="#4f4335" strokeWidth="2" opacity="0.7" />
            <line x1="1392" y1="646" x2="1446" y2="650" stroke="#4f4335" strokeWidth="2" opacity="0.7" />
            <Lantern x={1575} y={528} s={1.32} frame={frame} />
            <SoftFog frame={frame} y={770} op={0.1} speed={0.28} scaleY={0.9} tint="#9aa6b5" phase={400} />
          </>
        )}

        {kind === "lantern" && (
          <>
            <rect x="-120" y="-80" width="2160" height="1240" fill="#050912" />
            <PineBand seed={61} baseY={860} hMin={360} hMax={620} color="#08121d" xMin={-140} xMax={2080} />
            <WaterSurface yTop={840} height={360} moonX={960} frame={frame} seed={761} />
            <ReedBand
              seed={62}
              baseY={1060}
              hMin={250}
              hMax={470}
              color="#050b0e"
              bladeColor="#09151c"
              count={32}
              xMin={-160}
              xMax={2080}
              frame={frame}
              swayAmp={6}
              bottomY={1220}
            />
            <g transform={`translate(960 470) rotate(${Math.sin(frame * 0.02) * 2.2} 0 -180)`}>
              <Lantern x={0} y={0} s={2.5} frame={frame} />
            </g>
            <SoftFog frame={frame} y={830} op={0.26} speed={0.5} scaleY={1.1} tint="#8fa5c4" phase={300} />
            <SoftFog frame={frame} y={640} op={0.18} speed={-0.38} scaleY={0.9} tint="#a6bddc" phase={1100} />
          </>
        )}
      </g>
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
      {/* opening title overlay (visible ~12-170, fade out by 200) */}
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
      {frame >= 5400 && frame < 5640 && (
        <AbsoluteFill
          style={{
            opacity: interpolate(frame, [5400, 5430, 5610, 5640], [0, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <Img
            src={staticFile("simulasi-gereja.webp")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${interpolate(frame, [5400, 5640], [1.03, 1.1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}) translate(${interpolate(frame, [5400, 5640], [18, -18], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}px, ${interpolate(frame, [5400, 5640], [6, -6], {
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
