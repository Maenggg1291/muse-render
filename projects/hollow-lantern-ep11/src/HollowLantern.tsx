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
    <radialGradient id="moonglow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e9e7da" stopOpacity="0.52" />
      <stop offset="100%" stopColor="#e9e7da" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="lampglow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffcf7d" stopOpacity="0.85" />
      <stop offset="60%" stopColor="#ffb84d" stopOpacity="0.26" />
      <stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="falseLightGlow" cx="50%" cy="50%" r="50%">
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

const SkyWide: React.FC = () => (
  <rect x="-460" y="-280" width="2840" height="1640" fill="url(#skyWide25d)" />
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

// Upright-still Deer County stag silhouette with branching bleached antlers like bare winter limbs
const DeerSilhouette: React.FC<{
  x: number;
  y: number;
  scale?: number;
  bodyColor?: string;
  antlerColor?: string;
  headTilt?: number;
  falseLight?: boolean;
  frame?: number;
  opacity?: number;
  flipX?: boolean;
}> = ({
  x,
  y,
  scale = 1,
  bodyColor = "#060b12",
  antlerColor = "#9db3cc",
  headTilt = 0,
  falseLight = false,
  frame = 0,
  opacity = 1,
  flipX = false,
}) => {
  const fl = warmPulse(frame, 19);
  const bobY = Math.sin(frame * 0.045) * 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${flipX ? -scale : scale} ${scale})`} opacity={opacity}>
      {/* ground snow shadow */}
      <ellipse cx="0" cy="146" rx="64" ry="12" fill="#04080f" opacity="0.65" />

      {/* slender rigid legs standing upright-still */}
      <path d="M-24 22 L-30 142 L-21 142 L-14 28 Z" fill={bodyColor} />
      <path d="M-8 24 L-12 144 L-3 144 L2 28 Z" fill={bodyColor} />
      <path d="M12 22 L15 142 L24 142 L22 26 Z" fill={bodyColor} />
      <path d="M24 20 L34 140 L42 140 L32 22 Z" fill={bodyColor} />

      {/* narrow winter torso & alert chest facing forward/three-quarter */}
      <ellipse cx="4" cy="4" rx="44" ry="34" fill={bodyColor} />
      <path
        d="M-36 -8 Q -42 -40 -26 -64 L22 -64 Q 44 -36 38 6 Q 28 32 2 34 Q -28 32 -36 -8 Z"
        fill={bodyColor}
      />

      {/* tall still neck + tilted skull + broad bare-branch antlers */}
      <g transform={`translate(0 -52) rotate(${headTilt})`}>
        {/* upright neck */}
        <path d="M-18 12 L-12 -82 L12 -82 L20 12 Z" fill={bodyColor} />
        {/* frost rim highlight along shoulder & neck */}
        <path
          d="M-12 -78 L-16 8"
          stroke={antlerColor}
          strokeWidth="2.5"
          opacity="0.34"
          fill="none"
        />
        {/* head facing viewer */}
        <ellipse cx="0" cy="-94" rx="18" ry="26" fill={bodyColor} />
        {/* tapered muzzle */}
        <polygon points="-10,-82 10,-82 6,-62 -6,-62" fill={bodyColor} />
        {/* alert winter ears */}
        <ellipse cx="-24" cy="-108" rx="15" ry="6" transform="rotate(-24 -24 -108)" fill={bodyColor} />
        <ellipse cx="24" cy="-108" rx="15" ry="6" transform="rotate(24 24 -108)" fill={bodyColor} />

        {/* broad branching bone antlers spreading like bare winter tree limbs */}
        <g stroke={bodyColor} strokeLinecap="round" fill="none">
          {/* left main beam */}
          <path d="M-9 -114 C -26 -142 -62 -162 -92 -218" strokeWidth="9" />
          <path d="M-36 -144 L-26 -196 L-34 -226" strokeWidth="6" />
          <path d="M-56 -166 L-98 -174 L-122 -198" strokeWidth="5.5" />
          <path d="M-72 -186 L-64 -242 L-74 -268" strokeWidth="5" />
          <path d="M-92 -218 L-116 -254" strokeWidth="4.5" />
          <path d="M-92 -218 L-84 -262" strokeWidth="4" />

          {/* right main beam */}
          <path d="M9 -114 C 26 -142 62 -162 92 -218" strokeWidth="9" />
          <path d="M36 -144 L26 -196 L34 -226" strokeWidth="6" />
          <path d="M56 -166 L98 -174 L122 -198" strokeWidth="5.5" />
          <path d="M72 -186 L64 -242 L74 -268" strokeWidth="5" />
          <path d="M92 -218 L116 -254" strokeWidth="4.5" />
          <path d="M92 -218 L84 -262" strokeWidth="4" />
        </g>

        {/* bleached frost-rim lines along antler grooves */}
        <g stroke={antlerColor} strokeLinecap="round" fill="none" opacity="0.58">
          <path d="M-9 -115 C -26 -143 -62 -163 -92 -219" strokeWidth="2.8" />
          <path d="M-36 -145 L-26 -197 L-34 -227" strokeWidth="2" />
          <path d="M-72 -187 L-64 -243 L-74 -269" strokeWidth="1.8" />
          <path d="M9 -115 C 26 -143 62 -163 92 -219" strokeWidth="2.8" />
          <path d="M36 -145 L26 -197 L34 -227" strokeWidth="2" />
          <path d="M72 -187 L64 -243 L74 -269" strokeWidth="1.8" />
        </g>

        {/* false pale amber lantern-glow tangled between upper branching tines */}
        {falseLight && (
          <g transform={`translate(0 ${-208 + bobY})`}>
            <circle cx="0" cy="0" r="108" fill="url(#falseLightGlow)" opacity={0.65 * fl} />
            <circle cx="0" cy="0" r="42" fill="url(#lampglow)" opacity={0.82 * fl} />
            <ellipse cx="0" cy="0" rx="11" ry="15" fill="#fff6d6" opacity={0.94 * fl} />
            <ellipse cx="0" cy="0" rx="6" ry="9" fill="#ffffff" opacity="0.92" />
          </g>
        )}
      </g>
    </g>
  );
};

// Blurred foreground snow-heavy winter pine branches & bare limbs framing outer edges (moves fastest in FG layer)
const ForegroundWinterBranches: React.FC<{
  frame: number;
  variant?: "blizzard" | "cabin" | "tracks" | "forest" | "deer" | "ridge" | "lantern";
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
  // Push forward right-to-left into the Deer County whiteout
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
  // Gentle sweeping drift left-to-right zooming slowly toward the warm cabin window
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
  // Slow glide forward with downward-to-horizon pan following the diverging hoofprints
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
  // Smooth pan left-to-right from frosted window toward the snow ledger and lantern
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
  // Slow creeping push-in with slight upward tilt toward the unlatched door seam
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
  // Glide left-to-right deep through snowbound pine corridors
  const b1 = makeCam(frame, 0, mid + half, -88, 12, 8, -4, 1.0, 1.09);
  const b2 = makeCam(frame, mid - half, d, 12, 82, -4, -12, 1.09, 1.18);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getDeerCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.52;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Tension push-in tilting gently upward toward the towering antlers and false light
  const b1 = makeCam(frame, 0, mid + half, 36, 4, 28, -14, 1.0, 1.09);
  const b2 = makeCam(frame, mid - half, d, 4, -22, -14, -42, 1.09, 1.18);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getRidgeCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Sweeping panoramic right-to-left drift across Pinehollow Ridge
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
  // Intimate slow pull-in settling gently downward on the swaying porch lantern
  const b1 = makeCam(frame, 0, mid + half, -28, 6, -24, 4, 1.0, 1.07);
  const b2 = makeCam(frame, mid - half, d, 6, 30, 4, 22, 1.07, 1.14);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

// ---------- 2.5D parallax scenes ----------

// 1 & 11. CASEWALL: Deer County winter archive board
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
    { x: 300, y: 300, rot: -4, label: "SPRUCE HOLLOW 1983", kind: "cabin" },
    { x: 720, y: 280, rot: 3, label: "STILL HERD", kind: "deer" },
    { x: 1140, y: 310, rot: -2, label: "RING AT DAWN", kind: "tracks" },
    { x: 520, y: 600, rot: 2, label: "CEDAR CREEK LIGHT", kind: "lantern" },
    { x: 980, y: 590, rot: -3, label: "PINEHOLLOW RIDGE", kind: "ridge" },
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

      {/* MAIN (1.0): Deer County case board, header, winter Polaroids, red string, pushpins, warning stamp */}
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
          WINTER 1983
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
          CASE FILE - DEER COUNTY
        </text>

        {polaroids.map((p, i) => (
          <g key={i} transform={`rotate(${p.rot} ${p.x + 150} ${p.y + 130})`}>
            <rect x={p.x + 8} y={p.y + 10} width="300" height="300" fill="#0c0805" opacity="0.45" />
            <rect x={p.x} y={p.y} width="300" height="300" fill="#efe9da" />
            <rect x={p.x + 22} y={p.y + 22} width="256" height="210" fill="#0c1728" />

            {p.kind === "cabin" && (
              <>
                <circle cx={p.x + 222} cy={p.y + 62} r="17" fill="#dfd9c6" opacity="0.78" />
                {/* snowy pines behind */}
                <polygon points={`${p.x + 34},${p.y + 190} ${p.x + 62},${p.y + 92} ${p.x + 90},${p.y + 190}`} fill="#08121f" />
                <polygon points={`${p.x + 206},${p.y + 190} ${p.x + 234},${p.y + 84} ${p.x + 264},${p.y + 190}`} fill="#08121f" />
                {/* snow ground */}
                <rect x={p.x + 22} y={p.y + 186} width="256" height="46" fill="#2c4460" />
                {/* cabin roof with snow cap */}
                <polygon points={`${p.x + 76},${p.y + 140} ${p.x + 150},${p.y + 94} ${p.x + 224},${p.y + 140}`} fill="#b6c9de" />
                <polygon points={`${p.x + 82},${p.y + 146} ${p.x + 150},${p.y + 104} ${p.x + 218},${p.y + 146}`} fill="#1a120b" />
                {/* cabin body & lit amber window */}
                <rect x={p.x + 90} y={p.y + 146} width="120" height="58" fill="#20160d" />
                <rect x={p.x + 134} y={p.y + 160} width="32" height="28" fill="#ffb84d" opacity={0.85 * warmPulse(frame, i + 2)} />
              </>
            )}

            {p.kind === "deer" && (
              <>
                <rect x={p.x + 22} y={p.y + 178} width="256" height="54" fill="#1e3148" />
                {/* pale mist band */}
                <ellipse cx={p.x + 150} cy={p.y + 160} rx="115" ry="26" fill="#89a4c4" opacity="0.3" />
                {/* stag silhouette with wide antlers */}
                <g transform={`translate(${p.x + 150} ${p.y + 165}) scale(0.36)`}>
                  <ellipse cx="0" cy="0" rx="40" ry="30" fill="#050a11" />
                  <rect x="-24" y="16" width="9" height="90" fill="#050a11" />
                  <rect x="14" y="16" width="9" height="90" fill="#050a11" />
                  <rect x="-12" y="-102" width="24" height="92" fill="#050a11" />
                  <ellipse cx="0" cy="-112" rx="18" ry="24" fill="#050a11" />
                  <path
                    d="M-10 -132 C -32 -166 -70 -190 -96 -248 M-44 -168 L-34 -224 M-70 -200 L-112 -218 M10 -132 C 32 -166 70 -190 96 -248 M44 -168 L34 -224 M70 -200 L112 -218"
                    stroke="#a8bfd8"
                    strokeWidth="9"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <circle cx="0" cy="-215" r="24" fill="#ffb84d" opacity={0.72 * warmPulse(frame, 9)} />
                </g>
              </>
            )}

            {p.kind === "tracks" && (
              <>
                <rect x={p.x + 22} y={p.y + 72} width="256" height="160" fill="#293f5a" />
                <polygon points={`${p.x + 22},${p.y + 76} ${p.x + 76},${p.y + 36} ${p.x + 132},${p.y + 76} ${p.x + 206},${p.y + 34} ${p.x + 278},${p.y + 76}`} fill="#08121f" />
                {/* circular ring of cloven hoofprints in snow */}
                {Array.from({ length: 14 }, (_, k) => {
                  const ang = (k / 14) * Math.PI * 2;
                  const tx = p.x + 150 + Math.cos(ang) * 74;
                  const ty = p.y + 156 + Math.sin(ang) * 34;
                  return <ellipse key={k} cx={tx} cy={ty} rx="5" ry="3" fill="#0b1522" />;
                })}
                {/* diverging straight furrow */}
                <line x1={p.x + 206} y1={p.y + 136} x2={p.x + 258} y2={p.y + 82} stroke="#0b1522" strokeWidth="3" strokeDasharray="6 5" />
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

            {p.kind === "ridge" && (
              <>
                <circle cx={p.x + 150} cy={p.y + 78} r="28" fill="#dfd9c6" opacity="0.78" />
                <path
                  d={`M${p.x + 22} ${p.y + 188} L${p.x + 88} ${p.y + 132} L${p.x + 152} ${p.y + 152} L${p.x + 216} ${p.y + 118} L${p.x + 278} ${p.y + 158} V${p.y + 232} H${p.x + 22} Z`}
                  fill="#0a1626"
                />
                <path
                  d={`M${p.x + 22} ${p.y + 212} L${p.x + 116} ${p.y + 178} L${p.x + 204} ${p.y + 194} L${p.x + 278} ${p.y + 176} V${p.y + 232} H${p.x + 22} Z`}
                  fill="#1d324c"
                />
                <circle cx={p.x + 212} cy={p.y + 108} r="5" fill="#ffb84d" opacity={0.85 * warmPulse(frame, 14)} />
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

        {/* Red warning stamp */}
        <g transform="rotate(-7 1435 820)">
          <rect
            x="1185"
            y="772"
            width="500"
            height="92"
            fill="none"
            stroke="#c62f2f"
            strokeWidth="7"
          />
          <text
            x="1435"
            y="830"
            textAnchor="middle"
            fontFamily="monospace"
            fontWeight="bold"
            fontSize="30"
            letterSpacing="3"
            fill="#c62f2f"
          >
            DO NOT FOLLOW THE TRACKS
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
        <SoftFog frame={frame} y={660} speed={0.52} op={0.14} scaleY={1.05} tint="#96a8c0" phase={140} />
        <SoftFog frame={frame} y={330} speed={-0.34} op={0.09} scaleY={0.85} tint="#a8b4c4" phase={920} />
      </ParallaxLayer>
    </>
  );
};

// 2. BLIZZARD: Snowbound Birchbend Road entering Deer County in a howling gale
const Blizzard25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getBlizzardCam(frame, dur);
  const fl = warmPulse(frame, 4);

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

      {/* MAIN (1.0): snow-packed Birchbend Road vanishing into whiteout, timber milepost & glowing lantern */}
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

        {/* weathered wooden Deer County milepost with snow cap & amber storm lantern */}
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
            fontSize="24"
            letterSpacing="3"
            fill="#d9ceb8"
          >
            DEER COUNTY
          </text>
          {/* iron lantern bracket */}
          <path d="M14 128 L76 128 L76 148" stroke="#0c1016" strokeWidth="6" fill="none" />
          <circle cx="76" cy="196" r="225" fill="url(#lampglow)" opacity={0.5 * fl} />
          <Lantern x={76} y={188} s={0.68} frame={frame} />
        </g>

        {/* faint ghostly antler silhouette half-swallowed far down the road */}
        <DeerSilhouette
          x={965}
          y={732}
          scale={0.34}
          bodyColor="#0e1b2d"
          antlerColor="#8ba6c7"
          opacity={0.42}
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

// 3. CABIN: Spruce Hollow timber forestry cabin buried in drifts with warm amber window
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

      {/* MID (0.45): snowy mountain slope + snow-dusted pine treeline + valley mist */}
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

      {/* MAIN_BACK (0.85): closer snow-heavy pines + separating mist behind cabin */}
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
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={785} speed={-0.3} op={0.24} scaleY={0.98} tint="#93adc9" phase={1140} />
      </ParallaxLayer>

      {/* MAIN (1.0): snowdrifts, Spruce Hollow timber cabin, heavy snow roof, chimney smoke, warm frosted window & porch lantern */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="-460" y="810" width="2840" height="600" fill="url(#snowFieldGrad)" />
        {/* gentle snowdrift undulations */}
        <path d="M-460 865 Q 240 805 880 868 Q 1460 925 2380 835 V1400 H-460 Z" fill="#1e324b" />
        <path d="M-460 945 Q 480 895 1060 950 Q 1620 995 2380 920 V1400 H-460 Z" fill="#16263b" />

        {/* Spruce Hollow Cabin */}
        <g transform="translate(470 325)">
          {/* chimney & smooth rising woodsmoke */}
          <rect x="655" y="18" width="66" height="175" fill="#1c222b" stroke="#0b0f16" strokeWidth="4" />
          <g opacity="0.22" filter="url(#cloudBlur25d)">
            <ellipse cx={688 + smokeDrift * 0.5} cy="-25" rx="34" ry="20" fill="#a8bed6" />
            <ellipse cx={715 + smokeDrift} cy="-82" rx="54" ry="28" fill="#a8bed6" />
            <ellipse cx={755 + smokeDrift * 1.4} cy="-148" rx="72" ry="34" fill="#9ab2cf" />
          </g>

          {/* log cabin walls */}
          <rect x="78" y="220" width="760" height="310" fill="url(#cabinTimber)" stroke="#090604" strokeWidth="5" />
          {/* horizontal stacked timber logs */}
          {Array.from({ length: 10 }, (_, i) => (
            <line
              key={i}
              x1="78"
              y1={248 + i * 28}
              x2="838"
              y2={248 + i * 28}
              stroke="#0c0805"
              strokeWidth="4"
              opacity="0.82"
            />
          ))}
          {/* notched log corner ends */}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <g key={`c${i}`}>
              <rect x="60" y={230 + i * 28} width="22" height="18" rx="4" fill="#18100a" />
              <rect x="834" y={230 + i * 28} width="22" height="18" rx="4" fill="#18100a" />
            </g>
          ))}

          {/* steep pitched timber roof slumped under 3 feet of crusted snow */}
          <polygon points="10,238 458,28 906,238 872,254 44,254" fill="#120d09" stroke="#070503" strokeWidth="4" />
          <path
            d="M4 234 L458 14 L912 234 Q 888 248 852 242 L458 52 L64 242 Q 28 248 4 234 Z"
            fill="#9cb7d4"
            opacity="0.92"
          />
          <path
            d="M24 236 L458 34 L892 236 L868 244 L458 52 L48 244 Z"
            fill="#c3d7ec"
            opacity="0.65"
          />
          {/* icicles hanging along snowy eaves */}
          {[80, 145, 220, 310, 415, 520, 630, 725, 815].map((ix, idx) => (
            <polygon
              key={idx}
              points={`${ix},244 ${ix + 8},244 ${ix + 4},${268 + (idx % 3) * 12}`}
              fill="#b8d0e8"
              opacity="0.72"
            />
          ))}

          {/* recessed front porch overhang & cedar door */}
          <rect x="142" y="316" width="150" height="214" fill="#120c07" stroke="#2c1e12" strokeWidth="6" />
          <rect x="156" y="330" width="122" height="196" fill="#22170e" />
          <rect x="112" y="250" width="22" height="280" fill="#18110b" />
          <rect x="304" y="250" width="22" height="280" fill="#18110b" />

          {/* warm glowing frosted cabin window (main focal light) */}
          <circle cx="576" cy="390" r="245" fill="url(#lampglow)" opacity={0.42 * fl} />
          <rect x="476" y="320" width="200" height="140" fill="#ffb84d" opacity={0.86 * fl} />
          <rect x="476" y="320" width="200" height="140" fill="none" stroke="#160f09" strokeWidth="10" />
          <line x1="576" y1="320" x2="576" y2="460" stroke="#160f09" strokeWidth="8" />
          <line x1="476" y1="390" x2="676" y2="390" stroke="#160f09" strokeWidth="8" />
          {/* warm amber reflection cast onto snowdrift below window */}
          <ellipse cx="576" cy="560" rx="220" ry="34" fill="url(#lampglow)" opacity={0.36 * fl} />

          {/* hanging brass porch lantern */}
          <path d="M326 300 L368 300 L368 318" stroke="#0d1016" strokeWidth="6" fill="none" />
          <circle cx="368" cy="364" r="190" fill="url(#lampglow)" opacity={0.5 * fl} />
          <Lantern x={368} y={356} s={0.58} frame={frame} />

          {/* deep snowdrifts banked against cabin base */}
          <path d="M22 520 Q 120 486 240 526 Q 480 492 710 522 Q 820 488 890 528 V565 H22 Z" fill="#2a4361" />
        </g>

        {/* gently falling snow */}
        <SnowOverlay frame={frame} seed={439} count={58} windX={-1.8} fallY={2.4} rMin={1.4} rMax={3.0} opMax={0.48} />
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): close snowbanks & falling flakes */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <SnowOverlay frame={frame} seed={441} count={36} windX={-2.6} fallY={3.2} rMin={2.2} rMax={4.0} opMax={0.52} />
      </ParallaxLayer>

      {/* FG (1.72): blurred snow-laden foreground pine branches */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundWinterBranches frame={frame} variant="cabin" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): winter mist clearly drifting in front of the cabin */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={845} speed={0.54} op={0.28} scaleY={1.15} tint="#8da6c7" phase={1040} />
        <SoftFog frame={frame} y={695} speed={0.72} op={0.24} scaleY={1.0} tint="#a8c1df" phase={380} />
        <SoftFog frame={frame} y={540} speed={-0.42} op={0.16} scaleY={0.86} tint="#93accb" phase={1620} />
      </ParallaxLayer>
    </>
  );
};

// 4. TRACKS: Dawn clearing with circular ring of cloven hoofprints & diverging elongated trail
const Tracks25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getTracksCam(frame, dur);
  const fl = warmPulse(frame, 10);

  // Compute circular ring of cloven hoofprints in perspective on the snowfield
  const ringPrints = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const x = 960 + Math.cos(a) * 620;
    const y = 895 + Math.sin(a) * 165;
    const sc = 0.65 + ((y - 730) / 330) * 0.72;
    const rot = (a * 180) / Math.PI + 90;
    return { x, y, sc, rot };
  });

  // Diverging trail peeling off toward Frozen Cedar Creek, stretching from cloven hooves into eerie long strides
  const divergingPrints = Array.from({ length: 11 }, (_, i) => {
    const t = i / 10;
    const x = 1320 - t * 210 + Math.sin(t * 2.4) * 28;
    const y = 825 - t * 185;
    const sc = 1.0 - t * 0.48;
    const stretched = t > 0.35;
    return { x, y, sc, stretched, t };
  });

  return (
    <>
      {/* FAR (0.15): cold pale pre-dawn winter sky, fading stars, low pale moon */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={203} n={68} xMin={-360} xMax={2280} yMin={-180} yMax={460} />
        <Moon x={1510} y={185} r={62} op={0.82} />
        <CloudBand frame={frame} speed={0.15} op={0.34} />
      </ParallaxLayer>

      {/* MID (0.45): distant frozen cedar creek bank & snow-dusted pine wall */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <SnowPineBand
          seed={451}
          baseY={665}
          hMin={165}
          hMax={320}
          color="#091524"
          snowColor="#7293b8"
          snowOp={0.35}
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        {/* distant icy creek ribbon glinting below the pines */}
        <path d="M-460 665 Q 520 638 1160 668 T 2380 652 V715 H-460 Z" fill="url(#iceCreekGrad)" opacity="0.62" />
        {/* two faint upright antler silhouettes far in the treeline mist */}
        <DeerSilhouette x={1090} y={642} scale={0.28} bodyColor="#0b1726" antlerColor="#94b0d0" opacity={0.46} frame={frame} />
        <DeerSilhouette x={1210} y={648} scale={0.24} bodyColor="#0b1726" antlerColor="#94b0d0" opacity={0.38} frame={frame} />
        <SoftFog frame={frame} y={660} speed={0.26} op={0.26} scaleY={1.0} tint="#8fa9c9" phase={510} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): closer dark pine border on flanks */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <SnowPineBand
          seed={452}
          baseY={720}
          hMin={210}
          hMax={370}
          color="#050e17"
          snowColor="#6c8bb0"
          snowOp={0.28}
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
          color="#050e17"
          snowColor="#6c8bb0"
          snowOp={0.28}
          density={32}
          xMin={1540}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={715} speed={-0.32} op={0.22} scaleY={0.94} tint="#9cb5d4" phase={1120} />
      </ParallaxLayer>

      {/* MAIN (1.0): sweeping moonlit snow clearing with unbroken hoofprint ring + diverging dragged trail */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="-460" y="675" width="2840" height="740" fill="url(#snowFieldGrad)" />
        {/* bright moonlit snow clearing sheen */}
        <ellipse cx="960" cy="890" rx="920" ry="230" fill="#2b4565" opacity="0.58" />
        <ellipse cx="960" cy="895" rx="640" ry="170" fill="#355275" opacity="0.34" />

        {/* subtle depression ring marking the unbroken hoofprint perimeter */}
        <ellipse
          cx="960"
          cy="895"
          rx="620"
          ry="165"
          fill="none"
          stroke="#132236"
          strokeWidth="12"
          opacity="0.35"
        />

        {/* unbroken ring of paired cloven hoofprints */}
        {ringPrints.map((p, i) => (
          <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.rot}) scale(${p.sc})`}>
            <ellipse cx="-6" cy="0" rx="5.5" ry="12" fill="#08111d" opacity="0.88" />
            <ellipse cx="6" cy="0" rx="5.5" ry="12" fill="#08111d" opacity="0.88" />
            <ellipse cx="-5" cy="-2" rx="2" ry="6" fill="#5d7ea6" opacity="0.22" />
          </g>
        ))}

        {/* thin straight antler-drag furrow scoring the crust beside the diverging trail */}
        <path
          d="M1348 820 Q 1245 735 1138 648"
          fill="none"
          stroke="#07101c"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.78"
        />
        <path
          d="M1352 822 Q 1249 737 1142 650"
          fill="none"
          stroke="#6d8eb5"
          strokeWidth="2"
          opacity="0.32"
        />

        {/* diverging trail transforming from cloven hooves into long narrow two-footed strides */}
        {divergingPrints.map((p, i) => (
          <g key={`d${i}`} transform={`translate(${p.x} ${p.y}) rotate(-38) scale(${p.sc})`}>
            {!p.stretched ? (
              <>
                <ellipse cx="-5" cy="0" rx="5" ry="11" fill="#07101c" opacity="0.9" />
                <ellipse cx="5" cy="0" rx="5" ry="11" fill="#07101c" opacity="0.9" />
              </>
            ) : (
              <ellipse
                cx={i % 2 === 0 ? -10 : 10}
                cy="0"
                rx="6.5"
                ry={18 + p.t * 14}
                fill="#060e18"
                opacity="0.9"
              />
            )}
          </g>
        ))}

        {/* wooden porch corner post & warm amber lantern illuminating foreground snow & hoofprints */}
        <g transform="translate(260 470)">
          <rect x="-24" y="0" width="48" height="580" fill="#1a120b" stroke="#0b0704" strokeWidth="4" />
          <rect x="-240" y="385" width="260" height="22" fill="#21170e" />
          <path d="M24 120 L92 120 L92 142" stroke="#0d1118" strokeWidth="7" fill="none" />
          <circle cx="92" cy="196" r="245" fill="url(#lampglow)" opacity={0.46 * fl} />
          <Lantern x={92} y={188} s={0.78} frame={frame} />
          <ellipse cx="185" cy="435" rx="220" ry="52" fill="url(#lampglow)" opacity={0.28 * fl} />
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): blowing light ground snow */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <SnowOverlay frame={frame} seed={459} count={48} windX={-3.5} fallY={2.0} rMin={1.6} rMax={3.4} opMax={0.44} />
      </ParallaxLayer>

      {/* FG (1.72): blurred snow-crusted branches framing sides */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundWinterBranches frame={frame} variant="tracks" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): low silver ground fog drifting across the hoofprint ring */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={880} speed={0.58} op={0.28} scaleY={1.12} tint="#90a9c9" phase={780} />
        <SoftFog frame={frame} y={740} speed={-0.44} op={0.2} scaleY={0.95} tint="#a8c0df" phase={240} />
      </ParallaxLayer>
    </>
  );
};

