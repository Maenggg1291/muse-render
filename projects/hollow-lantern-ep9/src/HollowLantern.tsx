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
const flick = (f: number, s: number) =>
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
    <radialGradient id="moonglow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e9e7da" stopOpacity="0.5" />
      <stop offset="100%" stopColor="#e9e7da" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="lampglow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffcf7d" stopOpacity="0.85" />
      <stop offset="60%" stopColor="#ffb84d" stopOpacity="0.25" />
      <stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="deskGlow25d" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffca72" stopOpacity="0.62" />
      <stop offset="45%" stopColor="#ff9e3d" stopOpacity="0.24" />
      <stop offset="100%" stopColor="#ff8c26" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="headlampBeam" x1="1" y1="0.5" x2="0" y2="0.5">
      <stop offset="0%" stopColor="#ffd788" stopOpacity="0.55" />
      <stop offset="45%" stopColor="#ffbf5e" stopOpacity="0.18" />
      <stop offset="100%" stopColor="#ffbf5e" stopOpacity="0" />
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

const Sky: React.FC = () => (
  <rect x="0" y="0" width="1920" height="1080" fill="url(#sky)" />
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
  const fl = flick(frame, 7);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="30" r="150" fill="url(#lampglow)" opacity={0.8 * fl} />
      <path d="M-26 -58 Q 0 -92 26 -58" stroke="#05070a" strokeWidth="9" fill="none" />
      <rect x="-34" y="-60" width="68" height="12" rx="5" fill="#05070a" />
      <rect x="-40" y="-48" width="80" height="118" rx="10" fill="#0a0e14" />
      <rect
        x="-28"
        y="-36"
        width="56"
        height="94"
        rx="7"
        fill="#ffca66"
        opacity={0.82 + 0.18 * fl}
      />
      <ellipse cx="0" cy="26" rx="10" ry="24" fill="#ff9d2e" opacity={0.9 * fl} />
      <ellipse cx="0" cy="34" rx="5" ry="13" fill="#fff3c4" />
      <rect x="-44" y="70" width="88" height="12" rx="5" fill="#05070a" />
    </g>
  );
};

// Tall dark wool-coated conductor silhouette with peaked cap and optional brass lantern
const ConductorFigure: React.FC<{
  x: number;
  y: number;
  s?: number;
  frame: number;
  withLantern?: boolean;
  op?: number;
}> = ({ x, y, s = 1, frame, withLantern = true, op = 0.96 }) => {
  const lanternSway = Math.sin(frame * 0.025) * 3.5;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
      {/* boots */}
      <path d="M-22 0 L-8 0 L-6 18 L-28 18 Z" fill="#040609" />
      <path d="M8 0 L22 0 L28 18 L6 18 Z" fill="#040609" />
      {/* legs */}
      <rect x="-20" y="-68" width="14" height="70" fill="#070a0f" />
      <rect x="6" y="-68" width="14" height="70" fill="#070a0f" />
      {/* long double-breasted navy-black overcoat */}
      <path d="M-38 -216 L38 -216 L52 -36 L-52 -36 Z" fill="#080c12" />
      <path d="M-40 -216 Q 0 -228 40 -216 L46 -170 L-46 -170 Z" fill="#0c121b" />
      {/* subtle tarnished brass buttons */}
      {[0, 1, 2, 3].map((i) => (
        <g key={i} fill="#8a7243" opacity="0.55">
          <circle cx="-11" cy={-188 + i * 28} r="2.6" />
          <circle cx="11" cy={-188 + i * 28} r="2.6" />
        </g>
      ))}
      {/* left arm at side */}
      <path d="M-36 -208 L-54 -116 L-40 -112 L-24 -184 Z" fill="#06090e" />
      {/* right arm holding lantern outward */}
      <path
        d={
          withLantern
            ? "M36 -208 L78 -144 L66 -134 L28 -182 Z"
            : "M36 -208 L54 -116 L40 -112 L24 -184 Z"
        }
        fill="#06090e"
      />
      {/* head in shadow beneath conductor cap */}
      <ellipse cx="0" cy="-242" rx="18" ry="22" fill="#0a0d12" />
      {/* pale chin glint beneath deep brim shadow */}
      <path d="M-9 -228 Q 0 -221 9 -228" stroke="#6f7a88" strokeWidth="2.5" fill="none" opacity="0.45" />
      {/* stiff peaked conductor cap */}
      <path d="M-24 -256 L24 -256 L28 -276 Q 0 -284 -28 -276 Z" fill="#090e16" />
      <rect x="-24" y="-260" width="48" height="6" fill="#2c3747" opacity="0.7" />
      <path d="M-30 -254 Q 4 -244 34 -254 L26 -258 L-26 -258 Z" fill="#040609" />
      {/* hanging brass lantern */}
      {withLantern && (
        <g transform={`translate(76 -138) rotate(${lanternSway} 0 0)`}>
          <path d="M0 0 L0 26" stroke="#040609" strokeWidth="4" />
          <Lantern x={0} y={56} s={0.44} frame={frame} />
        </g>
      )}
    </g>
  );
};

