import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep27 — The Winter Apiary on Hollow Creek Road Where the Hives Hum Under the Snow.
// Night File 2.5D layered parallax fog/forest + snowbound northern Pennsylvania hillside apiary.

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
const flicker = (f: number, s: number) => 0.88 + 0.07 * Math.sin(f * 0.36 + s) + 0.05 * Math.sin(f * 1.05 + s * 1.9);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

type Cam = { x: number; y: number; z: number };
// Distinct slow pan/zoom direction per beat for 2.5D layered parallax
const CAMS: Record<string, [number, number, number, number, number, number]> = {
  casewall: [-18, 16, 6, -6, 1.0, 1.045],
  apiary: [28, -26, -10, 12, 1.01, 1.09],
  hives: [-24, 24, 12, -12, 1.01, 1.1],
  snowhive: [20, -20, -14, 12, 1.02, 1.11],
  smoker: [-22, 22, 10, -10, 1.01, 1.09],
  honeyhouse: [18, -18, -8, 10, 1.01, 1.08],
  ledger: [-18, 18, 12, -10, 1.01, 1.09],
  hum: [14, -16, 20, -20, 1.02, 1.11],
  lanternrow: [-26, 26, -10, 10, 1.01, 1.1],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.hives;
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
      <stop offset="0%" stopColor="#1c2c42" /><stop offset="56%" stopColor="#4c5f76" /><stop offset="100%" stopColor="#94a3b5" />
    </linearGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.92" /><stop offset="45%" stopColor="#ff9a2e" stopOpacity="0.34" /><stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="vaporGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff0cc" stopOpacity="0.68" /><stop offset="52%" stopColor="#ffb84d" stopOpacity="0.24" /><stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="cedarWall" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#26201b" /><stop offset="48%" stopColor="#3c332b" /><stop offset="100%" stopColor="#1c1714" />
    </linearGradient>
    <linearGradient id="hiveWhite" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#bcc8d6" /><stop offset="45%" stopColor="#e3ebf2" /><stop offset="85%" stopColor="#b0bfd0" /><stop offset="100%" stopColor="#7f91a6" />
    </linearGradient>
    <linearGradient id="galvTin" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#586778" /><stop offset="45%" stopColor="#9cb0c4" /><stop offset="75%" stopColor="#6d7e91" /><stop offset="100%" stopColor="#3c4857" />
    </linearGradient>
    <linearGradient id="leatherDark" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#4f3523" /><stop offset="55%" stopColor="#2f1e13" /><stop offset="100%" stopColor="#1a100a" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f2d68a" /><stop offset="48%" stopColor="#b88b3a" /><stop offset="100%" stopColor="#5c4014" />
    </linearGradient>
    <linearGradient id="honeyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffe8a3" /><stop offset="42%" stopColor="#ffb84d" /><stop offset="100%" stopColor="#b86614" />
    </linearGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ece2cb" /><stop offset="100%" stopColor="#cbbd9c" />
    </linearGradient>
    <linearGradient id="parchment" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f5edd8" /><stop offset="55%" stopColor="#e5d6b5" /><stop offset="100%" stopColor="#cbb88e" />
    </linearGradient>
    <linearGradient id="snowg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#aebfd2" /><stop offset="100%" stopColor="#5c708a" />
    </linearGradient>
    <clipPath id="polaroidClip">
      <rect x="-126" y="-108" width="252" height="222" />
    </clipPath>
    <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="blur14" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
    <filter id="blur28" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="28" /></filter>
  </defs>
);

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 27, n = 140, op = 0.84 }) => {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: n }, () => ({ x: rnd() * 2100 - 90, y: rnd() * 560 - 40, r: 0.8 + rnd() * 1.9, o: 0.25 + rnd() * 0.75 }));
  return <g opacity={op}>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe7f2" opacity={s.o} />)}</g>;
};