// 5. INTERIOR: Spruce Hollow timber cabin interior with frosted window revealing still antlered stag outside
const Interior25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getInteriorCam(frame, dur);
  const fl = warmPulse(frame, 8);

  return (
    <>
      {/* FAR (0.15): outside night sky & moon visible through frosted window */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <rect x="-460" y="-280" width="2840" height="1640" fill="#0d192b" />
        <Stars seed={204} n={40} xMin={120} xMax={820} yMin={80} yMax={420} />
        <Moon x={345} y={240} r={28} op={0.8} />
      </ParallaxLayer>

      {/* MID (0.45): snowy pines & upright-still antlered stag standing outside the window */}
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
        {/* tall silent stag outside watching straight at the window */}
        <DeerSilhouette
          x={565}
          y={590}
          scale={0.72}
          bodyColor="#050a11"
          antlerColor="#9fb8d4"
          headTilt={5}
          frame={frame}
        />
        <SnowOverlay frame={frame} seed={463} count={32} windX={-3.5} fallY={2.8} rMin={1.5} rMax={2.8} opMax={0.48} />
      </ParallaxLayer>

      {/* MAIN (1.0): dark log cabin wall with window cutout, curtain pulled back two inches, wall clock, stove, rule card, oak ledger table & lantern */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* cabin log walls surrounding the window aperture (x=250..720, y=145..690) */}
        <rect x="-460" y="-280" width="2840" height="425" fill="#130e09" />
        <rect x="-460" y="690" width="2840" height="720" fill="#130e09" />
        <rect x="-460" y="145" width="710" height="545" fill="#130e09" />
        <rect x="720" y="145" width="1660" height="545" fill="#130e09" />
        {/* horizontal chinked log lines */}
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
        {/* wide timber floorboards */}
        <rect x="-460" y="880" width="2840" height="500" fill="#160f09" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <rect key={`f${i}`} x={-200 + i * 310} y="880" width="5" height="500" fill="#090603" />
        ))}

        {/* frosted glass sheen & mullions */}
        <rect x="250" y="145" width="470" height="545" fill="#9bb8d9" opacity={0.1 + 0.02 * Math.sin(frame * 0.03)} />
        <rect x="478" y="145" width="14" height="545" fill="#140e08" />
        <rect x="250" y="410" width="470" height="14" fill="#140e08" />
        {/* heavy wool curtain pulled slightly aside on left edge */}
        <path d="M236 130 H348 Q 318 415 344 705 H236 Z" fill="#1b191c" stroke="#0c0b0d" strokeWidth="4" />
        <rect x="236" y="128" width="498" height="578" fill="none" stroke="#080503" strokeWidth="18" />

        {/* cabin wall clock reading 02:10 */}
        <circle cx="965" cy="275" r="74" fill="#dfd7c4" stroke="#2c2012" strokeWidth="12" />
        <path d="M965 275 L1002 248 M965 275 L1012 260" stroke="#14100b" strokeWidth="7" strokeLinecap="round" />
        <circle cx="965" cy="275" r="6" fill="#14100b" />

        {/* Arthur Venn's laminated three-rule card tacked to timber wall */}
        <g transform="translate(875 405) rotate(-1.5)">
          <rect x="0" y="0" width="182" height="226" rx="4" fill="#e5dcc5" stroke="#362a1d" strokeWidth="5" />
          <circle cx="91" cy="14" r="6" fill="#a82824" />
          <rect x="24" y="36" width="134" height="10" fill="#2c241b" opacity="0.85" />
          <line x1="22" y1="74" x2="158" y2="74" stroke="#3c3328" strokeWidth="4" />
          <line x1="22" y1="102" x2="146" y2="102" stroke="#3c3328" strokeWidth="3.5" />
          <line x1="22" y1="136" x2="158" y2="136" stroke="#3c3328" strokeWidth="4" />
          <line x1="22" y1="164" x2="142" y2="164" stroke="#3c3328" strokeWidth="3.5" />
          <line x1="22" y1="196" x2="154" y2="196" stroke="#a82824" strokeWidth="4" />
        </g>

        {/* cast-iron woodstove on far right with warm amber ember glow */}
        <g transform="translate(1690 480)">
          <rect x="52" y="-320" width="38" height="330" fill="#0d0e11" />
          <rect x="0" y="0" width="145" height="260" rx="8" fill="#14161a" stroke="#08090b" strokeWidth="5" />
          <rect x="18" y="260" width="16" height="90" fill="#0c0d10" />
          <rect x="110" y="260" width="16" height="90" fill="#0c0d10" />
          {/* glowing stove grate slots */}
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

        {/* oak survey table, open snow-depth ledger, tin mug & brass storm lantern */}
        <rect x="1125" y="660" width="560" height="28" fill="#21150b" />
        <rect x="1165" y="688" width="26" height="212" fill="#170e06" />
        <rect x="1615" y="688" width="26" height="212" fill="#170e06" />
        {/* open snow ledger */}
        <polygon points="1185,660 1315,636 1390,660" fill="#dfd5bf" opacity="0.9" />
        <line x1="1315" y1="636" x2="1315" y2="660" stroke="#756145" strokeWidth="3" />
        {/* tin mug */}
        <rect x="1420" y="618" width="36" height="42" rx="3" fill="#4e5c6b" stroke="#1b2229" strokeWidth="3" />
        <Lantern x={1530} y={530} s={1.26} frame={frame} />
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

