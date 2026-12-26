import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep31 — The Ice Harvest Shed on Gulliver Lake Where the Blocks Ring Like Bells.
// Night File 2.5D layered parallax fog/forest + abandoned January ice-harvest shed on Gulliver Lake, northern Michigan.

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
  shed: [-24, 22, 12, -12, 1.01, 1.1],
  channel: [26, -24, -10, 12, 1.01, 1.095],
  blocks: [-20, 22, -12, 10, 1.02, 1.11],
  saw: [22, -22, 10, -10, 1.01, 1.095],
  bay: [-18, 18, -8, 10, 1.01, 1.085],
  ledger: [18, -18, 12, -10, 1.01, 1.09],
  lake: [-24, 24, 16, -16, 1.02, 1.11],
  mallet: [16, -18, -14, 14, 1.02, 1.11],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.shed;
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
    <radialGradient id="chimeGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#dff4ff" stopOpacity="0.72" /><stop offset="52%" stopColor="#84c4f0" stopOpacity="0.25" /><stop offset="100%" stopColor="#84c4f0" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="shedTimber" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#232a33" /><stop offset="50%" stopColor="#38424f" /><stop offset="100%" stopColor="#192028" />
    </linearGradient>
    <linearGradient id="cedarWood" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#2b2017" /><stop offset="50%" stopColor="#4b3827" /><stop offset="100%" stopColor="#1f1710" />
    </linearGradient>
    <linearGradient id="pineDesk" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4f3422" /><stop offset="55%" stopColor="#362216" /><stop offset="100%" stopColor="#1f130c" />
    </linearGradient>
    <linearGradient id="sawdustGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#caa15d" /><stop offset="55%" stopColor="#9c7538" /><stop offset="100%" stopColor="#5e441e" />
    </linearGradient>
    <linearGradient id="lakeIce" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0c1b2e" /><stop offset="48%" stopColor="#162e4a" /><stop offset="100%" stopColor="#091524" />
    </linearGradient>
    <linearGradient id="lakeIceDawn" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#5b738c" /><stop offset="55%" stopColor="#7a93ad" /><stop offset="100%" stopColor="#4a6178" />
    </linearGradient>
    <linearGradient id="iceBlockGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#eaf6ff" stopOpacity="0.92" /><stop offset="45%" stopColor="#9ac7eb" stopOpacity="0.82" /><stop offset="100%" stopColor="#457099" stopOpacity="0.9" />
    </linearGradient>
    <linearGradient id="iceSideGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#7baad1" stopOpacity="0.88" /><stop offset="100%" stopColor="#2d5073" stopOpacity="0.94" />
    </linearGradient>
    <linearGradient id="wetGlaze" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#6c96bd" stopOpacity="0.58" /><stop offset="50%" stopColor="#264059" stopOpacity="0.72" /><stop offset="100%" stopColor="#9bc4e6" stopOpacity="0.45" />
    </linearGradient>
    <linearGradient id="rustSteel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#8c5438" /><stop offset="50%" stopColor="#573526" /><stop offset="100%" stopColor="#2d201c" />
    </linearGradient>
    <linearGradient id="ironMetal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1c222b" /><stop offset="48%" stopColor="#3c4654" /><stop offset="100%" stopColor="#161b22" />
    </linearGradient>
    <linearGradient id="tinMetal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#697582" /><stop offset="46%" stopColor="#a7b4c2" /><stop offset="100%" stopColor="#4a545e" />
    </linearGradient>
    <linearGradient id="brassSeal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f2cf78" /><stop offset="48%" stopColor="#c4943b" /><stop offset="100%" stopColor="#6e4d18" />
    </linearGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ece2cb" /><stop offset="100%" stopColor="#cbbd9c" />
    </linearGradient>
    <linearGradient id="parchment" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f5edd8" /><stop offset="55%" stopColor="#e5d6b5" /><stop offset="100%" stopColor="#cbb88e" />
    </linearGradient>
    <linearGradient id="yellowCard" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f2e2ab" /><stop offset="100%" stopColor="#cfb874" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 31, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(83);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 131 }) => {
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
  const rnd = mulberry32(202731);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={53} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={101} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep31 Gulliver Lake Ice Harvest Shed Components ----------

