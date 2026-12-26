import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep33 — The Winter Greenhouse on Glasshouse Ridge Where the Roses Bloom in January.
// Night File 2.5D layered parallax fog/forest + abandoned Victorian conservatory in Bramwell Township, Vermont.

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
const flicker = (f: number, s: number) => 0.88 + 0.07 * Math.sin(f * 0.32 + s) + 0.05 * Math.sin(f * 0.95 + s * 1.9);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

type Cam = { x: number; y: number; z: number };
// Distinct slow pan/zoom direction per beat for 2.5D layered parallax
const CAMS: Record<string, [number, number, number, number, number, number]> = {
  casewall: [-18, 16, 6, -6, 1.0, 1.045],
  glasshouse: [-26, 24, 14, -12, 1.01, 1.1],
  ridge: [26, -24, -10, 12, 1.01, 1.095],
  roses: [-22, 22, -12, 10, 1.02, 1.11],
  condensation: [20, -20, 12, -10, 1.01, 1.095],
  rows: [-16, 16, -14, 10, 1.01, 1.105],
  journal: [22, -20, 10, -10, 1.01, 1.09],
  frost: [-24, 24, 16, -14, 1.02, 1.11],
  blossom: [18, -18, -12, 12, 1.02, 1.11],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.glasshouse;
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
    <radialGradient id="roseAmber" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.72" /><stop offset="50%" stopColor="#c44133" stopOpacity="0.24" /><stop offset="100%" stopColor="#c44133" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="frostGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#d8eeff" stopOpacity="0.7" /><stop offset="55%" stopColor="#7eb8e8" stopOpacity="0.22" /><stop offset="100%" stopColor="#7eb8e8" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="glassPane" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#6989a6" stopOpacity="0.48" /><stop offset="55%" stopColor="#294059" stopOpacity="0.58" /><stop offset="100%" stopColor="#122133" stopOpacity="0.72" />
    </linearGradient>
    <linearGradient id="mistedGlass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#a9bfd4" stopOpacity="0.42" /><stop offset="48%" stopColor="#d9b47a" stopOpacity="0.44" /><stop offset="100%" stopColor="#7089a3" stopOpacity="0.58" />
    </linearGradient>
    <linearGradient id="frostedOpaque" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#c9daea" stopOpacity="0.82" /><stop offset="100%" stopColor="#8fa8c2" stopOpacity="0.88" />
    </linearGradient>
    <linearGradient id="cedarWood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4f3624" /><stop offset="52%" stopColor="#362316" /><stop offset="100%" stopColor="#1e120b" />
    </linearGradient>
    <linearGradient id="cypressPlank" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#3a281c" /><stop offset="50%" stopColor="#573d2a" /><stop offset="100%" stopColor="#261910" />
    </linearGradient>
    <linearGradient id="fieldstone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#45505e" /><stop offset="50%" stopColor="#2d3642" /><stop offset="100%" stopColor="#181f28" />
    </linearGradient>
    <linearGradient id="wroughtIron" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#141a22" /><stop offset="48%" stopColor="#35404f" /><stop offset="100%" stopColor="#10151c" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f0cb75" /><stop offset="48%" stopColor="#c4933b" /><stop offset="100%" stopColor="#6e4d18" />
    </linearGradient>
    <linearGradient id="waxSeal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#c9363e" /><stop offset="55%" stopColor="#941b24" /><stop offset="100%" stopColor="#520c12" />
    </linearGradient>
    <linearGradient id="roseOuter" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#b81d34" /><stop offset="100%" stopColor="#590a17" />
    </linearGradient>
    <linearGradient id="roseInner" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e33d54" /><stop offset="100%" stopColor="#821022" />
    </linearGradient>
    <linearGradient id="frozenSoil" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#232024" /><stop offset="100%" stopColor="#100f13" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 33, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(97);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 133 }) => {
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
  const rnd = mulberry32(202733);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={61} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={117} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep33 Glasshouse Ridge Victorian Conservatory Components ----------

const CrimsonRose: React.FC<{
  x: number;
  y: number;
  s?: number;
  stemH?: number;
  tilt?: number;
  bloomOpen?: number;
  glow?: boolean;
  frame?: number;
}> = ({ x, y, s = 1, stemH = 140, tilt = 0, bloomOpen = 1, glow = false, frame = 0 }) => {
  const sway = Math.sin(frame * 0.03 + x * 0.02) * 2.8;
  const openScale = 0.55 + 0.45 * clamp01(bloomOpen);
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${tilt + sway})`}>
      {glow && <circle cx={0} cy={-stemH} r={76} fill="url(#roseAmber)" opacity={0.72 * pulse(frame, x * 0.03)} />}
      {/* Thorny rose cane */}
      <path d={`M0,0 Q${-6},${-stemH * 0.5} 0,${-stemH}`} fill="none" stroke="#1b3b23" strokeWidth={7} strokeLinecap="round" />
      {/* Sharp thorns along stem */}
      <polygon points={`-2,${-stemH * 0.34} -12,${-stemH * 0.38} -2,${-stemH * 0.42}`} fill="#3b261d" />
      <polygon points={`2,${-stemH * 0.62} 12,${-stemH * 0.66} 2,${-stemH * 0.7}`} fill="#3b261d" />
      {/* Dark waxy foliage leaves */}
      <path d={`M-2,${-stemH * 0.48} Q-38,${-stemH * 0.56} -44,${-stemH * 0.4} Q-22,${-stemH * 0.32} -2,${-stemH * 0.44} Z`} fill="#193d24" stroke="#0c2112" strokeWidth={2.5} />
      <path d={`M2,${-stemH * 0.32} Q38,${-stemH * 0.42} 46,${-stemH * 0.25} Q22,${-stemH * 0.18} 2,${-stemH * 0.28} Z`} fill="#1e472a" stroke="#0c2112" strokeWidth={2.5} />
      {/* Green sepal calyx */}
      <path d={`M-16,${-stemH + 14} Q0,${-stemH + 26} 16,${-stemH + 14} L0,${-stemH - 2} Z`} fill="#1e4d29" />
      {/* Layered crimson rose blossom opening toward viewer */}
      <g transform={`translate(0 ${-stemH}) scale(${openScale})`}>
        <ellipse cx={-20} cy={-4} rx={22} ry={26} fill="url(#roseOuter)" stroke="#3d060f" strokeWidth={2.5} />
        <ellipse cx={20} cy={-4} rx={22} ry={26} fill="url(#roseOuter)" stroke="#3d060f" strokeWidth={2.5} />
        <ellipse cx={0} cy={-16} rx={26} ry={24} fill="url(#roseOuter)" stroke="#3d060f" strokeWidth={2.5} />
        <ellipse cx={0} cy={10} rx={25} ry={20} fill="url(#roseOuter)" stroke="#3d060f" strokeWidth={2.5} />
        <ellipse cx={-11} cy={-6} rx={16} ry={18} fill="url(#roseInner)" stroke="#520814" strokeWidth={2} />
        <ellipse cx={11} cy={-6} rx={16} ry={18} fill="url(#roseInner)" stroke="#520814" strokeWidth={2} />
        <circle cx={0} cy={-4} r={14} fill="#b51930" stroke="#520814" strokeWidth={2} />
        <path d="M-8,-6 Q0,-15 8,-4 Q4,6 -5,3 Q-10,-1 -3,-6" fill="none" stroke="#ff8295" strokeWidth={2.6} strokeLinecap="round" opacity={0.85} />
      </g>
    </g>
  );
};

const VictorianGlasshouse: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; sealed?: boolean; opaqueFrost?: boolean }> =
  ({ x, y, s, frame, lit = true, sealed = false, opaqueFrost = false }) => {
    const glow = flicker(frame, 4.7);
    const paneFill = opaqueFrost ? "url(#frostedOpaque)" : (lit ? "url(#mistedGlass)" : "url(#glassPane)");
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Warm breathing amber haze radiating from behind the glass */}
        {lit && (
          <g opacity={0.84 * glow}>
            <ellipse cx={0} cy={-70} rx={360} ry={190} fill="url(#amberGlow)" />
            <ellipse cx={0} cy={-180} rx={185} ry={130} fill="url(#amberGlow)" />
          </g>
        )}
        {/* Cold brick boiler chimney stack on left rear (no smoke) */}
        <rect x={-355} y={-345} width={44} height={240} fill="#462b26" stroke="#120a08" strokeWidth={5} />
        <rect x={-364} y={-358} width={62} height={16} rx={2} fill="#5c3a32" stroke="#120a08" strokeWidth={4} />
        {/* Main curved Victorian conservatory glass bays */}
        <path d="M-330,115 L-330,-95 Q-330,-225 -195,-235 L195,-235 Q330,-225 330,-95 L330,115 Z"
          fill={paneFill} stroke="#16202b" strokeWidth={8} />
        {/* Central domed Victorian cupola */}
        <path d="M-128,-228 Q-125,-360 0,-390 Q125,-360 128,-228 Z" fill={paneFill} stroke="#16202b" strokeWidth={8} />
        {/* Wrought-iron roof cresting finial */}
        <line x1={0} y1={-390} x2={0} y2={-448} stroke="#141b24" strokeWidth={7} />
        <circle cx={0} cy={-430} r={9} fill="#253140" stroke="#0d1218" strokeWidth={3} />
        {/* Crimson winter rose silhouettes glowing faintly inside when lit */}
        {lit && !opaqueFrost && (
          <g opacity={0.58 * glow}>
            {[-235, -155, -75, 75, 155, 235].map((rx, i) => (
              <g key={i} transform={`translate(${rx} 72)`}>
                <line x1={0} y1={0} x2={0} y2={-62 - (i % 2) * 18} stroke="#361816" strokeWidth={5} />
                <circle cx={0} cy={-68 - (i % 2) * 18} r={16} fill="#9e1c2b" />
              </g>
            ))}
          </g>
        )}
        {/* Curved iron vertical mullions */}
        {[-250, -165, -80, 0, 80, 165, 250].map((mx, i) => (
          <line key={i} x1={mx} y1={-232} x2={mx} y2={115} stroke="url(#wroughtIron)" strokeWidth={6} />
        ))}
        {/* Horizontal glass transom bars */}
        <line x1={-330} y1={-95} x2={330} y2={-95} stroke="url(#wroughtIron)" strokeWidth={7} />
        <line x1={-330} y1={8} x2={330} y2={8} stroke="url(#wroughtIron)" strokeWidth={5} />
        {/* Cupola ribs */}
        <path d="M-58,-228 Q-52,-335 0,-390 Q52,-335 58,-228" fill="none" stroke="url(#wroughtIron)" strokeWidth={5} />
        {/* Cracked glass seams & missing corner shard */}
        <polyline points="-210,-195 -172,-152 -192,-108" fill="none" stroke="#dbeeff" strokeWidth={3} opacity={0.75} />
        <polyline points="195,-180 228,-140 206,-102" fill="none" stroke="#dbeeff" strokeWidth={3} opacity={0.75} />
        <polygon points="105,-215 152,-215 134,-175" fill="#07101c" opacity={0.78} />
        {/* Snow crusts resting along curved eaves and cupola */}
        <path d="M-342,-92 Q-332,-234 -195,-244 L195,-244 Q332,-234 342,-92 L322,-88 Q312,-216 190,-226 L-190,-226 Q-312,-216 -322,-88 Z" fill="#d3e2f0" opacity={0.9} />
        <path d="M-126,-242 Q-92,-356 0,-392 Q92,-356 126,-242 Q70,-336 0,-370 Q-70,-336 -126,-242 Z" fill="#d8e6f2" opacity={0.86} />
        {/* Low fieldstone kneewall base */}
        <rect x={-340} y={108} width={680} height={86} fill="url(#fieldstone)" stroke="#0f151d" strokeWidth={7} />
        {[-290, -195, -100, 105, 200, 275].map((sx, i) => (
          <rect key={i} x={sx} y={120 + (i % 2) * 26} width={78} height={28} rx={4} fill="#36414f" stroke="#151c24" strokeWidth={3} />
        ))}
        {/* Projecting timber & glass arched vestibule entry at center */}
        <g transform="translate(0 38)">
          <path d="M-64,156 L-64,-52 A64,54 0 0,1 64,-52 L64,156 Z" fill="#1e2833" stroke="#0d1218" strokeWidth={7} />
          <path d="M-46,150 L-46,-46 A46,38 0 0,1 46,-46 L46,150 Z" fill={paneFill} stroke="#2a3542" strokeWidth={5} />
          <line x1={0} y1={-84} x2={0} y2={150} stroke="#1a222c" strokeWidth={5} />
          <line x1={-46} y1={42} x2={46} y2={42} stroke="#1a222c" strokeWidth={5} />
          {/* Brass door latch */}
          <rect x={14} y={56} width={14} height={24} rx={3} fill="url(#brassMetal)" stroke="#2b1d0a" strokeWidth={2.5} />
          {/* Waxed linen dormancy tag knotted on brass latch when sealed */}
          {sealed && (
            <g transform="translate(21 76) rotate(8)">
              <line x1={0} y1={0} x2={0} y2={24} stroke="#efe4c6" strokeWidth={3.5} />
              <rect x={-16} y={20} width={32} height={44} rx={3} fill="url(#parchment)" stroke="#5c4b32" strokeWidth={2.5} />
              <circle cx={0} cy={42} r={8} fill="url(#waxSeal)" />
            </g>
          )}
        </g>
      </g>
    );
  };

const ConservatoryInterior: React.FC<{ amber?: boolean; frame: number }> = ({ amber = true, frame }) => {
  const glow = pulse(frame, 2.2);
  return (
    <g>
      {/* Curved night glass roof and side bays */}
      <rect x={60} y={40} width={1800} height={960} fill="#0c192b" stroke="#060b12" strokeWidth={10} />
      {amber && <ellipse cx={960} cy={470} rx={780} ry={340} fill="url(#amberGlow)" opacity={0.34 * glow} />}
      {/* Receding arched wrought-iron conservatory trusses */}
      {[
        { rx: 820, ry: 490, stroke: 22, op: 0.95 },
        { rx: 640, ry: 385, stroke: 16, op: 0.85 },
        { rx: 470, ry: 290, stroke: 12, op: 0.72 },
        { rx: 315, ry: 205, stroke: 9, op: 0.58 },
      ].map((arch, i) => (
        <path
          key={i}
          d={`M${960 - arch.rx},920 L${960 - arch.rx},520 A${arch.rx},${arch.ry} 0 0,1 ${960 + arch.rx},520 L${960 + arch.rx},920`}
          fill="none"
          stroke="url(#wroughtIron)"
          strokeWidth={arch.stroke}
          opacity={arch.op}
        />
      ))}
      {/* Horizontal purlin bars */}
      {[210, 355, 515].map((py, i) => (
        <line key={i} x1={120} y1={py} x2={1800} y2={py} stroke="#1d2836" strokeWidth={6} opacity={0.75} />
      ))}
      {/* Mossy flagstone floor walkway */}
      <polygon points="80,1010 1840,1010 1560,720 360,720" fill="#1b2530" stroke="#0b1017" strokeWidth={7} />
      {[540, 760, 960, 1160, 1380].map((fx, i) => (
        <line key={i} x1={fx} y1={720} x2={fx + (fx - 960) * 0.42} y2={1010} stroke="#0f151d" strokeWidth={4} opacity={0.78} />
      ))}
      <line x1={290} y1={805} x2={1630} y2={805} stroke="#0f151d" strokeWidth={4} opacity={0.72} />
      <line x1={190} y1={905} x2={1730} y2={905} stroke="#0f151d" strokeWidth={4} opacity={0.72} />
    </g>
  );
};

const DocumentCard: React.FC<{ x: number; y: number; s: number; rot?: number; title: string; lines: string[]; stamp: string; stampColor?: string }> =
  ({ x, y, s, rot = 0, title, lines, stamp, stampColor = "#a33327" }) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-330} y={-230} width={660} height={460} rx={10} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-166} textAnchor="middle" fontFamily="Georgia,serif" fontSize={28} letterSpacing={1.8} fill="#33261a">{title}</text>
      <line x1={-290} y1={-138} x2={290} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
      {lines.map((l, i) => (
        <g key={i}>
          <line x1={-290} y1={-82 + i * 62} x2={290} y2={-82 + i * 62} stroke="#b3a37f" strokeWidth={2} />
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 10 148)">
        <rect x={-265} y={108} width={550} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={10} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1.2} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep33 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "GLASSHOUSE" },
    { x: 775, y: 308, r: 2, label: "ROSES" },
    { x: 1145, y: 335, r: -2, label: "FROST" },
    { x: 1515, y: 308, r: 2.5, label: "JOURNAL" },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={46} letterSpacing={3.5} fill="#e8dfc8">CASE FILE - ROSES BLOOM IN JANUARY</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g transform="translate(0 38) scale(0.31)">
                <VictorianGlasshouse x={0} y={0} s={1} frame={frame} lit />
              </g>
            )}
            {i === 1 && (
              <g>
                <rect x={-126} y={58} width={252} height={58} fill="url(#frozenSoil)" />
                <rect x={-126} y={50} width={252} height={14} fill="url(#cedarWood)" />
                <CrimsonRose x={-64} y={52} s={0.62} stemH={120} tilt={-8} glow frame={frame} />
                <CrimsonRose x={0} y={52} s={0.72} stemH={136} tilt={0} glow frame={frame} />
                <CrimsonRose x={64} y={52} s={0.62} stemH={116} tilt={8} glow frame={frame} />
              </g>
            )}
            {i === 2 && (
              <g>
                <rect x={-126} y={-108} width={252} height={222} fill="url(#mistedGlass)" />
                <circle cx={0} cy={6} r={88} fill="url(#amberGlow)" opacity={0.72 * pulse(frame, 1.4)} />
                <circle cx={-34} cy={14} r={26} fill="#7d1022" opacity={0.55} filter="url(#blur6)" />
                <circle cx={38} cy={-4} r={24} fill="#7d1022" opacity={0.55} filter="url(#blur6)" />
                <line x1={0} y1={-108} x2={0} y2={114} stroke="#1a2430" strokeWidth={7} />
                <line x1={-126} y1={4} x2={126} y2={4} stroke="#1a2430" strokeWidth={7} />
                <path d="M-124,-104 L-72,-54 M-104,-104 L-80,-76 M124,110 L74,60 M102,110 L82,82" stroke="#e2f2ff" strokeWidth={4} opacity={0.82} />
              </g>
            )}
            {i === 3 && (
              <g transform="translate(0 2) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="PENNELL JOURNAL" lines={["JAN 1982 - O. GREER", "WIPED GLASS AT DUSK", "THREE RULES KEPT"]} stamp="DO NOT WIPE" />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.8} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={1.5} fill="#33261a">ARTHUR PENNELL&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">1. Never wipe the glass after dark</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">2. Never count open roses aloud</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">3. Never pick a rose facing you</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={closing ? 31 : 31} letterSpacing={1.4} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "DORMANT SEED HOUSE" : "DO NOT WIPE THE GLASS"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const GlasshouseScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const steamRise = (frame * 0.45) % 90;
  return (
    <Base frame={frame} dur={dur} kind="glasshouse" fogOp={0.46} moonX={1580}>
      {/* Snowy Glasshouse Ridge crest and drifted winding footpath */}
      <path d="M-220,965 Q360,820 960,790 Q1540,825 2120,955 L2120,1140 L-220,1140 Z" fill="#8298b0" opacity={0.88} />
      <path d="M210,1070 Q590,930 925,830 L1055,830 Q845,945 645,1080 Z" fill="#bfd1e3" opacity={0.55} />
      {/* Gaunt Victorian glasshouse perched atop the snowy ridge */}
      <VictorianGlasshouse x={1060} y={640} s={1.05} frame={frame} lit />
      {/* Faint wet steam curling upward through cracked roof glass */}
      <g filter="url(#blur14)" opacity={0.42}>
        <ellipse cx={1195} cy={385 - steamRise * 0.7} rx={48} ry={24} fill="#e6d3b3" />
        <ellipse cx={1215} cy={330 - steamRise * 0.5} rx={64} ry={28} fill="#d0dfed" />
      </g>
      {/* Low snow-capped stone marker posts beside ridge turnout */}
      <g transform="translate(245 845)">
        {[-95, 10, 115].map((px, i) => (
          <g key={i} transform={`translate(${px} ${i * 12})`}>
            <rect x={-18} y={-44} width={36} height={74} rx={4} fill="url(#fieldstone)" stroke="#0f151d" strokeWidth={4} />
            <ellipse cx={0} cy={-44} rx={22} ry={9} fill="#d6e4f2" opacity={0.9} />
          </g>
        ))}
      </g>
      <Lantern x={305} y={885} s={1.1} frame={frame} />
    </Base>
  );
};

const RidgeScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const paceX = 520 + ((Math.sin(frame * 0.018) + 1) * 0.5) * 920;
  const pacePulse = pulse(frame, 3.1);
  return (
    <Base frame={frame} dur={dur} kind="ridge" fogOp={0.5} moonX={1490}>
      {/* Unmarked smooth winter snowfield across Glasshouse Ridge perimeter */}
      <path d="M-220,795 Q460,740 1020,765 Q1540,795 2120,740 L2120,1140 L-220,1140 Z" fill="#8ea3ba" opacity={0.9} />
      <ellipse cx={960} cy={845} rx={580} ry={78} fill="#c4d6e8" opacity={0.42} />
      {/* Eastern glasshouse flank wall with fogged panes and stone kneewall */}
      <g transform="translate(960 515)">
        <rect x={-720} y={-245} width={1440} height={380} fill="url(#mistedGlass)" stroke="#141e29" strokeWidth={9} />
        {/* Warm gliding amber glow moving slowly behind the fogged panes */}
        <circle cx={paceX - 960} cy={-40} r={190} fill="url(#amberGlow)" opacity={0.86 * pacePulse} />
        <circle cx={paceX - 960} cy={-40} r={34} fill="#ffebc2" opacity={0.82 * pacePulse} />
        {/* Wrought-iron vertical mullions across eastern elevation */}
        {[-600, -450, -300, -150, 0, 150, 300, 450, 600].map((mx, i) => (
          <line key={i} x1={mx} y1={-245} x2={mx} y2={135} stroke="url(#wroughtIron)" strokeWidth={7} />
        ))}
        <line x1={-720} y1={-110} x2={720} y2={-110} stroke="url(#wroughtIron)" strokeWidth={6} />
        <line x1={-720} y1={18} x2={720} y2={18} stroke="url(#wroughtIron)" strokeWidth={6} />
        {/* Trickling condensation beads inside the steamed panes */}
        {[-390, -210, -65, 115, 260, 415].map((dx, i) => {
          const dy = ((frame * 0.6 + i * 48) % 210) - 180;
          return <ellipse key={i} cx={dx} cy={dy} rx={4} ry={11} fill="#e8f3ff" opacity={0.65} />;
        })}
        {/* Curved snow-heavy roof eave */}
        <rect x={-740} y={-268} width={1480} height={28} rx={8} fill="#d1e0ee" stroke="#18222e" strokeWidth={5} />
        {/* Fieldstone kneewall + frozen snow-packed iron coal hatch + split frost pipe */}
        <rect x={-730} y={132} width={1460} height={128} fill="url(#fieldstone)" stroke="#0d1219" strokeWidth={8} />
        {/* Frozen iron coal chute hatch on left */}
        <g transform="translate(-495 196)">
          <rect x={-82} y={-44} width={164} height={86} rx={5} fill="url(#wroughtIron)" stroke="#0a0e14" strokeWidth={6} />
          <path d="M-92,46 Q-35,10 18,32 Q62,4 94,46 Z" fill="#d3e2f0" opacity={0.92} />
        </g>
        {/* Frost-split rusted iron heating pipe under the eave */}
        <g transform="translate(465 186)">
          <rect x={-115} y={-14} width={230} height={28} rx={6} fill="#52362a" stroke="#1c110d" strokeWidth={4} />
          <polygon points="-24,-14 14,-14 4,4 -16,4" fill="#0d1218" />
          <polygon points="-14,14 -8,42 -2,14" fill="#cfe6fa" opacity={0.85} />
          <polygon points="10,14 15,36 22,14" fill="#cfe6fa" opacity={0.85} />
        </g>
      </g>
      <Lantern x={275} y={890} s={1.1} frame={frame} />
    </Base>
  );
};

const RosesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const turn = Math.sin(frame * 0.024) * 5;
  return (
    <Base frame={frame} dur={dur} kind="roses" fogOp={0.4}>
      <ConservatoryInterior amber frame={frame} />
      {/* Left and right raised cedar planting beds filled with frozen black soil */}
      <g>
        {/* Left cedar bed */}
        <polygon points="155,795 725,685 725,775 155,940" fill="url(#cedarWood)" stroke="#120b07" strokeWidth={7} />
        <polygon points="155,795 725,685 655,645 125,730" fill="url(#frozenSoil)" stroke="#1c181d" strokeWidth={5} />
        {/* Right cedar bed */}
        <polygon points="1765,795 1195,685 1195,775 1765,940" fill="url(#cedarWood)" stroke="#120b07" strokeWidth={7} />
        <polygon points="1765,795 1195,685 1265,645 1795,730" fill="url(#frozenSoil)" stroke="#1c181d" strokeWidth={5} />
      </g>
      {/* Frost flecks glinting on the rock-hard black soil */}
      {[290, 445, 585, 1340, 1490, 1635].map((fx, i) => (
        <ellipse key={i} cx={fx} cy={708 + (i % 2) * 28} rx={26} ry={7} fill="#cfe6fa" opacity={0.34} />
      ))}
      {/* Rows of velvety crimson winter roses turning slowly toward the aisle */}
      <CrimsonRose x={265} y={765} s={1.18} stemH={175} tilt={12 + turn} glow frame={frame} />
      <CrimsonRose x={415} y={732} s={1.05} stemH={162} tilt={10 + turn} glow frame={frame} />
      <CrimsonRose x={545} y={705} s={0.9} stemH={152} tilt={8 + turn} glow frame={frame} />
      <CrimsonRose x={655} y={682} s={0.76} stemH={140} tilt={6 + turn} frame={frame} />

      <CrimsonRose x={1655} y={765} s={1.18} stemH={175} tilt={-12 - turn} glow frame={frame} />
      <CrimsonRose x={1505} y={732} s={1.05} stemH={162} tilt={-10 - turn} glow frame={frame} />
      <CrimsonRose x={1375} y={705} s={0.9} stemH={152} tilt={-8 - turn} glow frame={frame} />
      <CrimsonRose x={1265} y={682} s={0.76} stemH={140} tilt={-6 - turn} frame={frame} />
      <Lantern x={960} y={845} s={1.08} frame={frame} />
    </Base>
  );
};

const CondensationScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const breathe = pulse(frame, 1.9);
  const rnd = mulberry32(3305);
  const drops = Array.from({ length: 46 }, () => ({
    x: 210 + rnd() * 1500,
    y: 110 + rnd() * 780,
    r: 3 + rnd() * 7,
    v: 0.35 + rnd() * 0.55,
  }));
  return (
    <Base frame={frame} dur={dur} kind="condensation" fogOp={0.38}>
      {/* Full close-up Victorian multipaned glass sash fogged from within */}
      <rect x={140} y={70} width={1640} height={890} fill="#101f31" stroke="#080d14" strokeWidth={12} />
      <rect x={168} y={96} width={1584} height={838} fill="url(#mistedGlass)" opacity={0.92} />
      {/* Breathing amber conservatory warmth behind the wet panes */}
      <ellipse cx={960} cy={485} rx={680} ry={390} fill="url(#amberGlow)" opacity={0.78 * breathe} />
      {/* Blurred dark crimson rose silhouettes pressing directly against the steamed glass */}
      <g filter="url(#blur14)" opacity={0.76}>
        {[
          { x: 520, y: 505, r: 92 },
          { x: 785, y: 420, r: 108 },
          { x: 1110, y: 460, r: 116 },
          { x: 1385, y: 545, r: 94 },
        ].map((b, i) => {
          const sway = Math.sin(frame * 0.025 + i * 1.3) * 10;
          return (
            <g key={i}>
              <line x1={b.x + sway * 0.4} y1={940} x2={b.x + sway} y2={b.y + 40} stroke="#162e1c" strokeWidth={24} />
              <circle cx={b.x + sway} cy={b.y} r={b.r} fill="#7d0f20" />
              <circle cx={b.x + sway} cy={b.y - 8} r={b.r * 0.55} fill="#b52038" />
            </g>
          );
        })}
      </g>
      {/* Milky condensation haze + trickling water droplets */}
      <rect x={168} y={96} width={1584} height={838} fill="#d7e4f0" opacity={0.18} />
      {drops.map((d, i) => {
        const yy = 110 + ((d.y - 110 + frame * d.v) % 800);
        return (
          <g key={i} opacity={0.62}>
            <line x1={d.x} y1={yy - d.r * 4} x2={d.x} y2={yy} stroke="#eef6ff" strokeWidth={d.r * 0.55} opacity={0.35} />
            <ellipse cx={d.x} cy={yy} rx={d.r * 0.78} ry={d.r * 1.25} fill="#e8f3ff" />
          </g>
        );
      })}
      {/* Heavy wrought-iron window mullions dividing the six glass panes */}
      {[696, 1224].map((mx, i) => (
        <rect key={i} x={mx - 14} y={84} width={28} height={862} fill="url(#wroughtIron)" stroke="#090d13" strokeWidth={4} />
      ))}
      <rect x={156} y={502} width={1608} height={28} fill="url(#wroughtIron)" stroke="#090d13" strokeWidth={4} />
      {/* Pale crystalline frost fronds creeping inward at the pane corners */}
      {[
        { x: 174, y: 102, sx: 1, sy: 1 },
        { x: 1746, y: 102, sx: -1, sy: 1 },
        { x: 174, y: 928, sx: 1, sy: -1 },
        { x: 1746, y: 928, sx: -1, sy: -1 },
      ].map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) scale(${c.sx} ${c.sy})`} stroke="#e2f2ff" strokeLinecap="round" opacity={0.78}>
          <path d="M0,0 Q85,35 165,115" fill="none" strokeWidth={5} />
          <path d="M45,22 L95,12 M78,42 L138,44 M110,68 L112,128 M55,34 L42,92" fill="none" strokeWidth={3.5} />
        </g>
      ))}
      <Lantern x={245} y={850} s={1.08} frame={frame} />
    </Base>
  );
};

const RowsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  // Silent 1 -> 2 -> 3 bloom unfurling cadence, then expectant fourth beat
  const beat = Math.floor(frame / 24) % 4;
  return (
    <Base frame={frame} dur={dur} kind="rows" fogOp={0.46}>
      <ConservatoryInterior amber frame={frame} />
      {/* Symmetrical receding raised cedar rose beds down the long central aisle */}
      <polygon points="110,895 795,620 795,675 110,1010" fill="url(#cedarWood)" stroke="#120b07" strokeWidth={7} />
      <polygon points="1810,895 1125,620 1125,675 1810,1010" fill="url(#cedarWood)" stroke="#120b07" strokeWidth={7} />
      {/* Far receding rose rows all angled toward the center aisle */}
      {[0, 1, 2, 3].map((row) => {
        const t = row / 3;
        const y = 625 + t * 140;
        const sc = 0.56 + t * 0.42;
        const lx = 740 - t * 395;
        const rx = 1180 + t * 395;
        return (
          <g key={row}>
            <CrimsonRose x={lx} y={y} s={sc} stemH={145} tilt={12} glow={row >= 2} frame={frame} />
            <CrimsonRose x={rx} y={y} s={sc} stemH={145} tilt={-12} glow={row >= 2} frame={frame} />
          </g>
        );
      })}
      {/* Right foreground cedar bench holding the THREE freshly unfurling roses */}
      <rect x={1155} y={765} width={650} height={42} rx={4} fill="url(#cedarWood)" stroke="#120b07" strokeWidth={7} />
      <CrimsonRose x={1285} y={765} s={1.15} stemH={185} tilt={-8} bloomOpen={beat >= 0 ? 1 : 0.35} glow={beat === 0} frame={frame} />
      <CrimsonRose x={1470} y={765} s={1.15} stemH={195} tilt={-6} bloomOpen={beat >= 1 ? 1 : 0.35} glow={beat === 1} frame={frame} />
      <CrimsonRose x={1655} y={765} s={1.15} stemH={180} tilt={-10} bloomOpen={beat >= 2 ? 1 : 0.35} glow={beat === 2} frame={frame} />
      {/* Waist-high blue-amber mist pooling down the central aisle */}
      <ellipse cx={960} cy={830} rx={680} ry={78} fill="#bfd0e3" opacity={0.3} filter="url(#blur14)" />
      <Lantern x={335} y={850} s={1.08} frame={frame} />
    </Base>
  );
};

const JournalScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="journal" fogOp={0.38}>
    <ConservatoryInterior amber frame={frame} />
    {/* Dead cold cast-iron coal boiler silhouette behind the potting bench */}
    <g transform="translate(310 470)" opacity={0.85}>
      <rect x={-120} y={-190} width={220} height={310} rx={16} fill="url(#wroughtIron)" stroke="#090d12" strokeWidth={7} />
      <rect x={-82} y={-85} width={144} height={95} rx={6} fill="#12171f" stroke="#2c3645" strokeWidth={4} />
      <rect x={-35} y={-360} width={54} height={175} fill="#222a36" stroke="#090d12" strokeWidth={6} />
    </g>
    {/* Cypress potting bench foreground worktable */}
    <rect x={140} y={640} width={1640} height={310} fill="url(#cypressPlank)" stroke="#120b07" strokeWidth={8} />
    <line x1={140} y1={730} x2={1780} y2={730} stroke="#21140b" strokeWidth={4} />
    <line x1={140} y1={830} x2={1780} y2={830} stroke="#21140b" strokeWidth={4} />
    {/* Open leather-bound Arthur Pennell Conservatory Journal */}
    <g transform="translate(725 485) rotate(-2)">
      <rect x={-460} y={-250} width={920} height={500} rx={12} fill="#362218" stroke="#140c08" strokeWidth={8} />
      <rect x={-436} y={-230} width={432} height={460} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-230} width={432} height={460} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-230} x2={0} y2={230} stroke="#6e5e44" strokeWidth={7} />
      <text x={-220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.6} fill="#33261a">CONSERVATORY JOURNAL</text>
      <text x={220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.6} fill="#46566e">JANUARY 1982</text>
      {["1972 - BOILER COLD", "1976 - HOUSE CLOSED", "JAN 1982 - O. GREER", "WIPED STEAMED GLASS", "COUNTED & CUT ROSE"].map((l, i) => (
        <g key={i}>
          <line x1={-405} y1={-118 + i * 64} x2={-35} y2={-118 + i * 64} stroke="#b3a37f" strokeWidth={2} />
          <text x={-398} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={22} fill={i >= 2 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["DAWN: BEDS FROZEN", "BRIER AT HIS BOOTS", "NEVER WIPE GLASS", "NEVER COUNT ALOUD", "NEVER PICK FACING"].map((l, i) => (
        <g key={i}>
          <line x1={35} y1={-118 + i * 64} x2={405} y2={-118 + i * 64} stroke="#b3a894" strokeWidth={2} />
          <text x={42} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={21} fill={i >= 2 ? "#8c2b22" : "#364a6b"}>{l}</text>
        </g>
      ))}
    </g>
    {/* Arthur Pennell's three rules card weighted by rusted brass pruning shears */}
    <g transform="translate(1455 470) rotate(3)">
      <rect x={-235} y={-195} width={470} height={390} rx={8} fill="url(#paper)" stroke="#4f402a" strokeWidth={5} />
      <text x={0} y={-132} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2} fill="#33261a">THREE RULES</text>
      <line x1={-200} y1={-106} x2={200} y2={-106} stroke="#8a7a5c" strokeWidth={3} />
      <text x={-202} y={-44} fontFamily="Georgia,serif" fontSize={22} fill="#2d334c">1. Never wipe glass at night</text>
      <text x={-202} y={18} fontFamily="Georgia,serif" fontSize={22} fill="#2d334c">2. Never count blooms aloud</text>
      <text x={-202} y={80} fontFamily="Georgia,serif" fontSize={22} fill="#2d334c">3. Never pick facing rose</text>
      <text x={0} y={152} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} fill="#8c2b22">— ARTHUR PENNELL</text>
      {/* Rusted brass pruning shears resting across top-right corner */}
      <g transform="translate(105 -158) rotate(-26)">
        <path d="M-55,-6 Q-10,-26 44,-6 L12,4 Z" fill="#8f9aa6" stroke="#222a33" strokeWidth={3.5} />
        <path d="M-55,6 Q-10,26 44,6 L12,-4 Z" fill="#6f7a85" stroke="#222a33" strokeWidth={3.5} />
        <circle cx={-8} cy={0} r={6} fill="url(#brassMetal)" stroke="#2b1d0a" strokeWidth={2.5} />
        <path d="M-12,-4 Q-52,-22 -96,-14" fill="none" stroke="url(#brassMetal)" strokeWidth={11} strokeLinecap="round" />
        <path d="M-12,4 Q-52,22 -96,14" fill="none" stroke="url(#brassMetal)" strokeWidth={11} strokeLinecap="round" />
      </g>
    </g>
    <Lantern x={275} y={825} s={1.08} frame={frame} />
  </Base>
);

const FrostScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const swirl = Math.sin(frame * 0.03) * 38;
  const glow = pulse(frame, 2.7);
  return (
    <Base frame={frame} dur={dur} kind="frost" fogOp={0.52} moonX={960}>
      {/* Snowy hemlock ridge seen outward through the open arched conservatory doorway */}
      <path d="M430,665 Q690,565 960,590 Q1230,615 1490,555 L1490,775 L430,775 Z" fill="#92a8bf" opacity={0.88} />
      {/* Coiling amber steam ribbon sealing across the open wooden threshold */}
      <g filter="url(#blur14)" opacity={0.78 * glow}>
        <ellipse cx={960 + swirl} cy={655} rx={340} ry={66} fill="url(#amberGlow)" />
        <ellipse cx={960 - swirl * 0.7} cy={725} rx={420} ry={74} fill="#ffd28a" opacity={0.42} />
      </g>
      {/* Interior iron-and-glass framing walls flanking the arched conservatory doorway */}
      <rect x={-120} y={-80} width={595} height={1160} fill="url(#mistedGlass)" stroke="#121a24" strokeWidth={10} />
      <rect x={1445} y={-80} width={595} height={1160} fill="url(#mistedGlass)" stroke="#121a24" strokeWidth={10} />
      <rect x={465} y={-80} width={990} height={215} fill="#141e2b" stroke="#090e15" strokeWidth={10} />
      {/* Iron sash bars on flanking interior panes */}
      {[185, 475, 1445, 1735].map((mx, i) => (
        <line key={i} x1={mx} y1={-80} x2={mx} y2={1080} stroke="url(#wroughtIron)" strokeWidth={12} />
      ))}
      <line x1={-120} y1={420} x2={475} y2={420} stroke="url(#wroughtIron)" strokeWidth={10} />
      <line x1={1445} y1={420} x2={2040} y2={420} stroke="url(#wroughtIron)" strokeWidth={10} />
      {/* White frost fern patterns creeping inward across lower glass bays */}
      <g stroke="#e0f2ff" strokeWidth={4.5} strokeLinecap="round" opacity={0.78}>
        <path d="M465,780 Q365,710 265,610 M385,730 L345,650 M325,675 L235,665" fill="none" />
        <path d="M1455,780 Q1555,710 1655,610 M1535,730 L1575,650 M1595,675 L1685,665" fill="none" />
      </g>
      {/* Threshold stone sill and foreground walkway */}
      <rect x={440} y={765} width={1040} height={315} fill="#1c2530" stroke="#0c1118" strokeWidth={8} />
      {/* Leaning crimson rose canes crowding inward from both sides of the aisle */}
      <CrimsonRose x={465} y={960} s={1.25} stemH={220} tilt={24} glow frame={frame} />
      <CrimsonRose x={635} y={975} s={1.08} stemH={185} tilt={18} glow frame={frame} />
      <CrimsonRose x={1455} y={960} s={1.25} stemH={220} tilt={-24} glow frame={frame} />
      <CrimsonRose x={1285} y={975} s={1.08} stemH={185} tilt={-18} glow frame={frame} />
      <Lantern x={275} y={860} s={1.06} frame={frame} />
    </Base>
  );
};

const BlossomScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const sealGlow = pulse(frame, 4.3);
  return (
    <Base frame={frame} dur={dur} kind="blossom" fogOp={0.42}>
      {/* Climax close-up across the cypress potting bench */}
      <ConservatoryInterior amber frame={frame} />
      <polygon points="90,975 1830,975 1755,525 165,525" fill="url(#cypressPlank)" stroke="#120b07" strokeWidth={8} />
      {/* Split plank seam where the offering rose rises */}
      <line x1={485} y1={665} x2={795} y2={682} stroke="#0d0805" strokeWidth={7} />
      {/* Surveyor's closed brown leather folio resting on left-center */}
      <g transform="translate(565 765) rotate(-4)">
        <rect x={-225} y={-88} width={450} height={196} rx={16} fill="url(#leatherFolio)" stroke="#140a05" strokeWidth={7} />
        <path d="M-225,-22 Q0,32 225,-22" fill="none" stroke="#1c0f08" strokeWidth={7} />
        <rect x={-125} y={-88} width={30} height={145} rx={4} fill="#2e190d" stroke="#120904" strokeWidth={4} />
        <rect x={95} y={-88} width={30} height={145} rx={4} fill="#2e190d" stroke="#120904" strokeWidth={4} />
        <rect x={-130} y={14} width={40} height={34} rx={5} fill="none" stroke="url(#brassMetal)" strokeWidth={7} />
        <rect x={90} y={14} width={40} height={34} rx={5} fill="none" stroke="url(#brassMetal)" strokeWidth={7} />
      </g>
      {/* Single towering luminous crimson rose rising straight out of the split bench plank */}
      <CrimsonRose x={665} y={672} s={2.15} stemH={178} tilt={2} bloomOpen={1} glow frame={frame} />
      {/* Official Certificate of Perpetual Dormancy drafted right beside the facing rose */}
      <g transform="translate(1335 645) rotate(2)">
        <rect x={-325} y={-245} width={650} height={470} rx={8} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={6} />
        <text x={0} y={-184} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={1.2} fill="#2b2116">CERTIFICATE OF PERPETUAL DORMANCY</text>
        <line x1={-285} y1={-158} x2={285} y2={-158} stroke="#8a7a5c" strokeWidth={3} />
        <text x={-275} y={-104} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">SITE: GLASSHOUSE RIDGE CONSERVATORY</text>
        <text x={-275} y={-50} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">STATUS: DORMANT HERITAGE SEED HOUSE</text>
        <text x={-275} y={4} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">WINTER FORCING SEASON: ZERO DECLARED</text>
        <text x={-275} y={58} fontFamily="Georgia,serif" fontSize={21} fill="#2f6630">ENTRY: HIGH NOON IN JUNE ONLY</text>
        {/* Emerald official registry stamp box */}
        <g transform="rotate(-5 -65 142)">
          <rect x={-255} y={102} width={380} height={74} fill="none" stroke="#2f6630" strokeWidth={6} />
          <text x={-65} y={149} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={1.4} fill="#2f6630">DORMANT SEED HOUSE</text>
        </g>
        {/* Red wax botanical seal + brass county stamp on lower-right corner */}
        <g transform="translate(195 135)">
          <circle cx={0} cy={0} r={54} fill="url(#amberGlow)" opacity={0.38 * sealGlow} />
          <circle cx={-34} cy={14} r={34} fill="url(#waxSeal)" stroke="#47090f" strokeWidth={4} />
          <circle cx={-34} cy={14} r={22} fill="none" stroke="#f2b8bc" strokeWidth={2} opacity={0.75} />
          <ellipse cx={26} cy={22} rx={42} ry={20} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={5} />
          <rect x={10} y={-52} width={32} height={72} rx={9} fill="#362216" stroke="#120b07" strokeWidth={5} />
          <ellipse cx={26} cy={-54} rx={24} ry={11} fill="#4d3120" stroke="#120b07" strokeWidth={4} />
        </g>
      </g>
      <Lantern x={245} y={865} s={1.04} frame={frame} />
    </Base>
  );
};

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="certificate" dawn fogOp={0.28}>
    {/* Quiet unlit, frost-opaque Victorian glasshouse at winter dawn with linen dormancy tag */}
    <VictorianGlasshouse x={485} y={665} s={0.68} frame={frame} lit={false} sealed opaqueFrost />
    {/* Morning skylight inset showing frozen bare earth beds & dry dead canes */}
    <g transform="translate(970 770) rotate(-3)">
      <rect x={-165} y={-105} width={330} height={210} rx={10} fill="#1b2430" stroke="#475569" strokeWidth={6} />
      <rect x={-142} y={-22} width={284} height={46} fill="url(#frozenSoil)" />
      <rect x={-142} y={24} width={284} height={18} fill="url(#cedarWood)" />
      <path d="M-92,-22 L-78,-50 M-24,-22 L-10,-46 M46,-22 L62,-48 M98,-22 L84,-42" stroke="#64748b" strokeWidth={4} strokeLinecap="round" />
      <text x={0} y={-60} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19} letterSpacing={1.4} fill="#cbd5e1">FROZEN BARE SOIL BEDS</text>
      <text x={0} y={78} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} letterSpacing={1.2} fill="#94a3b8">ZERO BLOOMS AT DAWN</text>
      {/* Red wax botanical seal pinned to frame corner */}
      <g transform="translate(132 -84)">
        <circle cx={0} cy={0} r={34} fill="url(#waxSeal)" stroke="#3d080d" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5c6c9" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Bramwell Botanical Registry Filing */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="BRAMWELL BOTANICAL REGISTRY"
      lines={["GLASSHOUSE RIDGE CONSERVATORY", "ENTRY: HIGH NOON IN JUNE ONLY", "WINTER FORCING SEASON CLOSED"]}
      stamp="DORMANT SEED HOUSE"
      stampColor="#2f6630"
    />
    <Lantern x={255} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "glasshouse": return <GlasshouseScene frame={frame} dur={dur} />;
      case "ridge": return <RidgeScene frame={frame} dur={dur} />;
      case "roses": return <RosesScene frame={frame} dur={dur} />;
      case "condensation": return <CondensationScene frame={frame} dur={dur} />;
      case "rows": return <RowsScene frame={frame} dur={dur} />;
      case "journal": return <JournalScene frame={frame} dur={dur} />;
      case "frost": return <FrostScene frame={frame} dur={dur} />;
      case "blossom": return <BlossomScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <GlasshouseScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-glasshouse.webp")} style={{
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