// 6. DOOR: Heavy weathered cedar cabin door with slide bolt, frost-rimed frame & eerie pale amber threshold glow
const Door25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getDoorCam(frame, dur);
  const fl = warmPulse(frame, 12);

  return (
    <>
      {/* FAR (0.15): pale winter glow outside the upper frosted transom */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <rect x="-460" y="-280" width="2840" height="1640" fill="#0f1722" />
      </ParallaxLayer>

      {/* MAIN (1.0): dim cedar mudroom walls, heavy bolted cabin door, rule card, eerie amber vertical seam & threshold spill */}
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

        {/* frosted upper door window pane with ghostly branch/antler shadow across it */}
        <rect x="756" y="130" width="388" height="230" fill="#233750" stroke="#120c07" strokeWidth="10" />
        <g stroke="#08101a" strokeLinecap="round" fill="none" opacity="0.62">
          <path d="M845 360 C 875 290 915 245 960 155" strokeWidth="14" />
          <path d="M905 268 L855 215 L840 170" strokeWidth="9" />
          <path d="M926 230 L995 198 L1035 162" strokeWidth="9" />
          <path d="M1070 360 C 1045 295 1015 255 985 182" strokeWidth="12" />
        </g>
        <line x1="950" y1="130" x2="950" y2="360" stroke="#140d07" strokeWidth="8" />
        <line x1="756" y1="245" x2="1144" y2="245" stroke="#140d07" strokeWidth="8" />

        {/* heavy horizontal cross-braces */}
        <rect x="688" y="405" width="526" height="34" fill="#1c130b" />
        <rect x="688" y="845" width="526" height="34" fill="#1c130b" />

        {/* frost-rimed iron strap hinges, thumb-latch & heavy iron slide bolt */}
        <rect x="666" y="455" width="175" height="22" rx="4" fill="#151b22" />
        <rect x="666" y="795" width="175" height="22" rx="4" fill="#151b22" />
        {/* heavy iron slide bolt across right edge */}
        <rect x="1088" y="542" width="166" height="22" rx="4" fill="#1b222b" stroke="#090c10" strokeWidth="3" />
        <rect x="1152" y="528" width="18" height="50" rx="3" fill="#2c3745" />
        {/* frost crystals clinging along right door frame */}
        <path
          d="M1236 72 L1222 140 L1234 245 L1218 390 L1232 560 L1220 760 L1234 960"
          stroke="#9ec0e0"
          strokeWidth="4"
          fill="none"
          opacity="0.34"
        />

        {/* Arthur Venn's laminated three-rule card tacked beside the door */}
        <g transform="translate(1335 355)">
          <rect x="0" y="0" width="188" height="238" rx="4" fill="#dfd5be" stroke="#2a2219" strokeWidth="5" />
          <circle cx="94" cy="14" r="6" fill="#a82824" />
          <line x1="22" y1="54" x2="164" y2="54" stroke="#221d17" strokeWidth="4" />
          <line x1="22" y1="106" x2="152" y2="106" stroke="#221d17" strokeWidth="4" />
          <line x1="22" y1="158" x2="160" y2="158" stroke="#221d17" strokeWidth="4" />
          <line x1="22" y1="196" x2="150" y2="196" stroke="#a82824" strokeWidth="4" />
        </g>

        {/* eerie pale amber glow seeping along vertical seam and under frozen threshold */}
        <rect
          x="1234"
          y="66"
          width="24"
          height="994"
          fill="#ffcf7d"
          opacity={0.56 + 0.2 * fl}
        />
        <polygon points="1258,66 1430,165 1430,1060 1258,1060" fill="url(#doorSpill)" opacity={0.48 * fl} />
        <ellipse
          cx="960"
          cy="1064"
          rx="360"
          ry="34"
          fill="url(#lampglow)"
          opacity={0.56 + 0.2 * fl}
        />
        <rect
          x="658"
          y="1054"
          width="604"
          height="14"
          fill="#ffcf7d"
          opacity={0.6 + 0.2 * fl}
        />

        {/* warm brass lantern hanging on mudroom wall at left */}
        <Lantern x={335} y={435} s={1.06} frame={frame} />
      </ParallaxLayer>

      {/* FG (1.72): blurred dark mudroom doorway frame posts */}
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

// 7. FOREST: Dense snowbound Deer County pines, winding Frozen Cedar Creek, converging hoofprints & distant bobbing light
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

      {/* MID (0.45): tall distant snow-draped pines + faint bobbing false amber light ahead in the trees */}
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
        {/* distant bobbing amber light weaving deeper between the pines */}
        <g transform={`translate(${1240 + bobX} ${645 + bobY})`}>
          <circle cx="0" cy="0" r="95" fill="url(#falseLightGlow)" opacity={0.62 * fl} />
          <circle cx="0" cy="0" r="14" fill="#ffdf91" opacity={0.9 * fl} />
          <circle cx="0" cy="0" r="6" fill="#ffffff" opacity="0.9" />
        </g>
        <SoftFog frame={frame} y={715} speed={0.44} op={0.26} scaleY={0.98} tint="#89a3c4" phase={260} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): dense mid-ground pines flanking the frozen creek trail */}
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

      {/* MAIN (1.0): snowbanks, winding Frozen Cedar Creek with cracked ice, converging cloven prints & amber lantern wash */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="-460" y="795" width="2840" height="620" fill="url(#snowFieldGrad)" />
        {/* winding frozen creek bed cutting through clearing */}
        <path
          d="M1160 795 Q 980 865 890 950 Q 790 1050 640 1380 H1120 Q 1140 1065 1175 945 Q 1205 855 1275 795 Z"
          fill="url(#iceCreekGrad)"
          opacity="0.82"
        />
        {/* subtle ice fracture lines catching pale moonlight */}
        <path
          d="M950 920 L1045 965 L1015 1045 M905 1030 L980 1095 L945 1185"
          stroke="#b6d0eb"
          strokeWidth="2.5"
          fill="none"
          opacity="0.38"
        />
        {/* converging bootprints & cloven tracks along snowy bank */}
        {[
          [560, 1020],
          [645, 975],
          [730, 938],
          [820, 902],
          [905, 872],
          [1390, 985],
          [1315, 940],
          [1235, 902],
          [1160, 874],
        ].map(([tx, ty], i) => (
          <g key={i} transform={`translate(${tx} ${ty})`}>
            <ellipse cx="-4" cy="0" rx="5" ry="9" fill="#08111d" opacity="0.82" />
            <ellipse cx="5" cy="0" rx="5" ry="9" fill="#08111d" opacity="0.82" />
          </g>
        ))}

        {/* towering close dark pine trunks framing the trail */}
        {[185, 420, 1525, 1750].map((tx, i) => (
          <g key={tx}>
            <rect x={tx} y="-140" width={54 + (i % 2) * 16} height="1320" fill="#050b13" />
            {/* snow-dusted bark edge */}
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

// 8. DEER: Frozen creek clearing with six upright-still stags and the towering central antlered stag holding the false light
const Deer25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getDeerCam(frame, dur);
  const fl = warmPulse(frame, 17);

  return (
    <>
      {/* FAR (0.15): stormy night sky, shrouded pale moon, drifting storm clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={206} n={56} xMin={-360} xMax={2280} yMin={-180} yMax={420} />
        <Moon x={960} y={195} r={76} op={0.68} />
        <CloudBand frame={frame} speed={0.28} op={0.46} />
      </ParallaxLayer>

      {/* MID (0.45): snowy pines enclosing the frozen creek pocket + valley mist */}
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
        <SoftFog frame={frame} y={710} speed={0.48} op={0.3} scaleY={1.08} tint="#93aecf" phase={340} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): six upright-still stags flanking the snowy creek banks in fog */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <DeerSilhouette x={340} y={705} scale={0.76} bodyColor="#07101c" antlerColor="#8ba8c9" opacity={0.82} frame={frame} />
        <DeerSilhouette x={545} y={695} scale={0.82} bodyColor="#060e18" antlerColor="#93b0d1" headTilt={-3} opacity={0.88} frame={frame} />
        <DeerSilhouette x={740} y={685} scale={0.72} bodyColor="#07101c" antlerColor="#88a5c7" opacity={0.8} frame={frame} />

        <DeerSilhouette x={1210} y={688} scale={0.74} bodyColor="#07101c" antlerColor="#88a5c7" opacity={0.8} flipX frame={frame} />
        <DeerSilhouette x={1395} y={698} scale={0.84} bodyColor="#060e18" antlerColor="#93b0d1" headTilt={4} opacity={0.88} flipX frame={frame} />
        <DeerSilhouette x={1605} y={708} scale={0.78} bodyColor="#07101c" antlerColor="#8ba8c9" opacity={0.82} flipX frame={frame} />
        <SoftFog frame={frame} y={775} speed={-0.42} op={0.28} scaleY={1.0} tint="#9eb7d6" phase={1080} />
      </ParallaxLayer>

      {/* MAIN (1.0): cracked frozen Cedar Creek clearing, snow boulders, towering seventh stag with tilted head & hovering false light */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="-460" y="790" width="2840" height="620" fill="url(#snowFieldGrad)" />
        {/* frozen creek ice pocket */}
        <ellipse cx="960" cy="915" rx="680" ry="120" fill="url(#iceCreekGrad)" opacity="0.72" />
        {/* frost-covered creek boulders */}
        <ellipse cx="670" cy="870" rx="76" ry="34" fill="#17283d" />
        <ellipse cx="668" cy="858" rx="60" ry="16" fill="#6f90b5" opacity="0.48" />
        <ellipse cx="1265" cy="878" rx="86" ry="38" fill="#17283d" />
        <ellipse cx="1262" cy="864" rx="68" ry="18" fill="#6f90b5" opacity="0.48" />

        {/* subtle ice reflection of the false antler light */}
        <ellipse cx="960" cy="925" rx="185" ry="26" fill="url(#falseLightGlow)" opacity={0.3 * fl} />

        {/* towering central seventh stag with head tilted sideways & false light suspended in branching tines */}
        <DeerSilhouette
          x={960}
          y={678}
          scale={1.48}
          bodyColor="#04080e"
          antlerColor="#b7cde6"
          headTilt={11}
          falseLight
          frame={frame}
        />
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): blowing blizzard streaks sweeping across clearing */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <SnowOverlay frame={frame} seed={489} count={82} windX={-10.5} fallY={4.0} streakLen={2.8} rMin={1.5} rMax={3.4} opMax={0.54} />
      </ParallaxLayer>

      {/* FG (1.72): blurred dark winter pine limbs framing corners */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundWinterBranches frame={frame} variant="deer" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): layered silver blizzard fog crossing right in front of the herd */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={855} speed={0.72} op={0.32} scaleY={1.16} tint="#94aecf" phase={820} />
        <SoftFog frame={frame} y={620} speed={-0.66} op={0.26} scaleY={1.04} tint="#acc5e3" phase={260} />
        <SoftFog frame={frame} y={390} speed={0.48} op={0.18} scaleY={0.88} tint="#96b0cf" phase={1480} />
      </ParallaxLayer>
    </>
  );
};

// 9. RIDGE: Panoramic moonlit Pinehollow Ridge with lone silhouette, antlered shadows & drifting amber glow
const Ridge25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getRidgeCam(frame, dur);
  const fl = warmPulse(frame, 13);
  const glowDriftX = Math.sin(frame * 0.022) * 10;
  const glowDriftY = Math.cos(frame * 0.036) * 6;

  return (
    <>
      {/* FAR (0.15): deep winter night sky, bright stars, large pale full moon */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={207} n={105} xMin={-360} xMax={2280} yMin={-180} yMax={540} />
        <Moon x={960} y={260} r={112} />
        <CloudBand frame={frame} speed={0.22} op={0.36} />
      </ParallaxLayer>

      {/* MID (0.45): far snow-draped peaks & moonlit crest */}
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

      {/* MAIN_BACK (0.85): main Pinehollow Ridge crest, pines, lone silhouetted figure & emerging antler shadows */}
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
          xMax={920}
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

        {/* lone silhouetted traveler pausing near the windswept crest */}
        <g transform="translate(1150 618)">
          <ellipse cx="0" cy="-42" rx="8" ry="10" fill="#04080e" />
          <path d="M-12 -30 L12 -30 L16 8 L-15 8 Z" fill="#04080e" />
          <line x1="-6" y1="8" x2="-9" y2="34" stroke="#04080e" strokeWidth="6" />
          <line x1="6" y1="8" x2="10" y2="34" stroke="#04080e" strokeWidth="6" />
          {/* raised arm pointing toward drifting amber shimmer */}
          <line x1="10" y1="-22" x2="34" y2="-36" stroke="#04080e" strokeWidth="5" strokeLinecap="round" />
        </g>

        {/* antlered silhouettes stepping smoothly out along the ridge line behind him */}
        <DeerSilhouette x={1272} y={562} scale={0.44} bodyColor="#040910" antlerColor="#9cb8d6" frame={frame} />
        <DeerSilhouette x={1358} y={578} scale={0.38} bodyColor="#050b13" antlerColor="#94b0cf" flipX frame={frame} />
        <DeerSilhouette x={1025} y={625} scale={0.36} bodyColor="#050b13" antlerColor="#94b0cf" frame={frame} />

        {/* tiny drifting pale amber light hovering above the ridge crest */}
        <g transform={`translate(${1265 + glowDriftX} ${462 + glowDriftY})`}>
          <circle cx="0" cy="0" r="72" fill="url(#falseLightGlow)" opacity={0.68 * fl} />
          <circle cx="0" cy="0" r="10" fill="#ffdf91" opacity={0.92 * fl} />
        </g>
      </ParallaxLayer>

      {/* MAIN (1.0): lower foreground snowy slope & frozen valley winding below */}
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

      {/* FG_FOG (1.95): rolling ridge whiteout fog crossing in front */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={810} speed={-0.92} op={0.32} scaleY={1.15} tint="#96b0cf" phase={520} />
        <SoftFog frame={frame} y={615} speed={-1.15} op={0.26} scaleY={1.0} tint="#acc5e3" phase={1240} />
      </ParallaxLayer>
    </>
  );
};

// 10. LANTERN: Close swaying brass storm lantern on frost-rimed porch hook overlooking snowy clearing & neatly folded coat
const Lantern25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getLanternCam(frame, dur);
  const swing = Math.sin(frame * 0.02) * 2.4;

  return (
    <>
      {/* FAR (0.15): deep calm winter night sky, crisp stars, pale moon */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={208} n={85} xMin={-360} xMax={2280} yMin={-180} yMax={500} />
        <Moon x={1560} y={190} r={60} />
      </ParallaxLayer>

      {/* MID (0.45): calm snow-laden pine treeline around clearing */}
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
        <SoftFog frame={frame} y={820} speed={0.3} op={0.22} scaleY={0.98} tint="#8ea7c7" phase={300} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): moonlit snowy clearing with curved hoofprint edge & neatly folded dark wool parka */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <rect x="-460" y="855" width="2840" height="560" fill="url(#snowFieldGrad)" />
        {/* subtle arc of southern hoofprint ring */}
        <path
          d="M360 995 Q 960 905 1560 995"
          fill="none"
          stroke="#101f33"
          strokeWidth="8"
          strokeDasharray="10 18"
          opacity="0.55"
        />
        {/* Owen's empty wool parka folded neatly into a dry square just outside the ring */}
        <g transform="translate(1310 936)">
          <ellipse cx="0" cy="18" rx="48" ry="12" fill="#07101c" opacity="0.55" />
          <polygon points="-38,8 -28,-12 30,-10 38,10" fill="#1d242e" stroke="#0b1017" strokeWidth="3" />
          <polygon points="-28,-12 30,-10 24,-2 -24,-3" fill="#2c3747" opacity="0.82" />
        </g>
      </ParallaxLayer>

      {/* MAIN (1.0): frost-rimed cedar porch beam & iron hook holding the large swaying brass storm lantern */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* dark cedar porch eave overhead */}
        <rect x="-460" y="-120" width="2840" height="175" fill="#120c07" />
        <rect x="-460" y="50" width="2840" height="10" fill="#6b8aad" opacity="0.3" />
        {/* iron hook descending from porch beam */}
        <path d="M960 55 V215 Q 960 250 944 260" stroke="#0d1118" strokeWidth="12" fill="none" strokeLinecap="round" />

        {/* iconic swaying Hollow Lantern */}
        <g transform={`translate(960 465) rotate(${swing} 0 -215)`}>
          <Lantern x={0} y={0} s={2.35} frame={frame} />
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
      case "deer":
        return <Deer25D frame={frame} dur={dur} />;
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
        <AbsoluteFill style={{ opacity: interpolate(frame, [5400, 5430, 5610, 5640], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <Img src={staticFile("simulasi-deer.webp")} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${interpolate(frame, [5400, 5640], [1.03, 1.1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}) translate(${interpolate(frame, [5400, 5640], [18, -18], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px, ${interpolate(frame, [5400, 5640], [6, -6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)` }} />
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