const IceHarvestShed: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; plaque?: boolean }> =
  ({ x, y, s, frame, lit = true, plaque = false }) => {
    const glow = flicker(frame, 3.7);
    const ringPhase = (frame % 75) / 75;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Heavy cedar foundation pilings descending into snowy shore ice */}
        {[-335, -210, -85, 45, 175, 305].map((px, i) => (
          <rect key={i} x={px - 18} y={145} width={36} height={105} fill="url(#cedarWood)" stroke="#100b08" strokeWidth={5} />
        ))}
        {/* Sloped wooden ice-chute gallery descending left toward Gulliver Lake */}
        <polygon points="-380,-12 -595,188 -545,222 -360,55" fill="url(#cedarWood)" stroke="#0f0b08" strokeWidth={7} />
        <line x1={-375} y1={10} x2={-578} y2={198} stroke="#d0dfed" strokeWidth={7} opacity={0.85} />
        <line x1={-368} y1={34} x2={-556} y2={208} stroke="#231912" strokeWidth={5} />
        {/* Chute support trestles */}
        <line x1={-465} y1={105} x2={-465} y2={225} stroke="#2b2017" strokeWidth={16} />
        <line x1={-540} y1={170} x2={-540} y2={232} stroke="#2b2017" strokeWidth={14} />
        {/* Long windowless timber icehouse main body */}
        <rect x={-375} y={-185} width={745} height={340} fill="url(#shedTimber)" stroke="#0f141c" strokeWidth={9} />
        {Array.from({ length: 16 }).map((_, i) => (
          <line key={i} x1={-335 + i * 46} y1={-180} x2={-335 + i * 46} y2={150} stroke="#192028" strokeWidth={3} opacity={0.78} />
        ))}
        {/* Steep snow-weighted gable roof */}
        <polygon points="-430,-182 0,-425 430,-182" fill="#1a222c" stroke="#0c1016" strokeWidth={9} />
        <polygon points="-442,-188 0,-442 442,-188 416,-166 0,-404 -416,-166" fill="#cddbea" opacity={0.93} />
        {/* Slatted gable ventilation louvers with faint amber glow leaking out */}
        {lit && <circle cx={0} cy={-268} r={145} fill="url(#amberGlow)" opacity={0.58 * glow} />}
        <rect x={-86} y={-322} width={172} height={96} fill={lit ? "#ffb84d" : "#121a24"} opacity={lit ? 0.85 * glow : 0.95} stroke="#0e131b" strokeWidth={6} />
        {Array.from({ length: 5 }).map((_, i) => (
          <rect key={i} x={-82} y={-316 + i * 18} width={164} height={11} fill="#261d15" stroke="#110d09" strokeWidth={2} />
        ))}
        {/* Weathered eave board */}
        <rect x={-210} y={-212} width={420} height={48} rx={4} fill="#241a13" stroke="#0d0906" strokeWidth={5} />
        <text x={0} y={-179} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={2.5} fill="#d9cfb8">GULLIVER LAKE ICE</text>
        {/* Heavy double timber plank doors centered-right */}
        <rect x={-90} y={-88} width={220} height={240} fill="#2c2117" stroke="#0f0b08" strokeWidth={8} />
        <line x1={20} y1={-88} x2={20} y2={152} stroke="#0f0b08" strokeWidth={6} />
        {/* Diagonal wooden door cross-braces */}
        <line x1={-84} y1={-82} x2={14} y2={146} stroke="#3b2c1e" strokeWidth={11} />
        <line x1={26} y1={146} x2={124} y2={-82} stroke="#3b2c1e" strokeWidth={11} />
        {/* Crusted iron hasp & county padlock */}
        <rect x={-10} y={24} width={60} height={18} rx={3} fill="url(#rustSteel)" stroke="#170f0b" strokeWidth={3} />
        <rect x={8} y={38} width={24} height={32} rx={5} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={3} />
        {/* Optional riveted State Parks aluminum plaque on closed dawn doors */}
        {plaque && (
          <g transform="translate(20 -20)">
            <rect x={-74} y={-28} width={148} height={56} rx={5} fill="url(#tinMetal)" stroke="#1b242e" strokeWidth={4} />
            <text x={0} y={-4} textAnchor="middle" fontFamily="Georgia,serif" fontSize={13} fill="#142419">WINTER HABITAT</text>
            <text x={0} y={16} textAnchor="middle" fontFamily="Georgia,serif" fontSize={12} fill="#1e3d24">HARVEST CLOSED</text>
          </g>
        )}
        {/* Subtle ringing resonance arc drifting out of the locked timber seam when lit */}
        {lit && (
          <circle
            cx={20}
            cy={30}
            r={38 + ringPhase * 115}
            fill="none"
            stroke="#d4eeff"
            strokeWidth={3.5}
            opacity={(1 - ringPhase) * 0.52}
          />
        )}
      </g>
    );
  };

const CrystalIceBlock: React.FC<{ x: number; y: number; w?: number; h?: number; frame: number; ringing?: boolean; phase?: number }> =
  ({ x, y, w = 210, h = 128, frame, ringing = false, phase = 0 }) => {
    const wave = ((frame * 0.015 + phase) % 1);
    const shimmer = 0.65 + 0.35 * Math.sin(frame * 0.09 + phase * 6.28);
    return (
      <g transform={`translate(${x} ${y})`}>
        {/* Top ice face */}
        <polygon points={`0,0 32,-22 ${w + 32},-22 ${w},0`} fill="#d8eeff" opacity={0.86} stroke="#6997bf" strokeWidth={3} />
        {/* Right ice face */}
        <polygon points={`${w},0 ${w + 32},-22 ${w + 32},${h - 22} ${w},${h}`} fill="url(#iceSideGrad)" stroke="#3d6487" strokeWidth={3} />
        {/* Front crystal-clear face */}
        <rect x={0} y={0} width={w} height={h} fill="url(#iceBlockGrad)" stroke="#b8dcf7" strokeWidth={3.5} />
        {/* Internal diagonal refraction planes */}
        <polygon points={`18,10 ${w * 0.45},10 ${w * 0.28},${h - 10} 10,${h - 10}`} fill="#ffffff" opacity={0.22 * shimmer} />
        <line x1={w * 0.62} y1={12} x2={w * 0.44} y2={h - 12} stroke="#ffffff" strokeWidth={3} opacity={0.34} />
        {/* Warm amber lantern reflection glinting along left edge */}
        <rect x={4} y={8} width={18} height={h - 16} rx={4} fill="#ffb84d" opacity={0.34 * shimmer} />
        {/* Bell-like ringing concentric resonance waves */}
        {ringing && (
          <g>
            <ellipse
              cx={w / 2}
              cy={h / 2}
              rx={w * 0.38 + wave * 68}
              ry={h * 0.35 + wave * 42}
              fill="none"
              stroke="#e0f4ff"
              strokeWidth={3.2}
              opacity={(1 - wave) * 0.68}
            />
            <ellipse
              cx={w / 2}
              cy={h / 2}
              rx={w * 0.25 + ((wave + 0.5) % 1) * 62}
              ry={h * 0.24 + ((wave + 0.5) % 1) * 38}
              fill="none"
              stroke="#ffd485"
              strokeWidth={2.5}
              opacity={(1 - ((wave + 0.5) % 1)) * 0.5}
            />
          </g>
        )}
      </g>
    );
  };