// Blurred foreground dark pine boughs and railside wooden posts framing outer edges
const ForegroundRailFraming: React.FC<{
  frame: number;
  variant?: "station" | "platform" | "train";
}> = ({ frame, variant = "station" }) => {
  const swayL = Math.sin(frame * 0.017) * 10;
  const swayR = Math.sin(frame * 0.019 + 1.3) * 10;
  return (
    <g>
      {/* Left blurred timber telegraph/canopy post */}
      <rect
        x={variant === "platform" ? -40 : -75}
        y="-240"
        width={variant === "platform" ? 135 : 96}
        height="1580"
        fill="#030508"
        opacity="0.95"
      />
      {variant !== "platform" && (
        <rect x="-110" y="140" width="235" height="24" fill="#04070b" opacity="0.92" />
      )}
      {/* Upper-left blurred pine branches */}
      <g stroke="#030608" fill="none" strokeLinecap="round">
        <path
          d={`M-260 -80 Q ${80 + swayL * 0.4} 50 ${340 + swayL} 125 Q ${430 + swayL} 152 ${505 + swayL * 1.1} 195`}
          strokeWidth="38"
        />
        <path d={`M110 64 Q ${220 + swayL * 0.6} 22 ${355 + swayL} -36`} strokeWidth="22" />
        <path d={`M260 105 Q ${345 + swayL * 0.7} 165 ${415 + swayL} 245`} strokeWidth="18" />
      </g>
      <g fill="#030608" opacity="0.92">
        <polygon points={`120,68 ${210 + swayL * 0.5},165 ${85 + swayL * 0.3},145`} />
        <polygon points={`235,102 ${340 + swayL * 0.7},215 ${195 + swayL * 0.5},185`} />
        <polygon points={`345,132 ${455 + swayL},228 ${310 + swayL * 0.7},205`} />
      </g>

      {/* Right blurred timber post */}
      <rect
        x={variant === "train" ? 1860 : 1895}
        y="-240"
        width="110"
        height="1580"
        fill="#030508"
        opacity="0.94"
      />
      {/* Upper-right blurred pine branches */}
      <g stroke="#030608" fill="none" strokeLinecap="round">
        <path
          d={`M2220 -85 Q ${1925 + swayR * 0.4} 42 ${1715 + swayR} 118 Q ${1635 + swayR} 145 ${1570 + swayR * 1.1} 188`}
          strokeWidth="36"
        />
        <path d={`M1855 58 Q ${1745 + swayR * 0.6} 18 ${1615 + swayR} -32`} strokeWidth="20" />
        <path d={`M1750 104 Q ${1690 + swayR * 0.7} 178 ${1635 + swayR} 260`} strokeWidth="18" />
      </g>
      <g fill="#030608" opacity="0.92">
        <polygon points={`1815,65 ${1715 + swayR * 0.5},168 ${1850 + swayR * 0.3},148`} />
        <polygon points={`1725,112 ${1620 + swayR * 0.7},220 ${1760 + swayR * 0.5},192`} />
      </g>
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

const getStationCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.52;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  const b1 = makeCam(frame, 0, mid + half, -95, 55, -10, 4, 1.0, 1.07);
  const b2 = makeCam(frame, mid - half, d, 55, 18, 4, -8, 1.07, 1.15);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getPlatformCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.48;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  const b1 = makeCam(frame, 0, mid + half, 72, -18, 14, -4, 1.0, 1.09);
  const b2 = makeCam(frame, mid - half, d, -18, -58, -4, -18, 1.09, 1.18);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getTrainCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  const b1 = makeCam(frame, 0, mid + half, -115, 38, -8, 4, 1.02, 1.07);
  const b2 = makeCam(frame, mid - half, d, 38, 108, 4, -4, 1.07, 1.15);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

// ---------- 2.5D parallax scenes ----------
const Casewall25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCasewallCam(frame, dur);
  const dustRnd = mulberry32(307);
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
    { x: 300, y: 300, rot: -4, label: "BRAMWELL 1961", kind: "depot" },
    { x: 720, y: 280, rot: 3, label: "TRAIN NO. 7", kind: "train" },
    { x: 1140, y: 310, rot: -2, label: "MILEPOST 44", kind: "rails" },
    { x: 520, y: 600, rot: 2, label: "02:14 AM", kind: "lantern" },
    { x: 980, y: 590, rot: -3, label: "RAZED OCT 62", kind: "tunnel" },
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

      {/* MAIN (1.0): Ep9 case board, header, night-train polaroids, red string, pushpins, NO SUCH STATION stamp */}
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
          REMOVED 1962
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
          CASE FILE - NIGHT TRAIN
        </text>

        {polaroids.map((p, i) => (
          <g key={i} transform={`rotate(${p.rot} ${p.x + 150} ${p.y + 130})`}>
            <rect x={p.x + 8} y={p.y + 10} width="300" height="300" fill="#0c0805" opacity="0.45" />
            <rect x={p.x} y={p.y} width="300" height="300" fill="#efe9da" />
            <rect x={p.x + 22} y={p.y + 22} width="256" height="210" fill="#0c1522" />
            {p.kind === "depot" && (
              <>
                <polygon
                  points={`${p.x + 48},${p.y + 148} ${p.x + 150},${p.y + 88} ${p.x + 252},${p.y + 148}`}
                  fill="#05080d"
                />
                <rect x={p.x + 68} y={p.y + 148} width="164" height="84" fill="#070a10" />
                <circle
                  cx={p.x + 216}
                  cy={p.y + 164}
                  r="30"
                  fill="url(#lampglow)"
                  opacity={0.75 * flick(frame, i + 2)}
                />
              </>
            )}
            {p.kind === "train" && (
              <>
                <rect x={p.x + 32} y={p.y + 124} width="236" height="82" rx="6" fill="#05080d" />
                {[0, 1, 2, 3, 4].map((w) => (
                  <rect
                    key={w}
                    x={p.x + 48 + w * 42}
                    y={p.y + 142}
                    width="26"
                    height="32"
                    fill="#ffbf5e"
                    opacity={0.75 * flick(frame, i + w)}
                  />
                ))}
                <rect x={p.x + 22} y={p.y + 206} width="256" height="26" fill="#04070b" />
              </>
            )}
            {p.kind === "rails" && (
              <>
                <circle cx={p.x + 214} cy={p.y + 72} r="20" fill="#dfd9c6" opacity="0.8" />
                <path
                  d={`M${p.x + 68} ${p.y + 232} L${p.x + 142} ${p.y + 122} M${p.x + 232} ${p.y + 232} L${p.x + 158} ${p.y + 122}`}
                  stroke="#7f8ea0"
                  strokeWidth="4"
                />
              </>
            )}
            {p.kind === "lantern" && (
              <>
                <circle
                  cx={p.x + 150}
                  cy={p.y + 132}
                  r="58"
                  fill="url(#lampglow)"
                  opacity={0.85 * flick(frame, i + 5)}
                />
                <rect x={p.x + 136} y={p.y + 108} width="28" height="48" rx="4" fill="#ffca66" />
                <rect x={p.x + 132} y={p.y + 102} width="36" height="7" fill="#05070a" />
                <rect x={p.x + 132} y={p.y + 156} width="36" height="7" fill="#05070a" />
              </>
            )}
            {p.kind === "tunnel" && (
              <>
                <path
                  d={`M${p.x + 62} ${p.y + 232} L${p.x + 62} ${p.y + 128} Q${p.x + 150} ${p.y + 52} ${p.x + 238} ${p.y + 128} L${p.x + 238} ${p.y + 232} Z`}
                  fill="#020305"
                />
                <circle
                  cx={p.x + 150}
                  cy={p.y + 168}
                  r="26"
                  fill="url(#lampglow)"
                  opacity={0.6 * flick(frame, i + 7)}
                />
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

        <g transform="rotate(-8 1455 820)">
          <rect
            x="1240"
            y="772"
            width="430"
            height="92"
            fill="none"
            stroke="#c62f2f"
            strokeWidth="7"
          />
          <text
            x="1455"
            y="832"
            textAnchor="middle"
            fontFamily="monospace"
            fontWeight="bold"
            fontSize="36"
            letterSpacing="4"
            fill="#c62f2f"
          >
            NO SUCH STATION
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
          opacity={0.55 * flick(frame, 11)}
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
          opacity={0.28 * flick(frame, 13)}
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

// Small weathered wooden depot platform at night, hanging BRAMWELL sign, bench, lantern, pine layers, tracks
const Station25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getStationCam(frame, dur);
  const signSway = Math.sin(frame * 0.018) * 1.4;
  const fl = flick(frame, 5);

  return (
    <>
      {/* FAR (0.15): night sky, stars, moon, drifting clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={91} n={85} xMin={-360} xMax={2280} yMin={-160} yMax={540} />
        <Moon x={1560} y={175} r={66} />
        <CloudBand frame={frame} speed={0.13} op={0.34} />
      </ParallaxLayer>

      {/* MID (0.45): distant ridge + tall pine forest + low valley mist */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 715 Q 140 540 620 645 Q 1120 710 1620 620 T 2380 710 V1380 H-460 Z"
          fill="#0b1522"
        />
        <PineBand
          seed={211}
          baseY={740}
          hMin={150}
          hMax={290}
          color="#08121c"
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={720} speed={0.22} op={0.16} scaleY={0.9} tint="#7e94b3" phase={260} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): closer dense pine treeline + separating mist behind depot */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <PineBand
          seed={212}
          baseY={820}
          hMin={210}
          hMax={380}
          color="#060f14"
          density={38}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={775} speed={-0.28} op={0.18} scaleY={0.95} tint="#8ea4c2" phase={1040} />
      </ParallaxLayer>

      {/* MAIN (1.0): gravel bed, steel tracks, wooden depot platform, shelter building, hanging sign, bench, lantern */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* dark forest ground & gravel ballast */}
        <rect x="-460" y="815" width="2840" height="585" fill="#0b1012" />
        <polygon points="-460,910 2380,875 2380,1045 -460,1115" fill="#171b20" />
        {/* crossties along track */}
        {Array.from({ length: 28 }, (_, i) => {
          const tx = -360 + i * 102;
          const ty = 980 - i * 2.2;
          return (
            <rect
              key={i}
              x={tx}
              y={ty}
              width="34"
              height="92"
              fill="#23180f"
              transform={`translate(${(ty * 0.532).toFixed(1)} 0) skewX(-28)`}
            />
          );
        })}
        {/* gleaming steel rails */}
        <line x1="-460" y1="988" x2="2380" y2="914" stroke="#6f7f8e" strokeWidth="8" />
        <line x1="-460" y1="1062" x2="2380" y2="982" stroke="#8595a6" strokeWidth="10" />

        {/* raised wooden depot platform */}
        <rect x="260" y="838" width="1390" height="28" fill="#322316" stroke="#181009" strokeWidth="3" />
        <rect x="260" y="866" width="1390" height="44" fill="#1c130b" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <rect key={i} x={310 + i * 165} y="866" width="24" height="58" fill="#120b06" />
        ))}
        {/* platform plank seams */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
          <rect key={i} x={300 + i * 125} y="838" width="3" height="28" fill="#181009" />
        ))}

        {/* wooden depot building */}
        <g transform="translate(500 410)">
          {/* main timber cabin */}
          <rect x="40" y="130" width="520" height="298" fill="#1b140d" stroke="#0d0905" strokeWidth="4" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <rect key={i} x="40" y={162 + i * 34} width="520" height="3" fill="#110c07" />
          ))}
          {/* extended canopy overhang to right */}
          <rect x="560" y="148" width="290" height="16" fill="#130e08" />
          <rect x="812" y="164" width="22" height="264" fill="#1e160e" />
          <path d="M560 220 L628 164 M812 220 L744 164" stroke="#1e160e" strokeWidth="14" />
          {/* pitched shingle roof */}
          <polygon points="-24,148 310,16 882,148 860,166 -8,166" fill="#100c08" />
          <polygon points="-24,148 310,16 610,148" fill="#17120d" opacity="0.85" />
          {/* brick chimney */}
          <rect x="132" y="14" width="36" height="86" fill="#1c1410" />
          {/* shuttered ticket window */}
          <rect x="128" y="206" width="150" height="118" fill="#0d0a07" stroke="#2c2014" strokeWidth="8" />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={136 + i * 28} y="210" width="22" height="110" fill="#221910" stroke="#0b0805" strokeWidth="2" />
          ))}
          <rect x="116" y="324" width="174" height="14" fill="#2c2014" />
          {/* narrow dark station door */}
          <rect x="360" y="198" width="108" height="230" fill="#0b0805" stroke="#2b1f13" strokeWidth="6" />
          <rect x="378" y="218" width="72" height="84" fill="#111b28" opacity="0.65" />
          <circle cx="450" cy="322" r="5" fill="#9c8048" />

          {/* hanging BRAMWELL wooden sign swaying gently on iron chains */}
          <g transform={`translate(686 164) rotate(${signSway} 0 0)`}>
            <line x1="-96" y1="0" x2="-96" y2="34" stroke="#363d46" strokeWidth="4" />
            <line x1="96" y1="0" x2="96" y2="34" stroke="#363d46" strokeWidth="4" />
            <rect
              x="-126"
              y="32"
              width="252"
              height="68"
              rx="4"
              fill="#211810"
              stroke="#463726"
              strokeWidth="4"
            />
            <text
              x="0"
              y="76"
              textAnchor="middle"
              fontFamily="Georgia, serif"
              fontWeight="bold"
              fontSize="31"
              letterSpacing="5"
              fill="#ddd2bc"
            >
              BRAMWELL
            </text>
          </g>

          {/* glowing brass lantern hanging near awning post */}
          <circle cx="792" cy="270" r="195" fill="url(#lampglow)" opacity={0.42 * fl} />
          <path d="M812 204 L782 204 L782 222" stroke="#0d0e12" strokeWidth="6" fill="none" />
          <Lantern x={782} y={258} s={0.58} frame={frame} />
        </g>

        {/* empty wooden waiting bench on right side of platform */}
        <g transform="translate(1395 752)">
          <rect x="0" y="0" width="195" height="16" fill="#2e2115" stroke="#130d08" strokeWidth="2" />
          <rect x="0" y="22" width="195" height="16" fill="#291d12" stroke="#130d08" strokeWidth="2" />
          <rect x="-8" y="48" width="211" height="14" fill="#362618" stroke="#130d08" strokeWidth="2" />
          <rect x="16" y="16" width="12" height="72" fill="#171009" />
          <rect x="167" y="16" width="12" height="72" fill="#171009" />
        </g>

        {/* weathered white milepost 44 on left */}
        <g transform="translate(335 745)">
          <rect x="-14" y="0" width="28" height="96" fill="#a8a08e" opacity="0.72" />
          <rect x="-14" y="0" width="28" height="14" fill="#1b1815" />
          <text x="0" y="54" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="22" fill="#1b1815">
            44
          </text>
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): close railside embankment weeds/timber edge */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <PineBand
          seed={213}
          baseY={1185}
          hMin={90}
          hMax={175}
          color="#040909"
          density={22}
          xMin={-480}
          xMax={2400}
          bottomY={1440}
        />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground pine boughs & telegraph posts moving fastest */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundRailFraming frame={frame} variant="station" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): layered fog bands drifting clearly IN FRONT of depot and tracks */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={845} speed={0.56} op={0.27} scaleY={1.15} tint="#89a1c1" phase={900} />
        <SoftFog frame={frame} y={715} speed={0.74} op={0.25} scaleY={1.0} tint="#a6bddc" phase={360} />
        <SoftFog frame={frame} y={620} speed={-0.44} op={0.15} scaleY={0.8} tint="#93accb" phase={1620} />
      </ParallaxLayer>
    </>
  );
};

