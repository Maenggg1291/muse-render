import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep30 — The Telegraph Office in Dusk Hollow Where Messages Arrive From Tomorrow.
// Night File 2.5D layered parallax fog/forest + shuttered January wooden telegraph office in southern Vermont.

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
  office: [-24, 22, 12, -12, 1.01, 1.1],
  poles: [26, -24, -10, 12, 1.01, 1.095],
  sounder: [-20, 22, -12, 10, 1.02, 1.11],
  tape: [22, -22, 10, -10, 1.01, 1.095],
  desk: [-18, 18, -8, 10, 1.01, 1.085],
  ledger: [18, -18, 12, -10, 1.01, 1.09],
  wires: [-24, 24, 16, -16, 1.02, 1.11],
  key: [16, -18, -14, 14, 1.02, 1.11],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.office;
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
    <radialGradient id="staticGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#d4ecff" stopOpacity="0.72" /><stop offset="55%" stopColor="#7eb8e8" stopOpacity="0.24" /><stop offset="100%" stopColor="#7eb8e8" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="clapboard" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#262d36" /><stop offset="50%" stopColor="#3c4652" /><stop offset="100%" stopColor="#1d232b" />
    </linearGradient>
    <linearGradient id="cedarWood" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#2b2017" /><stop offset="50%" stopColor="#493626" /><stop offset="100%" stopColor="#1f1710" />
    </linearGradient>
    <linearGradient id="mahogany" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4a281d" /><stop offset="52%" stopColor="#331a12" /><stop offset="100%" stopColor="#1c0d09" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f0cb75" /><stop offset="48%" stopColor="#c4933b" /><stop offset="100%" stopColor="#6e4d18" />
    </linearGradient>
    <linearGradient id="copperMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#df9166" /><stop offset="50%" stopColor="#a85c38" /><stop offset="100%" stopColor="#592e1b" />
    </linearGradient>
    <linearGradient id="ironMetal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1c222b" /><stop offset="48%" stopColor="#3c4654" /><stop offset="100%" stopColor="#161b22" />
    </linearGradient>
    <linearGradient id="greenGlass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#b9f2dc" /><stop offset="45%" stopColor="#4fa68c" /><stop offset="100%" stopColor="#1d4d42" />
    </linearGradient>
    <linearGradient id="jarGlass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#7fa3b8" stopOpacity="0.45" /><stop offset="50%" stopColor="#c9e2f0" stopOpacity="0.22" /><stop offset="100%" stopColor="#4e6f85" stopOpacity="0.5" />
    </linearGradient>
    <linearGradient id="iceGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#eef6ff" /><stop offset="55%" stopColor="#9ec2e6" /><stop offset="100%" stopColor="#5b82ab" />
    </linearGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ece2cb" /><stop offset="100%" stopColor="#cbbd9c" />
    </linearGradient>
    <linearGradient id="parchment" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f5edd8" /><stop offset="55%" stopColor="#e5d6b5" /><stop offset="100%" stopColor="#cbb88e" />
    </linearGradient>
    <linearGradient id="tapeCream" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f7efdc" /><stop offset="100%" stopColor="#dfd1b2" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 30, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(79);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 130 }) => {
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
  const rnd = mulberry32(202730);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={47} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={97} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep30 Dusk Hollow Telegraph Office Components ----------

