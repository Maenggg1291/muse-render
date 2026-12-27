import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep39 — The Winter Tailor Shop on Chestnut Lane Where the Mannequins Sew After Midnight.
// Night File 2.5D layered parallax fog/forest + winter tailor shop on Chestnut Lane, Bramwell County.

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
  tailorshop: [-24, 22, 12, -12, 1.01, 1.1],
  window: [26, -24, -10, 12, 1.01, 1.095],
  mannequins: [-20, 22, -12, 10, 1.02, 1.11],
  workroom: [22, -22, 10, -10, 1.01, 1.095],
  ledger: [-18, 18, -8, 10, 1.01, 1.085],
  rules: [18, -18, 12, -10, 1.01, 1.09],
  patterns: [-22, 22, 18, -16, 1.02, 1.11],
  sewing: [16, -18, -14, 14, 1.02, 1.11],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.tailorshop;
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
    <linearGradient id="oakWood" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#342316" /><stop offset="50%" stopColor="#5c4028" /><stop offset="100%" stopColor="#22170e" />
    </linearGradient>
    <linearGradient id="timberPlank" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4e3724" /><stop offset="52%" stopColor="#352417" /><stop offset="100%" stopColor="#1b120b" />
    </linearGradient>
    <linearGradient id="stoneBase" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#434d59" /><stop offset="50%" stopColor="#2c3540" /><stop offset="100%" stopColor="#181f28" />
    </linearGradient>
    <linearGradient id="linenDrape" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e2dccb" /><stop offset="55%" stopColor="#bdb49f" /><stop offset="100%" stopColor="#7a7364" />
    </linearGradient>
    <linearGradient id="woolCloth" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#243145" /><stop offset="55%" stopColor="#161f2e" /><stop offset="100%" stopColor="#0d131d" />
    </linearGradient>
    <linearGradient id="oaktagPaper" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#c7a97c" /><stop offset="55%" stopColor="#9e7f54" /><stop offset="100%" stopColor="#6b5233" />
    </linearGradient>
    <linearGradient id="warmAmberPane" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffd796" stopOpacity="0.9" /><stop offset="55%" stopColor="#ffb84d" stopOpacity="0.74" /><stop offset="100%" stopColor="#9c5c20" stopOpacity="0.78" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f0cb75" /><stop offset="48%" stopColor="#c4933b" /><stop offset="100%" stopColor="#6e4d18" />
    </linearGradient>
    <linearGradient id="copperMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#df9166" /><stop offset="50%" stopColor="#a85c38" /><stop offset="100%" stopColor="#592e1b" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 39, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(99);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 139 }) => {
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
  const rnd = mulberry32(202739);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={63} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={117} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep39 Chestnut Lane Winter Tailor Shop Components ----------

const FrostedShopWindow: React.FC<{ x: number; y: number; w?: number; h?: number; lit?: boolean; intensity?: number; showSilhouettes?: boolean; frame: number }> =
  ({ x, y, w = 220, h = 155, lit = true, intensity = 1, showSilhouettes = true, frame }) => {
    const breath = (0.74 + 0.26 * Math.sin(frame * 0.068 + x * 0.01)) * flicker(frame, x * 0.02) * intensity;
    const treadleShadow = Math.sin(frame * 0.14) * 9;
    return (
      <g transform={`translate(${x} ${y})`}>
        {lit && <ellipse cx={0} cy={0} rx={w * 1.15} ry={h * 1.1} fill="url(#amberGlow)" opacity={0.58 * breath} />}
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#141e2b" stroke="#110c08" strokeWidth={8} />
        {lit ? (
          <rect x={-w / 2 + 6} y={-h / 2 + 6} width={w - 12} height={h - 12} fill="url(#warmAmberPane)" opacity={0.93 * breath} />
        ) : (
          <rect x={-w / 2 + 6} y={-h / 2 + 6} width={w - 12} height={h - 12} fill="#1b2938" />
        )}
        {/* Faint ghostly draped mannequin silhouettes & rocking treadle shadow inside frosted glass */}
        {lit && showSilhouettes && (
          <g opacity={0.42}>
            {[-w * 0.24, w * 0.22].map((sx, idx) => (
              <g key={idx} transform={`translate(${sx} 10)`}>
                <ellipse cx={0} cy={-44} rx={8} ry={8} fill="#2e1d0f" />
                <path d="M-24,46 Q-28,-8 -14,-34 Q0,-40 14,-34 Q28,-8 24,46 Z" fill="#2e1d0f" />
              </g>
            ))}
            <rect x={-w * 0.12} y={h * 0.22 + treadleShadow * 0.5} width={w * 0.24} height={14} rx={4} fill="#26170b" />
          </g>
        )}
        {/* Frosted glass corner rime */}
        <path d={`M${-w / 2 + 6},${-h / 2 + 6} L${-w / 2 + 44},${-h / 2 + 6} Q${-w / 2 + 18},${-h / 2 + 24} ${-w / 2 + 6},${-h / 2 + 48} Z`} fill="#dbe8f5" opacity={0.62} />
        <path d={`M${w / 2 - 6},${-h / 2 + 6} L${w / 2 - 44},${-h / 2 + 6} Q${w / 2 - 18},${-h / 2 + 24} ${w / 2 - 6},${-h / 2 + 48} Z`} fill="#dbe8f5" opacity={0.62} />
        <path d={`M${-w / 2 + 6},${h / 2 - 6} L${-w / 2 + 52},${h / 2 - 6} Q${-w / 2 + 22},${h / 2 - 22} ${-w / 2 + 6},${h / 2 - 42} Z`} fill="#dbe8f5" opacity={0.55} />
        <path d={`M${w / 2 - 6},${h / 2 - 6} L${w / 2 - 52},${h / 2 - 6} Q${w / 2 - 22},${h / 2 - 22} ${w / 2 - 6},${h / 2 - 42} Z`} fill="#dbe8f5" opacity={0.55} />
        {/* Wooden window mullions */}
        <line x1={0} y1={-h / 2} x2={0} y2={h / 2} stroke="#1d140c" strokeWidth={6} />
        <line x1={-w / 2} y1={-h * 0.08} x2={w / 2} y2={-h * 0.08} stroke="#1d140c" strokeWidth={5} />
        {/* Snow sill */}
        <rect x={-w / 2 - 10} y={h / 2 - 2} width={w + 20} height={15} rx={3} fill="#cddbe8" stroke="#18202b" strokeWidth={3} />
      </g>
    );
  };

const DrapedMannequin: React.FC<{ x: number; y: number; s?: number; frame: number; active?: boolean; phase?: number; leanDir?: number }> =
  ({ x, y, s = 1, frame, active = false, phase = 0, leanDir = 1 }) => {
    const lean = active ? Math.sin(frame * 0.045 + phase) * 2.4 * leanDir : 0;
    const hemWave = active ? Math.sin(frame * 0.07 + phase) * 4 : 0;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Turned oak pedestal pole & tripod feet */}
        <rect x={-7} y={40} width={14} height={175} fill="url(#oakWood)" stroke="#120b06" strokeWidth={4} />
        <path d="M-56,225 Q-22,195 0,192 Q22,195 56,225" fill="none" stroke="url(#oakWood)" strokeWidth={13} strokeLinecap="round" />
        <line x1={0} y1={188} x2={0} y2={228} stroke="#2a1b10" strokeWidth={11} strokeLinecap="round" />
        {/* Upper dressmaker form & stiff linen dust sheet */}
        <g transform={`rotate(${lean} 0 40)`}>
          {/* Brass neck finial peeking through dust sheet */}
          <rect x={-13} y={-152} width={26} height={24} rx={4} fill="url(#brassMetal)" stroke="#1f1507" strokeWidth={3.5} />
          <circle cx={0} cy={-162} r={11} fill="url(#brassMetal)" stroke="#1f1507" strokeWidth={3.5} />
          {/* Draped linen shroud over dressmaker shoulders & waist */}
          <path
            d={`M-20,-134 Q0,-142 20,-134 Q68,-118 64,-60 Q54,22 ${66 + hemWave},118 Q24,132 0,122 Q-26,134 ${-66 + hemWave},118 Q-54,22 -64,-60 Q-68,-118 -20,-134 Z`}
            fill="url(#linenDrape)"
            stroke="#241e17"
            strokeWidth={5}
          />
          {/* Linen drape folds */}
          <path d={`M-26,-116 Q-34,-20 ${-36 + hemWave * 0.5},112`} fill="none" stroke="#857d6c" strokeWidth={3.5} opacity={0.75} />
          <path d={`M6,-122 Q12,-14 ${10 + hemWave * 0.4},114`} fill="none" stroke="#857d6c" strokeWidth={3.5} opacity={0.7} />
          <path d={`M34,-110 Q42,-12 ${40 + hemWave * 0.5},110`} fill="none" stroke="#6e6758" strokeWidth={3} opacity={0.65} />
          {/* Subtle waist pinch shadow */}
          <path d="M-46,-28 Q0,-16 46,-28" fill="none" stroke="#756d5d" strokeWidth={3} opacity={0.55} />
        </g>
      </g>
    );
  };

