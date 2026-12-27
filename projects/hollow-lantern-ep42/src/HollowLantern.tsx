import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep42 — The Winter Sawmill on Pine Hollow Road Where the Blade Cuts at Midnight.
// Night File 2.5D layered parallax fog/forest + shuttered steam sawmill in Alder County.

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
  sawmill: [-26, 22, 12, -12, 1.01, 1.1],
  blade: [24, -22, -10, 12, 1.01, 1.095],
  logdeck: [-22, 24, -12, 10, 1.02, 1.105],
  boards: [22, -20, 10, -10, 1.01, 1.095],
  ledger: [-18, 18, -8, 10, 1.01, 1.085],
  rules: [18, -18, 12, -10, 1.01, 1.09],
  cutting: [-24, 24, 16, -16, 1.02, 1.115],
  rhythm: [18, -20, -14, 14, 1.02, 1.105],
  contract: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.sawmill;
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
    <linearGradient id="millWallNight" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#2a313b" /><stop offset="50%" stopColor="#3d4652" /><stop offset="100%" stopColor="#1e242c" />
    </linearGradient>
    <linearGradient id="millTimber" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#342316" /><stop offset="50%" stopColor="#5c3f26" /><stop offset="100%" stopColor="#24170e" />
    </linearGradient>
    <linearGradient id="freshPine" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f0d59e" /><stop offset="55%" stopColor="#d4ae6d" /><stop offset="100%" stopColor="#a47c41" />
    </linearGradient>
    <linearGradient id="pineEndGrain" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f7e3b7" /><stop offset="55%" stopColor="#d9b475" /><stop offset="100%" stopColor="#9a723a" />
    </linearGradient>
    <linearGradient id="millFloor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#463120" /><stop offset="52%" stopColor="#2c1e13" /><stop offset="100%" stopColor="#160f09" />
    </linearGradient>
    <linearGradient id="rustedSteel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#6f432b" /><stop offset="46%" stopColor="#4d3b34" /><stop offset="100%" stopColor="#292224" />
    </linearGradient>
    <linearGradient id="boilerIron" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#181e26" /><stop offset="48%" stopColor="#353f4d" /><stop offset="100%" stopColor="#11161c" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 42, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(142);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 242 }) => {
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
  const rnd = mulberry32(202742);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={72} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={127} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep42 Pine Hollow Winter Sawmill Components ----------

const CircularSawBlade: React.FC<{ x: number; y: number; r?: number; singing?: boolean; frame: number }> =
  ({ x, y, r = 165, singing = false, frame }) => {
    const teeth = 36;
    const pts: string[] = [];
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.42) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.78) / teeth) * Math.PI * 2;
      const rOut = r + 18;
      const rIn = r - 7;
      pts.push(`${(Math.cos(a0) * rIn).toFixed(1)},${(Math.sin(a0) * rIn).toFixed(1)}`);
      pts.push(`${(Math.cos(a1) * rOut).toFixed(1)},${(Math.sin(a1) * rOut).toFixed(1)}`);
      pts.push(`${(Math.cos(a2) * rIn).toFixed(1)},${(Math.sin(a2) * rIn).toFixed(1)}`);
    }
    const ring1 = (frame % 48) / 48;
    const ring2 = ((frame + 24) % 48) / 48;
    const hum = singing ? flicker(frame, 3.1) : 1;
    return (
      <g transform={`translate(${x} ${y})`}>
        {singing && (
          <g>
            <circle cx={0} cy={0} r={r * 1.95} fill="url(#amberGlow)" opacity={0.48 * hum} />
            <circle cx={0} cy={0} r={r * 0.92 + ring1 * r * 0.95} fill="none" stroke="#ffd88c" strokeWidth={3.5} opacity={(1 - ring1) * 0.62} />
            <circle cx={0} cy={0} r={r * 0.92 + ring2 * r * 0.95} fill="none" stroke="#ffb84d" strokeWidth={3} opacity={(1 - ring2) * 0.46} />
          </g>
        )}
        {/* Saw teeth & heavy rusted steel disc (stationary even while singing) */}
        <polygon points={pts.join(" ")} fill="url(#rustedSteel)" stroke="#1a120f" strokeWidth={4} />
        <circle cx={0} cy={0} r={r * 0.86} fill="none" stroke="#854e31" strokeWidth={3} opacity={0.55} />
        <circle cx={0} cy={0} r={r * 0.6} fill="none" stroke="#2d2320" strokeWidth={2.5} opacity={0.65} />
        {/* Rust patches & expansion gullet slots */}
        {[0, 90, 180, 270].map((deg, idx) => (
          <g key={idx} transform={`rotate(${deg})`}>
            <line x1={r * 0.32} y1={0} x2={r * 0.72} y2={0} stroke="#231915" strokeWidth={4} opacity={0.7} />
            <circle cx={r * 0.72} cy={0} r={5} fill="#140e0b" />
          </g>
        ))}
        <ellipse cx={-r * 0.34} cy={-r * 0.22} rx={r * 0.24} ry={r * 0.12} fill="#8a4724" opacity={0.44} />
        <ellipse cx={r * 0.26} cy={r * 0.3} rx={r * 0.28} ry={r * 0.14} fill="#7d3e1e" opacity={0.4} />
        {/* Cast-iron central arbor collar & nut */}
        <circle cx={0} cy={0} r={r * 0.22} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={5} />
        <circle cx={0} cy={0} r={r * 0.1} fill="#6b4b32" stroke="#18120e" strokeWidth={3} />
        {singing && <circle cx={0} cy={0} r={r + 12} fill="none" stroke="#ffe5a8" strokeWidth={2.5} opacity={0.42 * hum} />}
      </g>
    );
  };