const TinDipper: React.FC<{ x: number; y: number; s?: number; filled?: boolean; tipped?: boolean; frame: number }> =
  ({ x, y, s = 1, filled = true, tipped = false, frame }) => {
    const glint = 0.55 + 0.45 * Math.sin(frame * 0.14);
    return (
      <g transform={`translate(${x} ${y}) rotate(${tipped ? 78 : 0}) scale(${s})`}>
        {/* Long riveted tin handle */}
        <path d="M52,-18 L188,-54 Q208,-60 202,-38 Q196,-24 182,-32 L54,2 Z" fill="url(#tinMetal)" stroke="#232930" strokeWidth={4} />
        {/* Cup body */}
        <polygon points="-56,-28 56,-28 46,56 -46,56" fill="url(#tinMetal)" stroke="#232930" strokeWidth={5} />
        <ellipse cx={0} cy={56} rx={46} ry={12} fill="#505b66" stroke="#232930" strokeWidth={4} />
        <ellipse cx={0} cy={-28} rx={56} ry={16} fill="#36404a" stroke="#232930" strokeWidth={4} />
        {filled && !tipped && (
          <g>
            <ellipse cx={0} cy={-23} rx={49} ry={13} fill="#a8daf7" opacity={0.85} />
            <ellipse cx={-12} cy={-24} rx={22} ry={5} fill="#fff3d1" opacity={0.7 * glint} />
          </g>
        )}
      </g>
    );
  };

const TestingMallet: React.FC<{ x: number; y: number; s?: number; frame: number; vibrating?: boolean }> =
  ({ x, y, s = 1, frame, vibrating = true }) => {
    const jitter = vibrating ? Math.sin(frame * 0.6) * 2.2 : 0;
    const wave = (frame % 48) / 48;
    return (
      <g transform={`translate(${x + jitter} ${y}) scale(${s})`}>
        {vibrating && (
          <g>
            <circle cx={-85} cy={-26} r={145} fill="url(#amberGlow)" opacity={0.5 * pulse(frame, 1.9)} />
            <circle cx={-85} cy={-26} r={48 + wave * 115} fill="none" stroke="#d8f2ff" strokeWidth={3.5} opacity={(1 - wave) * 0.72} />
            <circle cx={-85} cy={-26} r={34 + ((wave + 0.5) % 1) * 95} fill="none" stroke="#ffd27d" strokeWidth={2.5} opacity={(1 - ((wave + 0.5) % 1)) * 0.55} />
          </g>
        )}
        {/* Turned oak handle */}
        <g transform="rotate(-14)">
          <rect x={-95} y={-14} width={335} height={30} rx={12} fill="url(#cedarWood)" stroke="#120b07" strokeWidth={6} />
          <line x1={-60} y1={-4} x2={215} y2={-4} stroke="#634a34" strokeWidth={3} opacity={0.6} />
          {/* Heavy chamfered iron testing head */}
          <rect x={-136} y={-78} width={96} height={158} rx={12} fill="url(#ironMetal)" stroke="#0c1017" strokeWidth={7} />
          <rect x={-124} y={-68} width={22} height={138} rx={5} fill="#67768a" opacity={0.42} />
          {/* Brass ferrule collar */}
          <rect x={-44} y={-20} width={22} height={42} rx={4} fill="url(#brassSeal)" stroke="#291c09" strokeWidth={4} />
        </g>
      </g>
    );
  };