const TreadleMachine: React.FC<{ x: number; y: number; s?: number; frame: number; active?: boolean; phase?: number }> =
  ({ x, y, s = 1, frame, active = true, phase = 0 }) => {
    const rock = active ? Math.sin(frame * 0.14 + phase) * 16 : 0;
    const needleY = active ? Math.abs(Math.sin(frame * 0.28 + phase)) * 18 : 0;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Cast-iron side legs */}
        <path d="M-132,12 L-148,188 M132,12 L148,188" stroke="url(#castIron)" strokeWidth={14} strokeLinecap="round" />
        <path d="M-136,52 Q-72,115 -142,175 M136,52 Q72,115 142,175" fill="none" stroke="#2c3542" strokeWidth={7} />
        <line x1={-144} y1={178} x2={144} y2={178} stroke="url(#castIron)" strokeWidth={10} />
        {/* Empty iron flywheel (beltless!) */}
        <g transform="translate(88 104)">
          <circle cx={0} cy={0} r={44} fill="none" stroke="url(#castIron)" strokeWidth={9} />
          <circle cx={0} cy={0} r={8} fill="#465161" />
          {[0, 60, 120].map((ang) => (
            <line key={ang} x1={-40} y1={0} x2={40} y2={0} stroke="#28303b" strokeWidth={5} transform={`rotate(${ang})`} />
          ))}
        </g>
        {/* Animated rocking iron foot treadle pedal */}
        <g transform={`translate(-18 158) rotate(${rock})`}>
          <rect x={-64} y={-12} width={128} height={24} rx={5} fill="url(#castIron)" stroke="#090c10" strokeWidth={4} />
          {[-42, -21, 0, 21, 42].map((gx) => (
            <line key={gx} x1={gx} y1={-9} x2={gx} y2={9} stroke="#525f70" strokeWidth={3} />
          ))}
        </g>
        {/* Oak tabletop cabinet */}
        <rect x={-168} y={-12} width={336} height={26} rx={4} fill="url(#oakWood)" stroke="#120b06" strokeWidth={6} />
        {/* Classic black cast-iron sewing machine head */}
        <rect x={-102} y={-24} width={204} height={14} rx={3} fill="url(#castIron)" stroke="#090c10" strokeWidth={4} />
        <path d="M84,-24 L84,-108 Q84,-128 58,-128 L-66,-128 Q-86,-128 -86,-106 L-86,-66 L-56,-66 L-56,-98 L44,-98 L44,-24 Z" fill="url(#castIron)" stroke="#080b0f" strokeWidth={5} />
        {/* Gold filigree stripe on machine arm */}
        <line x1={-48} y1={-112} x2={52} y2={-112} stroke="#c4933b" strokeWidth={3} opacity={0.75} />
        {/* Handwheel on right side (no leather drive belt attached) */}
        <ellipse cx={96} cy={-96} rx={12} ry={28} fill="url(#castIron)" stroke="#525f70" strokeWidth={4} />
        {/* Unthreaded steel needle dipping above bare needle plate */}
        <rect x={-75} y={-66 + needleY * 0.4} width={8} height={22} fill="#8b9ab0" />
        <line x1={-71} y1={-44 + needleY * 0.4} x2={-71} y2={-24 + needleY * 0.35} stroke="#e2ecf7" strokeWidth={3} />
      </g>
    );
  };

