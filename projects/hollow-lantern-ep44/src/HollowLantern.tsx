import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep44 — The Winter Salt Works on Brine Hollow Road Where the Pans Boil Without Fire.
// Night File 2.5D layered parallax fog/forest + shuttered brine salt works in Garrison County.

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
  saltworks: [-26, 22, 12, -12, 1.01, 1.1],
  pans: [24, -22, -10, 12, 1.01, 1.095],
  brinewell: [-22, 24, -12, 10, 1.02, 1.105],
  sacks: [22, -20, 10, -10, 1.01, 1.095],
  ledger: [-18, 18, -8, 10, 1.01, 1.085],
  rules: [18, -18, 12, -10, 1.01, 1.09],
  boiling: [-24, 24, 16, -16, 1.02, 1.115],
  steam: [18, -20, -14, 14, 1.02, 1.105],
  contract: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.saltworks;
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
    <linearGradient id="shedWallNight" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#28313c" /><stop offset="50%" stopColor="#3c4654" /><stop offset="100%" stopColor="#1c232c" />
    </linearGradient>
    <linearGradient id="shedTimber" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#362619" /><stop offset="50%" stopColor="#5c422a" /><stop offset="100%" stopColor="#23180f" />
    </linearGradient>
    <linearGradient id="shedFloor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#443324" /><stop offset="52%" stopColor="#2a1f16" /><stop offset="100%" stopColor="#150f0a" />
    </linearGradient>
    <linearGradient id="panIron" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#4d5561" /><stop offset="48%" stopColor="#2b313b" /><stop offset="100%" stopColor="#141921" />
    </linearGradient>
    <linearGradient id="saltCrust" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f5f8fc" /><stop offset="55%" stopColor="#dbe4ef" /><stop offset="100%" stopColor="#a7b7ca" />
    </linearGradient>
    <linearGradient id="brineSurface" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffe5b4" stopOpacity="0.88" /><stop offset="55%" stopColor="#b5c9db" stopOpacity="0.72" /><stop offset="100%" stopColor="#2a4057" stopOpacity="0.92" />
    </linearGradient>
    <linearGradient id="brickMasonry" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#6b3d30" /><stop offset="52%" stopColor="#4a2b24" /><stop offset="100%" stopColor="#291815" />
    </linearGradient>
    <linearGradient id="burlapCloth" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#d9c39b" /><stop offset="55%" stopColor="#b89d72" /><stop offset="100%" stopColor="#856e4b" />
    </linearGradient>
    <linearGradient id="granitePier" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#454f5c" /><stop offset="50%" stopColor="#2e3742" /><stop offset="100%" stopColor="#1a212b" />
    </linearGradient>
    <linearGradient id="amberSlit" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffe1a8" stopOpacity="0.94" /><stop offset="55%" stopColor="#ffb84d" stopOpacity="0.82" /><stop offset="100%" stopColor="#9c5c20" stopOpacity="0.84" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 44, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(144);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 244 }) => {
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
  const rnd = mulberry32(202744);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={74} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={129} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep44 Brine Hollow Winter Salt Works Components ----------

const FurnaceArch: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {/* Crumbled brick & fieldstone furnace pier */}
    <rect x={-165} y={-25} width={330} height={155} rx={6} fill="url(#brickMasonry)" stroke="#160d0b" strokeWidth={6} />
    {/* Mortar courses */}
    {[8, 42, 76, 108].map((by, i) => (
      <line key={i} x1={-162} y1={by} x2={162} y2={by} stroke="#1f120f" strokeWidth={3} opacity={0.75} />
    ))}
    {/* Dark caved-in furnace arch mouth with jagged broken voussoirs */}
    <path d="M-98,130 L-98,52 Q-90,12 -38,6 L-12,24 L18,4 Q86,12 98,56 L98,130 Z" fill="#0b0e14" stroke="#241512" strokeWidth={6} />
    {/* Fallen grey masonry rubble inside dark cold firebox */}
    <polygon points="-76,128 -44,96 -10,104 12,128" fill="#4f5661" stroke="#181c22" strokeWidth={3} />
    <polygon points="4,128 38,88 78,108 86,128" fill="#5e443d" stroke="#181210" strokeWidth={3} />
    <polygon points="-32,128 0,102 36,128" fill="#6e7785" stroke="#1c2129" strokeWidth={3} />
    {/* Clean untouched winter snow drifted inside collapsed arch */}
    <path d="M-94,130 Q-48,106 0,118 Q48,104 94,130 Z" fill="#d3e2f0" opacity={0.9} />
    <ellipse cx={-122} cy={-22} rx={36} ry={10} fill="#d6e4f2" opacity={0.8} />
    <ellipse cx={124} cy={-22} rx={34} ry={9} fill="#d6e4f2" opacity={0.78} />
  </g>
);