const SteamBoiler: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {/* Iron exhaust flue rising to roof */}
    <rect x={-26} y={-340} width={52} height={210} fill="url(#boilerIron)" stroke="#090c10" strokeWidth={5} />
    <rect x={-34} y={-230} width={68} height={14} rx={3} fill="#2c3542" stroke="#090c10" strokeWidth={3} />
    {/* Horizontal riveted iron steam boiler barrel */}
    <rect x={-135} y={-130} width={270} height={175} rx={26} fill="url(#boilerIron)" stroke="#090c10" strokeWidth={7} />
    {/* Rivet bands */}
    {[-80, 0, 80].map((rx, idx) => (
      <g key={idx}>
        <line x1={rx} y1={-126} x2={rx} y2={42} stroke="#10151c" strokeWidth={4} />
        {[-105, -65, -25, 15].map((ry, j) => (
          <circle key={j} cx={rx} cy={ry} r={3.5} fill="#4f5b6b" />
        ))}
      </g>
    ))}
    {/* Dead cold firebox double doors swung ajar over grey ash */}
    <rect x={-62} y={-52} width={124} height={74} rx={6} fill="#14181e" stroke="#452d21" strokeWidth={5} />
    <ellipse cx={0} cy={14} rx={44} ry={10} fill="#5e656e" opacity={0.55} />
    <rect x={-94} y={-52} width={34} height={74} rx={4} fill="#262e38" stroke="#0d1117" strokeWidth={4} />
    <rect x={60} y={-52} width={34} height={74} rx={4} fill="#262e38" stroke="#0d1117" strokeWidth={4} />
    {/* Dead brass pressure gauge */}
    <circle cx={96} cy={-94} r={18} fill="url(#brassMetal)" stroke="#1b1408" strokeWidth={4} />
    <circle cx={96} cy={-94} r={12} fill="#d7d2c2" />
    <line x1={96} y1={-94} x2={87} y2={-89} stroke="#1a1a1a" strokeWidth={2.5} />
    {/* Stone masonry boiler cradle */}
    <rect x={-128} y={45} width={256} height={78} fill="url(#granitePier)" stroke="#0e131b" strokeWidth={6} />
  </g>
);

const LumberStack: React.FC<{ x: number; y: number; s?: number; rows?: number; cols?: number; label?: string }> =
  ({ x, y, s = 1, rows = 6, cols = 5, label }) => {
    const bw = 46;
    const bh = 22;
    const totalW = cols * bw;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Hemlock support skids */}
        <rect x={-totalW / 2 - 14} y={24} width={44} height={24} rx={3} fill="url(#millTimber)" stroke="#110b06" strokeWidth={4} />
        <rect x={totalW / 2 - 30} y={24} width={44} height={24} rx={3} fill="url(#millTimber)" stroke="#110b06" strokeWidth={4} />
        {/* Stickered rows of freshly cut white-pine boards */}
        {Array.from({ length: rows }).map((_, r) => {
          const ry = -r * (bh + 7);
          return (
            <g key={r}>
              {/* Thin wooden drying stickers between courses */}
              {r > 0 && (
                <g fill="#6d4c2c" stroke="#1a1109" strokeWidth={2}>
                  <rect x={-totalW / 2 + 12} y={ry + bh + 1} width={26} height={6} />
                  <rect x={totalW / 2 - 38} y={ry + bh + 1} width={26} height={6} />
                </g>
              )}
              {Array.from({ length: cols }).map((__, c) => {
                const bx = -totalW / 2 + c * bw;
                return (
                  <g key={c}>
                    <rect x={bx} y={ry} width={bw - 2} height={bh} rx={2} fill="url(#pineEndGrain)" stroke="#3d2a16" strokeWidth={2.5} />
                    {/* Subtle growth rings on end grain */}
                    <path d={`M${bx + 8},${ry + 11} Q${bx + 22},${ry + 5} ${bx + 36},${ry + 11}`} fill="none" stroke="#99703a" strokeWidth={1.3} opacity={0.7} />
                    <path d={`M${bx + 10},${ry + 16} Q${bx + 22},${ry + 11} ${bx + 34},${ry + 16}`} fill="none" stroke="#99703a" strokeWidth={1.1} opacity={0.55} />
                  </g>
                );
              })}
            </g>
          );
        })}
        {label && (
          <g transform={`translate(0 ${-rows * (bh + 7) - 8})`}>
            <rect x={-76} y={-24} width={152} height={28} rx={4} fill="#231a12" stroke="#5c4228" strokeWidth={2.5} />
            <text x={0} y={-5} textAnchor="middle" fontFamily="Georgia,serif" fontSize={15} letterSpacing={1.4} fill="#f2d7a0">{label}</text>
          </g>
        )}
      </g>
    );
  };

const SawmillBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; sealed?: boolean }> =
  ({ x, y, s, frame, lit = true, sealed = false }) => {
    const glow = pulse(frame, 1.8) * flicker(frame, 0.7);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Stone foundation piers & snowy timber loading ramp */}
        {[-375, -195, -15, 165, 345].map((px, i) => (
          <rect key={i} x={px} y={134} width={58} height={74} fill="url(#granitePier)" stroke="#0d131b" strokeWidth={6} />
        ))}
        <rect x={-410} y={118} width={820} height={24} fill="url(#millTimber)" stroke="#120b07" strokeWidth={6} />
        {/* Tall black iron smokestack rising cold on right rear */}
        <g transform="translate(275 -380)">
          <rect x={-22} y={-110} width={44} height={295} fill="url(#boilerIron)" stroke="#090c10" strokeWidth={6} />
          <rect x={-30} y={-118} width={60} height={14} rx={2} fill="#232b36" stroke="#090c10" strokeWidth={4} />
          <rect x={-28} y={-124} width={56} height={8} rx={3} fill="#d6e3f0" opacity={0.94} />
          {/* Guy-wire braces */}
          <line x1={-22} y1={-40} x2={-110} y2={155} stroke="#1a222d" strokeWidth={3} opacity={0.7} />
          <line x1={22} y1={-40} x2={98} y2={155} stroke="#1a222d" strokeWidth={3} opacity={0.7} />
        </g>
        {/* Open-sided covered lumber bay extension on right */}
        <g transform="translate(295 20)">
          <rect x={-95} y={-110} width={220} height={208} fill="#14181e" stroke="#0c1016" strokeWidth={6} />
          {lit && <ellipse cx={12} cy={8} rx={115} ry={85} fill="url(#amberGlow)" opacity={0.34 * glow} />}
          <polygon points="-108,-108 138,-60 138,-44 -108,-90" fill="#18202b" stroke="#0c1016" strokeWidth={6} />
          <polygon points="-112,-116 144,-66 138,-56 -112,-104" fill="#d3e1ef" opacity={0.94} />
          <rect x={106} y={-52} width={22} height={150} fill="url(#millTimber)" stroke="#100a06" strokeWidth={5} />
          {lit && <LumberStack x={6} y={76} s={0.48} rows={4} cols={4} />}
        </g>
        {/* Main weathered board-and-batten steam sawmill body */}
        <rect x={-390} y={-165} width={640} height={284} fill="url(#millWallNight)" stroke="#10151c" strokeWidth={8} />
        {/* Vertical board-and-batten seams with amber light leaking through plank cracks when lit */}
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
        {/* Steep snow-laden gable roof with raised saw-shed clerestory monitor */}
        <polygon points="-450,-160 -70,-352 310,-160" fill="#18202b" stroke="#0c1016" strokeWidth={8} />
        <polygon points="-462,-166 -70,-368 322,-166 292,-144 -70,-332 -432,-144" fill="#d3e1ef" opacity={0.95} />
        {/* Clerestory louver monitor glowing bright amber */}
        <g transform="translate(-70 -288)">
          {lit && <ellipse cx={0} cy={0} rx={170} ry={78} fill="url(#amberGlow)" opacity={0.62 * glow} />}
          <rect x={-96} y={-36} width={192} height={68} rx={4} fill="#202732" stroke="#0d1117" strokeWidth={6} />
          {[-20, -4, 12].map((ly, j) => (
            <rect key={j} x={-82} y={ly} width={164} height={9} rx={2} fill={lit ? "url(#amberSlit)" : "#10161f"} opacity={lit ? 0.92 * glow : 0.9} />
          ))}
          <polygon points="-112,-34 0,-64 112,-34" fill="#d3e1ef" stroke="#10151c" strokeWidth={5} />
        </g>
        {/* Severed overhead service wire coiled dead on iron bracket at left eave */}
        <g transform="translate(-398 -142)">
          <rect x={-16} y={-8} width={22} height={16} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={3} />
          <path d="M-14,4 C-38,18 -44,48 -26,64 C-10,76 -34,98 -18,118" fill="none" stroke="#171d26" strokeWidth={4.5} strokeLinecap="round" />
        </g>
        {/* Faded painted timber mill sign */}
        <rect x={-278} y={-146} width={416} height={38} fill="#212832" stroke="#0f141b" strokeWidth={3.5} />
        <text x={-70} y={-120} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={2.8} fill="#d2d8de" opacity={0.86}>PINE HOLLOW SAWMILL</text>
        {/* Wide headrig timber bay shuttered window & glowing louver vents */}
        <g transform="translate(-258 -16)">
          {lit && <ellipse cx={0} cy={0} rx={110} ry={115} fill="url(#amberGlow)" opacity={0.56 * glow} />}
          <rect x={-56} y={-68} width={112} height={136} rx={3} fill="#1d242e" stroke="#0d1117" strokeWidth={6} />
          {[-44, -22, 0, 22, 44].map((ly, j) => (
            <rect key={j} x={-44} y={ly - 4} width={88} height={10} rx={2} fill={lit ? "url(#amberSlit)" : "#121821"} opacity={lit ? 0.9 * glow : 0.92} />
          ))}
        </g>
        {/* Heavy plank side door + bolted exterior iron county inspection box */}
        <g transform="translate(88 18)">
          <rect x={-54} y={-72} width={108} height={172} fill="url(#millTimber)" stroke="#120c08" strokeWidth={7} />
          <line x1={-46} y1={-60} x2={46} y2={88} stroke="#1c120a" strokeWidth={5} />
          <line x1={46} y1={-60} x2={-46} y2={88} stroke="#1c120a" strokeWidth={5} />
          <rect x={-44} y={6} width={22} height={24} rx={4} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={3} />
          {/* Exterior iron county inspection box */}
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