const SilverStitchedCoat: React.FC<{ x: number; y: number; s?: number; frame: number; shimmer?: boolean }> =
  ({ x, y, s = 1, frame, shimmer = true }) => {
    const glow = shimmer ? 0.72 + 0.28 * Math.sin(frame * 0.09) : 0.65;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Folded uncut bolt of heavy dark winter wool */}
        <path d="M-215,-56 Q0,-72 215,-56 L230,68 Q0,84 -230,68 Z" fill="url(#woolCloth)" stroke="#0a0e16" strokeWidth={6} />
        <path d="M-205,-42 Q0,-56 205,-42" fill="none" stroke="#314159" strokeWidth={3} opacity={0.65} />
        {/* Crisp flawless silver stitch seam curving like an uncut coat collar & shoulder */}
        <path
          d="M-158,-20 Q-65,-42 0,-12 Q65,-42 158,-20"
          fill="none"
          stroke="#e4effa"
          strokeWidth={4.5}
          strokeDasharray="11 8"
          opacity={glow}
        />
        <path
          d="M0,-12 L0,60"
          fill="none"
          stroke="#d6e6f7"
          strokeWidth={4}
          strokeDasharray="9 8"
          opacity={glow * 0.92}
        />
        {shimmer && (
          <ellipse cx={0} cy={-6} rx={170} ry={34} fill="#cfe2f7" opacity={0.14 * glow} filter="url(#blur6)" />
        )}
      </g>
    );
  };

const TailorShopBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; sealed?: boolean }> =
  ({ x, y, s, frame, lit = true, sealed = false }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Stone foundation & snowy front walk stoop */}
      <rect x={-375} y={136} width={750} height={74} fill="url(#stoneBase)" stroke="#0e141c" strokeWidth={7} />
      {/* Narrow weathered timber-and-brick storefront */}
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
      {/* Faded gilded signboard frieze */}
      <rect x={-230} y={-148} width={460} height={38} fill="#1f1914" stroke="#110d0a" strokeWidth={3} />
      <text x={0} y={-122} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={2.8} fill="#c4bba6" opacity={0.82}>CHESTNUT LANE TAILOR</text>
      {/* Large frosted storefront display windows on left & right */}
      <FrostedShopWindow x={-205} y={-12} w={215} h={152} lit={lit} frame={frame} />
      <FrostedShopWindow x={205} y={-12} w={215} h={152} lit={lit} frame={frame} />
      {/* Center oak shop door + exterior iron county notice box */}
      <g transform="translate(0 18)">
        <rect x={-56} y={-72} width={112} height={190} fill="url(#oakWood)" stroke="#120c08" strokeWidth={7} />
        <rect x={-36} y={-50} width={72} height={74} fill={lit ? "url(#warmAmberPane)" : "#1b2938"} stroke="#140d08" strokeWidth={4} opacity={lit ? 0.72 : 1} />
        <circle cx={36} cy={44} r={6} fill="url(#brassMetal)" />
        {/* Exterior iron county notice box */}
        <g transform="translate(76 -16)">
          <rect x={-18} y={-24} width={36} height={48} rx={3} fill="url(#castIron)" stroke="#090c10" strokeWidth={4} />
          <rect x={-11} y={-16} width={22} height={32} fill={sealed ? "#e8dfc8" : "#2b3847"} />
          {sealed && <circle cx={0} cy={6} r={6} fill="#2f6630" />}
        </g>
        {/* Severed overhead power wires coiled dead against iron bracket */}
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