const GlassInsulator: React.FC<{ x: number; y: number; s?: number; cracked?: boolean }> = ({ x, y, s = 1, cracked = false }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-12,18 L-16,4 Q-16,-16 0,-18 Q16,-16 16,4 L12,18 Z" fill="url(#greenGlass)" stroke="#13332c" strokeWidth={2.5} />
    <ellipse cx={0} cy={-4} rx={13} ry={4} fill="#b9f2dc" opacity={0.45} />
    {cracked && <path d="M-4,-14 L2,-2 L-3,12" fill="none" stroke="#e4fff5" strokeWidth={1.8} opacity={0.85} />}
  </g>
);

const TelegraphPole: React.FC<{ x: number; y: number; s: number; lean?: number; icicles?: boolean; snapped?: boolean; sway?: number; tagged?: boolean }> =
  ({ x, y, s, lean = 7, icicles = true, snapped = true, sway = 0, tagged = false }) => (
    <g transform={`translate(${x} ${y}) rotate(${lean}) scale(${s})`}>
      {/* Cedar trunk */}
      <polygon points="-16,-360 16,-360 24,260 -24,260" fill="url(#cedarWood)" stroke="#120d08" strokeWidth={6} />
      <line x1={-5} y1={-350} x2={-8} y2={250} stroke="#1c140e" strokeWidth={3} opacity={0.55} />
      {/* Upper crossarm */}
      <g transform="translate(0 -270) rotate(-6)">
        <rect x={-145} y={-14} width={290} height={26} rx={3} fill="url(#cedarWood)" stroke="#120d08" strokeWidth={5} />
        <rect x={-145} y={-16} width={290} height={8} rx={2} fill="#d2e1f0" opacity={0.88} />
        <line x1={-65} y1={12} x2={-14} y2={62} stroke="#2b2017" strokeWidth={8} />
        <line x1={65} y1={12} x2={14} y2={62} stroke="#2b2017" strokeWidth={8} />
        {[-120, -64, 64, 120].map((ix, i) => (
          <g key={i}>
            <rect x={ix - 4} y={-24} width={8} height={14} fill="#36281c" />
            <GlassInsulator x={ix} y={-34} s={0.82} cracked={i === 1 || i === 3} />
          </g>
        ))}
        {icicles && (
          <g opacity={0.85}>
            <polygon points="-128,12 -121,62 -114,12" fill="url(#iceGrad)" />
            <polygon points="-45,12 -39,54 -33,12" fill="url(#iceGrad)" />
            <polygon points="48,12 55,66 62,12" fill="url(#iceGrad)" />
            <polygon points="112,12 119,56 126,12" fill="url(#iceGrad)" />
          </g>
        )}
        {snapped && (
          <g>
            <path d={`M-120,-30 Q${-138 + sway},45 ${-108 + sway * 1.6},135`} fill="none" stroke="#85573c" strokeWidth={4} strokeLinecap="round" />
            <path d={`M120,-30 Q${136 + sway},60 ${104 + sway * 1.8},162`} fill="none" stroke="#85573c" strokeWidth={4} strokeLinecap="round" />
          </g>
        )}
      </g>
      {/* Lower crossarm */}
      <g transform="translate(0 -185) rotate(4)">
        <rect x={-110} y={-12} width={220} height={22} rx={3} fill="url(#cedarWood)" stroke="#120d08" strokeWidth={5} />
        <rect x={-110} y={-14} width={220} height={7} rx={2} fill="#d2e1f0" opacity={0.84} />
        {[-82, 82].map((ix, i) => (
          <GlassInsulator key={i} x={ix} y={-26} s={0.74} cracked={i === 0} />
        ))}
        {snapped && (
          <path d={`M82,-22 Q${100 + sway * 1.2},52 ${76 + sway * 1.5},126`} fill="none" stroke="#754c34" strokeWidth={3.5} strokeLinecap="round" />
        )}
      </g>
      {tagged && (
        <g transform="translate(36 45) rotate(-5)">
          <path d="M-24,-18 Q-6,-18 0,0" fill="none" stroke="#d5e2f0" strokeWidth={3.5} />
          <rect x={-46} y={0} width={92} height={52} rx={7} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={4} />
          <text x={0} y={24} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#170c07">COUNTY</text>
          <text x={0} y={42} textAnchor="middle" fontFamily="Georgia,serif" fontSize={13} fill="#fff0d4">SILENT LINE</text>
        </g>
      )}
    </g>
  );

const TelegraphOfficeBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean }> =
  ({ x, y, s, frame, lit = true }) => {
    const glow = flicker(frame, 4.1);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Stone foundation */}
        <rect x={-340} y={176} width={680} height={64} fill="#252c36" stroke="#10151c" strokeWidth={7} />
        {/* Weathered single-story clapboard body */}
        <rect x={-330} y={-175} width={660} height={355} fill="url(#clapboard)" stroke="#10151c" strokeWidth={9} />
        {Array.from({ length: 14 }).map((_, i) => (
          <line key={i} x1={-326} y1={-150 + i * 25} x2={326} y2={-150 + i * 25} stroke="#1a2029" strokeWidth={3} opacity={0.75} />
        ))}
        {/* Steep snow-weighted gable roof */}
        <polygon points="-395,-172 0,-405 395,-172" fill="#1b222c" stroke="#0d1117" strokeWidth={9} />
        <polygon points="-406,-178 0,-420 406,-178 380,-156 0,-384 -380,-156" fill="#cddbea" opacity={0.93} />
        {/* Cold iron stovepipe */}
        <rect x={210} y={-445} width={34} height={150} fill="#1b2129" stroke="#0b0f14" strokeWidth={5} />
        <rect x={200} y={-458} width={54} height={15} rx={3} fill="#363e4a" stroke="#0b0f14" strokeWidth={4} />
        {/* Wooden eave station sign */}
        <rect x={-165} y={-236} width={330} height={54} rx={5} fill="#241a13" stroke="#0e0a07" strokeWidth={6} />
        <text x={0} y={-200} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={3} fill="#d9cfb8">DUSK HOLLOW</text>
        {/* Severed black lead-in cable dangling from eave insulator */}
        <GlassInsulator x={-345} y={-188} s={0.9} cracked />
        <path d="M-345,-172 Q-382,-85 -352,8 Q-332,68 -364,132" fill="none" stroke="#181b20" strokeWidth={8} strokeLinecap="round" />
        <path d="M-364,132 L-355,148 M-364,132 L-374,146" stroke="#c97a4b" strokeWidth={3} strokeLinecap="round" />
        {/* Protruding bay telegraph window on right with bolted shutters */}
        <polygon points="28,-115 268,-115 294,-88 294,132 2,132 2,-88" fill="#2c3440" stroke="#10151c" strokeWidth={7} />
        {lit && <circle cx={148} cy={12} r={205} fill="url(#amberGlow)" opacity={0.65 * glow} />}
        {/* Bay window panes + shutter slats with amber light leaking through */}
        <rect x={32} y={-76} width={232} height={174} fill={lit ? "#ffb84d" : "#121a24"} opacity={lit ? 0.9 * glow : 0.95} stroke="#0f141c" strokeWidth={7} />
        {Array.from({ length: 7 }).map((_, i) => (
          <rect key={i} x={36} y={-72 + i * 24} width={224} height={18} fill="#2a2018" stroke="#120d09" strokeWidth={2.5} transform={i === 3 ? "rotate(-1.4 148 0)" : undefined} />
        ))}
        <rect x={14} y={96} width={268} height={16} fill="#cbd9e8" opacity={0.86} />
        {/* Swollen pine front door on left with frosted stoop and brass padlock */}
        <rect x={-236} y={-78} width={152} height={254} fill="#2b2017" stroke="#0f0b08" strokeWidth={8} />
        <rect x={-214} y={-52} width={108} height={86} fill="#1f1711" stroke="#120d09" strokeWidth={5} />
        <rect x={-214} y={56} width={108} height={96} fill="#1f1711" stroke="#120d09" strokeWidth={5} />
        <rect x={-106} y={44} width={20} height={26} rx={4} fill="url(#brassMetal)" stroke="#140d07" strokeWidth={3} />
        {/* Frosted wooden stoop & cracked bottom step */}
        <rect x={-266} y={176} width={212} height={28} fill="#3c2d20" stroke="#120d09" strokeWidth={5} />
        <rect x={-282} y={204} width={244} height={28} fill="#33261b" stroke="#120d09" strokeWidth={5} />
        <rect x={-264} y={174} width={208} height={8} fill="#d2e0ee" opacity={0.85} />
      </g>
    );
  };

