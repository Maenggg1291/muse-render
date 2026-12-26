import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep34 — The Winter Bathhouse on Sallow Creek Where the Steam Writes Names.
// Night File 2.5D layered parallax fog/forest + weathered cedar winter bathhouse on frozen Sallow Creek, Balsam County, New Hampshire.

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
  bathhouse: [-24, 22, 12, -12, 1.01, 1.1],
  creek: [26, -24, -10, 12, 1.01, 1.095],
  steam: [-20, 22, -12, 10, 1.02, 1.11],
  names: [22, -22, 10, -10, 1.01, 1.095],
  benches: [-18, 18, -8, 10, 1.01, 1.085],
  register: [18, -18, 12, -10, 1.01, 1.09],
  vents: [-22, 22, 18, -16, 1.02, 1.11],
  window: [16, -18, -14, 14, 1.02, 1.11],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.bathhouse;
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
    <radialGradient id="frostGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#d4ecff" stopOpacity="0.68" /><stop offset="55%" stopColor="#7eb8e8" stopOpacity="0.22" /><stop offset="100%" stopColor="#7eb8e8" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="cedarSiding" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#26201b" /><stop offset="50%" stopColor="#3c332b" /><stop offset="100%" stopColor="#1b1612" />
    </linearGradient>
    <linearGradient id="cedarTimber" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#2f2217" /><stop offset="50%" stopColor="#523b28" /><stop offset="100%" stopColor="#21170f" />
    </linearGradient>
    <linearGradient id="cedarPlank" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4f3724" /><stop offset="52%" stopColor="#362417" /><stop offset="100%" stopColor="#1c120b" />
    </linearGradient>
    <linearGradient id="graniteStone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#434d59" /><stop offset="50%" stopColor="#2c3540" /><stop offset="100%" stopColor="#181f28" />
    </linearGradient>
    <linearGradient id="creekIce" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#182a40" /><stop offset="48%" stopColor="#26405c" /><stop offset="100%" stopColor="#0f1d2e" />
    </linearGradient>
    <linearGradient id="frostedPane" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#b8d4ec" stopOpacity="0.58" /><stop offset="50%" stopColor="#e4f1fb" stopOpacity="0.34" /><stop offset="100%" stopColor="#7ba4c7" stopOpacity="0.62" />
    </linearGradient>
    <linearGradient id="warmSteamPane" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffd796" stopOpacity="0.82" /><stop offset="55%" stopColor="#ffb84d" stopOpacity="0.62" /><stop offset="100%" stopColor="#9c5c20" stopOpacity="0.72" />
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
    <linearGradient id="linenTowel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ece6d8" /><stop offset="55%" stopColor="#cfc6b4" /><stop offset="100%" stopColor="#9e9482" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 34, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(89);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 134 }) => {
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
  const rnd = mulberry32(202734);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={55} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={105} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep34 Sallow Creek Winter Bathhouse Components ----------

const SteamPlume: React.FC<{ x: number; y: number; frame: number; scale?: number; op?: number; warm?: boolean; height?: number }> =
  ({ x, y, frame, scale = 1, op = 0.56, warm = false, height = 260 }) => (
    <g transform={`translate(${x} ${y}) scale(${scale})`} filter="url(#blur14)" opacity={op}>
      {Array.from({ length: 7 }).map((_, i) => {
        const cycle = ((frame * 0.72 + i * 38) % height) / height;
        const py = -cycle * height;
        const px = Math.sin(cycle * 5.2 + i * 1.4 + frame * 0.018) * (18 + cycle * 32);
        const rx = 20 + cycle * 44;
        const ry = 16 + cycle * 26;
        const fade = Math.sin(cycle * Math.PI);
        return (
          <ellipse
            key={i}
            cx={px}
            cy={py}
            rx={rx}
            ry={ry}
            fill={warm ? "#ffebd0" : "#dbe8f5"}
            opacity={0.78 * fade}
          />
        );
      })}
    </g>
  );

const FrostedSixPaneWindow: React.FC<{ x: number; y: number; w?: number; h?: number; lit?: boolean; intensity?: number; frame: number }> =
  ({ x, y, w = 112, h = 136, lit = true, intensity = 1, frame }) => {
    const glow = flicker(frame, x * 0.03) * intensity;
    return (
      <g transform={`translate(${x} ${y})`}>
        {lit && <ellipse cx={0} cy={0} rx={w * 1.35} ry={h * 1.15} fill="url(#amberGlow)" opacity={0.55 * glow} />}
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#141e2b" stroke="#120c08" strokeWidth={7} />
        {lit ? (
          <rect x={-w / 2 + 5} y={-h / 2 + 5} width={w - 10} height={h - 10} fill="url(#warmSteamPane)" opacity={0.92 * glow} />
        ) : (
          <rect x={-w / 2 + 5} y={-h / 2 + 5} width={w - 10} height={h - 10} fill="#1c2a3a" />
        )}
        {/* Frosted glass condensation overlay */}
        <rect x={-w / 2 + 5} y={-h / 2 + 5} width={w - 10} height={h - 10} fill="url(#frostedPane)" opacity={lit ? 0.44 : 0.3} />
        {/* Six-pane mullions */}
        <line x1={0} y1={-h / 2} x2={0} y2={h / 2} stroke="#1a120c" strokeWidth={6} />
        <line x1={-w / 2} y1={-h / 6} x2={w / 2} y2={-h / 6} stroke="#1a120c" strokeWidth={5} />
        <line x1={-w / 2} y1={h / 6} x2={w / 2} y2={h / 6} stroke="#1a120c" strokeWidth={5} />
        {/* Snow-dusted sill */}
        <rect x={-w / 2 - 10} y={h / 2 - 2} width={w + 20} height={14} rx={2} fill="#cddbe8" stroke="#18202b" strokeWidth={3} />
      </g>
    );
  };

const BathhouseBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; steamOp?: number; sealed?: boolean }> =
  ({ x, y, s, frame, lit = true, steamOp = 0.55, sealed = false }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Granite creekside pilings & stonework foundation */}
      <rect x={-385} y={138} width={770} height={74} fill="url(#graniteStone)" stroke="#0e141c" strokeWidth={7} />
      {[-345, -210, -70, 70, 210, 320].map((px, i) => (
        <rect key={i} x={px} y={150} width={54} height={68} rx={4} fill="#303b48" stroke="#111720" strokeWidth={4} />
      ))}
      {/* Rear lean-to boiler shed (cold & unlit) */}
      <g transform="translate(365 25)">
        <polygon points="0,-60 145,-20 145,120 0,120" fill="#231c17" stroke="#0f0b08" strokeWidth={7} />
        <polygon points="-8,-68 158,-22 152,-8 -14,-54" fill="#cddbea" opacity={0.9} />
        <rect x={44} y={8} width={54} height={106} fill="#161b22" stroke="#0c0f14" strokeWidth={5} />
        {/* Cold rusted flue pipe */}
        <rect x={82} y={-145} width={22} height={105} fill="url(#ironMetal)" stroke="#0c0f14" strokeWidth={4} />
      </g>
      {/* Main weathered cedar timber bathhouse body */}
      <rect x={-375} y={-165} width={750} height={306} fill="url(#cedarSiding)" stroke="#100c09" strokeWidth={9} />
      {Array.from({ length: 13 }).map((_, i) => (
        <line key={i} x1={-370} y1={-144 + i * 23} x2={370} y2={-144 + i * 23} stroke="#1a1410" strokeWidth={3} opacity={0.72} />
      ))}
      {/* Rising steam plumes behind gable vents */}
      {steamOp > 0 && (
        <g>
          <SteamPlume x={-165} y={-315} frame={frame} scale={0.78} op={steamOp} warm={lit} height={240} />
          <SteamPlume x={0} y={-378} frame={frame + 40} scale={0.95} op={steamOp * 1.1} warm={lit} height={270} />
          <SteamPlume x={165} y={-315} frame={frame + 80} scale={0.78} op={steamOp} warm={lit} height={240} />
        </g>
      )}
      {/* Steep snow-laden gable roof */}
      <polygon points="-435,-160 0,-365 435,-160" fill="#1b1815" stroke="#0d0b09" strokeWidth={9} />
      <polygon points="-448,-166 0,-380 448,-166 420,-144 0,-344 -420,-144" fill="#d0deec" opacity={0.94} />
      {/* Cold brick chimney (no smoke) */}
      <rect x={215} y={-392} width={52} height={135} fill="#4a2e28" stroke="#140c0a" strokeWidth={6} />
      <rect x={206} y={-402} width={70} height={16} rx={2} fill="#5e3c34" stroke="#140c0a" strokeWidth={4} />
      {/* Slatted cedar roof ridge louver vents */}
      {[-165, 0, 165].map((vx, idx) => (
        <g key={idx} transform={`translate(${vx} ${idx === 1 ? -342 : -286})`}>
          <rect x={-44} y={-34} width={88} height={54} rx={4} fill="url(#cedarTimber)" stroke="#120c08" strokeWidth={5} />
          <polygon points="-54,-34 0,-56 54,-34" fill="#c9d8e7" stroke="#141a22" strokeWidth={4} />
          {[-20, -8, 4].map((ly, j) => (
            <line key={j} x1={-32} y1={ly} x2={32} y2={ly} stroke={lit ? "#ffb84d" : "#0e1217"} strokeWidth={4} opacity={lit ? 0.72 : 0.85} />
          ))}
        </g>
      ))}
      {/* Three frosted six-pane bathhouse windows */}
      <FrostedSixPaneWindow x={-235} y={-32} w={118} h={142} lit={lit} frame={frame} />
      <FrostedSixPaneWindow x={35} y={-32} w={118} h={142} lit={lit} frame={frame} />
      <FrostedSixPaneWindow x={245} y={-32} w={118} h={142} lit={lit} frame={frame} />
      {/* Covered low cedar entrance vestibule & porch steps on left-center */}
      <g transform="translate(-98 20)">
        <rect x={-52} y={-68} width={104} height={188} fill="url(#cedarTimber)" stroke="#120c08" strokeWidth={7} />
        <rect x={-36} y={-48} width={72} height={56} fill={lit ? "#ffb84d" : "#1b2836"} opacity={lit ? 0.55 : 0.85} stroke="#140e0a" strokeWidth={4} />
        <circle cx={28} cy={26} r={6} fill="url(#brassMetal)" />
        {/* Exterior bolted iron charter box right of the door */}
        <g transform="translate(66 -12)">
          <rect x={-18} y={-24} width={36} height={48} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
          <rect x={-11} y={-16} width={22} height={32} fill={sealed ? "#e8dfc8" : "#2b3847"} />
          {sealed && <circle cx={0} cy={6} r={6} fill="#2f6630" />}
        </g>
      </g>
      {/* Low wooden front porch deck & snow-dusted steps */}
      <rect x={-392} y={118} width={784} height={26} fill="url(#cedarPlank)" stroke="#120b07" strokeWidth={6} />
      {[-360, -180, 0, 180, 360].map((rx, i) => (
        <rect key={i} x={rx - 7} y={54} width={14} height={66} fill="#362619" stroke="#110c08" strokeWidth={3} />
      ))}
      <rect x={-385} y={52} width={770} height={12} fill="#422f1f" stroke="#110c08" strokeWidth={4} />
      {/* Porch steps down to boardwalk */}
      <rect x={-160} y={144} width={128} height={20} fill="#402d1e" stroke="#110c08" strokeWidth={4} />
      <rect x={-172} y={164} width={152} height={22} fill="#362518" stroke="#110c08" strokeWidth={4} />
    </g>
  );