const Moon: React.FC<{ x?: number; y?: number; r?: number }> = ({ x = 1560, y = 165, r = 56 }) => (
  <g>
    <circle cx={x} cy={y} r={r * 2.6} fill="url(#moonGlow)" />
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
  ({ frame, y = 780, op = 0.48, speed = 0.55, tint = "#b9c9dc" }) => {
    const rnd = mulberry32(61);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 127 }) => {
  const rnd = mulberry32(seed);
  const branches = Array.from({ length: 8 }, (_, i) => ({
    x: (i % 2 === 0 ? -70 + rnd() * 290 : 1690 + rnd() * 290), y: rnd() * 940, len: 250 + rnd() * 400,
    ang: (i % 2 === 0 ? 18 + rnd() * 28 : 134 + rnd() * 28), ph: rnd() * 6.28,
  }));
  return (
    <g filter="url(#blur6)" opacity="0.54">
      {branches.map((b, i) => {
        const sway = Math.sin(frame * 0.014 + b.ph) * 7;
        const rad = (b.ang * Math.PI) / 180;
        const x2 = b.x + Math.cos(rad) * b.len, y2 = b.y + Math.sin(rad) * b.len * 0.42 + sway;
        const needles = Array.from({ length: 12 }, (_, j) => {
          const t = j / 11, nx = b.x + (x2 - b.x) * t, ny = b.y + (y2 - b.y) * t;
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
      <circle cx="0" cy="0" r={155} fill="url(#amberGlow)" opacity={0.85 * p} />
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

const SnowGround: React.FC<{ y?: number; dawn?: boolean }> = ({ y = 720, dawn = false }) => (
  <g>
    <rect x="-260" y={y} width="2440" height={1240 - y} fill={dawn ? "#93a3b5" : "url(#snowg)"} opacity="0.94" />
    <ellipse cx="420" cy={y + 80} rx="520" ry="48" fill={dawn ? "#b3c0ce" : "#c6d5e6"} opacity="0.4" />
    <ellipse cx="1480" cy={y + 95} rx="560" ry="52" fill={dawn ? "#b3c0ce" : "#c6d5e6"} opacity="0.35" />
  </g>
);

const Snowfall: React.FC<{ frame: number; n?: number; op?: number; speed?: number }> = ({ frame, n = 135, op = 0.8, speed = 1.9 }) => {
  const rnd = mulberry32(202727);
  const flakes = Array.from({ length: n }, () => ({ x: rnd() * 2200 - 140, y: rnd() * 1200, r: 1.5 + rnd() * 3.6, ph: rnd() * 6.28, v: 0.6 + rnd() * 0.85 }));
  return (
    <g opacity={op}>
      {flakes.map((f, i) => {
        const y = ((f.y + frame * speed * f.v) % 1240) - 80;
        const x = f.x + Math.sin(frame * 0.015 + f.ph) * 14;
        return <circle key={i} cx={x} cy={y} r={f.r} fill="#eef3fa" opacity={0.4 + (i % 5) * 0.11} />;
      })}
    </g>
  );
};

const Base: React.FC<{ frame: number; dur: number; kind: string; dawn?: boolean; snow?: boolean; fogOp?: number; moonX?: number; children: React.ReactNode }> =
  ({ frame, dur, kind, dawn = false, snow = true, fogOp, moonX = 1560, children }) => {
    const cam = getCam(kind, frame, dur);
    return (
      <g>
        <Sky dawn={dawn} />
        {!dawn && <Moon x={moonX} y={165} r={54} />}
        <Layer cam={cam} depth={0.22}><PineBand seed={43} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={91} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep27 Hollow Creek Road Winter Apiary Components ----------

const BreathVapor: React.FC<{ x: number; y: number; frame: number; count?: number; spread?: number; height?: number; warm?: boolean; op?: number }> =
  ({ x, y, frame, count = 8, spread = 90, height = 180, warm = true, op = 0.52 }) => (
    <g filter="url(#blur14)" opacity={op}>
      {Array.from({ length: count }).map((_, i) => {
        const t = ((frame * 0.009 + i / count) % 1);
        const cx = x + Math.sin(frame * 0.022 + i * 1.9) * (spread * 0.35 + t * 34) + ((i % 3) - 1) * (spread * 0.22);
        const cy = y - t * height;
        const rx = 24 + t * 62;
        const ry = 14 + t * 30;
        const o = Math.sin(t * Math.PI);
        return <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill={warm ? "#f5e3c6" : "#dbe7f5"} opacity={o * 0.84} />;
      })}
    </g>
  );

const LangstrothHive: React.FC<{
  x: number; y: number; s?: number; num?: string; frame: number;
  vapor?: boolean; tremble?: boolean; meltedApron?: boolean; amberTint?: number;
}> = ({ x, y, s = 1, num = "19", frame, vapor = true, tremble = false, meltedApron = false, amberTint = 0 }) => {
  const lidShake = tremble ? Math.sin(frame * 0.48) * 2.2 : 0;
  const lidY = tremble ? Math.abs(Math.sin(frame * 0.35)) * -2.6 : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Melted dark crescent in snow apron below landing board */}
      {meltedApron && (
        <g>
          <path d="M-84,118 Q0,170 84,118 Q0,136 -84,118 Z" fill="#233142" opacity={0.85} />
          <path d="M-86,120 Q0,174 86,120" fill="none" stroke="#dbeeff" strokeWidth={4} strokeDasharray="8 10" opacity={0.85} />
        </g>
      )}
      {/* Wooden cinder/timber hive stand */}
      <rect x={-96} y={78} width={28} height={42} fill="#261e17" stroke="#100c09" strokeWidth={4} />
      <rect x={68} y={78} width={28} height={42} fill="#261e17" stroke="#100c09" strokeWidth={4} />
      <rect x={-108} y={66} width={216} height={16} rx={3} fill="#362b21" stroke="#100c09" strokeWidth={4} />
      {/* Bottom landing board + dark entrance slot with wire mesh mouse guard */}
      <polygon points="-106,66 106,66 118,80 -118,80" fill="#8999ab" stroke="#1a2430" strokeWidth={4} />
      <rect x={-82} y={48} width={164} height={20} fill="#0e141c" stroke="#222d3b" strokeWidth={3} />
      {/* Wire mesh guard grid */}
      {Array.from({ length: 11 }).map((_, i) => (
        <line key={i} x1={-76 + i * 15} y1={48} x2={-76 + i * 15} y2={68} stroke="#6d7f91" strokeWidth={2} opacity={0.8} />
      ))}
      <line x1={-82} y1={58} x2={82} y2={58} stroke="#6d7f91" strokeWidth={2} opacity={0.75} />
      {/* Lower brood box */}
      <rect x={-100} y={-44} width={200} height={94} fill="url(#hiveWhite)" stroke="#233040" strokeWidth={5} />
      <rect x={-38} y={-24} width={76} height={12} rx={3} fill="#728499" stroke="#2a3848" strokeWidth={2} />
      {/* Upper brood box */}
      <rect x={-100} y={-136} width={200} height={92} fill="url(#hiveWhite)" stroke="#233040" strokeWidth={5} />
      <rect x={-38} y={-114} width={76} height={12} rx={3} fill="#728499" stroke="#2a3848" strokeWidth={2} />
      {/* Faded stenciled hive number */}
      <text x={0} y={-62} textAnchor="middle" fontFamily="Georgia,serif" fontWeight="bold" fontSize={38} fill="#202a36" opacity={0.84}>{num}</text>
      {/* Subtle amber lantern wash when lit */}
      {amberTint > 0 && (
        <rect x={-100} y={-136} width={200} height={186} fill="#ffb84d" opacity={0.28 * amberTint} />
      )}
      {/* Rusted galvanized locking cleats nailed across boxes & lid */}
      {[-92, 74].map((cx, i) => (
        <g key={i}>
          <rect x={cx} y={-152} width={18} height={68} rx={2} fill="url(#galvTin)" stroke="#2a1d14" strokeWidth={3} />
          <circle cx={cx + 9} cy={-140} r={3} fill="#3d2618" />
          <circle cx={cx + 9} cy={-100} r={3} fill="#3d2618" />
          <rect x={cx} y={-62} width={18} height={54} rx={2} fill="url(#galvTin)" stroke="#2a1d14" strokeWidth={3} />
          <circle cx={cx + 9} cy={-50} r={3} fill="#3d2618" />
          <circle cx={cx + 9} cy={-20} r={3} fill="#3d2618" />
        </g>
      ))}
      {/* Telescopic galvanized lid + heavy pillow of winter snow */}
      <g transform={`translate(${lidShake} ${lidY})`}>
        <rect x={-112} y={-166} width={224} height={34} rx={4} fill="url(#galvTin)" stroke="#1b2430" strokeWidth={5} />
        <path d="M-114,-164 Q-70,-212 0,-206 Q72,-212 114,-164 Q60,-152 0,-156 Q-60,-152 -114,-164 Z" fill="#dbe6f2" stroke="#8ea3ba" strokeWidth={3} />
        <path d="M-86,-178 Q0,-196 84,-176" fill="none" stroke="#f2f7fc" strokeWidth={5} opacity={0.65} strokeLinecap="round" />
      </g>
      {/* Warm breath-like vapor curling from entrance slot */}
      {vapor && (
        <g>
          <ellipse cx={0} cy={58} rx={68} ry={22} fill="url(#vaporGlow)" opacity={0.62 * pulse(frame, x * 0.02)} />
          <BreathVapor x={0} y={58} frame={frame} count={7} spread={84} height={135} warm op={0.54} />
        </g>
      )}
    </g>
  );
};

const BellowsSmoker: React.FC<{ x: number; y: number; s?: number; frame: number; mist?: boolean }> =
  ({ x, y, s = 1, frame, mist = true }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {mist && <BreathVapor x={-38} y={-236} frame={frame} count={7} spread={68} height={190} warm op={0.56} />}
      {/* Accordion leather & wood bellows on right */}
      <polygon points="48,-70 154,-118 196,95 66,118" fill="url(#leatherDark)" stroke="#100a06" strokeWidth={7} />
      <line x1={82} y1={-50} x2={106} y2={92} stroke="#170f09" strokeWidth={6} />
      <line x1={116} y1={-76} x2={148} y2={96} stroke="#170f09" strokeWidth={6} />
      {/* Wooden bellows paddle boards */}
      <polygon points="40,-76 58,-76 78,124 58,126" fill="#5e432c" stroke="#181008" strokeWidth={5} />
      <polygon points="150,-122 170,-124 214,96 194,100" fill="#5e432c" stroke="#181008" strokeWidth={5} />
      {/* Brass bracket connecting bellows to tin cylinder */}
      <rect x={14} y={-26} width={44} height={18} rx={3} fill="url(#brassMetal)" stroke="#211608" strokeWidth={4} />
      <rect x={14} y={54} width={52} height={18} rx={3} fill="url(#brassMetal)" stroke="#211608" strokeWidth={4} />
      {/* Galvanized tin smoke chamber cylinder */}
      <rect x={-110} y={-92} width={136} height={224} rx={12} fill="url(#galvTin)" stroke="#18212b" strokeWidth={7} />
      {/* Wire heat guard cage around cylinder */}
      <rect x={-124} y={-68} width={164} height={172} rx={10} fill="none" stroke="#8598ad" strokeWidth={5} />
      <line x1={-124} y1={-12} x2={40} y2={-12} stroke="#8598ad" strokeWidth={4} />
      <line x1={-124} y1={48} x2={40} y2={48} stroke="#8598ad" strokeWidth={4} />
      {/* Hinged conical tin cap & curved brass nozzle */}
      <polygon points="-112,-92 28,-92 -12,-210 -68,-210" fill="url(#galvTin)" stroke="#18212b" strokeWidth={7} />
      <path d="M-64,-208 Q-60,-242 -26,-244 L-12,-226 Q-34,-222 -36,-206 Z" fill="url(#brassMetal)" stroke="#1f1508" strokeWidth={5} />
      {/* Frost rime glinting on cold tin */}
      <path d="M-92,-56 L-64,-44 L-84,-20 M-28,64 L10,50 L-12,92" fill="none" stroke="#e4f0fc" strokeWidth={4} opacity={0.68} strokeLinecap="round" />
    </g>
  );

const HoneyJar: React.FC<{ x: number; y: number; s?: number; frame: number; glow?: boolean }> =
  ({ x, y, s = 1, frame, glow = true }) => {
    const p = pulse(frame, 1.9);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {glow && <circle cx={0} cy={0} r={145} fill="url(#amberGlow)" opacity={0.62 * p} />}
        {/* Folded linen square underneath */}
        <polygon points="-86,88 86,88 106,106 -106,106" fill="#ddd4c0" stroke="#7d725b" strokeWidth={3} />
        {/* Glass quart jar body filled with golden comb honey */}
        <rect x={-64} y={-76} width={128} height={166} rx={22} fill="url(#honeyGrad)" stroke="#ffeac2" strokeWidth={5} opacity={0.94} />
        {/* Subtle hexagonal comb texture inside jar */}
        <g opacity={0.34} stroke="#8c4408" strokeWidth={3} fill="none">
          <polygon points="-32,-38 -16,-48 0,-38 0,-20 -16,-10 -32,-20" />
          <polygon points="0,-38 16,-48 32,-38 32,-20 16,-10 0,-20" />
          <polygon points="-16,-10 0,-20 16,-10 16,8 0,18 -16,8" />
          <polygon points="-32,18 -16,8 0,18 0,36 -16,46 -32,36" />
          <polygon points="0,18 16,8 32,18 32,36 16,46 0,36" />
        </g>
        {/* Glass reflection highlight */}
        <rect x={-48} y={-62} width={14} height={134} rx={7} fill="#fff7df" opacity={0.48} />
        {/* Soft beeswax seal ring + tin screw lid */}
        <rect x={-54} y={-90} width={108} height={18} rx={6} fill="#f2cc6b" stroke="#8c5f18" strokeWidth={3} />
        <rect x={-50} y={-108} width={100} height={22} rx={5} fill="url(#galvTin)" stroke="#24303d" strokeWidth={4} />
        {/* Hand-inked parchment label */}
        <rect x={-50} y={-16} width={100} height={58} rx={4} fill="url(#parchment)" stroke="#705936" strokeWidth={3} />
        <text x={0} y={8} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fontWeight="bold" fill="#3a2814">JAN. HARVEST</text>
        <text x={0} y={29} textAnchor="middle" fontFamily="Georgia,serif" fontSize={13} fill="#6b3410">ONE SHARE</text>
      </g>
    );
  };

const HoneyHouseBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; vapor?: boolean }> =
  ({ x, y, s, frame, lit = false, vapor = false }) => {
    const glow = flicker(frame, 3.8);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {vapor && <BreathVapor x={-60} y={140} frame={frame} count={8} spread={220} height={180} warm op={0.45} />}
        {/* Stone footings */}
        <rect x={-350} y={185} width={720} height={36} fill="#3f4a57" stroke="#141a21" strokeWidth={6} />
        {/* Timber walls */}
        <rect x={-340} y={-210} width={700} height={398} fill="url(#cedarWall)" stroke="#120e0b" strokeWidth={8} />
        {Array.from({ length: 11 }).map((_, i) => (
          <line key={i} x1={-340 + i * 64} y1={-210} x2={-340 + i * 64} y2={188} stroke="#1a1410" strokeWidth={4} opacity={0.75} />
        ))}
        {/* Pitched roof + heavy snow cap */}
        <polygon points="-410,-206 10,-390 430,-206" fill="#231f1c" stroke="#0d0b0a" strokeWidth={8} />
        <polygon points="-416,-212 10,-402 436,-212 416,-194 10,-374 -396,-194" fill="#d0dde9" opacity={0.92} />
        {/* Narrow timber porch overhang on left */}
        <polygon points="-480,-55 -340,-105 -340,188 -480,188" fill="#171411" stroke="#0b0908" strokeWidth={6} />
        <line x1={-462} y1={-50} x2={-462} y2={188} stroke="#3b2f24" strokeWidth={16} />
        <polygon points="-496,-48 -334,-114 -326,-94 -488,-32" fill="#cad8e8" opacity={0.88} />
        {/* Bolted brass weather-box on porch post */}
        <rect x={-480} y={24} width={36} height={54} rx={4} fill="url(#brassMetal)" stroke="#1f1508" strokeWidth={4} />
        {/* Plank door with brass padlock */}
        <rect x={-255} y={-68} width={140} height={256} fill="#241a12" stroke="#0e0a07" strokeWidth={7} />
        <line x1={-210} y1={-68} x2={-210} y2={188} stroke="#140e0a" strokeWidth={4} />
        <line x1={-165} y1={-68} x2={-165} y2={188} stroke="#140e0a" strokeWidth={4} />
        <rect x={-142} y={56} width={22} height={28} rx={4} fill="url(#brassMetal)" stroke="#1c1408" strokeWidth={3} />
        {/* Frosted 6-pane extraction window */}
        {lit && <circle cx={115} cy={-30} r={180} fill="url(#amberGlow)" opacity={0.48 * glow} />}
        <rect x={25} y={-105} width={180} height={150} fill={lit ? "#ffb84d" : "#152336"} opacity={lit ? 0.8 * glow : 0.95} stroke="#120e0b" strokeWidth={8} />
        <line x1={85} y1={-105} x2={85} y2={45} stroke="#120e0b" strokeWidth={6} />
        <line x1={145} y1={-105} x2={145} y2={45} stroke="#120e0b" strokeWidth={6} />
        <line x1={25} y1={-30} x2={205} y2={-30} stroke="#120e0b" strokeWidth={6} />
        <rect x={17} y={45} width={196} height={16} fill="#c8d8e8" opacity={0.88} />
      </g>
    );
  };

const DocumentCard: React.FC<{ x: number; y: number; s: number; rot?: number; title: string; lines: string[]; stamp: string; stampColor?: string }> =
  ({ x, y, s, rot = 0, title, lines, stamp, stampColor = "#a33327" }) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-330} y={-230} width={660} height={460} rx={10} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-166} textAnchor="middle" fontFamily="Georgia,serif" fontSize={34} letterSpacing={2.5} fill="#33261a">{title}</text>
      <line x1={-290} y1={-138} x2={290} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
      {lines.map((l, i) => (
        <g key={i}>
          <line x1={-290} y1={-82 + i * 62} x2={290} y2={-82 + i * 62} stroke="#b3a37f" strokeWidth={2} />
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={30} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 12 148)">
        <rect x={-250} y={108} width={520} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={10} y={158} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1.2} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep27 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "HIVES" },
    { x: 775, y: 308, r: 2, label: "SMOKER" },
    { x: 1145, y: 335, r: -2, label: "HONEY" },
    { x: 1515, y: 308, r: 2.5, label: "LEDGER" },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={54} letterSpacing={5} fill="#e8dfc8">CASE FILE - THE HUMMING HIVES</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g>
                <rect x={-130} y={48} width={260} height={74} fill="#8ea3b8" />
                <LangstrothHive x={-52} y={38} s={0.36} num="18" frame={frame} vapor={false} />
                <LangstrothHive x={46} y={42} s={0.42} num="19" frame={frame} vapor />
              </g>
            )}
            {i === 1 && (
              <g>
                <rect x={-130} y={64} width={260} height={58} fill="#2b2016" />
                <BellowsSmoker x={-8} y={32} s={0.44} frame={frame} mist />
              </g>
            )}
            {i === 2 && (
              <g>
                <rect x={-130} y={-110} width={260} height={230} fill="#1b1510" />
                <rect x={-130} y={62} width={260} height={18} fill="#3b2b1d" />
                <HoneyJar x={0} y={10} s={0.56} frame={frame} glow />
              </g>
            )}
            {i === 3 && (
              <g transform="translate(0 2) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="APIARY REGISTER" lines={["JAN 4, 1976 - 42 LOST", "JAN 4, 2027 - 42 ✓", "COUNT: ___________"]} stamp="DO NOT OPEN" />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={2.5} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={1.5} fill="#33261a">ARTHUR BRAMWELL&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">1. Never pry open a hive in January</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">2. Never answer the hum aloud</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">3. Never take out-of-season honey</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-310} y={-72} width={620} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={33} letterSpacing={1.6} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "SANCTUARY UNTIL MAY 1" : "NEVER OPEN IN JANUARY"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const ApiaryScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="apiary" fogOp={0.5} moonX={1520}>
    {/* Rising snowbound hillside slope & unbroken lane */}
    <path d="M-200,980 Q650,740 1280,645 L2120,600 L2120,1120 L-200,1120 Z" fill="#899eb5" opacity={0.58} />
    <path d="M740,1080 Q910,820 1015,670 L1095,670 Q1030,835 1165,1080 Z" fill="#6d8299" opacity={0.55} />
    {/* Distant snow-capped white hives & faint vapor on the upper terrace */}
    {[940, 1005, 1070, 1135, 1200].map((hx, i) => (
      <LangstrothHive key={i} x={hx} y={642 - i * 3} s={0.22} num="" frame={frame} vapor={i === 2} />
    ))}
    <circle cx={1060} cy={628} r={74} fill="url(#amberGlow)" opacity={0.34 * flicker(frame, 1.8)} />
    {/* Gnarled orchard apple trees flanking the lane */}
    {[
      { x: 250, y: 940, flip: 1 },
      { x: 1650, y: 920, flip: -1 },
    ].map((t, i) => (
      <g key={i} transform={`translate(${t.x} ${t.y}) scale(${t.flip} 1)`}>
        <path d="M-44,0 Q-28,-190 -18,-360 L26,-360 Q22,-190 46,0 Z" fill="#161d26" stroke="#090d14" strokeWidth={5} />
        <path d="M-8,-280 Q-120,-350 -230,-310 M10,-310 Q140,-420 265,-380 M-4,-340 Q-90,-470 -175,-510 M18,-250 Q120,-290 215,-250" fill="none" stroke="#161d26" strokeWidth={20} strokeLinecap="round" />
        <path d="M-10,-288 Q-118,-356 -222,-318 M12,-318 Q138,-426 255,-388" fill="none" stroke="#c8d8e8" strokeWidth={7} opacity={0.72} strokeLinecap="round" />
      </g>
    ))}
    {/* Rusted iron gate posts & sagging chain */}
    <rect x={545} y={715} width={28} height={240} rx={4} fill="#2c2420" stroke="#100c0a" strokeWidth={5} />
    <rect x={1355} y={715} width={28} height={240} rx={4} fill="#2c2420" stroke="#100c0a" strokeWidth={5} />
    <path d="M570,810 Q960,910 1358,810" fill="none" stroke="#473a32" strokeWidth={10} strokeDasharray="16 8" />
    <rect x={582} y={745} width={166} height={58} rx={4} fill="#cbd5e0" stroke="#2c3540" strokeWidth={4} />
    <text x={665} y={770} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} fontWeight="bold" fill="#2b2019">HOLLOW CREEK</text>
    <text x={665} y={791} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#4a382c">BRAMWELL APIARY</text>
    <Lantern x={335} y={890} s={1.1} frame={frame} />
  </Base>
);

const HivesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="hives" fogOp={0.44} moonX={1580}>
    {/* Three stepped snow-covered hillside terraces */}
    <path d="M-200,685 L2120,650 L2120,765 L-200,790 Z" fill="#90a5bc" opacity={0.78} />
    <path d="M-200,775 L2120,745 L2120,885 L-200,905 Z" fill="#7c92aa" opacity={0.82} />
    <path d="M-200,885 L2120,860 L2120,1080 L-200,1080 Z" fill="#6a8098" opacity={0.86} />
    {/* Upper terrace row (distant) */}
    {[340, 560, 780, 1020, 1250, 1480, 1690].map((hx, i) => (
      <LangstrothHive key={`u${i}`} x={hx} y={655 - i * 3} s={0.44} num={`${30 + i}`} frame={frame} vapor={i % 2 === 0} />
    ))}
    {/* Middle terrace row */}
    {[280, 580, 880, 1180, 1480, 1740].map((hx, i) => (
      <LangstrothHive key={`m${i}`} x={hx} y={765 - i * 3} s={0.64} num={`${17 + i}`} frame={frame} vapor={i === 1 || i === 2 || i === 4} />
    ))}
    {/* Front terrace row (sharp foreground subjects) */}
    {[420, 880, 1340].map((hx, i) => (
      <LangstrothHive key={`f${i}`} x={hx} y={885 - i * 4} s={0.92} num={`${8 + i}`} frame={frame} vapor={i === 1} meltedApron={i === 1} />
    ))}
    <Lantern x={235} y={890} s={1.08} frame={frame} />
  </Base>
);

const SnowhiveScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="snowhive" fogOp={0.42} moonX={1520}>
    {/* Neighboring blurred-depth snow hives on far flanks */}
    <LangstrothHive x={340} y={760} s={0.68} num="18" frame={frame} vapor={false} />
    <LangstrothHive x={1620} y={755} s={0.68} num="20" frame={frame} vapor={false} />
    {/* Snowdrift bank surrounding Hive 19 */}
    <ellipse cx={980} cy={900} rx={580} ry={115} fill="#b7c9dc" opacity={0.78} />
    {/* Hero close-up of Hive 19 with melted crescent, wire mesh, frosted cleats, warm breath vapor */}
    <LangstrothHive x={980} y={670} s={2.12} num="19" frame={frame} vapor meltedApron />
    {/* Clear ice beads glinting along the melted snow apron edge */}
    {[-130, -82, -28, 30, 88, 136].map((dx, i) => (
      <circle key={i} cx={980 + dx} cy={935 + Math.cos(dx * 0.015) * 32} r={5 + (i % 2) * 2} fill="#e6f4ff" opacity={0.85} />
    ))}
    <Lantern x={495} y={870} s={1.08} frame={frame} />
  </Base>
);

const SmokerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="smoker" fogOp={0.44} moonX={1590}>
    {/* Open timber tool lean-to shelter against the upper windbreak */}
    <rect x={110} y={105} width={1180} height={830} fill="url(#cedarWall)" stroke="#0e0b09" strokeWidth={10} />
    {Array.from({ length: 14 }).map((_, i) => (
      <line key={i} x1={165 + i * 82} y1={105} x2={165 + i * 82} y2={935} stroke="#1a1410" strokeWidth={4} opacity={0.72} />
    ))}
    {/* Right opening showing snowy hives outside in moonlight */}
    <rect x={1290} y={105} width={44} height={830} fill="#2e241b" stroke="#0d0a08" strokeWidth={8} />
    <LangstrothHive x={1560} y={785} s={0.62} num="24" frame={frame} vapor />
    <LangstrothHive x={1750} y={770} s={0.52} num="25" frame={frame} vapor={false} />
    {/* Hanging empty wooden brood frames strung with slack wire */}
    {[240, 440].map((fx, i) => (
      <g key={i} transform={`translate(${fx} 230)`}>
        <rect x={-16} y={-12} width={172} height={18} rx={3} fill="#5e4731" stroke="#1c140c" strokeWidth={4} />
        <rect x={0} y={6} width={140} height={162} fill="none" stroke="#6b5138" strokeWidth={12} />
        <line x1={6} y1={52} x2={134} y2={58} stroke="#8f9fb0" strokeWidth={2.5} opacity={0.75} />
        <line x1={6} y1={104} x2={134} y2={98} stroke="#8f9fb0" strokeWidth={2.5} opacity={0.75} />
        <line x1={6} y1={144} x2={134} y2={150} stroke="#8f9fb0" strokeWidth={2.5} opacity={0.75} />
      </g>
    ))}
    {/* Hanging dusty horsehair bee veil & rusted uncapping knives */}
    <g transform="translate(1070 250)">
      <ellipse cx={0} cy={0} rx={88} ry={22} fill="#4f3e2d" stroke="#18120c" strokeWidth={5} />
      <path d="M-74,10 L-58,158 Q0,178 58,158 L74,10 Z" fill="#1e2733" opacity={0.78} stroke="#7c8a99" strokeWidth={4} />
      {Array.from({ length: 6 }).map((_, j) => (
        <line key={j} x1={-56 + j * 22} y1={14} x2={-46 + j * 18} y2={156} stroke="#95a4b5" strokeWidth={1.8} opacity={0.5} />
      ))}
    </g>
    {[720, 790].map((kx, i) => (
      <g key={i} transform={`translate(${kx} 245)`}>
        <rect x={-9} y={0} width={18} height={66} rx={5} fill="#4d3623" stroke="#170f09" strokeWidth={4} />
        <polygon points="-14,66 14,66 6,178 -6,178" fill="#707f8f" stroke="#1c242e" strokeWidth={4} />
      </g>
    ))}
    {/* Heavy timber tool bench */}
    <rect x={140} y={695} width={1140} height={64} fill="#36281c" stroke="#120c08" strokeWidth={8} />
    <rect x={170} y={759} width={1080} height={176} fill="#211811" />
    {/* Hero cold galvanized bellows smoker with surreal waxy mist curling from brass nozzle */}
    <BellowsSmoker x={860} y={530} s={1.48} frame={frame} mist />
    <Lantern x={330} y={865} s={1.08} frame={frame} />
  </Base>
);

const HoneyhouseScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="honeyhouse" fogOp={0.44}>
    {/* Timber interior of empty honey house */}
    <rect x={110} y={90} width={1700} height={860} fill="#161310" stroke="#090706" strokeWidth={10} />
    {Array.from({ length: 16 }).map((_, i) => (
      <line key={i} x1={165 + i * 104} y1={90} x2={165 + i * 104} y2={950} stroke="#241e18" strokeWidth={4} opacity={0.75} />
    ))}
    {/* Frosted north window showing deep winter blue */}
    <rect x={210} y={175} width={260} height={240} fill="#152b45" stroke="#0c0a08" strokeWidth={9} />
    <line x1={340} y1={175} x2={340} y2={415} stroke="#0c0a08" strokeWidth={6} />
    <line x1={210} y1={295} x2={470} y2={295} stroke="#0c0a08" strokeWidth={6} />
    {/* Empty wooden uncapping tank under window */}
    <rect x={200} y={575} width={285} height={155} rx={6} fill="#3a2b1e" stroke="#140e09" strokeWidth={7} />
    <rect x={220} y={730} width={28} height={140} fill="#261b12" />
    <rect x={436} y={730} width={28} height={140} fill="#261b12" />
    {/* Hand-cranked stainless honey extractor draped in cobwebs */}
    <g transform="translate(710 645)">
      <ellipse cx={0} cy={-160} rx={124} ry={28} fill="#303d4c" stroke="#121821" strokeWidth={7} />
      <rect x={-124} y={-160} width={248} height={285} fill="url(#galvTin)" stroke="#121821" strokeWidth={8} />
      <ellipse cx={0} cy={125} rx={124} ry={24} fill="#506070" stroke="#121821" strokeWidth={7} />
      {/* Crossbar & hand crank */}
      <rect x={-136} y={-172} width={272} height={20} rx={4} fill="#2a3542" stroke="#0e131a" strokeWidth={5} />
      <line x1={0} y1={-172} x2={0} y2={-225} stroke="#7c8fa3" strokeWidth={12} />
      <line x1={0} y1={-225} x2={98} y2={-225} stroke="#7c8fa3" strokeWidth={10} />
      <rect x={92} y={-255} width={18} height={52} rx={6} fill="#5c422c" stroke="#170f08" strokeWidth={4} />
      {/* Verdigris-seized honey gate */}
      <rect x={-26} y={76} width={52} height={36} rx={5} fill="#467363" stroke="#1a2c26" strokeWidth={4} />
      {/* Tripod steel legs */}
      <line x1={-96} y1={134} x2={-114} y2={232} stroke="#2a3542" strokeWidth={14} strokeLinecap="round" />
      <line x1={96} y1={134} x2={114} y2={232} stroke="#2a3542" strokeWidth={14} strokeLinecap="round" />
      {/* Fine cobweb lines */}
      <path d="M-124,-152 Q-60,-105 -124,-40 M124,-140 Q64,-90 124,-30 M-98,-156 L-18,-102" fill="none" stroke="#c8d6e6" strokeWidth={2} opacity={0.4} />
    </g>
    {/* Five long bare cedar shelves along right wall */}
    <rect x={1020} y={165} width={690} height={690} fill="#1f1812" stroke="#0d0907" strokeWidth={8} />
    {[270, 395, 535, 675, 800].map((sy, i) => (
      <rect key={i} x={1030} y={sy} width={670} height={24} fill="#3e2d1f" stroke="#150e09" strokeWidth={5} />
    ))}
    {/* Single glowing warm quart jar of golden comb honey centered on middle shelf */}
    <HoneyJar x={1365} y={452} s={0.86} frame={frame} glow />
    {/* Plank floor */}
    <rect x={110} y={865} width={1700} height={85} fill="#241b14" />
    <Lantern x={335} y={875} s={1.05} frame={frame} />
  </Base>
);

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.38}>
    {/* Heavy pine workbench inside honey house */}
    <rect x={140} y={130} width={1640} height={810} fill="#191410" stroke="#0c0907" strokeWidth={10} />
    <rect x={170} y={640} width={1580} height={290} fill="#2e2116" stroke="#120c08" strokeWidth={8} />
    <line x1={170} y1={720} x2={1750} y2={720} stroke="#1e150e" strokeWidth={4} />
    <line x1={170} y1={815} x2={1750} y2={815} stroke="#1e150e" strokeWidth={4} />
    {/* Open clothbound Apiary Inspection Register */}
    <g transform="translate(725 485) rotate(-2)">
      <rect x={-460} y={-250} width={920} height={500} rx={12} fill="#3c2f24" stroke="#140e09" strokeWidth={8} />
      <rect x={-436} y={-230} width={432} height={460} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-230} width={432} height={460} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-230} x2={0} y2={230} stroke="#6e5e44" strokeWidth={7} />
      <text x={-220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={2} fill="#33261a">BRAMWELL REGISTER</text>
      <text x={220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={2} fill="#243554">JANUARY COUNTS</text>
      {["OCT 1974 - 42 HIVES", "OCT 1975 - 42 HIVES", "JAN 4, 1976 - FREEZE", "42 LOST - CLEATED", "NATHAN ANSWERED"].map((l, i) => (
        <g key={i}>
          <line x1={-405} y1={-118 + i * 64} x2={-35} y2={-118 + i * 64} stroke="#b3a37f" strokeWidth={2} />
          <text x={-398} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={24} fill={i >= 2 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["JAN 4, 1977 - 42 ✓", "JAN 4, 1994 - 42 ✓", "JAN 4, 2026 - 42 ✓", "JAN 4, 2027 - 42 ✓", "CONFIRMED: _______"].map((l, i) => (
        <g key={i}>
          <line x1={35} y1={-118 + i * 64} x2={405} y2={-118 + i * 64} stroke="#9fb1c9" strokeWidth={2} />
          <text x={42} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={24} fill="#213b66">{l}</text>
        </g>
      ))}
    </g>
    {/* Yellowed rules card pinned under solid brass hive weight */}
    <g transform="translate(1455 470) rotate(3)">
      <rect x={-235} y={-195} width={470} height={390} rx={8} fill="url(#paper)" stroke="#4f402a" strokeWidth={5} />
      <text x={0} y={-132} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2} fill="#33261a">THREE RULES</text>
      <line x1={-200} y1={-106} x2={200} y2={-106} stroke="#8a7a5c" strokeWidth={3} />
      <text x={-198} y={-44} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">1. Never pry in January</text>
      <text x={-198} y={18} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">2. Never answer the hum</text>
      <text x={-198} y={80} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">3. Never take Jan. honey</text>
      <text x={0} y={152} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} fill="#8c2b22">— ARTHUR BRAMWELL</text>
      {/* Heavy hexagonal solid brass hive weight across top corner */}
      <g transform="translate(76 -166) rotate(-12)">
        <polygon points="-58,-34 58,-34 86,0 58,34 -58,34 -86,0" fill="url(#brassMetal)" stroke="#2b1e0a" strokeWidth={5} />
        <circle cx={0} cy={0} r={14} fill="#7a581c" stroke="#2b1e0a" strokeWidth={3} />
      </g>
    </g>
    <Lantern x={275} y={825} s={1.08} frame={frame} />
  </Base>
);

const HumScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const paneVib = Math.sin(frame * 0.55) * 2.4;
  return (
    <Base frame={frame} dur={dur} kind="hum" fogOp={0.56} moonX={1540}>
      {/* Snowbound terraces below honey house porch */}
      <path d="M-200,720 L2120,695 L2120,1080 L-200,1080 Z" fill="#7d93ab" opacity={0.84} />
      {/* Buried hive rows emitting synchronized resonance waves & warm vapor */}
      {[560, 820, 1080, 1340, 1600].map((hx, i) => (
        <LangstrothHive key={i} x={hx} y={770 + (i % 2) * 32} s={0.62} num={`${16 + i}`} frame={frame} vapor />
      ))}
      {/* Concentric acoustic hum ripples rising out of the snow */}
      {[0, 1, 2, 3, 4].map((ring) => {
        const t = ((frame * 0.014 + ring / 5) % 1);
        const rx = 240 + t * 760;
        const ry = 44 + t * 175;
        const op = Math.sin(t * Math.PI) * 0.52;
        return (
          <ellipse
            key={ring}
            cx={1100}
            cy={790 - t * 230}
            rx={rx}
            ry={ry}
            fill="none"
            stroke={ring % 2 === 0 ? "#ffe2a6" : "#cfe3f7"}
            strokeWidth={4}
            opacity={op}
          />
        );
      })}
      <BreathVapor x={1080} y={780} frame={frame} count={14} spread={880} height={420} warm op={0.54} />
      {/* Honey house porch corner & rattling frosted window on left */}
      <rect x={-40} y={70} width={380} height={950} fill="url(#cedarWall)" stroke="#0d0a08" strokeWidth={10} />
      <g transform={`translate(${paneVib} 0)`}>
        <rect x={42} y={205} width={220} height={270} fill="#18324f" stroke="#0c0a08" strokeWidth={9} />
        <line x1={152} y1={205} x2={152} y2={475} stroke="#0c0a08" strokeWidth={6} />
        <line x1={42} y1={340} x2={262} y2={340} stroke="#0c0a08" strokeWidth={6} />
      </g>
      {/* Porch timber post & railing */}
      <rect x={320} y={100} width={38} height={860} fill="#2e231a" stroke="#100b08" strokeWidth={6} />
      <rect x={340} y={760} width={520} height={24} fill="#36291e" stroke="#100b08" strokeWidth={5} />
      <Lantern x={415} y={860} s={1.04} frame={frame} />
    </Base>
  );
};

const LanternrowScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  // Single amber lantern gliding slowly down the aisle at hive height, pausing subtly
  const t = clamp01(frame / Math.max(1, dur));
  const pauseWave = t + 0.03 * Math.sin(t * Math.PI * 6);
  const lx = interpolate(pauseWave, [0, 1], [660, 1180], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ly = interpolate(pauseWave, [0, 1], [590, 625], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ls = interpolate(pauseWave, [0, 1], [0.58, 0.96], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const nearHive19 = clamp01((lx - 900) / 280);

  return (
    <Base frame={frame} dur={dur} kind="lanternrow" fogOp={0.5} moonX={1520}>
      {/* Snowbound center aisle receding in perspective */}
      <polygon points="780,620 1120,620 1560,1080 340,1080" fill="#8297ae" opacity={0.62} />
      {/* Left row of snow-capped hives receding into mist */}
      <LangstrothHive x={720} y={635} s={0.34} num="23" frame={frame} vapor={false} amberTint={1 - nearHive19} />
      <LangstrothHive x={575} y={715} s={0.56} num="22" frame={frame} vapor amberTint={0.6} />
      <LangstrothHive x={365} y={840} s={0.94} num="21" frame={frame} vapor amberTint={0.4} />
      {/* Right row receding into mist, culminating in trembling Hive 19 */}
      <LangstrothHive x={1155} y={640} s={0.36} num="17" frame={frame} vapor={false} amberTint={0.4} />
      <LangstrothHive x={1315} y={725} s={0.6} num="18" frame={frame} vapor amberTint={0.65} />
      <LangstrothHive x={1485} y={845} s={1.08} num="19" frame={frame} vapor tremble meltedApron amberTint={0.45 + 0.55 * nearHive19} />
      {/* Disembodied amber lantern hovering at exact hive height — no hand, no shadow */}
      <g>
        <circle cx={lx} cy={ly} r={220 * ls} fill="url(#amberGlow)" opacity={0.82 * flicker(frame, 2.7)} />
        <Lantern x={lx} y={ly} s={ls} frame={frame} />
      </g>
    </Base>
  );
};

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="certificate" dawn fogOp={0.28}>
    {/* Quiet timber honey house and dormant snow hives at pale winter dawn — no vapor */}
    <HoneyHouseBuilding x={460} y={665} s={0.72} frame={frame} lit={false} vapor={false} />
    <LangstrothHive x={195} y={825} s={0.46} num="19" frame={frame} vapor={false} />
    <LangstrothHive x={325} y={840} s={0.5} num="20" frame={frame} vapor={false} />
    {/* Bolted brass weather-box latched shut holding the sealed clothbound register */}
    <g transform="translate(945 775) rotate(-3)">
      <rect x={-155} y={-105} width={310} height={210} rx={10} fill="url(#brassMetal)" stroke="#2b1e0a" strokeWidth={8} />
      <rect x={-126} y={-78} width={252} height={156} rx={6} fill="#36281c" stroke="#181008" strokeWidth={5} />
      <text x={0} y={-18} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.5} fill="#e8dfc8">APIARY REGISTER</text>
      <text x={0} y={24} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} fill="#8cc485">SEALED &amp; LATCHED</text>
      {/* Closed iron hasp & clasp */}
      <rect x={122} y={-28} width={44} height={56} rx={6} fill="#6e7f91" stroke="#1c242e" strokeWidth={5} />
      <circle cx={144} cy={0} r={10} fill="#1c242e" />
    </g>
    {/* Official Dormant Winter Sanctuary Certification dated May 1 */}
    <DocumentCard
      x={1405}
      y={445}
      s={0.94}
      rot={2}
      title="DORMANT WINTER SANCTUARY"
      lines={["HOLLOW CREEK ROAD, PA", "BRAMWELL YARD - 0 ACTIVE", "CLOSED TO WINTER HARVEST"]}
      stamp="NEXT INSPECTION: MAY 1"
      stampColor="#2f6630"
    />
    <Lantern x={255} y={895} s={0.88} frame={frame} dim={0.62} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "apiary": return <ApiaryScene frame={frame} dur={dur} />;
      case "hives": return <HivesScene frame={frame} dur={dur} />;
      case "snowhive": return <SnowhiveScene frame={frame} dur={dur} />;
      case "smoker": return <SmokerScene frame={frame} dur={dur} />;
      case "honeyhouse": return <HoneyhouseScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "hum": return <HumScene frame={frame} dur={dur} />;
      case "lanternrow": return <LanternrowScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <HivesScene frame={frame} dur={dur} />;
    }
  };
  return <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><Defs />{render()}</svg>;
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
  const ctaStart = TOTAL_FRAMES - 240;
  const ctaOpacity = frame >= ctaStart
    ? interpolate(frame, [ctaStart, ctaStart + 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeIn * fadeOut }}>
      {SCENES.map((s, i) => (
        <Sequence key={i} from={s.start} durationInFrames={s.dur} premountFor={30}>
          <SceneInner kind={s.kind} dur={s.dur} overlap={i > 0 ? 18 : 0} index={i} />
        </Sequence>
      ))}
      {frame < 180 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 22 }}>
          <div style={{
            fontFamily: "Georgia, serif", letterSpacing: 14, fontSize: 40, color: "#e8e4d8",
            opacity: interpolate(frame, [12, 36, 145, 175], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            textShadow: "0 2px 16px rgba(0,0,0,0.9)",
          }}>HOLLOW LANTERN</div>
        </AbsoluteFill>
      )}
      {frame >= 3900 && frame < 4140 && (
        <AbsoluteFill style={{ opacity: interpolate(frame, [3900, 3930, 4110, 4140], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <Img src={staticFile("simulasi-apiary.webp")} style={{
            width: "100%", height: "100%", objectFit: "cover",
            transform: `scale(${interpolate(frame, [3900, 4140], [1.03, 1.1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}) translate(${interpolate(frame, [3900, 4140], [18, -18], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px, ${interpolate(frame, [3900, 4140], [6, -6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
          }} />
        </AbsoluteFill>
      )}
      {ctaOpacity > 0 && (
        <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 230, pointerEvents: "none" }}>
          <div style={{
            opacity: ctaOpacity,
            fontFamily: "Georgia, 'Times New Roman', serif",
            fontSize: 28,
            letterSpacing: 1.4,
            color: "#f7e7c8",
            background: "rgba(6, 12, 22, 0.72)",
            border: "1px solid rgba(255, 184, 77, 0.55)",
            borderRadius: 10,
            padding: "9px 24px",
            textShadow: "0 2px 10px rgba(0,0,0,0.95)",
          }}>
            Subscribe — a new original horror story every night at 8 PM ET
          </div>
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
