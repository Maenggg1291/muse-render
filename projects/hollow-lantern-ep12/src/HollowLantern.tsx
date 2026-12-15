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
      <stop offset="0%" stopColor="#091120" />
      <stop offset="58%" stopColor="#1a2c47" />
      <stop offset="100%" stopColor="#324a68" />
    </linearGradient>
    <linearGradient id="snowFieldGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#263c58" />
      <stop offset="45%" stopColor="#192a40" />
      <stop offset="100%" stopColor="#0c1624" />
    </linearGradient>
    <linearGradient id="iceCreekGrad" x1="0" y1="0" x2="1" y2="0.4">
      <stop offset="0%" stopColor="#1c324a" />
      <stop offset="48%" stopColor="#4c7094" />
      <stop offset="100%" stopColor="#16273c" />
    </linearGradient>
    <linearGradient id="cabinTimber" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#130d08" />
      <stop offset="35%" stopColor="#241910" />
      <stop offset="75%" stopColor="#1b120b" />
      <stop offset="100%" stopColor="#0f0a06" />
    </linearGradient>
    <linearGradient id="bridgeRedGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#2b0d0d" />
      <stop offset="38%" stopColor="#4f1916" />
      <stop offset="74%" stopColor="#3b1211" />
      <stop offset="100%" stopColor="#1e0808" />
    </linearGradient>
    <linearGradient id="bridgeRedDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#2f100f" />
      <stop offset="100%" stopColor="#140606" />
    </linearGradient>
    <linearGradient id="copperPennyGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#a16c3e" />
      <stop offset="48%" stopColor="#658268" />
      <stop offset="100%" stopColor="#46311d" />
    </linearGradient>
    <linearGradient id="brassClapperGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#d8b060" />
      <stop offset="55%" stopColor="#8f6c2e" />
      <stop offset="100%" stopColor="#493514" />
    </linearGradient>
    <radialGradient id="moonglow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e9e7da" stopOpacity="0.52" />
      <stop offset="100%" stopColor="#e9e7da" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="lampglow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffcf7d" stopOpacity="0.85" />
      <stop offset="60%" stopColor="#ffb84d" stopOpacity="0.26" />
      <stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="coldAmberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff4cf" stopOpacity="0.92" />
      <stop offset="42%" stopColor="#ffb84d" stopOpacity="0.38" />
      <stop offset="100%" stopColor="#9ec2e8" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="deskGlow25d" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffca72" stopOpacity="0.62" />
      <stop offset="45%" stopColor="#ffb84d" stopOpacity="0.24" />
      <stop offset="100%" stopColor="#ff8c26" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="doorSpill" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.52" />
      <stop offset="60%" stopColor="#ffb84d" stopOpacity="0.14" />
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

