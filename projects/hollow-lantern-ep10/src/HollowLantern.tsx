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
    <linearGradient id="siloSteel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#0c131d" />
      <stop offset="28%" stopColor="#1b2838" />
      <stop offset="56%" stopColor="#2b3d52" />
      <stop offset="82%" stopColor="#172332" />
      <stop offset="100%" stopColor="#090f17" />
    </linearGradient>
    <linearGradient id="siloRoof" x1="0" y1="0" x2="1" y2="0.2">
      <stop offset="0%" stopColor="#101925" />
      <stop offset="52%" stopColor="#2c3e54" />
      <stop offset="100%" stopColor="#0a1019" />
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

// Dry autumn cornstalk band with gentle sine breeze sway
const CornStalkBand: React.FC<{
  seed: number;
  baseY: number;
  hMin: number;
  hMax: number;
  color: string;
  leafColor?: string;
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
  leafColor,
  count = 44,
  xMin = -420,
  xMax = 2340,
  frame,
  swayAmp = 6,
  bottomY = 1420,
}) => {
  const rnd = mulberry32(seed);
  const stalks = Array.from({ length: count }, () => ({
    x: xMin + rnd() * (xMax - xMin),
    h: hMin + rnd() * (hMax - hMin),
    lean: (rnd() - 0.5) * 28,
    w: 5 + rnd() * 6,
    ph: rnd() * Math.PI * 2,
    dir: rnd() > 0.5 ? 1 : -1,
  }));
  const lCol = leafColor ?? color;
  return (
    <g>
      {stalks.map((s, i) => {
        const sway = Math.sin(frame * 0.018 + s.ph) * swayAmp;
        const topX = s.x + s.lean + sway;
        const topY = baseY - s.h;
        const midX = s.x + (s.lean + sway) * 0.45;
        const midY = baseY - s.h * 0.52;
        return (
          <g key={i}>
            <path
              d={`M${s.x} ${baseY + 20} Q ${midX} ${midY} ${topX} ${topY}`}
              stroke={color}
              strokeWidth={s.w}
              fill="none"
              strokeLinecap="round"
            />
            {/* dry drooping corn leaves */}
            <path
              d={`M${midX} ${midY + 24} Q ${midX + s.dir * 46} ${midY - 12} ${midX + s.dir * 86} ${midY + 46}`}
              stroke={lCol}
              strokeWidth={s.w * 0.72}
              fill="none"
              strokeLinecap="round"
            />
            <path
              d={`M${midX + (topX - midX) * 0.45} ${midY - s.h * 0.18} Q ${midX - s.dir * 48} ${midY - s.h * 0.28} ${midX - s.dir * 82} ${midY - s.h * 0.04}`}
              stroke={lCol}
              strokeWidth={s.w * 0.65}
              fill="none"
              strokeLinecap="round"
            />
            {/* tassel at crown */}
            <path
              d={`M${topX} ${topY} L${topX - 8} ${topY - 22} M${topX} ${topY} L${topX + 4} ${topY - 26} M${topX} ${topY} L${topX + 12} ${topY - 19}`}
              stroke={lCol}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        );
      })}
      <rect
        x={xMin - 40}
        y={baseY - 6}
        width={xMax - xMin + 80}
        height={Math.max(0, bottomY - baseY + 20)}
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

// Blurred foreground cornstalks & dry leaves framing outer edges (moves fastest in FG layer)
const ForegroundCornFraming: React.FC<{
  frame: number;
  variant?: "silo" | "cornfield" | "barn" | "ladder";
}> = ({ frame, variant = "silo" }) => {
  const swayL = Math.sin(frame * 0.017) * 14;
  const swayR = Math.sin(frame * 0.019 + 1.3) * 14;
  const leftCols = variant === "cornfield" ? [-110, 18, 125, 220] : [-100, 28, 130];
  const rightCols = variant === "cornfield" ? [1710, 1810, 1915, 2035] : [1795, 1900, 2020];

  return (
    <g>
      {/* Left blurred tall cornstalks */}
      {leftCols.map((cx, idx) => {
        const sw = swayL * (0.7 + idx * 0.2);
        const topY = variant === "ladder" ? 280 + idx * 90 : -110 + idx * 65;
        return (
          <g key={`l${idx}`}>
            <path
              d={`M${cx} 1380 Q ${cx + 28 + sw * 0.5} 720 ${cx + 55 + sw} ${topY}`}
              stroke="#030508"
              strokeWidth={34 - idx * 4}
              fill="none"
              strokeLinecap="round"
            />
            <path
              d={`M${cx + 22 + sw * 0.4} ${420 + idx * 75} Q ${cx + 150 + sw} ${340 + idx * 60} ${cx + 255 + sw * 1.15} ${510 + idx * 70}`}
              stroke="#030508"
              strokeWidth="26"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d={`M${cx + 15 + sw * 0.3} ${760 + idx * 50} Q ${cx + 145 + sw * 0.8} ${680 + idx * 45} ${cx + 235 + sw} ${865 + idx * 55}`}
              stroke="#030508"
              strokeWidth="22"
              fill="none"
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Right blurred tall cornstalks */}
      {rightCols.map((cx, idx) => {
        const sw = swayR * (0.7 + idx * 0.2);
        const topY = variant === "ladder" ? 300 + idx * 80 : -95 + idx * 60;
        return (
          <g key={`r${idx}`}>
            <path
              d={`M${cx} 1380 Q ${cx - 26 + sw * 0.5} 710 ${cx - 52 + sw} ${topY}`}
              stroke="#030508"
              strokeWidth={32 - idx * 3}
              fill="none"
              strokeLinecap="round"
            />
            <path
              d={`M${cx - 20 + sw * 0.4} ${380 + idx * 80} Q ${cx - 150 + sw} ${310 + idx * 65} ${cx - 255 + sw * 1.1} ${490 + idx * 72}`}
              stroke="#030508"
              strokeWidth="25"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d={`M${cx - 16 + sw * 0.3} ${740 + idx * 55} Q ${cx - 140 + sw * 0.8} ${670 + idx * 48} ${cx - 230 + sw} ${840 + idx * 55}`}
              stroke="#030508"
              strokeWidth="21"
              fill="none"
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Lower blurred husk fringe */}
      <path
        d={`M-340 1280 Q 120 ${1020 + swayL * 0.4} 460 1220 Q 960 1140 1480 1230 Q 1820 ${1010 + swayR * 0.4} 2260 1280 V1460 H-340 Z`}
        fill="#020406"
        opacity="0.9"
      />
    </g>
  );
};

// Reusable tall corrugated steel corn silo silhouette (for distant/midground appearances)
const DistantSiloSilhouette: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  color?: string;
  amberGlint?: boolean;
  frame?: number;
}> = ({ x, y, w = 116, h = 340, color = "#09121d", amberGlint = false, frame = 0 }) => {
  const fl = warmPulse(frame, 12);
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* conical roof */}
      <polygon points={`${-10},${-h} ${w / 2},${-h - w * 0.56} ${w + 10},${-h}`} fill={color} />
      {/* ventilator cap */}
      <rect x={w / 2 - 10} y={-h - w * 0.56 - 14} width="20" height="16" fill={color} />
      {/* silo cylinder */}
      <rect x="0" y={-h} width={w} height={h} fill={color} />
      {/* subtle ladder rail on right side */}
      <rect x={w + 4} y={-h + 18} width="6" height={h - 24} fill={color} opacity="0.9" />
      {amberGlint && (
        <>
          <circle
            cx={w + 8}
            cy={-h * 0.56}
            r="34"
            fill="url(#lampglow)"
            opacity={0.42 * fl}
          />
          <circle cx={w + 8} cy={-h * 0.56} r="4.5" fill="#ffb84d" opacity={0.85 * fl} />
        </>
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

const getSiloCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.52;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Pan left-to-right while tilting slightly upward along the towering steel cylinder
  const b1 = makeCam(frame, 0, mid + half, -88, 34, 24, -14, 1.0, 1.08);
  const b2 = makeCam(frame, mid - half, d, 34, 62, -14, -36, 1.08, 1.15);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getCornfieldCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.48;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Pan right-to-left while gliding forward between the tall cornstalks
  const b1 = makeCam(frame, 0, mid + half, 82, -16, 12, -2, 1.0, 1.09);
  const b2 = makeCam(frame, mid - half, d, -16, -68, -2, -12, 1.09, 1.18);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getBarnCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(40, d * 0.1);
  const half = bw * 0.5;
  // Gentle sweeping drift left-to-right revealing the silo behind the barn
  const b1 = makeCam(frame, 0, mid + half, -104, 22, -10, 6, 1.02, 1.07);
  const b2 = makeCam(frame, mid - half, d, 22, 92, 6, -4, 1.07, 1.14);
  if (frame < mid - half) return b1;
  if (frame <= mid + half) return blendCam(b1, b2, (frame - (mid - half)) / bw);
  return b2;
};

const getLadderCam = (frame: number, dur: number): CamState => {
  const d = Math.max(1, dur);
  const mid = d * 0.5;
  const bw = Math.min(38, d * 0.1);
  const half = bw * 0.5;
  // Vertical climb tilt upward toward the red 18th rung and foggy roof hatch
  const b1 = makeCam(frame, 0, mid + half, 18, -10, 56, -12, 1.0, 1.08);
  const b2 = makeCam(frame, mid - half, d, -10, -24, -12, -62, 1.08, 1.17);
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
    { x: 300, y: 300, rot: -4, label: "GREER FARM 1974", kind: "silo" },
    { x: 720, y: 280, rot: 3, label: "RUNG 18 MARKED", kind: "ladder" },
    { x: 1140, y: 310, rot: -2, label: "48 FT CORRUGATED", kind: "cornfield" },
    { x: 520, y: 600, rot: 2, label: "02:12 AM", kind: "lantern" },
    { x: 980, y: 590, rot: -3, label: "KESTREL COUNTY", kind: "barn" },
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

      {/* MAIN (1.0): Ep10 case board, header, corn silo polaroids, red string, pushpins, DO NOT KNOCK BACK stamp */}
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
          SEALED 1974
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
          CASE FILE - CORN SILO
        </text>

        {polaroids.map((p, i) => (
          <g key={i} transform={`rotate(${p.rot} ${p.x + 150} ${p.y + 130})`}>
            <rect x={p.x + 8} y={p.y + 10} width="300" height="300" fill="#0c0805" opacity="0.45" />
            <rect x={p.x} y={p.y} width="300" height="300" fill="#efe9da" />
            <rect x={p.x + 22} y={p.y + 22} width="256" height="210" fill="#0c1522" />
            {p.kind === "silo" && (
              <>
                <circle cx={p.x + 224} cy={p.y + 64} r="18" fill="#dfd9c6" opacity="0.78" />
                <polygon
                  points={`${p.x + 106},${p.y + 92} ${p.x + 148},${p.y + 52} ${p.x + 190},${p.y + 92}`}
                  fill="#1f2e40"
                />
                <rect x={p.x + 112} y={p.y + 92} width="72" height="140" fill="#182433" />
                {[0, 1, 2, 3, 4].map((r) => (
                  <line
                    key={r}
                    x1={p.x + 112}
                    y1={p.y + 112 + r * 24}
                    x2={p.x + 184}
                    y2={p.y + 112 + r * 24}
                    stroke="#0b121b"
                    strokeWidth="2"
                  />
                ))}
                {/* tiny exterior ladder & crimson 18th rung */}
                <line x1={p.x + 190} y1={p.y + 96} x2={p.x + 190} y2={p.y + 230} stroke="#0a0f16" strokeWidth="3" />
                <rect x={p.x + 182} y={p.y + 146} width="12" height="4" fill="#c62f2f" />
                <rect x={p.x + 22} y={p.y + 204} width="256" height="28" fill="#060b10" />
              </>
            )}
            {p.kind === "ladder" && (
              <>
                <rect x={p.x + 76} y={p.y + 22} width="148" height="210" fill="#152130" />
                <line x1={p.x + 118} y1={p.y + 22} x2={p.x + 118} y2={p.y + 232} stroke="#070a0f" strokeWidth="6" />
                <line x1={p.x + 182} y1={p.y + 22} x2={p.x + 182} y2={p.y + 232} stroke="#070a0f" strokeWidth="6" />
                {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                  <rect
                    key={r}
                    x={p.x + 118}
                    y={p.y + 42 + r * 28}
                    width="64"
                    height="6"
                    fill={r === 3 ? "#c62f2f" : "#3a495c"}
                  />
                ))}
              </>
            )}
            {p.kind === "cornfield" && (
              <>
                <circle cx={p.x + 74} cy={p.y + 66} r="16" fill="#dfd9c6" opacity="0.72" />
                <polygon
                  points={`${p.x + 172},${p.y + 94} ${p.x + 192},${p.y + 72} ${p.x + 212},${p.y + 94}`}
                  fill="#0b131e"
                />
                <rect x={p.x + 175} y={p.y + 94} width="34" height="106" fill="#0a121b" />
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <path
                    key={s}
                    d={`M${p.x + 34 + s * 28} ${p.y + 232} Q ${p.x + 40 + s * 28} ${p.y + 165} ${p.x + 30 + s * 28} ${p.y + 128}`}
                    stroke="#04070b"
                    strokeWidth="5"
                    fill="none"
                  />
                ))}
              </>
            )}
            {p.kind === "lantern" && (
              <>
                <circle
                  cx={p.x + 150}
                  cy={p.y + 132}
                  r="58"
                  fill="url(#lampglow)"
                  opacity={0.85 * warmPulse(frame, i + 5)}
                />
                <rect x={p.x + 136} y={p.y + 108} width="28" height="48" rx="4" fill="#ffb84d" />
                <rect x={p.x + 132} y={p.y + 102} width="36" height="7" fill="#05070a" />
                <rect x={p.x + 132} y={p.y + 156} width="36" height="7" fill="#05070a" />
              </>
            )}
            {p.kind === "barn" && (
              <>
                <polygon
                  points={`${p.x + 54},${p.y + 146} ${p.x + 92},${p.y + 98} ${p.x + 150},${p.y + 76} ${p.x + 208},${p.y + 98} ${p.x + 246},${p.y + 146}`}
                  fill="#06090f"
                />
                <rect x={p.x + 68} y={p.y + 146} width="164" height="86" fill="#080c12" />
                <rect
                  x={p.x + 144}
                  y={p.y + 168}
                  width="14"
                  height="64"
                  fill="#ffb84d"
                  opacity={0.78 * warmPulse(frame, i + 3)}
                />
                <circle
                  cx={p.x + 151}
                  cy={p.y + 200}
                  r="34"
                  fill="url(#lampglow)"
                  opacity={0.55 * warmPulse(frame, i + 3)}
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
            x="1225"
            y="772"
            width="460"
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
            fontSize="34"
            letterSpacing="4"
            fill="#c62f2f"
          >
            DO NOT KNOCK BACK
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

// Tall corrugated steel corn silo with conical roof, external ladder, red 18th rung, hatch, cornfield foreground blur & fog
const Silo25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getSiloCam(frame, dur);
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

      {/* MID (0.45): distant hill ridge + tall pine treeline + valley fog */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 725 Q 140 555 620 655 Q 1120 715 1640 620 T 2380 715 V1380 H-460 Z"
          fill="#0b1523"
        />
        <PineBand
          seed={301}
          baseY={765}
          hMin={155}
          hMax={295}
          color="#08121d"
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={735} speed={0.22} op={0.18} scaleY={0.95} tint="#7e94b3" phase={260} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): closer dense pines + distant barn roof silhouette + separating mist behind silo */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <PineBand
          seed={302}
          baseY={845}
          hMin={200}
          hMax={350}
          color="#060f15"
          density={38}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        {/* distant weathered barn silhouette on left */}
        <g transform="translate(215 620)" opacity="0.88">
          <polygon points="0,120 68,52 175,18 282,52 350,120" fill="#080e15" />
          <rect x="26" y="120" width="298" height="145" fill="#070c12" />
          <rect x="158" y="164" width="24" height="36" fill="#ffb84d" opacity={0.24 * fl} />
        </g>
        <SoftFog frame={frame} y={790} speed={-0.3} op={0.22} scaleY={0.98} tint="#8ea4c2" phase={1040} />
      </ParallaxLayer>

      {/* MAIN (1.0): tall corrugated galvanized steel corn silo, conical roof, hatch, welded chute, external iron ladder */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* dark rural ground & concrete apron */}
        <rect x="-460" y="840" width="2840" height="580" fill="#0a0f12" />
        <ellipse cx="1010" cy="915" rx="340" ry="38" fill="#1b2229" opacity="0.85" />

        {/* Towering corrugated steel corn silo */}
        <g transform="translate(800 84)">
          {/* shadow cast right */}
          <ellipse cx="220" cy="832" rx="235" ry="26" fill="#04070a" opacity="0.72" />

          {/* conical ribbed steel roof */}
          <polygon points="-24,186 210,34 444,186" fill="url(#siloRoof)" stroke="#090f17" strokeWidth="4" />
          {/* roof standing seams */}
          {[-140, -70, 0, 70, 140].map((dx, i) => (
            <line
              key={i}
              x1="210"
              y1="38"
              x2={210 + dx * 1.45}
              y2="186"
              stroke="#0a121b"
              strokeWidth="3"
              opacity="0.75"
            />
          ))}
          {/* top ventilator turret & eave trim */}
          <rect x="184" y="12" width="52" height="24" rx="4" fill="#182534" stroke="#080e16" strokeWidth="3" />
          <polygon points="174,14 210,-6 246,14" fill="#233447" />
          <rect x="-26" y="182" width="472" height="12" rx="3" fill="#0b121c" />

          {/* dark roof hatch set into right slope of cone */}
          <g transform="translate(312 118) rotate(33)">
            <rect x="-28" y="-14" width="56" height="32" rx="3" fill="#090e15" stroke="#31445a" strokeWidth="3" />
            <rect x="-22" y="-8" width="44" height="20" fill="#04070b" />
          </g>

          {/* main corrugated cylinder body */}
          <rect x="0" y="194" width="420" height="636" fill="url(#siloSteel)" stroke="#090f17" strokeWidth="4" />

          {/* horizontal corrugated steel stave rings & rivets */}
          {Array.from({ length: 17 }, (_, i) => {
            const ry = 228 + i * 36;
            return (
              <g key={i}>
                <line x1="0" y1={ry} x2="420" y2={ry} stroke="#0a121b" strokeWidth="3" opacity="0.82" />
                <line x1="2" y1={ry + 3} x2="418" y2={ry + 3} stroke="#3c5068" strokeWidth="1.5" opacity="0.28" />
                {/* subtle tension hoop bolts */}
                <circle cx="32" cy={ry - 6} r="2.5" fill="#090e15" />
                <circle cx="210" cy={ry - 6} r="2.5" fill="#090e15" />
                <circle cx="388" cy={ry - 6} r="2.5" fill="#090e15" />
              </g>
            );
          })}

          {/* subtle vertical stave seams */}
          {[84, 168, 252, 336].map((vx) => (
            <line key={vx} x1={vx} y1="194" x2={vx} y2="830" stroke="#0c1520" strokeWidth="2" opacity="0.55" />
          ))}

          {/* welded-shut lower unloading chute plate (1974 seal) */}
          <g transform="translate(132 694)">
            <rect x="0" y="0" width="128" height="124" rx="4" fill="#17202b" stroke="#070b10" strokeWidth="5" />
            <rect x="12" y="12" width="104" height="100" fill="#101822" stroke="#2c3a4a" strokeWidth="2" />
            {/* heavy crossed welded steel straps */}
            <line x1="6" y1="6" x2="122" y2="118" stroke="#2b2119" strokeWidth="11" />
            <line x1="122" y1="6" x2="6" y2="118" stroke="#2b2119" strokeWidth="11" />
            {[16, 112].map((bx) =>
              [16, 108].map((by) => <circle key={`${bx}-${by}`} cx={bx} cy={by} r="4.5" fill="#526275" />)
            )}
          </g>

          {/* external iron ladder bolted along right side of silo */}
          <g transform="translate(414 172)">
            {/* stand-off wall brackets */}
            {[36, 156, 276, 396, 516, 624].map((by) => (
              <rect key={by} x="-10" y={by} width="26" height="7" fill="#0b1017" />
            ))}
            {/* twin vertical iron rails */}
            <rect x="10" y="0" width="7" height="656" fill="#0a0f16" />
            <rect x="52" y="0" width="7" height="656" fill="#0a0f16" />
            {/* 24 visible exterior iron rungs; rung 18 from bottom painted dark red */}
            {Array.from({ length: 24 }, (_, idx) => {
              const rungFromBottom = 24 - idx;
              const isRed18 = rungFromBottom === 18;
              const ry = 22 + idx * 26;
              return (
                <g key={idx}>
                  <rect
                    x="12"
                    y={ry}
                    width="45"
                    height={isRed18 ? 7 : 5}
                    rx="1"
                    fill={isRed18 ? "#b82d28" : "#223040"}
                    stroke="#06090e"
                    strokeWidth="1"
                  />
                  {isRed18 && (
                    <ellipse
                      cx="35"
                      cy={ry + 3}
                      rx="36"
                      ry="14"
                      fill="#c93630"
                      opacity={0.22 * fl}
                    />
                  )}
                </g>
              );
            })}
            {/* rusted iron security collar at base of ladder */}
            <rect x="2" y="592" width="64" height="36" rx="3" fill="#291d16" stroke="#0d0907" strokeWidth="3" />
          </g>
        </g>

        {/* warm amber brass lantern resting on wooden fence post near silo base */}
        <g transform="translate(650 724)">
          <rect x="-12" y="24" width="24" height="190" fill="#18120c" />
          <circle cx="0" cy="4" r="185" fill="url(#lampglow)" opacity={0.44 * fl} />
          <Lantern x={0} y={-2} s={0.58} frame={frame} />
        </g>

        {/* mid-ground cornfield rows flanking the silo */}
        <CornStalkBand
          seed={304}
          baseY={935}
          hMin={150}
          hMax={270}
          color="#070e12"
          leafColor="#0b151a"
          count={38}
          xMin={-460}
          xMax={660}
          frame={frame}
          swayAmp={4}
          bottomY={1400}
        />
        <CornStalkBand
          seed={305}
          baseY={940}
          hMin={155}
          hMax={280}
          color="#070e12"
          leafColor="#0b151a"
          count={36}
          xMin={1320}
          xMax={2380}
          frame={frame}
          swayAmp={4.5}
          bottomY={1400}
        />
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): close dark corn rows along bottom edges */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <CornStalkBand
          seed={306}
          baseY={1145}
          hMin={175}
          hMax={320}
          color="#04090b"
          leafColor="#071014"
          count={34}
          xMin={-480}
          xMax={2400}
          frame={frame}
          swayAmp={7}
          bottomY={1460}
        />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground cornstalks moving fastest */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundCornFraming frame={frame} variant="silo" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): layered fog bands drifting clearly IN FRONT of silo and cornstalks */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={850} speed={0.58} op={0.28} scaleY={1.15} tint="#89a1c1" phase={860} />
        <SoftFog frame={frame} y={690} speed={0.74} op={0.25} scaleY={1.02} tint="#a6bddc" phase={320} />
        <SoftFog frame={frame} y={420} speed={-0.44} op={0.18} scaleY={0.88} tint="#93accb" phase={1540} />
      </ParallaxLayer>
    </>
  );
};

// Rows of tall dry autumn corn stretching into blue fog with distant silo silhouette
const Cornfield25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCornfieldCam(frame, dur);
  const fl = warmPulse(frame, 11);

  return (
    <>
      {/* FAR (0.15): night sky, stars, pale moon, clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={102} n={80} xMin={-360} xMax={2280} yMin={-160} yMax={520} />
        <Moon x={410} y={180} r={64} />
        <CloudBand frame={frame} speed={0.12} op={0.33} />
      </ParallaxLayer>

      {/* MID (0.45): pine treeline + distant dark corn silo silhouette + valley fog */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <PineBand
          seed={321}
          baseY={690}
          hMin={150}
          hMax={280}
          color="#08121d"
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <DistantSiloSilhouette x={1060} y={715} w={102} h={310} color="#09131f" amberGlint frame={frame} />
        <SoftFog frame={frame} y={685} speed={0.25} op={0.25} scaleY={1.0} tint="#89a1c1" phase={420} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): receding corn wall & mist veil */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <CornStalkBand
          seed={322}
          baseY={775}
          hMin={170}
          hMax={295}
          color="#081116"
          leafColor="#0c1820"
          count={52}
          xMin={-460}
          xMax={2380}
          frame={frame}
          swayAmp={4}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={745} speed={-0.32} op={0.26} scaleY={0.96} tint="#9bb3d1" phase={1180} />
      </ParallaxLayer>

      {/* MAIN (1.0): muddy tractor track in 1-point perspective flanked by towering corn rows & fence-post lantern */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* dark earth base */}
        <rect x="-460" y="750" width="2840" height="660" fill="#0b1013" />
        {/* receding muddy tractor furrow */}
        <polygon points="885,750 1045,750 1660,1360 280,1360" fill="#17191c" />
        {/* tire ruts & puddles */}
        <polygon points="915,750 936,750 610,1360 470,1360" fill="#0f1318" opacity="0.85" />
        <polygon points="996,750 1018,750 1465,1360 1320,1360" fill="#0f1318" opacity="0.85" />
        <ellipse cx="965" cy="960" rx="85" ry="12" fill="#233347" opacity="0.45" />

        {/* left dense corn wall bordering track */}
        <CornStalkBand
          seed={323}
          baseY={920}
          hMin={290}
          hMax={510}
          color="#0a1216"
          leafColor="#131f24"
          count={34}
          xMin={-420}
          xMax={790}
          frame={frame}
          swayAmp={6.5}
          bottomY={1400}
        />
        {/* right dense corn wall bordering track */}
        <CornStalkBand
          seed={324}
          baseY={925}
          hMin={295}
          hMax={520}
          color="#0a1216"
          leafColor="#131f24"
          count={34}
          xMin={1135}
          xMax={2360}
          frame={frame}
          swayAmp={6.5}
          bottomY={1400}
        />

        {/* weathered timber boundary post on left with hanging amber lantern */}
        <g transform="translate(690 610)">
          <rect x="-14" y="0" width="28" height="360" fill="#1c140d" stroke="#0c0805" strokeWidth="3" />
          <path d="M12 42 L68 42 L68 62" stroke="#101318" strokeWidth="6" fill="none" />
          <circle cx="68" cy="110" r="210" fill="url(#lampglow)" opacity={0.48 * fl} />
          <Lantern x={68} y={102} s={0.65} frame={frame} />
        </g>
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): close overhanging dry corn stalks along track edges */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <CornStalkBand
          seed={325}
          baseY={1160}
          hMin={320}
          hMax={580}
          color="#050a0d"
          leafColor="#091216"
          count={14}
          xMin={-440}
          xMax={460}
          frame={frame}
          swayAmp={9}
          bottomY={1460}
        />
        <CornStalkBand
          seed={326}
          baseY={1165}
          hMin={320}
          hMax={580}
          color="#050a0d"
          leafColor="#091216"
          count={14}
          xMin={1460}
          xMax={2360}
          frame={frame}
          swayAmp={9}
          bottomY={1460}
        />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground cornstalks sweeping fastest */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundCornFraming frame={frame} variant="cornfield" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): layered fog bands drifting clearly IN FRONT of corn rows */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={840} speed={0.62} op={0.29} scaleY={1.18} tint="#89a1c1" phase={740} />
        <SoftFog frame={frame} y={670} speed={0.76} op={0.27} scaleY={1.04} tint="#a8c0df" phase={220} />
        <SoftFog frame={frame} y={540} speed={-0.46} op={0.18} scaleY={0.86} tint="#93accb" phase={1460} />
      </ParallaxLayer>
    </>
  );
};

// Weathered timber barn at night with warm lantern glow & corrugated silo rising behind
const Barn25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getBarnCam(frame, dur);
  const fl = warmPulse(frame, 8);

  return (
    <>
      {/* FAR (0.15): night sky, stars, moon, drifting clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={103} n={85} xMin={-360} xMax={2280} yMin={-160} yMax={520} />
        <Moon x={1610} y={175} r={66} />
        <CloudBand frame={frame} speed={0.15} op={0.35} />
      </ParallaxLayer>

      {/* MID (0.45): pine ridge + towering corrugated silo behind barn roofline + valley mist */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-460 700 Q 160 545 640 640 Q 1160 705 1660 610 T 2380 705 V1380 H-460 Z"
          fill="#0b1523"
        />
        <PineBand
          seed={331}
          baseY={745}
          hMin={160}
          hMax={305}
          color="#08121d"
          density={42}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        {/* towering silo looming behind the right shoulder of the barn */}
        <DistantSiloSilhouette x={1275} y={840} w={175} h={575} color="#0c1724" amberGlint frame={frame} />
        <SoftFog frame={frame} y={725} speed={0.24} op={0.2} scaleY={0.95} tint="#849bb9" phase={360} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): closer dense pines + separating mist between barn & silo */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <PineBand
          seed={332}
          baseY={835}
          hMin={190}
          hMax={340}
          color="#060f15"
          density={36}
          xMin={-460}
          xMax={2380}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={780} speed={-0.3} op={0.22} scaleY={0.96} tint="#8ea4c2" phase={1120} />
      </ParallaxLayer>

      {/* MAIN (1.0): gravel farmyard, weathered gambrel timber barn, amber doorway spill, fence */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="-460" y="820" width="2840" height="580" fill="#0a0f11" />
        <polygon points="-460,860 2380,845 2380,1045 -460,1085" fill="#15191d" />

        {/* Weathered gambrel barn */}
        <g transform="translate(420 295)">
          {/* main cedar wall */}
          <rect x="70" y="235" width="760" height="315" fill="#1b130c" stroke="#0b0704" strokeWidth="5" />
          {/* vertical barn boards */}
          {Array.from({ length: 19 }, (_, i) => (
            <rect key={i} x={95 + i * 38} y="235" width="3" height="315" fill="#0e0905" opacity="0.8" />
          ))}
          {/* classic gambrel roof */}
          <polygon
            points="20,250 165,105 450,24 735,105 880,250 852,265 48,265"
            fill="#120d09"
            stroke="#070503"
            strokeWidth="4"
          />
          <polygon points="48,250 175,118 450,42 725,118 852,250" fill="#1a120c" opacity="0.9" />
          {/* loft hay door & iron pulley beam */}
          <rect x="442" y="24" width="16" height="52" fill="#0c0805" />
          <rect x="385" y="106" width="130" height="106" fill="#0c0805" stroke="#2c1e12" strokeWidth="6" />
          <line x1="385" y1="106" x2="515" y2="212" stroke="#22170e" strokeWidth="5" />
          <line x1="515" y1="106" x2="385" y2="212" stroke="#22170e" strokeWidth="5" />

          {/* large double barn doors with warm amber glow through center crack */}
          <rect x="305" y="310" width="290" height="240" fill="#23180f" stroke="#0d0905" strokeWidth="6" />
          {/* cross-braced barn doors */}
          <line x1="305" y1="310" x2="444" y2="550" stroke="#140d07" strokeWidth="8" />
          <line x1="444" y1="310" x2="305" y2="550" stroke="#140d07" strokeWidth="8" />
          <line x1="456" y1="310" x2="595" y2="550" stroke="#140d07" strokeWidth="8" />
          <line x1="595" y1="310" x2="456" y2="550" stroke="#140d07" strokeWidth="8" />
          {/* warm amber gap between doors */}
          <rect x="445" y="312" width="12" height="238" fill="#ffb84d" opacity={0.78 * fl} />
          <ellipse cx="451" cy="554" rx="190" ry="26" fill="url(#lampglow)" opacity={0.44 * fl} />

          {/* small frost-dusted barn side window on left */}
          <rect x="135" y="340" width="102" height="92" fill="#172434" stroke="#2d2013" strokeWidth="6" />
          <line x1="186" y1="340" x2="186" y2="432" stroke="#0c0805" strokeWidth="5" />
          <line x1="135" y1="386" x2="237" y2="386" stroke="#0c0805" strokeWidth="5" />

          {/* glowing brass lantern hanging beside barn door */}
          <path d="M635 335 L665 335 L665 352" stroke="#0c0e12" strokeWidth="6" fill="none" />
          <circle cx="665" cy="396" r="195" fill="url(#lampglow)" opacity={0.46 * fl} />
          <Lantern x={665} y={388} s={0.58} frame={frame} />
        </g>

        {/* weathered split-rail fence across lower left & right */}
        {[120, 320, 1520, 1740].map((fx) => (
          <rect key={fx} x={fx} y="785" width="20" height="150" fill="#17100a" />
        ))}
        <rect x="-120" y="815" width="520" height="12" fill="#1e150d" />
        <rect x="-120" y="860" width="520" height="12" fill="#1a120b" />
        <rect x="1480" y="815" width="540" height="12" fill="#1e150d" />
        <rect x="1480" y="860" width="540" height="12" fill="#1a120b" />
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): close dry cornstalk edge */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <CornStalkBand
          seed={333}
          baseY={1185}
          hMin={140}
          hMax={260}
          color="#04080a"
          leafColor="#070f13"
          count={30}
          xMin={-480}
          xMax={2400}
          frame={frame}
          swayAmp={6}
          bottomY={1460}
        />
      </ParallaxLayer>

      {/* FG (1.72): blurred foreground stalks moving fastest */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundCornFraming frame={frame} variant="barn" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): layered fog bands drifting clearly IN FRONT of the barn */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={845} speed={0.56} op={0.28} scaleY={1.16} tint="#89a1c1" phase={1040} />
        <SoftFog frame={frame} y={700} speed={0.72} op={0.25} scaleY={1.02} tint="#a6bddc" phase={380} />
        <SoftFog frame={frame} y={560} speed={-0.44} op={0.16} scaleY={0.84} tint="#93accb" phase={1620} />
      </ParallaxLayer>
    </>
  );
};

// Steep upward view climbing the silo ladder rungs into dense fog, red 18th rung & roof hatch above
const Ladder25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getLadderCam(frame, dur);
  const fl = warmPulse(frame, 6);

  return (
    <>
      {/* FAR (0.15): deep night sky, stars, high pale moon, clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={104} n={95} xMin={-360} xMax={2280} yMin={-220} yMax={680} />
        <Moon x={355} y={210} r={78} />
        <CloudBand frame={frame} speed={0.16} op={0.36} />
      </ParallaxLayer>

      {/* MID (0.45): far misty pine crowns low on the left + high drifting fog */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <PineBand
          seed={341}
          baseY={1120}
          hMin={260}
          hMax={480}
          color="#08121d"
          density={32}
          xMin={-460}
          xMax={920}
          bottomY={1460}
        />
        <SoftFog frame={frame} y={520} speed={0.28} op={0.2} scaleY={1.05} tint="#88a0bf" phase={480} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): vast curved corrugated steel silo cylinder sweeping upward on center-right */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        {/* curved steel wall tapering slightly upward in steep perspective */}
        <polygon points="620,1420 715,-220 2220,-220 2280,1420" fill="url(#siloSteel)" />
        {/* heavy corrugated horizontal stave bands */}
        {Array.from({ length: 22 }, (_, i) => {
          const y = -160 + i * 74;
          const xL = 710 - (y + 220) * 0.055;
          return (
            <g key={i}>
              <line x1={xL} y1={y} x2="2260" y2={y + 18} stroke="#0a121b" strokeWidth="5" opacity="0.85" />
              <line x1={xL} y1={y + 5} x2="2260" y2={y + 23} stroke="#445a73" strokeWidth="2" opacity="0.26" />
              {[0, 1, 2, 3].map((b) => (
                <circle key={b} cx={xL + 160 + b * 240} cy={y - 12} r="4" fill="#0b121b" />
              ))}
            </g>
          );
        })}
        {/* dark underside of conical roof eave overhanging top of frame */}
        <polygon points="560,65 1120,-180 2320,-180 2320,115" fill="#090f17" stroke="#223245" strokeWidth="4" />
        {/* dark iron roof hatch looming overhead */}
        <g transform="translate(880 18)">
          <rect x="-125" y="-42" width="250" height="72" rx="6" fill="#04070b" stroke="#2a3b4f" strokeWidth="5" />
          <rect x="-108" y="-26" width="216" height="44" fill="#020305" />
          {/* rusted iron hatch latch */}
          <rect x="-24" y="18" width="48" height="14" rx="3" fill="#4f3524" />
        </g>
      </ParallaxLayer>

      {/* MAIN (1.0): exterior iron ladder climbing straight up into the mist with crimson-painted 18th rung */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        {/* cast shadow of ladder onto corrugated steel */}
        <polygon points="875,1420 925,-120 950,-120 910,1420" fill="#04070b" opacity="0.55" />
        <polygon points="1165,1420 1125,-120 1150,-120 1200,1420" fill="#04070b" opacity="0.55" />

        {/* twin vertical iron ladder rails converging slightly upward */}
        <polygon points="815,1420 885,-120 912,-120 848,1420" fill="#0c1118" stroke="#253242" strokeWidth="2" />
        <polygon points="1142,1420 1085,-120 1112,-120 1175,1420" fill="#0c1118" stroke="#253242" strokeWidth="2" />

        {/* iron rungs ascending frame; rung index 7 = red-painted 18th rung */}
        {Array.from({ length: 14 }, (_, i) => {
          const t = i / 13;
          const y = 60 + t * 1190;
          const xL = 880 - t * 56;
          const xR = 1098 + t * 56;
          const h = 12 + t * 10;
          const isRed18 = i === 5;
          return (
            <g key={i}>
              {/* shadow beneath rung */}
              <rect x={xL + 8} y={y + h + 6} width={xR - xL - 10} height={h * 0.7} fill="#04070b" opacity="0.45" />
              {/* rung bar */}
              <rect
                x={xL}
                y={y}
                width={xR - xL}
                height={isRed18 ? h + 4 : h}
                rx="4"
                fill={isRed18 ? "#a82622" : "#1c2633"}
                stroke={isRed18 ? "#4d110e" : "#070b10"}
                strokeWidth="3"
              />
              {/* metallic highlight / enamel sheen */}
              <rect
                x={xL + 10}
                y={y + 2}
                width={xR - xL - 20}
                height="3"
                fill={isRed18 ? "#df5b54" : "#4d6178"}
                opacity={isRed18 ? 0.65 : 0.35}
              />
              {isRed18 && (
                <>
                  {/* stenciled 18 plate beside the red bar */}
                  <rect x={xR + 18} y={y - 12} width="54" height="40" rx="3" fill="#7d1d1a" stroke="#2b0b09" strokeWidth="3" />
                  <text
                    x={xR + 45}
                    y={y + 17}
                    textAnchor="middle"
                    fontFamily="monospace"
                    fontWeight="bold"
                    fontSize="24"
                    fill="#ebd9c3"
                  >
                    18
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* warm upward amber glow rising from Nolan's lantern below */}
        <circle cx="960" cy="1160" r="460" fill="url(#lampglow)" opacity={0.34 * fl} />
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): drifting mist motes catching amber lantern light */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <SoftFog frame={frame} y={320} speed={0.48} op={0.22} scaleY={0.9} tint="#9bb3d1" phase={620} />
      </ParallaxLayer>

      {/* FG (1.72): blurred dark framing stalks low in corners */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        <ForegroundCornFraming frame={frame} variant="ladder" />
      </ParallaxLayer>

      {/* FG_FOG (1.95): dense fog drifting across upper rungs and roof hatch */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={180} speed={0.65} op={0.34} scaleY={1.1} tint="#a6bddc" phase={240} />
        <SoftFog frame={frame} y={640} speed={-0.46} op={0.24} scaleY={1.0} tint="#8ea4c2" phase={1320} />
        <SoftFog frame={frame} y={960} speed={0.54} op={0.22} scaleY={1.05} tint="#89a1c1" phase={880} />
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
  if (kind === "silo") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <Silo25D frame={frame} dur={dur} />
      </svg>
    );
  }
  if (kind === "cornfield") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <Cornfield25D frame={frame} dur={dur} />
      </svg>
    );
  }
  if (kind === "barn") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <Barn25D frame={frame} dur={dur} />
      </svg>
    );
  }
  if (kind === "ladder") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <Ladder25D frame={frame} dur={dur} />
      </svg>
    );
  }

  // Proportional camera rigs differing per supporting kind (pan/zoom different directions)
  const d = Math.max(1, dur);
  const progress = easeCam(frame / d);
  const zoom =
    kind === "lantern"
      ? 1.02 + 0.08 * progress
      : kind === "door"
        ? 1.0 + 0.09 * progress
        : kind === "interior"
          ? 1.01 + 0.065 * progress
          : kind === "ridge"
            ? 1.03 + 0.06 * progress
            : 1.0 + 0.07 * progress;
  const panX =
    kind === "forest"
      ? -34 + 68 * progress
      : kind === "ridge"
        ? 36 - 72 * progress
        : kind === "interior"
          ? -24 + 48 * progress
          : kind === "lantern"
            ? 14 - 28 * progress
            : 0;
  const panY =
    kind === "door"
      ? 14 - 28 * progress
      : kind === "lantern"
        ? -8 + 16 * progress
        : 0;
  const cx = 960;
  const cy = 540;
  const fl = warmPulse(frame, 5);

  return (
    <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <Defs />
      <g
        transform={`translate(${cx + panX} ${cy + panY}) scale(${zoom}) translate(${-cx} ${-cy})`}
      >
        {kind === "forest" && (
          <>
            <Sky />
            <Stars seed={12} n={56} />
            <Moon x={1540} y={175} r={54} />
            <PineBand seed={41} baseY={800} hMin={420} hMax={760} color="#0e1c29" />
            <SoftFog frame={frame} y={710} op={0.22} speed={0.48} scaleY={0.95} tint="#89a1c1" phase={200} />
            <PineBand seed={42} baseY={960} hMin={300} hMax={560} color="#0a1712" />
            <SoftFog frame={frame} y={850} op={0.2} speed={-0.34} scaleY={1.0} tint="#93accb" phase={900} />
            <PineBand seed={43} baseY={1080} hMin={220} hMax={420} color="#050d09" density={30} />
            <SoftFog frame={frame} y={930} op={0.24} speed={0.55} scaleY={1.1} tint="#a6bddc" phase={1400} />
          </>
        )}

        {kind === "interior" && (
          <>
            {/* darkened farmhouse kitchen wall planks */}
            <rect x="-120" y="-80" width="2160" height="1240" fill="#100c08" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <rect key={i} x="-120" y={110 + i * 108} width="2160" height="4" fill="#080604" />
            ))}
            <rect x="-120" y="880" width="2160" height="280" fill="#140d07" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect key={"f" + i} x={140 + i * 300} y="880" width="4" height="280" fill="#090603" />
            ))}
            {/* frost-rimmed farmhouse window looking out at foggy silo */}
            <rect x="260" y="145" width="460" height="545" fill="#101f34" />
            {/* distant pine treeline & silo cone through window pane */}
            <path d="M260 690 L355 535 L445 630 L535 510 L635 615 L720 555 L720 690 Z" fill="#08121c" />
            <polygon points="548,430 582,386 616,430" fill="#0c1826" />
            <rect x="554" y="430" width="56" height="260" fill="#0a1420" />
            <circle cx="348" cy="242" r="24" fill="#dfd9c6" opacity="0.72" />
            {/* swirling silver fog around silo base through window */}
            <rect
              x="260"
              y="550"
              width="460"
              height="140"
              fill="#9ab2cf"
              opacity={0.18 + 0.03 * Math.sin(frame * 0.04)}
            />
            <rect x="483" y="145" width="14" height="545" fill="#120c07" />
            <rect x="260" y="410" width="460" height="14" fill="#120c07" />
            <rect x="242" y="128" width="496" height="580" fill="none" stroke="#060403" strokeWidth="16" />
            {/* farmhouse wall clock reading 02:12 */}
            <circle cx="990" cy="285" r="76" fill="#dfd7c4" stroke="#2c2012" strokeWidth="12" />
            <path d="M990 285 L1024 256 M990 285 L1030 272" stroke="#14100b" strokeWidth="7" strokeLinecap="round" />
            <circle cx="990" cy="285" r="6" fill="#14100b" />
            {/* oak kitchen table, open leather ledger & brass lantern */}
            <rect x="1190" y="660" width="640" height="28" fill="#21150b" />
            <rect x="1244" y="688" width="26" height="212" fill="#170e06" />
            <rect x="1740" y="688" width="26" height="212" fill="#170e06" />
            <polygon points="1245,660 1375,636 1448,660" fill="#ddd2bc" opacity="0.88" />
            <line x1="1375" y1="636" x2="1375" y2="660" stroke="#756145" strokeWidth="3" />
            <Lantern x={1540} y={528} s={1.32} frame={frame} />
            <SoftFog frame={frame} y={770} op={0.1} speed={0.28} scaleY={0.9} tint="#9aa6b5" phase={400} />
          </>
        )}

        {kind === "lantern" && (
          <>
            <rect x="-120" y="-80" width="2160" height="1240" fill="#050912" />
            <PineBand seed={61} baseY={900} hMin={380} hMax={640} color="#08121d" xMin={-140} xMax={2080} />
            <CornStalkBand
              seed={62}
              baseY={1060}
              hMin={260}
              hMax={480}
              color="#050b0e"
              leafColor="#091318"
              count={28}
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

        {kind === "ridge" && (
          <>
            <Sky />
            <Stars seed={14} n={92} />
            <Moon x={960} y={310} r={116} />
            <path d="M-120 760 L420 620 L860 716 L1280 596 L1620 700 L2060 640 V1160 H-120 Z" fill="#0a1420" />
            {/* distant barn & tall corn silo silhouette on the ridge crest */}
            <g transform="translate(1150 618)">
              <polygon points="0,48 28,22 62,10 96,22 124,48" fill="#060c14" />
              <rect x="10" y="48" width="104" height="58" fill="#060c14" />
            </g>
            <DistantSiloSilhouette x={1284} y={718} w={56} h={195} color="#060c14" amberGlint frame={frame} />
            <path d="M-120 880 L520 790 L1080 862 L1560 800 L2060 850 V1160 H-120 Z" fill="#060d13" />
            <SoftFog frame={frame} y={800} op={0.22} speed={0.42} scaleY={1.0} tint="#89a1c1" phase={500} />
            <SoftFog frame={frame} y={670} op={0.16} speed={-0.3} scaleY={0.85} tint="#9ab2cf" phase={1150} />
          </>
        )}

        {kind === "door" && (
          <>
            {/* weathered barn exterior siding */}
            <rect x="-120" y="-80" width="2160" height="1240" fill="#150f0a" />
            {Array.from({ length: 18 }, (_, i) => (
              <rect key={i} x={-80 + i * 124} y="-80" width="5" height="1240" fill="#0b0704" />
            ))}
            <rect x="-120" y="990" width="2160" height="170" fill="#110c07" />
            {/* heavy weathered cedar barn side door standing slightly ajar */}
            <rect x="650" y="56" width="620" height="1016" fill="#090603" />
            <rect x="666" y="66" width="572" height="994" fill="#291c10" />
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={700 + i * 136} y="66" width="6" height="994" fill="#160e06" />
            ))}
            {/* heavy Z-brace timber planks */}
            <rect x="688" y="170" width="528" height="36" fill="#1e140b" />
            <rect x="688" y="845" width="528" height="36" fill="#1e140b" />
            <line x1="704" y1="196" x2="1198" y2="858" stroke="#1e140b" strokeWidth="34" />
            {/* rusted iron strap hinges & latch */}
            <rect x="666" y="210" width="165" height="22" rx="4" fill="#121417" />
            <rect x="666" y="790" width="165" height="22" rx="4" fill="#121417" />
            <rect x="1162" y="520" width="58" height="16" rx="3" fill="#2c241d" />
            {/* riveted tin warning plaque nailed beside door */}
            <g transform="translate(1330 355)">
              <rect x="0" y="0" width="185" height="235" rx="4" fill="#3a3732" stroke="#181512" strokeWidth="5" />
              <line x1="22" y1="54" x2="163" y2="54" stroke="#1a1714" strokeWidth="4" />
              <line x1="22" y1="106" x2="152" y2="106" stroke="#1a1714" strokeWidth="4" />
              <line x1="22" y1="158" x2="160" y2="158" stroke="#1a1714" strokeWidth="4" />
              <circle cx="14" cy="14" r="4" fill="#14110f" />
              <circle cx="171" cy="14" r="4" fill="#14110f" />
              <circle cx="14" cy="221" r="4" fill="#14110f" />
              <circle cx="171" cy="221" r="4" fill="#14110f" />
            </g>
            {/* warm amber light seeping vertically along ajar edge and under threshold */}
            <rect
              x="1236"
              y="66"
              width="26"
              height="994"
              fill="#ffb84d"
              opacity={0.52 + 0.24 * fl}
            />
            <polygon points="1262,66 1420,160 1420,1060 1262,1060" fill="url(#doorSpill)" opacity={0.48 * fl} />
            <ellipse
              cx="960"
              cy="1064"
              rx="350"
              ry="32"
              fill="url(#lampglow)"
              opacity={0.54 + 0.24 * fl}
            />
            <rect
              x="660"
              y="1054"
              width="602"
              height="14"
              fill="#ffb84d"
              opacity={0.58 + 0.24 * fl}
            />
            {/* brass lantern hanging left of door */}
            <Lantern x={330} y={430} s={1.05} frame={frame} />
            <SoftFog frame={frame} y={960} op={0.18} speed={0.38} scaleY={0.85} tint="#93a8c4" phase={700} />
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
            src={staticFile("simulasi-silo.webp")}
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