// Empty platform close-up: receding planks, timetable board, vintage suitcase, figure far in fog
const Platform25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getPlatformCam(frame, dur);
  const fl = flick(frame, 11);

  return (
    <>
      {/* FAR (0.15): night sky, stars, pale moon, clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={92} n={75} xMin={-360} xMax={2280} yMin={-160} yMax={520} />
        <Moon x={360} y={185} r={62} />
        <CloudBand frame={frame} speed={0.11} op={0.32} />
      </ParallaxLayer>

      {/* MID (0.45): distant pine treeline & valley mist */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <PineBand
          seed={221}
          baseY={695}
          hMin={165}
          hMax={320}
          color="#08121c"
          density={40}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={670} speed={0.24} op={0.22} scaleY={1.0} tint="#88a0bf" phase={420} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): far receding platform lamp + tall shadowed figure waiting far in the fog */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        {/* distant platform lamp post */}
        <rect x="1158" y="455" width="8" height="240" fill="#10151c" />
        <circle cx="1162" cy="462" r="115" fill="url(#lampglow)" opacity={0.44 * flick(frame, 3)} />
        <rect x="1152" y="454" width="20" height="24" rx="4" fill="#ffd27d" opacity="0.85" />
        {/* tall motionless figure far down the platform in fog */}
        <ConductorFigure x={1095} y={688} s={0.46} frame={frame} withLantern={false} op={0.68} />
        {/* separating fog veil softening the distant figure */}
        <SoftFog frame={frame} y={655} speed={-0.3} op={0.28} scaleY={0.92} tint="#9bb3d1" phase={1200} />
      </ParallaxLayer>

      {/* MAIN (1.0): close-up receding wooden platform planks, rails, timetable board, vintage suitcase */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* dark track bed on right side */}
        <rect x="-460" y="685" width="2840" height="720" fill="#0b1015" />
        {/* receding railroad rails along right of platform */}
        <polygon points="1220,685 1350,685 2420,1180 1850,1360" fill="#161b22" />
        <line x1="1265" y1="685" x2="2120" y2="1240" stroke="#768696" strokeWidth="7" />
        <line x1="1325" y1="685" x2="2410" y2="1155" stroke="#687888" strokeWidth="6" />

        {/* receding wooden platform deck in strong 1-point perspective */}
        <polygon points="-420,1360 950,685 1235,685 1860,1360" fill="#231a12" />
        {/* platform stone/timber edge curb */}
        <polygon points="1225,685 1245,685 1885,1360 1825,1360" fill="#382a1d" />
        <polygon points="1245,685 1245,705 1885,1410 1885,1360" fill="#120d08" />
        {/* receding horizontal plank joints */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
          const t = Math.pow(i / 11, 1.45);
          const y = 695 + t * 620;
          const xL = 945 - t * 1280;
          const xR = 1238 + t * 595;
          return (
            <line
              key={i}
              x1={xL}
              y1={y}
              x2={xR}
              y2={y}
              stroke="#120c07"
              strokeWidth={2 + t * 4}
              opacity="0.85"
            />
          );
        })}
        {/* longitudinal plank seams */}
        {[0.2, 0.4, 0.6, 0.8].map((u, i) => (
          <line
            key={i}
            x1={950 + u * 285}
            y1={685}
            x2={-420 + u * 2280}
            y2={1360}
            stroke="#160f09"
            strokeWidth="3"
            opacity="0.55"
          />
        ))}

        {/* weathered freestanding wooden TIMETABLE BOARD on left */}
        <g transform="translate(320 355)">
          {/* twin timber posts */}
          <rect x="34" y="24" width="22" height="515" fill="#1b130b" />
          <rect x="332" y="24" width="22" height="515" fill="#1b130b" />
          {/* pitched rain hood */}
          <polygon points="0,32 194,-16 388,32 372,46 16,46" fill="#140e09" />
          {/* slate board frame */}
          <rect x="20" y="42" width="348" height="316" fill="#2c2014" stroke="#110b06" strokeWidth="6" />
          <rect x="38" y="60" width="312" height="280" fill="#10151c" />
          <text
            x="194"
            y="102"
            textAnchor="middle"
            fontFamily="monospace"
            fontWeight="bold"
            fontSize="26"
            letterSpacing="4"
            fill="#d9ceb6"
          >
            TIMETABLE
          </text>
          <line x1="56" y1="118" x2="332" y2="118" stroke="#4a5869" strokeWidth="2" />
          <text x="58" y="162" fontFamily="monospace" fontSize="20" fill="#b4bfcc">
            BRAMWELL
          </text>
          <text x="330" y="162" textAnchor="end" fontFamily="monospace" fontSize="20" fill="#ffca72">
            02:14
          </text>
          <text x="58" y="206" fontFamily="monospace" fontSize="18" fill="#8998a8">
            TRAIN NO. 7
          </text>
          <text x="330" y="206" textAnchor="end" fontFamily="monospace" fontSize="18" fill="#8998a8">
            NORTH
          </text>
          <line x1="56" y1="232" x2="332" y2="232" stroke="#2c3745" strokeWidth="2" />
          <text
            x="194"
            y="278"
            textAnchor="middle"
            fontFamily="monospace"
            fontWeight="bold"
            fontSize="21"
            letterSpacing="2"
            fill="#c24943"
            opacity="0.88"
          >
            REMOVED 1962
          </text>
          <text
            x="194"
            y="314"
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="16"
            letterSpacing="2"
            fill="#6c7b8c"
          >
            MILEPOST 44
          </text>
        </g>

        {/* warm brass platform lantern mounted on post next to timetable */}
        <g transform="translate(745 500)">
          <rect x="-8" y="-30" width="16" height="360" fill="#18110a" />
          <path d="M0 -18 L48 -18 L48 6" stroke="#101318" strokeWidth="6" fill="none" />
          <circle cx="48" cy="56" r="190" fill="url(#lampglow)" opacity={0.48 * fl} />
          <Lantern x={48} y={48} s={0.62} frame={frame} />
        </g>

        {/* unattended weathered brown leather SUITCASE resting on the planks */}
        <g transform="translate(835 772)">
          {/* ground shadow */}
          <ellipse cx="95" cy="118" rx="115" ry="20" fill="#090705" opacity="0.65" />
          {/* top leather handle */}
          <path
            d="M66 0 Q 95 -28 124 0"
            stroke="#2c190d"
            strokeWidth="10"
            fill="none"
            strokeLinecap="round"
          />
          {/* suitcase body */}
          <rect
            x="0"
            y="0"
            width="190"
            height="114"
            rx="12"
            fill="#472b17"
            stroke="#1f1108"
            strokeWidth="5"
          />
          {/* reinforced corner patches */}
          <rect x="0" y="0" width="22" height="22" rx="4" fill="#2e1a0d" />
          <rect x="168" y="0" width="22" height="22" rx="4" fill="#2e1a0d" />
          <rect x="0" y="92" width="22" height="22" rx="4" fill="#2e1a0d" />
          <rect x="168" y="92" width="22" height="22" rx="4" fill="#2e1a0d" />
          {/* buckled straps */}
          <rect x="38" y="0" width="16" height="114" fill="#2e1a0d" />
          <rect x="136" y="0" width="16" height="114" fill="#2e1a0d" />
          <rect x="35" y="42" width="22" height="16" rx="2" fill="#b39252" />
          <rect x="133" y="42" width="22" height="16" rx="2" fill="#b39252" />
          {/* dangling paper baggage tag */}
          <g transform="rotate(14 124 2)">
            <line x1="124" y1="0" x2="144" y2="26" stroke="#c8bfa8" strokeWidth="2" />
            <rect x="136" y="24" width="30" height="44" rx="2" fill="#ded6c1" />
            <line x1="142" y1="38" x2="160" y2="38" stroke="#6d5d44" strokeWidth="2" />
            <line x1="142" y1="48" x2="158" y2="48" stroke="#6d5d44" strokeWidth="2" />
          </g>
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): low railside mist motes & dark platform rail corner */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <rect x="-420" y="985" width="380" height="320" fill="#090705" opacity="0.65" />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground canopy post & dark branches moving fastest */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundRailFraming frame={frame} variant="platform" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): layered fog bands drifting clearly IN FRONT of timetable, suitcase & figure */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={840} speed={0.58} op={0.28} scaleY={1.15} tint="#89a1c1" phase={780} />
        <SoftFog frame={frame} y={675} speed={0.72} op={0.28} scaleY={1.02} tint="#a8c0df" phase={240} />
        <SoftFog frame={frame} y={565} speed={-0.46} op={0.18} scaleY={0.85} tint="#93accb" phase={1480} />
      </ParallaxLayer>
    </>
  );
};