const CloudBand: React.FC<{ frame: number; speed?: number; op?: number }> = ({
  frame,
  speed = 0.14,
  op = 0.34,
}) => {
  const span = 2800;
  const cloudDrift = (((frame * speed) % span) + span) % span;
  return (
    <g filter="url(#cloudBlur25d)" opacity={op}>
      {[-span, 0, span].map((off) => (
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

// Jagged snow-dusted pine treeline band
const SnowPineBand: React.FC<{
  seed: number;
  baseY: number;
  hMin: number;
  hMax: number;
  color: string;
  snowColor?: string;
  snowOp?: number;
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
  snowColor = "#5a789c",
  snowOp = 0.32,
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
          {snowOp > 0 && (
            <>
              <polygon
                points={`${t.x + t.w * 0.34},${baseY - t.h * 0.78} ${t.x + t.w / 2},${baseY - t.h} ${t.x + t.w * 0.66},${baseY - t.h * 0.78}`}
                fill={snowColor}
                opacity={snowOp}
              />
              <polygon
                points={`${t.x + t.w * 0.16},${baseY - t.h * 0.52} ${t.x + t.w / 2},${baseY - t.h * 0.75} ${t.x + t.w * 0.84},${baseY - t.h * 0.52} ${t.x + t.w / 2},${baseY - t.h * 0.6}`}
                fill={snowColor}
                opacity={snowOp * 0.85}
              />
            </>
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

// Deterministic blowing snow particles & diagonal blizzard streaks (smooth wrap, zero flicker)
const SnowOverlay: React.FC<{
  frame: number;
  seed: number;
  count?: number;
  windX?: number;
  fallY?: number;
  streakLen?: number;
  rMin?: number;
  rMax?: number;
  opMax?: number;
  tint?: string;
}> = ({
  frame,
  seed,
  count = 65,
  windX = -2.4,
  fallY = 2.6,
  streakLen = 0,
  rMin = 1.4,
  rMax = 3.4,
  opMax = 0.55,
  tint = "#dce8f7",
}) => {
  const rnd = mulberry32(seed);
  const flakes = Array.from({ length: count }, () => ({
    x0: rnd() * 2560,
    y0: rnd() * 1440,
    r: rMin + rnd() * (rMax - rMin),
    sp: 0.7 + rnd() * 0.65,
    ph: rnd() * Math.PI * 2,
    op: opMax * (0.4 + rnd() * 0.6),
  }));
  const W = 2560;
  const H = 1440;
  return (
    <g>
      {flakes.map((f, i) => {
        const rawX = f.x0 + frame * windX * f.sp + Math.sin(frame * 0.02 + f.ph) * 18;
        const rawY = f.y0 + frame * fallY * f.sp;
        const x = (((rawX % W) + W) % W) - 320;
        const y = (((rawY % H) + H) % H) - 180;
        if (streakLen > 0) {
          const dx = windX * streakLen * 0.18 * f.sp;
          const dy = fallY * streakLen * 0.18 * f.sp;
          return (
            <line
              key={i}
              x1={x}
              y1={y}
              x2={x - dx}
              y2={y - dy}
              stroke={tint}
              strokeWidth={f.r * 0.75}
              strokeLinecap="round"
              opacity={f.op}
            />
          );
        }
        return <circle key={i} cx={x} cy={y} r={f.r} fill={tint} opacity={f.op} />;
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
  const rimCol = brass ? "#8c6b32" : "#1c2532";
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

// Tall Cedar Gap bridge keeper silhouette: wide-brimmed hat, long coat brushing planks, faceless void
const KeeperSilhouette: React.FC<{
  x: number;
  y: number;
  scale?: number;
  bodyColor?: string;
  rimColor?: string;
  headTilt?: number;
  palmUp?: boolean;
  tapFinger?: boolean;
  holdLantern?: boolean;
  swingPhase?: number;
  frame?: number;
  opacity?: number;
  flipX?: boolean;
}> = ({
  x,
  y,
  scale = 1,
  bodyColor = "#05090f",
  rimColor = "#8ca8c7",
  headTilt = 0,
  palmUp = false,
  tapFinger = false,
  holdLantern = false,
  swingPhase = 0,
  frame = 0,
  opacity = 1,
  flipX = false,
}) => {
  const fl = warmPulse(frame, 19 + swingPhase);
  const lanternSwing = Math.sin(frame * 0.032 + swingPhase) * 9;
  const tapLift = Math.sin(frame * 0.05) * 3;
  return (
    <g
      transform={`translate(${x} ${y}) scale(${flipX ? -scale : scale} ${scale})`}
      opacity={opacity}
    >
      {/* ground shadow beneath hem */}
      <ellipse cx="0" cy="148" rx="56" ry="11" fill="#03070d" opacity="0.65" />

      {/* square-toed heavy boots barely peeking beneath long coat */}
      <rect x="-24" y="132" width="18" height="16" rx="2" fill={bodyColor} />
      <rect x="6" y="132" width="18" height="16" rx="2" fill={bodyColor} />

      {/* long keeper's overcoat sweeping down to the planks */}
      <path
        d="M-32 -84 Q 0 -96 32 -84 L48 138 Q 0 148 -48 138 Z"
        fill={bodyColor}
      />
      {/* weathered shoulder capelet / mantle */}
      <path
        d="M-46 -76 Q 0 -100 46 -76 L42 -16 Q 0 -30 -42 -16 Z"
        fill={bodyColor}
      />
      {/* subtle frost-rim along left shoulder and coat hem */}
      <path
        d="M-44 -74 L-40 -18 M-34 -16 L-46 134"
        stroke={rimColor}
        strokeWidth="2.4"
        opacity="0.32"
        fill="none"
      />

      {/* resting opposite arm */}
      {!holdLantern && !tapFinger && (
        <path
          d="M-38 -66 L-46 28 L-34 32 L-28 -58 Z"
          fill={bodyColor}
        />
      )}

      {/* extended long arm, palm up waiting for the copper penny toll */}
      {palmUp && (
        <g>
          <path
            d="M32 -66 Q 76 -42 126 -30 L124 -16 Q 72 -24 28 -44 Z"
            fill={bodyColor}
          />
          {/* cuff & upturned waiting palm */}
          <path
            d="M122 -24 Q 140 -26 154 -34 Q 158 -24 146 -18 Q 134 -13 120 -16 Z"
            fill={bodyColor}
          />
          <path
            d="M126 -24 Q 142 -26 153 -33"
            stroke={rimColor}
            strokeWidth="2"
            opacity="0.48"
            fill="none"
          />
        </g>
      )}

      {/* raised skeletal finger counting windowpanes */}
      {tapFinger && (
        <g transform={`translate(0 ${tapLift})`}>
          <path
            d="M30 -66 Q 66 -86 92 -118 L100 -110 Q 74 -72 34 -48 Z"
            fill={bodyColor}
          />
          <line
            x1="95"
            y1="-114"
            x2="108"
            y2="-136"
            stroke={bodyColor}
            strokeWidth="6"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* arm holding swinging brass storm lantern (for ridge procession) */}
      {holdLantern && (
        <g>
          <path
            d="M32 -64 Q 52 -24 58 8 L46 12 Q 40 -18 24 -50 Z"
            fill={bodyColor}
          />
          <g transform={`translate(54 12) rotate(${lanternSwing} 0 0)`}>
            <line x1="0" y1="0" x2="0" y2="26" stroke={bodyColor} strokeWidth="4" />
            <circle cx="0" cy="48" r="68" fill="url(#lampglow)" opacity={0.62 * fl} />
            <rect x="-12" y="28" width="24" height="36" rx="4" fill="#080c12" />
            <rect x="-8" y="34" width="16" height="24" rx="2" fill="#ffb84d" opacity={0.9 * fl} />
            <ellipse cx="0" cy="48" rx="4" ry="8" fill="#fff4cf" />
          </g>
        </g>
      )}

      {/* upright collar, faceless dark void & wide-brimmed keeper's hat */}
      <g transform={`translate(0 -92) rotate(${headTilt})`}>
        {/* high coat collar */}
        <path d="M-24 10 L-20 -18 L20 -18 L24 10 Z" fill={bodyColor} />
        {/* featureless dark head beneath hat brim */}
        <ellipse cx="0" cy="-34" rx="18" ry="26" fill="#02050a" />
        {/* wide-brimmed keeper's hat */}
        <ellipse cx="0" cy="-54" rx="60" ry="12" fill={bodyColor} />
        <path
          d="M-30 -56 L-24 -102 Q 0 -110 24 -102 L30 -56 Z"
          fill={bodyColor}
        />
        {/* hatband */}
        <rect x="-26" y="-66" width="52" height="7" fill="#18120c" opacity="0.8" />
        {/* faint moonlight frost rim along top of hat brim & crown */}
        <path
          d="M-56 -56 Q 0 -64 56 -56"
          stroke={rimColor}
          strokeWidth="2.4"
          opacity="0.46"
          fill="none"
        />
        <path
          d="M-22 -102 Q 0 -109 22 -102"
          stroke={rimColor}
          strokeWidth="2"
          opacity="0.34"
          fill="none"
        />
      </g>
    </g>
  );
};

// Blurred foreground snow-heavy winter pine branches & bare limbs framing outer edges (moves fastest in FG layer)
const ForegroundWinterBranches: React.FC<{
  frame: number;
  variant?: "blizzard" | "cabin" | "tracks" | "forest" | "bridge" | "ridge" | "lantern";
}> = ({ frame, variant = "forest" }) => {
  const windAmp = variant === "blizzard" || variant === "ridge" ? 18 : 9;
  const swayL = Math.sin(frame * 0.022) * windAmp;
  const swayR = Math.sin(frame * 0.025 + 1.3) * windAmp;
  const heavy = variant === "forest" || variant === "blizzard";

  return (
    <g>
      {/* Left dark foreground pine trunk & drooping snow-laden boughs */}
      <path
        d={`M-240 -220 H60 L${42 + swayL * 0.25} 1380 H-240 Z`}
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
              d={`M${reach * 0.35} ${by + 24} L${reach * 0.65 + sw * 0.7} ${by - 24 + sw * 0.4}`}
              stroke="#04080f"
              strokeWidth="16"
              strokeLinecap="round"
            />
            {/* subtle frost cap along top of bough */}
            <path
              d={`M-20 ${by - 10} Q ${reach * 0.5} ${by + 20 + sw * 0.45} ${reach * 0.88 + sw * 0.85} ${by + 88 + sw * 0.85}`}
              stroke="#4f6c8f"
              strokeWidth="7"
              fill="none"
              strokeLinecap="round"
              opacity="0.32"
            />
          </g>
        );
      })}

      {/* Right dark foreground pine trunk & drooping snow-laden boughs */}
      <path
        d={`M2160 -220 H1860 L${1878 + swayR * 0.25} 1380 H2160 Z`}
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
              d={`M1940 ${by - 10} Q ${1920 - reach * 0.5} ${by + 18 + sw * 0.45} ${1920 - reach * 0.88 + sw * 0.85} ${by + 84 + sw * 0.85}`}
              stroke="#4f6c8f"
              strokeWidth="7"
              fill="none"
              strokeLinecap="round"
              opacity="0.32"
            />
          </g>
        );
      })}

      {/* Lower blurred snowbank / pine fringe */}
      <path
        d={`M-340 1260 Q 140 ${1030 + swayL * 0.3} 480 1215 Q 960 1145 1460 1225 Q 1810 ${1020 + swayR * 0.3} 2260 1265 V1460 H-340 Z`}
        fill="#03060b"
        opacity="0.92"
      />
    </g>
  );
};

// ---------- 2.5D proportional camera rigs (differing direction per kind) ----------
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

const getBlizzardCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Push forward right-to-left into the Cedar Gap snowstorm
  const b1 = makeCam(frame, 0, mid + half, 86, -12, 10, -4, 1.0, 1.09);
  const b2 = makeCam(frame, mid - half, d, -12, -74, -4, -14, 1.09, 1.17);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getCabinCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.52;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Gentle sweeping drift left-to-right from tollhouse window toward the covered bridge mouth
  const b1 = makeCam(frame, 0, mid + half, -96, 18, -10, 4, 1.0, 1.07);
  const b2 = makeCam(frame, mid - half, d, 18, 82, 4, -8, 1.07, 1.15);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getTracksCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Slow glide forward with downward-to-horizon pan following the wet footprints toward the bridge
  const b1 = makeCam(frame, 0, mid + half, -58, 16, 46, 10, 1.0, 1.08);
  const b2 = makeCam(frame, mid - half, d, 16, 72, 10, -24, 1.08, 1.16);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getInteriorCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(38, d * 0.1);
  const half = bw * 0.5;
  // Smooth pan left-to-right from frosted window keeper toward the open toll ledger and lantern
  const b1 = makeCam(frame, 0, mid + half, -70, 6, -6, 4, 1.02, 1.08);
  const b2 = makeCam(frame, mid - half, d, 6, 76, 4, 10, 1.08, 1.13);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getDoorCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(38, d * 0.1);
  const half = bw * 0.5;
  // Slow creeping push-in with slight upward tilt from the glowing threshold seam to the iron bar
  const b1 = makeCam(frame, 0, mid + half, 24, 4, 34, -4, 1.0, 1.08);
  const b2 = makeCam(frame, mid - half, d, 4, -18, -4, -30, 1.08, 1.16);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getForestCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.48;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Glide left-to-right deep through foggy pines along partly frozen Cedar Creek
  const b1 = makeCam(frame, 0, mid + half, -88, 12, 8, -4, 1.0, 1.09);
  const b2 = makeCam(frame, mid - half, d, 12, 82, -4, -12, 1.09, 1.18);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getBridgeCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.52;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Slow ominous push-in toward the dark covered bridge mouth, suspended lantern & waiting keeper
  const b1 = makeCam(frame, 0, mid + half, 42, 4, 22, -6, 1.0, 1.09);
  const b2 = makeCam(frame, mid - half, d, 4, -26, -6, -24, 1.09, 1.18);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getRidgeCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Sweeping panoramic right-to-left drift across Cedar Gap Ridge under the winter moon
  const b1 = makeCam(frame, 0, mid + half, 94, -12, -14, 2, 1.02, 1.08);
  const b2 = makeCam(frame, mid - half, d, -12, -88, 2, -18, 1.08, 1.14);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getLanternCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(38, d * 0.1);
  const half = bw * 0.5;
  // Intimate slow pull-in settling gently downward from the porch lantern toward the copper penny in snow
  const b1 = makeCam(frame, 0, mid + half, -28, 6, -24, 4, 1.0, 1.07);
  const b2 = makeCam(frame, mid - half, d, 6, 30, 4, 22, 1.07, 1.14);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

// ---------- 2.5D parallax scenes ----------

// 1 & 11. CASEWALL: Cedar Gap winter records archive board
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
    { x: 300, y: 295, rot: -4, label: "TOLLHOUSE 1974", kind: "tollhouse" },
    { x: 720, y: 278, rot: 3, label: "COVERED BRIDGE", kind: "bridge" },
    { x: 1140, y: 305, rot: -2, label: "WET FOOTPRINTS", kind: "tracks" },
    { x: 520, y: 602, rot: 2, label: "CEDAR CREEK", kind: "creek" },
    { x: 960, y: 590, rot: -3, label: "THE LANTERN", kind: "lantern" },
  ] as const;

  return (
    <>
      {/* FAR (0.15): deep archive room backdrop */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <rect x="-460" y="-280" width="2840" height="1640" fill="#0d0c0b" />
        <ellipse cx="1650" cy="180" rx="680" ry="380" fill="#14243f" opacity="0.22" />
      </ParallaxLayer>

      {/* MID (0.45): dark timber archive wall planks + background chill haze */}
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

      {/* MAIN (1.0): Cedar Gap case board, header, 5 Polaroids, toll ledger & bell clapper motifs, red string, pushpins, warning stamp */}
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
          NOVEMBER 1974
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
          CASE FILE - CEDAR GAP
        </text>

        {/* Pinned toll ledger sheet motif on left board margin (11 crossed-out names) */}
        <g transform="translate(216 618) rotate(-5)">
          <rect x="4" y="6" width="206" height="248" fill="#0b0704" opacity="0.4" />
          <rect x="0" y="0" width="206" height="248" fill="#e2d5b7" stroke="#635139" strokeWidth="2" />
          <text
            x="103"
            y="26"
            textAnchor="middle"
            fontFamily="monospace"
            fontWeight="bold"
            fontSize="13"
            letterSpacing="1.5"
            fill="#3b2c1d"
          >
            TOLL LEDGER 1974
          </text>
          <line x1="16" y1="36" x2="190" y2="36" stroke="#6e5a42" strokeWidth="2" />
          <line x1="138" y1="36" x2="138" y2="232" stroke="#9e8767" strokeWidth="1.5" />
          {Array.from({ length: 11 }, (_, k) => (
            <g key={k}>
              <line x1="20" y1={52 + k * 16} x2="128" y2={52 + k * 16} stroke="#3c2f23" strokeWidth="2.4" opacity="0.72" />
              <line x1="18" y1={52 + k * 16} x2="130" y2={51 + k * 16} stroke="#9c2624" strokeWidth="1.8" opacity="0.82" />
              <line x1="146" y1={52 + k * 16} x2="184" y2={52 + k * 16} stroke="#5c4b39" strokeWidth="2" opacity="0.6" />
            </g>
          ))}
          <circle cx="103" cy="10" r="8" fill="#c62f2f" />
        </g>

        {/* Pinned oilcloth & brass bell clapper evidence tag on upper-right board margin */}
        <g transform="translate(1515 268) rotate(5)">
          <rect x="5" y="6" width="166" height="236" rx="4" fill="#0a0604" opacity="0.42" />
          <rect x="0" y="0" width="166" height="236" rx="4" fill="#d9ccb0" stroke="#5c4c36" strokeWidth="2" />
          <rect x="18" y="34" width="130" height="148" fill="#2a241d" opacity="0.88" />
          {/* brass bell clapper silhouette */}
          <line x1="83" y1="48" x2="83" y2="128" stroke="url(#brassClapperGrad)" strokeWidth="10" strokeLinecap="round" />
          <circle cx="83" cy="48" r="10" fill="none" stroke="url(#brassClapperGrad)" strokeWidth="4" />
          <circle cx="83" cy="144" r="22" fill="url(#brassClapperGrad)" stroke="#3b2b10" strokeWidth="3" />
          <ellipse cx="76" cy="136" rx="6" ry="8" fill="#f0d592" opacity="0.45" />
          <text
            x="83"
            y="206"
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="12"
            letterSpacing="1.2"
            fill="#473725"
          >
            BELL CLAPPER
          </text>
          <text
            x="83"
            y="223"
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="11"
            fill="#8c2522"
          >
            REMOVED 1911
          </text>
          <circle cx="83" cy="12" r="8" fill="#c62f2f" />
        </g>

        {polaroids.map((p, i) => (
          <g key={i} transform={`rotate(${p.rot} ${p.x + 150} ${p.y + 130})`}>
            <rect x={p.x + 8} y={p.y + 10} width="300" height="300" fill="#0c0805" opacity="0.45" />
            <rect x={p.x} y={p.y} width="300" height="300" fill="#efe9da" />
            <rect x={p.x + 22} y={p.y + 22} width="256" height="210" fill="#0c1728" />

            {p.kind === "tollhouse" && (
              <>
                <circle cx={p.x + 234} cy={p.y + 56} r="15" fill="#dfd9c6" opacity="0.78" />
                <polygon points={`${p.x + 30},${p.y + 188} ${p.x + 58},${p.y + 94} ${p.x + 86},${p.y + 188}`} fill="#08121f" />
                <rect x={p.x + 22} y={p.y + 186} width="256" height="46" fill="#2c4460" />
                {/* red covered bridge peeking beside tollhouse */}
                <polygon points={`${p.x + 162},${p.y + 132} ${p.x + 224},${p.y + 104} ${p.x + 278},${p.y + 132}`} fill="#9eb8d4" />
                <rect x={p.x + 172} y={p.y + 132} width="106" height="60" fill="#4f1916" />
                <rect x={p.x + 186} y={p.y + 144} width="36" height="48" fill="#070a10" />
                {/* tollhouse with glowing amber window */}
                <polygon points={`${p.x + 56},${p.y + 142} ${p.x + 122},${p.y + 98} ${p.x + 188},${p.y + 142}`} fill="#b6c9de" />
                <rect x={p.x + 68} y={p.y + 142} width="108" height="58" fill="#20160d" />
                <rect x={p.x + 104} y={p.y + 156} width="32" height="28" fill="#ffb84d" opacity={0.85 * warmPulse(frame, i + 2)} />
              </>
            )}

            {p.kind === "bridge" && (
              <>
                <rect x={p.x + 22} y={p.y + 184} width="256" height="48" fill="#1e3148" />
                <ellipse cx={p.x + 150} cy={p.y + 170} rx="115" ry="26" fill="#89a4c4" opacity="0.32" />
                {/* covered bridge snow roof & dark red portal */}
                <polygon points={`${p.x + 42},${p.y + 116} ${p.x + 150},${p.y + 62} ${p.x + 258},${p.y + 116}`} fill="#b8cde2" />
                <rect x={p.x + 56} y={p.y + 116} width="188" height="82" fill="#4f1916" />
                <rect x={p.x + 92} y={p.y + 124} width="116" height="74" fill="#05080d" />
                {/* single burning lantern at exact center of the span */}
                <circle cx={p.x + 150} cy={p.y + 162} r="28" fill="url(#lampglow)" opacity={0.82 * warmPulse(frame, 9)} />
                <rect x={p.x + 146} y={p.y + 154} width="8" height="14" rx="2" fill="#ffb84d" />
              </>
            )}

            {p.kind === "tracks" && (
              <>
                <rect x={p.x + 22} y={p.y + 72} width="256" height="160" fill="#293f5a" />
                <polygon points={`${p.x + 22},${p.y + 76} ${p.x + 76},${p.y + 36} ${p.x + 132},${p.y + 76} ${p.x + 206},${p.y + 34} ${p.x + 278},${p.y + 76}`} fill="#08121f" />
                {/* circular ring of barefoot wet footprints */}
                {Array.from({ length: 14 }, (_, k) => {
                  const ang = (k / 14) * Math.PI * 2;
                  const tx = p.x + 150 + Math.cos(ang) * 74;
                  const ty = p.y + 156 + Math.sin(ang) * 34;
                  return <ellipse key={k} cx={tx} cy={ty} rx="4" ry="8" transform={`rotate(${(ang * 180) / Math.PI + 90} ${tx} ${ty})`} fill="#0b1522" />;
                })}
                {/* single trail heading straight toward bridge */}
                <line x1={p.x + 206} y1={p.y + 136} x2={p.x + 258} y2={p.y + 82} stroke="#0b1522" strokeWidth="4" strokeDasharray="5 5" />
              </>
            )}

            {p.kind === "creek" && (
              <>
                <circle cx={p.x + 196} cy={p.y + 62} r="20" fill="#dfd9c6" opacity="0.74" />
                <polygon points={`${p.x + 22},${p.y + 154} ${p.x + 64},${p.y + 78} ${p.x + 106},${p.y + 154}`} fill="#08121f" />
                <polygon points={`${p.x + 186},${p.y + 154} ${p.x + 230},${p.y + 72} ${p.x + 278},${p.y + 154}`} fill="#08121f" />
                <rect x={p.x + 22} y={p.y + 152} width="256" height="80" fill="#1d324c" />
                {/* icy Cedar Creek ribbon */}
                <path
                  d={`M${p.x + 132} ${p.y + 152} Q ${p.x + 114} ${p.y + 192} ${p.x + 86} ${p.y + 232} H${p.x + 168} Q ${p.x + 162} ${p.y + 190} ${p.x + 166} ${p.y + 152} Z`}
                  fill="#496e92"
                />
                <circle cx={p.x + 148} cy={p.y + 138} r="10" fill="#ffb84d" opacity={0.82 * warmPulse(frame, 14)} />
              </>
            )}

            {p.kind === "lantern" && (
              <>
                <circle
                  cx={p.x + 150}
                  cy={p.y + 132}
                  r="60"
                  fill="url(#lampglow)"
                  opacity={0.85 * warmPulse(frame, i + 5)}
                />
                <rect x={p.x + 136} y={p.y + 108} width="28" height="48" rx="4" fill="#ffb84d" />
                <rect x={p.x + 132} y={p.y + 102} width="36" height="7" fill="#05070a" />
                <rect x={p.x + 132} y={p.y + 156} width="36" height="7" fill="#05070a" />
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
            fontSize="27"
            letterSpacing="2.4"
            fill="#c62f2f"
          >
            NEVER CROSS AFTER THE BELL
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

// 2. BLIZZARD: Snowbound gap road to Cedar Gap, wooden sign, swaying amber lantern & tall still figure in fog
const Blizzard25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getBlizzardCam(frame, dur);
  const fl = warmPulse(frame, 4);
  const lanternSway = Math.sin(frame * 0.045) * 9.5;

  return (
    <>
      {/* FAR (0.15): stormy midnight sky, shrouded pale moon, fast storm clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={201} n={42} xMin={-360} xMax={2280} yMin={-180} yMax={360} />
        <Moon x={420} y={190} r={68} op={0.55} />
        <CloudBand frame={frame} speed={0.45} op={0.55} />
      </ParallaxLayer>

      {/* MID (0.45): snowy mountain ridge + wind-swept snow pines + storm haze */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 720 Q 120 530 610 635 Q 1160 700 1640 585 T 2380 695 V1380 H-460 Z"
          fill="#0d1a2c"
        />
        <SnowPineBand
          seed={401}
          baseY={745}
          hMin={165}
          hMax={320}
          color="#091524"
          snowColor="#6c8cb0"
          snowOp={0.34}
          density={44}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={705} speed={0.85} op={0.28} scaleY={1.1} tint="#93aecf" phase={300} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): dense snow-laden pines closing in + blowing mid snow */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <SnowPineBand
          seed={402}
          baseY={820}
          hMin={240}
          hMax={430}
          color="#06101c"
          snowColor="#6d8cb0"
          snowOp={0.28}
          density={36}
          xMin={-460}
          xMax={780}
          bottomY={1380}
        />
        <SnowPineBand
          seed={403}
          baseY={825}
          hMin={240}
          hMax={440}
          color="#06101c"
          snowColor="#6d8cb0"
          snowOp={0.28}
          density={36}
          xMin={1120}
          xMax={2380}
          bottomY={1380}
        />
        <SnowOverlay frame={frame} seed={409} count={55} windX={-7.5} fallY={3.2} streakLen={2.2} opMax={0.38} />
        <SoftFog frame={frame} y={770} speed={-0.62} op={0.26} scaleY={1.0} tint="#a6bfdc" phase={980} />
      </ParallaxLayer>

      {/* MAIN (1.0): snow-packed gap road vanishing into whiteout, wooden CEDAR GAP sign, swaying amber lantern & tall still figure */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="-460" y="770" width="2840" height="640" fill="url(#snowFieldGrad)" />
        {/* snow-drifted county road in 1-point perspective */}
        <polygon points="885,770 1035,770 1690,1380 230,1380" fill="#1d3048" />
        {/* twin drifted tire ruts */}
        <polygon points="916,770 936,770 620,1380 510,1380" fill="#0f1c2e" opacity="0.82" />
        <polygon points="984,770 1004,770 1410,1380 1295,1380" fill="#0f1c2e" opacity="0.82" />
        {/* wind-sculpted snowbanks along shoulders */}
        <path d="M-460 855 Q 140 795 660 880 L440 1380 H-460 Z" fill="#223854" opacity="0.72" />
        <path d="M1260 880 Q 1780 795 2380 865 V1380 H1480 Z" fill="#223854" opacity="0.72" />

        {/* weathered wooden Cedar Gap road sign with snow cap & swaying amber storm lantern */}
        <g transform="translate(655 565)">
          <rect x="-14" y="0" width="28" height="390" fill="#1d150e" stroke="#0b0805" strokeWidth="3" />
          {/* wooden county road sign board */}
          <rect x="-108" y="34" width="220" height="72" rx="4" fill="#221911" stroke="#0d0906" strokeWidth="4" />
          <path d="M-110 34 Q 0 18 112 34 L112 45 Q 0 36 -110 45 Z" fill="#89a5c7" opacity="0.82" />
          <text
            x="2"
            y="80"
            textAnchor="middle"
            fontFamily="monospace"
            fontWeight="bold"
            fontSize="26"
            letterSpacing="4"
            fill="#d9ceb8"
          >
            CEDAR GAP
          </text>
          {/* iron lantern bracket with gale-swaying storm lantern */}
          <path d="M14 128 L76 128 L76 146" stroke="#0c1016" strokeWidth="6" fill="none" />
          <g transform={`rotate(${lanternSway} 76 146)`}>
            <circle cx="76" cy="196" r="225" fill="url(#lampglow)" opacity={0.52 * fl} />
            <Lantern x={76} y={188} s={0.68} frame={frame} brass />
          </g>
        </g>

        {/* tall still keeper figure facing the road far ahead in the blowing fog */}
        <KeeperSilhouette
          x={962}
          y={736}
          scale={0.34}
          bodyColor="#0a1524"
          rimColor="#8ea9c9"
          opacity={0.46}
          frame={frame}
        />
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): fast diagonal blizzard streaks */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <SnowOverlay frame={frame} seed={415} count={85} windX={-12.5} fallY={4.6} streakLen={3.2} rMin={1.5} rMax={3.4} opMax={0.56} />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground snow-heavy pine branches whipping in wind */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundWinterBranches frame={frame} variant="blizzard" />
        <SnowOverlay frame={frame} seed={420} count={24} windX={-17} fallY={6.2} streakLen={3.6} rMin={3.2} rMax={5.8} opMax={0.42} />
      </ParallaxLayer>

      {/* FG_FOG (1.95): thick howling blizzard mist sweeping across front */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={840} speed={-1.35} op={0.34} scaleY={1.2} tint="#9eb7d6" phase={420} />
        <SoftFog frame={frame} y={620} speed={-1.75} op={0.28} scaleY={1.08} tint="#b2cae6" phase={1320} />
        <SoftFog frame={frame} y={380} speed={-1.1} op={0.2} scaleY={0.9} tint="#93aecf" phase={840} />
      </ParallaxLayer>
    </>
  );
};

// 3. CABIN: Bridge keeper's tollhouse at the mouth of the red covered bridge
const Cabin25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCabinCam(frame, dur);
  const fl = warmPulse(frame, 6);
  const smokeDrift = Math.sin(frame * 0.024) * 18;

  return (
    <>
      {/* FAR (0.15): deep starlit winter sky, pale moon, slow drifting clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={202} n={92} xMin={-360} xMax={2280} yMin={-180} yMax={520} />
        <Moon x={1580} y={175} r={68} />
        <CloudBand frame={frame} speed={0.14} op={0.34} />
      </ParallaxLayer>

      {/* MID (0.45): snowy Cedar Gap slope + snow-dusted pine treeline + valley mist */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 700 Q 140 540 640 640 Q 1160 705 1660 605 T 2380 705 V1380 H-460 Z"
          fill="#0c1829"
        />
        <SnowPineBand
          seed={431}
          baseY={755}
          hMin={165}
          hMax={310}
          color="#081320"
          snowColor="#6d8eb3"
          snowOp={0.34}
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={730} speed={0.24} op={0.22} scaleY={0.96} tint="#89a3c4" phase={360} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): closer snow-heavy pines + foggy Cedar Creek depression behind tollhouse */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <SnowPineBand
          seed={432}
          baseY={840}
          hMin={205}
          hMax={365}
          color="#050e17"
          snowColor="#6c8bb0"
          snowOp={0.26}
          density={36}
          xMin={-460}
          xMax={1280}
          bottomY={1380}
        />
        <SnowPineBand
          seed={433}
          baseY={830}
          hMin={190}
          hMax={340}
          color="#06101b"
          snowColor="#6c8bb0"
          snowOp={0.24}
          density={34}
          xMin={1680}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={785} speed={-0.3} op={0.24} scaleY={0.98} tint="#93adc9" phase={1140} />
      </ParallaxLayer>

      {/* MAIN (1.0): snowdrifts, red covered bridge behind/beside over Cedar Creek, and bridge keeper's tollhouse with amber window & porch lantern */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="-460" y="810" width="2840" height="600" fill="url(#snowFieldGrad)" />
        {/* misty creek cut below the bridge abutment on right */}
        <path
          d="M1180 860 Q 1520 825 2380 885 V1030 Q 1620 960 1120 965 Z"
          fill="url(#iceCreekGrad)"
          opacity="0.55"
        />

        {/* Red covered bridge stretching behind and beside the tollhouse into the storm */}
        <g transform="translate(995 395)">
          {/* stone bridge abutment piers */}
          <rect x="65" y="425" width="95" height="120" fill="#18212c" stroke="#0c121a" strokeWidth="4" />
          <rect x="590" y="415" width="82" height="125" fill="#141c26" stroke="#0a0f16" strokeWidth="4" />
          {/* long red bridge flank receding rightward into fog */}
          <polygon points="355,155 1040,192 1040,425 355,442" fill="url(#bridgeRedGrad)" stroke="#140606" strokeWidth="4" />
          {/* vertical red board seams along bridge flank */}
          {Array.from({ length: 18 }, (_, i) => (
            <line
              key={i}
              x1={385 + i * 36}
              y1={158 + i * 2}
              x2={385 + i * 36}
              y2={440 - i * 0.8}
              stroke="#1c0808"
              strokeWidth="2.5"
              opacity="0.65"
            />
          ))}
          {/* side lattice opening along upper bridge span */}
          <polygon points="415,212 965,236 965,294 415,282" fill="#0b1524" opacity="0.88" />
          {Array.from({ length: 14 }, (_, i) => {
            const lx = 430 + i * 38;
            return (
              <g key={`lat${i}`} stroke="#3d1412" strokeWidth="3.5" opacity="0.9">
                <line x1={lx} y1={214 + i * 1.5} x2={lx + 36} y2={282 + i * 0.8} />
                <line x1={lx + 36} y1={214 + i * 1.5} x2={lx} y2={282 + i * 0.8} />
              </g>
            );
          })}
          {/* long pitched snow-loaded bridge roof */}
          <polygon points="182,42 945,108 1060,195 355,165" fill="#9fb9d6" opacity="0.92" />
          <polygon points="182,58 945,120 1052,196 355,168" fill="#c5d9ed" opacity="0.52" />

          {/* front red portal facade & dark bridge mouth */}
          <polygon points="0,165 182,42 364,165" fill="#3c1312" stroke="#140606" strokeWidth="4" />
          <path d="M-8 164 L182 32 L372 164 L350 174 L182 58 L14 174 Z" fill="#a8c1dc" />
          <rect x="22" y="165" width="330" height="276" fill="url(#bridgeRedGrad)" stroke="#140606" strokeWidth="4" />
          {/* dark cavernous mouth of the covered bridge */}
          <rect x="86" y="218" width="202" height="223" fill="#06090f" stroke="#180807" strokeWidth="6" />
          {/* faint eerie lantern dot deep inside the distant center of the span */}
          <circle cx="187" cy="342" r="24" fill="url(#lampglow)" opacity={0.34 * fl} />
          <circle cx="187" cy="342" r="3.5" fill="#ffb84d" opacity={0.78 * fl} />
        </g>

        {/* gentle snowdrift undulations in front of bridge & tollhouse */}
        <path d="M-460 865 Q 240 805 880 868 Q 1460 925 2380 835 V1400 H-460 Z" fill="#1e324b" />
        <path d="M-460 945 Q 480 895 1060 950 Q 1620 995 2380 920 V1400 H-460 Z" fill="#16263b" />

        {/* Bridge Keeper's Tollhouse at the near mouth of the span */}
        <g transform="translate(235 345)">
          {/* chimney & smooth rising woodsmoke */}
          <rect x="575" y="18" width="60" height="170" fill="#1c222b" stroke="#0b0f16" strokeWidth="4" />
          <g opacity="0.22" filter="url(#cloudBlur25d)">
            <ellipse cx={605 + smokeDrift * 0.5} cy="-25" rx="34" ry="20" fill="#a8bed6" />
            <ellipse cx={632 + smokeDrift} cy="-82" rx="54" ry="28" fill="#a8bed6" />
            <ellipse cx={672 + smokeDrift * 1.4} cy="-148" rx="72" ry="34" fill="#9ab2cf" />
          </g>

          {/* weathered timber tollhouse walls */}
          <rect x="74" y="220" width="690" height="310" fill="url(#cabinTimber)" stroke="#090604" strokeWidth="5" />
          {Array.from({ length: 12 }, (_, i) => (
            <line
              key={i}
              x1="74"
              y1={244 + i * 24}
              x2="764"
              y2={244 + i * 24}
              stroke="#0c0805"
              strokeWidth="3.5"
              opacity="0.75"
            />
          ))}

          {/* steep pitched tollhouse roof heavy with November snow */}
          <polygon points="12,238 419,28 826,238 794,254 44,254" fill="#120d09" stroke="#070503" strokeWidth="4" />
          <path
            d="M6 234 L419 14 L832 234 Q 808 248 776 242 L419 52 L62 242 Q 30 248 6 234 Z"
            fill="#9cb7d4"
            opacity="0.92"
          />
          <path
            d="M24 236 L419 34 L814 236 L790 244 L419 52 L48 244 Z"
            fill="#c3d7ec"
            opacity="0.65"
          />
          {/* icicles hanging along snowy eaves */}
          {[76, 140, 212, 298, 392, 488, 588, 675, 745].map((ix, idx) => (
            <polygon
              key={idx}
              points={`${ix},244 ${ix + 8},244 ${ix + 4},${268 + (idx % 3) * 12}`}
              fill="#b8d0e8"
              opacity="0.72"
            />
          ))}

          {/* recessed front porch overhang, cedar door & Ruth's small rule card nailed beside it */}
          <rect x="136" y="316" width="144" height="214" fill="#120c07" stroke="#2c1e12" strokeWidth="6" />
          <rect x="150" y="330" width="116" height="196" fill="#22170e" />
          <rect x="292" y="392" width="22" height="28" fill="#dfd5be" opacity="0.88" />
          <rect x="108" y="250" width="20" height="280" fill="#18110b" />
          <rect x="322" y="250" width="20" height="280" fill="#18110b" />

          {/* warm glowing amber tollhouse window */}
          <circle cx="536" cy="390" r="240" fill="url(#lampglow)" opacity={0.44 * fl} />
          <rect x="442" y="320" width="188" height="140" fill="#ffb84d" opacity={0.86 * fl} />
          <rect x="442" y="320" width="188" height="140" fill="none" stroke="#160f09" strokeWidth="10" />
          <line x1="536" y1="320" x2="536" y2="460" stroke="#160f09" strokeWidth="8" />
          <line x1="442" y1="390" x2="630" y2="390" stroke="#160f09" strokeWidth="8" />
          {/* amber reflection cast onto snowdrift below window */}
          <ellipse cx="536" cy="560" rx="215" ry="34" fill="url(#lampglow)" opacity={0.36 * fl} />

          {/* hanging brass porch lantern */}
          <path d="M342 300 L382 300 L382 318" stroke="#0d1016" strokeWidth="6" fill="none" />
          <circle cx="382" cy="364" r="185" fill="url(#lampglow)" opacity={0.5 * fl} />
          <Lantern x={382} y={356} s={0.58} frame={frame} brass />

          {/* stacked firewood tucked under right eave */}
          {[0, 1, 2].map((row) =>
            [0, 1, 2, 3].map((col) => (
              <circle
                key={`fw${row}-${col}`}
                cx={668 + col * 19 + (row % 2) * 8}
                cy={512 - row * 15}
                r="9"
                fill="#332315"
                stroke="#140d07"
                strokeWidth="2"
              />
            ))
          )}

          {/* deep snowdrifts banked against tollhouse base */}
          <path d="M22 520 Q 120 486 240 526 Q 480 492 680 522 Q 760 488 820 528 V565 H22 Z" fill="#2a4361" />
        </g>

        {/* gently falling snow */}
        <SnowOverlay frame={frame} seed={439} count={58} windX={-1.8} fallY={2.4} rMin={1.4} rMax={3.0} opMax={0.48} />
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): close falling flakes */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <SnowOverlay frame={frame} seed={441} count={36} windX={-2.6} fallY={3.2} rMin={2.2} rMax={4.0} opMax={0.52} />
      </ParallaxLayer>

      {/* FG (1.72): blurred snow-laden foreground pine branches */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundWinterBranches frame={frame} variant="cabin" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): winter mist clearly drifting in front of the tollhouse & bridge */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={845} speed={0.54} op={0.28} scaleY={1.15} tint="#8da6c7" phase={1040} />
        <SoftFog frame={frame} y={695} speed={0.72} op={0.24} scaleY={1.0} tint="#a8c1df" phase={380} />
        <SoftFog frame={frame} y={540} speed={-0.42} op={0.16} scaleY={0.86} tint="#93accb" phase={1620} />
      </ParallaxLayer>
    </>
  );
};

// 4. TRACKS: Pale dawn snow yard with double ring of wet barefoot footprints & trail turning into square hobnailed boots toward the covered bridge
const Tracks25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getTracksCam(frame, dur);
  const fl = warmPulse(frame, 10);

  // Double circular ring of narrow barefoot footprints circling the tollhouse yard
  const outerRing = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const x = 960 + Math.cos(a) * 630;
    const y = 895 + Math.sin(a) * 168;
    const sc = 0.65 + ((y - 725) / 340) * 0.72;
    const rot = (a * 180) / Math.PI + 90;
    return { x, y, sc, rot, left: i % 2 === 0 };
  });

  const innerRing = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2 + 0.14;
    const x = 960 + Math.cos(a) * 572;
    const y = 895 + Math.sin(a) * 148;
    const sc = 0.6 + ((y - 745) / 300) * 0.65;
    const rot = (a * 180) / Math.PI + 90;
    return { x, y, sc, rot, left: i % 2 === 1 };
  });

  // Single trail leading out toward the covered bridge: first half barefoot, second half square hobnailed boots
  const bridgeTrail = Array.from({ length: 12 }, (_, i) => {
    const t = i / 11;
    const x = 1325 - t * 185 + Math.sin(t * 2.1) * 18;
    const y = 824 - t * 176;
    const sc = 1.0 - t * 0.44;
    const isBoot = t >= 0.45;
    return { x, y, sc, isBoot, left: i % 2 === 0 };
  });

  const renderBarefoot = (sc: number, left: boolean) => {
    const sx = left ? sc : -sc;
    return (
      <g transform={`scale(${sx} ${sc})`}>
        {/* narrow arched wet barefoot sole */}
        <path
          d="M-5 12 C -7 4 -5 -4 -6 -10 C -6 -15 4 -15 6 -10 C 7 -4 4 4 5 12 C 5 16 -4 16 -5 12 Z"
          fill="#07111d"
          opacity="0.88"
        />
        {/* five deep-pressed toe marks */}
        <circle cx="-4.5" cy="-16.5" r="2.2" fill="#07111d" opacity="0.92" />
        <circle cx="-1.2" cy="-18" r="1.8" fill="#07111d" opacity="0.9" />
        <circle cx="1.8" cy="-17.5" r="1.6" fill="#07111d" opacity="0.88" />
        <circle cx="4.4" cy="-16" r="1.4" fill="#07111d" opacity="0.86" />
        <circle cx="6.5" cy="-13.8" r="1.2" fill="#07111d" opacity="0.82" />
        {/* pale wet ice rim highlight */}
        <path d="M-4 10 C -5 2 -4 -4 -5 -9" stroke="#6f92b8" strokeWidth="1.4" fill="none" opacity="0.28" />
      </g>
    );
  };

  const renderHobnailBoot = (sc: number) => (
    <g transform={`scale(${sc})`}>
      {/* square-toed fore-sole */}
      <rect x="-8" y="-17" width="16" height="20" rx="2" fill="#060e18" opacity="0.92" />
      {/* separate square boot heel */}
      <rect x="-7" y="6" width="14" height="10" rx="1.5" fill="#060e18" opacity="0.92" />
      {/* tiny hobnail stud rim impressions */}
      {[-5, 0, 5].map((hx) => (
        <g key={hx} fill="#5c7ea6" opacity="0.35">
          <circle cx={hx} cy="-14" r="1.2" />
          <circle cx={hx} cy="-2" r="1.2" />
          <circle cx={hx} cy="12" r="1.1" />
        </g>
      ))}
    </g>
  );

  return (
    <>
      {/* FAR (0.15): cold pale pre-dawn winter sky, fading stars, low pale moon */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide fill="url(#dawnSky25d)" />
        <Stars seed={203} n={48} xMin={-360} xMax={2280} yMin={-180} yMax={380} />
        <Moon x={1510} y={185} r={62} op={0.74} />
        <CloudBand frame={frame} speed={0.15} op={0.38} />
      </ParallaxLayer>

      {/* MID (0.45): snow-dusted pine wall, icy Cedar Creek & distant red covered bridge in dawn fog */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <SnowPineBand
          seed={451}
          baseY={665}
          hMin={165}
          hMax={320}
          color="#0a1727"
          snowColor="#7d9ec2"
          snowOp={0.38}
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        {/* icy Cedar Creek glinting below the pines */}
        <path d="M-460 665 Q 520 638 1160 668 T 2380 652 V715 H-460 Z" fill="url(#iceCreekGrad)" opacity="0.62" />

        {/* Distant red covered bridge waiting across the dawn fog at the end of the diverging trail */}
        <g transform="translate(995 548)" opacity="0.88">
          <polygon points="0,48 118,0 236,48" fill="#8ca8c7" />
          <polygon points="118,4 236,48 410,58 345,16" fill="#7c98b8" opacity="0.85" />
          <rect x="18" y="48" width="200" height="82" fill="#3b1514" />
          <polygon points="218,48 395,58 395,126 218,130" fill="#2c0f0f" />
          {/* dark bridge mouth */}
          <rect x="74" y="64" width="88" height="66" fill="#060b12" />
        </g>

        <SoftFog frame={frame} y={660} speed={0.26} op={0.3} scaleY={1.0} tint="#9db6d4" phase={510} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): closer dark pine border on flanks */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <SnowPineBand
          seed={452}
          baseY={720}
          hMin={210}
          hMax={370}
          color="#06101b"
          snowColor="#7292b5"
          snowOp={0.3}
          density={32}
          xMin={-460}
          xMax={440}
          bottomY={1380}
        />
        <SnowPineBand
          seed={453}
          baseY={720}
          hMin={210}
          hMax={370}
          color="#06101b"
          snowColor="#7292b5"
          snowOp={0.3}
          density={32}
          xMin={1540}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={715} speed={-0.32} op={0.24} scaleY={0.94} tint="#a6bfd9" phase={1120} />
      </ParallaxLayer>

      {/* MAIN (1.0): pale dawn snow clearing with double ring of wet barefoot prints + trail becoming hobnailed boots toward bridge */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="-460" y="675" width="2840" height="740" fill="url(#snowFieldGrad)" />
        {/* pale dawn snow sheen */}
        <ellipse cx="960" cy="890" rx="940" ry="235" fill="#324e70" opacity="0.6" />
        <ellipse cx="960" cy="895" rx="650" ry="175" fill="#3e5d82" opacity="0.36" />

        {/* subtle snow trough marking the double ring around the tollhouse yard */}
        <ellipse cx="960" cy="895" rx="630" ry="168" fill="none" stroke="#132236" strokeWidth="10" opacity="0.32" />
        <ellipse cx="960" cy="895" rx="572" ry="148" fill="none" stroke="#132236" strokeWidth="8" opacity="0.28" />

        {/* double unbroken ring of wet barefoot footprints */}
        {outerRing.map((p, i) => (
          <g key={`o${i}`} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`}>
            {renderBarefoot(p.sc, p.left)}
          </g>
        ))}
        {innerRing.map((p, i) => (
          <g key={`n${i}`} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`}>
            {renderBarefoot(p.sc * 0.92, p.left)}
          </g>
        ))}

        {/* single trail leaving the ring straight toward the bridge: barefoot -> square hobnailed boots */}
        {bridgeTrail.map((p, i) => (
          <g
            key={`t${i}`}
            transform={`translate(${p.x + (p.left ? -10 : 10) * p.sc} ${p.y}) rotate(-34)`}
          >
            {p.isBoot ? renderHobnailBoot(p.sc * 1.05) : renderBarefoot(p.sc, p.left)}
          </g>
        ))}

        {/* tollhouse porch corner post & warm amber lantern illuminating foreground snow & wet footprints */}
        <g transform="translate(260 470)">
          <rect x="-24" y="0" width="48" height="580" fill="#1a120b" stroke="#0b0704" strokeWidth="4" />
          <rect x="-240" y="385" width="260" height="22" fill="#21170e" />
          <path d="M24 120 L92 120 L92 142" stroke="#0d1118" strokeWidth="7" fill="none" />
          <circle cx="92" cy="196" r="245" fill="url(#lampglow)" opacity={0.46 * fl} />
          <Lantern x={92} y={188} s={0.78} frame={frame} brass />
          <ellipse cx="185" cy="435" rx="220" ry="52" fill="url(#lampglow)" opacity={0.28 * fl} />
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): light drifting dawn snow */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <SnowOverlay frame={frame} seed={459} count={42} windX={-2.8} fallY={1.8} rMin={1.5} rMax={3.2} opMax={0.42} />
      </ParallaxLayer>

      {/* FG (1.72): blurred snow-crusted branches framing sides */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundWinterBranches frame={frame} variant="tracks" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): low pale dawn fog drifting across the footprint ring */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={880} speed={0.58} op={0.28} scaleY={1.12} tint="#9db5d4" phase={780} />
        <SoftFog frame={frame} y={740} speed={-0.44} op={0.22} scaleY={0.95} tint="#b2c8e3" phase={240} />
      </ParallaxLayer>
    </>
  );
};

// 5. INTERIOR: Tollhouse interior, lantern on table, open toll ledger, frosted window with tall keeper shape outside
const Interior25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getInteriorCam(frame, dur);
  const fl = warmPulse(frame, 8);

  return (
    <>
      {/* FAR (0.15): outside night sky & moon visible through frosted tollhouse window */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <rect x="-460" y="-280" width="2840" height="1640" fill="#0d192b" />
        <Stars seed={204} n={40} xMin={120} xMax={820} yMin={80} yMax={420} />
        <Moon x={345} y={240} r={28} op={0.8} />
      </ParallaxLayer>

      {/* MID (0.45): snowy pines, fog & tall faceless bridge keeper in wide-brim hat & long coat outside window */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <SnowPineBand
          seed={461}
          baseY={665}
          hMin={135}
          hMax={230}
          color="#07111e"
          snowColor="#6c8cb0"
          snowOp={0.35}
          density={38}
          xMin={120}
          xMax={860}
          bottomY={780}
        />
        <rect x="140" y="640" width="720" height="140" fill="#213752" />
        {/* pale fog pressing against the glass behind the keeper */}
        <ellipse cx="520" cy="480" rx="220" ry="185" fill="#90aac9" opacity="0.24" filter="url(#fogBlur25d)" />
        {/* tall silent keeper standing right outside the frosted window counting panes */}
        <KeeperSilhouette
          x={525}
          y={555}
          scale={1.08}
          bodyColor="#04080e"
          rimColor="#9db8d6"
          headTilt={3}
          tapFinger
          frame={frame}
        />
        <SnowOverlay frame={frame} seed={463} count={32} windX={-3.5} fallY={2.8} rMin={1.5} rMax={2.8} opMax={0.48} />
      </ParallaxLayer>

      {/* MAIN (1.0): dark tollhouse walls with frosted window cutout, clock at 02:00, Ruth Calloway's rule card, woodstove, open toll ledger & lantern */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* tollhouse timber walls surrounding the window aperture (x=250..720, y=145..690) */}
        <rect x="-460" y="-280" width="2840" height="425" fill="#130e09" />
        <rect x="-460" y="690" width="2840" height="720" fill="#130e09" />
        <rect x="-460" y="145" width="710" height="545" fill="#130e09" />
        <rect x="720" y="145" width="1660" height="545" fill="#130e09" />
        {/* horizontal timber planking */}
        {Array.from({ length: 10 }, (_, i) => {
          const ly = 60 + i * 90;
          return (
            <g key={i}>
              <rect x="-460" y={ly} width="710" height="5" fill="#090604" />
              <rect x="720" y={ly} width="1660" height="5" fill="#090604" />
              {ly < 145 || ly > 690 ? <rect x="250" y={ly} width="470" height="5" fill="#090604" /> : null}
            </g>
          );
        })}
        {/* wide tollhouse floorboards */}
        <rect x="-460" y="880" width="2840" height="500" fill="#160f09" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <rect key={`f${i}`} x={-200 + i * 310} y="880" width="5" height="500" fill="#090603" />
        ))}

        {/* frosted glass sheen with heavy corner frost — frost refuses to form where keeper's face should be */}
        <rect x="250" y="145" width="470" height="545" fill="#9bb8d9" opacity={0.11 + 0.02 * Math.sin(frame * 0.03)} />
        <path d="M250 145 H360 Q 290 215 250 280 Z" fill="#c7dcf2" opacity="0.22" />
        <path d="M720 145 H610 Q 675 210 720 275 Z" fill="#c7dcf2" opacity="0.22" />
        <path d="M250 690 H375 Q 305 630 250 560 Z" fill="#c7dcf2" opacity="0.24" />
        <path d="M720 690 H600 Q 670 625 720 555 Z" fill="#c7dcf2" opacity="0.24" />
        {/* mullions */}
        <rect x="478" y="145" width="14" height="545" fill="#140e08" />
        <rect x="250" y="410" width="470" height="14" fill="#140e08" />
        {/* heavy dark curtain pinned aside on left edge */}
        <path d="M236 130 H348 Q 318 415 344 705 H236 Z" fill="#1b191c" stroke="#0c0b0d" strokeWidth="4" />
        <rect x="236" y="128" width="498" height="578" fill="none" stroke="#080503" strokeWidth="18" />

        {/* tollhouse wall clock reading 02:00 (when the bell struck eleven times) */}
        <circle cx="965" cy="275" r="74" fill="#dfd7c4" stroke="#2c2012" strokeWidth="12" />
        <path d="M965 275 L965 224 M965 275 L1004 252" stroke="#14100b" strokeWidth="7" strokeLinecap="round" />
        <circle cx="965" cy="275" r="6" fill="#14100b" />

        {/* Ruth Calloway's pencil-written three-rule card nailed to timber wall */}
        <g transform="translate(875 405) rotate(-1.5)">
          <rect x="0" y="0" width="182" height="226" rx="4" fill="#e5dcc5" stroke="#362a1d" strokeWidth="5" />
          <circle cx="91" cy="14" r="6" fill="#464d57" />
          <rect x="24" y="36" width="134" height="10" fill="#2c241b" opacity="0.85" />
          <line x1="22" y1="74" x2="158" y2="74" stroke="#3c3328" strokeWidth="4" />
          <line x1="22" y1="102" x2="146" y2="102" stroke="#3c3328" strokeWidth="3.5" />
          <line x1="22" y1="136" x2="158" y2="136" stroke="#3c3328" strokeWidth="4" />
          <line x1="22" y1="164" x2="142" y2="164" stroke="#3c3328" strokeWidth="3.5" />
          <line x1="38" y1="198" x2="144" y2="198" stroke="#8f2422" strokeWidth="4" />
        </g>

        {/* cast-iron woodstove on far right with warm amber ember glow */}
        <g transform="translate(1690 480)">
          <rect x="52" y="-320" width="38" height="330" fill="#0d0e11" />
          <rect x="0" y="0" width="145" height="260" rx="8" fill="#14161a" stroke="#08090b" strokeWidth="5" />
          <rect x="18" y="260" width="16" height="90" fill="#0c0d10" />
          <rect x="110" y="260" width="16" height="90" fill="#0c0d10" />
          <circle cx="72" cy="128" r="145" fill="url(#lampglow)" opacity={0.34 * fl} />
          {[0, 1, 2, 3].map((s) => (
            <rect
              key={s}
              x={30 + s * 24}
              y="98"
              width="12"
              height="62"
              rx="3"
              fill="#ffb84d"
              opacity={0.78 * fl}
            />
          ))}
        </g>

        {/* oak tollhouse desk, open bridge toll ledger (two wide ruled pages), tin mug & brass storm lantern */}
        <rect x="1105" y="660" width="585" height="28" fill="#21150b" />
        <rect x="1145" y="688" width="26" height="212" fill="#170e06" />
        <rect x="1620" y="688" width="26" height="212" fill="#170e06" />

        {/* open bridge toll ledger illuminated by lantern */}
        <g transform="translate(1155 612)">
          <polygon points="0,48 118,22 248,48 134,64" fill="#2d1e12" />
          {/* left ledger page */}
          <polygon points="8,44 116,18 124,46 18,58" fill="#e6dcc4" stroke="#857154" strokeWidth="2" />
          {/* right ledger page */}
          <polygon points="118,18 238,40 226,56 124,46" fill="#dfd2b4" stroke="#857154" strokeWidth="2" />
          {/* ink ruled lines & crossed names */}
          <line x1="32" y1="42" x2="108" y2="28" stroke="#423424" strokeWidth="2.2" />
          <line x1="36" y1="49" x2="112" y2="35" stroke="#8f2522" strokeWidth="2" />
          <line x1="134" y1="28" x2="210" y2="42" stroke="#423424" strokeWidth="2.2" />
          <line x1="130" y1="36" x2="202" y2="48" stroke="#8f2522" strokeWidth="2" />
        </g>

        {/* tin mug */}
        <rect x="1420" y="618" width="36" height="42" rx="3" fill="#4e5c6b" stroke="#1b2229" strokeWidth="3" />
        <Lantern x={1535} y={530} s={1.26} frame={frame} brass />
      </ParallaxLayer>

      {/* FG (1.72): blurred dark ceiling timber & side wall post */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <rect x="-360" y="-220" width="2640" height="175" fill="#070504" opacity="0.92" />
        <rect x="-360" y="-220" width="165" height="1540" fill="#070504" opacity="0.92" />
        <rect x="1930" y="-220" width="220" height="1540" fill="#070504" opacity="0.92" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): subtle drifting indoor winter chill haze */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={810} speed={0.28} op={0.12} scaleY={0.9} tint="#9aa9bd" phase={400} />
      </ParallaxLayer>
    </>
  );
};

// 6. DOOR: Tollhouse door from inside, heavy iron bar dropped across it, pale amber light under door seam
const Door25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getDoorCam(frame, dur);
  const fl = warmPulse(frame, 12);

  return (
    <>
      {/* FAR (0.15): pale misty winter dark outside upper frosted door pane */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <rect x="-460" y="-280" width="2840" height="1640" fill="#0f1722" />
      </ParallaxLayer>

      {/* MAIN (1.0): dim tollhouse entry walls, heavy cedar door, forged iron bar, Ruth's card, pale cold amber seam & threshold light */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* interior cedar wall siding */}
        <rect x="-460" y="-280" width="2840" height="1640" fill="#140f0a" />
        {Array.from({ length: 22 }, (_, i) => (
          <rect key={i} x={-320 + i * 120} y="-280" width="5" height="1640" fill="#0a0704" />
        ))}
        <rect x="-460" y="990" width="2840" height="420" fill="#100b07" />

        {/* heavy timber door frame */}
        <rect x="646" y="54" width="628" height="1018" fill="#080603" />
        <rect x="666" y="66" width="570" height="994" fill="#261a10" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={700 + i * 136} y="66" width="6" height="994" fill="#150d06" />
        ))}

        {/* frosted upper door window pane with tall wide-brimmed keeper shadow standing right on the porch */}
        <rect x="756" y="130" width="388" height="230" fill="#21344c" stroke="#120c07" strokeWidth="10" />
        <g opacity="0.62">
          {/* faint wide-brimmed hat & broad coat shoulders behind frosted glass */}
          <ellipse cx="952" cy="212" rx="108" ry="18" fill="#060c14" />
          <path d="M896 208 L908 148 Q 952 138 996 148 L1008 208 Z" fill="#060c14" />
          <ellipse cx="952" cy="242" rx="34" ry="40" fill="#04080e" />
          <path d="M840 360 Q 868 282 952 274 Q 1036 282 1064 360 Z" fill="#050a11" />
        </g>
        <line x1="950" y1="130" x2="950" y2="360" stroke="#140d07" strokeWidth="8" />
        <line x1="756" y1="245" x2="1144" y2="245" stroke="#140d07" strokeWidth="8" />

        {/* heavy horizontal wooden cross-braces */}
        <rect x="688" y="405" width="526" height="34" fill="#1c130b" />
        <rect x="688" y="845" width="526" height="34" fill="#1c130b" />

        {/* frost-rimed iron strap hinges */}
        <rect x="666" y="455" width="175" height="22" rx="4" fill="#151b22" />
        <rect x="666" y="795" width="175" height="22" rx="4" fill="#151b22" />

        {/* HEAVY FORGED IRON BAR dropped across full width of the tollhouse door into jamb brackets */}
        <g>
          {/* left & right iron drop brackets mounted to doorframe */}
          <rect x="614" y="532" width="58" height="84" rx="5" fill="#11161d" stroke="#06080b" strokeWidth="3" />
          <rect x="1234" y="532" width="58" height="84" rx="5" fill="#11161d" stroke="#06080b" strokeWidth="3" />
          {/* solid forged iron crossbar */}
          <rect x="606" y="556" width="694" height="36" rx="4" fill="#1e2630" stroke="#080b0f" strokeWidth="4" />
          {/* metallic highlight edge & rivets */}
          <line x1="616" y1="564" x2="1290" y2="564" stroke="#6d849e" strokeWidth="2.5" opacity="0.45" />
          <circle cx="642" cy="548" r="5" fill="#3a4757" />
          <circle cx="642" cy="602" r="5" fill="#3a4757" />
          <circle cx="1264" cy="548" r="5" fill="#3a4757" />
          <circle cx="1264" cy="602" r="5" fill="#3a4757" />
        </g>

        {/* frost crystals clinging along right door seam */}
        <path
          d="M1236 72 L1222 140 L1234 245 L1218 390 L1232 560 L1220 760 L1234 960"
          stroke="#9ec0e0"
          strokeWidth="4"
          fill="none"
          opacity="0.34"
        />

        {/* Ruth Calloway's three-rule card nailed beside the tollhouse door */}
        <g transform="translate(1335 355)">
          <rect x="0" y="0" width="188" height="238" rx="4" fill="#dfd5be" stroke="#2a2219" strokeWidth="5" />
          <circle cx="94" cy="14" r="6" fill="#464d57" />
          <line x1="22" y1="54" x2="164" y2="54" stroke="#221d17" strokeWidth="4" />
          <line x1="22" y1="106" x2="152" y2="106" stroke="#221d17" strokeWidth="4" />
          <line x1="22" y1="158" x2="160" y2="158" stroke="#221d17" strokeWidth="4" />
          <line x1="36" y1="198" x2="150" y2="198" stroke="#942624" strokeWidth="4" />
        </g>

        {/* steady cold pale amber light gathering beneath door threshold and along vertical seam */}
        <rect
          x="1234"
          y="66"
          width="24"
          height="994"
          fill="#ffdf94"
          opacity={0.58 + 0.14 * fl}
        />
        <polygon points="1258,66 1430,165 1430,1060 1258,1060" fill="url(#doorSpill)" opacity={0.48 * fl} />
        <ellipse
          cx="960"
          cy="1064"
          rx="420"
          ry="44"
          fill="url(#coldAmberGlow)"
          opacity={0.62 + 0.16 * fl}
        />
        <rect
          x="652"
          y="1052"
          width="616"
          height="16"
          fill="#ffe49e"
          opacity={0.68 + 0.16 * fl}
        />

        {/* warm brass storm lantern hanging on interior wall at left */}
        <Lantern x={335} y={435} s={1.06} frame={frame} brass />
      </ParallaxLayer>

      {/* FG (1.72): blurred dark entry doorway frame posts */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <rect x="-360" y="-220" width="190" height="1540" fill="#060403" opacity="0.94" />
        <rect x="1905" y="-220" width="240" height="1540" fill="#060403" opacity="0.94" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): cold mist creeping across the threshold floor */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={960} speed={0.42} op={0.22} scaleY={0.88} tint="#9ab4d4" phase={700} />
        <SoftFog frame={frame} y={760} speed={-0.28} op={0.12} scaleY={0.8} tint="#8fa8c7" phase={140} />
      </ParallaxLayer>
    </>
  );
};

// 7. FOREST: Foggy Cedar Creek pines, partly frozen creek, distant bobbing lantern & converging barefoot/boot tracks
const Forest25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getForestCam(frame, dur);
  const fl = warmPulse(frame, 15);
  const bobX = Math.sin(frame * 0.028) * 14;
  const bobY = Math.cos(frame * 0.045) * 9;

  return (
    <>
      {/* FAR (0.15): deep night sky, stars, pale moon */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={205} n={78} xMin={-360} xMax={2280} yMin={-180} yMax={480} />
        <Moon x={1490} y={175} r={58} />
        <CloudBand frame={frame} speed={0.16} op={0.36} />
      </ParallaxLayer>

      {/* MID (0.45): tall distant snow-draped pines + distant bobbing lantern ahead in the gap */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <SnowPineBand
          seed={471}
          baseY={785}
          hMin={360}
          hMax={640}
          color="#0a1626"
          snowColor="#6e8fb5"
          snowOp={0.34}
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        {/* distant bobbing amber lantern luring travelers toward the far end of the span */}
        <g transform={`translate(${1240 + bobX} ${645 + bobY})`}>
          <circle cx="0" cy="0" r="105" fill="url(#coldAmberGlow)" opacity={0.64 * fl} />
          <rect x="-8" y="-12" width="16" height="24" rx="3" fill="#090d14" />
          <rect x="-5" y="-8" width="10" height="16" rx="2" fill="#ffb84d" opacity={0.94 * fl} />
          <circle cx="0" cy="0" r="4.5" fill="#fff8dc" />
        </g>
        <SoftFog frame={frame} y={715} speed={0.44} op={0.28} scaleY={0.98} tint="#89a3c4" phase={260} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): dense mid-ground pines leaning close along Cedar Creek */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <SnowPineBand
          seed={472}
          baseY={910}
          hMin={320}
          hMax={560}
          color="#06101c"
          snowColor="#6383a8"
          snowOp={0.28}
          density={34}
          xMin={-460}
          xMax={760}
          bottomY={1380}
        />
        <SnowPineBand
          seed={473}
          baseY={910}
          hMin={320}
          hMax={560}
          color="#06101c"
          snowColor="#6383a8"
          snowOp={0.28}
          density={34}
          xMin={1220}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={810} speed={-0.38} op={0.24} scaleY={1.0} tint="#9bb5d4" phase={960} />
      </ParallaxLayer>

      {/* MAIN (1.0): snowbanks, partly frozen Cedar Creek with dark open channel & shelf ice, converging bootprints & barefoot tracks */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="-460" y="795" width="2840" height="620" fill="url(#snowFieldGrad)" />
        {/* partly frozen Cedar Creek ice shelves */}
        <path
          d="M1160 795 Q 980 865 890 950 Q 790 1050 640 1380 H1120 Q 1140 1065 1175 945 Q 1205 855 1275 795 Z"
          fill="url(#iceCreekGrad)"
          opacity="0.86"
        />
        {/* dark muttering open water ribbon beneath thin broken ice */}
        <path
          d="M1198 810 Q 1082 885 1010 970 Q 935 1075 840 1380 H955 Q 1025 1095 1090 975 Q 1145 885 1228 810 Z"
          fill="#071220"
          opacity="0.88"
        />
        {/* subtle ice fracture lines & cold water glint */}
        <path
          d="M950 920 L1045 965 L1015 1045 M905 1030 L980 1095 L945 1185 M1115 950 L1155 1005"
          stroke="#b6d0eb"
          strokeWidth="2.5"
          fill="none"
          opacity="0.42"
        />

        {/* converging bootprints & barefoot tracks emerging from both treelines, all walking forward — none back */}
        {[
          { x: 540, y: 1030, rot: 28, boot: true },
          { x: 625, y: 982, rot: 26, boot: false },
          { x: 715, y: 940, rot: 24, boot: true },
          { x: 805, y: 902, rot: 20, boot: false },
          { x: 895, y: 872, rot: 16, boot: true },
          { x: 1410, y: 992, rot: -28, boot: false },
          { x: 1330, y: 944, rot: -25, boot: true },
          { x: 1245, y: 904, rot: -22, boot: false },
          { x: 1168, y: 874, rot: -18, boot: true },
        ].map((tr, i) => (
          <g key={i} transform={`translate(${tr.x} ${tr.y}) rotate(${tr.rot})`}>
            {tr.boot ? (
              <>
                <rect x="-6" y="-12" width="12" height="14" rx="2" fill="#07101c" opacity="0.86" />
                <rect x="-5" y="4" width="10" height="7" rx="1" fill="#07101c" opacity="0.86" />
              </>
            ) : (
              <>
                <ellipse cx="0" cy="0" rx="4.5" ry="11" fill="#07101c" opacity="0.84" />
                <circle cx="-2.5" cy="-12.5" r="1.5" fill="#07101c" opacity="0.85" />
                <circle cx="0.5" cy="-13.5" r="1.3" fill="#07101c" opacity="0.85" />
                <circle cx="3" cy="-12.5" r="1.1" fill="#07101c" opacity="0.82" />
              </>
            )}
          </g>
        ))}

        {/* towering close dark pine trunks framing the creek trail */}
        {[185, 420, 1525, 1750].map((tx, i) => (
          <g key={tx}>
            <rect x={tx} y="-140" width={54 + (i % 2) * 16} height="1320" fill="#050b13" />
            <rect x={tx + 4} y="-140" width="7" height="1320" fill="#5e7fa6" opacity="0.22" />
          </g>
        ))}

        {/* warm hand-held lantern spill washing across lower-left snow & closest trunk */}
        <circle cx="290" cy="885" r="360" fill="url(#lampglow)" opacity={0.34 * fl} />
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): swirling sideways forest snow */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <SnowOverlay frame={frame} seed={479} count={72} windX={-7.8} fallY={3.5} streakLen={2.2} rMin={1.5} rMax={3.3} opMax={0.5} />
      </ParallaxLayer>

      {/* FG (1.72): blurred snow-heavy foreground pine branches moving fastest */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundWinterBranches frame={frame} variant="forest" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): dense forest fog rolling clearly across the trees */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={890} speed={0.62} op={0.3} scaleY={1.14} tint="#8ea7c7" phase={620} />
        <SoftFog frame={frame} y={670} speed={-0.48} op={0.24} scaleY={1.0} tint="#a8c1df" phase={1420} />
      </ParallaxLayer>
    </>
  );
};

// 8. BRIDGE: Long red covered bridge over foggy Cedar Creek, dark mouth, side lattice, center suspended lantern, tall keeper with palm up, small figure & subtle faces under ice
const Bridge25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getBridgeCam(frame, dur);
  const fl = warmPulse(frame, 17);
  const lanternHover = Math.sin(frame * 0.04) * 5;

  return (
    <>
      {/* FAR (0.15): stormy night sky, large shrouded moon, drifting storm clouds & Cedar Gap ridge */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={206} n={56} xMin={-360} xMax={2280} yMin={-180} yMax={420} />
        <Moon x={960} y={175} r={78} op={0.72} />
        <CloudBand frame={frame} speed={0.28} op={0.46} />
        <path
          d="M-460 640 L180 490 L640 570 L960 475 L1340 565 L1820 485 L2380 620 V1380 H-460 Z"
          fill="#0a1626"
        />
      </ParallaxLayer>

      {/* MID (0.45): snowy pines enclosing the Cedar Creek ravine + long red covered bridge body spanning across the foggy gap */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <SnowPineBand
          seed={481}
          baseY={755}
          hMin={190}
          hMax={380}
          color="#081322"
          snowColor="#6c8cb0"
          snowOp={0.34}
          density={44}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        {/* Foggy valley mist under the bridge span */}
        <SoftFog frame={frame} y={760} speed={0.48} op={0.34} scaleY={1.12} tint="#93aecf" phase={340} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): The long red covered bridge spanning foggy Cedar Creek, snow-loaded roof, exterior side lattice & dark receding timber tunnel */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        {/* icy Cedar Creek visible beneath bridge piers & ravine banks */}
        <rect x="-460" y="795" width="2840" height="620" fill="url(#snowFieldGrad)" />
        <path
          d="M-460 885 Q 320 825 960 865 Q 1580 905 2380 825 V1400 H-460 Z"
          fill="url(#iceCreekGrad)"
          opacity="0.82"
        />
        {/* stone bridge piers standing in the partly frozen creek */}
        <rect x="435" y="770" width="115" height="230" fill="#17212d" stroke="#090e15" strokeWidth="4" />
        <rect x="1370" y="770" width="115" height="230" fill="#17212d" stroke="#090e15" strokeWidth="4" />
        <rect x="1790" y="745" width="95" height="220" fill="#131c27" stroke="#080c12" strokeWidth="4" />

        {/* long exterior red timber bridge flank receding across the ravine to the right */}
        <polygon points="1455,340 2180,430 2180,745 1455,788" fill="url(#bridgeRedGrad)" stroke="#140505" strokeWidth="5" />
        {/* vertical weathered red boards on exterior span */}
        {Array.from({ length: 16 }, (_, i) => (
          <line
            key={`eb${i}`}
            x1={1490 + i * 44}
            y1={345 + i * 5.2}
            x2={1490 + i * 44}
            y2={785 - i * 2.5}
            stroke="#1b0707"
            strokeWidth="3"
            opacity="0.65"
          />
        ))}
        {/* long snow-loaded exterior bridge roof receding into white dark */}
        <polygon points="960,152 1995,305 2205,432 1455,342" fill="#9fb9d6" opacity="0.92" />
        <polygon points="960,174 1995,322 2190,432 1455,346" fill="#c6daf0" opacity="0.54" />
        {/* exterior side lattice strip letting moonlit creek fog show through */}
        <polygon points="1515,435 2125,496 2125,574 1515,534" fill="#0a1626" opacity="0.9" />
        {Array.from({ length: 14 }, (_, i) => {
          const lx = 1525 + i * 42;
          return (
            <g key={`elat${i}`} stroke="#421413" strokeWidth="4" opacity="0.92">
              <line x1={lx} y1={436 + i * 4} x2={lx + 42} y2={534 + i * 2.8} />
              <line x1={lx + 42} y1={436 + i * 4} x2={lx} y2={534 + i * 2.8} />
            </g>
          );
        })}

        {/* Main front red gable facade of the Cedar Gap covered bridge */}
        <polygon points="395,345 960,150 1525,345" fill="url(#bridgeRedGrad)" stroke="#160606" strokeWidth="5" />
        {/* heavy snow cap along pitched front eaves */}
        <path d="M372 344 L960 136 L1548 344 L1516 358 L960 172 L404 358 Z" fill="#a8c2de" />
        <path d="M396 346 L960 156 L1524 346 L1504 354 L960 174 L416 354 Z" fill="#cfe0f2" opacity="0.6" />
        {/* red side portal piers framing the dark mouth */}
        <rect x="428" y="345" width="128" height="450" fill="url(#bridgeRedGrad)" stroke="#150606" strokeWidth="4" />
        <rect x="1364" y="345" width="128" height="450" fill="url(#bridgeRedGrad)" stroke="#150606" strokeWidth="4" />
        {[0, 1, 2, 3].map((b) => (
          <g key={`pb${b}`} stroke="#1e0808" strokeWidth="2.5" opacity="0.65">
            <line x1={456 + b * 28} y1="345" x2={456 + b * 28} y2="795" />
            <line x1={1392 + b * 28} y1="345" x2={1392 + b * 28} y2="795" />
          </g>
        ))}

        {/* cavernous dark mouth of the covered bridge stretching away into impossible foggy length */}
        <rect x="556" y="345" width="808" height="450" fill="#05080f" />
        {/* receding interior red-dark timber tunnel walls */}
        <polygon points="556,345 770,455 770,695 556,795" fill="url(#bridgeRedDark)" />
        <polygon points="1364,345 1150,455 1150,695 1364,795" fill="url(#bridgeRedDark)" />
        {/* interior side lattice openings showing pale moonlit creek fog outside */}
        <polygon points="592,435 748,492 748,572 592,548" fill="#182b44" opacity="0.72" />
        <polygon points="1328,435 1172,492 1172,572 1328,548" fill="#182b44" opacity="0.72" />
        {[0, 1, 2, 3, 4].map((k) => (
          <g key={`ilat${k}`} stroke="#1b0909" strokeWidth="4">
            <line x1={600 + k * 30} y1={438 + k * 11} x2={630 + k * 30} y2={552 + k * 4} />
            <line x1={630 + k * 30} y1={438 + k * 11} x2={600 + k * 30} y2={552 + k * 4} />
            <line x1={1320 - k * 30} y1={438 + k * 11} x2={1290 - k * 30} y2={552 + k * 4} />
            <line x1={1290 - k * 30} y1={438 + k * 11} x2={1320 - k * 30} y2={552 + k * 4} />
          </g>
        ))}
        {/* receding heavy overhead timber rafters & bridge planks */}
        {[0, 1, 2, 3, 4].map((k) => {
          const t = k / 4;
          const xL = 556 + t * 214;
          const xR = 1364 - t * 214;
          const yT = 345 + t * 110;
          return (
            <g key={`raf${k}`}>
              <line x1={xL} y1={yT} x2={xR} y2={yT} stroke="#1a110b" strokeWidth={12 - k * 2} />
              <line x1={xL} y1={yT} x2={xL} y2={795 - t * 100} stroke="#140c07" strokeWidth={10 - k * 1.5} />
              <line x1={xR} y1={yT} x2={xR} y2={795 - t * 100} stroke="#140c07" strokeWidth={10 - k * 1.5} />
            </g>
          );
        })}
        {/* far white-dark fog opening at the endless end of the span */}
        <rect x="770" y="455" width="380" height="240" fill="#182a42" opacity="0.58" />
        <ellipse cx="960" cy="575" rx="230" ry="125" fill="#8ca8c7" opacity="0.22" filter="url(#fogBlur25d)" />
        {/* timber plank bridge deck */}
        <polygon points="556,795 770,695 1150,695 1364,795" fill="#15100c" />
        {Array.from({ length: 10 }, (_, k) => {
          const t = k / 9;
          const y = 695 + t * 100;
          const xL = 770 - t * 214;
          const xR = 1150 + t * 214;
          return <line key={`pl${k}`} x1={xL} y1={y} x2={xR} y2={y} stroke="#0a0705" strokeWidth="3" />;
        })}
        <SoftFog frame={frame} y={795} speed={-0.42} op={0.28} scaleY={0.96} tint="#9eb7d6" phase={1080} />
      </ParallaxLayer>

      {/* MAIN (1.0): Sharp focal subject — hanging center lantern, small figure (Ellis), towering keeper with palm up, snowy bridge deck approach & subtle faces under creek ice */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* Subtle pale faces turned upward beneath the translucent creek ice on lower flanks */}
        {[
          { x: 280, y: 920, r: 22, op: 0.16 },
          { x: 355, y: 965, r: 19, op: 0.14 },
          { x: 1585, y: 912, r: 24, op: 0.17 },
          { x: 1665, y: 958, r: 20, op: 0.15 },
          { x: 1510, y: 978, r: 18, op: 0.13 },
        ].map((fc, i) => (
          <g key={`iceface${i}`} transform={`translate(${fc.x} ${fc.y})`} opacity={fc.op}>
            <ellipse cx="0" cy="0" rx={fc.r * 0.85} ry={fc.r * 1.1} fill="#b7cfe8" />
            <ellipse cx={-fc.r * 0.28} cy={-fc.r * 0.15} rx={fc.r * 0.16} ry={fc.r * 0.12} fill="#0c1a2b" />
            <ellipse cx={fc.r * 0.28} cy={-fc.r * 0.15} rx={fc.r * 0.16} ry={fc.r * 0.12} fill="#0c1a2b" />
            <ellipse cx="0" cy={fc.r * 0.35} rx={fc.r * 0.18} ry={fc.r * 0.14} fill="#0c1a2b" />
          </g>
        ))}
        {/* ice crack glints crossing over the frozen creek */}
        <path
          d="M210 905 L395 945 L340 1015 M1495 900 L1645 935 L1575 1010"
          stroke="#b8d2ec"
          strokeWidth="2.4"
          fill="none"
          opacity="0.34"
        />

        {/* snow-dusted timber bridge approach planks at bottom center */}
        <polygon points="480,1080 556,795 1364,795 1440,1080" fill="#18120d" />
        <polygon points="520,1080 578,805 660,805 630,1080" fill="#2c4461" opacity="0.55" />
        <polygon points="1290,1080 1260,805 1342,805 1400,1080" fill="#2c4461" opacity="0.55" />

        {/* warm amber light pool cast across center bridge planks */}
        <ellipse cx="960" cy="765" rx="280" ry="38" fill="url(#lampglow)" opacity={0.38 * fl} />

        {/* small human figure (Ellis) stopped at exact center facing the suspended lantern & keeper */}
        <g transform="translate(835 678)">
          <ellipse cx="0" cy="86" rx="26" ry="7" fill="#03060c" opacity="0.7" />
          {/* winter coat & upright silhouette */}
          <ellipse cx="0" cy="-42" rx="12" ry="15" fill="#060c14" />
          <path d="M-20 -24 Q 0 -30 20 -24 L25 46 L-25 46 Z" fill="#060c14" />
          <rect x="-15" y="44" width="11" height="42" fill="#050910" />
          <rect x="4" y="44" width="11" height="42" fill="#050910" />
          {/* warm amber rim light from the suspended lantern onto Ellis's coat */}
          <path d="M18 -22 L23 44" stroke="#ffb84d" strokeWidth="2.5" opacity={0.48 * fl} />
        </g>

        {/* tall Bridge Keeper silhouette, tall as the bridge timbers, coat brushing planks, extended arm palm up waiting for the toll */}
        <KeeperSilhouette
          x={1108}
          y={606}
          scale={1.14}
          bodyColor="#03070d"
          rimColor="#ffb84d"
          headTilt={-4}
          palmUp
          flipX
          frame={frame}
        />

        {/* single amber storm lantern hanging in empty air at exact center of the span */}
        <g transform={`translate(960 ${602 + lanternHover})`}>
          <circle cx="0" cy="18" r="175" fill="url(#lampglow)" opacity={0.58 * fl} />
          <Lantern x={0} y={0} s={0.56} frame={frame} brass />
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): blowing blizzard streaks sweeping across the covered bridge mouth */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <SnowOverlay frame={frame} seed={489} count={82} windX={-10.5} fallY={4.0} streakLen={2.8} rMin={1.5} rMax={3.4} opMax={0.54} />
      </ParallaxLayer>

      {/* FG (1.72): blurred dark winter pine limbs moving fastest at outer edges */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundWinterBranches frame={frame} variant="bridge" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): layered silver fog clearly crossing right in front of the bridge mouth */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={855} speed={0.72} op={0.32} scaleY={1.16} tint="#94aecf" phase={820} />
        <SoftFog frame={frame} y={620} speed={-0.66} op={0.26} scaleY={1.04} tint="#acc5e3" phase={260} />
        <SoftFog frame={frame} y={390} speed={0.48} op={0.18} scaleY={0.88} tint="#96b0cf" phase={1480} />
      </ParallaxLayer>
    </>
  );
};