const BrassSounderUnit: React.FC<{ x: number; y: number; s: number; frame: number; active?: boolean; frantic?: boolean }> =
  ({ x, y, s, frame, active = true, frantic = false }) => {
    const rate = frantic ? 0.55 : 0.24;
    const clickDown = active ? (Math.sin(frame * rate) + Math.sin(frame * rate * 2.3) > 0.35 ? 1 : 0) : 0;
    const leverAngle = clickDown ? 6.5 : -4.5;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {active && <circle cx={0} cy={-40} r={220} fill="url(#amberGlow)" opacity={(frantic ? 0.65 : 0.38) * pulse(frame, 2.2)} />}
        {/* Oak resonator base */}
        <rect x={-220} y={44} width={440} height={64} rx={8} fill="url(#mahogany)" stroke="#120a07" strokeWidth={7} />
        <rect x={-236} y={96} width={472} height={24} rx={5} fill="#26140e" stroke="#0d0705" strokeWidth={6} />
        {/* Brass baseplate */}
        <rect x={-188} y={22} width={376} height={26} rx={4} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={5} />
        {/* Bare uncoupled binding posts at left & right */}
        {[-158, 158].map((bx, i) => (
          <g key={i} transform={`translate(${bx} 10)`}>
            <rect x={-12} y={-24} width={24} height={36} rx={4} fill="url(#copperMetal)" stroke="#26140c" strokeWidth={4} />
            <circle cx={0} cy={-28} r={14} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={4} />
          </g>
        ))}
        {/* Twin copper-wound electromagnet coils */}
        {[-52, 42].map((cx, i) => (
          <g key={i} transform={`translate(${cx} -46)`}>
            <rect x={-32} y={-44} width={64} height={110} rx={6} fill="url(#copperMetal)" stroke="#29150c" strokeWidth={5} />
            {Array.from({ length: 7 }).map((__, r) => (
              <line key={r} x1={-28} y1={-32 + r * 14} x2={28} y2={-32 + r * 14} stroke="#5e2e18" strokeWidth={2.5} opacity={0.75} />
            ))}
            <rect x={-36} y={-50} width={72} height={12} rx={3} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={3} />
            <rect x={-36} y={62} width={72} height={12} rx={3} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={3} />
          </g>
        ))}
        {/* Brass sounder yoke & anvil frame */}
        <rect x={92} y={-148} width={26} height={170} rx={4} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={5} />
        <rect x={-118} y={-148} width={236} height={20} rx={4} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={5} />
        <rect x={-118} y={-148} width={22} height={68} rx={4} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={4} />
        {/* Animated hinged brass armature lever */}
        <g transform={`translate(-106 -104) rotate(${leverAngle})`}>
          <rect x={-18} y={-12} width={266} height={24} rx={5} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={5} />
          <rect x={30} y={10} width={128} height={16} rx={3} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={4} />
          <circle cx={0} cy={0} r={10} fill="#3d2c11" stroke="#f0cb75" strokeWidth={3} />
          <rect x={208} y={-28} width={16} height={46} rx={3} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={4} />
        </g>
        {/* Subtle click spark ring when snapping down */}
        {clickDown === 1 && (
          <circle cx={104} cy={-96} r={22} fill="none" stroke="#ffd27d" strokeWidth={4} opacity={0.75} />
        )}
      </g>
    );
  };