const SaltPan: React.FC<{ x: number; y: number; w?: number; h?: number; boiling?: boolean; wet?: boolean; frame: number }> =
  ({ x, y, w = 380, h = 88, boiling = false, wet = false, frame }) => {
    const hum = boiling ? flicker(frame, x * 0.02 + 1.4) : 1;
    const rnd = mulberry32(4400 + Math.round(Math.abs(x)));
    const plumes = Array.from({ length: 8 }, () => ({
      ox: (rnd() - 0.5) * w * 0.72,
      rx: 28 + rnd() * 34,
      ry: 16 + rnd() * 18,
      sp: 1.4 + rnd() * 1.4,
      ph: rnd() * 90,
    }));
    const bubbles = Array.from({ length: 12 }, () => ({
      bx: (rnd() - 0.5) * w * 0.78,
      by: -h * 0.28 + (rnd() - 0.5) * 14,
      ph: rnd() * 40,
      mr: 5 + rnd() * 6,
    }));
    return (
      <g transform={`translate(${x} ${y})`}>
        {boiling && (
          <g>
            <ellipse cx={0} cy={-h * 1.3} rx={w * 0.68} ry={h * 1.6} fill="url(#amberGlow)" opacity={0.44 * hum} />
            <g filter="url(#blur14)" opacity={0.58 * hum}>
              {plumes.map((p, i) => {
                const t = ((frame * p.sp + p.ph) % 100) / 100;
                const py = -h * 0.45 - t * 210;
                const px = p.ox + Math.sin(frame * 0.03 + i) * 18;
                return (
                  <ellipse
                    key={i}
                    cx={px}
                    cy={py}
                    rx={p.rx * (0.7 + t * 0.9)}
                    ry={p.ry * (0.7 + t * 0.85)}
                    fill={i % 2 === 0 ? "#ffe3ad" : "#dce8f5"}
                    opacity={(1 - t) * 0.82}
                  />
                );
              })}
            </g>
          </g>
        )}
        {/* Shallow wrought-iron evaporation pan walls */}
        <polygon
          points={`${-w / 2},${-h / 2} ${w / 2},${-h / 2} ${w * 0.46},${h / 2} ${-w * 0.46},${h / 2}`}
          fill="url(#panIron)"
          stroke="#0d1118"
          strokeWidth={6}
        />
        {/* Rivet studs along iron side wall */}
        {[-0.36, -0.18, 0, 0.18, 0.36].map((f, idx) => (
          <circle key={idx} cx={w * f} cy={4} r={3.5} fill="#5e6978" />
        ))}
        {/* Interior pan surface: rolling brine when boiling, chalky crusted salt when dry */}
        <ellipse
          cx={0}
          cy={-h / 2 + 4}
          rx={w * 0.48}
          ry={22}
          fill={boiling ? "url(#brineSurface)" : "url(#saltCrust)"}
          stroke="#19202a"
          strokeWidth={4}
        />
        {/* Thick white crystallized salt crust clinging along the iron rim */}
        <path
          d={`M${-w * 0.49},${-h / 2 + 4} Q${-w * 0.25},${-h / 2 - 11} 0,${-h / 2 - 6} Q${w * 0.25},${-h / 2 - 12} ${w * 0.49},${-h / 2 + 4}`}
          fill="none"
          stroke={wet || boiling ? "#ffffff" : "#dde6f0"}
          strokeWidth={9}
          strokeLinecap="round"
        />
        <path
          d={`M${-w * 0.46},${-h / 2 + 16} Q${-w * 0.18},${-h / 2 + 27} 0,${-h / 2 + 22} Q${w * 0.22},${-h / 2 + 28} ${w * 0.46},${-h / 2 + 16}`}
          fill="none"
          stroke={wet || boiling ? "#f5fbff" : "#cfdbe8"}
          strokeWidth={7}
          strokeLinecap="round"
        />
        {/* Animated rolling boil bubbles */}
        {boiling && bubbles.map((b, i) => {
          const t = ((frame * 1.4 + b.ph) % 36) / 36;
          return (
            <circle
              key={i}
              cx={b.bx}
              cy={b.by - t * 8}
              r={2 + t * b.mr}
              fill="none"
              stroke="#fff4d6"
              strokeWidth={2.2}
              opacity={(1 - t) * 0.85}
            />
          );
        })}
        {/* Fresh glistening brine droplets on cold rim when wet */}
        {wet && [-0.34, -0.14, 0.08, 0.28].map((f, i) => (
          <circle key={i} cx={w * f} cy={-h / 2 + 26 + (i % 2) * 8} r={4} fill="#e8f6ff" opacity={0.9} />
        ))}
      </g>
    );
  };

const SaltSackStack: React.FC<{ x: number; y: number; s?: number; rows?: number; cols?: number; routeLabel?: string }> =
  ({ x, y, s = 1, rows = 4, cols = 3, routeLabel }) => {
    const sw = 88;
    const sh = 46;
    const totalW = cols * sw;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Dry timber platform skids */}
        <rect x={-totalW / 2 - 14} y={24} width={44} height={24} rx={3} fill="url(#shedTimber)" stroke="#110b06" strokeWidth={4} />
        <rect x={totalW / 2 - 30} y={24} width={44} height={24} rx={3} fill="url(#shedTimber)" stroke="#110b06" strokeWidth={4} />
        <rect x={-totalW / 2 - 20} y={14} width={totalW + 40} height={14} rx={3} fill="#4d3724" stroke="#110b06" strokeWidth={3.5} />
        {/* Plump hand-stitched burlap salt sacks */}
        {Array.from({ length: rows }).map((_, r) => {
          const ry = -r * (sh - 4) - 18;
          const rowCols = r === rows - 1 && cols > 2 ? cols - 1 : cols;
          const rowOffset = (cols - rowCols) * (sw / 2);
          return (
            <g key={r}>
              {Array.from({ length: rowCols }).map((__, c) => {
                const sx = -totalW / 2 + rowOffset + c * sw + sw / 2;
                return (
                  <g key={c} transform={`translate(${sx} ${ry})`}>
                    <rect x={-sw * 0.47} y={-sh / 2} width={sw * 0.94} height={sh} rx={16} fill="url(#burlapCloth)" stroke="#3d2e1b" strokeWidth={3.5} />
                    {/* Tied burlap corner ears */}
                    <ellipse cx={-sw * 0.44} cy={-sh * 0.34} rx={7} ry={5} fill="#a88c60" stroke="#3d2e1b" strokeWidth={2} />
                    <ellipse cx={sw * 0.44} cy={-sh * 0.34} rx={7} ry={5} fill="#a88c60" stroke="#3d2e1b" strokeWidth={2} />
                    {/* Hand-stitched seam line */}
                    <line x1={-sw * 0.34} y1={-sh * 0.34} x2={sw * 0.34} y2={-sh * 0.34} stroke="#4f3b22" strokeWidth={2} strokeDasharray="5 4" />
                    {/* Crisp black road stencil mark */}
                    <text x={0} y={7} textAnchor="middle" fontFamily="Georgia,serif" fontSize={11} letterSpacing={0.9} fill="#1f1b16">ROAD SALT</text>
                  </g>
                );
              })}
            </g>
          );
        })}
        {routeLabel && (
          <g transform={`translate(0 ${-rows * (sh - 4) - 30})`}>
            <rect x={-96} y={-24} width={192} height={28} rx={4} fill="#231a12" stroke="#5c4228" strokeWidth={2.5} />
            <text x={0} y={-5} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} letterSpacing={1.3} fill="#f2d7a0">{routeLabel}</text>
          </g>
        )}
      </g>
    );
  };

const BrineWell: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {/* Timber-cribbed brine well box */}
    <rect x={-145} y={-18} width={290} height={195} rx={6} fill="url(#shedTimber)" stroke="#110b06" strokeWidth={7} />
    {[18, 56, 94, 132].map((ly, i) => (
      <line key={i} x1={-142} y1={ly} x2={142} y2={ly} stroke="#1a1109" strokeWidth={4.5} />
    ))}
    {/* Heavy bolted plank cap & iron strap bolts */}
    <rect x={-162} y={-46} width={324} height={34} rx={4} fill="#4c3622" stroke="#110b06" strokeWidth={6} />
    {[-112, 0, 112].map((bx, i) => (
      <g key={i}>
        <rect x={bx - 12} y={-48} width={24} height={42} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={3} />
        <circle cx={bx} cy={-26} r={5} fill="#8a96a6" />
      </g>
    ))}
    {/* Thick pillow of windblown winter snow resting over bolted cap */}
    <path d="M-156,-46 Q-80,-86 0,-74 Q82,-88 156,-46 Z" fill="#dce8f5" stroke="#9ab0c7" strokeWidth={3} />
    {/* Frozen wooden pump beam & iron intake pipe plugged with clear winter ice */}
    <rect x={-18} y={-230} width={36} height={162} fill="url(#shedTimber)" stroke="#110b06" strokeWidth={5} />
    <line x1={-105} y1={-185} x2={118} y2={-145} stroke="#4a3421" strokeWidth={18} strokeLinecap="round" />
    <line x1={-105} y1={-185} x2={118} y2={-145} stroke="#dbe8f5" strokeWidth={4} opacity={0.65} />
    {/* Iron intake pipe with clear ice plug */}
    <rect x={144} y={-4} width={150} height={28} rx={4} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={5} />
    <ellipse cx={294} cy={10} rx={12} ry={16} fill="#cfe8ff" stroke="#7aa3c7" strokeWidth={3} />
    <polygon points="282,22 302,22 292,58" fill="#d9eeff" opacity={0.86} />
  </g>
);

const SaltWorksBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; sealed?: boolean; steaming?: boolean }> =
  ({ x, y, s, frame, lit = true, sealed = false, steaming = false }) => {
    const glow = pulse(frame, 1.8) * flicker(frame, 0.7);
    const rnd = mulberry32(4411);
    const roofSteam = Array.from({ length: 7 }, () => ({
      ox: -200 + rnd() * 260,
      rx: 38 + rnd() * 44,
      ry: 18 + rnd() * 20,
      sp: 1.1 + rnd() * 1.1,
      ph: rnd() * 90,
    }));
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Stone foundation piers & snowy loading apron */}
        {[-375, -195, -15, 165, 345].map((px, i) => (
          <rect key={i} x={px} y={134} width={58} height={74} fill="url(#granitePier)" stroke="#0d131b" strokeWidth={6} />
        ))}
        <rect x={-410} y={118} width={820} height={24} fill="url(#shedTimber)" stroke="#120b07" strokeWidth={6} />
        {/* Crumbled half-collapsed brick chimney cold and snow-capped at rear right */}
        <g transform="translate(268 -310)">
          <polygon points="-28,155 -28,-62 -10,-78 6,-56 26,-70 28,155" fill="url(#brickMasonry)" stroke="#160c0a" strokeWidth={6} />
          <path d="M-30,-62 L-10,-82 L6,-58 L28,-72 L28,-58 L-30,-48 Z" fill="#dce8f4" opacity={0.94} />
        </g>
        {/* Open-sided covered loading platform extension on right */}
        <g transform="translate(295 20)">
          <rect x={-95} y={-110} width={220} height={208} fill="#14181e" stroke="#0c1016" strokeWidth={6} />
          {lit && <ellipse cx={12} cy={8} rx={115} ry={85} fill="url(#amberGlow)" opacity={0.34 * glow} />}
          <polygon points="-108,-108 138,-60 138,-44 -108,-90" fill="#18202b" stroke="#0c1016" strokeWidth={6} />
          <polygon points="-112,-116 144,-66 138,-56 -112,-104" fill="#d3e1ef" opacity={0.94} />
          <rect x={106} y={-52} width={22} height={150} fill="url(#shedTimber)" stroke="#100a06" strokeWidth={5} />
          {lit && <SaltSackStack x={6} y={78} s={0.56} rows={3} cols={3} />}
        </g>
        {/* Main weathered board-and-batten pan shed body */}
        <rect x={-390} y={-165} width={640} height={284} fill="url(#shedWallNight)" stroke="#10151c" strokeWidth={8} />
        {/* Vertical plank seams glowing warm amber when lit */}
        {Array.from({ length: 17 }).map((_, i) => {
          const sx = -362 + i * 38;
          const leaky = lit && (i % 3 === 1 || i === 5 || i === 11);
          return (
            <g key={i}>
              <line x1={sx} y1={-160} x2={sx} y2={116} stroke={leaky ? "#ffb84d" : "#1a2029"} strokeWidth={leaky ? 4 : 3} opacity={leaky ? 0.82 * glow : 0.78} />
              {leaky && <line x1={sx} y1={-150} x2={sx} y2={108} stroke="#fff0c4" strokeWidth={1.6} opacity={0.55 * glow} />}
            </g>
          );
        })}
        {/* Steep snow-laden gable roof */}
        <polygon points="-450,-160 -70,-345 310,-160" fill="#18202b" stroke="#0c1016" strokeWidth={8} />
        <polygon points="-462,-166 -70,-362 322,-166 292,-144 -70,-326 -432,-144" fill="#d3e1ef" opacity={0.95} />
        {/* Long raised louvered steam cupola along roof ridge */}
        <g transform="translate(-70 -288)">
          {lit && <ellipse cx={0} cy={0} rx={210} ry={85} fill="url(#amberGlow)" opacity={0.64 * glow} />}
          {(lit || steaming) && (
            <g filter="url(#blur14)" opacity={steaming ? 0.62 * glow : 0.34 * glow}>
              {roofSteam.map((rs, idx) => {
                const t = ((frame * rs.sp + rs.ph) % 100) / 100;
                return (
                  <ellipse
                    key={idx}
                    cx={rs.ox + 70 + Math.sin(frame * 0.02 + idx) * 20}
                    cy={-28 - t * 140}
                    rx={rs.rx * (0.7 + t * 0.8)}
                    ry={rs.ry * (0.7 + t * 0.8)}
                    fill={idx % 2 === 0 ? "#ffe2aa" : "#d9e6f5"}
                    opacity={(1 - t) * 0.85}
                  />
                );
              })}
            </g>
          )}
          <rect x={-136} y={-36} width={272} height={68} rx={4} fill="#202732" stroke="#0d1117" strokeWidth={6} />
          {[-20, -4, 12].map((ly, j) => (
            <rect key={j} x={-120} y={ly} width={240} height={9} rx={2} fill={lit ? "url(#amberSlit)" : "#10161f"} opacity={lit ? 0.92 * glow : 0.9} />
          ))}
          <polygon points="-152,-34 0,-64 152,-34" fill="#d3e1ef" stroke="#10151c" strokeWidth={5} />
        </g>
        {/* Cut power wire hanging dead at left eave */}
        <g transform="translate(-398 -142)">
          <rect x={-16} y={-8} width={22} height={16} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={3} />
          <path d="M-14,4 C-38,18 -44,48 -26,64 C-10,76 -34,98 -18,118" fill="none" stroke="#171d26" strokeWidth={4.5} strokeLinecap="round" />
        </g>
        {/* Faded painted timber sign */}
        <rect x={-292} y={-146} width={444} height={38} fill="#212832" stroke="#0f141b" strokeWidth={3.5} />
        <text x={-70} y={-120} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={2.4} fill="#d2d8de" opacity={0.88}>BRINE HOLLOW SALT WORKS</text>
        {/* Shuttered steam vent bay on left front */}
        <g transform="translate(-258 -16)">
          {lit && <ellipse cx={0} cy={0} rx={110} ry={115} fill="url(#amberGlow)" opacity={0.56 * glow} />}
          <rect x={-56} y={-68} width={112} height={136} rx={3} fill="#1d242e" stroke="#0d1117" strokeWidth={6} />
          {[-44, -22, 0, 22, 44].map((ly, j) => (
            <rect key={j} x={-44} y={ly - 4} width={88} height={10} rx={2} fill={lit ? "url(#amberSlit)" : "#121821"} opacity={lit ? 0.9 * glow : 0.92} />
          ))}
        </g>
        {/* Heavy plank side door + bolted exterior cast-iron county inspection box */}
        <g transform="translate(88 18)">
          <rect x={-54} y={-72} width={108} height={172} fill="url(#shedTimber)" stroke="#120c08" strokeWidth={7} />
          <line x1={-46} y1={-60} x2={46} y2={88} stroke="#1c120a" strokeWidth={5} />
          <line x1={46} y1={-60} x2={-46} y2={88} stroke="#1c120a" strokeWidth={5} />
          <rect x={-44} y={6} width={22} height={24} rx={4} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={3} />
          <g transform="translate(76 -16)">
            <rect x={-18} y={-24} width={36} height={48} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
            <rect x={-11} y={-16} width={22} height={32} fill={sealed ? "#e8dfc8" : "#2b3847"} />
            {sealed && <circle cx={0} cy={6} r={6} fill="#2f6630" />}
          </g>
        </g>
        {/* Snow banks against foundation */}
        <ellipse cx={-280} cy={195} rx={125} ry={22} fill="#cfe0f0" opacity={0.8} />
        <ellipse cx={225} cy={198} rx={145} ry={24} fill="#cfe0f0" opacity={0.78} />
      </g>
    );
  };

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