// ---------- 10 Distinct Ep39 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "TAILOR SHOP", fs: 21, ls: 1.2 },
    { x: 775, y: 308, r: 2, label: "MANNEQUINS", fs: 21, ls: 1.2 },
    { x: 1145, y: 335, r: -2, label: "LEDGER", fs: 23, ls: 1.6 },
    { x: 1515, y: 308, r: 2.5, label: "PATTERNS", fs: 22, ls: 1.5 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={44} letterSpacing={3.2} fill="#e8dfc8">CASE FILE - MANNEQUINS SEW ALONE</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g transform="translate(0 38) scale(0.25)">
                <TailorShopBuilding x={0} y={0} s={1} frame={frame} lit={!closing} sealed={closing} />
              </g>
            )}
            {i === 1 && (
              <g>
                <ellipse cx={0} cy={10} rx={115} ry={92} fill="url(#amberGlow)" opacity={0.38} />
                <DrapedMannequin x={-46} y={24} s={0.44} frame={frame} active={!closing} phase={0.4} />
                <DrapedMannequin x={48} y={28} s={0.44} frame={frame} active={!closing} phase={1.7} leanDir={-1} />
              </g>
            )}
            {i === 2 && (
              <g transform="translate(0 4) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="CHESTNUT LANE LEDGER" lines={["1907 GUILD CHARTER", "JAN 1974 FITTING BLANK", "COMMISSION OPEN"]} stamp="DO NOT TRY ON" />
              </g>
            )}
            {i === 3 && (
              <g>
                <rect x={-126} y={-108} width={252} height={222} fill="#141822" />
                <line x1={-120} y1={-76} x2={120} y2={-76} stroke="url(#castIron)" strokeWidth={7} />
                <ellipse cx={0} cy={12} rx={96} ry={84} fill="url(#amberGlow)" opacity={0.35 * pulse(frame, 1.8)} />
                <path d="M-56,-56 L-24,-66 L0,-46 L24,-66 L56,-56 L70,22 L46,28 L38,-14 L38,88 L-38,88 L-38,-14 L-46,28 L-70,22 Z" fill="url(#oaktagPaper)" stroke="#3d2c19" strokeWidth={4} />
                <path d="M-24,-40 Q0,-22 24,-40" fill="none" stroke="#dce8f7" strokeWidth={3} strokeDasharray="6 5" />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={c.fs} letterSpacing={c.ls} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={29} letterSpacing={1.5} fill="#33261a">ELEANOR FINCH&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">1. Never try on the coat after amber light</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">2. Never give your measurements in the workroom</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">3. Never thread a needle you did not bring</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={29} letterSpacing={1.2} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "CHARTER RETIRED" : "DO NOT TRY ON THE COAT"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const TailorShopScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="tailorshop" fogOp={0.46} moonX={1580}>
    {/* Snow-packed Chestnut Lane street & curb */}
    <path d="M-220,855 Q580,825 1280,855 Q1720,875 2120,845 L2120,1140 L-220,1140 Z" fill="#1b2c40" opacity={0.86} />
    <path d="M90,1080 Q440,940 760,815 L920,815 Q650,945 360,1100 Z" fill="#9fb4ca" opacity={0.5} stroke="#364b63" strokeWidth={4} />
    {/* Warm honey reflection spilled onto snowy walk */}
    <ellipse cx={1085} cy={885} rx={370} ry={48} fill="url(#amberGlow)" opacity={0.34 * pulse(frame, 1.4)} />
    {/* Weathered wooden street sign post */}
    <g transform="translate(225 755)">
      <rect x={-10} y={-55} width={20} height={145} fill="url(#oakWood)" stroke="#110c08" strokeWidth={4} />
      <rect x={-78} y={-44} width={156} height={38} rx={3} fill="#2e2319" stroke="#110c08" strokeWidth={4} />
      <text x={0} y={-19} textAnchor="middle" fontFamily="Georgia,serif" fontSize={15} letterSpacing={1.4} fill="#c8bfaa">CHESTNUT LANE</text>
    </g>
    {/* Hero winter tailor shop storefront */}
    <TailorShopBuilding x={1095} y={625} s={0.94} frame={frame} lit />
    <Lantern x={285} y={890} s={1.1} frame={frame} />
  </Base>
);

const WindowScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cadence = 0.5 + 0.5 * Math.sin(frame * 0.12);
  return (
    <Base frame={frame} dur={dur} kind="window" fogOp={0.44} moonX={1485}>
      {/* Storefront clapboard wall framing the close-up frosted display window */}
      <rect x={140} y={90} width={1640} height={740} fill="url(#timberSiding)" stroke="#0e0a07" strokeWidth={10} />
      {Array.from({ length: 12 }).map((_, i) => (
        <line key={i} x1={140} y1={145 + i * 56} x2={1780} y2={145 + i * 56} stroke="#19130e" strokeWidth={4} opacity={0.72} />
      ))}
      {/* Heavy snow cornice & curtains of blue-white winter icicles */}
      <rect x={110} y={76} width={1700} height={46} rx={8} fill="#d0deec" stroke="#1e2a38" strokeWidth={5} />
      {Array.from({ length: 18 }).map((_, i) => (
        <polygon key={i} points={`${180 + i * 92 - 12},120 ${180 + i * 92 + 12},120 ${180 + i * 92},${176 + (i % 4) * 26}`} fill="#c8ddf0" opacity={0.86} />
      ))}
      {/* Large frosted display window breathing amber with draped mannequin silhouettes */}
      <FrostedShopWindow x={960} y={485} w={920} h={470} lit intensity={1.1} showSilhouettes frame={frame} />
      {/* Additional centered mannequin silhouettes inside frosted pane */}
      <g opacity={0.36} transform="translate(960 490)">
        <DrapedMannequin x={-190} y={35} s={0.74} frame={frame} active phase={0.2} leanDir={1} />
        <DrapedMannequin x={190} y={35} s={0.74} frame={frame} active phase={1.5} leanDir={-1} />
      </g>
      {/* Rhythmic honey-amber reflection pulsing across the snow walk */}
      <g opacity={0.44 + 0.34 * cadence} filter="url(#blur6)">
        {[835, 875, 918, 962].map((ry, i) => (
          <ellipse key={i} cx={960 + Math.sin(frame * 0.04 + i) * 14} cy={ry} rx={360 - i * 40} ry={14} fill="#ffb84d" opacity={0.74 - i * 0.12} />
        ))}
      </g>
      <Lantern x={245} y={885} s={1.08} frame={frame} />
    </Base>
  );
};

const MannequinsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="mannequins" fogOp={0.34}>
    {/* Freezing front parlor timber walls & dusty pine floorboards */}
    <rect x={70} y={40} width={1780} height={970} fill="#17120e" stroke="#090604" strokeWidth={10} />
    <polygon points="70,985 1850,985 1480,710 440,710" fill="url(#timberPlank)" stroke="#0d0805" strokeWidth={7} />
    {Array.from({ length: 7 }).map((_, i) => (
      <line key={i} x1={260 + i * 230} y1={985} x2={520 + i * 145} y2={710} stroke="#22160d" strokeWidth={4} opacity={0.7} />
    ))}
    {/* Frosted parlor window backlight */}
    <FrostedShopWindow x={960} y={295} w={540} h={240} lit showSilhouettes={false} frame={frame} />
    <ellipse cx={960} cy={595} rx={620} ry={250} fill="url(#amberGlow)" opacity={0.28 * pulse(frame, 2.2)} />
    {/* Four draped dressmaker mannequins in a semicircle facing the cutting table */}
    <DrapedMannequin x={375} y={535} s={1.08} frame={frame} active phase={0.3} leanDir={1} />
    <DrapedMannequin x={625} y={495} s={0.95} frame={frame} active phase={1.2} leanDir={1} />
    <DrapedMannequin x={1295} y={495} s={0.95} frame={frame} active phase={2.1} leanDir={-1} />
    <DrapedMannequin x={1545} y={535} s={1.08} frame={frame} active phase={3.0} leanDir={-1} />
    {/* Long oak cutting table with folded uncut winter wool & cold silver seam */}
    <g transform="translate(960 720)">
      <rect x={-350} y={25} width={28} height={180} fill="url(#oakWood)" stroke="#110a06" strokeWidth={5} />
      <rect x={322} y={25} width={28} height={180} fill="url(#oakWood)" stroke="#110a06" strokeWidth={5} />
      <polygon points="-395,28 395,28 345,-52 -345,-52" fill="url(#oakWood)" stroke="#110a06" strokeWidth={7} />
      <rect x={-395} y={28} width={790} height={24} fill="#3a2617" stroke="#110a06" strokeWidth={5} />
      <SilverStitchedCoat x={0} y={-22} s={1.06} frame={frame} shimmer />
    </g>
    <Lantern x={235} y={865} s={1.08} frame={frame} />
    <Lantern x={1685} y={865} s={1.08} frame={frame} />
  </Base>
);

const WorkroomScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="workroom" fogOp={0.36}>
    {/* Back sewing workroom beyond parted wool curtain */}
    <rect x={70} y={40} width={1780} height={970} fill="#140f0c" stroke="#090604" strokeWidth={10} />
    <polygon points="70,985 1850,985 1520,735 400,735" fill="url(#timberPlank)" stroke="#0d0805" strokeWidth={7} />
    {/* North wooden shelf with thread bobbins & shears */}
    <rect x={240} y={200} width={1440} height={22} fill="url(#oakWood)" stroke="#110a06" strokeWidth={5} />
    {Array.from({ length: 14 }).map((_, i) => (
      <g key={i} transform={`translate(${310 + i * 98} 174)`}>
        <rect x={-12} y={-22} width={24} height={44} rx={3} fill={i % 3 === 0 ? "#8a9cb0" : i % 2 === 0 ? "#7a4a2a" : "#2c384a"} stroke="#120c08" strokeWidth={3} />
        <rect x={-16} y={-26} width={32} height={7} rx={2} fill="url(#oakWood)" />
        <rect x={-16} y={19} width={32} height={7} rx={2} fill="url(#oakWood)" />
      </g>
    ))}
    <ellipse cx={960} cy={565} rx={640} ry={270} fill="url(#amberGlow)" opacity={0.28 * pulse(frame, 3.1)} />
    {/* Three cast-iron treadle sewing machines (center actively rocking, beltless!) */}
    <TreadleMachine x={495} y={620} s={0.96} frame={frame} active phase={0.8} />
    <TreadleMachine x={960} y={610} s={1.12} frame={frame} active phase={0} />
    <TreadleMachine x={1425} y={620} s={0.96} frame={frame} active phase={1.9} />
    {/* Slatted wooden crate holding coiled dried leather drive belts */}
    <g transform="translate(1665 815)">
      <rect x={-96} y={-55} width={192} height={110} rx={5} fill="url(#oakWood)" stroke="#120b06" strokeWidth={6} />
      <line x1={-96} y1={-16} x2={96} y2={-16} stroke="#1c120a" strokeWidth={5} />
      <line x1={-96} y1={22} x2={96} y2={22} stroke="#1c120a" strokeWidth={5} />
      {/* Coiled disconnected leather drive belts */}
      <ellipse cx={-28} cy={-56} rx={34} ry={14} fill="none" stroke="#5e3a20" strokeWidth={9} />
      <ellipse cx={28} cy={-58} rx={30} ry={12} fill="none" stroke="#472a16" strokeWidth={8} />
    </g>
    {/* Parted dark wool workroom curtains framing edges */}
    <path d="M70,40 L235,40 Q175,440 245,985 L70,985 Z" fill="#1c222e" stroke="#0c0f16" strokeWidth={6} opacity={0.92} />
    <path d="M1850,40 L1685,40 Q1745,440 1675,985 L1850,985 Z" fill="#1c222e" stroke="#0c0f16" strokeWidth={6} opacity={0.92} />
    <Lantern x={245} y={865} s={1.08} frame={frame} />
  </Base>
);

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.36}>
    {/* Wall of wooden thread cubbies & scarred oak cutting counter */}
    <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={80} y1={115 + i * 52} x2={1840} y2={115 + i * 52} stroke="#231a13" strokeWidth={4} opacity={0.7} />
    ))}
    <rect x={120} y={625} width={1680} height={335} fill="url(#timberPlank)" stroke="#120b07" strokeWidth={8} />
    <line x1={120} y1={720} x2={1800} y2={720} stroke="#21140b" strokeWidth={4} />
    <line x1={120} y1={825} x2={1800} y2={825} stroke="#21140b" strokeWidth={4} />
    {/* Tailor shears & chalk block behind counter */}
    <g transform="translate(320 220) rotate(-14)">
      <path d="M-85,-12 L75,-2 L95,8 L-85,12 Z" fill="url(#castIron)" stroke="#090c10" strokeWidth={4} />
      <path d="M-85,12 L75,2 L95,-8 L-85,-12 Z" fill="#465263" stroke="#090c10" strokeWidth={4} />
      <circle cx={-104} cy={-16} r={18} fill="none" stroke="url(#castIron)" strokeWidth={8} />
      <circle cx={-102} cy={18} r={22} fill="none" stroke="url(#castIron)" strokeWidth={8} />
    </g>
    {/* Open cloth-bound Chestnut Lane Commission Ledger */}
    <g transform="translate(740 505) rotate(-2)">
      <rect x={-468} y={-255} width={936} height={510} rx={12} fill="#2c2a24" stroke="#120f0c" strokeWidth={8} />
      <rect x={-444} y={-235} width={440} height={470} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-235} width={440} height={470} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-235} x2={0} y2={235} stroke="#6e5e44" strokeWidth={7} />
      <text x={-222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.3} fill="#33261a">CHESTNUT LANE LEDGER</text>
      <text x={222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.2} fill="#46566e">1907 GUILD CHARTER</text>
      {["JAN 1961 - COAT FITTED", "JAN 1973 - COAT FITTED", "JAN 1974 - MIDNIGHT FITTING", "FINAL LINE: BLANK", "CHARTER NEVER RETIRED"].map((l, i) => (
        <g key={i}>
          <line x1={-412} y1={-120 + i * 65} x2={-36} y2={-120 + i * 65} stroke="#b3a37f" strokeWidth={2} />
          <text x={-404} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={20} fill={i >= 2 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["WINTER COAT: LEGALLY OPEN", "TREADLES: BELTLESS & MOVING", "SEAM: SILVER STITCHES", "DUTY: UNRETIRED WATCH", "CLIENT SIGN-OFF: _________"].map((l, i) => (
        <g key={i}>
          <line x1={36} y1={-120 + i * 65} x2={412} y2={-120 + i * 65} stroke="#b3a894" strokeWidth={2} />
          <text x={44} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={20} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Rolled county street plat & tailor chalk on right counter */}
    <g transform="translate(1485 520) rotate(6)">
      <rect x={-195} y={-150} width={390} height={300} rx={8} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-100} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={1.5} fill="#33261a">BRAMWELL CO. PLAT</text>
      <path d="M-145,35 L155,35 M-35,-55 L-35,105 M70,-55 L70,105" stroke="#45566b" strokeWidth={5} opacity={0.55} />
      <circle cx={-35} cy={35} r={10} fill="#a33327" />
      <text x={0} y={84} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} fill="#8c2b22">CHESTNUT LANE (OPEN)</text>
    </g>
    <Lantern x={275} y={830} s={1.08} frame={frame} />
  </Base>
);

const RulesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 4.1);
  return (
    <Base frame={frame} dur={dur} kind="rules" fogOp={0.34}>
      {/* Oak counter surface bathed in warm storm-lantern glow */}
      <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
      <rect x={110} y={130} width={1700} height={830} fill="url(#timberPlank)" stroke="#110a06" strokeWidth={8} />
      <ellipse cx={960} cy={490} rx={680} ry={340} fill="url(#amberGlow)" opacity={0.34 * glow} />
      {/* Left: Open flyleaf margin notes by Eleanor Finch */}
      <g transform="translate(520 515) rotate(-4)">
        <rect x={-295} y={-270} width={590} height={540} rx={10} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={6} />
        <text x={0} y={-206} textAnchor="middle" fontFamily="Georgia,serif" fontSize={25} letterSpacing={1.6} fill="#33261a">FLYLEAF NOTES — E. FINCH</text>
        <line x1={-255} y1={-178} x2={255} y2={-178} stroke="#8a7a5c" strokeWidth={3} />
        {[
          "Jan 1974 — Last coat entered.",
          "1907 charter still lists fitting open.",
          "Slipping a shoulder signals consent.",
          "Spoken measure binds the client.",
          "Amber light calls the midnight watch.",
          "Do not obey the unfinished seam.",
        ].map((line, i) => (
          <g key={i}>
            <line x1={-255} y1={-108 + i * 62} x2={255} y2={-108 + i * 62} stroke="#b3a37f" strokeWidth={2} />
            <text x={-248} y={-120 + i * 62} fontFamily="Georgia,serif" fontSize={21} fill={i >= 4 ? "#8c2b22" : "#3a352c"}>{line}</text>
          </g>
        ))}
      </g>
      {/* Right: Handwritten Three Tailor Rules card weighted by tarnished brass thimble */}
      <g transform="translate(1285 505) rotate(2.5)">
        <rect x={-370} y={-265} width={740} height={530} rx={10} fill="url(#paper)" stroke="#4f402a" strokeWidth={6} />
        <text x={0} y={-188} textAnchor="middle" fontFamily="Georgia,serif" fontSize={35} letterSpacing={2.2} fill="#33261a">THREE TAILOR RULES</text>
        <line x1={-325} y1={-156} x2={325} y2={-156} stroke="#8a7a5c" strokeWidth={3} />
        <text x={-322} y={-82} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">1. Never try on the coat after amber light</text>
        <text x={-322} y={-2} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">2. Never give your measurements in the workroom</text>
        <text x={-322} y={78} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">3. Never thread a needle you did not bring</text>
        <text x={0} y={185} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1.4} fill="#8c2b22">— ELEANOR FINCH, TAILOR</text>
        {/* Tarnished brass thimble weighting top-right corner */}
        <g transform="translate(275 -208) rotate(22)">
          <path d="M-20,26 L-15,-22 Q0,-34 15,-22 L20,26 Z" fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
          <ellipse cx={0} cy={26} rx={21} ry={7} fill="#8a6522" stroke="#241807" strokeWidth={3} />
          {[-8, 0, 8].map((dx) => (
            <circle key={dx} cx={dx} cy={-6} r={2.2} fill="#4d360d" />
          ))}
        </g>
      </g>
      <Lantern x={255} y={845} s={1.08} frame={frame} />
    </Base>
  );
};

const PatternsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const sway = Math.sin(frame * 0.055) * 6.5;
  const collarLift = Math.sin(frame * 0.06) * 8;
  return (
    <Base frame={frame} dur={dur} kind="patterns" fogOp={0.4}>
      <rect x={70} y={40} width={1780} height={970} fill="#14100c" stroke="#090604" strokeWidth={10} />
      {/* Overhead iron pattern rail */}
      <line x1={180} y1={175} x2={1740} y2={175} stroke="url(#castIron)" strokeWidth={14} />
      {/* Hanging stiff brown manila oaktag coat patterns */}
      {[340, 580, 1340, 1580].map((px, i) => {
        const rot = i === 3 ? sway : Math.sin(frame * 0.02 + i) * 1.4;
        return (
          <g key={i} transform={`translate(${px} 175) rotate(${rot})`}>
            <path d="M0,0 L0,44" stroke="url(#castIron)" strokeWidth={6} />
            <circle cx={0} cy={52} r={8} fill="#14100c" stroke="#5c462b" strokeWidth={4} />
            <path
              d="M-84,64 L-32,48 L0,72 L32,48 L84,64 L104,195 L68,205 L54,132 L54,325 L-54,325 L-54,132 L-68,205 L-104,195 Z"
              fill="url(#oaktagPaper)"
              stroke="#3b2916"
              strokeWidth={6}
            />
            <line x1={-34} y1={155} x2={34} y2={155} stroke="#5c4328" strokeWidth={3} strokeDasharray="8 6" />
            <text x={0} y={248} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} fill="#3b2916">{i === 3 ? "BLANK" : `PAT. 0${i + 1}`}</text>
          </g>
        );
      })}
      {/* Central rising dark wool coat silhouette with bright crawling silver seam */}
      <g transform={`translate(960 ${545 + collarLift})`}>
        <ellipse cx={0} cy={0} rx={290} ry={340} fill="url(#amberGlow)" opacity={0.56 * flicker(frame, 4.9)} />
        <path
          d="M-155,-165 L-55,-205 Q0,-155 55,-205 L155,-165 L195,95 L125,112 L105,-25 L108,245 L-108,245 L-105,-25 L-125,112 L-195,95 Z"
          fill="url(#woolCloth)"
          stroke="#0a0e16"
          strokeWidth={8}
        />
        <path
          d="M-128,-148 Q-45,-175 0,-138 Q45,-175 128,-148"
          fill="none"
          stroke="#eef6ff"
          strokeWidth={6}
          strokeDasharray="14 10"
          opacity={0.95}
        />
        <line x1={0} y1={-138} x2={0} y2={230} stroke="#dceaf7" strokeWidth={5} strokeDasharray="12 10" opacity={0.85} />
      </g>
      <Lantern x={235} y={855} s={1.14} frame={frame} />
      <Lantern x={1685} y={855} s={1.14} frame={frame} />
    </Base>
  );
};

const SewingScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.3);
  const pulseRing = (frame % 44) / 44;
  return (
    <Base frame={frame} dur={dur} kind="sewing" fogOp={0.4}>
      {/* Exterior timber siding of Chestnut Lane Tailor Shop at midnight */}
      <rect x={70} y={40} width={1780} height={970} fill="url(#timberSiding)" stroke="#0e0a07" strokeWidth={10} />
      {Array.from({ length: 15 }).map((_, i) => (
        <line key={i} x1={70} y1={95 + i * 58} x2={1850} y2={95 + i * 58} stroke="#19130e" strokeWidth={4} opacity={0.72} />
      ))}
      {/* Left-center flaring frosted shop window with rhythmic treadle pulse rings */}
      <g transform="translate(595 450)">
        <ellipse cx={0} cy={0} rx={420} ry={340} fill="url(#amberGlow)" opacity={0.65 * glow} />
        <FrostedShopWindow x={0} y={0} w={560} h={490} lit intensity={1.2} showSilhouettes frame={frame} />
        <ellipse cx={0} cy={12} rx={95 + pulseRing * 195} ry={65 + pulseRing * 135} fill="none" stroke="#ffe7b0" strokeWidth={4} opacity={(1 - pulseRing) * 0.68} />
      </g>
      {/* Right-center exterior bolted iron county notice box with embossed Charter Retirement Certificate */}
      <g transform="translate(1355 485)">
        <rect x={-320} y={-280} width={640} height={560} rx={12} fill="url(#castIron)" stroke="#090c11" strokeWidth={10} />
        <text x={0} y={-228} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={2.6} fill="#c9d5e2">BRONZE NOTICE FRAME</text>
        <g transform="translate(0 18)">
          <rect x={-278} y={-215} width={556} height={425} rx={6} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
          <text x={0} y={-162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={1.3} fill="#2b2116">CHARTER RETIREMENT CERTIFICATE</text>
          <line x1={-245} y1={-138} x2={245} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
          <text x={-236} y={-90} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">SITE: CHESTNUT LANE TAILOR</text>
          <text x={-236} y={-40} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">1907 GUILD CHARTER: REVOKED</text>
          <text x={-236} y={10} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">CLASS: TEXTILE ARCHIVE SPECIMEN</text>
          <text x={-236} y={60} fontFamily="Georgia,serif" fontSize={21} fill="#2f6630">NO FITTING REQUIRED</text>
          <g transform="rotate(-5 -15 135)">
            <rect x={-215} y={100} width={400} height={68} fill="none" stroke="#2f6630" strokeWidth={6} />
            <text x={-15} y={144} textAnchor="middle" fontFamily="Georgia,serif" fontSize={25} letterSpacing={1.4} fill="#2f6630">CHARTER RETIRED</text>
          </g>
        </g>
        <rect x={286} y={-30} width={44} height={74} rx={6} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
      </g>
      {/* Snowy stoop rail foreground with Thomas Whitaker's leather folio & brass county embosser */}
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

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="certificate" dawn fogOp={0.28}>
    {/* Quiet snow-lined Chestnut Lane at calm pewter dawn */}
    <path d="M-220,835 Q540,795 1120,840 Q1580,875 2120,820 L2120,1140 L-220,1140 Z" fill="#6f8399" opacity={0.86} />
    {/* Quiet unlit, dark winter tailor shop at dawn with sealed county notice box */}
    <TailorShopBuilding x={495} y={655} s={0.64} frame={frame} lit={false} sealed />
    {/* Dawn inspection inset showing motionless draped mannequin & dead-still beltless treadle */}
    <g transform="translate(970 775) rotate(-3)">
      <rect x={-188} y={-112} width={376} height={224} rx={10} fill="#1b2430" stroke="#475569" strokeWidth={6} />
      <DrapedMannequin x={-90} y={14} s={0.34} frame={frame} active={false} />
      <TreadleMachine x={66} y={24} s={0.38} frame={frame} active={false} />
      <text x={0} y={-68} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} letterSpacing={1.1} fill="#cbd5e1">STILL TREADLES &amp; QUIET FORMS</text>
      <text x={0} y={92} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} letterSpacing={1.1} fill="#94a3b8">NO FITTING AT DAWN</text>
      <g transform="translate(152 -88)">
        <circle cx={0} cy={0} r={34} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5d7b0" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Bramwell County Register Reclassification Certificate */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="BRAMWELL COUNTY REGISTER"
      lines={["CHESTNUT LANE TAILOR PARCEL", "RECLASSIFIED: TEXTILE ARCHIVE", "1907 GUILD CHARTER VACATED"]}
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
      case "tailorshop": return <TailorShopScene frame={frame} dur={dur} />;
      case "window": return <WindowScene frame={frame} dur={dur} />;
      case "mannequins": return <MannequinsScene frame={frame} dur={dur} />;
      case "workroom": return <WorkroomScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "rules": return <RulesScene frame={frame} dur={dur} />;
      case "patterns": return <PatternsScene frame={frame} dur={dur} />;
      case "sewing": return <SewingScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <TailorShopScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-tailorshop.webp")} style={{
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