// Dark vintage passenger train with lit amber windows stopped in fog, conductor silhouette with lantern
const Train25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getTrainCam(frame, dur);
  const fl = flick(frame, 9);

  return (
    <>
      {/* FAR (0.15): night sky, stars, moon, drifting clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={93} n={85} xMin={-360} xMax={2280} yMin={-160} yMax={520} />
        <Moon x={1590} y={170} r={68} />
        <CloudBand frame={frame} speed={0.15} op={0.35} />
      </ParallaxLayer>

      {/* MID (0.45): mountain ridge, far pine forest, valley haze */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 680 Q 120 510 580 615 Q 1080 685 1620 585 T 2380 685 V1380 H-460 Z"
          fill="#0b1523"
        />
        <PineBand
          seed={231}
          baseY={725}
          hMin={160}
          hMax={300}
          color="#08121c"
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={705} speed={0.22} op={0.17} scaleY={0.9} tint="#7e94b3" phase={340} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): close pines + gentle rising locomotive steam behind the coaches */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <PineBand
          seed={232}
          baseY={825}
          hMin={190}
          hMax={355}
          color="#060f14"
          density={36}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        {/* smooth slow-rising steam plumes behind locomotive */}
        <g fill="#9db2cc" filter="url(#cloudBlur25d)">
          {[0, 1, 2, 3, 4].map((i) => {
            const t = (frame * 0.004 + i / 5) % 1;
            const sx = 240 + t * 185 + Math.sin(frame * 0.015 + i * 1.4) * 18;
            const sy = 525 - t * 230;
            const r = 42 + t * 88;
            return <circle key={i} cx={sx} cy={sy} r={r} opacity={0.22 * (1 - t)} />;
          })}
        </g>
        <SoftFog frame={frame} y={760} speed={-0.3} op={0.18} scaleY={0.95} tint="#8ea4c2" phase={1120} />
      </ParallaxLayer>

      {/* MAIN (1.0): tracks, dark passenger train with warm lit windows, headlamp beam, conductor with lantern */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* dark embankment & gravel track bed */}
        <rect x="-460" y="810" width="2840" height="590" fill="#090e10" />
        <polygon points="-460,825 2380,825 2380,965 -460,965" fill="#171b21" />
        {/* wooden ties */}
        {Array.from({ length: 34 }, (_, i) => (
          <rect key={i} x={-420 + i * 84} y="852" width="28" height="72" fill="#22170e" />
        ))}
        {/* dual steel rails */}
        <rect x="-460" y="866" width="2840" height="7" fill="#6f7f8e" />
        <rect x="-460" y="906" width="2840" height="8" fill="#8292a2" />

        {/* dim headlamp cone extending left into fog */}
        <polygon
          points="142,616 -460,480 -460,860 142,652"
          fill="url(#headlampBeam)"
          opacity={0.58 * fl}
        />

        {/* dark locomotive front on left */}
        <g transform="translate(135 505)">
          <rect x="0" y="70" width="245" height="260" rx="14" fill="#0d1117" stroke="#1e2733" strokeWidth="3" />
          <rect x="44" y="18" width="42" height="56" fill="#0b0f14" />
          <rect x="135" y="34" width="66" height="40" rx="8" fill="#0b0f14" />
          {/* headlamp lens */}
          <circle cx="12" cy="128" r="22" fill="#ffe1a0" opacity={0.85 * fl} />
          <circle cx="12" cy="128" r="54" fill="url(#lampglow)" opacity={0.55 * fl} />
          {/* cowcatcher */}
          <polygon points="-48,358 18,358 18,285 -6,285" fill="#0a0d12" />
          {/* drive wheels */}
          {[58, 128, 198].map((wx) => (
            <g key={wx}>
              <circle cx={wx} cy="340" r="32" fill="#090c10" stroke="#313c4a" strokeWidth="5" />
              <circle cx={wx} cy="340" r="9" fill="#3b4757" />
            </g>
          ))}
        </g>

        {/* coach 1 (center-left) */}
        <g transform="translate(392 528)">
          {/* coupling */}
          <rect x="-18" y="242" width="24" height="22" fill="#0a0d12" />
          {/* arched coach roof */}
          <path d="M-8 30 Q 400 -18 808 30 L800 54 L0 54 Z" fill="#0c1118" />
          {/* roof vents */}
          {[140, 320, 500, 680].map((vx) => (
            <rect key={vx} x={vx} y="6" width="38" height="14" rx="3" fill="#141c26" />
          ))}
          {/* coach body */}
          <rect x="0" y="48" width="800" height="262" fill="#111921" stroke="#1e2a36" strokeWidth="3" />
          {/* subtle gold trim stripe */}
          <rect x="0" y="218" width="800" height="5" fill="#7a6235" opacity="0.55" />
          {/* warm lit passenger windows */}
          {[0, 1, 2, 3, 4, 5, 6].map((w) => {
            const wx = 44 + w * 104;
            const wFl = flick(frame, 2 + w * 0.7);
            return (
              <g key={w}>
                <circle
                  cx={wx + 36}
                  cy="144"
                  r="82"
                  fill="url(#lampglow)"
                  opacity={0.22 * wFl}
                />
                <rect
                  x={wx}
                  y="92"
                  width="72"
                  height="96"
                  rx="8"
                  fill="#ffbf5e"
                  opacity={0.74 + 0.14 * wFl}
                />
                {/* arched transom + window sash */}
                <rect x={wx} y="92" width="72" height="22" rx="6" fill="#d99436" opacity="0.65" />
                <line x1={wx} y1="114" x2={wx + 72} y2="114" stroke="#161f29" strokeWidth="4" />
                <line x1={wx + 36} y1="114" x2={wx + 36} y2="188" stroke="#161f29" strokeWidth="3" />
                {/* subtle curtain corners */}
                <polygon points={`${wx},114 ${wx + 16},114 ${wx},158`} fill="#3b2612" opacity="0.55" />
                <polygon points={`${wx + 72},114 ${wx + 56},114 ${wx + 72},158`} fill="#3b2612" opacity="0.55" />
                <rect x={wx} y="92" width="72" height="96" rx="8" fill="none" stroke="#080c12" strokeWidth="5" />
              </g>
            );
          })}
          {/* underframe & bogie wheels */}
          <rect x="24" y="310" width="752" height="20" fill="#080b0f" />
          {[92, 166, 634, 708].map((wx) => (
            <circle key={wx} cx={wx} cy="336" r="24" fill="#070a0e" stroke="#2d3846" strokeWidth="4" />
          ))}
        </g>

        {/* open vestibule & iron steps between coaches */}
        <g transform="translate(1192 528)">
          <rect x="0" y="48" width="94" height="262" fill="#070a0e" />
          <rect x="14" y="78" width="66" height="196" fill="#17120c" />
          {/* warm cabin light spilling out open vestibule door */}
          <rect x="20" y="84" width="54" height="184" fill="#ffbf5e" opacity={0.28 * fl} />
          {/* iron boarding steps */}
          <rect x="12" y="310" width="70" height="10" fill="#232c38" />
          <rect x="12" y="330" width="70" height="10" fill="#232c38" />
          <line x1="12" y1="210" x2="12" y2="338" stroke="#455366" strokeWidth="4" />
          <line x1="82" y1="210" x2="82" y2="338" stroke="#455366" strokeWidth="4" />
        </g>

        {/* coach 2 extending right off-frame */}
        <g transform="translate(1286 528)">
          <path d="M0 30 Q 420 -18 880 30 L880 54 L0 54 Z" fill="#0c1118" />
          <rect x="0" y="48" width="880" height="262" fill="#111921" stroke="#1e2a36" strokeWidth="3" />
          <rect x="0" y="218" width="880" height="5" fill="#7a6235" opacity="0.55" />
          {[0, 1, 2, 3, 4, 5, 6].map((w) => {
            const wx = 44 + w * 104;
            const wFl = flick(frame, 10 + w * 0.8);
            return (
              <g key={w}>
                <circle
                  cx={wx + 36}
                  cy="144"
                  r="76"
                  fill="url(#lampglow)"
                  opacity={0.18 * wFl}
                />
                <rect
                  x={wx}
                  y="92"
                  width="72"
                  height="96"
                  rx="8"
                  fill="#ffbf5e"
                  opacity={w === 2 ? 0.42 : 0.7 + 0.14 * wFl}
                />
                <line x1={wx} y1="114" x2={wx + 72} y2="114" stroke="#161f29" strokeWidth="4" />
                <line x1={wx + 36} y1="114" x2={wx + 36} y2="188" stroke="#161f29" strokeWidth="3" />
                <rect x={wx} y="92" width="72" height="96" rx="8" fill="none" stroke="#080c12" strokeWidth="5" />
              </g>
            );
          })}
          <rect x="24" y="310" width="820" height="20" fill="#080b0f" />
          {[96, 170, 640, 714].map((wx) => (
            <circle key={wx} cx={wx} cy="336" r="24" fill="#070a0e" stroke="#2d3846" strokeWidth="4" />
          ))}
        </g>

        {/* Conductor silhouette standing beside the open vestibule steps holding a glowing brass lantern */}
        <ConductorFigure x={1355} y={928} s={1.08} frame={frame} withLantern />
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): trackside milepost 44 + low embankment foliage */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <g transform="translate(275 865)">
          <rect x="-15" y="0" width="30" height="120" fill="#9a9281" opacity="0.65" />
          <rect x="-15" y="0" width="30" height="16" fill="#181512" />
          <text x="0" y="56" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="22" fill="#181512">
            44
          </text>
        </g>
        <PineBand
          seed={233}
          baseY={1210}
          hMin={95}
          hMax={185}
          color="#040809"
          density={20}
          xMin={-480}
          xMax={2400}
          bottomY={1440}
        />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground pine boughs & railside posts moving fastest */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundRailFraming frame={frame} variant="train" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): layered fog bands crossing clearly IN FRONT of train coaches & conductor */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={850} speed={0.55} op={0.28} scaleY={1.16} tint="#89a1c1" phase={1080} />
        <SoftFog frame={frame} y={705} speed={0.74} op={0.27} scaleY={1.05} tint="#a6bddc" phase={410} />
        <SoftFog frame={frame} y={610} speed={-0.46} op={0.16} scaleY={0.82} tint="#93accb" phase={1690} />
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
  if (kind === "station") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <Station25D frame={frame} dur={dur} />
      </svg>
    );
  }
  if (kind === "platform") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <Platform25D frame={frame} dur={dur} />
      </svg>
    );
  }
  if (kind === "train") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <Train25D frame={frame} dur={dur} />
      </svg>
    );
  }

  // Smooth pan/zoom tailored per supporting kind
  const d = Math.max(1, dur);
  const progress = easeCam(frame / d);
  const zoom =
    kind === "tunnel"
      ? 1.0 + 0.1 * progress
      : kind === "lantern"
        ? 1.02 + 0.07 * progress
        : kind === "door"
          ? 1.0 + 0.08 * progress
          : 1.0 + 0.065 * progress;
  const panX =
    kind === "forest"
      ? -28 + 56 * progress
      : kind === "ridge"
        ? 26 - 52 * progress
        : kind === "interior"
          ? -18 + 36 * progress
          : 0;
  const panY = kind === "door" ? 8 - 16 * progress : 0;
  const cx = 960;
  const cy = 540;

  return (
    <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <Defs />
      <g
        transform={`translate(${cx + panX} ${cy + panY}) scale(${zoom}) translate(${-cx} ${-cy})`}
      >
        {kind === "forest" && (
          <>
            <Sky />
            <Stars seed={12} n={48} />
            <Moon x={1540} y={175} r={54} />
            <PineBand seed={41} baseY={800} hMin={420} hMax={760} color="#0e1c29" />
            <SoftFog frame={frame} y={710} op={0.2} speed={0.48} scaleY={0.95} tint="#89a1c1" phase={200} />
            <PineBand seed={42} baseY={960} hMin={300} hMax={560} color="#0a1712" />
            <SoftFog frame={frame} y={850} op={0.18} speed={-0.34} scaleY={1.0} tint="#93accb" phase={900} />
            <PineBand seed={43} baseY={1080} hMin={220} hMax={420} color="#050d09" density={30} />
            <SoftFog frame={frame} y={930} op={0.22} speed={0.55} scaleY={1.1} tint="#a6bddc" phase={1400} />
          </>
        )}

        {kind === "interior" && (
          <>
            <rect x="-120" y="-80" width="2160" height="1240" fill="#0d0906" />
            {/* mahogany coach wall planks */}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <rect key={i} x="-120" y={110 + i * 108} width="2160" height="4" fill="#080503" />
            ))}
            <rect x="-120" y="880" width="2160" height="280" fill="#120b05" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect key={"f" + i} x={140 + i * 300} y="880" width="4" height="280" fill="#080503" />
            ))}
            {/* frosted night coach window */}
            <rect x="270" y="150" width="430" height="540" fill="#1e3148" />
            <rect
              x="270"
              y="150"
              width="430"
              height="540"
              fill="#aebfd4"
              opacity={0.14 + 0.025 * Math.sin(frame * 0.04)}
            />
            <rect x="476" y="150" width="14" height="540" fill="#0d0906" />
            <rect x="270" y="412" width="430" height="14" fill="#0d0906" />
            <rect x="252" y="132" width="466" height="576" fill="none" stroke="#050403" strokeWidth="14" />
            {/* dark passing pines through frosted pane */}
            <path d="M270 690 L370 500 L460 630 L560 470 L645 600 L700 540 L700 690 Z" fill="#091119" opacity="0.82" />
            {/* frozen bulkhead clock at 02:14 */}
            <circle cx="975" cy="285" r="76" fill="#dfd7c4" stroke="#2c2012" strokeWidth="12" />
            <path d="M975 285 L1016 262 M975 285 L1026 300" stroke="#14100b" strokeWidth="7" strokeLinecap="round" />
            <circle cx="975" cy="285" r="6" fill="#14100b" />
            {/* table + open timetable + brass lantern */}
            <rect x="1210" y="660" width="620" height="28" fill="#21150b" />
            <rect x="1264" y="688" width="26" height="212" fill="#170e06" />
            <rect x="1750" y="688" width="26" height="212" fill="#170e06" />
            <polygon points="1270,660 1385,638 1445,660" fill="#ddd2bc" opacity="0.85" />
            <Lantern x={1530} y={528} s={1.3} frame={frame} />
            <SoftFog frame={frame} y={760} op={0.09} speed={0.28} scaleY={0.9} tint="#9aa6b5" phase={400} />
          </>
        )}

        {kind === "lantern" && (
          <>
            <rect x="-120" y="-80" width="2160" height="1240" fill="#05080f" />
            <PineBand seed={61} baseY={900} hMin={380} hMax={640} color="#081019" xMin={-140} xMax={2080} />
            <rect x="-120" y="880" width="2160" height="280" fill="#0a1210" />
            <g transform={`translate(960 470) rotate(${Math.sin(frame * 0.02) * 2.2} 0 -180)`}>
              <Lantern x={0} y={0} s={2.5} frame={frame} />
            </g>
            <SoftFog frame={frame} y={830} op={0.24} speed={0.5} scaleY={1.1} tint="#8fa5c4" phase={300} />
            <SoftFog frame={frame} y={640} op={0.16} speed={-0.38} scaleY={0.9} tint="#a6bddc" phase={1100} />
          </>
        )}

        {kind === "ridge" && (
          <>
            <Sky />
            <Stars seed={14} n={90} />
            <Moon x={960} y={320} r={116} />
            <path d="M-120 760 L420 620 L860 716 L1280 596 L1620 700 L2060 640 V1160 H-120 Z" fill="#0a141f" />
            <path d="M-120 880 L520 790 L1080 862 L1560 800 L2060 850 V1160 H-120 Z" fill="#060d13" />
            <ConductorFigure x={1290} y={612} s={0.56} frame={frame} withLantern={false} op={0.82} />
            <SoftFog frame={frame} y={800} op={0.2} speed={0.42} scaleY={1.0} tint="#89a1c1" phase={500} />
          </>
        )}

        {kind === "door" && (
          <>
            <rect x="-120" y="-80" width="2160" height="1240" fill="#161009" />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <rect key={i} x="-120" y={118 + i * 120} width="2160" height="4" fill="#0e0803" />
            ))}
            <rect x="-120" y="990" width="2160" height="170" fill="#120c06" />
            {/* heavy coach vestibule door */}
            <rect x="660" y="60" width="600" height="1020" fill="#2b1d10" />
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={690 + i * 140} y="60" width="6" height="1020" fill="#170e05" />
            ))}
            {/* frosted upper transom panes */}
            <rect x="716" y="150" width="200" height="260" fill="#182738" stroke="#54401f" strokeWidth="4" />
            <rect x="1004" y="150" width="200" height="260" fill="#182738" stroke="#54401f" strokeWidth="4" />
            <rect x="716" y="470" width="200" height="330" fill="#1d130a" stroke="#54401f" strokeWidth="3" />
            <rect x="1004" y="470" width="200" height="330" fill="#1d130a" stroke="#54401f" strokeWidth="3" />
            {/* brass handle & slide bolt */}
            <circle cx="1228" cy="560" r="13" fill="#a8843e" />
            <rect x="1194" y="492" width="52" height="12" rx="3" fill="#8f6f32" />
            {/* eerie amber light seeping beneath the threshold */}
            <ellipse
              cx="960"
              cy="1068"
              rx="330"
              ry="30"
              fill="url(#lampglow)"
              opacity={0.52 + 0.24 * flick(frame, 5)}
            />
            <rect
              x="660"
              y="1058"
              width="600"
              height="12"
              fill="#ffca66"
              opacity={0.55 + 0.25 * flick(frame, 5)}
            />
            {/* lantern hanging left of door */}
            <Lantern x={330} y={430} s={1.05} frame={frame} />
            <SoftFog frame={frame} y={960} op={0.14} speed={0.35} scaleY={0.8} tint="#93a8c4" phase={700} />
          </>
        )}

        {kind === "tunnel" && (
          <>
            <rect x="-120" y="-80" width="2160" height="1240" fill="#030405" />
            <polygon points="-120,-80 700,300 700,780 -120,1160" fill="#14100b" />
            <polygon points="2040,-80 1220,300 1220,780 2040,1160" fill="#100c08" />
            <polygon points="-120,-80 2040,-80 1220,300 700,300" fill="#1a140d" />
            <polygon points="-120,1160 700,780 1220,780 2040,1160" fill="#0a0806" />
            <rect x="700" y="300" width="520" height="480" fill="#000000" />
            {[0, 1, 2, 3].map((i) => {
              const k = i / 3;
              const x1 = 120 + k * 580;
              const x2 = 1800 - k * 580;
              const y1 = 80 + k * 220;
              const y2 = 1000 - k * 220;
              return (
                <g key={i}>
                  <rect x={x1} y={y1} width="34" height={y2 - y1} fill="#3a2817" />
                  <rect x={x2 - 34} y={y1} width="34" height={y2 - y1} fill="#3a2817" />
                  <rect x={x1} y={y1} width={x2 - x1} height="34" fill="#4a341d" />
                </g>
              );
            })}
            <path d="M620 1120 L900 780 M1300 1120 L1020 780" stroke="#768494" strokeWidth="11" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect
                key={i}
                x={640 + i * 38}
                y={1040 - i * 46}
                width={640 - i * 76}
                height="16"
                fill="#241809"
              />
            ))}
            <circle
              cx="960"
              cy="560"
              r="140"
              fill="url(#lampglow)"
              opacity={0.34 + 0.2 * flick(frame, 6)}
            />
            <ConductorFigure x={960} y={760} s={0.78} frame={frame} withLantern={false} op={0.88} />
            <Lantern x={420} y={820} s={1.35} frame={frame} />
            <SoftFog frame={frame} y={820} op={0.22} speed={0.44} scaleY={1.0} tint="#8ea4c2" phase={520} />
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
      {frame >= 7200 && frame < 7440 && (
        <AbsoluteFill style={{opacity: interpolate(frame,[7200,7230,7410,7440],[0,1,1,0],{extrapolateLeft:"clamp",extrapolateRight:"clamp"})}}>
          <Img src={staticFile("simulasi-stasiun.webp")} style={{width:"100%",height:"100%",objectFit:"cover",transform:`scale(${interpolate(frame,[7200,7440],[1.03,1.1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"})}) translate(${interpolate(frame,[7200,7440],[18,-18],{extrapolateLeft:"clamp",extrapolateRight:"clamp"})}px, ${interpolate(frame,[7200,7440],[6,-6],{extrapolateLeft:"clamp",extrapolateRight:"clamp"})}px)`}} />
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