const DocumentCard: React.FC<{ x: number; y: number; s: number; rot?: number; title: string; lines: string[]; stamp: string; stampColor?: string }> =
  ({ x, y, s, rot = 0, title, lines, stamp, stampColor = "#a33327" }) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-330} y={-230} width={660} height={460} rx={10} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-166} textAnchor="middle" fontFamily="Georgia,serif" fontSize={32} letterSpacing={2} fill="#33261a">{title}</text>
      <line x1={-290} y1={-138} x2={290} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
      {lines.map((l, i) => (
        <g key={i}>
          <line x1={-290} y1={-82 + i * 62} x2={290} y2={-82 + i * 62} stroke="#b3a37f" strokeWidth={2} />
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={27} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 10 148)">
        <rect x={-265} y={108} width={550} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={10} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep34 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "BATHHOUSE", fs: 23, ls: 1.6 },
    { x: 775, y: 308, r: 2, label: "STEAM", fs: 26, ls: 2.2 },
    { x: 1145, y: 335, r: -2, label: "NAMES", fs: 26, ls: 2.2 },
    { x: 1515, y: 308, r: 2.5, label: "REGISTER", fs: 24, ls: 1.9 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={48} letterSpacing={4} fill="#e8dfc8">CASE FILE - STEAM WRITES NAMES</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g transform="translate(0 38) scale(0.24)">
                <BathhouseBuilding x={0} y={0} s={1} frame={frame} lit steamOp={0.75} />
              </g>
            )}
            {i === 1 && (
              <g>
                <FrostedSixPaneWindow x={0} y={4} w={146} h={168} lit frame={frame} />
                <SteamPlume x={-26} y={92} frame={frame} scale={0.5} op={0.55} warm height={180} />
                <SteamPlume x={28} y={96} frame={frame + 35} scale={0.5} op={0.52} warm height={180} />
              </g>
            )}
            {i === 2 && (
              <g>
                <rect x={-112} y={-92} width={224} height={192} fill="url(#warmSteamPane)" stroke="#1b130d" strokeWidth={8} />
                <rect x={-108} y={-88} width={216} height={184} fill="url(#frostedPane)" opacity={0.42} />
                <g transform="scale(-1 1)">
                  <text x={0} y={-12} textAnchor="middle" fontFamily="Georgia,serif" fontSize={36} fontStyle="italic" fill="#fff2cc">OWEN</text>
                  <text x={0} y={42} textAnchor="middle" fontFamily="Georgia,serif" fontSize={32} fontStyle="italic" fill="#ffe2a3">CARVER</text>
                </g>
                <line x1={0} y1={-92} x2={0} y2={100} stroke="#1a120c" strokeWidth={5} />
              </g>
            )}
            {i === 3 && (
              <g transform="translate(0 4) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="SALLOW REGISTER" lines={["1898 CHARTER OPEN", "JAN 11, 1974 FINCH", "NEXT: __________"]} stamp="DO NOT ANSWER" />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={c.fs} letterSpacing={c.ls} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={1.5} fill="#33261a">RUTH CALDER&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">1. Never read your name aloud from glass</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">2. Never wipe steam with a bare hand</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">3. Never answer if a voice calls inside</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={closing ? 30 : 30} letterSpacing={1.2} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "CHARTER EXTINGUISHED" : "DO NOT READ YOUR NAME"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const BathhouseScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="bathhouse" fogOp={0.46} moonX={1580}>
    {/* Frozen Sallow Creek edge at lower right */}
    <path d="M980,825 Q1380,810 2120,860 L2120,1140 L840,1140 Z" fill="url(#creekIce)" opacity={0.9} />
    <ellipse cx={1420} cy={900} rx={340} ry={44} fill="url(#amberGlow)" opacity={0.28 * pulse(frame, 1.4)} />
    {/* Snow-draped cedar boardwalk curving toward the bathhouse porch */}
    <path d="M80,1080 Q440,940 740,815 L890,815 Q630,945 340,1100 Z" fill="url(#cedarPlank)" stroke="#120b07" strokeWidth={6} />
    {Array.from({ length: 10 }).map((_, i) => {
      const t = i / 9;
      const y = 835 + t * 225;
      const x1 = 720 - t * 560;
      const x2 = 865 - t * 505;
      return <line key={i} x1={x1} y1={y} x2={x2} y2={y + 8} stroke="#1a110b" strokeWidth={4} opacity={0.8} />;
    })}
    {/* Snowdrifts edging the boardwalk */}
    <ellipse cx={395} cy={925} rx={210} ry={34} fill="#c4d6e8" opacity={0.48} />
    {/* Hero weathered cedar winter bathhouse perched beside Sallow Creek */}
    <BathhouseBuilding x={1095} y={625} s={0.94} frame={frame} lit steamOp={0.6} />
    <Lantern x={285} y={890} s={1.1} frame={frame} />
  </Base>
);

const CreekScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const ripple = pulse(frame, 2.7);
  return (
    <Base frame={frame} dur={dur} kind="creek" fogOp={0.48} moonX={1485}>
      {/* Sweeping frozen Sallow Creek bed locked beneath blue-black winter ice */}
      <path d="M-220,765 Q480,710 980,750 Q1480,790 2120,720 L2120,1140 L-220,1140 Z" fill="url(#creekIce)" stroke="#0d1826" strokeWidth={6} />
      {/* Frost cracks & snow-rimmed banks */}
      <path d="M180,865 L520,895 L790,855 L1180,915 L1560,870" fill="none" stroke="#8fb3d4" strokeWidth={3} opacity={0.42} />
      <path d="M460,955 L880,940 L1290,995" fill="none" stroke="#8fb3d4" strokeWidth={2.5} opacity={0.34} />
      <path d="M-220,730 Q360,695 820,745 L820,805 Q320,775 -220,805 Z" fill="#c7d8ea" opacity={0.72} />
      {/* Shimmering amber window reflection rippling impossibly across dark creek ice */}
      <g opacity={0.62 * ripple} filter="url(#blur6)">
        {[835, 868, 902, 938, 976].map((ry, i) => (
          <ellipse
            key={i}
            cx={910 + Math.sin(frame * 0.04 + i) * 14}
            cy={ry}
            rx={175 - i * 16}
            ry={11}
            fill="#ffb84d"
            opacity={0.72 - i * 0.1}
          />
        ))}
      </g>
      {/* Left granite bathhouse pilings & frost-plugged iron mineral-spring intake pipe */}
      <g transform="translate(475 565)">
        <rect x={-260} y={-240} width={520} height={310} fill="url(#cedarSiding)" stroke="#100c09" strokeWidth={8} />
        <FrostedSixPaneWindow x={45} y={-95} w={118} h={134} lit frame={frame} />
        <rect x={-275} y={55} width={550} height={165} fill="url(#graniteStone)" stroke="#0d121a" strokeWidth={8} />
        {/* Cracked iron spring intake pipe jutting out over frozen creek, choked with hoarfrost */}
        <polygon points="180,128 430,188 418,224 168,164" fill="url(#ironMetal)" stroke="#0a0e14" strokeWidth={6} />
        <ellipse cx={424} cy={206} rx={16} ry={22} fill="#d8ecff" stroke="#536b82" strokeWidth={4} />
        {/* Icicles hanging from frozen pipe mouth */}
        {[245, 295, 345, 395, 422].map((ix, j) => (
          <polygon key={j} points={`${ix},${168 + j * 11} ${ix + 12},${171 + j * 11} ${ix + 5},${212 + j * 14}`} fill="#d7ebff" opacity={0.86} />
        ))}
      </g>
      {/* Right rear lean-to boiler shed — ajar door exposing cold drained firebox & zero-pressure dial */}
      <g transform="translate(1415 565)">
        <polygon points="-195,-155 205,-80 205,210 -195,210" fill="#231c17" stroke="#0f0b08" strokeWidth={8} />
        <polygon points="-210,-164 220,-84 212,-66 -218,-146" fill="#d0deec" opacity={0.92} />
        {/* Open dark interior of boiler shed */}
        <rect x={-125} y={-60} width={225} height={245} fill="#0c1118" stroke="#18202c" strokeWidth={6} />
        {/* Drained cast-iron boiler cylinder */}
        <rect x={-95} y={24} width={165} height={148} rx={14} fill="url(#ironMetal)" stroke="#080b10" strokeWidth={6} />
        <rect x={-48} y={96} width={72} height={54} rx={4} fill="#06080c" stroke="#364150" strokeWidth={4} />
        {/* Pressure gauge rusted stuck at ZERO */}
        <circle cx={-12} cy={-4} r={34} fill="#dfd6c3" stroke="#5b665c" strokeWidth={6} />
        <line x1={-12} y1={-4} x2={-30} y2={10} stroke="#8f2920" strokeWidth={4} strokeLinecap="round" />
        <text x={-12} y={18} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#262c34">ZERO</text>
        {/* Ajar iron shed door swung right */}
        <polygon points="100,-60 198,-32 198,214 100,185" fill="#29323d" stroke="#0b0f14" strokeWidth={6} />
      </g>
      <Lantern x={255} y={890} s={1.08} frame={frame} />
    </Base>
  );
};

const SteamScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 3.8);
  return (
    <Base frame={frame} dur={dur} kind="steam" fogOp={0.42}>
      {/* Close-up weathered cedar bathhouse wall */}
      <rect x={60} y={40} width={1800} height={980} fill="url(#cedarSiding)" stroke="#0e0a07" strokeWidth={10} />
      {Array.from({ length: 16 }).map((_, i) => (
        <line key={i} x1={60} y1={95 + i * 58} x2={1860} y2={95 + i * 58} stroke="#19130e" strokeWidth={5} opacity={0.75} />
      ))}
      {/* Warm golden spillover aura radiating onto porch air */}
      <ellipse cx={960} cy={490} rx={650} ry={430} fill="url(#amberGlow)" opacity={0.52 * glow} />
      {/* Hero frosted six-pane timber window */}
      <g transform="translate(960 485)">
        <rect x={-480} y={-355} width={960} height={710} fill="#18120c" stroke="#0c0805" strokeWidth={14} />
        <rect x={-445} y={-320} width={890} height={640} fill="url(#warmSteamPane)" opacity={0.94 * glow} />
        {/* Rolling interior steam plumes blooming upward behind the glass */}
        <SteamPlume x={-260} y={295} frame={frame} scale={1.5} op={0.62} warm height={520} />
        <SteamPlume x={0} y={310} frame={frame + 45} scale={1.75} op={0.68} warm height={540} />
        <SteamPlume x={260} y={295} frame={frame + 90} scale={1.5} op={0.62} warm height={520} />
        {/* Frosted glass rime & wet silver condensation streaks */}
        <rect x={-445} y={-320} width={890} height={640} fill="url(#frostedPane)" opacity={0.46} />
        {[-340, -195, -60, 120, 275, 365].map((dx, i) => {
          const dropY = -220 + ((frame * (1.1 + (i % 3) * 0.35) + i * 95) % 480);
          return (
            <g key={i} opacity={0.55}>
              <line x1={dx} y1={-280} x2={dx} y2={dropY} stroke="#fff3d6" strokeWidth={4} strokeLinecap="round" />
              <circle cx={dx} cy={dropY} r={6} fill="#fff7e2" />
            </g>
          );
        })}
        {/* Heavy six-pane wooden mullions */}
        <rect x={-14} y={-330} width={28} height={660} fill="#231911" stroke="#0f0a06" strokeWidth={4} />
        <rect x={-455} y={-118} width={910} height={24} fill="#231911" stroke="#0f0a06" strokeWidth={4} />
        <rect x={-455} y={96} width={910} height={24} fill="#231911" stroke="#0f0a06" strokeWidth={4} />
        {/* Frosted cedar sill */}
        <rect x={-525} y={348} width={1050} height={48} rx={4} fill="url(#cedarTimber)" stroke="#110c08" strokeWidth={7} />
        <ellipse cx={-280} cy={352} rx={165} ry={16} fill="#d7e6f5" opacity={0.78} />
        <ellipse cx={290} cy={352} rx={175} ry={16} fill="#d7e6f5" opacity={0.78} />
      </g>
      <Lantern x={245} y={850} s={1.1} frame={frame} />
    </Base>
  );
};

const NamesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 6.2);
  const progress = clamp01(frame / Math.max(1, dur * 0.78));
  const topWord = "OWEN";
  const botWord = "CARVER";
  const totalChars = topWord.length + botWord.length;
  const shown = progress * (totalChars + 1);
  return (
    <Base frame={frame} dur={dur} kind="names" fogOp={0.38}>
      {/* Extreme close-up of the steamed bathhouse windowpane */}
      <rect x={80} y={50} width={1760} height={960} fill="#1b140e" stroke="#0c0805" strokeWidth={12} />
      <rect x={175} y={110} width={1570} height={770} fill="url(#warmSteamPane)" opacity={0.94 * glow} />
      {/* Thick white steamed condensation coating inside the glass */}
      <rect x={175} y={110} width={1570} height={770} fill="#dce8f2" opacity={0.44} />
      <SteamPlume x={560} y={860} frame={frame} scale={1.9} op={0.44} warm height={680} />
      <SteamPlume x={1360} y={860} frame={frame + 60} scale={1.9} op={0.44} warm height={680} />
      {/* Backward-written name carved one letter at a time from inside the steam */}
      <g transform="translate(960 495) scale(-1 1)">
        {topWord.split("").map((ch, idx) => {
          const op = clamp01(shown - idx);
          const lx = -225 + idx * 150;
          const dripLen = op * 68;
          return (
            <g key={`t-${idx}`} opacity={op}>
              <text x={lx} y={-68} textAnchor="middle" fontFamily="Georgia,serif" fontSize={148} fontStyle="italic" fill="#ff9e2c" filter="url(#blur6)" opacity={0.72}>{ch}</text>
              <text x={lx} y={-68} textAnchor="middle" fontFamily="Georgia,serif" fontSize={148} fontStyle="italic" fill="#fff7df" stroke="#ffb84d" strokeWidth={3}>{ch}</text>
              {op > 0.45 && (
                <line x1={lx + 8} y1={-48} x2={lx + 8} y2={-48 + dripLen} stroke="#fff3d1" strokeWidth={4} strokeLinecap="round" opacity={0.68} />
              )}
            </g>
          );
        })}
        {botWord.split("").map((ch, idx) => {
          const op = clamp01(shown - (topWord.length + idx));
          const lx = -350 + idx * 140;
          const dripLen = op * 76;
          return (
            <g key={`b-${idx}`} opacity={op}>
              <text x={lx} y={142} textAnchor="middle" fontFamily="Georgia,serif" fontSize={138} fontStyle="italic" fill="#ff9e2c" filter="url(#blur6)" opacity={0.72}>{ch}</text>
              <text x={lx} y={142} textAnchor="middle" fontFamily="Georgia,serif" fontSize={138} fontStyle="italic" fill="#fff7df" stroke="#ffb84d" strokeWidth={3}>{ch}</text>
              {op > 0.45 && (
                <line x1={lx - 6} y1={156} x2={lx - 6} y2={156 + dripLen} stroke="#fff3d1" strokeWidth={4} strokeLinecap="round" opacity={0.68} />
              )}
            </g>
          );
        })}
      </g>
      {/* Window muntin crossbars framing the glass */}
      <rect x={946} y={100} width={28} height={790} fill="#231911" stroke="#0d0906" strokeWidth={4} opacity={0.82} />
      <rect x={165} y={488} width={1590} height={26} fill="#231911" stroke="#0d0906" strokeWidth={4} opacity={0.82} />
      {/* Frosted wooden window sill */}
      <rect x={80} y={880} width={1760} height={110} fill="url(#cedarTimber)" stroke="#0f0a06" strokeWidth={8} />
      <ellipse cx={640} cy={888} rx={260} ry={16} fill="#d7e6f5" opacity={0.66} />
      <ellipse cx={1310} cy={888} rx={260} ry={16} fill="#d7e6f5" opacity={0.66} />
      <Lantern x={245} y={860} s={1.08} frame={frame} />
    </Base>
  );
};

const BenchesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 1.9);
  return (
    <Base frame={frame} dur={dur} kind="benches" fogOp={0.44}>
      {/* Narrow cedar changing vestibule interior walls */}
      <rect x={80} y={50} width={1760} height={950} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
      {/* Left & right angled cedar plank walls */}
      <polygon points="80,50 610,220 610,775 80,990" fill="url(#cedarSiding)" stroke="#0e0a07" strokeWidth={7} />
      <polygon points="1840,50 1310,220 1310,775 1840,990" fill="url(#cedarSiding)" stroke="#0e0a07" strokeWidth={7} />
      {/* Perspective cedar floorboards */}
      <polygon points="80,990 1840,990 1310,775 610,775" fill="url(#cedarPlank)" stroke="#0d0805" strokeWidth={7} />
      {[420, 680, 960, 1240, 1500].map((fx, i) => (
        <line key={i} x1={610 + i * 175} y1={775} x2={fx} y2={990} stroke="#140c07" strokeWidth={4} opacity={0.82} />
      ))}
      {/* Far end wall & barred inner soaking-room door */}
      <rect x={610} y={220} width={700} height={555} fill="#261c14" stroke="#0f0a07" strokeWidth={8} />
      {/* Narrow glass transom window above inner door revealing dry stone soaking troughs */}
      <rect x={735} y={248} width={450} height={92} fill="#141e2b" stroke="#0e0a07" strokeWidth={6} />
      <rect x={742} y={255} width={436} height={78} fill="url(#amberGlow)" opacity={0.32 * glow} />
      {/* Silhouettes of dry stone basins visible through transom */}
      <rect x={780} y={292} width={150} height={38} rx={4} fill="url(#graniteStone)" opacity={0.85} />
      <rect x={980} y={292} width={150} height={38} rx={4} fill="url(#graniteStone)" opacity={0.85} />
      <line x1={885} y1={248} x2={885} y2={340} stroke="#16100b" strokeWidth={5} />
      <line x1={1035} y1={248} x2={1035} y2={340} stroke="#16100b" strokeWidth={5} />
      {/* Heavy barred timber inner soaking-room door */}
      <rect x={775} y={365} width={370} height={410} fill="url(#cedarTimber)" stroke="#100a06" strokeWidth={8} />
      <rect x={755} y={535} width={410} height={28} rx={4} fill="#3c2a1b" stroke="#110b06" strokeWidth={5} />
      {/* Bright amber light & white steam creeping beneath inner threshold */}
      <line x1={775} y1={775} x2={1145} y2={775} stroke="#ffb84d" strokeWidth={8} opacity={0.88 * glow} />
      <ellipse cx={960} cy={835} rx={580} ry={74} fill="#dce8f4" opacity={0.34} filter="url(#blur14)" />
      <SteamPlume x={870} y={805} frame={frame} scale={1.1} op={0.42} warm height={180} />
      <SteamPlume x={1050} y={810} frame={frame + 50} scale={1.1} op={0.42} warm height={180} />
      {/* Tarnished brass coat hooks along both cedar walls */}
      {[260, 415, 535].map((hx, i) => (
        <g key={`lh-${i}`} transform={`translate(${hx} ${340 + i * 24})`}>
          <circle cx={0} cy={0} r={9} fill="url(#brassMetal)" stroke="#1b130a" strokeWidth={3} />
          <path d="M0,4 Q12,26 2,36" fill="none" stroke="url(#brassMetal)" strokeWidth={5} strokeLinecap="round" />
        </g>
      ))}
      {[1660, 1505, 1385].map((hx, i) => (
        <g key={`rh-${i}`} transform={`translate(${hx} ${340 + i * 24})`}>
          <circle cx={0} cy={0} r={9} fill="url(#brassMetal)" stroke="#1b130a" strokeWidth={3} />
          <path d="M0,4 Q-12,26 -2,36" fill="none" stroke="url(#brassMetal)" strokeWidth={5} strokeLinecap="round" />
        </g>
      ))}
      {/* Left slatted cedar changing bench */}
      <polygon points="155,755 590,670 615,695 235,815" fill="url(#cedarPlank)" stroke="#120b07" strokeWidth={6} />
      <rect x={225} y={795} width={28} height={115} fill="#2e1f14" stroke="#100a06" strokeWidth={5} />
      <rect x={540} y={695} width={22} height={95} fill="#2e1f14" stroke="#100a06" strokeWidth={5} />
      {/* Right foreground slatted cedar bench holding the mysteriously damp, warm folded white linen towel */}
      <polygon points="1765,755 1330,670 1305,695 1685,815" fill="url(#cedarPlank)" stroke="#120b07" strokeWidth={6} />
      <rect x={1665} y={795} width={28} height={115} fill="#2e1f14" stroke="#100a06" strokeWidth={5} />
      <rect x={1358} y={695} width={22} height={95} fill="#2e1f14" stroke="#100a06" strokeWidth={5} />
      {/* Folded white linen towel + faint warm steam wisps rising off it */}
      <g transform="translate(1525 712) rotate(8)">
        <rect x={-96} y={-28} width={192} height={42} rx={10} fill="url(#linenTowel)" stroke="#5b5244" strokeWidth={4} />
        <rect x={-88} y={-44} width={176} height={28} rx={9} fill="#f4efe3" stroke="#6c6354" strokeWidth={3.5} />
        <line x1={-76} y1={-8} x2={76} y2={-8} stroke="#8f8675" strokeWidth={3} />
        <SteamPlume x={0} y={-46} frame={frame} scale={0.58} op={0.55} warm height={140} />
      </g>
      <Lantern x={315} y={850} s={1.08} frame={frame} />
    </Base>
  );
};

const RegisterScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="register" fogOp={0.38}>
    {/* Vestibule timber interior backdrop & cedar check-in counter */}
    <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={80} y1={115 + i * 52} x2={1840} y2={115 + i * 52} stroke="#231a13" strokeWidth={4} opacity={0.7} />
    ))}
    <rect x={120} y={625} width={1680} height={335} fill="url(#cedarPlank)" stroke="#120b07" strokeWidth={8} />
    <line x1={120} y1={720} x2={1800} y2={720} stroke="#21140b" strokeWidth={4} />
    <line x1={120} y1={825} x2={1800} y2={825} stroke="#21140b" strokeWidth={4} />
    {/* Latched tin dispatch box sitting behind the register on top-left */}
    <g transform="translate(345 255) rotate(-5)">
      <rect x={-125} y={-68} width={250} height={136} rx={8} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={6} />
      <line x1={-125} y1={-18} x2={125} y2={-18} stroke="#0a0d12" strokeWidth={5} />
      <rect x={-18} y={-28} width={36} height={28} rx={3} fill="url(#brassMetal)" stroke="#1d1409" strokeWidth={3} />
    </g>
    {/* Open water-stained cloth-bound Sallow Creek Bathhouse Register */}
    <g transform="translate(725 495) rotate(-2)">
      <rect x={-460} y={-250} width={920} height={500} rx={12} fill="#2e2923" stroke="#120f0c" strokeWidth={8} />
      <rect x={-436} y={-230} width={432} height={460} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-230} width={432} height={460} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-230} x2={0} y2={230} stroke="#6e5e44" strokeWidth={7} />
      <text x={-220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.5} fill="#33261a">SALLOW CREEK REGISTER</text>
      <text x={220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.5} fill="#46566e">1898 SPRING CHARTER</text>
      {["JAN 1952 - CLOSED", "JAN 1968 - CLOSED", "JAN 11, 1974 - S. FINCH", "NO CLOSING LINE", "CHARTER LEFT OPEN"].map((l, i) => (
        <g key={i}>
          <line x1={-405} y1={-118 + i * 64} x2={-35} y2={-118 + i * 64} stroke="#b3a37f" strokeWidth={2} />
          <text x={-398} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={22} fill={i >= 2 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["WINTER SEASON: ACTIVE", "BOILER: COLD / DRAINED", "GLASS: WRITES NAMES", "STATUS: UNCLOSED NIGHT", "NEXT BATHER: ________"].map((l, i) => (
        <g key={i}>
          <line x1={35} y1={-118 + i * 64} x2={405} y2={-118 + i * 64} stroke="#b3a894" strokeWidth={2} />
          <text x={42} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={21} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Ruth Calder's handwritten three-rule flyleaf card weighted by tarnished brass spring-charter key */}
    <g transform="translate(1455 478) rotate(3)">
      <rect x={-238} y={-198} width={476} height={396} rx={8} fill="url(#paper)" stroke="#4f402a" strokeWidth={5} />
      <text x={0} y={-134} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2} fill="#33261a">THREE RULES</text>
      <line x1={-202} y1={-108} x2={202} y2={-108} stroke="#8a7a5c" strokeWidth={3} />
      <text x={-205} y={-46} fontFamily="Georgia,serif" fontSize={22} fill="#2d334c">1. Never read your name aloud</text>
      <text x={-205} y={16} fontFamily="Georgia,serif" fontSize={22} fill="#2d334c">2. Never wipe steam bare-hand</text>
      <text x={-205} y={78} fontFamily="Georgia,serif" fontSize={22} fill="#2d334c">3. Never answer the voice</text>
      <text x={0} y={152} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} fill="#8c2b22">— RUTH CALDER</text>
      {/* Tarnished brass spring-charter key resting on top-right corner */}
      <g transform="translate(115 -168) rotate(-24)">
        <circle cx={-34} cy={0} r={22} fill="none" stroke="url(#brassMetal)" strokeWidth={9} />
        <rect x={-12} y={-5} width={86} height={10} rx={3} fill="url(#brassMetal)" stroke="#3b290b" strokeWidth={2} />
        <rect x={44} y={5} width={10} height={18} fill="url(#brassMetal)" />
        <rect x={60} y={5} width={10} height={14} fill="url(#brassMetal)" />
      </g>
    </g>
    <Lantern x={275} y={830} s={1.08} frame={frame} />
  </Base>
);

const VentsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.9);
  return (
    <Base frame={frame} dur={dur} kind="vents" fogOp={0.5} moonX={960}>
      {/* Dramatic low-angle exterior view looking up at snow-laden bathhouse gable & erupting roof vents */}
      <g transform="translate(960 660)">
        {/* Tall illuminated columns of windless white steam rising straight toward the winter moon */}
        <SteamPlume x={-360} y={-230} frame={frame} scale={1.45} op={0.72} warm height={460} />
        <SteamPlume x={0} y={-385} frame={frame + 32} scale={1.85} op={0.78} warm height={520} />
        <SteamPlume x={360} y={-230} frame={frame + 64} scale={1.45} op={0.72} warm height={460} />
        {/* Main cedar bathhouse wall */}
        <rect x={-640} y={-90} width={1280} height={410} fill="url(#cedarSiding)" stroke="#0f0b08" strokeWidth={10} />
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1={-635} y1={-62 + i * 30} x2={635} y2={-62 + i * 30} stroke="#1a1410" strokeWidth={4} opacity={0.75} />
        ))}
        {/* Steep monumental gable roof heavy with winter snow */}
        <polygon points="-740,-85 0,-425 740,-85" fill="#1a1613" stroke="#0d0a08" strokeWidth={10} />
        <polygon points="-760,-94 0,-445 760,-94 720,-62 0,-396 -720,-62" fill="#d1dfed" opacity={0.94} />
        {/* Three large slatted cedar roof louver vents glowing amber from inside */}
        {[-360, 0, 360].map((vx, idx) => (
          <g key={idx} transform={`translate(${vx} ${idx === 1 ? -375 : -225})`}>
            <circle cx={0} cy={-10} r={115} fill="url(#amberGlow)" opacity={0.48 * glow} />
            <rect x={-76} y={-52} width={152} height={96} rx={6} fill="url(#cedarTimber)" stroke="#120c08" strokeWidth={7} />
            <polygon points="-92,-52 0,-88 92,-52" fill="#cfddeb" stroke="#161d26" strokeWidth={5} />
            {[-28, -8, 12, 30].map((ly, j) => (
              <line key={j} x1={-56} y1={ly} x2={56} y2={ly} stroke="#ffb84d" strokeWidth={6} opacity={0.88 * glow} />
            ))}
          </g>
        ))}
        {/* Three intensely glowing frosted front windows */}
        <FrostedSixPaneWindow x={-380} y={98} w={185} h={210} lit intensity={1.15} frame={frame} />
        <FrostedSixPaneWindow x={0} y={98} w={185} h={210} lit intensity={1.18} frame={frame} />
        <FrostedSixPaneWindow x={380} y={98} w={185} h={210} lit intensity={1.15} frame={frame} />
      </g>
      <Lantern x={275} y={870} s={1.08} frame={frame} />
    </Base>
  );
};

const WindowScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.3);
  const voiceRing = (frame % 48) / 48;
  return (
    <Base frame={frame} dur={dur} kind="window" fogOp={0.4}>
      {/* Exterior porch cedar wall & frosted window on left, iron charter box & survey folio on right */}
      <rect x={70} y={40} width={1780} height={970} fill="url(#cedarSiding)" stroke="#0e0a07" strokeWidth={10} />
      {Array.from({ length: 15 }).map((_, i) => (
        <line key={i} x1={70} y1={95 + i * 58} x2={1850} y2={95 + i * 58} stroke="#19130e" strokeWidth={4} opacity={0.72} />
      ))}
      {/* Left-center hero glowing frosted front window with complete backward OWEN CARVER + soft calling ripples */}
      <g transform="translate(595 450)">
        <ellipse cx={0} cy={0} rx={420} ry={340} fill="url(#amberGlow)" opacity={0.62 * glow} />
        <rect x={-325} y={-285} width={650} height={570} fill="#18120c" stroke="#0c0805" strokeWidth={12} />
        <rect x={-298} y={-258} width={596} height={516} fill="url(#warmSteamPane)" opacity={0.95 * glow} />
        <rect x={-298} y={-258} width={596} height={516} fill="url(#frostedPane)" opacity={0.38} />
        {/* Mirrored backward name gleaming through dripping steam */}
        <g transform="scale(-1 1)">
          <text x={0} y={-38} textAnchor="middle" fontFamily="Georgia,serif" fontSize={94} fontStyle="italic" fill="#fff6dc" stroke="#ffb84d" strokeWidth={2.5}>OWEN</text>
          <text x={0} y={92} textAnchor="middle" fontFamily="Georgia,serif" fontSize={88} fontStyle="italic" fill="#fff6dc" stroke="#ffb84d" strokeWidth={2.5}>CARVER</text>
        </g>
        {/* Expanding whisper ripples radiating softly from behind the glass */}
        <ellipse cx={0} cy={18} rx={95 + voiceRing * 185} ry={65 + voiceRing * 125} fill="none" stroke="#ffe7b0" strokeWidth={4} opacity={(1 - voiceRing) * 0.65} />
        <rect x={-10} y={-265} width={20} height={530} fill="#231911" opacity={0.78} />
        <rect x={-305} y={-8} width={610} height={18} fill="#231911" opacity={0.78} />
        <rect x={-355} y={282} width={710} height={36} fill="url(#cedarTimber)" stroke="#100b07" strokeWidth={6} />
      </g>
      {/* Right-center exterior bolted iron charter notice box holding the newly embossed extinguishment order */}
      <g transform="translate(1355 485)">
        <rect x={-320} y={-280} width={640} height={560} rx={12} fill="url(#ironMetal)" stroke="#090c11" strokeWidth={10} />
        <text x={0} y={-228} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={3} fill="#c9d5e2">EXTERIOR CHARTER BOX</text>
        {/* Official Certificate of Permanent Bathing-Charter Extinguishment slid squarely inside */}
        <g transform="translate(0 18)">
          <rect x={-278} y={-215} width={556} height={425} rx={6} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
          <text x={0} y={-162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.4} fill="#2b2116">BATHING-CHARTER EXTINGUISHMENT</text>
          <line x1={-245} y1={-138} x2={245} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
          <text x={-236} y={-90} fontFamily="Georgia,serif" fontSize={22} fill="#2d334c">SITE: SALLOW CREEK BATHHOUSE</text>
          <text x={-236} y={-40} fontFamily="Georgia,serif" fontSize={22} fill="#2d334c">SPRING INTAKE: REVOKED FOREVER</text>
          <text x={-236} y={10} fontFamily="Georgia,serif" fontSize={22} fill="#2d334c">CLASS: DRY-TIMBER MONUMENT</text>
          <text x={-236} y={60} fontFamily="Georgia,serif" fontSize={22} fill="#2f6630">ZERO BATHING NIGHTS DECLARED</text>
          <g transform="rotate(-5 -25 135)">
            <rect x={-215} y={100} width={380} height={68} fill="none" stroke="#2f6630" strokeWidth={6} />
            <text x={-25} y={144} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={1.3} fill="#2f6630">CHARTER EXTINGUISHED</text>
          </g>
        </g>
        {/* Heavy iron latch & county brass seal embosser */}
        <rect x={286} y={-30} width={44} height={74} rx={6} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
      </g>
      {/* Cedar porch railing foreground with closed leather survey folio & brass embosser */}
      <rect x={70} y={845} width={1780} height={165} fill="url(#cedarPlank)" stroke="#120b07" strokeWidth={8} />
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
    {/* Frozen Sallow Creek glinting pale steel-blue at winter dawn */}
    <path d="M-220,835 Q540,795 1120,840 Q1580,875 2120,820 L2120,1140 L-220,1140 Z" fill="#5e768f" opacity={0.86} />
    {/* Quiet unlit, steamless Sallow Creek Bathhouse at pale winter dawn with sealed charter box */}
    <BathhouseBuilding x={495} y={655} s={0.64} frame={frame} lit={false} steamOp={0} sealed />
    {/* Morning inspection inset showing bone-dry cedar benches & empty stone basin */}
    <g transform="translate(970 775) rotate(-3)">
      <rect x={-172} y={-108} width={344} height={216} rx={10} fill="#1b2430" stroke="#475569" strokeWidth={6} />
      <rect x={-142} y={-26} width={284} height={18} fill="url(#cedarPlank)" />
      <rect x={-110} y={14} width={220} height={32} rx={4} fill="url(#graniteStone)" stroke="#0f151d" strokeWidth={3} />
      <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19} letterSpacing={1.4} fill="#cbd5e1">BONE-DRY TIMBER HALL</text>
      <text x={0} y={82} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} letterSpacing={1.2} fill="#94a3b8">ZERO STEAM AT DAWN</text>
      {/* Stamped copper county seal pinned to frame corner */}
      <g transform="translate(136 -84)">
        <circle cx={0} cy={0} r={34} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5d7b0" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Balsam County Register Filing extinguishing the 1898 Bathing Charter */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="BALSAM COUNTY REGISTER"
      lines={["SALLOW CREEK BATHHOUSE", "DRY-TIMBER WATERSHED SHELTER", "1898 SPRING CHARTER REVOKED"]}
      stamp="CHARTER EXTINGUISHED"
      stampColor="#2f6630"
    />
    <Lantern x={245} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "bathhouse": return <BathhouseScene frame={frame} dur={dur} />;
      case "creek": return <CreekScene frame={frame} dur={dur} />;
      case "steam": return <SteamScene frame={frame} dur={dur} />;
      case "names": return <NamesScene frame={frame} dur={dur} />;
      case "benches": return <BenchesScene frame={frame} dur={dur} />;
      case "register": return <RegisterScene frame={frame} dur={dur} />;
      case "vents": return <VentsScene frame={frame} dur={dur} />;
      case "window": return <WindowScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <BathhouseScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-bathhouse.webp")} style={{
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