// ---------- 10 Distinct Ep44 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "SALT WORKS", fs: 22, ls: 1.4 },
    { x: 775, y: 308, r: 2, label: "PANS", fs: 24, ls: 2.0 },
    { x: 1145, y: 335, r: -2, label: "LEDGER", fs: 24, ls: 1.8 },
    { x: 1515, y: 308, r: 2.5, label: "SACKS", fs: 24, ls: 1.8 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={46} letterSpacing={3.5} fill="#e8dfc8">CASE FILE - PANS BOIL ALONE</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g transform="translate(8 42) scale(0.24)">
                <SaltWorksBuilding x={0} y={0} s={1} frame={frame} lit={!closing} sealed={closing} steaming={!closing} />
              </g>
            )}
            {i === 1 && (
              <g>
                <ellipse cx={0} cy={-10} rx={110} ry={95} fill="url(#amberGlow)" opacity={closing ? 0.14 : 0.44} />
                <FurnaceArch x={0} y={42} s={0.52} />
                <SaltPan x={0} y={12} w={196} h={46} boiling={!closing} frame={frame} />
              </g>
            )}
            {i === 2 && (
              <g transform="translate(0 4) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="BRINE HOLLOW LEDGER" lines={["1903 ROAD-SALT BOND", "CONTRACT 84 UNFILLED", "WINTER ORDER OPEN"]} stamp="NEVER TASTE" />
              </g>
            )}
            {i === 3 && (
              <g>
                <ellipse cx={0} cy={-8} rx={115} ry={82} fill="url(#amberGlow)" opacity={closing ? 0.12 : 0.36 * pulse(frame, 1.5)} />
                <SaltSackStack x={0} y={76} s={0.78} rows={3} cols={3} routeLabel={closing ? "EMPTY DECK" : "NORTH SPUR 4"} />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={c.fs} letterSpacing={c.ls} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={28} letterSpacing={1.5} fill="#33261a">OWEN KELTON&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">1. Never taste the brine</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">2. Never count the morning sacks aloud</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">3. Never sweep spilled salt back into a pan</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={1.4} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "CONTRACT RETIRED" : "NEVER TASTE THE BRINE"}
        </text>
      </g>
      {/* Closing anthology detail: neat little pinch of dry sparkling white salt beside the left lantern */}
      {closing && (
        <g transform="translate(362 912)">
          <path d="M-38,14 Q-12,-14 2,-16 Q18,-12 40,14 Z" fill="url(#saltCrust)" stroke="#9ab0c7" strokeWidth={2.5} />
          <circle cx={-12} cy={4} r={2.5} fill="#ffffff" />
          <circle cx={6} cy={-3} r={2.8} fill="#ffffff" />
          <circle cx={20} cy={7} r={2.2} fill="#ffffff" />
          <circle cx={-26} cy={12} r={2} fill="#e6f1fc" />
        </g>
      )}
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const SaltworksScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="saltworks" fogOp={0.46} moonX={1580}>
    {/* Brine Hollow snowy ridge & icy hollow floor */}
    <path d="M-240,865 Q380,785 960,745 Q1520,715 2140,805 L2140,1140 L-240,1140 Z" fill="#89a0b8" opacity={0.88} />
    <path d="M520,765 Q1090,718 1680,770 Q1380,838 840,838 Z" fill="#c7d8e8" opacity={0.55} />
    {/* Warm amber bars spilling across untouched snow below pan shed */}
    <ellipse cx={1090} cy={820} rx={390} ry={52} fill="url(#amberGlow)" opacity={0.38 * pulse(frame, 1.4)} />
    {/* Untouched snow-drifted lane curving up from Brine Hollow Road */}
    <path d="M80,1095 Q410,955 730,810 L895,810 Q605,960 315,1105 Z" fill="#7c93ac" opacity={0.45} stroke="#364b63" strokeWidth={4} />
    {/* Leaning stripped utility pole on far left */}
    <g transform="translate(360 640) rotate(-7)">
      <rect x={-10} y={-220} width={20} height={310} fill="url(#shedTimber)" stroke="#110c08" strokeWidth={4} />
      <rect x={-52} y={-195} width={104} height={14} fill="#3c2a1b" stroke="#110c08" strokeWidth={3} />
      <path d="M-38,-181 Q-54,-112 -22,-66" fill="none" stroke="#18202a" strokeWidth={3.5} />
    </g>
    {/* Weathered Brine Hollow Road signpost */}
    <g transform="translate(220 760)">
      <rect x={-10} y={-55} width={20} height={140} fill="url(#shedTimber)" stroke="#110c08" strokeWidth={4} />
      <rect x={-96} y={-42} width={192} height={36} rx={3} fill="#252c36" stroke="#0d1117" strokeWidth={4} />
      <text x={0} y={-18} textAnchor="middle" fontFamily="Georgia,serif" fontSize={15} letterSpacing={1.4} fill="#d2dae3">BRINE HOLLOW RD</text>
    </g>
    {/* Hero shuttered brine salt works */}
    <SaltWorksBuilding x={1085} y={605} s={0.94} frame={frame} lit steaming />
    <Lantern x={285} y={890} s={1.1} frame={frame} />
  </Base>
);

const PansScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cadence = 0.5 + 0.5 * Math.sin(frame * 0.09);
  return (
    <Base frame={frame} dur={dur} kind="pans" fogOp={0.44} moonX={1485}>
      {/* Weathered exterior siding wall occupying left & center */}
      <g transform="translate(760 515)">
        <rect x={-690} y={-440} width={1210} height={860} fill="url(#shedWallNight)" stroke="#0f141c" strokeWidth={9} />
        {Array.from({ length: 16 }).map((_, i) => (
          <line key={i} x1={-640 + i * 74} y1={-436} x2={-640 + i * 74} y2={416} stroke="#1a2029" strokeWidth={4.5} opacity={0.78} />
        ))}
        {/* Roof cornice + heavy curtain of winter icicles */}
        <rect x={-720} y={-458} width={1270} height={38} fill="#1b222c" stroke="#0b0f14" strokeWidth={6} />
        <rect x={-720} y={-468} width={1270} height={18} rx={4} fill="#d6e4f2" opacity={0.94} />
        {Array.from({ length: 16 }).map((_, i) => (
          <polygon key={i} points={`${-640 + i * 76},-420 ${-622 + i * 76},-420 ${-631 + i * 76},${-355 + (i % 3) * 28}`} fill="#c9e0f5" opacity={0.84} />
        ))}
        {/* Frost-locked wooden steam vent shutter on left */}
        <g transform="translate(-405 -15)">
          <rect x={-88} y={-210} width={176} height={420} fill="#252f3a" stroke="#0d1117" strokeWidth={7} />
          {Array.from({ length: 9 }).map((_, j) => (
            <line key={j} x1={-68} y1={-172 + j * 42} x2={68} y2={-172 + j * 42} stroke="#141a22" strokeWidth={6} />
          ))}
          <ellipse cx={72} cy={-126} rx={36} ry={16} fill="#cfe3f5" opacity={0.62} />
          <ellipse cx={72} cy={124} rx={36} ry={16} fill="#cfe3f5" opacity={0.62} />
        </g>
        {/* Cutaway peek through warped cedar board into dim firing bay */}
        <g transform="translate(85 15)">
          <rect x={-320} y={-275} width={620} height={520} rx={10} fill="#0e131a" stroke="#dbe9f7" strokeWidth={6} />
          <ellipse cx={0} cy={-40} rx={340} ry={260} fill="url(#amberGlow)" opacity={0.44 + 0.16 * cadence} />
          {/* Collapsed snow-choked stone furnace arches beneath pans */}
          <FurnaceArch x={-135} y={102} s={0.78} />
          <FurnaceArch x={135} y={102} s={0.78} />
          {/* Shallow white-crusted iron evaporation pans boiling without fire */}
          <SaltPan x={-135} y={42} w={245} h={64} boiling frame={frame} />
          <SaltPan x={135} y={42} w={245} h={64} boiling frame={frame} />
          {/* Frost border along peek opening */}
          <path d="M-320,-275 L-220,-275 Q-275,-225 -320,-185 Z" fill="#dbe8f5" opacity={0.56} />
          <path d="M300,-275 L205,-275 Q260,-230 300,-190 Z" fill="#dbe8f5" opacity={0.52} />
        </g>
      </g>
      {/* Golden light spilled across exterior snow */}
      <ellipse cx={860} cy={955} rx={360} ry={46} fill="url(#amberGlow)" opacity={0.36 + 0.22 * cadence} />
      {/* Drifted fence posts on far right */}
      <g transform="translate(1570 735)">
        {[-65, 65].map((px, i) => (
          <g key={i} transform={`translate(${px} ${i * 18})`}>
            <rect x={-14} y={-95} width={28} height={155} rx={4} fill="url(#shedTimber)" stroke="#110c08" strokeWidth={5} />
            <ellipse cx={0} cy={-95} rx={16} ry={6} fill="#dce8f4" opacity={0.92} />
          </g>
        ))}
        <line x1={-62} y1={-40} x2={68} y2={-22} stroke="#3c2b1d" strokeWidth={8} />
      </g>
      <Lantern x={245} y={890} s={1.08} frame={frame} />
    </Base>
  );
};

const BrinewellScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="brinewell" fogOp={0.36}>
    {/* Freezing pan shed interior */}
    <rect x={70} y={40} width={1780} height={970} fill="#121417" stroke="#090705" strokeWidth={10} />
    {/* Overhead roof trusses */}
    {[-380, 0, 380].map((tx, i) => (
      <g key={i} transform={`translate(${960 + tx} 165)`}>
        <line x1={-220} y1={-120} x2={220} y2={-120} stroke="#281d15" strokeWidth={16} />
        <line x1={-200} y1={-120} x2={0} y2={18} stroke="#221811" strokeWidth={10} />
        <line x1={200} y1={-120} x2={0} y2={18} stroke="#221811" strokeWidth={10} />
      </g>
    ))}
    {/* Wide plank shed floor */}
    <polygon points="70,990 1850,990 1510,550 410,550" fill="url(#shedFloor)" stroke="#0d0905" strokeWidth={7} />
    {/* Left: Deep timber-cribbed brine well bolted shut beneath snow */}
    <BrineWell x={485} y={640} s={1.04} />
    {/* Center: Dried, cracked wooden brine delivery trough */}
    <g transform="translate(880 655)">
      <polygon points="-135,-12 165,-4 155,34 -125,26" fill="url(#shedTimber)" stroke="#110b06" strokeWidth={5} />
      <line x1={-85} y1={4} x2={95} y2={10} stroke="#d7e1ec" strokeWidth={4} opacity={0.62} />
      <path d="M-20,-6 L8,24 M44,-4 L62,28" stroke="#160f0a" strokeWidth={3} />
    </g>
    {/* Right: Cold iron evaporation pan with fresh glistening wet salt crystals */}
    <ellipse cx={1360} cy={620} rx={340} ry={180} fill="url(#amberGlow)" opacity={0.28 * pulse(frame, 2.2)} />
    <FurnaceArch x={1365} y={725} s={1.06} />
    <SaltPan x={1365} y={635} w={420} h={94} boiling={false} wet frame={frame} />
    {/* Pale drift of spilled salt on floorboards foreground */}
    <path d="M770,910 Q910,872 1030,906 Q1125,928 1170,948 L735,952 Z" fill="url(#saltCrust)" opacity={0.86} />
    <Lantern x={245} y={865} s={1.08} frame={frame} />
    <Lantern x={1675} y={865} s={1.08} frame={frame} />
  </Base>
);

const SacksScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="sacks" fogOp={0.38} moonX={1520}>
    {/* Open-sided covered loading platform overlooking snowbound pines */}
    <rect x={110} y={65} width={1700} height={80} fill="url(#shedTimber)" stroke="#110a06" strokeWidth={8} />
    <rect x={155} y={140} width={54} height={740} fill="url(#shedTimber)" stroke="#110a06" strokeWidth={7} />
    <rect x={1710} y={140} width={54} height={740} fill="url(#shedTimber)" stroke="#110a06" strokeWidth={7} />
    {/* Plank platform deck */}
    <rect x={90} y={760} width={1740} height={260} fill="url(#shedFloor)" stroke="#100a06" strokeWidth={8} />
    <ellipse cx={960} cy={610} rx={680} ry={260} fill="url(#amberGlow)" opacity={0.34 * pulse(frame, 2.5)} />
    {/* Three tidy waist-high tiers of plump hand-stitched burlap salt sacks */}
    <SaltSackStack x={515} y={718} s={1.04} rows={4} cols={3} routeLabel="NORTH SPUR 4" />
    <SaltSackStack x={960} y={718} s={1.08} rows={5} cols={3} routeLabel="CEDAR RIDGE CUTOFF" />
    <SaltSackStack x={1405} y={718} s={1.04} rows={4} cols={3} routeLabel="HIGH BASIN GRADE" />
    {/* Pale drift of spilled white salt near walkway */}
    <path d="M250,835 Q340,805 425,840 Q355,862 245,856 Z" fill="url(#saltCrust)" opacity={0.88} />
    {/* Foreground burlap stencil detail banner */}
    <g transform="translate(960 888)">
      <rect x={-410} y={-68} width={820} height={116} rx={8} fill="url(#burlapCloth)" stroke="#4c3419" strokeWidth={6} />
      <text x={-370} y={-14} fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.4} fill="#1f1b16">CONTRACT 84 — GARRISON CO. WINTER ROADS</text>
      <text x={-370} y={24} fontFamily="Georgia,serif" fontSize={20} fill="#4a3822">FRESH COARSE WHITE SALT • STENCILLED FOR UNBUILT RIDGE ROADS</text>
    </g>
    <Lantern x={245} y={865} s={1.08} frame={frame} />
    <Lantern x={1675} y={865} s={1.08} frame={frame} />
  </Base>
);

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.36}>
    {/* Narrow plank tally booth & salt-bleached cedar desktop */}
    <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={80} y1={115 + i * 52} x2={1840} y2={115 + i * 52} stroke="#231a13" strokeWidth={4} opacity={0.7} />
    ))}
    <rect x={120} y={625} width={1680} height={335} fill="url(#shedFloor)" stroke="#120b07" strokeWidth={8} />
    {/* Brass stencil plate box & wooden salt scoop on upper left */}
    <g transform="translate(345 220) rotate(-5)">
      <rect x={-140} y={-62} width={280} height={124} rx={8} fill="url(#shedTimber)" stroke="#110b06" strokeWidth={6} />
      <rect x={-110} y={-36} width={220} height={72} rx={4} fill="url(#brassMetal)" stroke="#2b1e0a" strokeWidth={4} />
      <text x={0} y={8} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={2.2} fill="#2b1e0a">NORTH SPUR 4</text>
    </g>
    {/* Open linen-bound Brine Hollow Tally Ledger */}
    <g transform="translate(740 505) rotate(-2)">
      <rect x={-468} y={-255} width={936} height={510} rx={12} fill="#2c2a24" stroke="#120f0c" strokeWidth={8} />
      <rect x={-444} y={-235} width={440} height={470} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-235} width={440} height={470} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-235} x2={0} y2={235} stroke="#6e5e44" strokeWidth={7} />
      <text x={-222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={1.4} fill="#33261a">BRINE HOLLOW TALLY LEDGER</text>
      <text x={222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={1.2} fill="#46566e">1903 ROAD-SALT CONTRACT</text>
      {["JAN 1961 - RUN RECEIVED", "JAN 1962 - RUN RECEIVED", "JAN 1963 - RUN RECEIVED", "JAN 12 1903 - CONTRACT 84", "COUNTY RELEASE: BLANK"].map((l, i) => (
        <g key={i}>
          <line x1={-412} y1={-120 + i * 65} x2={-36} y2={-120 + i * 65} stroke="#b3a37f" strokeWidth={2} />
          <text x={-404} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={20} fill={i >= 3 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["SIGNER: WALTER FENWICK", "LOAD: 6 WINTER WAGON-LOADS", "STATUS: LEGALLY OPEN", "BOND: UNRETIRED (1903)", "RELEASE: ________________"].map((l, i) => (
        <g key={i}>
          <line x1={36} y1={-120 + i * 65} x2={412} y2={-120 + i * 65} stroke="#b3a894" strokeWidth={2} />
          <text x={44} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={19.5} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Garrison County Northern Ridge Roads Plat Map on right */}
    <g transform="translate(1485 520) rotate(6)">
      <rect x={-195} y={-150} width={390} height={300} rx={8} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-100} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={1.3} fill="#33261a">GARRISON CO. ROAD PLAT</text>
      <path d="M-150,48 Q-65,-38 15,-10 Q95,22 155,-26" fill="none" stroke="#a33327" strokeWidth={4} strokeDasharray="8 6" />
      <path d="M-145,84 Q-20,30 145,76" fill="none" stroke="#a33327" strokeWidth={3.5} strokeDasharray="6 6" />
      <path d="M-135,-12 Q10,-62 140,-58" fill="none" stroke="#64748b" strokeWidth={3} strokeDasharray="8 6" />
      <text x={0} y={118} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} fill="#8c2b22">UNBUILT RIDGE ROADS (1903)</text>
    </g>
    <Lantern x={275} y={830} s={1.08} frame={frame} />
  </Base>
);

const RulesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 4.1);
  return (
    <Base frame={frame} dur={dur} kind="rules" fogOp={0.34}>
      {/* Tally desk surface bathed in golden lantern light */}
      <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
      <rect x={110} y={130} width={1700} height={830} fill="url(#shedFloor)" stroke="#110a06" strokeWidth={8} />
      <ellipse cx={960} cy={490} rx={680} ry={340} fill="url(#amberGlow)" opacity={0.34 * glow} />
      {/* Left: Back endpaper of ledger with Owen Kelton's margin notes */}
      <g transform="translate(520 515) rotate(-4)">
        <rect x={-295} y={-270} width={590} height={540} rx={10} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={6} />
        <text x={0} y={-206} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={1.5} fill="#33261a">ENDPAPER NOTES — O. KELTON</text>
        <line x1={-255} y1={-178} x2={255} y2={-178} stroke="#8a7a5c" strokeWidth={3} />
        {[
          "Jan 1964 — Drew final fire in the shed.",
          "1903 Contract 84 still sits legally open.",
          "One taste of brine binds your tongue.",
          "Speaking a count signs the load received.",
          "Sweeping salt calls the night boil down.",
          "Works only knows an open county order.",
        ].map((line, i) => (
          <g key={i}>
            <line x1={-255} y1={-108 + i * 62} x2={255} y2={-108 + i * 62} stroke="#b3a37f" strokeWidth={2} />
            <text x={-248} y={-120 + i * 62} fontFamily="Georgia,serif" fontSize={19} fill={i >= 4 ? "#8c2b22" : "#3a352c"}>{line}</text>
          </g>
        ))}
      </g>
      {/* Right: Yellowed Three Salt Works Rules card weighted by wooden salt scoop */}
      <g transform="translate(1285 505) rotate(2.5)">
        <rect x={-370} y={-265} width={740} height={530} rx={10} fill="url(#paper)" stroke="#4f402a" strokeWidth={6} />
        <text x={0} y={-188} textAnchor="middle" fontFamily="Georgia,serif" fontSize={32} letterSpacing={2} fill="#33261a">THREE SALT WORKS RULES</text>
        <line x1={-325} y1={-156} x2={325} y2={-156} stroke="#8a7a5c" strokeWidth={3} />
        <text x={-322} y={-82} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">1. Never taste the brine</text>
        <text x={-322} y={-2} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">2. Never count the morning sacks aloud</text>
        <text x={-322} y={78} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">3. Never sweep spilled salt back into a pan</text>
        <g transform="rotate(-5 0 175)">
          <rect x={-295} y={132} width={590} height={82} fill="none" stroke="#a33327" strokeWidth={7} />
          <text x={0} y={184} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={1.5} fill="#a33327">NEVER TASTE THE BRINE</text>
        </g>
        {/* Carved wooden salt scoop resting across top-right corner */}
        <g transform="translate(245 -212) rotate(26)">
          <rect x={-95} y={-9} width={110} height={18} rx={6} fill="url(#shedTimber)" stroke="#1b1108" strokeWidth={3.5} />
          <path d="M10,-22 L92,-28 Q112,0 92,28 L10,22 Z" fill="#8f6942" stroke="#1b1108" strokeWidth={4} />
          <ellipse cx={64} cy={0} rx={26} ry={14} fill="url(#saltCrust)" opacity={0.85} />
        </g>
      </g>
      <Lantern x={245} y={855} s={1.12} frame={frame} />
    </Base>
  );
};

const BoilingScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.9);
  const rnd = mulberry32(4408);
  const motes = Array.from({ length: 24 }, () => ({
    ox: 340 + rnd() * 1240,
    speed: 1.6 + rnd() * 2.4,
    phase: rnd() * 80,
    r: 2.2 + rnd() * 3.0,
  }));
  return (
    <Base frame={frame} dur={dur} kind="boiling" fogOp={0.42}>
      <rect x={70} y={40} width={1780} height={970} fill="#111010" stroke="#090604" strokeWidth={10} />
      {/* Rafters flushed deep furnace amber at midnight */}
      <ellipse cx={960} cy={290} rx={820} ry={340} fill="url(#amberGlow)" opacity={0.55 * glow} />
      {[-520, -180, 180, 520].map((rx, i) => (
        <line key={i} x1={960 + rx} y1={45} x2={960 + rx * 0.65} y2={360} stroke="#2e1d11" strokeWidth={22} opacity={0.85} />
      ))}
      {/* Shed floor */}
      <polygon points="70,990 1850,990 1540,565 380,565" fill="url(#shedFloor)" stroke="#0e0905" strokeWidth={7} />
      {/* Three collapsed dark snow-choked furnace arches */}
      <FurnaceArch x={515} y={715} s={0.94} />
      <FurnaceArch x={960} y={715} s={0.98} />
      <FurnaceArch x={1405} y={715} s={0.94} />
      {/* Three long shallow iron evaporation pans trembling in fierce rolling boil with NO fire below */}
      <SaltPan x={515} y={635} w={370} h={84} boiling frame={frame} />
      <SaltPan x={960} y={635} w={395} h={88} boiling frame={frame} />
      <SaltPan x={1405} y={635} w={370} h={84} boiling frame={frame} />
      {/* Rising sparkling salt-vapor motes condensing in cold amber rafters */}
      {motes.map((m, i) => {
        const t = ((frame * m.speed + m.phase) % 90) / 90;
        const my = 580 - t * 440;
        const mx = m.ox + Math.sin(frame * 0.04 + i) * 24;
        return <circle key={i} cx={mx} cy={my} r={m.r} fill={i % 2 === 0 ? "#fff3d1" : "#e3f0fc"} opacity={(1 - t) * 0.78} />;
      })}
      <Lantern x={215} y={875} s={1.08} frame={frame} />
      <Lantern x={1705} y={875} s={1.08} frame={frame} />
    </Base>
  );
};

const SteamScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.3);
  const pulseRing = (frame % 48) / 48;
  const pulseRing2 = ((frame + 16) % 48) / 48;
  const rnd = mulberry32(4409);
  const steamClouds = Array.from({ length: 10 }, () => ({
    ox: -150 + rnd() * 300,
    rx: 55 + rnd() * 65,
    ry: 28 + rnd() * 34,
    sp: 1.4 + rnd() * 1.3,
    ph: rnd() * 90,
  }));
  return (
    <Base frame={frame} dur={dur} kind="steam" fogOp={0.4}>
      {/* Exterior weathered pan-shed plank wall */}
      <rect x={70} y={40} width={1780} height={970} fill="url(#shedWallNight)" stroke="#0e131a" strokeWidth={10} />
      {Array.from({ length: 24 }).map((_, i) => (
        <line key={i} x1={120 + i * 74} y1={45} x2={120 + i * 74} y2={1005} stroke="#1a2029" strokeWidth={4.5} opacity={0.75} />
      ))}
      {/* Left-center glowing cupola steam louvers pouring amber-lit vapor */}
      <g transform="translate(590 440)">
        <ellipse cx={0} cy={0} rx={420} ry={340} fill="url(#amberGlow)" opacity={0.62 * glow} />
        <rect x={-210} y={-230} width={420} height={460} rx={8} fill="#1d242e" stroke="#0c1016" strokeWidth={8} />
        {Array.from({ length: 8 }).map((_, j) => (
          <rect key={j} x={-182} y={-190 + j * 52} width={364} height={26} rx={3} fill="url(#amberSlit)" opacity={0.92 * glow} />
        ))}
        {/* Rising billows of amber steam */}
        <g filter="url(#blur14)" opacity={0.6 * glow}>
          {steamClouds.map((sc, idx) => {
            const t = ((frame * sc.sp + sc.ph) % 100) / 100;
            return (
              <ellipse
                key={idx}
                cx={sc.ox + Math.sin(frame * 0.025 + idx) * 26}
                cy={40 - t * 340}
                rx={sc.rx * (0.7 + t * 0.9)}
                ry={sc.ry * (0.7 + t * 0.85)}
                fill={idx % 2 === 0 ? "#ffe3ac" : "#d9e7f5"}
                opacity={(1 - t) * 0.85}
              />
            );
          })}
        </g>
        {/* Slow rhythmic boil rings */}
        <ellipse cx={0} cy={0} rx={110 + pulseRing * 210} ry={85 + pulseRing * 165} fill="none" stroke="#ffe7b0" strokeWidth={4} opacity={(1 - pulseRing) * 0.62} />
        <ellipse cx={0} cy={0} rx={110 + pulseRing2 * 210} ry={85 + pulseRing2 * 165} fill="none" stroke="#ffb84d" strokeWidth={3} opacity={(1 - pulseRing2) * 0.45} />
        <text x={0} y={282} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={3.4} fill="#ffd996" opacity={0.85 * glow}>BOIL • STEAM • SETTLE</text>
      </g>
      {/* Right-center bolted exterior cast-iron county inspection box with stamped Reclassification Order */}
      <g transform="translate(1355 485)">
        <rect x={-320} y={-280} width={640} height={560} rx={12} fill="url(#ironMetal)" stroke="#090c11" strokeWidth={10} />
        <text x={0} y={-228} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={2.4} fill="#c9d5e2">COUNTY INSPECTION BOX</text>
        <g transform="translate(0 18)">
          <rect x={-278} y={-215} width={556} height={425} rx={6} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
          <text x={0} y={-162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.2} fill="#2b2116">HERITAGE RECLASSIFICATION</text>
          <line x1={-245} y1={-138} x2={245} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
          <text x={-236} y={-90} fontFamily="Georgia,serif" fontSize={20.5} fill="#2d334c">SITE: BRINE HOLLOW SALT WORKS</text>
          <text x={-236} y={-40} fontFamily="Georgia,serif" fontSize={20.5} fill="#2d334c">1903 CONTRACT 84: RETIRED</text>
          <text x={-236} y={10} fontFamily="Georgia,serif" fontSize={19.5} fill="#2d334c">CLASS: DECOMMISSIONED LANDMARK</text>
          <text x={-236} y={60} fontFamily="Georgia,serif" fontSize={20.5} fill="#2f6630">ZERO ROAD SALT DUE • NO ROADS</text>
          <g transform="rotate(-5 -15 135)">
            <rect x={-215} y={100} width={410} height={68} fill="none" stroke="#2f6630" strokeWidth={6} />
            <text x={-10} y={144} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1.6} fill="#2f6630">CONTRACT RETIRED</text>
          </g>
        </g>
        {/* Heavy brass latch */}
        <rect x={286} y={-30} width={44} height={74} rx={6} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
      </g>
      {/* Snowy threshold step with neat triangle of spilled white salt + Arthur's satchel & brass seal */}
      <rect x={70} y={845} width={1780} height={165} fill="url(#shedFloor)" stroke="#120b07" strokeWidth={8} />
      <polygon points="485,895 570,848 660,898" fill="url(#saltCrust)" stroke="#a7b7ca" strokeWidth={3} />
      <g transform="translate(1590 825) rotate(-4)">
        <rect x={-135} y={-42} width={270} height={95} rx={12} fill="url(#leatherFolio)" stroke="#140a05" strokeWidth={6} />
        <ellipse cx={-75} cy={-44} rx={36} ry={16} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={4} />
        <rect x={-89} y={-96} width={28} height={54} rx={8} fill="#362216" stroke="#120b07" strokeWidth={4} />
      </g>
      <Lantern x={235} y={865} s={1.04} frame={frame} />
    </Base>
  );
};

const ContractScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="contract" dawn fogOp={0.28}>
    {/* Calm snow-blanketed Brine Hollow ridge at pale pewter dawn */}
    <path d="M-220,835 Q540,795 1120,840 Q1580,875 2120,820 L2120,1140 L-220,1140 Z" fill="#8b9db0" opacity={0.88} />
    {/* Quiet unlit, dark salt works at dawn with sealed exterior county inspection box */}
    <SaltWorksBuilding x={485} y={655} s={0.62} frame={frame} lit={false} sealed steaming={false} />
    {/* Dawn survey inset showing cold dry crusted pan & bare loading platform */}
    <g transform="translate(970 775) rotate(-3)">
      <rect x={-184} y={-112} width={368} height={224} rx={10} fill="#1b2430" stroke="#475569" strokeWidth={6} />
      <g transform="translate(-70 16) scale(0.4)">
        <SaltPan x={0} y={0} w={290} h={74} boiling={false} frame={frame} />
      </g>
      <g transform="translate(68 24)">
        <rect x={-72} y={-24} width={144} height={46} rx={4} fill="url(#shedTimber)" stroke="#110b06" strokeWidth={4} />
        <ellipse cx={0} cy={-16} rx={62} ry={12} fill="#dce8f4" opacity={0.88} />
      </g>
      <text x={0} y={-64} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} letterSpacing={1.1} fill="#cbd5e1">COLD PANS &amp; BARE DECK</text>
      <text x={0} y={90} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16.5} letterSpacing={1.1} fill="#94a3b8">ZERO SACKS AT DAWN</text>
      <g transform="translate(148 -88)">
        <circle cx={0} cy={0} r={34} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5d7b0" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Garrison County Contract Retirement Certificate */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="GARRISON COUNTY REGISTER"
      lines={["BRINE HOLLOW SALT WORKS", "RECLASSIFIED: HISTORIC LANDMARK", "1903 ROAD-SALT CONTRACT RETIRED"]}
      stamp="CONTRACT RETIRED"
      stampColor="#2f6630"
    />
    <Lantern x={245} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "saltworks": return <SaltworksScene frame={frame} dur={dur} />;
      case "pans": return <PansScene frame={frame} dur={dur} />;
      case "brinewell": return <BrinewellScene frame={frame} dur={dur} />;
      case "sacks": return <SacksScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "rules": return <RulesScene frame={frame} dur={dur} />;
      case "boiling": return <BoilingScene frame={frame} dur={dur} />;
      case "steam": return <SteamScene frame={frame} dur={dur} />;
      case "contract": return <ContractScene frame={frame} dur={dur} />;
      default: return <SaltworksScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-saltworks.webp")} style={{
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
