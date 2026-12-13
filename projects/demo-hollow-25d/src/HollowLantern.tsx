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
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const flick = (f: number, s: number) =>
  0.86 + 0.14 * Math.sin(f * 0.9 + s) * Math.sin(f * 0.37 + s * 2.1);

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

// a jagged pine treeline band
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
    const w = h * (0.30 + rnd() * 0.12);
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
          <rect x={t.x + t.w / 2 - 3} y={baseY - t.h * 0.12} width="6" height={t.h * 0.14} />
        </g>
      ))}
      <rect x={xMin} y={baseY - 4} width={xMax - xMin} height={Math.max(0, bottomY - baseY + 4)} fill={color} />
    </g>
  );
};

const Fog: React.FC<{ frame: number; y: number; speed?: number; op?: number; scale?: number }> = ({
  frame,
  y,
  speed = 0.35,
  op = 0.13,
  scale = 1,
}) => {
  const dx = ((frame * speed) % 2400) - 1200;
  return (
    <g opacity={op} transform={`translate(${dx} ${y}) scale(${scale})`}>
      <ellipse cx="300" cy="0" rx="620" ry="58" fill="#8fa3c0" />
      <ellipse cx="1050" cy="14" rx="720" ry="70" fill="#93a8c6" />
      <ellipse cx="1750" cy="-6" rx="600" ry="52" fill="#879cb9" />
    </g>
  );
};

// soft Gaussian-blurred seamless drifting fog band for 2.5D depth layers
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
  const dx = ((((frame * speed + phase) % span) + span) % span);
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

const Snowfall: React.FC<{ frame: number; seed: number; n?: number; wind?: number }> = ({
  frame,
  seed,
  n = 130,
  wind = 0.6,
}) => {
  const rnd = mulberry32(seed);
  const flakes = Array.from({ length: n }, () => ({
    x: rnd() * 1920,
    y: rnd() * 1080,
    r: 1 + rnd() * 2.6,
    sp: 1.1 + rnd() * 2.4,
    ph: rnd() * Math.PI * 2,
  }));
  return (
    <g fill="#e8eef7">
      {flakes.map((fl, i) => {
        const y = (fl.y + frame * fl.sp) % 1100;
        const x = fl.x + Math.sin(frame * 0.02 + fl.ph) * 14 + frame * wind * 0.3;
        return <circle key={i} cx={x % 1940} cy={y} r={fl.r} opacity={0.75} />;
      })}
    </g>
  );
};

const SnowGround: React.FC<{ y?: number; dark?: boolean }> = ({ y = 880, dark = false }) => (
  <g>
    <path
      d={`M0 ${y} Q 480 ${y - 36} 960 ${y - 8} T 1920 ${y - 20} V1080 H0 Z`}
      fill={dark ? "#42556e" : "#5d748f"}
    />
    <path
      d={`M0 ${y + 26} Q 520 ${y} 1040 ${y + 22} T 1920 ${y + 6} V1080 H0 Z`}
      fill={dark ? "#51657f" : "#7188a5"}
      opacity="0.8"
    />
  </g>
);

const Cabin: React.FC<{ x: number; y: number; s?: number; frame: number; lit?: boolean }> = ({
  x,
  y,
  s = 1,
  frame,
  lit = true,
}) => {
  const fl = flick(frame, 3);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* glow */}
      {lit && <circle cx="118" cy="118" r="150" fill="url(#lampglow)" opacity={0.55 * fl} />}
      {/* body */}
      <rect x="0" y="90" width="300" height="190" fill="#171008" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x="0" y={104 + i * 30} width="300" height="3" fill="#241a10" />
      ))}
      {/* roof + snow */}
      <polygon points="-28,96 150,6 328,96" fill="#100b06" />
      <polygon points="-28,96 150,6 328,96 300,88 150,22 -2,88" fill="#8ea3ba" opacity="0.85" />
      {/* chimney + smoke */}
      <rect x="228" y="18" width="30" height="56" fill="#120d07" />
      <g fill="#9fb2c8">
        {[0, 1, 2].map((i) => {
          const t = ((frame * 0.008 + i / 3) % 1);
          return (
            <circle
              key={i}
              cx={243 + t * 60 + Math.sin(frame * 0.02 + i) * 6}
              cy={6 - t * 90}
              r={10 + t * 26}
              opacity={0.28 * (1 - t)}
            />
          );
        })}
      </g>
      {/* window */}
      <rect x="92" y="140" width="56" height="66" fill={lit ? "#ffbf5e" : "#0a0f16"} opacity={lit ? 0.75 + 0.25 * fl : 1} />
      <rect x="117" y="140" width="5" height="66" fill="#171008" />
      <rect x="92" y="170" width="56" height="5" fill="#171008" />
      {/* door */}
      <rect x="196" y="138" width="52" height="142" fill="#0f0a05" />
      <circle cx="238" cy="212" r="4" fill="#c9a86a" />
      {/* porch lantern */}
      <circle cx="196" cy="128" r="34" fill="url(#lampglow)" opacity={0.7 * fl} />
      <rect x="190" y="118" width="12" height="18" fill="#ffd27a" opacity={0.9} />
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
      <rect x="-28" y="-36" width="56" height="94" rx="7" fill="#ffca66" opacity={0.82 + 0.18 * fl} />
      <ellipse cx="0" cy="26" rx="10" ry="24" fill="#ff9d2e" opacity={0.9 * fl} />
      <ellipse cx="0" cy="34" rx="5" ry="13" fill="#fff3c4" />
      <rect x="-44" y="70" width="88" height="12" rx="5" fill="#05070a" />
    </g>
  );
};

// tall thin silhouette figure between trees
const Figure: React.FC<{ x: number; y: number; s?: number; op?: number }> = ({
  x,
  y,
  s = 1,
  op = 0.92,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op} fill="#04070a">
    <ellipse cx="0" cy="-238" rx="17" ry="24" />
    <path d="M-13 -218 L13 -218 L9 0 L-9 0 Z" />
    <path d="M-13 -206 L-34 -60 L-27 -56 L-7 -150 Z" />
    <path d="M13 -206 L34 -60 L27 -56 L7 -150 Z" />
    {/* antler-like branches */}
    <path d="M-8 -252 L-34 -286 M-20 -270 L-38 -272 M-14 -262 L-26 -292" stroke="#04070a" strokeWidth="6" strokeLinecap="round" />
    <path d="M8 -252 L34 -286 M20 -270 L38 -272 M14 -262 L26 -292" stroke="#04070a" strokeWidth="6" strokeLinecap="round" />
  </g>
);