// ---------- 10 Distinct Ep42 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "SAWMILL", fs: 23, ls: 1.8 },
    { x: 775, y: 308, r: 2, label: "BLADE", fs: 24, ls: 2.0 },
    { x: 1145, y: 335, r: -2, label: "LEDGER", fs: 24, ls: 1.8 },
    { x: 1515, y: 308, r: 2.5, label: "BOARDS", fs: 24, ls: 1.8 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={46} letterSpacing={3.5} fill="#e8dfc8">CASE FILE - BLADE CUTS ALONE</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g transform="translate(8 42) scale(0.24)">
                <SawmillBuilding x={0} y={0} s={1} frame={frame} lit={!closing} sealed={closing} />
              </g>
            )}
            {i === 1 && (
              <g>
                <ellipse cx={0} cy={6} rx={110} ry={95} fill="url(#amberGlow)" opacity={closing ? 0.14 : 0.42} />
                <CircularSawBlade x={0} y={8} r={74} singing={!closing} frame={frame} />
              </g>
            )}
            {i === 2 && (
              <g transform="translate(0 4) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="PINE HOLLOW LEDGER" lines={["1914 TIMBER BOND", "ORDER 412 UNDELIVERED", "CUTTING ORDER OPEN"]} stamp="NEVER ANSWER" />
              </g>
            )}
            {i === 3 && (
              <g>
                <ellipse cx={0} cy={-8} rx={115} ry={82} fill="url(#amberGlow)" opacity={closing ? 0.12 : 0.36 * pulse(frame, 1.5)} />
                <LumberStack x={0} y={76} s={0.74} rows={5} cols={4} label={closing ? "EMPTY BAY" : "UNBUILT HOUSE"} />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={c.fs} letterSpacing={c.ls} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={28} letterSpacing={1.5} fill="#33261a">CALEB ORSON&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">1. Never step onto the carriage track</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">2. Never answer the saw&apos;s rhythm</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">3. Never take a board from the stack</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={1.4} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "ORDER CLOSED" : "NEVER ANSWER THE SAW"}
        </text>
      </g>
      {/* Closing anthology detail: solitary fresh curl of golden white-pine shaving beside the lantern */}
      {closing && (
        <g transform="translate(362 908) rotate(-12)">
          <path d="M-42,10 C-28,-18 4,-22 18,-6 C28,6 16,22 2,16 C-8,12 -2,-2 14,-2 C30,-2 44,8 52,-8" fill="none" stroke="#f0d59e" strokeWidth={11} strokeLinecap="round" />
          <path d="M-42,10 C-28,-18 4,-22 18,-6 C28,6 16,22 2,16 C-8,12 -2,-2 14,-2 C30,-2 44,8 52,-8" fill="none" stroke="#b88844" strokeWidth={2.5} strokeLinecap="round" />
        </g>
      )}
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const SawmillScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="sawmill" fogOp={0.46} moonX={1580}>
    {/* Pine Hollow snowy ridge & frozen creek gulch */}
    <path d="M-240,865 Q380,785 960,745 Q1520,715 2140,805 L2140,1140 L-240,1140 Z" fill="#89a0b8" opacity={0.88} />
    <path d="M520,765 Q1090,718 1680,770 Q1380,838 840,838 Z" fill="#c7d8e8" opacity={0.55} />
    {/* Golden amber glow bars spilling onto untouched snow below the mill shed */}
    <ellipse cx={1090} cy={820} rx={390} ry={52} fill="url(#amberGlow)" opacity={0.38 * pulse(frame, 1.4)} />
    {/* Untouched snow-drifted timber lane curving up from Pine Hollow Road */}
    <path d="M80,1095 Q410,955 730,810 L895,810 Q605,960 315,1105 Z" fill="#7c93ac" opacity={0.45} stroke="#364b63" strokeWidth={4} />
    {/* Weathered Pine Hollow Road signpost */}
    <g transform="translate(220 760)">
      <rect x={-10} y={-55} width={20} height={140} fill="url(#millTimber)" stroke="#110c08" strokeWidth={4} />
      <rect x={-92} y={-42} width={184} height={36} rx={3} fill="#252c36" stroke="#0d1117" strokeWidth={4} />
      <text x={0} y={-18} textAnchor="middle" fontFamily="Georgia,serif" fontSize={15} letterSpacing={1.5} fill="#d2dae3">PINE HOLLOW RD</text>
    </g>
    {/* Hero shuttered steam sawmill */}
    <SawmillBuilding x={1085} y={605} s={0.94} frame={frame} lit />
    <Lantern x={285} y={890} s={1.1} frame={frame} />
  </Base>
);

const BladeScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cadence = 0.5 + 0.5 * Math.sin(frame * 0.09);
  return (
    <Base frame={frame} dur={dur} kind="blade" fogOp={0.44} moonX={1485}>
      {/* Weathered board-and-batten exterior wall occupying left and center */}
      <g transform="translate(760 515)">
        <rect x={-690} y={-440} width={1210} height={860} fill="url(#millWallNight)" stroke="#0f141c" strokeWidth={9} />
        {Array.from({ length: 16 }).map((_, i) => (
          <line key={i} x1={-640 + i * 74} y1={-436} x2={-640 + i * 74} y2={416} stroke="#1a2029" strokeWidth={4.5} opacity={0.78} />
        ))}
        {/* Roof cornice + heavy curtain of winter icicles */}
        <rect x={-720} y={-458} width={1270} height={38} fill="#1b222c" stroke="#0b0f14" strokeWidth={6} />
        <rect x={-720} y={-468} width={1270} height={18} rx={4} fill="#d6e4f2" opacity={0.94} />
        {Array.from({ length: 16 }).map((_, i) => (
          <polygon key={i} points={`${-640 + i * 76},-420 ${-622 + i * 76},-420 ${-631 + i * 76},${-355 + (i % 3) * 28}`} fill="#c9e0f5" opacity={0.84} />
        ))}
        {/* Frost-locked wooden ventilator shutter on left */}
        <g transform="translate(-405 -15)">
          <rect x={-88} y={-210} width={176} height={420} fill="#252f3a" stroke="#0d1117" strokeWidth={7} />
          {Array.from({ length: 9 }).map((_, j) => (
            <line key={j} x1={-68} y1={-172 + j * 42} x2={68} y2={-172 + j * 42} stroke="#141a22" strokeWidth={6} />
          ))}
          <ellipse cx={72} cy={-126} rx={36} ry={16} fill="#cfe3f5" opacity={0.62} />
          <ellipse cx={72} cy={124} rx={36} ry={16} fill="#cfe3f5" opacity={0.62} />
        </g>
        {/* Cutaway/warped plank peek into dark headrig bay */}
        <g transform="translate(85 15)">
          <rect x={-320} y={-275} width={620} height={520} rx={10} fill="#0e131a" stroke="#dbe9f7" strokeWidth={6} />
          <ellipse cx={0} cy={-10} rx={340} ry={280} fill="url(#amberGlow)" opacity={0.44 + 0.16 * cadence} />
          {/* Cold iron steam boiler visible in rear left */}
          <SteamBoiler x={-165} y={40} s={0.58} />
          {/* Slack frosted leather drive belt */}
          <path d="M-95,-45 Q-10,65 88,-20" fill="none" stroke="#473324" strokeWidth={12} strokeLinecap="round" />
          <path d="M-95,-45 Q-10,65 88,-20" fill="none" stroke="#cfe3f5" strokeWidth={3} opacity={0.55} />
          {/* Great five-foot circular steel headrig blade locked in rust yet singing */}
          <CircularSawBlade x={105} y={-10} r={142} singing frame={frame} />
          {/* Heavy oak saw husk frame covering lower blade */}
          <rect x={-18} y={66} width={255} height={158} rx={6} fill="url(#millTimber)" stroke="#120b06" strokeWidth={7} />
          <rect x={-26} y={58} width={272} height={22} rx={3} fill="#5e4026" stroke="#120b06" strokeWidth={5} />
          {/* Frost border along peek opening */}
          <path d="M-320,-275 L-220,-275 Q-275,-225 -320,-185 Z" fill="#dbe8f5" opacity={0.56} />
          <path d="M300,-275 L205,-275 Q260,-230 300,-190 Z" fill="#dbe8f5" opacity={0.52} />
        </g>
      </g>
      {/* Golden light spilled across exterior snow */}
      <ellipse cx={860} cy={955} rx={360} ry={46} fill="url(#amberGlow)" opacity={0.36 + 0.22 * cadence} />
      {/* Drifted timber yard posts on far right */}
      <g transform="translate(1570 735)">
        {[-65, 65].map((px, i) => (
          <g key={i} transform={`translate(${px} ${i * 18})`}>
            <rect x={-14} y={-95} width={28} height={155} rx={4} fill="url(#millTimber)" stroke="#110c08" strokeWidth={5} />
            <ellipse cx={0} cy={-95} rx={16} ry={6} fill="#dce8f4" opacity={0.92} />
          </g>
        ))}
        <line x1={-62} y1={-40} x2={68} y2={-22} stroke="#3c2b1d" strokeWidth={8} />
      </g>
      <Lantern x={245} y={890} s={1.08} frame={frame} />
    </Base>
  );
};

const LogdeckScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="logdeck" fogOp={0.36}>
    {/* Dim freezing headrig shed interior */}
    <rect x={70} y={40} width={1780} height={970} fill="#141312" stroke="#090705" strokeWidth={10} />
    {/* Overhead roof trusses */}
    {[-380, 0, 380].map((tx, i) => (
      <g key={i} transform={`translate(${960 + tx} 165)`}>
        <line x1={-220} y1={-120} x2={220} y2={-120} stroke="#281d15" strokeWidth={16} />
        <line x1={-200} y1={-120} x2={0} y2={18} stroke="#221811" strokeWidth={10} />
        <line x1={200} y1={-120} x2={0} y2={18} stroke="#221811" strokeWidth={10} />
      </g>
    ))}
    {/* Wide mill floor */}
    <polygon points="70,990 1850,990 1510,550 410,550" fill="url(#millFloor)" stroke="#0d0905" strokeWidth={7} />
    {/* Left: Empty sloped wooden log deck coated in frost & dust */}
    <g transform="translate(495 660)">
      <polygon points="-325,-125 225,-30 225,180 -325,85" fill="url(#millTimber)" stroke="#110b06" strokeWidth={7} />
      {[-240, -135, -30, 75, 175].map((lx, i) => (
        <line key={i} x1={lx} y1={-105 + i * 18} x2={lx} y2={95 + i * 18} stroke="#1d130b" strokeWidth={5} />
      ))}
      {/* Undisturbed snow & frost patches across empty rollways */}
      <ellipse cx={-120} cy={-15} rx={125} ry={24} fill="#cfe0f0" opacity={0.52} />
      <ellipse cx={45} cy={32} rx={110} ry={20} fill="#cfe0f0" opacity={0.44} />
      {/* Idle iron cant hooks hanging on timber post */}
      <g transform="translate(-260 -195)">
        <rect x={-14} y={-110} width={28} height={240} fill="url(#millTimber)" stroke="#100a06" strokeWidth={5} />
        <line x1={18} y1={-75} x2={52} y2={68} stroke="#5c4028" strokeWidth={9} strokeLinecap="round" />
        <path d="M44,50 C68,48 76,72 56,82" fill="none" stroke="url(#ironMetal)" strokeWidth={7} strokeLinecap="round" />
      </g>
    </g>
    {/* Center: Steel carriage track rails receding into the bay */}
    <g>
      <polygon points="820,550 842,550 725,990 685,990" fill="url(#ironMetal)" stroke="#0a0e14" strokeWidth={4} />
      <polygon points="1055,550 1078,550 1185,990 1145,990" fill="url(#ironMetal)" stroke="#0a0e14" strokeWidth={4} />
      {/* Iron rail ties */}
      {[595, 650, 715, 790, 875, 960].map((ty, i) => (
        <line key={i} x1={790 - i * 18} y1={ty} x2={1105 + i * 18} y2={ty} stroke="#1d140d" strokeWidth={10} />
      ))}
      {/* Stationary empty iron log carriage resting on frosted rails */}
      <g transform="translate(945 705)">
        <rect x={-165} y={-44} width={330} height={82} rx={6} fill="url(#boilerIron)" stroke="#0b0f14" strokeWidth={6} />
        {[-110, 0, 110].map((kx, i) => (
          <g key={i} transform={`translate(${kx} -44)`}>
            <rect x={-14} y={-52} width={28} height={54} rx={3} fill="#36404d" stroke="#0c1016" strokeWidth={4} />
            <ellipse cx={0} cy={-52} rx={16} ry={5} fill="#d6e4f2" opacity={0.7} />
          </g>
        ))}
      </g>
    </g>
    {/* Right: Rusted five-foot circular blade in timber husk + fresh golden sawdust mound */}
    <g transform="translate(1395 570)">
      <CircularSawBlade x={0} y={-45} r={148} singing={false} frame={frame} />
      <rect x={-130} y={32} width={260} height={158} rx={6} fill="url(#millTimber)" stroke="#110b06" strokeWidth={7} />
    </g>
    {/* Fresh bright golden pine sawdust ridge beneath the arbor and along carriage bed */}
    <ellipse cx={1235} cy={835} rx={320} ry={130} fill="url(#amberGlow)" opacity={0.28 * pulse(frame, 2.2)} />
    <path d="M980,825 Q1165,735 1350,795 Q1505,840 1565,885 L930,895 Z" fill="url(#freshPine)" opacity={0.9} stroke="#8f6834" strokeWidth={3} />
    <ellipse cx={955} cy={740} rx={115} ry={18} fill="#f2d79c" opacity={0.78} />
    <Lantern x={245} y={865} s={1.08} frame={frame} />
    <Lantern x={1675} y={865} s={1.08} frame={frame} />
  </Base>
);

const BoardsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="boards" fogOp={0.38} moonX={1520}>
    {/* Open-sided covered loading bay framing pines & snow behind */}
    <rect x={110} y={65} width={1700} height={80} fill="url(#millTimber)" stroke="#110a06" strokeWidth={8} />
    <rect x={155} y={140} width={54} height={740} fill="url(#millTimber)" stroke="#110a06" strokeWidth={7} />
    <rect x={1710} y={140} width={54} height={740} fill="url(#millTimber)" stroke="#110a06" strokeWidth={7} />
    {/* Plank bay deck */}
    <rect x={90} y={760} width={1740} height={260} fill="url(#millFloor)" stroke="#100a06" strokeWidth={8} />
    <ellipse cx={960} cy={620} rx={680} ry={260} fill="url(#amberGlow)" opacity={0.34 * pulse(frame, 2.5)} />
    {/* Four immaculate stickered rows of freshly milled white-pine house-framing lumber */}
    <LumberStack x={450} y={720} s={0.94} rows={5} cols={4} label="SILL BEAMS" />
    <LumberStack x={790} y={720} s={1.02} rows={6} cols={5} label="FLOOR JOISTS" />
    <LumberStack x={1145} y={720} s={1.02} rows={6} cols={5} label="WALL STUDS" />
    <LumberStack x={1485} y={720} s={0.94} rows={5} cols={4} label="ROOF RAFTERS" />
    {/* Foreground close-up framing end-grain pencil marking & brass folding survey rule */}
    <g transform="translate(960 885)">
      <rect x={-390} y={-68} width={780} height={116} rx={8} fill="url(#freshPine)" stroke="#4c3419" strokeWidth={6} />
      <text x={-350} y={-14} fontFamily="Georgia,serif" fontStyle="italic" fontSize={24} fill="#3c2b17">ORDER 412 — ROOM 1 &amp; 2 FRAMING (PINE HOLLOW BEND)</text>
      <text x={-350} y={24} fontFamily="Georgia,serif" fontSize={20} fill="#5c4222">FRESH WHITE PINE • CLEAR RESIN • MEASURED FOR UNBUILT HOUSE</text>
      {/* Brass folding survey rule */}
      <g transform="translate(275 -56) rotate(-7)">
        <rect x={-125} y={-12} width={250} height={24} rx={3} fill="url(#brassMetal)" stroke="#241807" strokeWidth={3.5} />
        {Array.from({ length: 13 }).map((_, j) => (
          <line key={j} x1={-110 + j * 18} y1={-12} x2={-110 + j * 18} y2={j % 2 === 0 ? 2 : -3} stroke="#241807" strokeWidth={2} />
        ))}
      </g>
    </g>
    <Lantern x={245} y={865} s={1.08} frame={frame} />
    <Lantern x={1675} y={865} s={1.08} frame={frame} />
  </Base>
);

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.36}>
    {/* Plank sawyer's office alcove & desktop */}
    <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={80} y1={115 + i * 52} x2={1840} y2={115 + i * 52} stroke="#231a13" strokeWidth={4} opacity={0.7} />
    ))}
    <rect x={120} y={625} width={1680} height={335} fill="url(#millFloor)" stroke="#120b07" strokeWidth={8} />
    {/* Warped wooden tally cabinet & brass inkwell */}
    <g transform="translate(345 225) rotate(-5)">
      <rect x={-135} y={-64} width={270} height={128} rx={8} fill="url(#millTimber)" stroke="#110b06" strokeWidth={6} />
      <line x1={-135} y1={-14} x2={135} y2={-14} stroke="#0d0804" strokeWidth={5} />
      <rect x={-22} y={-24} width={44} height={26} rx={3} fill="url(#brassMetal)" stroke="#1d1409" strokeWidth={3} />
    </g>
    {/* Open canvas-bound Pine Hollow Tally Ledger */}
    <g transform="translate(740 505) rotate(-2)">
      <rect x={-468} y={-255} width={936} height={510} rx={12} fill="#2c2a24" stroke="#120f0c" strokeWidth={8} />
      <rect x={-444} y={-235} width={440} height={470} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-235} width={440} height={470} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-235} x2={0} y2={235} stroke="#6e5e44" strokeWidth={7} />
      <text x={-222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={1.4} fill="#33261a">PINE HOLLOW TALLY LEDGER</text>
      <text x={222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={1.2} fill="#46566e">1914 COUNTY TIMBER BOND</text>
      {["JAN 1963 - CUT DELIVERED", "JAN 1964 - CUT DELIVERED", "JAN 1965 - CUT DELIVERED", "JAN 19 1914 - ORDER 412", "BUYER RELEASE: BLANK"].map((l, i) => (
        <g key={i}>
          <line x1={-412} y1={-120 + i * 65} x2={-36} y2={-120 + i * 65} stroke="#b3a37f" strokeWidth={2} />
          <text x={-404} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={20} fill={i >= 3 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["BUYER: HARLAN VANCE (PAID)", "CUT: FULL HOUSE FRAME", "STATUS: LEGALLY OPEN", "BOND: UNRETIRED (1914)", "RELEASE: ________________"].map((l, i) => (
        <g key={i}>
          <line x1={36} y1={-120 + i * 65} x2={412} y2={-120 + i * 65} stroke="#b3a894" strokeWidth={2} />
          <text x={44} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={20} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Alder County Pine Hollow Bend Plat Map on right */}
    <g transform="translate(1485 520) rotate(6)">
      <rect x={-195} y={-150} width={390} height={300} rx={8} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-100} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.4} fill="#33261a">ALDER CO. ROAD PLAT</text>
      <path d="M-150,48 Q-65,-38 15,-10 Q95,22 155,-26" fill="none" stroke="#475569" strokeWidth={4} strokeDasharray="8 6" />
      <path d="M-145,84 Q-20,30 145,76" fill="none" stroke="#64748b" strokeWidth={3} />
      <rect x={-10} y={-24} width={34} height={28} fill="none" stroke="#a33327" strokeWidth={4} strokeDasharray="5 3" />
      <text x={8} y={36} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} fill="#8c2b22">ORDER 412 (UNBUILT LOT)</text>
    </g>
    <Lantern x={275} y={830} s={1.08} frame={frame} />
  </Base>
);

const RulesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 4.1);
  return (
    <Base frame={frame} dur={dur} kind="rules" fogOp={0.34}>
      {/* Sawyer's tally desk surface bathed in golden lantern light */}
      <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
      <rect x={110} y={130} width={1700} height={830} fill="url(#millFloor)" stroke="#110a06" strokeWidth={8} />
      <ellipse cx={960} cy={490} rx={680} ry={340} fill="url(#amberGlow)" opacity={0.34 * glow} />
      {/* Left: Open back endpaper of ledger with Caleb Orson's margin notes */}
      <g transform="translate(520 515) rotate(-4)">
        <rect x={-295} y={-270} width={590} height={540} rx={10} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={6} />
        <text x={0} y={-206} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={1.5} fill="#33261a">ENDPAPER NOTES — C. ORSON</text>
        <line x1={-255} y1={-178} x2={255} y2={-178} stroke="#8a7a5c" strokeWidth={3} />
        {[
          "Jan 1966 — Banked boiler for the last time.",
          "1914 Order 412 still sits legally open.",
          "Carriage rails measure weight into the cut.",
          "Answering cadence binds the off-bearer.",
          "Taking a board accepts the unbuilt house.",
          "Mill only knows how to cut until closed.",
        ].map((line, i) => (
          <g key={i}>
            <line x1={-255} y1={-108 + i * 62} x2={255} y2={-108 + i * 62} stroke="#b3a37f" strokeWidth={2} />
            <text x={-248} y={-120 + i * 62} fontFamily="Georgia,serif" fontSize={19} fill={i >= 4 ? "#8c2b22" : "#3a352c"}>{line}</text>
          </g>
        ))}
      </g>
      {/* Right: Yellowed Three Sawmill Rules card weighted by brass lumber calipers */}
      <g transform="translate(1285 505) rotate(2.5)">
        <rect x={-370} y={-265} width={740} height={530} rx={10} fill="url(#paper)" stroke="#4f402a" strokeWidth={6} />
        <text x={0} y={-188} textAnchor="middle" fontFamily="Georgia,serif" fontSize={34} letterSpacing={2} fill="#33261a">THREE SAWMILL RULES</text>
        <line x1={-325} y1={-156} x2={325} y2={-156} stroke="#8a7a5c" strokeWidth={3} />
        <text x={-322} y={-82} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">1. Never step onto the carriage track</text>
        <text x={-322} y={-2} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">2. Never answer the saw&apos;s rhythm</text>
        <text x={-322} y={78} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">3. Never take a board from the stack</text>
        <g transform="rotate(-5 0 175)">
          <rect x={-295} y={132} width={590} height={82} fill="none" stroke="#a33327" strokeWidth={7} />
          <text x={0} y={184} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={1.5} fill="#a33327">NEVER ANSWER THE SAW</text>
        </g>
        {/* Brass timber calipers resting across top-right corner */}
        <g transform="translate(245 -212) rotate(24)">
          <path d="M-95,0 L45,0 M10,0 C35,-42 72,-40 82,-12 M10,0 C35,42 72,40 82,12" fill="none" stroke="url(#brassMetal)" strokeWidth={10} strokeLinecap="round" />
          <circle cx={10} cy={0} r={8} fill="#5c4014" stroke="#f0cb75" strokeWidth={3} />
        </g>
      </g>
      <Lantern x={245} y={855} s={1.12} frame={frame} />
    </Base>
  );
};

const CuttingScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.9);
  // Carriage glides steadily forward and back along frosted steel rails
  const glide = Math.sin(frame * 0.055) * 145;
  const rnd = mulberry32(4208);
  const sparks = Array.from({ length: 24 }, () => ({
    ang: -145 + rnd() * 110,
    speed: 2.2 + rnd() * 3.4,
    phase: rnd() * 60,
    r: 2.4 + rnd() * 3.2,
  }));
  return (
    <Base frame={frame} dur={dur} kind="cutting" fogOp={0.42}>
      <rect x={70} y={40} width={1780} height={970} fill="#120f0c" stroke="#090604" strokeWidth={10} />
      {/* Rafters flushed bright furnace amber at midnight */}
      <ellipse cx={960} cy={320} rx={780} ry={340} fill="url(#amberGlow)" opacity={0.52 * glow} />
      {[-520, -180, 180, 520].map((rx, i) => (
        <line key={i} x1={960 + rx} y1={45} x2={960 + rx * 0.65} y2={380} stroke="#2e1d11" strokeWidth={22} opacity={0.85} />
      ))}
      {/* Mill floor & steel carriage rails */}
      <polygon points="70,990 1850,990 1540,565 380,565" fill="url(#millFloor)" stroke="#0e0905" strokeWidth={7} />
      <line x1={260} y1={720} x2={1660} y2={720} stroke="url(#ironMetal)" strokeWidth={14} />
      <line x1={220} y1={815} x2={1700} y2={815} stroke="url(#ironMetal)" strokeWidth={16} />
      {/* Dead steam boiler & motionless flywheel on far left */}
      <SteamBoiler x={315} y={535} s={0.72} />
      {/* Great circular blade singing in center-right husk */}
      <g transform="translate(1155 470)">
        <CircularSawBlade x={0} y={0} r={195} singing frame={frame} />
        <rect x={-160} y={96} width={320} height={185} rx={6} fill="url(#millTimber)" stroke="#120b06" strokeWidth={8} />
        {/* Shimmering golden pine sawdust spray arcing upward */}
        {sparks.map((sp, i) => {
          const t = ((frame * sp.speed + sp.phase) % 72) / 72;
          const rad = (sp.ang * Math.PI) / 180;
          const sx = Math.cos(rad) * (140 + t * 340);
          const sy = Math.sin(rad) * (110 + t * 280) + t * t * 140;
          return <circle key={i} cx={sx} cy={sy} r={sp.r * (1 - t * 0.5)} fill="#ffe29c" opacity={(1 - t) * 0.85} />;
        })}
      </g>
      {/* Gliding heavy iron carriage bearing an unseen timber load */}
      <g transform={`translate(${810 + glide} 735)`}>
        <rect x={-230} y={-55} width={460} height={92} rx={6} fill="url(#boilerIron)" stroke="#0a0e14" strokeWidth={7} />
        {[-165, -55, 55, 165].map((wx, i) => (
          <circle key={i} cx={wx} cy={44} r={22} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={5} />
        ))}
        {/* Faint ghostly outline of unseen white-pine timber being cut */}
        <rect x={-215} y={-135} width={430} height={76} rx={12} fill="none" stroke="#ffd88c" strokeWidth={3.5} strokeDasharray="14 10" opacity={0.55 * glow} />
      </g>
      <Lantern x={215} y={875} s={1.08} frame={frame} />
      <Lantern x={1705} y={875} s={1.08} frame={frame} />
    </Base>
  );
};

const RhythmScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.3);
  const pulseRing = (frame % 45) / 45;
  const pulseRing2 = ((frame + 15) % 45) / 45;
  return (
    <Base frame={frame} dur={dur} kind="rhythm" fogOp={0.4}>
      {/* Exterior weathered timber mill-office wall */}
      <rect x={70} y={40} width={1780} height={970} fill="url(#millWallNight)" stroke="#0e131a" strokeWidth={10} />
      {Array.from({ length: 24 }).map((_, i) => (
        <line key={i} x1={120 + i * 74} y1={45} x2={120 + i * 74} y2={1005} stroke="#1a2029" strokeWidth={4.5} opacity={0.75} />
      ))}
      {/* Left-center glowing mill louver vent pulsing with three-beat saw cadence */}
      <g transform="translate(590 450)">
        <ellipse cx={0} cy={0} rx={420} ry={340} fill="url(#amberGlow)" opacity={0.62 * glow} />
        <rect x={-210} y={-235} width={420} height={470} rx={8} fill="#1d242e" stroke="#0c1016" strokeWidth={8} />
        {Array.from({ length: 8 }).map((_, j) => (
          <rect key={j} x={-182} y={-195 + j * 52} width={364} height={26} rx={3} fill="url(#amberSlit)" opacity={0.92 * glow} />
        ))}
        {/* Three-beat saw rhythm acoustic rings */}
        <ellipse cx={0} cy={0} rx={110 + pulseRing * 210} ry={85 + pulseRing * 165} fill="none" stroke="#ffe7b0" strokeWidth={4} opacity={(1 - pulseRing) * 0.65} />
        <ellipse cx={0} cy={0} rx={110 + pulseRing2 * 210} ry={85 + pulseRing2 * 165} fill="none" stroke="#ffb84d" strokeWidth={3} opacity={(1 - pulseRing2) * 0.48} />
        <text x={0} y={288} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={3.4} fill="#ffd996" opacity={0.85 * glow}>FEED • BITE • RETURN</text>
      </g>
      {/* Right-center exterior bolted iron county inspection box holding the embossed Reclassification Order */}
      <g transform="translate(1355 485)">
        <rect x={-320} y={-280} width={640} height={560} rx={12} fill="url(#ironMetal)" stroke="#090c11" strokeWidth={10} />
        <text x={0} y={-228} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={2.4} fill="#c9d5e2">COUNTY INSPECTION BOX</text>
        <g transform="translate(0 18)">
          <rect x={-278} y={-215} width={556} height={425} rx={6} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
          <text x={0} y={-162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.2} fill="#2b2116">HERITAGE RECLASSIFICATION</text>
          <line x1={-245} y1={-138} x2={245} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
          <text x={-236} y={-90} fontFamily="Georgia,serif" fontSize={20.5} fill="#2d334c">SITE: PINE HOLLOW SAWMILL</text>
          <text x={-236} y={-40} fontFamily="Georgia,serif" fontSize={20.5} fill="#2d334c">1914 ORDER 412: RETIRED</text>
          <text x={-236} y={10} fontFamily="Georgia,serif" fontSize={19.5} fill="#2d334c">CLASS: DECOMMISSIONED LANDMARK</text>
          <text x={-236} y={60} fontFamily="Georgia,serif" fontSize={20.5} fill="#2f6630">ZERO LUMBER DUE • NO HOUSE</text>
          <g transform="rotate(-5 -15 135)">
            <rect x={-215} y={100} width={400} height={68} fill="none" stroke="#2f6630" strokeWidth={6} />
            <text x={-15} y={144} textAnchor="middle" fontFamily="Georgia,serif" fontSize={28} letterSpacing={1.8} fill="#2f6630">ORDER CLOSED</text>
          </g>
        </g>
        {/* Heavy brass latch */}
        <rect x={286} y={-30} width={44} height={74} rx={6} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
      </g>
      {/* Snowy wooden loading rail foreground with Martin's leather survey satchel & brass county embosser */}
      <rect x={70} y={845} width={1780} height={165} fill="url(#millFloor)" stroke="#120b07" strokeWidth={8} />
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
    {/* Calm snow-blanketed Pine Hollow ridge at pale pewter dawn */}
    <path d="M-220,835 Q540,795 1120,840 Q1580,875 2120,820 L2120,1140 L-220,1140 Z" fill="#8b9db0" opacity={0.88} />
    {/* Quiet unlit, dark sawmill at dawn with sealed exterior county inspection box */}
    <SawmillBuilding x={485} y={655} s={0.62} frame={frame} lit={false} sealed />
    {/* Dawn inspection inset showing cold rusted blade & bare snowy log deck */}
    <g transform="translate(970 775) rotate(-3)">
      <rect x={-184} y={-112} width={368} height={224} rx={10} fill="#1b2430" stroke="#475569" strokeWidth={6} />
      <CircularSawBlade x={-68} y={6} r={48} singing={false} frame={frame} />
      <g transform="translate(65 24)">
        <rect x={-72} y={-24} width={144} height={46} rx={4} fill="url(#millTimber)" stroke="#110b06" strokeWidth={4} />
        <ellipse cx={0} cy={-16} rx={62} ry={12} fill="#dce8f4" opacity={0.88} />
      </g>
      <text x={0} y={-64} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} letterSpacing={1.1} fill="#cbd5e1">BARE LOG DECK &amp; COLD BLADE</text>
      <text x={0} y={90} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16.5} letterSpacing={1.1} fill="#94a3b8">ZERO BOARDS AT DAWN</text>
      <g transform="translate(148 -88)">
        <circle cx={0} cy={0} r={34} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5d7b0" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Alder County Contract Retirement Certificate */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="ALDER COUNTY REGISTER"
      lines={["PINE HOLLOW SAWMILL PARCEL", "RECLASSIFIED: HISTORIC LANDMARK", "1914 LUMBER CONTRACT RETIRED"]}
      stamp="ORDER CLOSED"
      stampColor="#2f6630"
    />
    <Lantern x={245} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "sawmill": return <SawmillScene frame={frame} dur={dur} />;
      case "blade": return <BladeScene frame={frame} dur={dur} />;
      case "logdeck": return <LogdeckScene frame={frame} dur={dur} />;
      case "boards": return <BoardsScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "rules": return <RulesScene frame={frame} dur={dur} />;
      case "cutting": return <CuttingScene frame={frame} dur={dur} />;
      case "rhythm": return <RhythmScene frame={frame} dur={dur} />;
      case "contract": return <ContractScene frame={frame} dur={dur} />;
      default: return <SawmillScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-sawmill.webp")} style={{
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
