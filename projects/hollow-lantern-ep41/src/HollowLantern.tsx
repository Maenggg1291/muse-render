import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep41 — The Winter Chandlery on Lantern Row Where the Candles Light Themselves.
// Night File 2.5D layered parallax fog/forest + winter chandlery on Lantern Row, Linden Hollow, Alderbrook County.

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
  chandlery: [-24, 22, 12, -12, 1.01, 1.1],
  window: [26, -24, -10, 12, 1.01, 1.095],
  candles: [-20, 22, -12, 10, 1.02, 1.11],
  shelves: [22, -22, 10, -10, 1.01, 1.095],
  ledger: [-18, 18, -8, 10, 1.01, 1.085],
  rules: [18, -18, 12, -10, 1.01, 1.09],
  flames: [-22, 22, 18, -16, 1.02, 1.11],
  counting: [16, -18, -14, 14, 1.02, 1.11],
  charter: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.chandlery;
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
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="timberSiding" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#26201a" /><stop offset="50%" stopColor="#3d342b" /><stop offset="100%" stopColor="#1a1511" />
    </linearGradient>
    <linearGradient id="brickChimney" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#3b221b" /><stop offset="50%" stopColor="#5c352a" /><stop offset="100%" stopColor="#281611" />
    </linearGradient>
    <linearGradient id="oakWood" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#342316" /><stop offset="50%" stopColor="#5c4028" /><stop offset="100%" stopColor="#22170e" />
    </linearGradient>
    <linearGradient id="cedarBench" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#5e3e27" /><stop offset="52%" stopColor="#3e2818" /><stop offset="100%" stopColor="#21140c" />
    </linearGradient>
    <linearGradient id="timberPlank" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4e3724" /><stop offset="52%" stopColor="#352417" /><stop offset="100%" stopColor="#1b120b" />
    </linearGradient>
    <linearGradient id="stoneBase" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#434d59" /><stop offset="50%" stopColor="#2c3540" /><stop offset="100%" stopColor="#181f28" />
    </linearGradient>
    <linearGradient id="tallowWax" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#d8d1be" /><stop offset="45%" stopColor="#f3eee0" /><stop offset="100%" stopColor="#a9a18e" />
    </linearGradient>
    <linearGradient id="bayberryWax" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#9aa38e" /><stop offset="48%" stopColor="#c4cbb8" /><stop offset="100%" stopColor="#6f7865" />
    </linearGradient>
    <linearGradient id="frozenTallow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e3dfd2" /><stop offset="55%" stopColor="#c5bfb0" /><stop offset="100%" stopColor="#969184" />
    </linearGradient>
    <linearGradient id="warmAmberPane" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffd796" stopOpacity="0.9" /><stop offset="55%" stopColor="#ffb84d" stopOpacity="0.74" /><stop offset="100%" stopColor="#9c5c20" stopOpacity="0.78" />
    </linearGradient>
    <linearGradient id="flameGrad" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stopColor="#ff881a" /><stop offset="55%" stopColor="#ffb84d" /><stop offset="100%" stopColor="#fff3cc" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f0cb75" /><stop offset="48%" stopColor="#c4933b" /><stop offset="100%" stopColor="#6e4d18" />
    </linearGradient>
    <linearGradient id="copperMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#df9166" /><stop offset="50%" stopColor="#a85c38" /><stop offset="100%" stopColor="#592e1b" />
    </linearGradient>
    <linearGradient id="pewterMetal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#5d6978" /><stop offset="50%" stopColor="#9aa7b8" /><stop offset="100%" stopColor="#3c4552" />
    </linearGradient>
    <linearGradient id="castIron" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#171c24" /><stop offset="48%" stopColor="#353f4d" /><stop offset="100%" stopColor="#12161c" />
    </linearGradient>
    <linearGradient id="leatherFolio" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#5c3822" /><stop offset="55%" stopColor="#3d2314" /><stop offset="100%" stopColor="#21120a" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 41, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(141);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 141 }) => {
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
  const rnd = mulberry32(202741);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={71} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={131} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep41 Lantern Row Winter Chandlery Components ----------

const WaxCandle: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  bayberry?: boolean;
  saucer?: boolean;
  lit?: boolean;
  smoke?: boolean;
  shortWick?: boolean;
  leanDeg?: number;
  dust?: boolean;
  frame: number;
  phase?: number;
}> = ({
  x,
  y,
  w = 28,
  h = 128,
  bayberry = false,
  saucer = true,
  lit = true,
  smoke = false,
  shortWick = false,
  leanDeg = -22,
  dust = true,
  frame,
  phase = 0,
}) => {
  const fl = flicker(frame, phase + x * 0.03);
  const sway = leanDeg + Math.sin(frame * 0.14 + phase) * 3.8;
  const wickH = shortWick ? 9 : 16;
  const smokeDrift = Math.sin(frame * 0.05 + phase) * 8;
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* Bare rusted tin saucer (clean of any pooled wax) */}
      {saucer && (
        <g>
          <ellipse cx={0} cy={4} rx={w * 0.98} ry={8} fill="#4a3930" stroke="#18110c" strokeWidth={3} />
          <ellipse cx={0} cy={2} rx={w * 0.78} ry={5} fill="#6b5649" opacity={0.7} />
        </g>
      )}
      {/* Pristine cylindrical tallow or bayberry candle shaft — zero melted drips */}
      <rect
        x={-w / 2}
        y={-h}
        width={w}
        height={h}
        rx={3}
        fill={bayberry ? "url(#bayberryWax)" : "url(#tallowWax)"}
        stroke="#2a241d"
        strokeWidth={3}
      />
      {/* Flat crisp top rim showing zero wax pooling */}
      <ellipse cx={0} cy={-h} rx={w / 2} ry={4.5} fill={bayberry ? "#d6ddc8" : "#f7f3e8"} stroke="#5c5344" strokeWidth={2} />
      {/* Unbroken white dust frosting along candle shoulders */}
      {dust && (
        <g opacity={0.42}>
          <rect x={-w / 2 + 2} y={-h + 8} width={w * 0.34} height={h * 0.58} rx={2} fill="#edf3fa" />
          <ellipse cx={-w * 0.14} cy={-h + 2} rx={w * 0.24} ry={2.4} fill="#eef5fc" />
        </g>
      )}
      {/* Braided cotton wick (visibly charred and shorter when burned) */}
      <line x1={0} y1={-h} x2={0} y2={-h - wickH} stroke="#1a1512" strokeWidth={3.2} strokeLinecap="round" />
      <circle cx={0} cy={-h - wickH} r={2.3} fill={lit ? "#ff6a1a" : "#221a15"} />
      {/* Thin pale smoke wisp when newly snuffed */}
      {!lit && smoke && (
        <path
          d={`M0,${-h - wickH - 2} Q${-6 + smokeDrift * 0.5},${-h - wickH - 28} ${4 + smokeDrift},${-h - wickH - 58} Q${-5 + smokeDrift},${-h - wickH - 82} ${smokeDrift * 1.1},${-h - wickH - 108}`}
          fill="none"
          stroke="#d9e4f0"
          strokeWidth={2.8}
          strokeLinecap="round"
          opacity={0.46}
        />
      )}
      {/* Leaning amber flame straining toward the street */}
      {lit && (
        <g transform={`translate(0 ${-h - wickH}) rotate(${sway})`}>
          <ellipse cx={0} cy={-26} rx={w * 2.1} ry={58} fill="url(#amberGlow)" opacity={0.72 * fl} />
          <path
            d={`M0,2 C${-w * 0.36},-10 ${-w * 0.24},-36 0,${-52 - fl * 6} C${w * 0.24},-36 ${w * 0.36},-10 0,2 Z`}
            fill="url(#flameGrad)"
            opacity={0.96}
          />
          <path
            d={`M0,-2 C${-w * 0.16},-10 ${-w * 0.1},-24 0,-34 C${w * 0.1},-24 ${w * 0.16},-10 0,-2 Z`}
            fill="#fff8de"
            opacity={0.95}
          />
        </g>
      )}
    </g>
  );
};

