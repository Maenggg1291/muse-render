import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep40 — The Winter Schoolhouse on Briar Hill Where the Slates Write by Themselves.
// Night File 2.5D layered parallax fog/forest + one-room clapboard hill schoolhouse in Ashby County.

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
  schoolhouse: [-24, 22, 12, -12, 1.01, 1.1],
  window: [26, -24, -10, 12, 1.01, 1.095],
  slates: [-20, 22, -12, 10, 1.02, 1.11],
  classroom: [22, -22, 10, -10, 1.01, 1.095],
  ledger: [-18, 18, -8, 10, 1.01, 1.085],
  rules: [18, -18, 12, -10, 1.01, 1.09],
  lessons: [-22, 22, 18, -16, 1.02, 1.11],
  recitation: [16, -18, -14, 14, 1.02, 1.11],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.schoolhouse;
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
    <linearGradient id="clapboardWall" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#5a6573" /><stop offset="50%" stopColor="#7a8592" /><stop offset="100%" stopColor="#434d5a" />
    </linearGradient>
    <linearGradient id="clapboardNight" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#353e4a" /><stop offset="50%" stopColor="#4d5866" /><stop offset="100%" stopColor="#262e38" />
    </linearGradient>
    <linearGradient id="oakTimber" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#342316" /><stop offset="50%" stopColor="#5c3f26" /><stop offset="100%" stopColor="#24170e" />
    </linearGradient>
    <linearGradient id="deskOak" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#6c4b2e" /><stop offset="52%" stopColor="#4c331d" /><stop offset="100%" stopColor="#291a0e" />
    </linearGradient>
    <linearGradient id="pineFloor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4d3623" /><stop offset="52%" stopColor="#332316" /><stop offset="100%" stopColor="#19110a" />
    </linearGradient>
    <linearGradient id="slateStone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#333c47" /><stop offset="52%" stopColor="#222a33" /><stop offset="100%" stopColor="#141a21" />
    </linearGradient>
    <linearGradient id="brickChimney" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#4a2820" /><stop offset="50%" stopColor="#66382d" /><stop offset="100%" stopColor="#331a14" />
    </linearGradient>
    <linearGradient id="graniteStone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#454f5c" /><stop offset="50%" stopColor="#2e3742" /><stop offset="100%" stopColor="#1a212b" />
    </linearGradient>
    <linearGradient id="warmAmberPane" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffd796" stopOpacity="0.9" /><stop offset="55%" stopColor="#ffb84d" stopOpacity="0.72" /><stop offset="100%" stopColor="#9c5c20" stopOpacity="0.78" />
    </linearGradient>
    <linearGradient id="frostedPane" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#273a4f" /><stop offset="55%" stopColor="#192838" /><stop offset="100%" stopColor="#101a26" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f0cb75" /><stop offset="48%" stopColor="#c4933b" /><stop offset="100%" stopColor="#6e4d18" />
    </linearGradient>
    <linearGradient id="copperMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#df9166" /><stop offset="50%" stopColor="#a85c38" /><stop offset="100%" stopColor="#592e1b" />
    </linearGradient>
    <linearGradient id="ironMetal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1b212a" /><stop offset="48%" stopColor="#3c4654" /><stop offset="100%" stopColor="#141920" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 40, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(104);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 140 }) => {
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
  const rnd = mulberry32(202740);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={64} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={119} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep40 Briar Hill Winter Schoolhouse Components ----------

const FrostedWindow: React.FC<{ x: number; y: number; w?: number; h?: number; lit?: boolean; intensity?: number; icicles?: boolean; frame: number }> =
  ({ x, y, w = 112, h = 166, lit = true, intensity = 1, icicles = false, frame }) => {
    const breath = (0.76 + 0.24 * Math.sin(frame * 0.06 + x * 0.01)) * flicker(frame, x * 0.02) * intensity;
    return (
      <g transform={`translate(${x} ${y})`}>
        {lit && <ellipse cx={0} cy={0} rx={w * 1.45} ry={h * 1.15} fill="url(#amberGlow)" opacity={0.56 * breath} />}
        {/* Outer wooden window trim */}
        <rect x={-w / 2 - 8} y={-h / 2 - 8} width={w + 16} height={h + 16} rx={3} fill="#252c36" stroke="#0d1117" strokeWidth={5} />
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={lit ? "url(#warmAmberPane)" : "url(#frostedPane)"} opacity={lit ? 0.94 * breath : 0.96} />
        {/* Frosted glass corners & feathery rime */}
        <path d={`M${-w / 2},${-h / 2} L${-w / 2 + w * 0.34},${-h / 2} Q${-w / 2 + w * 0.14},${-h / 2 + h * 0.12} ${-w / 2},${-h / 2 + h * 0.28} Z`} fill="#dbe8f5" opacity={0.58} />
        <path d={`M${w / 2},${-h / 2} L${w / 2 - w * 0.32},${-h / 2} Q${w / 2 - w * 0.12},${-h / 2 + h * 0.12} ${w / 2},${-h / 2 + h * 0.25} Z`} fill="#dbe8f5" opacity={0.52} />
        <path d={`M${-w / 2},${h / 2} L${w / 2},${h / 2} L${w / 2},${h / 2 - h * 0.18} Q0,${h / 2 - h * 0.06} ${-w / 2},${h / 2 - h * 0.18} Z`} fill="#d5e4f2" opacity={0.6} />
        {/* Six-pane wooden schoolhouse mullions */}
        <line x1={0} y1={-h / 2} x2={0} y2={h / 2} stroke="#1d222a" strokeWidth={6} />
        <line x1={-w / 2} y1={-h / 6} x2={w / 2} y2={-h / 6} stroke="#1d222a" strokeWidth={6} />
        <line x1={-w / 2} y1={h / 6} x2={w / 2} y2={h / 6} stroke="#1d222a" strokeWidth={6} />
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="none" stroke="#14181f" strokeWidth={5} />
        {/* Optional hanging winter icicles */}
        {icicles && (
          <g fill="#c9dff2" opacity={0.86}>
            {[-w * 0.38, -w * 0.16, w * 0.08, w * 0.32].map((ix, j) => (
              <polygon key={j} points={`${ix - 6},${-h / 2 - 4} ${ix + 6},${-h / 2 - 4} ${ix},${-h / 2 + 24 + (j % 2) * 16}`} />
            ))}
          </g>
        )}
        {/* Snow-packed sill */}
        <rect x={-w / 2 - 12} y={h / 2} width={w + 24} height={15} rx={3} fill="#d2e0ee" stroke="#18202b" strokeWidth={3} />
      </g>
    );
  };

const PupilSlate: React.FC<{ x: number; y: number; s?: number; rot?: number; written?: boolean; animated?: boolean; frame: number; phase?: number }> =
  ({ x, y, s = 1, rot = 0, written = true, animated = false, frame, phase = 0 }) => {
    const prog = animated ? clamp01(((frame + phase * 18) % 150) / 115) : 1;
    const dustLift = animated ? ((frame * 0.8 + phase * 23) % 42) : 0;
    const line1 = "When the north wind closes";
    const line2 = "the hill road, the children";
    const line3 = "wait until the ____";
    const c1 = animated ? Math.max(2, Math.floor(line1.length * clamp01(prog * 2.4))) : line1.length;
    const c2 = animated ? Math.floor(line2.length * clamp01((prog - 0.34) * 2.5)) : line2.length;
    const c3 = animated ? Math.floor(line3.length * clamp01((prog - 0.68) * 3.1)) : line3.length;
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
        {/* Bevelled oak slate frame */}
        <rect x={-165} y={-112} width={330} height={224} rx={8} fill="url(#deskOak)" stroke="#140d07" strokeWidth={7} />
        {/* Corner binding stitches */}
        {[[-150, -96], [150, -96], [-150, 96], [150, 96]].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={5} fill="#8c3b2b" stroke="#1c110b" strokeWidth={2} />
        ))}
        {/* Dark grey stone writing surface */}
        <rect x={-144} y={-90} width={288} height={180} rx={3} fill="url(#slateStone)" stroke="#10151b" strokeWidth={4} />
        {/* Faint ruled chalk guidelines */}
        <line x1={-130} y1={-32} x2={130} y2={-32} stroke="#44505e" strokeWidth={1.5} opacity={0.45} />
        <line x1={-130} y1={14} x2={130} y2={14} stroke="#44505e" strokeWidth={1.5} opacity={0.45} />
        <line x1={-130} y1={60} x2={130} y2={60} stroke="#44505e" strokeWidth={1.5} opacity={0.45} />
        {written && (
          <g>
            {/* Careful childish chalk lettering stopping one word short */}
            <text x={-124} y={-40} fontFamily="Georgia,serif" fontStyle="italic" fontSize={19} fill="#e6edf5" opacity={0.92}>
              {line1.slice(0, c1)}
            </text>
            {c2 > 0 && (
              <text x={-124} y={6} fontFamily="Georgia,serif" fontStyle="italic" fontSize={19} fill="#e6edf5" opacity={0.9}>
                {line2.slice(0, c2)}
              </text>
            )}
            {c3 > 0 && (
              <text x={-124} y={52} fontFamily="Georgia,serif" fontStyle="italic" fontSize={19} fill="#ffd996" opacity={0.95}>
                {line3.slice(0, c3)}
              </text>
            )}
            {/* Fresh white chalk dust along lower frame ledge */}
            <ellipse cx={-48} cy={92} rx={42} ry={4} fill="#eef3fa" opacity={0.55} />
            <ellipse cx={64} cy={93} rx={36} ry={3.5} fill="#eef3fa" opacity={0.48} />
          </g>
        )}
        {animated && (
          <g>
            {/* Rising chalk-dust particles while self-writing */}
            {[-60, -12, 34, 78].map((dx, i) => (
              <circle
                key={i}
                cx={dx + Math.sin(frame * 0.08 + i) * 8}
                cy={46 - ((dustLift + i * 11) % 42)}
                r={2.2 + (i % 2)}
                fill="#f5f8fc"
                opacity={0.75 * (1 - ((dustLift + i * 11) % 42) / 44)}
              />
            ))}
          </g>
        )}
      </g>
    );
  };