// 9. RIDGE: Cedar Gap ridge under huge winter moon, silhouettes of Ellis & tall keepers closing ranks with swinging lanterns
const Ridge25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getRidgeCam(frame, dur);
  const fl = warmPulse(frame, 13);

  return (
    <>
      {/* FAR (0.15): deep winter night sky, bright stars, large pale full moon */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={207} n={105} xMin={-360} xMax={2280} yMin={-180} yMax={540} />
        <Moon x={960} y={252} r={116} />
        <CloudBand frame={frame} speed={0.22} op={0.36} />
      </ParallaxLayer>

      {/* MID (0.45): far snow-draped Cedar Gap peaks & moonlit crest */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 760 L120 560 L580 650 L1020 530 L1460 645 L1920 555 L2380 680 V1380 H-460 Z"
          fill="#0c192b"
        />
        <path
          d="M-460 760 L120 560 L580 650 L1020 530 L1460 645 L1920 555 L2380 680"
          fill="none"
          stroke="#6f91b8"
          strokeWidth="5"
          opacity="0.34"
        />
        <SoftFog frame={frame} y={675} speed={0.38} op={0.24} scaleY={0.96} tint="#8da7c7" phase={420} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): Cedar Gap ridge crest, pines, Ellis walking upright & tall bridge keepers with synchronized swinging lanterns */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <path
          d="M-460 830 L320 645 L780 718 L1245 588 L1680 685 L2380 630 V1380 H-460 Z"
          fill="#081220"
        />
        <SnowPineBand
          seed={491}
          baseY={698}
          hMin={95}
          hMax={190}
          color="#060e19"
          snowColor="#6e90b5"
          snowOp={0.3}
          density={46}
          xMin={-460}
          xMax={860}
          bottomY={1380}
        />
        <SnowPineBand
          seed={492}
          baseY={676}
          hMin={95}
          hMax={185}
          color="#060e19"
          snowColor="#6e90b5"
          snowOp={0.3}
          density={44}
          xMin={1420}
          xMax={2380}
          bottomY={1380}
        />

        {/* Ellis walking upright and unhurried along the moonlit Cedar Gap ridge */}
        <g transform="translate(1118 608)">
          <ellipse cx="0" cy="-42" rx="8" ry="10" fill="#04080e" />
          <path d="M-12 -30 L12 -30 L16 8 L-15 8 Z" fill="#04080e" />
          <line x1="-6" y1="8" x2="-11" y2="34" stroke="#04080e" strokeWidth="6" />
          <line x1="6" y1="8" x2="12" y2="34" stroke="#04080e" strokeWidth="6" />
        </g>

        {/* Tall bridge keepers of seventy Novembers closing ranks around him, lanterns swinging in perfect time */}
        <KeeperSilhouette
          x={968}
          y={626}
          scale={0.36}
          bodyColor="#050b13"
          rimColor="#94b0cf"
          holdLantern
          swingPhase={0}
          frame={frame}
        />
        <KeeperSilhouette
          x={1044}
          y={604}
          scale={0.41}
          bodyColor="#040910"
          rimColor="#9cb8d6"
          holdLantern
          swingPhase={0}
          frame={frame}
        />
        <KeeperSilhouette
          x={1208}
          y={570}
          scale={0.44}
          bodyColor="#040910"
          rimColor="#9cb8d6"
          holdLantern
          swingPhase={0}
          frame={frame}
        />
        <KeeperSilhouette
          x={1305}
          y={584}
          scale={0.38}
          bodyColor="#050b13"
          rimColor="#94b0cf"
          holdLantern
          swingPhase={0}
          frame={frame}
        />

        {/* subtle drifting amber halo over the ridge procession */}
        <ellipse cx="1140" cy="585" rx="220" ry="68" fill="url(#lampglow)" opacity={0.18 * fl} />
      </ParallaxLayer>

      {/* MAIN (1.0): lower foreground snowy slope & dark valley winding below */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <path
          d="M-460 890 L460 795 L1060 865 L1590 790 L2380 860 V1400 H-460 Z"
          fill="#060e18"
        />
        <path
          d="M-460 890 L460 795 L1060 865 L1590 790 L2380 860"
          fill="none"
          stroke="#5c7fa6"
          strokeWidth="4"
          opacity="0.34"
        />
        <SnowOverlay frame={frame} seed={495} count={76} windX={-11.5} fallY={3.8} streakLen={3.0} rMin={1.4} rMax={3.2} opMax={0.5} />
      </ParallaxLayer>

      {/* FG (1.72): blurred dark snowy pine framing */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundWinterBranches frame={frame} variant="ridge" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): rolling ridge fog crossing in front */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={810} speed={-0.92} op={0.32} scaleY={1.15} tint="#96b0cf" phase={520} />
        <SoftFog frame={frame} y={615} speed={-1.15} op={0.26} scaleY={1.0} tint="#acc5e3" phase={1240} />
      </ParallaxLayer>
    </>
  );
};

// 10. LANTERN: Brass storm lantern on tollhouse porch hook, falling snow, old 1911 copper penny in snow & distant covered bridge
const Lantern25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getLanternCam(frame, dur);
  const swing = Math.sin(frame * 0.02) * 2.4;
  const fl = warmPulse(frame, 18);

  return (
    <>
      {/* FAR (0.15): deep calm winter night sky, crisp stars, pale moon */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={208} n={85} xMin={-360} xMax={2280} yMin={-180} yMax={500} />
        <Moon x={1560} y={190} r={60} />
      </ParallaxLayer>

      {/* MID (0.45): calm snow-laden pine treeline & quiet red covered bridge mouth in the distance */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <SnowPineBand
          seed={501}
          baseY={860}
          hMin={260}
          hMax={510}
          color="#081322"
          snowColor="#6c8eb3"
          snowOp={0.32}
          density={40}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        {/* quiet red covered bridge standing ordinary and empty across the snowy approach */}
        <g transform="translate(1220 695)" opacity="0.86">
          <polygon points="0,58 128,0 256,58" fill="#9cb6d4" />
          <rect x="20" y="58" width="216" height="106" fill="#461816" stroke="#180808" strokeWidth="3" />
          <rect x="78" y="76" width="100" height="88" fill="#060a11" />
        </g>
        <SoftFog frame={frame} y={820} speed={0.3} op={0.22} scaleY={0.98} tint="#8ea7c7" phase={300} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): moonlit snow yard, ending bootprints & old oxidized 1911 copper penny resting in the snow */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <rect x="-460" y="855" width="2840" height="560" fill="url(#snowFieldGrad)" />

        {/* Ellis's bootprints leading toward the bridge mouth and ending abruptly */}
        {[
          [985, 1020],
          [1045, 982],
          [1105, 948],
          [1165, 918],
          [1220, 895],
        ].map(([bx, by], i) => (
          <g key={`bp${i}`} transform={`translate(${bx} ${by}) rotate(48) scale(${0.92 - i * 0.1})`}>
            <rect x="-7" y="-12" width="14" height="15" rx="2" fill="#08121f" opacity="0.78" />
            <rect x="-6" y="5" width="12" height="8" rx="1.5" fill="#08121f" opacity="0.78" />
          </g>
        ))}

        {/* Old copper penny green with age (1911) nestled in the snow catching warm lantern glint */}
        <g transform="translate(1275 948)">
          {/* soft snow hollow & warm glint */}
          <ellipse cx="0" cy="7" rx="44" ry="15" fill="#0a1524" opacity="0.58" />
          <ellipse cx="0" cy="2" rx="54" ry="20" fill="url(#lampglow)" opacity={0.28 * fl} />
          {/* penny thickness rim */}
          <ellipse cx="0" cy="4" rx="28" ry="12" fill="#3a2816" />
          {/* oxidized copper-verdigris face */}
          <ellipse
            cx="0"
            cy="0"
            rx="28"
            ry="12"
            fill="url(#copperPennyGrad)"
            stroke="#c79558"
            strokeWidth="1.8"
          />
          <ellipse cx="0" cy="0" rx="22" ry="9" fill="none" stroke="#85a888" strokeWidth="1.2" opacity="0.65" />
          <text
            x="0"
            y="3.5"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="9"
            fontWeight="bold"
            fill="#d9c698"
            opacity="0.88"
          >
            1911
          </text>
        </g>
      </ParallaxLayer>

      {/* MAIN (1.0): frost-rimed cedar tollhouse porch beam & iron hook holding the large swaying brass storm lantern */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* dark cedar porch eave overhead */}
        <rect x="-460" y="-120" width="2840" height="175" fill="#120c07" />
        <rect x="-460" y="50" width="2840" height="10" fill="#6b8aad" opacity="0.3" />
        {/* iron hook descending from porch beam */}
        <path d="M960 55 V215 Q 960 250 944 260" stroke="#0d1118" strokeWidth="12" fill="none" strokeLinecap="round" />

        {/* iconic swaying brass storm lantern */}
        <g transform={`translate(960 465) rotate(${swing} 0 -215)`}>
          <Lantern x={0} y={0} s={2.35} frame={frame} brass />
        </g>

        {/* gentle calm snowfall illuminated by lantern */}
        <SnowOverlay frame={frame} seed={509} count={54} windX={-1.4} fallY={2.2} rMin={1.6} rMax={3.4} opMax={0.48} />
      </ParallaxLayer>

      {/* FG (1.72): blurred snow-heavy foreground pine boughs framing outer edges */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundWinterBranches frame={frame} variant="lantern" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): quiet winter fog drifting across the foreground */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={840} speed={0.48} op={0.26} scaleY={1.1} tint="#8fa5c4" phase={320} />
        <SoftFog frame={frame} y={630} speed={-0.36} op={0.18} scaleY={0.9} tint="#a6bddc" phase={1120} />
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
      case "blizzard":
        return <Blizzard25D frame={frame} dur={dur} />;
      case "cabin":
        return <Cabin25D frame={frame} dur={dur} />;
      case "tracks":
        return <Tracks25D frame={frame} dur={dur} />;
      case "interior":
        return <Interior25D frame={frame} dur={dur} />;
      case "door":
        return <Door25D frame={frame} dur={dur} />;
      case "forest":
        return <Forest25D frame={frame} dur={dur} />;
      case "bridge":
        return <Bridge25D frame={frame} dur={dur} />;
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
            src={staticFile("simulasi-bridge.webp")}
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