const FrostedChandleryWindow: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  lit?: boolean;
  intensity?: number;
  showCandles?: boolean;
  leanDeg?: number;
  frame: number;
}> = ({ x, y, w = 220, h = 155, lit = true, intensity = 1, showCandles = true, leanDeg = -24, frame }) => {
  const breath = (0.76 + 0.24 * Math.sin(frame * 0.068 + x * 0.01)) * flicker(frame, x * 0.02) * intensity;
  const cols = w > 400 ? [-0.36, -0.22, -0.08, 0.08, 0.22, 0.36] : [-0.3, -0.1, 0.1, 0.3];
  return (
    <g transform={`translate(${x} ${y})`}>
      {lit && <ellipse cx={0} cy={0} rx={w * 1.15} ry={h * 1.12} fill="url(#amberGlow)" opacity={0.62 * breath} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#121c29" stroke="#110c08" strokeWidth={8} />
      {lit ? (
        <rect x={-w / 2 + 6} y={-h / 2 + 6} width={w - 12} height={h - 12} fill="url(#warmAmberPane)" opacity={0.9 * breath} />
      ) : (
        <rect x={-w / 2 + 6} y={-h / 2 + 6} width={w - 12} height={h - 12} fill="#182534" />
      )}
      {/* Stepped cedar window tiers holding pale candles with leaning flames inside the glass */}
      {showCandles && (
        <g opacity={lit ? 0.88 : 0.45}>
          <rect x={-w * 0.44} y={h * 0.18} width={w * 0.88} height={h * 0.09} fill="#2c1c11" />
          <rect x={-w * 0.44} y={h * 0.34} width={w * 0.88} height={h * 0.11} fill="#23160d" />
          {cols.map((cx, idx) => {
            const cw = Math.max(8, w * 0.048);
            const ch = h * (idx % 2 === 0 ? 0.34 : 0.27);
            const cy = idx % 2 === 0 ? h * 0.18 : h * 0.34;
            const sw = leanDeg + Math.sin(frame * 0.16 + idx * 1.1) * 4;
            return (
              <g key={idx} transform={`translate(${cx * w} ${cy})`}>
                <rect x={-cw / 2} y={-ch} width={cw} height={ch} fill={lit ? "#eadfc7" : "#6c7a89"} stroke="#241911" strokeWidth={1.6} />
                {lit && (
                  <g transform={`translate(0 ${-ch - 4}) rotate(${sw})`}>
                    <ellipse cx={0} cy={-h * 0.06} rx={cw * 1.5} ry={h * 0.09} fill="#fff2c2" opacity={0.55 * breath} />
                    <path
                      d={`M0,2 C${-cw * 0.45},-6 ${-cw * 0.3},${-h * 0.12} 0,${-h * 0.17} C${cw * 0.3},${-h * 0.12} ${cw * 0.45},-6 0,2 Z`}
                      fill="#fff4cf"
                    />
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}
      {/* Frosted glass corner rime */}
      <path d={`M${-w / 2 + 6},${-h / 2 + 6} L${-w / 2 + 44},${-h / 2 + 6} Q${-w / 2 + 18},${-h / 2 + 24} ${-w / 2 + 6},${-h / 2 + 48} Z`} fill="#dbe8f5" opacity={0.62} />
      <path d={`M${w / 2 - 6},${-h / 2 + 6} L${w / 2 - 44},${-h / 2 + 6} Q${w / 2 - 18},${-h / 2 + 24} ${w / 2 - 6},${-h / 2 + 48} Z`} fill="#dbe8f5" opacity={0.62} />
      <path d={`M${-w / 2 + 6},${h / 2 - 6} L${-w / 2 + 52},${h / 2 - 6} Q${-w / 2 + 22},${h / 2 - 22} ${-w / 2 + 6},${h / 2 - 42} Z`} fill="#dbe8f5" opacity={0.55} />
      <path d={`M${w / 2 - 6},${h / 2 - 6} L${w / 2 - 52},${h / 2 - 6} Q${w / 2 - 22},${h / 2 - 22} ${w / 2 - 6},${h / 2 - 42} Z`} fill="#dbe8f5" opacity={0.55} />
      {/* Multipaned timber mullions */}
      <line x1={0} y1={-h / 2} x2={0} y2={h / 2} stroke="#1d140c" strokeWidth={6} />
      <line x1={-w * 0.25} y1={-h / 2} x2={-w * 0.25} y2={h / 2} stroke="#1d140c" strokeWidth={3.5} opacity={0.8} />
      <line x1={w * 0.25} y1={-h / 2} x2={w * 0.25} y2={h / 2} stroke="#1d140c" strokeWidth={3.5} opacity={0.8} />
      <line x1={-w / 2} y1={-h * 0.08} x2={w / 2} y2={-h * 0.08} stroke="#1d140c" strokeWidth={5} />
      {/* Snow sill */}
      <rect x={-w / 2 - 10} y={h / 2 - 2} width={w + 20} height={15} rx={3} fill="#cddbe8" stroke="#18202b" strokeWidth={3} />
    </g>
  );
};

const DippingVat: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {/* Cast-iron vat legs */}
    <rect x={-136} y={76} width={20} height={74} fill="url(#castIron)" stroke="#090c10" strokeWidth={4} />
    <rect x={116} y={76} width={20} height={74} fill="url(#castIron)" stroke="#090c10" strokeWidth={4} />
    {/* Heavy cast-iron dipping vat basin */}
    <rect x={-152} y={-24} width={304} height={106} rx={8} fill="url(#castIron)" stroke="#090c10" strokeWidth={6} />
    {/* Solidified pale cracked tallow surface inside vat */}
    <polygon points="-140,-24 140,-24 114,-66 -114,-66" fill="url(#frozenTallow)" stroke="#1b2029" strokeWidth={5} />
    {/* Cracks in cold solidified tallow */}
    <polyline points="-72,-54 -28,-38 14,-48 64,-34" fill="none" stroke="#6f6a5e" strokeWidth={2.8} opacity={0.8} />
    <polyline points="-18,-62 -28,-38 -52,-28" fill="none" stroke="#6f6a5e" strokeWidth={2.2} opacity={0.75} />
    {/* Cast-iron side handles */}
    <path d="M-152,14 Q-176,28 -152,44 M152,14 Q176,28 152,44" fill="none" stroke="#2c3542" strokeWidth={8} strokeLinecap="round" />
    {/* Brass cold drain spigot */}
    <rect x={-14} y={50} width={28} height={16} rx={3} fill="url(#brassMetal)" stroke="#1f1507" strokeWidth={3} />
  </g>
);

const DippingWheel: React.FC<{ x: number; y: number; s?: number; frame: number; phase?: number }> = ({ x, y, s = 1, frame, phase = 0 }) => {
  const sway = Math.sin(frame * 0.02 + phase) * 1.4;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${sway})`}>
      {/* Ceiling iron suspension rod */}
      <line x1={0} y1={-150} x2={0} y2={0} stroke="url(#castIron)" strokeWidth={8} />
      {/* Wooden spoked dipping wheel */}
      <ellipse cx={0} cy={0} rx={145} ry={24} fill="none" stroke="url(#oakWood)" strokeWidth={13} />
      <line x1={-140} y1={0} x2={140} y2={0} stroke="url(#oakWood)" strokeWidth={8} />
      <circle cx={0} cy={0} r={14} fill="url(#castIron)" />
      {/* Rigid cords of frozen unfinished winter tapers hanging from wheel */}
      {[-124, -84, -44, 0, 44, 84, 124].map((tx, idx) => (
        <g key={idx} transform={`translate(${tx} 12)`}>
          <line x1={0} y1={0} x2={0} y2={30} stroke="#7d7463" strokeWidth={2.5} />
          <polygon points="-5,30 5,30 7,128 -7,128" fill={idx % 2 === 0 ? "url(#tallowWax)" : "url(#bayberryWax)"} stroke="#2e271f" strokeWidth={2} />
        </g>
      ))}
    </g>
  );
};

const ChandleryBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; sealed?: boolean }> =
  ({ x, y, s, frame, lit = true, sealed = false }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Cold brick tallow-kettle chimney capped with snow */}
      <rect x={185} y={-410} width={78} height={240} fill="url(#brickChimney)" stroke="#120b08" strokeWidth={7} />
      {Array.from({ length: 7 }).map((_, i) => (
        <line key={i} x1={188} y1={-390 + i * 26} x2={260} y2={-390 + i * 26} stroke="#23120d" strokeWidth={3} opacity={0.7} />
      ))}
      <rect x={175} y={-424} width={98} height={20} rx={5} fill="#d2e0ee" stroke="#1e2a38" strokeWidth={4} />
      {/* Stone foundation & snow-banked stoop base */}
      <rect x={-375} y={136} width={750} height={74} fill="url(#stoneBase)" stroke="#0e141c" strokeWidth={7} />
      {/* Shuttered weathered timber storefront */}
      <rect x={-365} y={-165} width={730} height={305} fill="url(#timberSiding)" stroke="#100c09" strokeWidth={9} />
      {Array.from({ length: 13 }).map((_, i) => (
        <line key={i} x1={-360} y1={-144 + i * 23} x2={360} y2={-144 + i * 23} stroke="#1a1410" strokeWidth={3} opacity={0.72} />
      ))}
      {/* Steep snow-laden winter cornice & gable roof */}
      <polygon points="-430,-160 0,-360 430,-160" fill="#1b1815" stroke="#0d0b09" strokeWidth={9} />
      <polygon points="-442,-166 0,-376 442,-166 412,-144 0,-340 -412,-144" fill="#d0deec" opacity={0.94} />
      {/* Cornice icicles */}
      {[-340, -280, -195, -90, 20, 130, 235, 320].map((ix, j) => (
        <polygon key={j} points={`${ix - 7},-158 ${ix + 7},-158 ${ix},${-122 - (j % 3) * 14}`} fill="#cde0f2" opacity={0.84} />
      ))}
      {/* Weathered gilded fascia signboard */}
      <rect x={-248} y={-148} width={496} height={38} fill="#1f1914" stroke="#110d0a" strokeWidth={3} />
      <text x={0} y={-122} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={2.4} fill="#c4bba6" opacity={0.84}>LANTERN ROW CHANDLERY</text>
      {/* Large frosted storefront display windows on left & right */}
      <FrostedChandleryWindow x={-205} y={-12} w={215} h={152} lit={lit} frame={frame} />
      <FrostedChandleryWindow x={205} y={-12} w={215} h={152} lit={lit} frame={frame} />
      {/* Center timber shop door + exterior bolted iron notice box */}
      <g transform="translate(0 18)">
        <rect x={-56} y={-72} width={112} height={190} fill="url(#oakWood)" stroke="#120c08" strokeWidth={7} />
        <rect x={-36} y={-50} width={72} height={74} fill={lit ? "url(#warmAmberPane)" : "#1b2938"} stroke="#140d08" strokeWidth={4} opacity={lit ? 0.68 : 1} />
        <circle cx={36} cy={44} r={6} fill="url(#brassMetal)" />
        {/* Exterior bolted iron village notice box */}
        <g transform="translate(76 -16)">
          <rect x={-18} y={-24} width={36} height={48} rx={3} fill="url(#castIron)" stroke="#090c10" strokeWidth={4} />
          <rect x={-11} y={-16} width={22} height={32} fill={sealed ? "#e8dfc8" : "#2b3847"} />
          {sealed && <circle cx={0} cy={6} r={6} fill="#2f6630" />}
        </g>
        {/* Severed overhead electric wire coiled dead on iron bracket */}
        <g transform="translate(-76 -36)">
          <rect x={-8} y={-14} width={16} height={28} rx={2} fill="url(#castIron)" />
          <path d="M-2,0 Q-26,18 -14,34 Q-4,44 -20,56" fill="none" stroke="#141820" strokeWidth={5} strokeLinecap="round" />
        </g>
      </g>
      {/* Raised timber threshold & snow-banked stone stoop steps */}
      <rect x={-400} y={118} width={800} height={24} fill="url(#timberPlank)" stroke="#120b07" strokeWidth={6} />
      <rect x={-86} y={142} width={172} height={22} fill="#444e5c" stroke="#11161f" strokeWidth={4} />
      <rect x={-106} y={164} width={212} height={24} fill="#36404d" stroke="#11161f" strokeWidth={4} />
    </g>
  );

const DocumentCard: React.FC<{ x: number; y: number; s: number; rot?: number; title: string; lines: string[]; stamp: string; stampColor?: string }> =
  ({ x, y, s, rot = 0, title, lines, stamp, stampColor = "#a33327" }) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-330} y={-230} width={660} height={460} rx={10} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-166} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2} fill="#33261a">{title}</text>
      <line x1={-290} y1={-138} x2={290} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
      {lines.map((l, i) => (
        <g key={i}>
          <line x1={-290} y1={-82 + i * 62} x2={290} y2={-82 + i * 62} stroke="#b3a37f" strokeWidth={2} />
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={25} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 10 148)">
        <rect x={-265} y={108} width={550} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={10} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep41 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "CHANDLERY", fs: 21, ls: 1.2 },
    { x: 775, y: 308, r: 2, label: "CANDLES", fs: 22, ls: 1.4 },
    { x: 1145, y: 335, r: -2, label: "LEDGER", fs: 23, ls: 1.6 },
    { x: 1515, y: 308, r: 2.5, label: "FLAMES", fs: 23, ls: 1.5 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={44} letterSpacing={3.2} fill="#e8dfc8">CASE FILE - CANDLES LIGHT ALONE</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g transform="translate(0 42) scale(0.24)">
                <ChandleryBuilding x={0} y={0} s={1} frame={frame} lit={!closing} sealed={closing} />
              </g>
            )}
            {i === 1 && (
              <g>
                <ellipse cx={0} cy={12} rx={115} ry={92} fill="url(#amberGlow)" opacity={closing ? 0.08 : 0.42} />
                <rect x={-110} y={76} width={220} height={26} fill="url(#cedarBench)" />
                <WaxCandle x={-64} y={76} w={20} h={92} lit={!closing} shortWick leanDeg={-22} frame={frame} phase={0.2} />
                <WaxCandle x={-14} y={76} w={26} h={108} bayberry lit={!closing} shortWick leanDeg={-24} frame={frame} phase={1.1} />
                <WaxCandle x={38} y={76} w={18} h={88} lit={!closing} shortWick leanDeg={-22} frame={frame} phase={2.0} />
                <WaxCandle x={80} y={76} w={22} h={76} bayberry lit={!closing} shortWick leanDeg={-23} frame={frame} phase={2.8} />
              </g>
            )}
            {i === 2 && (
              <g transform="translate(0 4) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="LANTERN ROW LEDGER" lines={["1908 LIGHTING CHARTER", "JAN 1976 SEASON BLANK", "NIGHTLY WATCH OPEN"]} stamp="NEVER COUNT" />
              </g>
            )}
            {i === 3 && (
              <g>
                <rect x={-126} y={-108} width={252} height={222} fill="#101824" />
                <FrostedChandleryWindow x={0} y={8} w={218} h={168} lit={!closing} showCandles leanDeg={-28} frame={frame} />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={c.fs} letterSpacing={c.ls} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={29} letterSpacing={1.5} fill="#33261a">CLARA HALSTEAD&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">1. Never blow out the last candle</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">2. Never count the flames aloud</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">3. Never take a candle off the shelves after dark</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={29} letterSpacing={1.2} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "CHARTER RETIRED" : "NEVER COUNT THE FLAMES"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const ChandleryScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="chandlery" fogOp={0.46} moonX={1580}>
    {/* Snowed-in Lantern Row village lane & drifts */}
    <path d="M-220,855 Q580,825 1280,855 Q1720,875 2120,845 L2120,1140 L-220,1140 Z" fill="#1b2c40" opacity={0.86} />
    <path d="M90,1080 Q440,940 760,815 L920,815 Q650,945 360,1100 Z" fill="#9fb4ca" opacity={0.5} stroke="#364b63" strokeWidth={4} />
    {/* Warm amber glow spilled onto snowbank outside frosted display panes */}
    <ellipse cx={1085} cy={885} rx={375} ry={50} fill="url(#amberGlow)" opacity={0.36 * pulse(frame, 1.4)} />
    {/* Weathered wooden village lane signpost */}
    <g transform="translate(225 755)">
      <rect x={-10} y={-55} width={20} height={145} fill="url(#oakWood)" stroke="#110c08" strokeWidth={4} />
      <rect x={-82} y={-44} width={164} height={38} rx={3} fill="#2e2319" stroke="#110c08" strokeWidth={4} />
      <text x={0} y={-19} textAnchor="middle" fontFamily="Georgia,serif" fontSize={15} letterSpacing={1.4} fill="#c8bfaa">LANTERN ROW</text>
    </g>
    {/* Hero winter chandlery storefront */}
    <ChandleryBuilding x={1095} y={625} s={0.94} frame={frame} lit />
    <Lantern x={285} y={890} s={1.1} frame={frame} />
  </Base>
);

const WindowScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cadence = 0.5 + 0.5 * Math.sin(frame * 0.12);
  return (
    <Base frame={frame} dur={dur} kind="window" fogOp={0.44} moonX={1485}>
      {/* Weathered timber clapboard framing close-up multipaned display window */}
      <rect x={140} y={90} width={1640} height={740} fill="url(#timberSiding)" stroke="#0e0a07" strokeWidth={10} />
      {Array.from({ length: 12 }).map((_, i) => (
        <line key={i} x1={140} y1={145 + i * 56} x2={1780} y2={145 + i * 56} stroke="#19130e" strokeWidth={4} opacity={0.72} />
      ))}
      {/* Snow cornice & winter icicle curtain */}
      <rect x={110} y={76} width={1700} height={46} rx={8} fill="#d0deec" stroke="#1e2a38" strokeWidth={5} />
      {Array.from({ length: 18 }).map((_, i) => (
        <polygon key={i} points={`${180 + i * 92 - 12},120 ${180 + i * 92 + 12},120 ${180 + i * 92},${176 + (i % 4) * 26}`} fill="#c8ddf0" opacity={0.86} />
      ))}
      {/* Large frosted chandlery window with synchronized leaning amber flames */}
      <FrostedChandleryWindow x={960} y={485} w={920} h={470} lit intensity={1.12} showCandles leanDeg={-26} frame={frame} />
      {/* Warm amber light rippling across the snowbank below the sill */}
      <g opacity={0.48 + 0.34 * cadence} filter="url(#blur6)">
        {[835, 875, 918, 962].map((ry, i) => (
          <ellipse key={i} cx={960 + Math.sin(frame * 0.04 + i) * 14} cy={ry} rx={370 - i * 40} ry={14} fill="#ffb84d" opacity={0.76 - i * 0.12} />
        ))}
      </g>
      {/* Brass pocket watch inset at lower right showing 11:49 */}
      <g transform="translate(1650 850) rotate(-6)">
        <circle cx={0} cy={0} r={68} fill="url(#brassMetal)" stroke="#241807" strokeWidth={6} />
        <circle cx={0} cy={0} r={54} fill="url(#parchment)" stroke="#5c4928" strokeWidth={3} />
        {Array.from({ length: 12 }).map((_, i) => {
          const ang = (i * 30 * Math.PI) / 180;
          return <line key={i} x1={Math.sin(ang) * 40} y1={-Math.cos(ang) * 40} x2={Math.sin(ang) * 48} y2={-Math.cos(ang) * 48} stroke="#2b2116" strokeWidth={3} />;
        })}
        {/* Hour near 12, minute at 49 (11 minutes before midnight) */}
        <line x1={0} y1={0} x2={-6} y2={-28} stroke="#1d140c" strokeWidth={5} strokeLinecap="round" />
        <line x1={0} y1={0} x2={-25} y2={-34} stroke="#8c2b22" strokeWidth={3.5} strokeLinecap="round" />
        <circle cx={0} cy={0} r={5} fill="#1d140c" />
      </g>
      <Lantern x={245} y={885} s={1.08} frame={frame} />
    </Base>
  );
};

const CandlesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="candles" fogOp={0.34}>
    {/* Freezing chandlery front showroom & wide dusty pine floorboards */}
    <rect x={70} y={40} width={1780} height={970} fill="#15120f" stroke="#090604" strokeWidth={10} />
    <polygon points="70,985 1850,985 1480,720 440,720" fill="url(#timberPlank)" stroke="#0d0805" strokeWidth={7} />
    {Array.from({ length: 7 }).map((_, i) => (
      <line key={i} x1={260 + i * 230} y1={985} x2={520 + i * 145} y2={720} stroke="#22160d" strokeWidth={4} opacity={0.7} />
    ))}
    {/* Dark frosted storefront window backdrop */}
    <FrostedChandleryWindow x={960} y={295} w={680} h={250} lit={false} showCandles={false} frame={frame} />
    <ellipse cx={960} cy={620} rx={640} ry={255} fill="url(#amberGlow)" opacity={0.22 * pulse(frame, 2.2)} />
    {/* Stepped cedar window benches packed with unmelted candles & shortened smoking wicks */}
    <g transform="translate(960 720)">
      {/* Upper cedar bench tier */}
      <rect x={-520} y={-105} width={1040} height={30} rx={4} fill="url(#cedarBench)" stroke="#120b07" strokeWidth={6} />
      <rect x={-480} y={-75} width={28} height={195} fill="url(#oakWood)" stroke="#120b07" strokeWidth={5} />
      <rect x={452} y={-75} width={28} height={195} fill="url(#oakWood)" stroke="#120b07" strokeWidth={5} />
      {/* Lower wider cedar bench tier */}
      <rect x={-590} y={45} width={1180} height={36} rx={4} fill="url(#cedarBench)" stroke="#120b07" strokeWidth={7} />
      <rect x={-540} y={81} width={30} height={125} fill="url(#oakWood)" stroke="#120b07" strokeWidth={5} />
      <rect x={510} y={81} width={30} height={125} fill="url(#oakWood)" stroke="#120b07" strokeWidth={5} />
      {/* Back row candles — freshly snuffed, thin smoke wisps, visibly shortened wicks, zero pooled wax */}
      {[-420, -295, -170, -45, 80, 205, 330, 435].map((cx, i) => (
        <WaxCandle
          key={`b-${i}`}
          x={cx}
          y={-105}
          w={i % 3 === 0 ? 44 : 26}
          h={138 + (i % 3) * 26}
          bayberry={i % 2 === 1}
          lit={false}
          smoke
          shortWick
          frame={frame}
          phase={i * 0.7}
        />
      ))}
      {/* Front row candles — pristine wax cylinders on dry bare tin saucers */}
      {[-475, -330, -185, -40, 105, 250, 395, 505].map((cx, i) => (
        <WaxCandle
          key={`f-${i}`}
          x={cx}
          y={45}
          w={i % 2 === 0 ? 48 : 30}
          h={126 + (i % 4) * 22}
          bayberry={i % 3 === 0}
          lit={false}
          smoke
          shortWick
          frame={frame}
          phase={i * 0.9 + 1.2}
        />
      ))}
    </g>
    <Lantern x={235} y={865} s={1.08} frame={frame} />
    <Lantern x={1685} y={865} s={1.08} frame={frame} />
  </Base>
);

const ShelvesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="shelves" fogOp={0.36}>
    {/* Cold back dipping room interior */}
    <rect x={70} y={40} width={1780} height={970} fill="#120f0d" stroke="#090604" strokeWidth={10} />
    <polygon points="70,985 1850,985 1520,735 400,735" fill="url(#timberPlank)" stroke="#0d0805" strokeWidth={7} />
    {/* Rear brick kettle arch with cold white ash */}
    <g transform="translate(960 565)">
      <path d="M-210,170 L-210,-125 Q0,-230 210,-125 L210,170 Z" fill="url(#brickChimney)" stroke="#120b08" strokeWidth={8} />
      <path d="M-118,170 L-118,10 Q0,-68 118,10 L118,170 Z" fill="#141820" stroke="#0c0907" strokeWidth={6} />
      <ellipse cx={0} cy={156} rx={98} ry={22} fill="#aeb8c4" opacity={0.68} />
    </g>
    {/* Left & right floor-to-ceiling pine shelves stacked with white-dusted unsold winter candles */}
    {[110, 1460].map((sx, side) => (
      <g key={side} transform={`translate(${sx} 120)`}>
        <rect x={0} y={0} width={350} height={740} fill="#261910" stroke="#100a06" strokeWidth={7} />
        {[145, 290, 435, 580, 710].map((sy, row) => (
          <g key={row}>
            <rect x={6} y={sy} width={338} height={18} fill="url(#oakWood)" stroke="#120a06" strokeWidth={3} />
            {Array.from({ length: 8 }).map((_, c) => (
              <WaxCandle
                key={c}
                x={32 + c * 40}
                y={sy}
                w={18 + ((c + row) % 2) * 7}
                h={74 + ((c + row) % 3) * 16}
                bayberry={(c + row) % 3 === 0}
                saucer={false}
                lit={false}
                dust
                frame={frame}
                phase={c}
              />
            ))}
          </g>
        ))}
      </g>
    ))}
    {/* Overhead wooden dipping wheels draped with frozen unfinished tapers */}
    <DippingWheel x={675} y={245} s={0.95} frame={frame} phase={0.4} />
    <DippingWheel x={1245} y={245} s={0.95} frame={frame} phase={2.1} />
    {/* Three heavy cast-iron dipping vats solidified into pale cracked tallow */}
    <DippingVat x={625} y={765} s={0.86} />
    <DippingVat x={960} y={780} s={0.94} />
    <DippingVat x={1295} y={765} s={0.86} />
    <Lantern x={245} y={865} s={1.08} frame={frame} />
  </Base>
);

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.36}>
    {/* Chandlery wrapping wall & scarred oak counter */}
    <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={80} y1={115 + i * 52} x2={1840} y2={115 + i * 52} stroke="#231a13" strokeWidth={4} opacity={0.7} />
    ))}
    <rect x={120} y={625} width={1680} height={335} fill="url(#timberPlank)" stroke="#120b07" strokeWidth={8} />
    <line x1={120} y1={720} x2={1800} y2={720} stroke="#21140b" strokeWidth={4} />
    <line x1={120} y1={825} x2={1800} y2={825} stroke="#21140b" strokeWidth={4} />
    {/* Pewter multi-tube candle mold & tin snuffer behind counter */}
    <g transform="translate(310 215)">
      <rect x={-90} y={-55} width={180} height={18} rx={4} fill="url(#pewterMetal)" stroke="#161b22" strokeWidth={4} />
      <rect x={-90} y={48} width={180} height={18} rx={4} fill="url(#pewterMetal)" stroke="#161b22" strokeWidth={4} />
      {[-62, -22, 22, 62].map((mx, i) => (
        <rect key={i} x={mx - 12} y={-37} width={24} height={85} fill="url(#pewterMetal)" stroke="#161b22" strokeWidth={3} />
      ))}
    </g>
    {/* Open leather-bound Lantern Row Winter Supply Ledger & 1908 Village Lighting Charter */}
    <g transform="translate(740 505) rotate(-2)">
      <rect x={-468} y={-255} width={936} height={510} rx={12} fill="#2c241d" stroke="#120f0c" strokeWidth={8} />
      <rect x={-444} y={-235} width={440} height={470} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-235} width={440} height={470} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-235} x2={0} y2={235} stroke="#6e5e44" strokeWidth={7} />
      <text x={-222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.2} fill="#33261a">WINTER SUPPLY LEDGER</text>
      <text x={222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={1.1} fill="#46566e">1908 LIGHTING CHARTER</text>
      {["JAN 1968 - SEASON CLOSED", "JAN 1975 - SEASON CLOSED", "JAN 19, 1976 - J. HALSTEAD", "CLOSING LINE: BLANK", "CHARTER NEVER RETIRED"].map((l, i) => (
        <g key={i}>
          <line x1={-412} y1={-120 + i * 65} x2={-36} y2={-120 + i * 65} stroke="#b3a37f" strokeWidth={2} />
          <text x={-404} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={20} fill={i >= 2 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["VILLAGE WINTER SEASON: OPEN", "WINDOW CANDLES: SELF-LIT", "WAX POOLING: NONE RECORDED", "NIGHTLY WATCH: UNRETIRED", "KEEPER SIGN-OFF: _________"].map((l, i) => (
        <g key={i}>
          <line x1={36} y1={-120 + i * 65} x2={412} y2={-120 + i * 65} stroke="#b3a894" strokeWidth={2} />
          <text x={44} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={19} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Rolled Alderbrook County village plat on right counter */}
    <g transform="translate(1485 520) rotate(6)">
      <rect x={-195} y={-150} width={390} height={300} rx={8} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-100} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.4} fill="#33261a">ALDERBROOK CO. PLAT</text>
      <path d="M-145,35 L155,35 M-35,-55 L-35,105 M70,-55 L70,105" stroke="#45566b" strokeWidth={5} opacity={0.55} />
      <circle cx={-35} cy={35} r={10} fill="#a33327" />
      <text x={0} y={84} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} fill="#8c2b22">LANTERN ROW (ACTIVE)</text>
    </g>
    <Lantern x={275} y={830} s={1.08} frame={frame} />
  </Base>
);

const RulesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 4.1);
  return (
    <Base frame={frame} dur={dur} kind="rules" fogOp={0.34}>
      {/* Oak counter bathed in warm storm-lantern glow */}
      <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
      <rect x={110} y={130} width={1700} height={830} fill="url(#timberPlank)" stroke="#110a06" strokeWidth={8} />
      <ellipse cx={960} cy={490} rx={680} ry={340} fill="url(#amberGlow)" opacity={0.34 * glow} />
      {/* Left: Flyleaf margin notes by Clara Halstead */}
      <g transform="translate(520 515) rotate(-4)">
        <rect x={-295} y={-270} width={590} height={540} rx={10} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={6} />
        <text x={0} y={-206} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={1.4} fill="#33261a">FLYLEAF NOTES — C. HALSTEAD</text>
        <line x1={-255} y1={-178} x2={255} y2={-178} stroke="#8a7a5c" strokeWidth={3} />
        {[
          "Jan 1976 — Season left unsigned.",
          "1908 charter keeps the watch open.",
          "Snuffing the last flame binds breath.",
          "Counting aloud tallies your voice.",
          "Taking a taper makes you debtor.",
          "Refuse the call. Do not obey.",
        ].map((line, i) => (
          <g key={i}>
            <line x1={-255} y1={-108 + i * 62} x2={255} y2={-108 + i * 62} stroke="#b3a37f" strokeWidth={2} />
            <text x={-248} y={-120 + i * 62} fontFamily="Georgia,serif" fontSize={21} fill={i >= 4 ? "#8c2b22" : "#3a352c"}>{line}</text>
          </g>
        ))}
      </g>
      {/* Right: Handwritten Three Chandlery Rules card weighted by tarnished brass candle snuffer */}
      <g transform="translate(1285 505) rotate(2.5)">
        <rect x={-370} y={-265} width={740} height={530} rx={10} fill="url(#paper)" stroke="#4f402a" strokeWidth={6} />
        <text x={0} y={-188} textAnchor="middle" fontFamily="Georgia,serif" fontSize={34} letterSpacing={2} fill="#33261a">THREE CHANDLERY RULES</text>
        <line x1={-325} y1={-156} x2={325} y2={-156} stroke="#8a7a5c" strokeWidth={3} />
        <text x={-322} y={-82} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">1. Never blow out the last candle</text>
        <text x={-322} y={-2} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">2. Never count the flames aloud</text>
        <text x={-322} y={78} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">3. Never take a candle off the shelves after dark</text>
        <text x={0} y={185} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={1.4} fill="#8c2b22">— CLARA HALSTEAD, KEEPER</text>
        {/* Tarnished brass cone candle snuffer weighting top-right corner */}
        <g transform="translate(245 -202) rotate(18)">
          <line x1={-110} y1={0} x2={10} y2={0} stroke="url(#brassMetal)" strokeWidth={10} strokeLinecap="round" />
          <circle cx={-112} cy={0} r={11} fill="none" stroke="url(#brassMetal)" strokeWidth={5} />
          <polygon points="8,-4 46,-26 46,24 8,4" fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
          <ellipse cx={46} cy={-1} rx={8} ry={24} fill="#6e4d18" stroke="#241807" strokeWidth={3} />
        </g>
      </g>
      <Lantern x={255} y={845} s={1.08} frame={frame} />
    </Base>
  );
};

const FlamesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const flare = flicker(frame, 5.2);
  return (
    <Base frame={frame} dur={dur} kind="flames" fogOp={0.4}>
      {/* Dramatic dark showroom & back rack interior bathed in leaning amber candle fire */}
      <rect x={70} y={40} width={1780} height={970} fill="#100d0b" stroke="#090604" strokeWidth={10} />
      <polygon points="70,985 1850,985 1540,730 380,730" fill="url(#timberPlank)" stroke="#0d0805" strokeWidth={7} />
      {/* Left-side frosted street window toward which every single flame leans */}
      <FrostedChandleryWindow x={250} y={395} w={250} h={430} lit intensity={1.15} showCandles={false} frame={frame} />
      {/* Sweeping amber radiance pouring across the freezing room */}
      <ellipse cx={860} cy={465} rx={780} ry={340} fill="url(#amberGlow)" opacity={0.48 * flare} />
      {/* Back pine shelf of burning candles all leaning sharply left toward Lantern Row */}
      <rect x={440} y={370} width={1320} height={24} fill="url(#oakWood)" stroke="#110a06" strokeWidth={5} />
      {Array.from({ length: 12 }).map((_, i) => (
        <WaxCandle
          key={`top-${i}`}
          x={500 + i * 108}
          y={370}
          w={i % 3 === 0 ? 34 : 22}
          h={106 + (i % 3) * 18}
          bayberry={i % 2 === 0}
          saucer={false}
          lit
          shortWick
          leanDeg={-30}
          frame={frame}
          phase={i * 0.55}
        />
      ))}
      {/* Mid stepped cedar bench packed with tall amber leaning flames */}
      <rect x={390} y={625} width={1410} height={32} fill="url(#cedarBench)" stroke="#110a06" strokeWidth={6} />
      {Array.from({ length: 11 }).map((_, i) => (
        <WaxCandle
          key={`mid-${i}`}
          x={465 + i * 124}
          y={625}
          w={i % 2 === 0 ? 42 : 28}
          h={138 + (i % 4) * 20}
          bayberry={i % 3 === 1}
          lit
          shortWick
          leanDeg={-32}
          frame={frame}
          phase={i * 0.65 + 1.4}
        />
      ))}
      {/* Foreground window bench with bold sharp-focus candles leaning left */}
      <rect x={280} y={865} width={1520} height={38} fill="url(#cedarBench)" stroke="#110a06" strokeWidth={7} />
      {Array.from({ length: 8 }).map((_, i) => (
        <WaxCandle
          key={`fg-${i}`}
          x={410 + i * 185}
          y={865}
          w={i % 2 === 0 ? 52 : 36}
          h={148 + (i % 3) * 24}
          bayberry={i % 2 === 1}
          lit
          shortWick
          leanDeg={-34}
          frame={frame}
          phase={i * 0.8 + 2.5}
        />
      ))}
      <Lantern x={225} y={875} s={1.08} frame={frame} />
    </Base>
  );
};

const CountingScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.3);
  const pulseRing = (frame % 44) / 44;
  return (
    <Base frame={frame} dur={dur} kind="counting" fogOp={0.4}>
      {/* Exterior timber siding of Lantern Row Winter Chandlery at midnight */}
      <rect x={70} y={40} width={1780} height={970} fill="url(#timberSiding)" stroke="#0e0a07" strokeWidth={10} />
      {Array.from({ length: 15 }).map((_, i) => (
        <line key={i} x1={70} y1={95 + i * 58} x2={1850} y2={95 + i * 58} stroke="#19130e" strokeWidth={4} opacity={0.72} />
      ))}
      {/* Left-center flaring frosted chandlery window with leaning candle flames & radiant pulse rings */}
      <g transform="translate(595 450)">
        <ellipse cx={0} cy={0} rx={425} ry={345} fill="url(#amberGlow)" opacity={0.68 * glow} />
        <FrostedChandleryWindow x={0} y={0} w={560} h={490} lit intensity={1.22} showCandles leanDeg={-28} frame={frame} />
        <ellipse cx={0} cy={12} rx={95 + pulseRing * 195} ry={65 + pulseRing * 135} fill="none" stroke="#ffe7b0" strokeWidth={4} opacity={(1 - pulseRing) * 0.68} />
      </g>
      {/* Right-center exterior bolted iron village notice box with embossed Charter Retirement Order */}
      <g transform="translate(1355 485)">
        <rect x={-320} y={-280} width={640} height={560} rx={12} fill="url(#castIron)" stroke="#090c11" strokeWidth={10} />
        <text x={0} y={-228} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={2.6} fill="#c9d5e2">VILLAGE NOTICE BOX</text>
        <g transform="translate(0 18)">
          <rect x={-278} y={-215} width={556} height={425} rx={6} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
          <text x={0} y={-162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={1.3} fill="#2b2116">CHARTER RETIREMENT ORDER</text>
          <line x1={-245} y1={-138} x2={245} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
          <text x={-236} y={-90} fontFamily="Georgia,serif" fontSize={20} fill="#2d334c">SITE: LANTERN ROW CHANDLERY</text>
          <text x={-236} y={-40} fontFamily="Georgia,serif" fontSize={20} fill="#2d334c">1908 LIGHTING CHARTER: VACATED</text>
          <text x={-236} y={10} fontFamily="Georgia,serif" fontSize={20} fill="#2d334c">CLASS: HERITAGE CRAFT ARCHIVE</text>
          <text x={-236} y={60} fontFamily="Georgia,serif" fontSize={20} fill="#2f6630">1976 WINTER SEASON CLOSED</text>
          <g transform="rotate(-5 -15 135)">
            <rect x={-215} y={100} width={400} height={68} fill="none" stroke="#2f6630" strokeWidth={6} />
            <text x={-15} y={144} textAnchor="middle" fontFamily="Georgia,serif" fontSize={25} letterSpacing={1.4} fill="#2f6630">CHARTER RETIRED</text>
          </g>
        </g>
        <rect x={286} y={-30} width={44} height={74} rx={6} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
      </g>
      {/* Snowy porch rail foreground with Samuel Kendrick's leather survey satchel & brass county embosser */}
      <rect x={70} y={845} width={1780} height={165} fill="url(#timberPlank)" stroke="#120b07" strokeWidth={8} />
      <g transform="translate(1590 825) rotate(-4)">
        <rect x={-135} y={-42} width={270} height={95} rx={12} fill="url(#leatherFolio)" stroke="#140a05" strokeWidth={6} />
        <ellipse cx={-75} cy={-44} rx={36} ry={16} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={4} />
        <rect x={-89} y={-96} width={28} height={54} rx={8} fill="#362216" stroke="#120b07" strokeWidth={4} />
      </g>
      <Lantern x={235} y={865} s={1.04} frame={frame} />
    </Base>
  );
};

const CharterScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="charter" dawn fogOp={0.28}>
    {/* Quiet snow-lined Lantern Row at pale winter dawn */}
    <path d="M-220,835 Q540,795 1120,840 Q1580,875 2120,820 L2120,1140 L-220,1140 Z" fill="#6f8399" opacity={0.86} />
    {/* Quiet unlit, dark winter chandlery at dawn with sealed village notice box */}
    <ChandleryBuilding x={495} y={655} s={0.64} frame={frame} lit={false} sealed />
    {/* Dawn inspection inset showing cold unlit tapers & motionless frozen dipping vat */}
    <g transform="translate(970 775) rotate(-3)">
      <rect x={-188} y={-112} width={376} height={224} rx={10} fill="#1b2430" stroke="#475569" strokeWidth={6} />
      <WaxCandle x={-122} y={48} w={20} h={72} lit={false} shortWick dust frame={frame} />
      <WaxCandle x={-76} y={48} w={24} h={84} bayberry lit={false} shortWick dust frame={frame} />
      <DippingVat x={74} y={24} s={0.42} />
      <text x={0} y={-68} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} letterSpacing={1.1} fill="#cbd5e1">COLD WICKS &amp; FROZEN VATS</text>
      <text x={0} y={92} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} letterSpacing={1.1} fill="#94a3b8">DARK WINDOWS AT DAWN</text>
      <g transform="translate(152 -88)">
        <circle cx={0} cy={0} r={34} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5d7b0" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Alderbrook County Register Reclassification Certificate */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="ALDERBROOK COUNTY REGISTER"
      lines={["LANTERN ROW CHANDLERY PARCEL", "RECLASSIFIED: CRAFT ARCHIVE", "1908 LIGHTING CHARTER VACATED"]}
      stamp="CHARTER RETIRED"
      stampColor="#2f6630"
    />
    <Lantern x={245} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "chandlery": return <ChandleryScene frame={frame} dur={dur} />;
      case "window": return <WindowScene frame={frame} dur={dur} />;
      case "candles": return <CandlesScene frame={frame} dur={dur} />;
      case "shelves": return <ShelvesScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "rules": return <RulesScene frame={frame} dur={dur} />;
      case "flames": return <FlamesScene frame={frame} dur={dur} />;
      case "counting": return <CountingScene frame={frame} dur={dur} />;
      case "charter": return <CharterScene frame={frame} dur={dur} />;
      default: return <ChandleryScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-chandlery.webp")} style={{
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