// corn stalks band
const CornBand: React.FC<{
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
  density = 60,
  xMin = -30,
  xMax = 1970,
  bottomY = 1084,
}) => {
  const rnd = mulberry32(seed);
  const stalks = [];
  let x = xMin;
  while (x < xMax) {
    const h = hMin + rnd() * (hMax - hMin);
    stalks.push({ x, h, lean: (rnd() - 0.5) * 36, ear: rnd() > 0.45 });
    x += (1920 / density) * (0.6 + rnd() * 0.8);
  }
  return (
    <g stroke={color} strokeWidth="7" strokeLinecap="round" fill="none">
      {stalks.map((s, i) => (
        <g key={i}>
          <path d={`M${s.x} ${baseY} Q ${s.x + s.lean} ${baseY - s.h * 0.6} ${s.x + s.lean * 1.6} ${baseY - s.h}`} />
          <path d={`M${s.x + s.lean * 0.5} ${baseY - s.h * 0.45} Q ${s.x - 52} ${baseY - s.h * 0.62} ${s.x - 78} ${baseY - s.h * 0.38}`} strokeWidth="5" />
          <path d={`M${s.x + s.lean * 0.8} ${baseY - s.h * 0.66} Q ${s.x + 56} ${baseY - s.h * 0.84} ${s.x + 82} ${baseY - s.h * 0.6}`} strokeWidth="5" />
          {s.ear && <ellipse cx={s.x + s.lean * 0.7 + 16} cy={baseY - s.h * 0.55} rx="11" ry="30" fill="#8a6f35" stroke="none" transform={`rotate(18 ${s.x + 16} ${baseY - s.h * 0.55})`} />}
        </g>
      ))}
      <rect x={xMin} y={baseY - 4} width={xMax - xMin} height={Math.max(0, bottomY - baseY + 4)} fill={color} stroke="none" opacity="0.92" />
    </g>
  );
};