const PotbellyStove: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {/* Iron stovepipe rising toward brick flue */}
    <rect x={-22} y={-340} width={44} height={240} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={5} />
    <rect x={-28} y={-230} width={56} height={12} rx={3} fill="#2c3440" stroke="#090c10" strokeWidth={3} />
    {/* Stove crown & iron body */}
    <ellipse cx={0} cy={-95} rx={62} ry={18} fill="#2a313b" stroke="#090c10" strokeWidth={5} />
    <path d="M-54,-92 C-86,-38 -88,36 -54,96 L54,96 C88,36 86,-38 54,-92 Z" fill="url(#ironMetal)" stroke="#090c10" strokeWidth={6} />
    {/* Cold rusted firebox door (no ember glow) */}
    <rect x={-32} y={-44} width={64} height={68} rx={6} fill="#1d2229" stroke="#3c2920" strokeWidth={4} />
    <circle cx={20} cy={-10} r={5} fill="#4d382c" />
    {/* Iron vent grille & cold ash pan */}
    <line x1={-20} y1={42} x2={20} y2={42} stroke="#0a0d12" strokeWidth={5} />
    <line x1={-20} y1={54} x2={20} y2={54} stroke="#0a0d12" strokeWidth={5} />
    <rect x={-72} y={96} width={144} height={20} rx={4} fill="#252c36" stroke="#090c10" strokeWidth={5} />
    {/* Curved iron legs */}
    <path d="M-58,116 L-72,158 M58,116 L72,158 M0,116 L0,158" stroke="#181d24" strokeWidth={12} strokeLinecap="round" />
  </g>
);

const SchoolhouseBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; sealed?: boolean }> =
  ({ x, y, s, frame, lit = true, sealed = false }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Granite ridge foundation */}
      <rect x={-385} y={136} width={770} height={74} fill="url(#graniteStone)" stroke="#0d131b" strokeWidth={7} />
      {[-310, -180, -50, 80, 210, 320].map((gx, i) => (
        <line key={i} x1={gx} y1={136} x2={gx} y2={210} stroke="#141b24" strokeWidth={4} />
      ))}
      {/* Rear brick stove chimney (no bell tower or belfry) */}
      <g transform="translate(225 -325)">
        <rect x={-32} y={-40} width={64} height={155} fill="url(#brickChimney)" stroke="#140c09" strokeWidth={6} />
        <rect x={-38} y={-48} width={76} height={14} rx={2} fill="#3a211b" stroke="#140c09" strokeWidth={4} />
        <rect x={-36} y={-54} width={72} height={8} rx={3} fill="#d6e3f0" opacity={0.92} />
      </g>
      {/* Main weathered clapboard one-room schoolhouse body */}
      <rect x={-370} y={-165} width={740} height={304} fill="url(#clapboardNight)" stroke="#10151c" strokeWidth={8} />
      {Array.from({ length: 13 }).map((_, i) => (
        <line key={i} x1={-366} y1={-144 + i * 23} x2={366} y2={-144 + i * 23} stroke="#202731" strokeWidth={2.5} opacity={0.75} />
      ))}
      {/* Steep snow-laden gable roof */}
      <polygon points="-438,-160 0,-362 438,-160" fill="#18202b" stroke="#0c1016" strokeWidth={8} />
      <polygon points="-450,-166 0,-378 450,-166 418,-144 0,-340 -418,-144" fill="#d3e1ef" opacity={0.95} />
      {/* Small louvered timber gable vent */}
      <g transform="translate(0 -266)">
        <rect x={-32} y={-34} width={64} height={68} rx={4} fill="#252d38" stroke="#10151c" strokeWidth={5} />
        {[-16, 0, 16].map((ly, j) => (
          <line key={j} x1={-22} y1={ly} x2={22} y2={ly} stroke={lit ? "#ffb84d" : "#0e1217"} strokeWidth={4} opacity={lit ? 0.45 : 0.85} />
        ))}
      </g>
      {/* Severed overhead wire coiled dead on iron bracket at left eave */}
      <g transform="translate(-378 -142)">
        <rect x={-16} y={-8} width={22} height={16} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={3} />
        <path d="M-14,4 C-38,18 -44,48 -26,64 C-10,76 -34,98 -18,118" fill="none" stroke="#171d26" strokeWidth={4.5} strokeLinecap="round" />
      </g>
      {/* Faded painted wooden district board */}
      <rect x={-215} y={-148} width={430} height={36} fill="#222a34" stroke="#10141b" strokeWidth={3} />
      <text x={0} y={-123} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={2.8} fill="#d2d8de" opacity={0.84}>BRIAR HILL SCHOOLHOUSE</text>
      {/* Tall frosted classroom windows */}
      <FrostedWindow x={-236} y={-16} w={106} h={154} lit={lit} icicles frame={frame} />
      <FrostedWindow x={72} y={-16} w={106} h={154} lit={lit} icicles frame={frame} />
      <FrostedWindow x={242} y={-16} w={106} h={154} lit={lit} icicles frame={frame} />
      {/* Panelled wooden schoolhouse door + bolted exterior iron county notice case */}
      <g transform="translate(-88 20)">
        <rect x={-52} y={-70} width={104} height={188} fill="url(#oakTimber)" stroke="#120c08" strokeWidth={7} />
        <rect x={-36} y={-50} width={72} height={58} fill="none" stroke="#1e140d" strokeWidth={4} />
        <rect x={-36} y={22} width={72} height={74} fill="none" stroke="#1e140d" strokeWidth={4} />
        <circle cx={34} cy={14} r={6} fill="url(#brassMetal)" stroke="#1c1409" strokeWidth={2} />
        {/* Exterior iron county notice box */}
        <g transform="translate(70 -16)">
          <rect x={-18} y={-24} width={36} height={48} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
          <rect x={-11} y={-16} width={22} height={32} fill={sealed ? "#e8dfc8" : "#2b3847"} />
          {sealed && <circle cx={0} cy={6} r={6} fill="#2f6630" />}
        </g>
      </g>
      {/* Snowy porch deck & granite steps */}
      <rect x={-410} y={118} width={820} height={24} fill="url(#pineFloor)" stroke="#120b07" strokeWidth={6} />
      <rect x={-158} y={142} width={140} height={20} fill="url(#graniteStone)" stroke="#10151c" strokeWidth={4} />
      <rect x={-174} y={162} width={172} height={22} fill="url(#graniteStone)" stroke="#10151c" strokeWidth={4} />
      <ellipse cx={-270} cy={195} rx={115} ry={22} fill="#cfe0f0" opacity={0.8} />
      <ellipse cx={255} cy={198} rx={135} ry={24} fill="#cfe0f0" opacity={0.78} />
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
        <text x={10} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1.1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep40 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "SCHOOLHOUSE", fs: 21, ls: 1.1 },
    { x: 775, y: 308, r: 2, label: "SLATES", fs: 24, ls: 2.0 },
    { x: 1145, y: 335, r: -2, label: "LEDGER", fs: 24, ls: 1.8 },
    { x: 1515, y: 308, r: 2.5, label: "LESSONS", fs: 23, ls: 1.7 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={46} letterSpacing={3.5} fill="#e8dfc8">CASE FILE - SLATES WRITE ALONE</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g transform="translate(0 40) scale(0.24)">
                <SchoolhouseBuilding x={0} y={0} s={1} frame={frame} lit={!closing} sealed={closing} />
              </g>
            )}
            {i === 1 && (
              <g>
                <ellipse cx={0} cy={10} rx={110} ry={90} fill="url(#amberGlow)" opacity={0.34} />
                <PupilSlate x={-14} y={-8} s={0.52} rot={-6} written={!closing} frame={frame} />
                <PupilSlate x={16} y={24} s={0.52} rot={4} written={!closing} frame={frame} />
              </g>
            )}
            {i === 2 && (
              <g transform="translate(0 4) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="BRIAR HILL REGISTER" lines={["1912 DISTRICT CHARTER", "JAN 14 1964 UNCLOSED", "TERM STILL OPEN"]} stamp="DO NOT FINISH" />
              </g>
            )}
            {i === 3 && (
              <g>
                <rect x={-110} y={-86} width={220} height={138} rx={4} fill="url(#slateStone)" stroke="#4c331d" strokeWidth={6} />
                <ellipse cx={0} cy={-16} rx={95} ry={66} fill="url(#amberGlow)" opacity={0.35 * pulse(frame, 1.5)} />
                <text x={0} y={-30} textAnchor="middle" fontFamily="Georgia,serif" fontStyle="italic" fontSize={16} fill="#e6edf5">the children wait</text>
                <text x={0} y={0} textAnchor="middle" fontFamily="Georgia,serif" fontStyle="italic" fontSize={16} fill="#ffd996">until the ____</text>
                <Lantern x={0} y={76} s={0.44} frame={frame} />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={c.fs} letterSpacing={c.ls} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={28} letterSpacing={1.5} fill="#33261a">RUTH WHITFIELD&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">1. Never finish the lesson aloud</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">2. Never sit at a pupil desk after dark</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">3. Never erase a slate written in the dark</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={29} letterSpacing={1.2} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "TERM RETIRED" : "DO NOT FINISH THE LESSON"}
        </text>
      </g>
      {/* Closing anthology detail: solitary stub of white classroom chalk resting beside the lantern */}
      {closing && (
        <g transform="translate(348 908) rotate(-14)">
          <rect x={-34} y={-8} width={68} height={16} rx={5} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={2.5} />
          <ellipse cx={-30} cy={12} rx={26} ry={5} fill="#e2e8f0" opacity={0.48} />
        </g>
      )}
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const SchoolhouseScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="schoolhouse" fogOp={0.46} moonX={1580}>
    {/* Elevated Briar Hill snowy ridge contour */}
    <path d="M-240,865 Q380,785 960,740 Q1520,700 2140,795 L2140,1140 L-240,1140 Z" fill="#89a0b8" opacity={0.88} />
    <path d="M520,765 Q1090,715 1680,768 Q1380,835 840,835 Z" fill="#c7d8e8" opacity={0.55} />
    {/* Warm amber glow spilling onto snow below the tall schoolhouse windows */}
    <ellipse cx={1160} cy={815} rx={360} ry={48} fill="url(#amberGlow)" opacity={0.34 * pulse(frame, 1.4)} />
    {/* Untouched snow-packed footpath curving up Briar Hill */}
    <path d="M90,1095 Q420,955 740,810 L890,810 Q610,960 320,1105 Z" fill="#7c93ac" opacity={0.45} stroke="#364b63" strokeWidth={4} />
    {/* Weathered ridge signpost */}
    <g transform="translate(220 760)">
      <rect x={-10} y={-55} width={20} height={140} fill="url(#oakTimber)" stroke="#110c08" strokeWidth={4} />
      <rect x={-74} y={-42} width={148} height={36} rx={3} fill="#252c36" stroke="#0d1117" strokeWidth={4} />
      <text x={0} y={-18} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} letterSpacing={1.8} fill="#d2dae3">BRIAR HILL</text>
    </g>
    {/* Hero one-room clapboard schoolhouse */}
    <SchoolhouseBuilding x={1105} y={605} s={0.95} frame={frame} lit />
    <Lantern x={285} y={890} s={1.1} frame={frame} />
  </Base>
);

const WindowScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cadence = 0.5 + 0.5 * Math.sin(frame * 0.09);
  const ripple = (frame % 54) / 54;
  return (
    <Base frame={frame} dur={dur} kind="window" fogOp={0.46} moonX={1485}>
      {/* Clapboard schoolhouse east exterior wall occupying left and center */}
      <g transform="translate(760 515)">
        <rect x={-690} y={-440} width={1180} height={860} fill="url(#clapboardNight)" stroke="#0f141c" strokeWidth={9} />
        {Array.from({ length: 18 }).map((_, i) => (
          <line key={i} x1={-686} y1={-400 + i * 46} x2={486} y2={-400 + i * 46} stroke="#1d242e" strokeWidth={3.5} opacity={0.78} />
        ))}
        {/* Roof cornice + heavy curtain of winter icicles */}
        <rect x={-720} y={-458} width={1250} height={38} fill="#1b222c" stroke="#0b0f14" strokeWidth={6} />
        <rect x={-720} y={-468} width={1250} height={18} rx={4} fill="#d6e4f2" opacity={0.94} />
        {Array.from({ length: 16 }).map((_, i) => (
          <polygon key={i} points={`${-640 + i * 74},-420 ${-622 + i * 74},-420 ${-631 + i * 74},${-360 + (i % 3) * 28}`} fill="#c9e0f5" opacity={0.84} />
        ))}
        {/* Ice-fused wooden shutter with rusted iron hinges */}
        <g transform="translate(-310 10)">
          <rect x={-82} y={-235} width={164} height={470} fill="#252f3a" stroke="#0d1117" strokeWidth={7} />
          {Array.from({ length: 10 }).map((_, j) => (
            <line key={j} x1={-64} y1={-195 + j * 42} x2={64} y2={-195 + j * 42} stroke="#141a22" strokeWidth={6} />
          ))}
          {/* Rusted iron strap hinges encased in frost */}
          <rect x={34} y={-155} width={64} height={18} rx={3} fill="#4a3022" stroke="#140d09" strokeWidth={3} />
          <rect x={34} y={135} width={64} height={18} rx={3} fill="#4a3022" stroke="#140d09" strokeWidth={3} />
          <ellipse cx={64} cy={-146} rx={36} ry={16} fill="#cfe3f5" opacity={0.62} />
          <ellipse cx={64} cy={144} rx={36} ry={16} fill="#cfe3f5" opacity={0.62} />
        </g>
        {/* Tall glowing frosted schoolhouse window */}
        <g transform="translate(80 10)">
          <ellipse cx={0} cy={0} rx={390} ry={340} fill="url(#amberGlow)" opacity={0.56 + 0.18 * cadence} />
          <FrostedWindow x={0} y={0} w={370} h={470} lit intensity={1.08} icicles frame={frame} />
          {/* Clear thumb-width frost peek gap showing silhouette of dark stove and empty desks */}
          <ellipse cx={-66} cy={45} rx={68} ry={84} fill="#141e2b" stroke="#dbe9f7" strokeWidth={5} opacity={0.94} />
          <g transform="translate(-88 60) scale(0.28)">
            <PotbellyStove x={0} y={0} />
          </g>
          <rect x={-48} y={76} width={38} height={24} fill="#3a2717" stroke="#0e0905" strokeWidth={2.5} />
          <rect x={-44} y={66} width={30} height={10} fill="#242c36" />
          {/* Rhythmic unison chalk-scratching pulse rings */}
          <ellipse cx={0} cy={0} rx={90 + ripple * 160} ry={115 + ripple * 170} fill="none" stroke="#ffe5a8" strokeWidth={3.5} opacity={(1 - ripple) * 0.58} />
        </g>
      </g>
      {/* Amber honey reflection across exterior snowdrift */}
      <ellipse cx={860} cy={955} rx={340} ry={44} fill="url(#amberGlow)" opacity={0.38 + 0.24 * cadence} />
      {/* Drifted spruce fence posts on far right */}
      <g transform="translate(1545 735)">
        {[-70, 65].map((px, i) => (
          <g key={i} transform={`translate(${px} ${i * 18})`}>
            <rect x={-14} y={-95} width={28} height={155} rx={4} fill="url(#oakTimber)" stroke="#110c08" strokeWidth={5} />
            <ellipse cx={0} cy={-95} rx={16} ry={6} fill="#dce8f4" opacity={0.92} />
          </g>
        ))}
        <line x1={-66} y1={-40} x2={68} y2={-22} stroke="#3c2b1d" strokeWidth={8} />
      </g>
      <Lantern x={255} y={890} s={1.08} frame={frame} />
    </Base>
  );
};

const SlatesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="slates" fogOp={0.36}>
    {/* Dark one-room timber interior & wide dusty pine floorboards */}
    <rect x={70} y={40} width={1780} height={970} fill="#161412" stroke="#090705" strokeWidth={10} />
    <polygon points="70,990 1850,990 1440,560 480,560" fill="url(#pineFloor)" stroke="#0d0905" strokeWidth={7} />
    {/* Perspective plank lines */}
    {[-520, -260, 0, 260, 520].map((dx, i) => (
      <line key={i} x1={960 + dx * 0.45} y1={560} x2={960 + dx * 1.45} y2={990} stroke="#1d130b" strokeWidth={3.5} opacity={0.72} />
    ))}
    {/* Background frosted classroom windows casting soft amber bands */}
    <FrostedWindow x={260} y={320} w={118} h={210} lit intensity={0.78} frame={frame} />
    <FrostedWindow x={1660} y={320} w={118} h={210} lit intensity={0.78} frame={frame} />
    {/* Rear row of scarred oak desks with identical squared written slates */}
    {[620, 960, 1300].map((dx, i) => (
      <g key={i} transform={`translate(${dx} 485)`}>
        <rect x={-135} y={-44} width={270} height={86} rx={6} fill="url(#deskOak)" stroke="#120b06" strokeWidth={6} />
        <rect x={-115} y={42} width={18} height={84} fill="url(#ironMetal)" />
        <rect x={97} y={42} width={18} height={84} fill="url(#ironMetal)" />
        <PupilSlate x={0} y={-8} s={0.56} rot={i === 1 ? 0 : i === 0 ? -2 : 2} written frame={frame} />
      </g>
    ))}
    {/* Foreground hero pupil desk & close-up written stone slate */}
    <ellipse cx={960} cy={720} rx={580} ry={240} fill="url(#amberGlow)" opacity={0.32 * pulse(frame, 2.2)} />
    <g transform="translate(960 760)">
      <rect x={-360} y={-145} width={720} height={260} rx={12} fill="url(#deskOak)" stroke="#120b06" strokeWidth={8} />
      <circle cx={278} cy={-95} r={18} fill="#12161c" stroke="#3c4654" strokeWidth={4} />
      <PupilSlate x={-20} y={-12} s={1.22} rot={-1.5} written frame={frame} />
    </g>
    {/* Flanking foreground slates */}
    <PupilSlate x={385} y={760} s={0.82} rot={-5} written frame={frame} />
    <PupilSlate x={1535} y={760} s={0.82} rot={5} written frame={frame} />
    <Lantern x={245} y={865} s={1.08} frame={frame} />
    <Lantern x={1675} y={865} s={1.08} frame={frame} />
  </Base>
);

const ClassroomScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="classroom" fogOp={0.38}>
    {/* North classroom interior wall & floorboards */}
    <rect x={70} y={40} width={1780} height={970} fill="#181512" stroke="#090705" strokeWidth={10} />
    <rect x={70} y={640} width={1780} height={370} fill="url(#pineFloor)" stroke="#100a06" strokeWidth={7} />
    {/* Wainscoting */}
    <rect x={70} y={470} width={1780} height={170} fill="#2a1e15" stroke="#110b07" strokeWidth={6} />
    {/* Brick chimney breast & cold dark cast-iron potbelly stove on left */}
    <rect x={285} y={40} width={145} height={600} fill="url(#brickChimney)" stroke="#140c09" strokeWidth={7} />
    <PotbellyStove x={355} y={530} s={0.96} />
    {/* Wide slate wall chalkboard behind the raised teacher's platform */}
    <g transform="translate(1015 335)">
      <rect x={-460} y={-195} width={920} height={390} rx={8} fill="url(#deskOak)" stroke="#120b06" strokeWidth={8} />
      <rect x={-432} y={-168} width={864} height={336} fill="url(#slateStone)" stroke="#0e1217" strokeWidth={5} />
      <text x={-392} y={-106} fontFamily="Georgia,serif" fontSize={30} letterSpacing={2.2} fill="#e2eaf2" opacity={0.88}>JAN 14, 1964 — WINTER LESSON</text>
      <line x1={-392} y1={-82} x2={125} y2={-82} stroke="#cbd5e1" strokeWidth={2.5} opacity={0.55} />
      {/* Chalk tray */}
      <rect x={-446} y={172} width={892} height={24} rx={4} fill="url(#oakTimber)" stroke="#110a06" strokeWidth={4} />
    </g>
    {/* Raised wooden teacher's platform & oak podium */}
    <rect x={635} y={605} width={760} height={58} fill="url(#oakTimber)" stroke="#100a06" strokeWidth={6} />
    <g transform="translate(1015 555)">
      <rect x={-135} y={-64} width={270} height={124} fill="url(#deskOak)" stroke="#110a06" strokeWidth={7} />
      <rect x={-152} y={-78} width={304} height={22} rx={3} fill="#5e4026" stroke="#110a06" strokeWidth={5} />
    </g>
    {/* Tall frosted window glowing amber on right wall */}
    <FrostedWindow x={1655} y={330} w={144} h={270} lit intensity={0.92} frame={frame} />
    <ellipse cx={1015} cy={520} rx={580} ry={240} fill="url(#amberGlow)" opacity={0.22 * pulse(frame, 3.1)} />
    {/* Foreground empty oak pupil desks flanking the center aisle */}
    {[480, 1460].map((dx, i) => (
      <g key={i} transform={`translate(${dx} 825)`}>
        <rect x={-215} y={-68} width={430} height={140} rx={8} fill="url(#deskOak)" stroke="#110a06" strokeWidth={7} />
        <PupilSlate x={0} y={-6} s={0.76} rot={i === 0 ? -2 : 2} written frame={frame} />
      </g>
    ))}
    <Lantern x={245} y={865} s={1.08} frame={frame} />
  </Base>
);

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.36}>
    {/* Teacher's oak podium alcove & desktop */}
    <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={80} y1={115 + i * 52} x2={1840} y2={115 + i * 52} stroke="#231a13" strokeWidth={4} opacity={0.7} />
    ))}
    <rect x={120} y={625} width={1680} height={335} fill="url(#pineFloor)" stroke="#120b07" strokeWidth={8} />
    {/* Wooden chalk box & brass pointer behind desk */}
    <g transform="translate(345 235) rotate(-5)">
      <rect x={-130} y={-64} width={260} height={128} rx={8} fill="url(#oakTimber)" stroke="#110b06" strokeWidth={6} />
      <line x1={-130} y1={-14} x2={130} y2={-14} stroke="#0d0804" strokeWidth={5} />
      <rect x={-20} y={-24} width={40} height={26} rx={3} fill="url(#brassMetal)" stroke="#1d1409" strokeWidth={3} />
    </g>
    {/* Open cloth-bound Briar Hill Term Register */}
    <g transform="translate(740 505) rotate(-2)">
      <rect x={-468} y={-255} width={936} height={510} rx={12} fill="#2c2a24" stroke="#120f0c" strokeWidth={8} />
      <rect x={-444} y={-235} width={440} height={470} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-235} width={440} height={470} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-235} x2={0} y2={235} stroke="#6e5e44" strokeWidth={7} />
      <text x={-222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.4} fill="#33261a">BRIAR HILL REGISTER</text>
      <text x={222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={1.2} fill="#46566e">1912 DISTRICT CHARTER</text>
      {["JAN 1961 - TERM DISMISSED", "JAN 1962 - TERM DISMISSED", "JAN 1963 - TERM DISMISSED", "JAN 14 1964 - EARLY STORM", "DISMISSAL LINE: BLANK"].map((l, i) => (
        <g key={i}>
          <line x1={-412} y1={-120 + i * 65} x2={-36} y2={-120 + i * 65} stroke="#b3a37f" strokeWidth={2} />
          <text x={-404} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={20.5} fill={i >= 3 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["WINTER TERM: LEGALLY OPEN", "PUPIL SLATES: UNFINISHED", "RECITATION: PENDING", "CHARTER: UNRETIRED", "SIGNED: _________________"].map((l, i) => (
        <g key={i}>
          <line x1={36} y1={-120 + i * 65} x2={412} y2={-120 + i * 65} stroke="#b3a894" strokeWidth={2} />
          <text x={44} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={20.5} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Ashby County ridge district plat map on right desk corner */}
    <g transform="translate(1485 520) rotate(6)">
      <rect x={-195} y={-150} width={390} height={300} rx={8} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-100} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={1.6} fill="#33261a">ASHBY CO. RIDGE PLAT</text>
      <path d="M-150,48 Q-65,-38 15,-10 Q95,22 155,-26" fill="none" stroke="#475569" strokeWidth={4} strokeDasharray="8 6" />
      <path d="M-145,84 Q-20,30 145,76" fill="none" stroke="#64748b" strokeWidth={3} />
      <circle cx={8} cy={-8} r={10} fill="#a33327" />
      <text x={8} y={36} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} fill="#8c2b22">BRIAR HILL DIST. 4 (OPEN)</text>
    </g>
    <Lantern x={275} y={830} s={1.08} frame={frame} />
  </Base>
);

const RulesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 4.1);
  return (
    <Base frame={frame} dur={dur} kind="rules" fogOp={0.34}>
      {/* Teacher's podium desk surface bathed in golden lantern light */}
      <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
      <rect x={110} y={130} width={1700} height={830} fill="url(#pineFloor)" stroke="#110a06" strokeWidth={8} />
      <ellipse cx={960} cy={490} rx={680} ry={340} fill="url(#amberGlow)" opacity={0.34 * glow} />
      {/* Left: Open back endpaper of register with Ruth Whitfield's pencilled margin notes */}
      <g transform="translate(520 515) rotate(-4)">
        <rect x={-295} y={-270} width={590} height={540} rx={10} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={6} />
        <text x={0} y={-206} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={1.5} fill="#33261a">ENDPAPER NOTES — R. WHITFIELD</text>
        <line x1={-255} y1={-178} x2={255} y2={-178} stroke="#8a7a5c" strokeWidth={3} />
        {[
          "Jan 14, 1964 — Sent class home early.",
          "Charter still lists winter term open.",
          "Speaking the last word counts as reciting.",
          "Taking a desk enrolls you on the roll.",
          "Wiping a slate starts your name on top.",
          "Do not answer the empty room.",
        ].map((line, i) => (
          <g key={i}>
            <line x1={-255} y1={-108 + i * 62} x2={255} y2={-108 + i * 62} stroke="#b3a37f" strokeWidth={2} />
            <text x={-248} y={-120 + i * 62} fontFamily="Georgia,serif" fontSize={19.5} fill={i >= 4 ? "#8c2b22" : "#3a352c"}>{line}</text>
          </g>
        ))}
      </g>
      {/* Right: Yellowed Three Schoolhouse Rules card weighted by brass hand pointer */}
      <g transform="translate(1285 505) rotate(2.5)">
        <rect x={-370} y={-265} width={740} height={530} rx={10} fill="url(#paper)" stroke="#4f402a" strokeWidth={6} />
        <text x={0} y={-188} textAnchor="middle" fontFamily="Georgia,serif" fontSize={34} letterSpacing={2} fill="#33261a">THREE SCHOOLHOUSE RULES</text>
        <line x1={-325} y1={-156} x2={325} y2={-156} stroke="#8a7a5c" strokeWidth={3} />
        <text x={-322} y={-82} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">1. Never finish the lesson aloud</text>
        <text x={-322} y={-2} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">2. Never sit at a pupil desk after dark</text>
        <text x={-322} y={78} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">3. Never erase a slate written in the dark</text>
        <g transform="rotate(-5 0 175)">
          <rect x={-295} y={132} width={590} height={82} fill="none" stroke="#a33327" strokeWidth={7} />
          <text x={0} y={184} textAnchor="middle" fontFamily="Georgia,serif" fontSize={29} letterSpacing={1.4} fill="#a33327">DO NOT FINISH THE LESSON</text>
        </g>
        {/* Brass teacher's hand pointer resting across corner */}
        <g transform="translate(245 -218) rotate(28)">
          <rect x={-165} y={-6} width={220} height={12} rx={5} fill="url(#brassMetal)" stroke="#241807" strokeWidth={3} />
          <polygon points="55,-9 88,0 55,9" fill="url(#brassMetal)" stroke="#241807" strokeWidth={3} />
        </g>
      </g>
      <Lantern x={245} y={855} s={1.12} frame={frame} />
    </Base>
  );
};

const LessonsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.9);
  return (
    <Base frame={frame} dur={dur} kind="lessons" fogOp={0.42}>
      <rect x={70} y={40} width={1780} height={970} fill="#13100d" stroke="#090604" strokeWidth={10} />
      {/* Rear wall chalkboard flushing deep expectant amber */}
      <g transform="translate(960 295)">
        <ellipse cx={0} cy={0} rx={680} ry={290} fill="url(#amberGlow)" opacity={0.48 * glow} />
        <rect x={-520} y={-170} width={1040} height={340} rx={8} fill="url(#deskOak)" stroke="#110a06" strokeWidth={8} />
        <rect x={-492} y={-144} width={984} height={288} fill="url(#slateStone)" stroke="#ffb84d" strokeWidth={4} />
        <rect x={-492} y={-144} width={984} height={288} fill="url(#amberGlow)" opacity={0.28 * glow} />
        <text x={0} y={-44} textAnchor="middle" fontFamily="Georgia,serif" fontStyle="italic" fontSize={36} fill="#f4efe3" opacity={0.94}>
          When the north wind closes the hill road,
        </text>
        <text x={0} y={24} textAnchor="middle" fontFamily="Georgia,serif" fontStyle="italic" fontSize={36} fill="#ffd996" opacity={0.96}>
          the children wait until the ________
        </text>
        <text x={0} y={96} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={3} fill="#ffb84d" opacity={0.75 * glow}>
          WAITING FOR ONE VOICE TO FINISH
        </text>
      </g>
      {/* Three foreground pupil slates writing themselves in slow unison */}
      <PupilSlate x={410} y={725} s={1.08} rot={-4} written animated frame={frame} phase={0} />
      <PupilSlate x={960} y={715} s={1.18} rot={0} written animated frame={frame} phase={1} />
      <PupilSlate x={1510} y={725} s={1.08} rot={4} written animated frame={frame} phase={2} />
      <Lantern x={215} y={875} s={1.08} frame={frame} />
      <Lantern x={1705} y={875} s={1.08} frame={frame} />
    </Base>
  );
};

const RecitationScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.3);
  const pulseRing = (frame % 46) / 46;
  return (
    <Base frame={frame} dur={dur} kind="recitation" fogOp={0.4}>
      {/* Exterior clapboard porch wall of Briar Hill Schoolhouse */}
      <rect x={70} y={40} width={1780} height={970} fill="url(#clapboardNight)" stroke="#0e131a" strokeWidth={10} />
      {Array.from({ length: 15 }).map((_, i) => (
        <line key={i} x1={70} y1={95 + i * 58} x2={1850} y2={95 + i * 58} stroke="#1d242e" strokeWidth={4} opacity={0.75} />
      ))}
      {/* Left-center straining amber frosted schoolhouse window with chalk-tapping pulse rings */}
      <g transform="translate(595 450)">
        <ellipse cx={0} cy={0} rx={420} ry={350} fill="url(#amberGlow)" opacity={0.64 * glow} />
        <FrostedWindow x={0} y={0} w={420} h={490} lit intensity={1.2} icicles frame={frame} />
        <ellipse cx={0} cy={12} rx={95 + pulseRing * 195} ry={65 + pulseRing * 135} fill="none" stroke="#ffe7b0" strokeWidth={4} opacity={(1 - pulseRing) * 0.65} />
      </g>
      {/* Right-center exterior bolted iron county notice case holding the embossed Charter Retirement Order */}
      <g transform="translate(1355 485)">
        <rect x={-320} y={-280} width={640} height={560} rx={12} fill="url(#ironMetal)" stroke="#090c11" strokeWidth={10} />
        <text x={0} y={-228} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={2.6} fill="#c9d5e2">COUNTY NOTICE CASE</text>
        <g transform="translate(0 18)">
          <rect x={-278} y={-215} width={556} height={425} rx={6} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
          <text x={0} y={-162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.4} fill="#2b2116">CHARTER RETIREMENT ORDER</text>
          <line x1={-245} y1={-138} x2={245} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
          <text x={-236} y={-90} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">SITE: BRIAR HILL SCHOOLHOUSE</text>
          <text x={-236} y={-40} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">1912 DISTRICT CHARTER: RETIRED</text>
          <text x={-236} y={10} fontFamily="Georgia,serif" fontSize={19.5} fill="#2d334c">CLASS: NON-INSTRUCTIONAL LANDMARK</text>
          <text x={-236} y={60} fontFamily="Georgia,serif" fontSize={21} fill="#2f6630">NO RECITATION REQUIRED</text>
          <g transform="rotate(-5 -15 135)">
            <rect x={-215} y={100} width={400} height={68} fill="none" stroke="#2f6630" strokeWidth={6} />
            <text x={-15} y={144} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={1.6} fill="#2f6630">TERM RETIRED</text>
          </g>
        </g>
        {/* Heavy brass latch */}
        <rect x={286} y={-30} width={44} height={74} rx={6} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
      </g>
      {/* Snowy wooden porch rail foreground with Thomas's leather survey folio & brass county embosser */}
      <rect x={70} y={845} width={1780} height={165} fill="url(#pineFloor)" stroke="#120b07" strokeWidth={8} />
      <g transform="translate(1590 825) rotate(-4)">
        <rect x={-135} y={-42} width={270} height={95} rx={12} fill="url(#leatherFolio)" stroke="#140a05" strokeWidth={6} />
        <ellipse cx={-75} cy={-44} rx={36} ry={16} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={4} />
        <rect x={-89} y={-96} width={28} height={54} rx={8} fill="#362216" stroke="#120b07" strokeWidth={4} />
      </g>
      <Lantern x={235} y={865} s={1.04} frame={frame} />
    </Base>
  );
};

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="certificate" dawn fogOp={0.28}>
    {/* Calm snow-blanketed Briar Hill ridge at pewter dawn */}
    <path d="M-220,835 Q540,795 1120,840 Q1580,875 2120,820 L2120,1140 L-220,1140 Z" fill="#8b9db0" opacity={0.88} />
    {/* Quiet unlit, dark schoolhouse at dawn with sealed exterior county notice box */}
    <SchoolhouseBuilding x={495} y={655} s={0.64} frame={frame} lit={false} sealed />
    {/* Dawn inspection inset showing neatly stacked blank grey stone slates */}
    <g transform="translate(970 775) rotate(-3)">
      <rect x={-184} y={-112} width={368} height={224} rx={10} fill="#1b2430" stroke="#475569" strokeWidth={6} />
      <PupilSlate x={-22} y={8} s={0.34} rot={-4} written={false} frame={frame} />
      <PupilSlate x={24} y={16} s={0.34} rot={3} written={false} frame={frame} />
      <text x={0} y={-64} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17.5} letterSpacing={1.2} fill="#cbd5e1">BLANK SLATES &amp; COLD STOVE</text>
      <text x={0} y={90} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16.5} letterSpacing={1.1} fill="#94a3b8">NO CHALK AT DAWN</text>
      <g transform="translate(148 -88)">
        <circle cx={0} cy={0} r={34} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5d7b0" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Ashby County Charter Retirement Certificate */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="ASHBY COUNTY REGISTER"
      lines={["BRIAR HILL SCHOOLHOUSE PARCEL", "RECLASSIFIED: HERITAGE LANDMARK", "1912 DISTRICT CHARTER RETIRED"]}
      stamp="TERM RETIRED"
      stampColor="#2f6630"
    />
    <Lantern x={245} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "schoolhouse": return <SchoolhouseScene frame={frame} dur={dur} />;
      case "window": return <WindowScene frame={frame} dur={dur} />;
      case "slates": return <SlatesScene frame={frame} dur={dur} />;
      case "classroom": return <ClassroomScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "rules": return <RulesScene frame={frame} dur={dur} />;
      case "lessons": return <LessonsScene frame={frame} dur={dur} />;
      case "recitation": return <RecitationScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <SchoolhouseScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-schoolhouse.webp")} style={{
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