const PaperRegisterUnit: React.FC<{ x: number; y: number; s: number; frame: number; speed?: number }> =
  ({ x, y, s, frame, speed = 1.6 }) => {
    const rot = (frame * speed) % 360;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Mahogany base */}
        <rect x={-185} y={96} width={370} height={42} rx={6} fill="url(#mahogany)" stroke="#120a07" strokeWidth={6} />
        {/* Brass register side-plates */}
        <rect x={-148} y={-110} width={296} height={206} rx={10} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={7} />
        <rect x={-124} y={-88} width={248} height={162} rx={6} fill="#30210e" stroke="#6e4d18" strokeWidth={4} />
        {/* Rotating paper feed reel mounted above */}
        <g transform={`translate(-46 -178) rotate(${rot})`}>
          <circle cx={0} cy={0} r={88} fill="url(#tapeCream)" stroke="#8c7a5b" strokeWidth={6} />
          <circle cx={0} cy={0} r={62} fill="none" stroke="#c9b896" strokeWidth={4} />
          <circle cx={0} cy={0} r={34} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={5} />
          <line x1={-34} y1={0} x2={34} y2={0} stroke="#291c09" strokeWidth={5} />
          <line x1={0} y1={-34} x2={0} y2={34} stroke="#291c09" strokeWidth={5} />
        </g>
        {/* Internal brass gear wheels */}
        <g transform={`translate(-48 -8) rotate(${-rot * 1.4})`}>
          <circle cx={0} cy={0} r={44} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={5} />
          <circle cx={0} cy={0} r={14} fill="#261b0b" />
        </g>
        <g transform={`translate(56 -12) rotate(${rot * 1.8})`}>
          <circle cx={0} cy={0} r={36} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={5} />
          <circle cx={0} cy={0} r={11} fill="#261b0b" />
        </g>
        {/* Slack uncoiled winding crank hanging motionless on left */}
        <line x1={-148} y1={-4} x2={-205} y2={58} stroke="url(#ironMetal)" strokeWidth={11} strokeLinecap="round" />
        <circle cx={-208} cy={62} r={14} fill="#362216" stroke="#0d0705" strokeWidth={4} />
        {/* Front tape exit slit */}
        <rect x={128} y={-24} width={26} height={58} rx={4} fill="#140d06" stroke="#291c09" strokeWidth={4} />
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
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={29} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 10 148)">
        <rect x={-255} y={108} width={530} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={10} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep30 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "OFFICE" },
    { x: 775, y: 308, r: 2, label: "SOUNDER" },
    { x: 1145, y: 335, r: -2, label: "TAPE" },
    { x: 1515, y: 308, r: 2.5, label: "LEDGER" },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={48} letterSpacing={4} fill="#e8dfc8">CASE FILE - MESSAGES FROM TOMORROW</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && <g transform="translate(0 36) scale(0.26)"><TelegraphOfficeBuilding x={0} y={0} s={1} frame={frame} /></g>}
            {i === 1 && <g transform="translate(0 18) scale(0.45)"><BrassSounderUnit x={0} y={0} s={1} frame={frame} active /></g>}
            {i === 2 && (
              <g>
                <g transform="translate(-44 46) scale(0.32)"><PaperRegisterUnit x={0} y={0} s={1} frame={frame} /></g>
                <path d="M2,38 Q56,28 116,58 L116,86 Q56,56 2,66 Z" fill="url(#tapeCream)" stroke="#756343" strokeWidth={2.5} />
                <text x={60} y={64} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} fill="#223052">JAN 8</text>
              </g>
            )}
            {i === 3 && (
              <g transform="translate(0 2) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="DUSK HOLLOW LOG" lines={["JAN 7, 1973 - M. COLE", "JAN 8, 2027 - TOMORROW", "OPERATOR: ______"]} stamp="DO NOT REPLY" />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={2.5} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={1.5} fill="#33261a">HARLAN STROUD&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={25} fill="#2d334c">1. Never read tomorrow&apos;s tape aloud</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={25} fill="#2d334c">2. Never tap the key after dark</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={25} fill="#2d334c">3. Never tear tape before its date</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={closing ? 28 : 32} letterSpacing={1.2} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "SILENT-LINE MONUMENT FILED" : "DO NOT ANSWER THE KEY"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const OfficeScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="office" fogOp={0.46} moonX={1580}>
    {/* Snow-banked spruce lane leading up to the telegraph office */}
    <path d="M-220,975 Q320,860 720,815 L1120,815 Q1540,865 2120,965 L2120,1140 L-220,1140 Z" fill="#8298b0" opacity={0.85} />
    <path d="M120,1040 Q480,915 785,840 L965,840 Q720,930 520,1080 Z" fill="#b8cbe0" opacity={0.55} />
    {/* Leaning terminal cedar pole beside the office */}
    <TelegraphPole x={520} y={620} s={0.94} lean={-8} icicles snapped />
    {/* Shuttered wooden Dusk Hollow Telegraph Office */}
    <TelegraphOfficeBuilding x={1155} y={640} s={1.06} frame={frame} lit />
    {/* Surveyor's storm lantern along the lane */}
    <Lantern x={305} y={885} s={1.1} frame={frame} />
  </Base>
);

const PolesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const orbit = frame * 0.013;
  const orbX = 1040 + Math.cos(orbit) * 330;
  const orbY = 770 + Math.sin(orbit) * 68;
  const orbPulse = pulse(frame, 3.1);
  return (
    <Base frame={frame} dur={dur} kind="poles" fogOp={0.5} moonX={1490}>
      {/* Wide unmarked snowdrifts beneath the dead telegraph route */}
      <path d="M-220,835 Q460,765 1020,795 Q1540,825 2120,765 L2120,1140 L-220,1140 Z" fill="#8ea3ba" opacity={0.86} />
      <ellipse cx={1040} cy={835} rx={440} ry={78} fill="#b7cae0" opacity={0.34} />
      {/* Distant unlit telegraph office silhouette along the upper spruce bend */}
      <g transform="translate(1545 645) scale(0.28)" opacity={0.82}>
        <TelegraphOfficeBuilding x={0} y={0} s={1} frame={frame} lit={false} />
      </g>
      {/* Receding row of leaning ice-crusted cedar telegraph poles */}
      <TelegraphPole x={1350} y={650} s={0.42} lean={9} icicles={false} snapped={false} />
      <TelegraphPole x={1125} y={650} s={0.58} lean={-7} icicles snapped />
      <TelegraphPole x={850} y={635} s={0.8} lean={8} icicles snapped />
      <TelegraphPole x={535} y={620} s={1.06} lean={-6} icicles snapped />
      {/* Sagging dead copper span between foreground poles stopping cleanly at third pole */}
      <path d="M405,304 Q685,435 815,405" fill="none" stroke="#85573c" strokeWidth={4} opacity={0.88} />
      <path d="M645,320 Q795,442 938,418" fill="none" stroke="#6e462f" strokeWidth={3.5} opacity={0.82} />
      <path d="M938,418 Q1035,490 1072,462" fill="none" stroke="#85573c" strokeWidth={3.5} opacity={0.84} />
      {/* Solitary disembodied amber lantern glow circling across the unmarked snow */}
      <ellipse cx={orbX} cy={orbY + 52} rx={96} ry={22} fill="url(#amberGlow)" opacity={0.48 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={118} fill="url(#amberGlow)" opacity={0.84 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={22} fill="#ffe9b0" opacity={0.95 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={10} fill="#ffffff" opacity={0.9} />
      <Lantern x={285} y={890} s={1.1} frame={frame} />
    </Base>
  );
};

const SounderScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="sounder" fogOp={0.42}>
    {/* Dark wooden interior wall of the shuttered telegraph booth */}
    <rect x={110} y={85} width={1700} height={875} fill="#151412" stroke="#0a0908" strokeWidth={10} />
    {Array.from({ length: 18 }).map((_, i) => (
      <line key={i} x1={155 + i * 94} y1={85} x2={155 + i * 94} y2={960} stroke="#241e18" strokeWidth={4} opacity={0.75} />
    ))}
    {/* Shuttered bay window above the counter with thin night-blue slits */}
    <rect x={545} y={135} width={830} height={240} fill="#0e2238" stroke="#0b0908" strokeWidth={9} />
    {Array.from({ length: 7 }).map((_, i) => (
      <rect key={i} x={553} y={143 + i * 33} width={814} height={26} fill="#261d15" stroke="#100c08" strokeWidth={3} />
    ))}
    {/* Oak recessed bay counter */}
    <rect x={110} y={555} width={1700} height={58} fill="url(#mahogany)" stroke="#110a07" strokeWidth={7} />
    <rect x={110} y={613} width={1700} height={347} fill="#120f0d" stroke="#0a0807" strokeWidth={6} />
    {/* Four cracked dry glass wet-cell battery jars beneath the shelf crusted with white salt */}
    {[615, 815, 1015, 1215].map((jx, i) => (
      <g key={i} transform={`translate(${jx} 765)`}>
        <rect x={-58} y={-92} width={116} height={175} rx={12} fill="url(#jarGlass)" stroke="#628096" strokeWidth={4} />
        {/* Pale chalky evaporated salt crust */}
        <path d="M-54,48 Q-18,32 14,44 Q42,35 54,50 L54,80 L-54,80 Z" fill="#e5ecee" opacity={0.82} />
        <ellipse cx={0} cy={-92} rx={54} ry={12} fill="#88a7bd" opacity={0.4} stroke="#5c798f" strokeWidth={3} />
        {/* Dry hanging copper zinc plates & fracture lines */}
        <rect x={-16} y={-88} width={32} height={116} fill="#4f3322" opacity={0.78} />
        <path d="M-28,-54 L-8,-8 L-22,38" fill="none" stroke="#d8ecfa" strokeWidth={2.5} opacity={0.78} />
      </g>
    ))}
    {/* Uncoupled bare wall wires curling empty above the counter */}
    <path d="M360,375 Q410,455 468,472" fill="none" stroke="#85573c" strokeWidth={5} strokeLinecap="round" />
    <path d="M1560,375 Q1505,458 1442,476" fill="none" stroke="#85573c" strokeWidth={5} strokeLinecap="round" />
    {/* Self-clicking antique brass Morse sounder centered on the counter */}
    <BrassSounderUnit x={965} y={452} s={1.18} frame={frame} active />
    <Lantern x={315} y={515} s={1.06} frame={frame} />
  </Base>
);

const TapeScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const scroll = (frame * 1.4) % 120;
  return (
    <Base frame={frame} dur={dur} kind="tape" fogOp={0.42}>
      {/* Dark interior wood wall & sloping counter */}
      <rect x={110} y={85} width={1700} height={875} fill="#141311" stroke="#090807" strokeWidth={10} />
      <polygon points="110,960 1810,960 1740,565 180,565" fill="url(#mahogany)" stroke="#110a07" strokeWidth={7} />
      <line x1={165} y1={665} x2={1755} y2={665} stroke="#21100b" strokeWidth={4} />
      <line x1={140} y1={785} x2={1780} y2={785} stroke="#21100b" strokeWidth={4} />
      {/* Background sounder clicking steadily */}
      <BrassSounderUnit x={1445} y={485} s={0.78} frame={frame} active />
      {/* Brass paper-tape register feeding tape from left-center */}
      <PaperRegisterUnit x={475} y={525} s={1.12} frame={frame} speed={1.5} />
      {/* Flowing cream paper tape ribbon printed with tomorrow's predictions */}
      <path d="M628,510 Q860,492 1060,575 Q1285,668 1595,622 L1625,738 Q1285,786 1040,690 Q845,612 624,625 Z" fill="url(#tapeCream)" stroke="#7a6849" strokeWidth={5} />
      {/* Animated indigo Morse dots & dashes + plain-letter heading along ribbon */}
      <g fill="#223257" opacity={0.92}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const t = i * 95 + (scroll % 95);
          const bx = 665 + t * 0.92;
          const by = 545 + Math.sin(bx * 0.0045) * 48;
          return bx < 1560 ? (
            <g key={i}>
              <circle cx={bx} cy={by} r={5} />
              <rect x={bx + 14} y={by - 4} width={28} height={8} rx={3} />
              <circle cx={bx + 54} cy={by} r={5} />
            </g>
          ) : null;
        })}
      </g>
      {/* Legible tomorrow-dated message band on wide foreground curl */}
      <g transform="translate(1155 688) rotate(5)">
        <rect x={-325} y={-44} width={650} height={88} rx={4} fill="url(#tapeCream)" stroke="#7a6849" strokeWidth={4} />
        <text x={0} y={-8} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={2} fill="#1f2e52">JAN 8 — BEFORE SUNSET</text>
        <text x={0} y={26} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.2} fill="#3c4b6e">CEDAR BOUGH · PORCH HOOK · BOOT HEEL</text>
      </g>
      <Lantern x={275} y={845} s={1.08} frame={frame} />
    </Base>
  );
};

const DeskScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const chairSway = Math.sin(frame * 0.045) * 1.8;
  return (
    <Base frame={frame} dur={dur} kind="desk" fogOp={0.44}>
      {/* Timber station wall */}
      <rect x={110} y={85} width={1700} height={875} fill="#151412" stroke="#0a0908" strokeWidth={10} />
      {Array.from({ length: 16 }).map((_, i) => (
        <line key={i} x1={170 + i * 102} y1={85} x2={170 + i * 102} y2={960} stroke="#231d17" strokeWidth={4} opacity={0.72} />
      ))}
      {/* Wall switchboard panel on right with unplugged braided green cloth cords */}
      <rect x={1360} y={165} width={355} height={415} rx={8} fill="#261c15" stroke="#0f0a07" strokeWidth={7} />
      <text x={1537} y={210} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={2.5} fill="#c4b597">SWITCHBOARD</text>
      {Array.from({ length: 12 }).map((_, i) => (
        <circle key={i} cx={1418 + (i % 4) * 78} cy={258 + Math.floor(i / 4) * 58} r={11} fill="url(#brassMetal)" stroke="#120c08" strokeWidth={3} />
      ))}
      {[1418, 1496, 1574, 1652].map((cx, i) => (
        <g key={i}>
          <path d={`M${cx},440 Q${cx - 18 + i * 8},545 ${cx + (i % 2 === 0 ? 12 : -14)},635`} fill="none" stroke="#2d5742" strokeWidth={9} strokeLinecap="round" />
          <rect x={cx + (i % 2 === 0 ? 6 : -20)} y={630} width={12} height={28} rx={3} fill="url(#brassMetal)" stroke="#171007" strokeWidth={2.5} />
        </g>
      ))}
      {/* Mahogany operator's desk & wooden pigeonholes stuffed with yellowed forms */}
      <rect x={250} y={255} width={980} height={265} fill="url(#mahogany)" stroke="#120a07" strokeWidth={8} />
      {[445, 640, 835, 1030].map((px, i) => (
        <line key={i} x1={px} y1={255} x2={px} y2={520} stroke="#1a0d09" strokeWidth={7} />
      ))}
      <line x1={250} y1={388} x2={1230} y2={388} stroke="#1a0d09" strokeWidth={7} />
      {[275, 470, 665, 860, 1055].map((fx, i) => (
        <g key={i}>
          <rect x={fx} y={288} width={145} height={92} fill="url(#paper)" stroke="#6e5d40" strokeWidth={3} />
          <rect x={fx + 8} y={418} width={138} height={92} fill="url(#parchment)" stroke="#6e5d40" strokeWidth={3} />
        </g>
      ))}
      {/* Desk surface & dark leather blotter pad */}
      <polygon points="180,765 1300,765 1230,520 250,520" fill="url(#mahogany)" stroke="#120a07" strokeWidth={8} />
      <rect x={180} y={765} width={1120} height={195} fill="#24130d" stroke="#110906" strokeWidth={7} />
      <polygon points="465,725 1035,725 995,555 505,555" fill="#18222e" stroke="#0c121a" strokeWidth={5} />
      {/* Brass rotary date stamp frozen on Jan 7 1973 & empty ceramic inkwell */}
      <g transform="translate(370 615)">
        <rect x={-34} y={-24} width={68} height={46} rx={5} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
        <rect x={-12} y={-68} width={24} height={46} rx={8} fill="#261710" stroke="#0e0805" strokeWidth={4} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#1f1408">JAN 7 73</text>
      </g>
      <g transform="translate(1115 610)">
        <rect x={-36} y={-18} width={72} height={44} rx={8} fill="#2b3642" stroke="#11171f" strokeWidth={4} />
        <circle cx={0} cy={-18} r={18} fill="#11161c" stroke="#536578" strokeWidth={3} />
      </g>
      {/* Fresh cream dispatch envelope addressed to tomorrow + bone paper-folder */}
      <g transform="translate(755 642) rotate(-3)">
        <rect x={-148} y={-64} width={296} height={128} rx={4} fill="url(#parchment)" stroke="#5c4c34" strokeWidth={4} />
        <polyline points="-148,-64 0,10 148,-64" fill="none" stroke="#857354" strokeWidth={3.5} />
        <text x={0} y={38} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.5} fill="#23304f">TO: JAN 8 (TOMORROW)</text>
      </g>
      <rect x={928} y={662} width={154} height={16} rx={7} fill="#efe7d3" stroke="#75684d" strokeWidth={3} transform="rotate(14 1005 670)" />
      {/* Empty wooden swivel chair gently creaking in right foreground */}
      <g transform={`translate(1485 835) rotate(${chairSway})`}>
        <ellipse cx={0} cy={-38} rx={115} ry={34} fill="#362216" stroke="#120b07" strokeWidth={6} />
        <path d="M-98,-44 Q-105,-185 0,-198 Q105,-185 98,-44" fill="none" stroke="#452c1d" strokeWidth={18} strokeLinecap="round" />
        {[-58, -20, 20, 58].map((sx, i) => (
          <line key={i} x1={sx} y1={-46} x2={sx * 0.85} y2={-184} stroke="#362216" strokeWidth={9} />
        ))}
        <rect x={-16} y={-4} width={32} height={110} fill="url(#ironMetal)" />
      </g>
      <Lantern x={295} y={855} s={1.08} frame={frame} />
    </Base>
  );
};

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.38}>
    {/* Mahogany station desk backdrop */}
    <rect x={140} y={130} width={1640} height={810} fill="#181310" stroke="#0c0907" strokeWidth={10} />
    <rect x={170} y={640} width={1580} height={290} fill="url(#mahogany)" stroke="#120a07" strokeWidth={8} />
    <line x1={170} y1={720} x2={1750} y2={720} stroke="#21100b" strokeWidth={4} />
    <line x1={170} y1={815} x2={1750} y2={815} stroke="#21100b" strokeWidth={4} />
    {/* Open canvas-bound Dusk Hollow Station Ledger */}
    <g transform="translate(725 485) rotate(-2)">
      <rect x={-460} y={-250} width={920} height={500} rx={12} fill="#36322b" stroke="#14110e" strokeWidth={8} />
      <rect x={-436} y={-230} width={432} height={460} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-230} width={432} height={460} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-230} x2={0} y2={230} stroke="#6e5e44" strokeWidth={7} />
      <text x={-220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={25} letterSpacing={1.8} fill="#33261a">DUSK HOLLOW LEDGER</text>
      <text x={220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={25} letterSpacing={1.8} fill="#46566e">TOMORROW ENTRIES</text>
      {["DEC 1972 - ROAD ICE", "JAN 4, 1973 - CLEAR", "JAN 7, 1973 - M. COLE", "REPLIED AFTER DARK", "OFFICE SHUTTERED"].map((l, i) => (
        <g key={i}>
          <line x1={-405} y1={-118 + i * 64} x2={-35} y2={-118 + i * 64} stroke="#b3a37f" strokeWidth={2} />
          <text x={-398} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={23} fill={i >= 2 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["JAN 8, 1981 - UNREAD", "JAN 8, 2004 - UNREAD", "JAN 8, 2026 - UNREAD", "JAN 8, 2027 - TOMORROW", "OPERATOR: __________"].map((l, i) => (
        <g key={i}>
          <line x1={35} y1={-118 + i * 64} x2={405} y2={-118 + i * 64} stroke="#b3a894" strokeWidth={2} />
          <text x={42} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={22} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Harlan Stroud's three rules card weighted by green glass telegraph insulator */}
    <g transform="translate(1455 470) rotate(3)">
      <rect x={-235} y={-195} width={470} height={390} rx={8} fill="url(#paper)" stroke="#4f402a" strokeWidth={5} />
      <text x={0} y={-132} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2} fill="#33261a">THREE RULES</text>
      <line x1={-200} y1={-106} x2={200} y2={-106} stroke="#8a7a5c" strokeWidth={3} />
      <text x={-198} y={-44} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">1. Never read tape aloud</text>
      <text x={-198} y={18} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">2. Never tap key at night</text>
      <text x={-198} y={80} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">3. Never tear before date</text>
      <text x={0} y={152} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} fill="#8c2b22">— HARLAN STROUD</text>
      <g transform="translate(105 -168)">
        <GlassInsulator x={0} y={0} s={2.1} cracked />
      </g>
    </g>
    <Lantern x={275} y={825} s={1.08} frame={frame} />
  </Base>
);

const WiresScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const sway = Math.sin(frame * 0.085) * 24;
  const tightOrbit = frame * 0.032;
  const orbX = 960 + Math.cos(tightOrbit) * 145;
  const orbY = 635 + Math.sin(tightOrbit) * 28;
  const statOp = 0.35 + 0.45 * Math.abs(Math.sin(frame * 0.25));
  return (
    <Base frame={frame} dur={dur} kind="wires" fogOp={0.52} moonX={1480}>
      {/* Outside view through bay window: leaning poles with unnaturally swaying severed wires */}
      <TelegraphPole x={640} y={530} s={0.84} lean={-7} icicles snapped sway={sway} />
      <TelegraphPole x={1275} y={545} s={0.78} lean={8} icicles snapped sway={-sway} />
      {/* Static frost glints humming along the dead copper wires */}
      <circle cx={540 + sway * 0.5} cy={385} r={55} fill="url(#staticGlow)" opacity={statOp} />
      <circle cx={1360 - sway * 0.5} cy={410} r={55} fill="url(#staticGlow)" opacity={statOp} />
      {/* Tightly circling amber lantern glow hovering directly beneath the window */}
      <ellipse cx={orbX} cy={orbY + 42} rx={92} ry={20} fill="url(#amberGlow)" opacity={0.55 * pulse(frame, 1.4)} />
      <circle cx={orbX} cy={orbY} r={126} fill="url(#amberGlow)" opacity={0.9 * pulse(frame, 1.4)} />
      <circle cx={orbX} cy={orbY} r={24} fill="#ffebba" opacity={0.95} />
      {/* Dark interior shutter frame boxing the window view */}
      <rect x={-120} y={-80} width={520} height={1160} fill="#14110f" stroke="#080706" strokeWidth={10} />
      <rect x={1520} y={-80} width={520} height={1160} fill="#14110f" stroke="#080706" strokeWidth={10} />
      <rect x={390} y={-80} width={1140} height={210} fill="#14110f" stroke="#080706" strokeWidth={10} />
      {/* Crooked interior shutter slats across upper window */}
      {[140, 205, 270].map((sy, i) => (
        <rect key={i} x={398} y={sy} width={1124} height={24} fill="#241c14" stroke="#0c0907" strokeWidth={4} opacity={0.88} />
      ))}
      {/* Interior desk sill with frantic looping coils of paper tape spilling across foreground */}
      <rect x={360} y={715} width={1200} height={365} fill="url(#mahogany)" stroke="#110a07" strokeWidth={8} />
      {[0, 1, 2, 3].map((i) => {
        const shift = Math.sin(frame * 0.14 + i * 1.4) * 10;
        return (
          <path
            key={i}
            d={`M${430 + i * 240},745 Q${545 + i * 240 + shift},678 ${660 + i * 240},765 Q${740 + i * 240 - shift},865 ${560 + i * 240},895`}
            fill="none"
            stroke="url(#tapeCream)"
            strokeWidth={26}
            strokeLinecap="round"
            opacity={0.92}
          />
        );
      })}
      <Lantern x={295} y={850} s={1.06} frame={frame} />
    </Base>
  );
};

const KeyScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const keyWarmth = pulse(frame, 4.7);
  const tapeJitter = Math.sin(frame * 0.45) * 2.5;
  return (
    <Base frame={frame} dur={dur} kind="key" fogOp={0.44}>
      {/* Dramatic close-up across the mahogany telegraph counter */}
      <rect x={100} y={85} width={1720} height={875} fill="#14110f" stroke="#090706" strokeWidth={10} />
      <polygon points="100,960 1820,960 1750,515 170,515" fill="url(#mahogany)" stroke="#110a07" strokeWidth={8} />
      {/* Racing cream paper tape coils on left reading Caleb Mercer's name */}
      <g transform={`translate(0 ${tapeJitter})`}>
        <path d="M190,625 Q435,545 645,655 Q810,745 615,835 L185,845 Z" fill="url(#tapeCream)" stroke="#7a6849" strokeWidth={5} />
        <g transform="translate(455 715) rotate(-4)">
          <text x={0} y={-22} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={1.8} fill="#1f2e52">JAN 8 — CALEB MERCER</text>
          <text x={0} y={14} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1} fill="#8c2b22">ANSWERS KEY BEFORE SUNSET</text>
          <text x={0} y={46} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19} letterSpacing={1.4} fill="#3c4b6e">CIRCUIT RENEWED · — · —</text>
        </g>
      </g>
      {/* Heavy antique brass telegraph sending key — warm aura, completely untouched */}
      <g transform="translate(965 675)">
        <circle cx={45} cy={-36} r={175} fill="url(#amberGlow)" opacity={0.56 * keyWarmth} />
        {/* Beveled oak mounting plinth */}
        <rect x={-175} y={32} width={350} height={58} rx={8} fill="#26140d" stroke="#0e0705" strokeWidth={6} />
        {/* Brass baseplate & trunnion posts */}
        <rect x={-148} y={12} width={296} height={26} rx={5} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={5} />
        <rect x={-112} y={-36} width={28} height={52} rx={4} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={4} />
        <rect x={-18} y={-52} width={36} height={68} rx={4} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={4} />
        {/* Brass key lever arm sitting OPEN (untouched, never depressed) */}
        <g transform="rotate(-7 0 -34)">
          <rect x={-124} y={-46} width={256} height={20} rx={5} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={5} />
          {/* Round black rubber finger knob with eerie warm rim */}
          <ellipse cx={116} cy={-54} rx={48} ry={20} fill="#181c22" stroke="#ffb84d" strokeWidth={4} opacity={0.95} />
          <ellipse cx={116} cy={-62} rx={36} ry={13} fill="#2b313b" />
        </g>
        {/* Circuit-closer brass lever left OPEN */}
        <path d="M-92,16 L-145,-4" stroke="url(#brassMetal)" strokeWidth={9} strokeLinecap="round" />
      </g>
      {/* Wax-sealed county archive canister holding the intact unbroken paper spool on right */}
      <g transform="translate(1455 595)">
        {/* Metal cylindrical archive canister */}
        <rect x={-135} y={-145} width={270} height={310} rx={18} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={7} />
        <ellipse cx={0} cy={-145} rx={135} ry={34} fill="#465261" stroke="#0d1117" strokeWidth={6} />
        <ellipse cx={0} cy={165} rx={135} ry={32} fill="#1c222b" stroke="#0d1117" strokeWidth={6} />
        {/* Brass lid rim */}
        <path d="M-135,-112 A135,34 0 0,0 135,-112" fill="none" stroke="url(#brassMetal)" strokeWidth={10} />
        {/* Archival cream paper custody label */}
        <rect x={-112} y={-52} width={224} height={148} rx={6} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={4} />
        <text x={0} y={-14} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={1.4} fill="#8c2b22">HOLD UNOPENED</text>
        <text x={0} y={20} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">PAST JAN 8</text>
        <text x={0} y={54} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} fill="#473b29">INTACT SPOOL</text>
        <text x={0} y={80} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} fill="#473b29">COUNTY ARCHIVE</text>
        {/* Crimson county wax seal over lid clasp */}
        <circle cx={88} cy={-108} r={28} fill="#9e241d" stroke="#4a0e0b" strokeWidth={5} />
        <circle cx={88} cy={-108} r={17} fill="none" stroke="#d9655b" strokeWidth={2.5} />
        <text x={88} y={-102} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} fill="#f7dec8">VT</text>
      </g>
      <Lantern x={240} y={865} s={1.04} frame={frame} />
    </Base>
  );
};

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="certificate" dawn fogOp={0.28}>
    {/* Quiet silent Dusk Hollow Telegraph Office at pale steel-blue winter dawn — dark shutters */}
    <TelegraphOfficeBuilding x={465} y={670} s={0.66} frame={frame} lit={false} />
    {/* Silent leaning terminal pole carrying the stamped copper county Silent-Line tag */}
    <TelegraphPole x={815} y={655} s={0.78} lean={-6} icicles={false} snapped tagged />
    {/* Closed wax-sealed county archive canister resting safely in foreground */}
    <g transform="translate(1055 785) rotate(-4)">
      <rect x={-110} y={-76} width={220} height={152} rx={12} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={6} />
      <rect x={-86} y={-44} width={172} height={88} rx={4} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={3.5} />
      <text x={0} y={-8} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} fill="#8c2b22">UNOPENED</text>
      <text x={0} y={24} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19} fill="#2d334c">VAULT HOLD</text>
      <circle cx={82} cy={-44} r={22} fill="#9e241d" stroke="#4a0e0b" strokeWidth={4} />
      <text x={82} y={-38} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#f7dec8">VT</text>
    </g>
    {/* Official County Historic Register Filing designating a Silent-Line Monument */}
    <DocumentCard
      x={1375}
      y={445}
      s={0.96}
      rot={2}
      title="COUNTY HISTORIC REGISTER"
      lines={["DUSK HOLLOW, VERMONT", "TELEGRAPH OFFICE STATION", "NO ACTIVE CALL SIGN"]}
      stamp="SILENT-LINE MONUMENT"
      stampColor="#2f6630"
    />
    <Lantern x={255} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "office": return <OfficeScene frame={frame} dur={dur} />;
      case "poles": return <PolesScene frame={frame} dur={dur} />;
      case "sounder": return <SounderScene frame={frame} dur={dur} />;
      case "tape": return <TapeScene frame={frame} dur={dur} />;
      case "desk": return <DeskScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "wires": return <WiresScene frame={frame} dur={dur} />;
      case "key": return <KeyScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <OfficeScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-telegraph.webp")} style={{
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