// harvest scarecrow: blank burlap head, brown coat, lantern in right hand
const ScarecrowFigure: React.FC<{ x: number; y: number; s?: number; frame: number; lit?: boolean }> = ({ x, y, s = 1, frame, lit = true }) => {
  const sway = Math.sin(frame * 0.016) * 1.6;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${sway} 0 0)`}>
      {/* post + crossbar */}
      <rect x="-11" y="-330" width="22" height="360" fill="#241809" />
      <rect x="-205" y="-268" width="410" height="18" fill="#2e1f0e" />
      {/* coat body */}
      <path d="M-72 -286 L72 -286 L96 -40 L58 -18 L30 -120 L8 -14 L-34 -118 L-62 -20 L-98 -44 Z" fill="#4a3421" />
      <path d="M-72 -286 L72 -286 L80 -190 L-80 -190 Z" fill="#553c26" />
      <rect x="-6" y="-286" width="12" height="240" fill="#382612" />
      {[0,1,2,3].map(i=>(<circle key={i} cx="0" cy={-250+i*52} r="6" fill="#c9a86a" />))}
      {/* sleeves along crossbar, straw hands */}
      <path d="M-66 -272 L-198 -256 L-196 -218 L-70 -226 Z" fill="#4a3421" />
      <path d="M66 -272 L198 -256 L196 -218 L70 -226 Z" fill="#4a3421" />
      <g stroke="#c8a75a" strokeWidth="6" strokeLinecap="round">
        <path d="M-198 -238 L-232 -252 M-198 -232 L-236 -230 M-198 -226 L-228 -208" />
        <path d="M198 -238 L232 -252 M198 -232 L236 -230 M198 -226 L228 -208" />
        <path d="M-40 -24 L-52 22 M0 -18 L-2 30 M44 -22 L56 20" />
      </g>
      {/* blank burlap head, no face */}
      <circle cx="0" cy="-338" r="56" fill="#b39a6e" />
      <path d="M-56 -338 Q0 -306 56 -338" stroke="#8a744c" strokeWidth="5" fill="none" />
      <path d="M-30 -384 Q0 -368 30 -384 M-44 -306 Q0 -322 44 -306" stroke="#9a8258" strokeWidth="4" fill="none" opacity="0.7" />
      {/* straw hat */}
      <ellipse cx="0" cy="-382" rx="104" ry="20" fill="#7a5c2e" />
      <path d="M-58 -382 Q-50 -438 0 -440 Q50 -438 58 -382 Z" fill="#8a6a36" />
      {/* lantern hanging from right hand */}
      <path d="M212 -232 L212 -196" stroke="#05070a" strokeWidth="7" />
      {lit
        ? <Lantern x={212} y={-150} s={0.62} frame={frame} />
        : (<g transform="translate(212 -150) scale(0.62)"><rect x="-40" y="-48" width="80" height="118" rx="10" fill="#0a0e14" /><rect x="-28" y="-36" width="56" height="94" rx="7" fill="#22344a" /><rect x="-44" y="70" width="88" height="12" rx="5" fill="#05070a" /></g>)}
      {/* boots nailed below coat */}
      <path d="M-52 26 L-20 26 L-16 66 L-64 66 L-64 44 L-52 44 Z" fill="#171008" />
      <path d="M22 26 L54 26 L56 44 L68 44 L68 66 L18 66 Z" fill="#171008" />
    </g>
  );
};

const CrossingSign: React.FC<{ x: number; y: number; s?: number; frame: number }> = ({ x, y, s = 1, frame }) => {
  const blink = Math.max(0, Math.sin(frame * 0.09));
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-8" y="-300" width="16" height="320" fill="#39434e" />
      <g transform="rotate(38)"><rect x="-120" y="-16" width="240" height="32" fill="#d8d4c8" /><text x="0" y="9" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="24" letterSpacing="4" fill="#14181f">RAILROAD</text></g>
      <g transform="rotate(-38)"><rect x="-120" y="-16" width="240" height="32" fill="#d8d4c8" /><text x="0" y="9" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="24" letterSpacing="4" fill="#14181f">CROSSING</text></g>
      <rect x="-64" y="52" width="128" height="52" rx="10" fill="#14181f" />
      <circle cx="-32" cy="78" r="17" fill="#ff453a" opacity={0.25 + 0.75 * blink} />
      <circle cx="32" cy="78" r="17" fill="#ff453a" opacity={0.25 + 0.75 * (1 - blink)} />
    </g>
  );
};

// ---------- 2.5D parallax scenes ----------
const getCasewallCam = (frame: number, dur: number): CamState => {
  // Local beats: 0-500 (pan right, slow push-in), 500-1050 (pan left, slight pull),
  // 1050-1522 (pan right + push toward polaroids/stamp), blended smoothly over 36f windows
  const b1 = makeCam(frame, 0, 518, -78, 52, -8, 6, 1.0, 1.08);
  const b2 = makeCam(frame, 482, 1068, 52, -62, 6, -14, 1.08, 1.01);
  const b3 = makeCam(frame, 1032, dur, -62, 115, -14, 48, 1.01, 1.15);
  if (frame < 482) return b1;
  if (frame <= 518) return blendCam(b1, b2, (frame - 482) / 36);
  if (frame < 1032) return b2;
  if (frame <= 1068) return blendCam(b2, b3, (frame - 1032) / 36);
  return b3;
};

const getFieldCam = (frame: number, dur: number): CamState => {
  // Local beats: 0-428 (pan left across cornfield toward scarecrow),
  // 428-885 (pan right + slow push-in on scarecrow/crossing), blended smoothly over 36f window
  const b1 = makeCam(frame, 0, 446, 105, -45, -12, 8, 1.02, 1.06);
  const b2 = makeCam(frame, 410, dur, -45, 110, 8, -6, 1.06, 1.16);
  if (frame < 410) return b1;
  if (frame <= 446) return blendCam(b1, b2, (frame - 410) / 36);
  return b2;
};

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

  return (
    <>
      {/* FAR (0.15): deep room backdrop */}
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

      {/* MAIN (1.0): case board, header, polaroids, red string, pushpins, LAST HARVEST stamp */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="180" y="90" width="1560" height="860" fill="#241b12" stroke="#4a3820" strokeWidth="8" />
        <rect x="196" y="106" width="1528" height="828" fill="none" stroke="#322518" strokeWidth="2" opacity="0.7" />
        <text x="960" y="175" textAnchor="middle" fontFamily="Georgia,serif" fontSize="54" letterSpacing="10" fill="#e8dcc0">
          MILLER'S CROSSING
        </text>
        <text x="960" y="225" textAnchor="middle" fontFamily="monospace" fontSize="26" letterSpacing="6" fill="#b09a72">
          CASE FILE · HARVEST LEDGER
        </text>
        {[[300, 300, -4], [720, 280, 3], [1140, 310, -2], [520, 600, 2], [980, 590, -3]].map((q, i) => (
          <g key={i} transform={`rotate(${q[2]} ${q[0] + 150} ${q[1] + 130})`}>
            <rect x={q[0] + 8} y={q[1] + 10} width="300" height="300" fill="#0c0805" opacity="0.45" />
            <rect x={q[0]} y={q[1]} width="300" height="300" fill="#efe9da" />
            <rect x={q[0] + 22} y={q[1] + 22} width="256" height="210" fill="#0d1622" />
            <polygon points={`${q[0] + 60},${q[1] + 232} ${q[0] + 150},${q[1] + 80} ${q[0] + 240},${q[1] + 232}`} fill="#05080d" />
            <circle cx={q[0] + 150} cy={q[1] + 150} r="34" fill="url(#lampglow)" opacity={0.6 + 0.3 * flick(frame, i + 2)} />
            <rect x={q[0] + 70} y={q[1] + 252} width="160" height="12" fill="#8a7a5c" />
          </g>
        ))}
        <path d="M454 436 L874 426 L1294 456 L1134 726 L674 736 Z" fill="none" stroke="#120604" strokeWidth="6" opacity="0.35" />
        <path d="M450 430 L870 420 L1290 450 L1130 720 L670 730 Z" fill="none" stroke="#c62f2f" strokeWidth="5" opacity="0.85" />
        {[[450, 430], [870, 420], [1290, 450], [1130, 720], [670, 730]].map((q, i) => (
          <g key={i}>
            <circle cx={q[0] + 2} cy={q[1] + 3} r="13" fill="#0e0604" opacity="0.45" />
            <circle cx={q[0]} cy={q[1]} r="13" fill="#c62f2f" />
            <circle cx={q[0] - 3} cy={q[1] - 3} r="3.5" fill="#f08080" opacity="0.55" />
          </g>
        ))}
        <g transform="rotate(-9 1460 820)">
          <rect x="1290" y="770" width="340" height="92" fill="none" stroke="#c62f2f" strokeWidth="7" />
          <text x="1460" y="832" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="40" letterSpacing="5" fill="#c62f2f">
            LAST HARVEST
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

      {/* FG (1.72): blurred foreground desk-lamp glow, hanging strings, dark shelf silhouettes at outer edges */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        {/* left dark shelf silhouette */}
        <path
          d="M-360 -220 H110 V140 H158 V235 H108 V480 H148 V560 H100 V1320 H-360 Z"
          fill="#060403"
          opacity="0.94"
        />
        {/* hanging string upper-left */}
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
        {/* warm blurred desk-lamp glow bottom-left */}
        <circle
          cx="105"
          cy="895"
          r="340"
          fill="url(#deskGlow25d)"
          opacity={0.55 * flick(frame, 11)}
        />
        {/* right dark shelf & upper-right lamp shade silhouette */}
        <path
          d="M2340 -220 H1830 V175 H1778 V255 H1835 V610 H1790 V685 H1842 V1320 H2340 Z"
          fill="#060403"
          opacity="0.94"
        />
        {/* hanging string upper-right */}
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

const Field25D: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getFieldCam(frame, dur);
  const cloudDrift = (frame * 0.14) % 2800;
  const fgSwayL = Math.sin(frame * 0.019) * 14;
  const fgSwayR = Math.sin(frame * 0.021 + 1.2) * 14;

  return (
    <>
      {/* FAR (0.15): overscanned dark navy sky, stars, moon, distant drifting clouds */}
      <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
        <SkyWide />
        <Stars seed={47} n={85} xMin={-360} xMax={2280} yMin={-160} yMax={540} />
        <Moon x={1580} y={180} r={66} />
        <g filter="url(#cloudBlur25d)" opacity="0.34">
          {[-2800, 0, 2800].map((off) => (
            <g key={off} transform={`translate(${cloudDrift + off} 0)`}>
              <ellipse cx="320" cy="210" rx="390" ry="44" fill="#1a2e4d" />
              <ellipse cx="1080" cy="145" rx="460" ry="52" fill="#1e3456" />
              <ellipse cx="1820" cy="250" rx="410" ry="42" fill="#172844" />
              <ellipse cx="2460" cy="175" rx="360" ry="40" fill="#1b3050" />
            </g>
          ))}
        </g>
      </ParallaxLayer>

      {/* MID (0.45): distant hills, treeline, farmhouse far left, low distant mist */}
      <ParallaxLayer cam={cam} depth={DEPTH.MID}>
        <path
          d="M-440 725 Q 160 565 560 655 Q 920 715 1560 675 T 2360 725 V1360 H-440 Z"
          fill="#0c1724"
        />
        <PineBand
          seed={111}
          baseY={745}
          hMin={105}
          hMax={205}
          color="#09131c"
          density={36}
          xMin={-440}
          xMax={2360}
          bottomY={1360}
        />
        {/* farmhouse far left, raised on distant knoll above back corn band */}
        <g transform="translate(205 345)">
          <rect x="0" y="90" width="300" height="220" fill="#14100b" />
          <polygon points="-28,96 150,6 328,96" fill="#0b0805" />
          <rect x="224" y="20" width="28" height="54" fill="#0d0906" />
          <circle cx="120" cy="172" r="135" fill="url(#lampglow)" opacity={0.48 * flick(frame, 3)} />
          <rect x="92" y="140" width="56" height="66" fill="#ffbf5e" opacity={0.78 + 0.22 * flick(frame, 3)} />
          <rect x="118" y="140" width="4" height="66" fill="#14100b" />
          <rect x="92" y="170" width="56" height="4" fill="#14100b" />
          <rect x="196" y="138" width="52" height="142" fill="#0a0603" />
        </g>
        <SoftFog frame={frame} y={765} speed={0.24} op={0.14} scaleY={0.9} tint="#7e94b3" phase={300} />
      </ParallaxLayer>

      {/* MAIN_BACK (0.85): mid-background cornfield + separating mist band */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_BACK}>
        <CornBand
          seed={101}
          baseY={830}
          hMin={185}
          hMax={280}
          color="#1c2a18"
          density={48}
          xMin={-440}
          xMax={2360}
          bottomY={1380}
        />
        <SoftFog frame={frame} y={815} speed={-0.32} op={0.15} scaleY={0.95} tint="#8ea4c2" phase={1100} />
      </ParallaxLayer>

      {/* MAIN (1.0): overscanned ground, extended railroad tracks, scarecrow, crossing sign */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
        <rect x="-460" y="820" width="2840" height="580" fill="#0a120a" />
        {/* extended diagonal railroad tracks */}
        <polygon points="-32,1360 2400,687 2400,773 182,1360" fill="#1a1e24" />
        <path d="M120 1360 L2420 716 M327 1360 L2420 745" stroke="#7d8a96" strokeWidth="7" />
        {[-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <rect
            key={i}
            x={1180 + i * 128}
            y={1036 - i * 34}
            width="96"
            height="14"
            fill="#2b1d10"
            transform={`rotate(-15 ${1180 + i * 128} ${1036 - i * 34})`}
          />
        ))}
        <ScarecrowFigure x={985} y={895} s={1.3} frame={frame} lit />
        <CrossingSign x={1535} y={755} s={1.04} frame={frame} />
      </ParallaxLayer>

      {/* MAIN_FRONT (1.15): near-foreground cornfield band */}
      <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
        <CornBand
          seed={102}
          baseY={1080}
          hMin={220}
          hMax={370}
          color="#060d06"
          density={34}
          xMin={-480}
          xMax={2400}
          bottomY={1440}
        />
      </ParallaxLayer>

      {/* FG (1.72): bold out-of-focus dark corn stalks/leaves & corner branches framing left/right edges */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG} filter="url(#fgBlur25d)">
        {/* left-edge blurred dark corn stalks + broad sweeping leaves (clear of farmhouse window, scarecrow head & captions) */}
        <g stroke="#020503" fill="none" strokeLinecap="round">
          <path d={`M20 1340 Q ${65 + fgSwayL * 0.4} 760 ${145 + fgSwayL} 210`} strokeWidth="52" />
          <path d={`M155 1340 Q ${195 + fgSwayL * 0.5} 800 ${245 + fgSwayL * 1.1} 285`} strokeWidth="46" />
          <path d={`M325 1340 Q ${365 + fgSwayL * 0.6} 930 ${405 + fgSwayL} 585`} strokeWidth="42" />
          <path d={`M425 1340 Q ${440 + fgSwayL * 0.5} 1020 ${465 + fgSwayL * 0.9} 680`} strokeWidth="36" />
        </g>
        <g fill="#020503">
          {/* broad tapered corn leaf blades on left */}
          <path d={`M85 690 Q ${225 + fgSwayL * 0.6} 535 ${365 + fgSwayL} 605 Q ${235 + fgSwayL * 0.5} 615 110 755 Z`} />
          <path d={`M185 835 Q ${345 + fgSwayL * 0.6} 695 ${510 + fgSwayL} 765 Q ${355 + fgSwayL * 0.5} 775 215 900 Z`} />
          <path d={`M345 935 Q ${455 + fgSwayL * 0.5} 820 ${545 + fgSwayL * 0.8} 895 Q ${445 + fgSwayL * 0.4} 895 365 995 Z`} />
          <path d={`M125 460 Q ${250 + fgSwayL * 0.8} 340 ${345 + fgSwayL * 1.1} 400 Q ${235 + fgSwayL * 0.6} 410 145 515 Z`} />
          <path d={`M45 360 Q ${170 + fgSwayL * 0.9} 245 ${260 + fgSwayL * 1.1} 285 Q ${155 + fgSwayL * 0.7} 310 65 415 Z`} />
        </g>
        {/* upper-left crooked branch silhouette (above farmhouse roof) */}
        <g stroke="#020503" fill="none" strokeLinecap="round">
          <path d="M-280 -95 Q 30 35 320 115 Q 435 145 535 195" strokeWidth="42" />
          <path d="M120 62 Q 250 18 395 -40" strokeWidth="24" />
          <path d="M295 110 Q 385 162 465 245" strokeWidth="20" />
          <path d="M400 142 Q 465 112 525 102" strokeWidth="16" />
        </g>

        {/* right-edge blurred dark corn stalks + broad sweeping leaves (clear of moon, crossing sign, scarecrow & captions) */}
        <g stroke="#020503" fill="none" strokeLinecap="round">
          <path d={`M1975 1340 Q ${1910 + fgSwayR * 0.4} 750 ${1825 + fgSwayR} 200`} strokeWidth="54" />
          <path d={`M1865 1340 Q ${1810 + fgSwayR * 0.5} 810 ${1750 + fgSwayR * 1.1} 305`} strokeWidth="46" />
          <path d={`M1765 1340 Q ${1735 + fgSwayR * 0.6} 940 ${1695 + fgSwayR} 480`} strokeWidth="38" />
        </g>
        <g fill="#020503">
          {/* broad tapered corn leaf blades on right */}
          <path d={`M1880 620 Q ${1745 + fgSwayR * 0.6} 475 ${1625 + fgSwayR} 545 Q ${1740 + fgSwayR * 0.5} 555 1855 685 Z`} />
          <path d={`M1835 835 Q ${1725 + fgSwayR * 0.6} 735 ${1635 + fgSwayR} 815 Q ${1730 + fgSwayR * 0.5} 810 1810 895 Z`} />
          <path d={`M1915 445 Q ${1775 + fgSwayR * 0.8} 320 ${1660 + fgSwayR * 1.1} 390 Q ${1785 + fgSwayR * 0.6} 395 1895 505 Z`} />
          <path d={`M1960 335 Q ${1835 + fgSwayR * 0.9} 220 ${1730 + fgSwayR * 1.1} 275 Q ${1845 + fgSwayR * 0.7} 290 1940 390 Z`} />
          <path d={`M1785 965 Q ${1695 + fgSwayR * 0.5} 885 ${1630 + fgSwayR * 0.8} 955 Q ${1705 + fgSwayR * 0.4} 950 1765 1020 Z`} />
        </g>
        {/* upper-right crooked branch silhouette (framing corner without covering moon) */}
        <g stroke="#020503" fill="none" strokeLinecap="round">
          <path d="M2240 -95 Q 1965 30 1745 102 Q 1685 124 1645 162" strokeWidth="40" />
          <path d="M1885 52 Q 1765 10 1620 -35" strokeWidth="22" />
          <path d="M1795 88 Q 1755 168 1720 265" strokeWidth="20" />
          <path d="M1720 112 Q 1665 82 1610 68" strokeWidth="15" />
        </g>
      </ParallaxLayer>

      {/* FG_FOG (1.95): soft blurred fog bands drifting clearly IN FRONT of scarecrow torso + low ground mist */}
      <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
        <SoftFog frame={frame} y={815} speed={0.54} op={0.26} scaleY={1.18} tint="#89a1c1" phase={1120} />
        <SoftFog frame={frame} y={675} speed={0.72} op={0.30} scaleY={1.08} tint="#a6bddc" phase={420} />
        <SoftFog frame={frame} y={630} speed={-0.48} op={0.17} scaleY={0.78} tint="#93accb" phase={1650} />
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
  if (kind === "field") {
    return (
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <Defs />
        <Field25D frame={frame} dur={dur} />
      </svg>
    );
  }

  const zoom = interpolate(frame, [0, dur], [1.0, 1.07]);
  const cx = 960, cy = 540;
  return (
    <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <Defs />
      <g transform={`translate(${cx} ${cy}) scale(${zoom}) translate(${-cx} ${-cy})`}>
        {kind === "cabin" && (
          <>
            <Sky /><Stars seed={11} /><Moon x={320} y={170} r={58} />
            <PineBand seed={21} baseY={880} hMin={260} hMax={520} color="#101d2b" />
            <SnowGround y={860} />
            <PineBand seed={22} baseY={1010} hMin={180} hMax={330} color="#08130d" density={26} />
            <Cabin x={760} y={560} s={1.35} frame={frame} />
            <Fog frame={frame} y={820} op={0.12} />
            <Snowfall frame={frame} seed={31} />
          </>
        )}
        {kind === "forest" && (
          <>
            <Sky /><Stars seed={12} n={40} />
            <PineBand seed={41} baseY={800} hMin={420} hMax={760} color="#0e1c29" />
            <Fog frame={frame} y={700} op={0.16} speed={0.5} />
            <PineBand seed={42} baseY={960} hMin={300} hMax={560} color="#0a1712" />
            <Fog frame={frame} y={880} op={0.13} speed={-0.3} />
            <PineBand seed={43} baseY={1080} hMin={220} hMax={420} color="#050d09" density={30} />
            <Snowfall frame={frame} seed={32} n={90} />
          </>
        )}
        {kind === "interior" && (
          <>
            <rect x="0" y="0" width="1920" height="1080" fill="#0d0906" />
            {/* wall planks */}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <rect key={i} x="0" y={110 + i * 108} width="1920" height="4" fill="#080503" />
            ))}
            <rect x="0" y="880" width="1920" height="200" fill="#120b05" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect key={"f" + i} x={140 + i * 300} y="880" width="4" height="200" fill="#080503" />
            ))}
            {/* frost window */}
            <rect x="270" y="150" width="430" height="540" fill="#2a425e" />
            <rect x="270" y="150" width="430" height="540" fill="#aebfd4" opacity={0.15 + 0.03 * Math.sin(frame * 0.05)} />
            <rect x="476" y="150" width="14" height="540" fill="#0d0906" />
            <rect x="270" y="412" width="430" height="14" fill="#0d0906" />
            <rect x="252" y="132" width="466" height="576" fill="none" stroke="#050403" strokeWidth="14" />
            <path d="M270 690 L390 540 L500 640 L610 520 L700 600 L700 690 Z" fill="#d7e2ee" opacity="0.4" />
            {/* stove silhouette */}
            <rect x="880" y="560" width="190" height="240" fill="#070505" />
            <rect x="958" y="420" width="34" height="150" fill="#070505" />
            <rect x="912" y="620" width="126" height="90" fill="#1c0f06" />
            <rect x="912" y="620" width="126" height="90" fill="#ff7a26" opacity={0.16 + 0.08 * flick(frame, 9)} />
            {/* table + lantern */}
            <rect x="1230" y="660" width="600" height="28" fill="#21150b" />
            <rect x="1284" y="688" width="26" height="212" fill="#170e06" />
            <rect x="1750" y="688" width="26" height="212" fill="#170e06" />
            <Lantern x={1530} y={528} s={1.3} frame={frame} />
          </>
        )}
        {kind === "footprints" && (
          <>
            <Sky /><Stars seed={13} n={46} /><Moon x={1620} y={160} r={52} />
            <PineBand seed={51} baseY={620} hMin={300} hMax={540} color="#0d1a26" />
            <SnowGround y={600} />
            {/* long prints */}
            <g fill="#31435c">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <ellipse key={i} cx={420 + i * 190} cy={800 + i * 34} rx={44} ry={13} transform={`rotate(-8 ${420 + i * 190} ${800 + i * 34})`} />
              ))}
              {[0, 1, 2, 3, 4].map((i) => (
                <ellipse key={"b" + i} cx={520 + i * 190} cy={742 + i * 34} rx={44} ry={13} transform={`rotate(-8 ${520 + i * 190} ${742 + i * 34})`} />
              ))}
            </g>
            <Fog frame={frame} y={660} op={0.14} />
            <Snowfall frame={frame} seed={33} n={80} />
          </>
        )}
        {kind === "lantern" && (
          <>
            <rect x="0" y="0" width="1920" height="1080" fill="#05080f" />
            <PineBand seed={61} baseY={900} hMin={380} hMax={640} color="#081019" />
            <rect x="0" y="880" width="1920" height="200" fill="#0a1210" />
            <Lantern x={960} y={470} s={2.6} frame={frame} />
            <Fog frame={frame} y={860} op={0.12} />
            <Snowfall frame={frame} seed={34} n={70} />
          </>
        )}
        {kind === "ridge" && (
          <>
            <Sky /><Stars seed={14} n={90} /><Moon x={960} y={330} r={120} />
            <path d="M0 760 L420 620 L860 716 L1280 596 L1620 700 L1920 640 V1080 H0 Z" fill="#0a141f" />
            <path d="M0 880 L520 790 L1080 862 L1560 800 L1920 850 V1080 H0 Z" fill="#060d13" />
            <Figure x={1290} y={618} s={0.62} op={0.85} />
            <Fog frame={frame} y={800} op={0.12} />
          </>
        )}
        {kind === "door" && (
          <>
            <rect x="0" y="0" width="1920" height="1080" fill="#181109" />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <rect key={i} x="0" y={118 + i * 120} width="1920" height="4" fill="#0e0803" />
            ))}
            {/* floor */}
            <rect x="0" y="990" width="1920" height="90" fill="#120c06" />
            {/* door */}
            <rect x="660" y="60" width="600" height="1020" fill="#2b1d10" />
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={690 + i * 140} y="60" width="6" height="1020" fill="#170e05" />
            ))}
            <rect x="716" y="150" width="200" height="260" fill="#1d130a" stroke="#54401f" strokeWidth="3" />
            <rect x="1004" y="150" width="200" height="260" fill="#1d130a" stroke="#54401f" strokeWidth="3" />
            <rect x="716" y="470" width="200" height="330" fill="#1d130a" stroke="#54401f" strokeWidth="3" />
            <rect x="1004" y="470" width="200" height="330" fill="#1d130a" stroke="#54401f" strokeWidth="3" />
            <circle cx="1228" cy="560" r="13" fill="#a8843e" />
            {/* light under the door */}
            <ellipse cx="960" cy="1068" rx="330" ry="30" fill="url(#lampglow)" opacity={0.5 + 0.3 * flick(frame, 5)} />
            <rect x="660" y="1058" width="600" height="12" fill="#ffca66" opacity={0.55 + 0.3 * flick(frame, 5)} />
            {/* lantern hanging on the wall, left of the door */}
            <Lantern x={330} y={430} s={1.05} frame={frame} />
          </>
        )}
        {kind === "treeline" && (
          <>
            <Sky /><Stars seed={15} n={36} /><Moon x={240} y={150} r={46} />
            <PineBand seed={71} baseY={840} hMin={480} hMax={820} color="#0b1826" />
            <Figure x={1180} y={845} s={1.05} />
            <PineBand seed={72} baseY={1030} hMin={240} hMax={430} color="#060f0b" density={24} />
            <Fog frame={frame} y={790} op={0.15} speed={0.42} />
            <Snowfall frame={frame} seed={35} n={100} />
          </>
        )}
        {kind === "creek" && (
          <>
            <Sky /><Stars seed={16} n={52} />
            <PineBand seed={81} baseY={700} hMin={340} hMax={600} color="#0e1d2a" />
            <path d="M0 700 Q 700 660 1920 720 V1080 H0 Z" fill="#5d748f" />
            <path d="M-40 1080 L760 730 L900 730 L240 1080 Z" fill="#9db8d4" opacity="0.55" />
            <path d="M-40 1080 L760 730 L800 730 L120 1080 Z" fill="#c7d8ea" opacity="0.35" />
            <Fog frame={frame} y={740} op={0.15} />
            <Snowfall frame={frame} seed={36} n={90} />
          </>
        )}
        {kind === "lighthouse" && (
          <>
            <Sky /><Stars seed={41} n={60} /><Moon x={320} y={170} r={58} />
            <rect x="0" y="760" width="1920" height="320" fill="#0a1a2a" />
            {[0,1,2,3,4,5,6,7].map((i)=>(<path key={i} d={`M${i*260-80} ${830+(i%3)*60} q 90 -22 180 0`} stroke="#3d5a74" strokeWidth="5" fill="none" opacity="0.7"/>))}
            <path d="M1180 1080 L1330 760 L1620 740 L1780 1080 Z" fill="#060d13" />
            <polygon points="1420,760 1465,300 1545,300 1590,760" fill="#d8d4c8" />
            <polygon points="1442,560 1568,560 1580,680 1430,680" fill="#14181f" />
            <rect x="1452" y="238" width="106" height="66" fill="#ffb84d" opacity={0.75+0.25*flick(frame,7)} />
            <polygon points="1438,238 1572,238 1505,180" fill="#14181f" />
            <circle cx="1505" cy="271" r="120" fill="url(#lampglow)" opacity="0.8" />
            <polygon points="1505,271 120,520 120,700" fill="#ffcf7d" opacity={0.10+0.05*flick(frame,3)} />
            <rect x="1478" y="660" width="54" height="100" fill="#1d130a" />
            <rect x="1492" y="430" width="26" height="40" fill="#ffb84d" opacity="0.9" />
            <PineBand seed={43} baseY={800} hMin={200} hMax={380} color="#08130d" density={20} />
            <Fog frame={frame} y={740} op={0.16} speed={0.4} />
          </>
        )}
        {kind === "cabinDark" && (
          <>
            <Sky /><Stars seed={17} /><Moon x={320} y={170} r={58} />
            <PineBand seed={21} baseY={880} hMin={260} hMax={520} color="#101d2b" />
            <SnowGround y={860} dark />
            <PineBand seed={22} baseY={1010} hMin={180} hMax={330} color="#08130d" density={26} />
            <Cabin x={760} y={560} s={1.35} frame={frame} lit={false} />
            <Figure x={330} y={905} s={0.9} op={0.8} />
            <Fog frame={frame} y={820} op={0.14} />
            <Snowfall frame={frame} seed={37} />
          </>
        )}

        {kind === "mine" && (
          <>
            <Sky /><Stars seed={23} n={50} /><Moon x={1640} y={160} r={54} />
            <path d="M0 1080 L0 420 L520 240 L1180 300 L1920 520 L1920 1080 Z" fill="#0b1210"/>
            <PineBand seed={91} baseY={520} hMin={220} hMax={420} color="#08130d" density={24}/>
            <rect x="640" y="360" width="640" height="720" fill="#020304"/>
            <path d="M640 1080 L640 470 Q960 300 1280 470 L1280 1080 Z" fill="#000000"/>
            {[0,1,2].map(i=>(<g key={i}><rect x={660+i*70} y={430+i*40} width="42" height="650" fill="#3a2817"/><rect x={1218-i*70} y={430+i*40} width="42" height="650" fill="#3a2817"/><rect x={640+i*60} y={400+i*55} width={640-i*120} height="40" fill="#4a341d"/></g>))}
            <rect x="760" y="300" width="400" height="64" fill="#2b1d10"/><text x="960" y="345" textAnchor="middle" fontFamily="monospace" fontSize="34" letterSpacing="5" fill="#d8c49a">MILLER'S CROSSING</text>
            <path d="M820 1080 L930 760 L990 760 L1100 1080" stroke="#5a4630" strokeWidth="10" fill="none"/>
            {[0,1,2,3,4].map(i=>(<rect key={i} x={845+i*8} y={1020-i*62} width={230-i*16} height="14" fill="#2b1d10"/>))}
            <circle cx="960" cy="700" r="90" fill="url(#lampglow)" opacity={0.25+0.2*flick(frame,4)}/>
            <Lantern x={520} y={880} s={1.25} frame={frame} />
            <Fog frame={frame} y={900} op={0.16}/>
          </>
        )}
        {kind === "tunnel" && (
          <>
            <rect x="0" y="0" width="1920" height="1080" fill="#030405"/>
            <polygon points="0,0 700,300 700,780 0,1080" fill="#14100b"/>
            <polygon points="1920,0 1220,300 1220,780 1920,1080" fill="#100c08"/>
            <polygon points="0,0 1920,0 1220,300 700,300" fill="#1a140d"/>
            <polygon points="0,1080 700,780 1220,780 1920,1080" fill="#0a0806"/>
            <rect x="700" y="300" width="520" height="480" fill="#000000"/>
            {[0,1,2,3].map(i=>{const k=i/3;const x1=120+k*580,x2=1800-k*580,y1=80+k*220,y2=1000-k*220;return(<g key={i}><rect x={x1} y={y1} width="34" height={y2-y1} fill="#3a2817"/><rect x={x2-34} y={y1} width="34" height={y2-y1} fill="#3a2817"/><rect x={x1} y={y1} width={x2-x1} height="34" fill="#4a341d"/></g>)})}
            <path d="M620 1080 L900 780 M1300 1080 L1020 780" stroke="#6b5638" strokeWidth="12"/>
            {[0,1,2,3,4,5].map(i=>(<rect key={i} x={640+i*38} y={1040-i*46} width={640-i*76} height="16" fill="#241809"/>))}
            <circle cx="960" cy="560" r="120" fill="url(#lampglow)" opacity={0.35+0.25*flick(frame,6)}/>
            <Figure x={960} y={700} s={0.85} op={0.9}/>
            <Lantern x={420} y={820} s={1.35} frame={frame}/>
            <Fog frame={frame} y={820} op={0.13}/>
          </>
        )}
        {kind === "elevator" && (
          <>
            <rect x="0" y="0" width="1920" height="1080" fill="#07090c"/>
            <rect x="560" y="60" width="800" height="1020" fill="#0d1116" stroke="#3a2c18" strokeWidth="14"/>
            {[0,1,2,3,4,5,6].map(i=>(<rect key={i} x={640+i*110} y="60" width="16" height="1020" fill="#2c2114"/>))}
            {[0,1,2,3].map(i=>(<rect key={'h'+i} x="560" y={240+i*220} width="800" height="18" fill="#2c2114"/>))}
            <path d="M760 60 L960 300 L1160 60" stroke="#5a4630" strokeWidth="10" fill="none"/>
            <circle cx="960" cy="330" r="46" fill="none" stroke="#8a6f42" strokeWidth="12"/>
            <rect x="760" y="700" width="400" height="18" fill="#3a2817"/>
            <Lantern x={960} y={590} s={1.5} frame={frame}/>
            <Figure x={1240} y={980} s={1.0} op={0.85}/>
            <Fog frame={frame} y={940} op={0.15}/>
          </>
        )}

        {kind === "tower" && (
          <>
            <Sky /><Stars seed={27} n={60} /><Moon x={300} y={170} r={56} />
            <PineBand seed={95} baseY={820} hMin={180} hMax={360} color="#0b1826" density={22} />
            <rect x="0" y="800" width="1920" height="280" fill="#08110c" />
            {/* lattice tower */}
            <g stroke="#2c3a4a" strokeWidth="10">
              <path d="M880 1080 L960 180 L1040 1080" fill="none"/>
              {[0,1,2,3,4,5,6].map(i=>(<path key={i} d={`M${892+i*11} ${960-i*125} L${1028-i*11} ${960-i*125} M${892+i*11} ${960-i*125} L${1017-i*11} ${835-i*125} M${1028-i*11} ${960-i*125} L${903+i*11} ${835-i*125}`} fill="none" strokeWidth="6"/>))}
            </g>
            <circle cx="960" cy="165" r="90" fill="#ff3b30" opacity={0.18+0.22*Math.max(0,Math.sin(frame*0.08))}/>
            <circle cx="960" cy="165" r="18" fill="#ff453a" opacity={0.45+0.55*Math.max(0,Math.sin(frame*0.08))}/>
            <path d="M960 180 L240 1080 M960 180 L1680 1080" stroke="#1c2836" strokeWidth="4"/>
            {/* station building */}
            <rect x="1180" y="760" width="460" height="250" fill="#1d130c"/>
            <polygon points="1150,760 1410,670 1670,760" fill="#0d0906"/>
            <rect x="1300" y="820" width="110" height="120" fill="#ffb84d" opacity={0.75+0.2*flick(frame,4)}/>
            <rect x="1480" y="820" width="90" height="190" fill="#0a0603"/>
            <rect x="1210" y="710" width="400" height="42" fill="#2b1d10"/>
            <text x="1410" y="742" textAnchor="middle" fontFamily="monospace" fontSize="30" letterSpacing="8" fill="#d8c49a">MILLER'S</text>
            <Lantern x={520} y={900} s={1.2} frame={frame} />
            <Fog frame={frame} y={900} op={0.16}/>
          </>
        )}
        {kind === "studio" && (
          <>
            <rect x="0" y="0" width="1920" height="1080" fill="#100c08" />
            {[0,1,2,3,4,5].map(i=>(<rect key={i} x="0" y={140+i*160} width="1920" height="5" fill="#080503"/>))}
            <rect x="240" y="120" width="520" height="460" fill="#1c2c3e"/>
            <rect x="240" y="120" width="520" height="460" fill="#aebfd4" opacity={0.12+0.03*Math.sin(frame*0.05)}/>
            <rect x="490" y="120" width="14" height="460" fill="#0d0906"/>
            <circle cx="620" cy="230" r="42" fill="#e9e7da" opacity="0.85"/>
            <path d="M240 580 L420 430 L580 520 L760 420 L760 580 Z" fill="#060d13"/>
            {/* ON AIR */}
            <rect x="1120" y="140" width="430" height="110" rx="14" fill="#2a0806" stroke="#ff453a" strokeWidth="6"/>
            <text x="1335" y="218" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="64" letterSpacing="10" fill="#ff6b60" opacity={0.7+0.3*flick(frame,8)}>ON AIR</text>
            {/* clock */}
            <circle cx="960" cy="330" r="92" fill="#e8e2d2"/><circle cx="960" cy="330" r="92" fill="none" stroke="#2b1d10" strokeWidth="10"/>
            <path d="M960 330 L960 262 M960 330 L1008 356" stroke="#14100b" strokeWidth="9" strokeLinecap="round"/>
            {/* console */}
            <rect x="820" y="700" width="900" height="240" fill="#17110b"/>
            {[0,1,2,3,4,5,6,7].map(i=>(<g key={i}><rect x={880+i*100} y="740" width="58" height="90" fill="#0d0906"/><rect x={884+i*100} y={800-30*Math.abs(Math.sin(frame*0.11+i))} width="50" height="12" fill={i%3?"#ffb84d":"#ff453a"}/><rect x={902+i*100} y="860" width="14" height="56" fill="#3a2c18"/></g>))}
            {/* microphone */}
            <path d="M560 1080 L640 620" stroke="#222" strokeWidth="18"/>
            <rect x="590" y="470" width="110" height="190" rx="55" fill="#1a1d22" stroke="#4a5566" strokeWidth="6"/>
            {[0,1,2,3].map(i=>(<path key={i} d={`M600 ${520+i*36} L690 ${520+i*36}`} stroke="#4a5566" strokeWidth="5"/>))}
            <circle cx="645" cy="565" r="130" fill="url(#lampglow)" opacity="0.35"/>
            <Lantern x={330} y={880} s={1.1} frame={frame} />
          </>
        )}
        {kind === "road" && (
          <>
            <Sky /><Stars seed={29} n={40} /><Moon x={1620} y={160} r={52} />
            <PineBand seed={97} baseY={700} hMin={260} hMax={520} color="#0b1826" density={24}/>
            <rect x="0" y="680" width="1920" height="400" fill="#0a1210"/>
            <polygon points="760,680 1160,680 1640,1080 280,1080" fill="#14181f"/>
            <polygon points="945,690 975,690 1010,1080 910,1080" fill="#c9b98a" opacity="0.55"/>
            <polygon points="760,680 960,760 500,1080 280,1080" fill="#ffcf7d" opacity={0.10+0.04*flick(frame,3)}/>
            <polygon points="1160,680 960,760 1420,1080 1640,1080" fill="#ffcf7d" opacity={0.10+0.04*flick(frame,5)}/>
            <Figure x={1240} y={760} s={0.95} op={0.92}/>
            <circle cx="330" cy="300" r="14" fill="#ff453a" opacity={0.5+0.5*Math.max(0,Math.sin(frame*0.08))}/>
            <Fog frame={frame} y={760} op={0.18} speed={0.5}/>
            <Fog frame={frame} y={920} op={0.14} speed={-0.35}/>
          </>
        )}

        {kind === "scarecrow" && (
          <>
            <Sky /><Stars seed={48} n={44} /><Moon x={960} y={300} r={150} />
            <CornBand seed={103} baseY={880} hMin={300} hMax={500} color="#16240f" density={52} />
            <rect x="0" y="860" width="1920" height="220" fill="#081008" />
            <ScarecrowFigure x={960} y={900} s={1.55} frame={frame} lit />
            <CornBand seed={104} baseY={1080} hMin={300} hMax={520} color="#040a04" density={26} />
            <Fog frame={frame} y={920} op={0.16} speed={0.4} />
          </>
        )}
        {kind === "barn" && (
          <>
            <rect x="0" y="0" width="1920" height="1080" fill="#180d07" />
            {[0,1,2,3,4,5,6,7,8,9].map(i=>(<rect key={i} x={i*200} y="0" width="6" height="1080" fill="#0d0603" />))}
            <rect x="0" y="900" width="1920" height="180" fill="#100905" />
            {/* window with moon + corn silhouette */}
            <rect x="250" y="140" width="420" height="470" fill="#16263c" />
            <circle cx="560" cy="240" r="46" fill="#e9e7da" opacity="0.9" />
            <path d="M250 610 L340 430 L420 560 L520 400 L610 540 L670 470 L670 610 Z" fill="#060d06" />
            <rect x="450" y="140" width="14" height="470" fill="#0d0603" />
            <rect x="232" y="122" width="456" height="506" fill="none" stroke="#050403" strokeWidth="14" />
            {/* crates + tools */}
            {[0,1,2].map(i=>(<g key={i}><rect x={1300+i*8} y={700-i*118} width="300" height="112" fill="#2b1d10" stroke="#120a04" strokeWidth="6" /><path d={`M1300 ${700-i*118} L1600 ${812-i*118} M1600 ${700-i*118} L1300 ${812-i*118}`} stroke="#170e05" strokeWidth="8" /></g>))}
            {/* workbench with the railroad lantern */}
            <rect x="760" y="730" width="720" height="30" fill="#33220f" />
            <rect x="810" y="760" width="28" height="190" fill="#21150b" />
            <rect x="1400" y="760" width="28" height="190" fill="#21150b" />
            <Lantern x={1120} y={590} s={1.35} frame={frame} />
            {/* straw scattered */}
            <g stroke="#c8a75a" strokeWidth="5" strokeLinecap="round" opacity="0.8">
              {[0,1,2,3,4,5,6,7].map(i=>(<path key={i} d={`M${300+i*190} ${980+(i%3)*30} l 90 ${-14+(i%4)*9}`} />))}
            </g>
            <Fog frame={frame} y={950} op={0.08} />
          </>
        )}
        {kind === "crossing" && (
          <>
            <Sky /><Stars seed={49} n={40} /><Moon x={300} y={160} r={54} />
            <CornBand seed={105} baseY={720} hMin={240} hMax={420} color="#12200e" density={44} />
            <rect x="0" y="700" width="1920" height="380" fill="#0a0f0a" />
            {/* road */}
            <polygon points="700,700 1220,700 1700,1080 220,1080" fill="#14181f" />
            <polygon points="945,710 975,710 1010,1080 910,1080" fill="#c9b98a" opacity="0.5" />
            {/* rails crossing the road */}
            <rect x="0" y="838" width="1920" height="96" fill="#1a1e24" />
            <rect x="0" y="856" width="1920" height="8" fill="#8a97a3" />
            <rect x="0" y="906" width="1920" height="8" fill="#8a97a3" />
            {[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>(<rect key={i} x={40+i*165} y="842" width="30" height="88" fill="#2b1d10" />))}
            {/* headlights far left */}
            <circle cx="180" cy="790" r="120" fill="url(#lampglow)" opacity={0.55+0.2*flick(frame,4)} />
            <circle cx="140" cy="790" r="18" fill="#ffe9b0" /><circle cx="225" cy="790" r="18" fill="#ffe9b0" />
            <ScarecrowFigure x={1080} y={880} s={1.15} frame={frame} lit />
            <CrossingSign x={1500} y={720} s={1.0} frame={frame} />
            <Fog frame={frame} y={800} op={0.18} speed={0.5} />
            <Fog frame={frame} y={960} op={0.13} speed={-0.3} />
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
      {/* opening title overlay, retimed for excerpt (visible ~12-170, fade out by 200) */}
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
      {frame >= 1470 && frame < 1710 && (
        <AbsoluteFill
          style={{
            opacity: interpolate(frame, [1470, 1500, 1680, 1710], [0, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <Img
            src={staticFile("simulasi-scarecrow.webp")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${interpolate(frame, [1470, 1710], [1.03, 1.1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}) translate(${interpolate(frame, [1470, 1710], [18, -18], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}px, ${interpolate(frame, [1470, 1710], [6, -6], {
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