const HandIceSaw: React.FC<{ x: number; y: number; rot?: number; s?: number }> = ({ x, y, rot = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    {/* Wooden T-handle */}
    <rect x={-42} y={-230} width={84} height={24} rx={8} fill="url(#cedarWood)" stroke="#120b07" strokeWidth={5} />
    <rect x={-14} y={-212} width={28} height={68} rx={4} fill="url(#cedarWood)" stroke="#120b07" strokeWidth={5} />
    {/* Long rusted steel toothed blade */}
    <path
      d="M-22,-150 L24,-150 L20,210 L4,230 L-10,206 L-26,186 L-12,166 L-28,144 L-12,122 L-28,100 L-12,78 L-28,56 L-12,34 L-28,12 L-12,-10 L-28,-32 L-12,-54 L-28,-76 L-12,-98 L-28,-120 Z"
      fill="url(#rustSteel)"
      stroke="#1c120d"
      strokeWidth={5}
    />
    <line x1={6} y1={-142} x2={4} y2={198} stroke="#a66846" strokeWidth={3} opacity={0.45} />
  </g>
);

const IceTongs: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {/* Top forged handle ring */}
    <circle cx={0} cy={-128} r={34} fill="none" stroke="url(#rustSteel)" strokeWidth={14} />
    {/* Hinged scissor arms */}
    <path d="M-16,-98 L34,-28 Q94,52 46,128 L18,110" fill="none" stroke="url(#rustSteel)" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M16,-98 L-34,-28 Q-94,52 -46,128 L-18,110" fill="none" stroke="url(#rustSteel)" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
    <circle cx={0} cy={-64} r={10} fill="#241712" stroke="#8c5438" strokeWidth={3} />
  </g>
);

const DocumentCard: React.FC<{ x: number; y: number; s: number; rot?: number; title: string; lines: string[]; stamp: string; stampColor?: string }> =
  ({ x, y, s, rot = 0, title, lines, stamp, stampColor = "#a33327" }) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-330} y={-230} width={660} height={460} rx={10} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-166} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={2} fill="#33261a">{title}</text>
      <line x1={-290} y1={-138} x2={290} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
      {lines.map((l, i) => (
        <g key={i}>
          <line x1={-290} y1={-82 + i * 62} x2={290} y2={-82 + i * 62} stroke="#b3a37f" strokeWidth={2} />
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={27} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 10 148)">
        <rect x={-265} y={108} width={530} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={0} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep31 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "SHED" },
    { x: 775, y: 308, r: 2, label: "BLOCKS" },
    { x: 1145, y: 335, r: -2, label: "CHANNEL" },
    { x: 1515, y: 308, r: 2.5, label: "LEDGER" },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={46} letterSpacing={3.8} fill="#e8dfc8">CASE FILE - BLOCKS RING LIKE BELLS</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && <g transform="translate(10 42) scale(0.24)"><IceHarvestShed x={0} y={0} s={1} frame={frame} /></g>}
            {i === 1 && (
              <g>
                <rect x={-126} y={56} width={252} height={60} fill="url(#sawdustGrad)" />
                <g transform="translate(-82 -26) scale(0.42)"><CrystalIceBlock x={0} y={0} frame={frame} ringing phase={0.1} /></g>
                <g transform="translate(-14 14) scale(0.42)"><CrystalIceBlock x={0} y={0} frame={frame} ringing phase={0.55} /></g>
              </g>
            )}
            {i === 2 && (
              <g>
                <rect x={-126} y={-20} width={252} height={140} fill="url(#lakeIce)" />
                <polygon points="-24,-20 24,-20 82,114 -82,114" fill="#081322" stroke="#9ec4e6" strokeWidth={2.5} />
                <circle cx={0} cy={38} r={42} fill="url(#amberGlow)" opacity={0.9 * pulse(frame, 1.2)} />
                <circle cx={0} cy={38} r={9} fill="#fff0c4" />
              </g>
            )}
            {i === 3 && (
              <g transform="translate(0 2) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="GULLIVER LAKE LOG" lines={["JAN 8, 1957 - W. KRESS", "70 YEARS CLOSED", "TALLY: __________"]} stamp="DO NOT COUNT" />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={2.2} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={1.5} fill="#33261a">OTIS BRAMWELL&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">1. Never count the blocks aloud</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">2. Never strike a block for its note</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">3. Never take unharvested meltwater</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={closing ? 29 : 31} letterSpacing={1.2} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "HARVEST DECOMMISSIONED" : "DO NOT COUNT OR STRIKE"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const ShedScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="shed" fogOp={0.46} moonX={1580}>
    {/* Frozen expanse of Gulliver Lake extending left beneath the pilings */}
    <rect x={-260} y={715} width={2440} height={425} fill="url(#lakeIce)" opacity={0.92} />
    {/* Snow-banked shoreline wagon track curving up from foreground */}
    <path d="M-220,975 Q360,860 760,810 L2120,765 L2120,1140 L-220,1140 Z" fill="#8298b0" opacity={0.9} />
    <path d="M90,1050 Q460,925 810,835 L990,835 Q730,930 510,1085 Z" fill="#b8cbe0" opacity={0.52} />
    {/* Weathered timber Gulliver Lake Ice Harvest Shed perched on cedar pilings */}
    <IceHarvestShed x={1155} y={625} s={1.04} frame={frame} lit />
    {/* Inspector's storm lantern along the snow-buried track */}
    <Lantern x={295} y={885} s={1.1} frame={frame} />
  </Base>
);

const ChannelScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const prog = (frame * 0.0042) % 1;
  const orbX = 760 + prog * 455;
  const orbY = 895 - prog * 185;
  const orbPulse = pulse(frame, 2.7);
  return (
    <Base frame={frame} dur={dur} kind="channel" fogOp={0.48} moonX={1480}>
      {/* Wide frozen expanse of Gulliver Lake */}
      <rect x={-260} y={670} width={2440} height={490} fill="url(#lakeIce)" />
      {/* Thin patches of drifted January snow over the blue-black lake ice */}
      <ellipse cx={310} cy={835} rx={390} ry={66} fill="#9fb5cc" opacity={0.44} />
      <ellipse cx={1620} cy={865} rx={420} ry={72} fill="#9fb5cc" opacity={0.4} />
      <ellipse cx={480} cy={975} rx={360} ry={58} fill="#b8cbe0" opacity={0.35} />
      {/* Distant dark silhouette of the ice harvest shed & chute along the far timber shore */}
      <g transform="translate(1320 622) scale(0.32)" opacity={0.86}>
        <IceHarvestShed x={0} y={0} s={1} frame={frame} lit={false} />
      </g>
      {/* Straight geometric old ice channel cut 40 yards out into the frozen lake */}
      <polygon points="1185,688 1245,688 945,1085 520,1085" fill="#071220" opacity={0.86} />
      {/* Parallel frozen channel seams catching pale moonlight */}
      <line x1={1185} y1={688} x2={520} y2={1085} stroke="#9cc4e8" strokeWidth={5} opacity={0.85} />
      <line x1={1245} y1={688} x2={945} y2={1085} stroke="#9cc4e8" strokeWidth={5} opacity={0.85} />
      <line x1={1162} y1={688} x2={468} y2={1085} stroke="#cfe3f5" strokeWidth={2} opacity={0.42} />
      <line x1={1268} y1={688} x2={992} y2={1085} stroke="#cfe3f5" strokeWidth={2} opacity={0.42} />
      {/* Subtle cross-block score joints along the frozen channel */}
      {[0.22, 0.45, 0.68, 0.88].map((t, i) => {
        const lx = 1185 + (520 - 1185) * t;
        const rx = 1245 + (945 - 1245) * t;
        const y = 688 + (1085 - 688) * t;
        return <line key={i} x1={lx} y1={y} x2={rx} y2={y} stroke="#5d89b3" strokeWidth={2.5} opacity={0.5} />;
      })}
      {/* Disembodied faint amber glow gliding smoothly toward the shed ramp */}
      <ellipse cx={orbX} cy={orbY + 48} rx={108} ry={22} fill="url(#amberGlow)" opacity={0.52 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={126} fill="url(#amberGlow)" opacity={0.86 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={22} fill="#ffe9b0" opacity={0.95 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={10} fill="#ffffff" opacity={0.9} />
      <Lantern x={270} y={890} s={1.1} frame={frame} />
    </Base>
  );
};

const BlocksScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const sweep = 0.5 + 0.5 * Math.sin(frame * 0.045);
  return (
    <Base frame={frame} dur={dur} kind="blocks" fogOp={0.42}>
      {/* Dark interior timber wall of the first sawdust-packed storage bay */}
      <rect x={110} y={85} width={1700} height={875} fill="#141311" stroke="#090807" strokeWidth={10} />
      {Array.from({ length: 18 }).map((_, i) => (
        <line key={i} x1={155 + i * 94} y1={85} x2={155 + i * 94} y2={960} stroke="#241e18" strokeWidth={4} opacity={0.76} />
      ))}
      {/* Heavy vertical bay partition timber posts */}
      <rect x={445} y={85} width={44} height={875} fill="url(#cedarWood)" stroke="#0f0a07" strokeWidth={6} />
      <rect x={1560} y={85} width={44} height={875} fill="url(#cedarWood)" stroke="#0f0a07" strokeWidth={6} />
      {/* Thick golden pine sawdust bed filling floor of the bay */}
      <path d="M485,785 Q760,745 1045,768 Q1320,790 1560,758 L1560,960 L485,960 Z" fill="url(#sawdustGrad)" stroke="#4f3718" strokeWidth={5} />
      {/* Rough plank inspector walkway on left */}
      <polygon points="110,960 540,960 510,745 110,745" fill="url(#pineDesk)" stroke="#120b07" strokeWidth={6} />
      {/* Three straight tiers of crystal-clear rectangular ice blocks ringing softly under lantern beam */}
      <CrystalIceBlock x={590} y={635} w={235} h={132} frame={frame} ringing phase={0.05} />
      <CrystalIceBlock x={875} y={635} w={235} h={132} frame={frame} ringing phase={0.32} />
      <CrystalIceBlock x={1160} y={635} w={235} h={132} frame={frame} ringing phase={0.6} />
      <CrystalIceBlock x={720} y={488} w={235} h={132} frame={frame} ringing phase={0.2} />
      <CrystalIceBlock x={1010} y={488} w={235} h={132} frame={frame} ringing phase={0.48} />
      <CrystalIceBlock x={865} y={342} w={235} h={132} frame={frame} ringing phase={0.78} />
      {/* Warm sweeping lantern beam crossing the glassy ice faces */}
      <polygon
        points={`320,595 1480,${305 + sweep * 120} 1480,${765 + sweep * 60}`}
        fill="url(#amberGlow)"
        opacity={0.28}
      />
      <Lantern x={295} y={615} s={1.12} frame={frame} />
    </Base>
  );
};

const SawScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="saw" fogOp={0.42}>
    {/* North timber interior wall of the icehouse */}
    <rect x={110} y={85} width={1700} height={875} fill="#161411" stroke="#090807" strokeWidth={10} />
    {Array.from({ length: 16 }).map((_, i) => (
      <line key={i} x1={165 + i * 102} y1={85} x2={165 + i * 102} y2={625} stroke="#261f18" strokeWidth={4} opacity={0.74} />
    ))}
    {/* Heavy timber peg rail across north wall */}
    <rect x={245} y={195} width={1430} height={38} rx={4} fill="url(#cedarWood)" stroke="#0f0b08" strokeWidth={6} />
    {/* 70-year-rusted abandoned ice-harvest tools untouched on iron pegs */}
    <HandIceSaw x={475} y={375} rot={-2} s={0.96} />
    <HandIceSaw x={665} y={380} rot={1.5} s={0.94} />
    <IceTongs x={925} y={365} s={1.15} />
    <IceTongs x={1125} y={368} s={1.08} />
    {/* Spiked wooden pike pole & heavy splitting bar mounted horizontally on lower pegs */}
    <g transform="translate(1410 355)">
      <rect x={-18} y={-155} width={16} height={320} rx={5} fill="url(#cedarWood)" stroke="#120b07" strokeWidth={4} />
      <polygon points="-18,-155 -2,-155 -10,-212" fill="url(#rustSteel)" stroke="#1a110c" strokeWidth={3} />
      <rect x={44} y={-145} width={18} height={305} rx={4} fill="url(#rustSteel)" stroke="#1a110c" strokeWidth={4} />
    </g>
    {/* Subtle frost cobwebs bridging the rusted tool pegs */}
    <path d="M475,212 Q570,258 665,212 M665,212 Q795,264 925,212 M925,212 Q1025,252 1125,212" fill="none" stroke="#c8dcf0" strokeWidth={2} opacity={0.35} />
    {/* Contrasting freshly glazed oak haul-ramp descending toward the lake door */}
    <polygon points="110,960 1810,960 1720,615 200,615" fill="url(#pineDesk)" stroke="#120b07" strokeWidth={8} />
    {/* Glistening black refrozen water glaze streaking down the ramp */}
    <polygon points="485,620 1445,620 1565,955 365,955" fill="url(#wetGlaze)" />
    {/* Iron chute rollers across the ramp */}
    {[685, 795, 900].map((ry, i) => (
      <rect key={i} x={430 - i * 24} y={ry} width={1060 + i * 48} height={24} rx={10} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={4} />
    ))}
    {/* Swept damp half-moons of golden sawdust piled beside the chute edges */}
    <path d="M165,955 Q275,785 415,825 Q370,910 345,955 Z" fill="url(#sawdustGrad)" opacity={0.92} />
    <path d="M1755,955 Q1645,785 1505,825 Q1550,910 1575,955 Z" fill="url(#sawdustGrad)" opacity={0.92} />
    <Lantern x={275} y={850} s={1.08} frame={frame} />
  </Base>
);

const BayScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const dropY = 665 + ((frame * 2.4) % 95);
  return (
    <Base frame={frame} dur={dur} kind="bay" fogOp={0.44}>
      {/* Cavernous deep rear icehouse corridor */}
      <rect x={110} y={85} width={1700} height={875} fill="#11100e" stroke="#080706" strokeWidth={10} />
      {/* Towering receding double-walled sawdust-insulated plank partitions */}
      <polygon points="110,85 520,235 520,835 110,960" fill="#261d15" stroke="#0d0907" strokeWidth={7} />
      <polygon points="1810,85 1400,235 1400,835 1810,960" fill="#261d15" stroke="#0d0907" strokeWidth={7} />
      <rect x={520} y={235} width={880} height={600} fill="#0e131a" stroke="#090a0c" strokeWidth={6} />
      {/* Floor sawdust beds */}
      <polygon points="110,960 1810,960 1400,835 520,835" fill="url(#sawdustGrad)" stroke="#4f3718" strokeWidth={5} />
      {/* Shoulder-high stepped rows of crystal-clear blocks filling second & third bays */}
      <CrystalIceBlock x={615} y={665} w={215} h={124} frame={frame} ringing phase={0.12} />
      <CrystalIceBlock x={865} y={665} w={215} h={124} frame={frame} ringing phase={0.44} />
      <CrystalIceBlock x={1115} y={665} w={215} h={124} frame={frame} ringing phase={0.72} />
      <CrystalIceBlock x={665} y={530} w={215} h={124} frame={frame} ringing phase={0.28} />
      <CrystalIceBlock x={915} y={530} w={215} h={124} frame={frame} ringing phase={0.62} />
      <CrystalIceBlock x={790} y={395} w={215} h={124} frame={frame} ringing phase={0.9} />
      {/* Wooden sawdust crate at base of nearest stack holding shimmering tin dipper */}
      <g transform="translate(520 825)">
        <rect x={-135} y={-45} width={270} height={145} fill="url(#cedarWood)" stroke="#110b07" strokeWidth={6} />
        <line x1={-135} y1={5} x2={135} y2={5} stroke="#1a120c" strokeWidth={4} />
        <line x1={-135} y1={55} x2={135} y2={55} stroke="#1a120c" strokeWidth={4} />
      </g>
      {/* Impossible subzero meltwater droplets beading down from crystal block into tin dipper */}
      <ellipse cx={520} cy={dropY} rx={4.5} ry={8} fill="#d8f2ff" opacity={0.92} />
      <TinDipper x={520} y={762} s={0.95} filled frame={frame} />
      <Lantern x={1610} y={855} s={1.1} frame={frame} />
    </Base>
  );
};

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.38}>
    {/* Foreman's enclosed tally cubby backdrop & scarred pine desk */}
    <rect x={140} y={130} width={1640} height={810} fill="#181310" stroke="#0c0907" strokeWidth={10} />
    <rect x={170} y={640} width={1580} height={290} fill="url(#pineDesk)" stroke="#120a07" strokeWidth={8} />
    <line x1={170} y1={720} x2={1750} y2={720} stroke="#21120b" strokeWidth={4} />
    <line x1={170} y1={815} x2={1750} y2={815} stroke="#21120b" strokeWidth={4} />
    {/* Open cloth-bound Gulliver Lake Ice Company tally ledger */}
    <g transform="translate(725 485) rotate(-2)">
      <rect x={-460} y={-250} width={920} height={500} rx={12} fill="#36322b" stroke="#14110e" strokeWidth={8} />
      <rect x={-436} y={-230} width={432} height={460} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-230} width={432} height={460} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-230} x2={0} y2={230} stroke="#6e5e44" strokeWidth={7} />
      <text x={-220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={1.6} fill="#33261a">GULLIVER LAKE LEDGER</text>
      <text x={220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={1.6} fill="#46566e">HARVEST CHARTER</text>
      {["JAN 4, 1957 - 18 INCH", "JAN 6, 1957 - CLEAR", "JAN 8, 1957 - W. KRESS", "COUNTED & STRUCK ICE", "SHED CLOSED FOREVER"].map((l, i) => (
        <g key={i}>
          <line x1={-405} y1={-118 + i * 64} x2={-35} y2={-118 + i * 64} stroke="#b3a37f" strokeWidth={2} />
          <text x={-398} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={22} fill={i >= 2 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["1967 - BAYS EMPTY", "1989 - BAYS EMPTY", "2026 - BAYS EMPTY", "JAN 8, 2027 - OPEN?", "FOREMAN: ___________"].map((l, i) => (
        <g key={i}>
          <line x1={35} y1={-118 + i * 64} x2={405} y2={-118 + i * 64} stroke="#b3a894" strokeWidth={2} />
          <text x={42} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={22} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Otis Bramwell's yellow index card weighted by rusted iron ice pick */}
    <g transform="translate(1455 470) rotate(3)">
      <rect x={-235} y={-195} width={470} height={390} rx={8} fill="url(#yellowCard)" stroke="#5c4b26" strokeWidth={5} />
      <text x={0} y={-132} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2} fill="#33261a">THREE RULES</text>
      <line x1={-200} y1={-106} x2={200} y2={-106} stroke="#8a7a5c" strokeWidth={3} />
      <text x={-200} y={-44} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">1. Never count blocks aloud</text>
      <text x={-200} y={18} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">2. Never strike any block</text>
      <text x={-200} y={80} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">3. Never take meltwater</text>
      <text x={0} y={152} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} fill="#8c2b22">— OTIS BRAMWELL</text>
      {/* Rusted iron ice pick pinning top right corner */}
      <g transform="translate(125 -165) rotate(-32)">
        <rect x={-18} y={-54} width={36} height={74} rx={12} fill="url(#cedarWood)" stroke="#120b07" strokeWidth={4} />
        <polygon points="-5,20 5,20 0,148" fill="url(#rustSteel)" stroke="#1a110c" strokeWidth={3} />
      </g>
    </g>
    <Lantern x={275} y={825} s={1.08} frame={frame} />
  </Base>
);

const LakeScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const approach = (frame * 0.0045) % 1;
  const orbY = 475 + approach * 165;
  const boom = (frame % 54) / 54;
  return (
    <Base frame={frame} dur={dur} kind="lake" fogOp={0.5} moonX={1480}>
      {/* Outside view through slatted loading opening over frozen Gulliver Lake */}
      <rect x={380} y={420} width={1160} height={320} fill="url(#lakeIce)" />
      {/* Straight ice channel seam heading directly shoreward toward the shed ramp */}
      <polygon points="925,435 995,435 1130,720 790,720" fill="#071220" stroke="#8ebae0" strokeWidth={3.5} />
      {/* Sub-ice resonance pressure booms rippling out beneath the frozen floor */}
      <ellipse cx={960} cy={orbY + 25} rx={75 + boom * 240} ry={16 + boom * 46} fill="none" stroke="#9cd6ff" strokeWidth={3.5} opacity={(1 - boom) * 0.72} />
      {/* Bright surging amber orb gliding straight toward the shed ramp */}
      <ellipse cx={960} cy={orbY + 34} rx={105} ry={22} fill="url(#amberGlow)" opacity={0.62 * pulse(frame, 1.5)} />
      <circle cx={960} cy={orbY} r={145} fill="url(#amberGlow)" opacity={0.94 * pulse(frame, 1.5)} />
      <circle cx={960} cy={orbY} r={28} fill="#ffebba" opacity={0.96} />
      {/* Dark interior timber loading opening framing */}
      <rect x={-120} y={-80} width={520} height={1160} fill="#14110f" stroke="#080706" strokeWidth={10} />
      <rect x={1520} y={-80} width={520} height={1160} fill="#14110f" stroke="#080706" strokeWidth={10} />
      <rect x={390} y={-80} width={1140} height={210} fill="#14110f" stroke="#080706" strokeWidth={10} />
      {/* Upper wooden louver slats across the loading aperture */}
      {[140, 205, 270].map((sy, i) => (
        <rect key={i} x={398} y={sy} width={1124} height={24} fill="#241c14" stroke="#0c0907" strokeWidth={4} opacity={0.9} />
      ))}
      {/* Interior foreground bay floor & ringing crystal blocks waking together in unison */}
      <rect x={360} y={715} width={1200} height={365} fill="url(#sawdustGrad)" stroke="#4f3718" strokeWidth={7} />
      <CrystalIceBlock x={435} y={745} w={245} h={142} frame={frame} ringing phase={0.0} />
      <CrystalIceBlock x={735} y={735} w={245} h={142} frame={frame} ringing phase={0.33} />
      <CrystalIceBlock x={1035} y={745} w={245} h={142} frame={frame} ringing phase={0.66} />
      <Lantern x={295} y={850} s={1.06} frame={frame} />
    </Base>
  );
};

const MalletScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="mallet" fogOp={0.44}>
    {/* Dramatic close-up of the climax at the foreman's saw-bench beside the open bay */}
    <rect x={100} y={85} width={1720} height={875} fill="#14110f" stroke="#090706" strokeWidth={10} />
    <polygon points="100,960 1820,960 1750,515 170,515" fill="url(#pineDesk)" stroke="#110a07" strokeWidth={8} />
    {/* Left: edge of ringing crystal block tempting a strike */}
    <CrystalIceBlock x={165} y={555} w={280} h={175} frame={frame} ringing phase={0.18} />
    {/* Center: oak-handled iron testing mallet vibrating softly — completely UNTOUCHED */}
    <TestingMallet x={775} y={685} s={1.14} frame={frame} vibrating />
    {/* Lower-center-right: nudged crate & battered tin dipper tipped dry into the frozen dirt */}
    <ellipse cx={1045} cy={875} rx={88} ry={22} fill="#1b2633" opacity={0.78} />
    <TinDipper x={990} y={838} s={0.78} filled={false} tipped frame={frame} />
    {/* Right: State Parks Cold-Water Refuge Order + crimped brass conservation seal */}
    <g transform="translate(1435 580) rotate(2)">
      <rect x={-215} y={-235} width={430} height={470} rx={8} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={1.5} fill="#203b25">STATE PARKS ORDER</text>
      <line x1={-182} y1={-148} x2={182} y2={-148} stroke="#8a7a5c" strokeWidth={3} />
      <text x={0} y={-100} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} fill="#2d334c">GULLIVER LAKE CHANNEL</text>
      <text x={0} y={-50} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">COLD-WATER REFUGE</text>
      <text x={0} y={0} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} fill="#2d334c">PROTECTED HABITAT</text>
      <text x={0} y={50} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19} fill="#8c2b22">NO HARVEST PERMITTED</text>
      {/* Crimped brass conservation seal + iron chute bar clasp */}
      <rect x={-165} y={108} width={330} height={36} rx={6} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={4} />
      <circle cx={0} cy={126} r={48} fill="url(#brassSeal)" stroke="#3d290c" strokeWidth={6} />
      <circle cx={0} cy={126} r={34} fill="none" stroke="#fff0c4" strokeWidth={2.5} />
      <text x={0} y={122} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#241707">MI PARKS</text>
      <text x={0} y={140} textAnchor="middle" fontFamily="Georgia,serif" fontSize={13} fill="#241707">SEALED</text>
    </g>
    <Lantern x={240} y={865} s={1.04} frame={frame} />
  </Base>
);

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="certificate" dawn fogOp={0.28}>
    {/* Smooth snow-swept frozen Gulliver Lake at pale steel-blue winter dawn */}
    <rect x={-260} y={715} width={2440} height={425} fill="url(#lakeIceDawn)" opacity={0.85} />
    {/* Quiet silent Gulliver Lake Ice Harvest Shed with State Parks plaque on dark doors */}
    <IceHarvestShed x={470} y={665} s={0.62} frame={frame} lit={false} plaque />
    {/* Close-up riveted aluminum State Parks plaque in foreground center */}
    <g transform="translate(955 785) rotate(-3)">
      <rect x={-165} y={-88} width={330} height={176} rx={10} fill="url(#tinMetal)" stroke="#232c36" strokeWidth={6} />
      {[-144, 144].map((rx, i) => (
        <g key={i}>
          <circle cx={rx} cy={-66} r={7} fill="#36414d" />
          <circle cx={rx} cy={66} r={7} fill="#36414d" />
        </g>
      ))}
      <text x={0} y={-28} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.4} fill="#183320">STATE PARKS HABITAT</text>
      <text x={0} y={12} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} fill="#1d2836">GULLIVER LAKE</text>
      <text x={0} y={50} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19} fill="#7d251d">HARVEST CLOSED</text>
    </g>
    {/* Official County Record & State Parks Certificate of Permanent Decommissioning */}
    <DocumentCard
      x={1405}
      y={440}
      s={0.94}
      rot={2}
      title="COUNTY & PARKS RECORD"
      lines={["GULLIVER LAKE, MICHIGAN", "WINTER SPAWNING SANCTUARY", "ICE CHARTER VOIDED"]}
      stamp="HARVEST DECOMMISSIONED"
      stampColor="#2f6630"
    />
    <Lantern x={235} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "shed": return <ShedScene frame={frame} dur={dur} />;
      case "channel": return <ChannelScene frame={frame} dur={dur} />;
      case "blocks": return <BlocksScene frame={frame} dur={dur} />;
      case "saw": return <SawScene frame={frame} dur={dur} />;
      case "bay": return <BayScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "lake": return <LakeScene frame={frame} dur={dur} />;
      case "mallet": return <MalletScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <ShedScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-ice.webp")} style={{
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
