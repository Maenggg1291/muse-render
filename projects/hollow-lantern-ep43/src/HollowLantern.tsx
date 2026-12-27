import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep43 — The Winter Print Shop on Gable Street Where the Press Runs Without Ink.
// Night File 2.5D layered parallax fog/forest + shuttered letterpress storefront in Rowan County.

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
  printshop: [-26, 22, 12, -12, 1.01, 1.1],
  press: [24, -22, -10, 12, 1.01, 1.095],
  typecase: [-22, 24, -12, 10, 1.02, 1.105],
  handbills: [22, -20, 10, -10, 1.01, 1.095],
  ledger: [-18, 18, -8, 10, 1.01, 1.085],
  rules: [18, -18, 12, -10, 1.01, 1.09],
  printing: [-24, 24, 16, -16, 1.02, 1.115],
  rhythm: [18, -20, -14, 14, 1.02, 1.105],
  charter: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.printshop;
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
    <linearGradient id="shopBrick" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#262c38" /><stop offset="50%" stopColor="#373e4c" /><stop offset="100%" stopColor="#1c222d" />
    </linearGradient>
    <linearGradient id="mahoganyWood" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#3b2116" /><stop offset="50%" stopColor="#5c3624" /><stop offset="100%" stopColor="#26140d" />
    </linearGradient>
    <linearGradient id="shopFloor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#423022" /><stop offset="52%" stopColor="#291d14" /><stop offset="100%" stopColor="#140e09" />
    </linearGradient>
    <linearGradient id="rustedIron" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#6e422a" /><stop offset="46%" stopColor="#473834" /><stop offset="100%" stopColor="#221e24" />
    </linearGradient>
    <linearGradient id="castIron" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#171d25" /><stop offset="48%" stopColor="#343f4e" /><stop offset="100%" stopColor="#10151c" />
    </linearGradient>
    <linearGradient id="graniteStone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#4b5563" /><stop offset="50%" stopColor="#333c48" /><stop offset="100%" stopColor="#1d242f" />
    </linearGradient>
    <linearGradient id="amberPane" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffe4ad" stopOpacity="0.95" /><stop offset="55%" stopColor="#ffb84d" stopOpacity="0.86" /><stop offset="100%" stopColor="#a66222" stopOpacity="0.88" />
    </linearGradient>
    <linearGradient id="frostGlass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#23374f" /><stop offset="55%" stopColor="#162538" /><stop offset="100%" stopColor="#0e1928" />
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
    <linearGradient id="tinCan" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#3b434d" /><stop offset="45%" stopColor="#6c7785" /><stop offset="100%" stopColor="#2a3038" />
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
    <linearGradient id="ragPaper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#faf4e6" /><stop offset="65%" stopColor="#ede2c9" /><stop offset="100%" stopColor="#d9caa8" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 43, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(143);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 243 }) => {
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
  const rnd = mulberry32(202743);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={73} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={128} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep43 Gable Street Winter Print Shop Components ----------

const FlatbedPress: React.FC<{ x: number; y: number; s?: number; running?: boolean; frame: number }> =
  ({ x, y, s = 1, running = false, frame }) => {
    const ring1 = (frame % 48) / 48;
    const ring2 = ((frame + 24) % 48) / 48;
    const hum = running ? flicker(frame, 3.3) : 1;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {running && (
          <g>
            <ellipse cx={0} cy={-40} rx={340} ry={210} fill="url(#amberGlow)" opacity={0.5 * hum} />
            <ellipse cx={0} cy={-45} rx={165 + ring1 * 185} ry={105 + ring1 * 115} fill="none" stroke="#ffd88c" strokeWidth={3.5} opacity={(1 - ring1) * 0.62} />
            <ellipse cx={0} cy={-45} rx={165 + ring2 * 185} ry={105 + ring2 * 115} fill="none" stroke="#ffb84d" strokeWidth={3} opacity={(1 - ring2) * 0.45} />
          </g>
        )}
        {/* Heavy cast-iron floor base & bolted legs */}
        <rect x={-290} y={138} width={580} height={30} rx={4} fill="url(#castIron)" stroke="#090c11" strokeWidth={6} />
        <rect x={-265} y={-20} width={56} height={162} rx={4} fill="url(#rustedIron)" stroke="#0d1016" strokeWidth={6} />
        <rect x={209} y={-20} width={56} height={162} rx={4} fill="url(#rustedIron)" stroke="#0d1016" strokeWidth={6} />
        {/* Cracked slack leather belt hanging off lower pulley */}
        <path d="M-215,98 Q-120,170 -35,76" fill="none" stroke="#453022" strokeWidth={11} strokeLinecap="round" />
        <path d="M-215,98 Q-120,170 -35,76" fill="none" stroke="#c8dcf0" strokeWidth={2.5} opacity={0.45} />
        {/* Flatbed iron carriage rails & locked steel type bed (empty, no chase) */}
        <rect x={-315} y={-34} width={630} height={36} rx={5} fill="url(#castIron)" stroke="#090c11" strokeWidth={6} />
        <rect x={-230} y={-54} width={460} height={24} rx={3} fill="url(#rustedIron)" stroke="#140e0b" strokeWidth={5} />
        {/* Rust patches on flatbed frame */}
        <ellipse cx={-125} cy={-42} rx={56} ry={9} fill="#8a4724" opacity={0.48} />
        <ellipse cx={110} cy={-42} rx={68} ry={8} fill="#7a3e1f" opacity={0.44} />
        {/* Wide iron impression cylinder & dry ink rollers above bed */}
        <g transform="translate(0 -116)">
          <rect x={-165} y={-56} width={330} height={112} rx={42} fill="url(#castIron)" stroke="#0a0e14" strokeWidth={7} />
          <line x1={-150} y1={-16} x2={150} y2={-16} stroke="#495668" strokeWidth={4} opacity={0.6} />
          <line x1={-150} y1={18} x2={150} y2={18} stroke="#6b3d24" strokeWidth={5} opacity={0.55} />
          {/* Side bearing arches */}
          <rect x={-192} y={-44} width={34} height={138} rx={10} fill="url(#rustedIron)" stroke="#0d1016" strokeWidth={6} />
          <rect x={158} y={-44} width={34} height={138} rx={10} fill="url(#rustedIron)" stroke="#0d1016" strokeWidth={6} />
          <circle cx={-175} cy={0} r={14} fill="url(#brassMetal)" stroke="#1d1408" strokeWidth={3} />
          <circle cx={175} cy={0} r={14} fill="url(#brassMetal)" stroke="#1d1408" strokeWidth={3} />
          {/* Three dry steel inking rollers racked above */}
          {[-44, 0, 44].map((rx, i) => (
            <rect key={i} x={-142} y={-92 + i * 16} width={284} height={11} rx={5} fill={i === 1 ? "#5c3622" : "#252d38"} stroke="#0b0f14" strokeWidth={3} />
          ))}
        </g>
        {/* Angled mahogany paper feed board (left) & delivery rack (right) */}
        <polygon points="-375,-152 -175,-96 -175,-76 -375,-132" fill="url(#mahoganyWood)" stroke="#120a06" strokeWidth={5} />
        <polygon points="175,-96 375,-144 375,-124 175,-76" fill="url(#mahoganyWood)" stroke="#120a06" strokeWidth={5} />
        {/* Large motionless spoked cast-iron flywheel on left */}
        <g transform="translate(-268 28)">
          <circle cx={0} cy={0} r={106} fill="none" stroke="url(#rustedIron)" strokeWidth={18} />
          <circle cx={0} cy={0} r={106} fill="none" stroke="#0d1016" strokeWidth={4} />
          {[0, 60, 120, 180, 240, 300].map((deg, idx) => (
            <line key={idx} x1={0} y1={0} x2={Math.cos((deg * Math.PI) / 180) * 96} y2={Math.sin((deg * Math.PI) / 180) * 96} stroke="url(#castIron)" strokeWidth={11} />
          ))}
          <circle cx={0} cy={0} r={24} fill="url(#castIron)" stroke="#090c10" strokeWidth={5} />
          <circle cx={0} cy={0} r={9} fill="url(#brassMetal)" />
        </g>
        {/* Locked iron foot treadle */}
        <rect x={-90} y={118} width={180} height={18} rx={4} fill="url(#rustedIron)" stroke="#0c0f14" strokeWidth={4} />
      </g>
    );
  };

const InkTinsShelf: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {/* Heavy iron wall shelf */}
    <rect x={-230} y={48} width={460} height={20} rx={3} fill="url(#ironMetal)" stroke="#090c11" strokeWidth={5} />
    <polygon points="-190,68 -166,68 -190,122" fill="#1b222c" stroke="#090c11" strokeWidth={4} />
    <polygon points="190,68 166,68 190,122" fill="#1b222c" stroke="#090c11" strokeWidth={4} />
    {/* Six dented vintage metal printer's ink tins */}
    {[-172, -104, -36, 32, 100, 168].map((tx, i) => (
      <g key={i} transform={`translate(${tx} 0)`}>
        <rect x={-27} y={-44} width={54} height={92} rx={5} fill="url(#tinCan)" stroke="#11161d" strokeWidth={4} />
        <rect x={-24} y={-14} width={48} height={36} fill="#cfc2a4" opacity={0.84} />
        <line x1={-16} y1={-2} x2={16} y2={-2} stroke="#2a2118" strokeWidth={3} />
        <line x1={-12} y1={10} x2={12} y2={10} stroke="#5a4532" strokeWidth={2.5} />
        {i === 4 ? (
          /* Pried-open tin showing cracked flint-hard black stone ink */
          <g>
            <ellipse cx={0} cy={-44} rx={27} ry={9} fill="#14161a" stroke="#11161d" strokeWidth={3} />
            <path d="M-16,-44 L-3,-40 L12,-46 M-4,-40 L6,-42" fill="none" stroke="#4c535e" strokeWidth={2} />
            <ellipse cx={36} cy={-58} rx={24} ry={7} transform="rotate(24 36 -58)" fill="url(#tinCan)" stroke="#11161d" strokeWidth={3} />
          </g>
        ) : (
          <ellipse cx={0} cy={-44} rx={27} ry={8} fill="#5c4030" stroke="#11161d" strokeWidth={3} />
        )}
      </g>
    ))}
  </g>
);

const HandbillStack: React.FC<{ x: number; y: number; s?: number; sheets?: number; label?: string }> =
  ({ x, y, s = 1, sheets = 8, label }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Crisp stacked layers of cream cotton-rag handbills */}
      {Array.from({ length: sheets }).map((_, i) => (
        <rect
          key={i}
          x={-118}
          y={-i * 12}
          width={236}
          height={14}
          rx={2}
          fill={i % 2 === 0 ? "url(#ragPaper)" : "#dfd2b4"}
          stroke="#594a34"
          strokeWidth={2}
        />
      ))}
      {/* Top printed handbill face angled slightly */}
      <g transform={`translate(0 ${-sheets * 12 - 58})`}>
        <polygon points="-118,58 118,58 102,-24 -102,-24" fill="url(#ragPaper)" stroke="#4c3e2a" strokeWidth={3.5} />
        <polygon points="-98,48 98,48 86,-14 -86,-14" fill="none" stroke="#1d1a16" strokeWidth={2.5} />
        <text x={0} y={8} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14.5} letterSpacing={1.1} fill="#181512">WRENFORD WINTER FAIR</text>
        <text x={0} y={28} textAnchor="middle" fontFamily="Georgia,serif" fontSize={11.5} letterSpacing={0.9} fill="#332c24">SECOND YEAR OF 1911</text>
      </g>
      {/* Coarse linen twine cross-binding */}
      <line x1={0} y1={-sheets * 12 - 22} x2={0} y2={14} stroke="#9c7e4e" strokeWidth={5} />
      <line x1={-118} y1={-sheets * 6} x2={118} y2={-sheets * 6} stroke="#8c6f42" strokeWidth={4} />
      {label && (
        <g transform={`translate(0 ${-sheets * 12 - 96})`}>
          <rect x={-88} y={-24} width={176} height={28} rx={4} fill="#231a12" stroke="#5c4228" strokeWidth={2.5} />
          <text x={0} y={-5} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} letterSpacing={1.3} fill="#f2d7a0">{label}</text>
        </g>
      )}
    </g>
  );

const PrintShopBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; sealed?: boolean }> =
  ({ x, y, s, frame, lit = true, sealed = false }) => {
    const glow = pulse(frame, 1.8) * flicker(frame, 0.7);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Stone curb & snowy front entrance step */}
        <rect x={-390} y={142} width={780} height={46} fill="url(#graniteStone)" stroke="#0d131b" strokeWidth={6} />
        <ellipse cx={-210} cy={186} rx={155} ry={22} fill="#d2e2f2" opacity={0.86} />
        <ellipse cx={215} cy={188} rx={165} ry={22} fill="#d2e2f2" opacity={0.82} />
        {/* Narrow two-story brick-and-clapboard Victorian storefront body */}
        <rect x={-360} y={-225} width={720} height={368} fill="url(#shopBrick)" stroke="#0f141c" strokeWidth={8} />
        {/* Subtle horizontal brick mortar lines */}
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1={-354} y1={-200 + i * 28} x2={354} y2={-200 + i * 28} stroke="#1a202b" strokeWidth={2.5} opacity={0.55} />
        ))}
        {/* Steep snow-laden gable roof with Victorian cornice */}
        <polygon points="-412,-220 0,-388 412,-220" fill="#18202c" stroke="#0c1016" strokeWidth={8} />
        <polygon points="-426,-226 0,-404 426,-226 394,-204 0,-368 -394,-204" fill="#d3e1ef" opacity={0.95} />
        <rect x={-384} y={-228} width={768} height={26} fill="#1f2734" stroke="#0b0f14" strokeWidth={5} />
        {/* Brick chimney cold at right roof slope */}
        <rect x={182} y={-370} width={56} height={115} fill="#2a2d36" stroke="#0c1016" strokeWidth={6} />
        <rect x={174} y={-378} width={72} height={14} rx={3} fill="#d5e2ef" opacity={0.95} />
        {/* Upper-story frosted attic gable window */}
        <g transform="translate(0 -296)">
          {lit && <ellipse cx={0} cy={0} rx={82} ry={58} fill="url(#amberGlow)" opacity={0.34 * glow} />}
          <rect x={-44} y={-36} width={88} height={68} rx={4} fill={lit ? "url(#amberPane)" : "url(#frostGlass)"} stroke="#0d1117" strokeWidth={5} opacity={lit ? 0.72 * glow : 0.95} />
          <line x1={0} y1={-36} x2={0} y2={32} stroke="#1b222c" strokeWidth={4} />
          <line x1={-44} y1={-2} x2={44} y2={-2} stroke="#1b222c" strokeWidth={4} />
        </g>
        {/* Severed overhead power drop wire coiled dead on iron bracket at left eave */}
        <g transform="translate(-374 -202)">
          <rect x={-16} y={-8} width={22} height={16} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={3} />
          <path d="M-14,4 C-42,18 -48,50 -28,66 C-12,78 -36,100 -18,122" fill="none" stroke="#171d26" strokeWidth={4.5} strokeLinecap="round" />
        </g>
        {/* Faded gilded transom fascia signboard */}
        <rect x={-328} y={-188} width={656} height={48} rx={3} fill="#1b2029" stroke="#0d1117" strokeWidth={4} />
        <rect x={-320} y={-181} width={640} height={34} fill="none" stroke="#b8934b" strokeWidth={2} opacity={0.62} />
        <text x={0} y={-156} textAnchor="middle" fontFamily="Georgia,serif" fontSize={25} letterSpacing={4} fill="#dfc184" opacity={0.9}>MERCER LETTERPRESS</text>
        {/* Left & Right frosted multi-pane storefront windows glowing lantern amber */}
        {[-205, 205].map((wx, idx) => (
          <g key={idx} transform={`translate(${wx} -12)`}>
            {lit && <ellipse cx={0} cy={0} rx={168} ry={154} fill="url(#amberGlow)" opacity={0.62 * glow} />}
            <rect x={-114} y={-106} width={228} height={212} rx={4} fill={lit ? "url(#amberPane)" : "url(#frostGlass)"} stroke="#121820" strokeWidth={7} opacity={lit ? 0.94 * glow : 0.96} />
            {/* Multi-pane wooden muntins */}
            <line x1={-38} y1={-106} x2={-38} y2={106} stroke="#1c222b" strokeWidth={6} />
            <line x1={38} y1={-106} x2={38} y2={106} stroke="#1c222b" strokeWidth={6} />
            <line x1={-114} y1={-34} x2={114} y2={-34} stroke="#1c222b" strokeWidth={6} />
            <line x1={-114} y1={36} x2={114} y2={36} stroke="#1c222b" strokeWidth={6} />
            {/* Frost-fern corners inside storefront glass */}
            <path d="M-110,-102 L-56,-102 Q-88,-74 -110,-48 Z" fill="#e2eef8" opacity={0.44} />
            <path d="M110,-102 L56,-102 Q88,-74 110,-48 Z" fill="#e2eef8" opacity={0.4} />
            <path d="M-110,102 L-48,102 Q-82,76 -110,50 Z" fill="#dceaf7" opacity={0.48} />
            {/* Lower wooden kickboard below window */}
            <rect x={-118} y={108} width={236} height={36} fill="#1f2530" stroke="#0d1117" strokeWidth={5} />
          </g>
        ))}
        {/* Recessed heavy oak shop door in center with transom, brass mail slot & padlock */}
        <g transform="translate(0 18)">
          <rect x={-64} y={-136} width={128} height={260} fill="#11151b" stroke="#0a0e13" strokeWidth={6} />
          {/* Door transom */}
          <rect x={-56} y={-128} width={112} height={34} fill={lit ? "url(#amberPane)" : "url(#frostGlass)"} stroke="#181f28" strokeWidth={4} opacity={lit ? 0.88 * glow : 0.94} />
          {/* Heavy oak door leaf */}
          <rect x={-56} y={-88} width={112} height={212} fill="url(#mahoganyWood)" stroke="#120a06" strokeWidth={6} />
          <rect x={-40} y={-72} width={80} height={86} fill={lit ? "url(#amberPane)" : "url(#frostGlass)"} stroke="#1c120b" strokeWidth={5} opacity={lit ? 0.85 * glow : 0.94} />
          {/* Gleaming brass mail slot */}
          <rect x={-26} y={34} width={52} height={15} rx={3} fill="url(#brassMetal)" stroke="#241807" strokeWidth={3} />
          {/* Rusted padlock & county preservation seal when sealed */}
          <rect x={30} y={16} width={18} height={22} rx={4} fill="url(#brassMetal)" stroke="#1b1206" strokeWidth={2.5} />
          {sealed && (
            <g transform="translate(0 -28)">
              <rect x={-26} y={-30} width={52} height={58} rx={3} fill="#ece2cb" stroke="#2f6630" strokeWidth={3.5} />
              <circle cx={0} cy={6} r={10} fill="#2f6630" />
            </g>
          )}
        </g>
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
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 10 148)">
        <rect x={-265} y={108} width={550} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={10} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1.1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep43 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "PRINT SHOP", fs: 22, ls: 1.4 },
    { x: 775, y: 308, r: 2, label: "PRESS", fs: 24, ls: 2.0 },
    { x: 1145, y: 335, r: -2, label: "LEDGER", fs: 24, ls: 1.8 },
    { x: 1515, y: 308, r: 2.5, label: "HANDBILLS", fs: 22, ls: 1.4 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={46} letterSpacing={3.5} fill="#e8dfc8">CASE FILE - PRESS RUNS ALONE</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g transform="translate(0 38) scale(0.25)">
                <PrintShopBuilding x={0} y={0} s={1} frame={frame} lit={!closing} sealed={closing} />
              </g>
            )}
            {i === 1 && (
              <g transform="translate(0 28) scale(0.3)">
                <FlatbedPress x={0} y={0} s={1} running={!closing} frame={frame} />
              </g>
            )}
            {i === 2 && (
              <g transform="translate(0 4) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="MERCER SHOP LEDGER" lines={["1911 PRINTING CHARTER", "JOB ORDER 84 OPEN", "WINTER FAIR UNHELD"]} stamp="NEVER READ" />
              </g>
            )}
            {i === 3 && (
              <g>
                <ellipse cx={0} cy={-8} rx={115} ry={82} fill="url(#amberGlow)" opacity={closing ? 0.12 : 0.38 * pulse(frame, 1.5)} />
                <HandbillStack x={0} y={64} s={0.76} sheets={6} label={closing ? "EMPTY STEP" : "YEAR NEVER CAME"} />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={c.fs} letterSpacing={c.ls} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={28} letterSpacing={1.5} fill="#33261a">RUTH MERCER&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">1. Never read a wet sheet aloud</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">2. Never set your own name in type</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">3. Never burn a proof</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={1.4} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "CHARTER RETIRED" : "NEVER READ IT ALOUD"}
        </text>
      </g>
      {/* Closing anthology detail: blank cotton-rag slip with inkless blind-embossed border beside lantern */}
      {closing && (
        <g transform="translate(382 894) rotate(-8)">
          <rect x={-64} y={-34} width={128} height={68} rx={3} fill="url(#ragPaper)" stroke="#6e5e46" strokeWidth={3} />
          <rect x={-52} y={-23} width={104} height={46} fill="none" stroke="#c8b896" strokeWidth={2.5} />
          <rect x={-48} y={-19} width={96} height={38} fill="none" stroke="#fffaf0" strokeWidth={1.5} />
        </g>
      )}
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const PrintShopScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="printshop" fogOp={0.46} moonX={1580}>
    {/* Snowed-in Gable Street village lane & drifted snowbanks */}
    <path d="M-240,860 Q400,790 960,750 Q1540,720 2140,805 L2140,1140 L-240,1140 Z" fill="#89a0b8" opacity={0.88} />
    <path d="M510,770 Q1080,722 1690,776 Q1370,842 830,842 Z" fill="#c7d8e8" opacity={0.55} />
    {/* Warm lantern-amber spill onto untouched snowbanks from storefront windows */}
    <ellipse cx={1085} cy={835} rx={420} ry={58} fill="url(#amberGlow)" opacity={0.44 * pulse(frame, 1.4)} />
    {/* Untouched snow-drifted street curb curving along Gable Street */}
    <path d="M70,1095 Q420,950 740,812 L910,812 Q615,965 325,1105 Z" fill="#7c93ac" opacity={0.45} stroke="#364b63" strokeWidth={4} />
    {/* Weathered Gable Street wooden village signpost */}
    <g transform="translate(230 755)">
      <rect x={-10} y={-55} width={20} height={145} fill="url(#mahoganyWood)" stroke="#110c08" strokeWidth={4} />
      <rect x={-96} y={-42} width={192} height={36} rx={3} fill="#252c36" stroke="#0d1117" strokeWidth={4} />
      <text x={0} y={-18} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} letterSpacing={1.8} fill="#d2dae3">GABLE STREET</text>
    </g>
    {/* Silent iron village streetpost on far right */}
    <g transform="translate(1655 685)">
      <rect x={-8} y={-230} width={16} height={315} fill="url(#castIron)" stroke="#090c10" strokeWidth={4} />
      <polygon points="-24,-230 24,-230 16,-276 -16,-276" fill="#182330" stroke="#090c10" strokeWidth={4} />
      <ellipse cx={0} cy={-278} rx={24} ry={7} fill="#d7e4f2" opacity={0.94} />
    </g>
    {/* Hero shuttered Mercer Letterpress storefront */}
    <PrintShopBuilding x={1085} y={615} s={0.95} frame={frame} lit />
    <Lantern x={290} y={890} s={1.1} frame={frame} />
  </Base>
);

const PressScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="press" fogOp={0.36} moonX={1500}>
    {/* Freezing brick press room interior */}
    <rect x={70} y={40} width={1780} height={970} fill="#141418" stroke="#09090c" strokeWidth={10} />
    {Array.from({ length: 14 }).map((_, i) => (
      <line key={i} x1={76} y1={95 + i * 44} x2={1844} y2={95 + i * 44} stroke="#1f222b" strokeWidth={3} opacity={0.6} />
    ))}
    {/* High frosted transom window letting in cold blue winter moon */}
    <g transform="translate(960 155)">
      <rect x={-320} y={-70} width={640} height={140} rx={6} fill="url(#frostGlass)" stroke="#0e141c" strokeWidth={7} />
      {[-160, 0, 160].map((mx, i) => <line key={i} x1={mx} y1={-70} x2={mx} y2={70} stroke="#16202c" strokeWidth={5} />)}
      <line x1={-320} y1={0} x2={320} y2={0} stroke="#16202c" strokeWidth={5} />
    </g>
    {/* Scarred plank press floor */}
    <polygon points="70,990 1850,990 1530,570 390,570" fill="url(#shopFloor)" stroke="#0d0905" strokeWidth={7} />
    {/* Subtle amber lantern reflection over the empty rusted flatbed */}
    <ellipse cx={785} cy={620} rx={440} ry={220} fill="url(#amberGlow)" opacity={0.28 * pulse(frame, 1.9)} />
    {/* Massive cast-iron flatbed press seized solid in rust */}
    <FlatbedPress x={785} y={635} s={1.08} running={false} frame={frame} />
    {/* Right wall shelf holding six ink tins cured to cracked black stone */}
    <InkTinsShelf x={1475} y={435} s={0.94} />
    {/* Close-up detail plaque below ink shelf: pried stone-hard ink tin + brass survey rule */}
    <g transform="translate(1475 775)">
      <rect x={-235} y={-95} width={470} height={190} rx={10} fill="#1b1815" stroke="#473828" strokeWidth={5} />
      <ellipse cx={-92} cy={0} rx={64} ry={58} fill="url(#tinCan)" stroke="#0e1218" strokeWidth={5} />
      <ellipse cx={-92} cy={0} rx={50} ry={45} fill="#14161a" stroke="#3c434f" strokeWidth={3} />
      <path d="M-126,-10 L-96,4 L-62,-18 M-96,4 L-78,28" fill="none" stroke="#5b6472" strokeWidth={3} />
      <text x={82} y={-24} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={1.4} fill="#e8dfc8">DRIED BLACK INK</text>
      <text x={82} y={10} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} fill="#a8b4c4">CURED TO SOLID STONE</text>
      <rect x={-12} y={32} width={188} height={18} rx={3} fill="url(#brassMetal)" stroke="#241807" strokeWidth={3} />
    </g>
    <Lantern x={245} y={865} s={1.08} frame={frame} />
  </Base>
);

const TypeCaseScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const tremor = (frame % 60) / 60;
  return (
    <Base frame={frame} dur={dur} kind="typecase" fogOp={0.36}>
      {/* Narrow whitewashed brick composing bay */}
      <rect x={70} y={40} width={1780} height={970} fill="#18191e" stroke="#090a0e" strokeWidth={10} />
      <polygon points="70,990 1850,990 1540,565 380,565" fill="url(#shopFloor)" stroke="#0d0905" strokeWidth={7} />
      {/* Left: Tall mahogany California job-case cabinet with three pulled-out empty trays */}
      <g transform="translate(545 485)">
        <rect x={-290} y={-340} width={580} height={620} rx={8} fill="url(#mahoganyWood)" stroke="#120a06" strokeWidth={8} />
        {[-285, -215, -145, -75, 195].map((dy, i) => (
          <g key={i}>
            <rect x={-258} y={dy} width={516} height={54} rx={3} fill="#4a2b1c" stroke="#180d07" strokeWidth={4} />
            <rect x={-36} y={dy + 19} width={72} height={14} rx={4} fill="url(#brassMetal)" stroke="#241807" strokeWidth={2.5} />
          </g>
        ))}
        {/* Pulled-out open California job case angled forward showing empty dusty compartments */}
        <g transform="translate(55 45)">
          <polygon points="-295,-58 295,-58 345,108 -345,108" fill="#523121" stroke="#140b06" strokeWidth={6} />
          {/* Empty wooden divider grid coated in grey winter dust */}
          <polygon points="-275,-42 275,-42 318,92 -318,92" fill="#2c2420" stroke="#1b120d" strokeWidth={4} />
          {[-210, -140, -70, 0, 70, 140, 210].map((gx, j) => (
            <line key={j} x1={gx * 0.92} y1={-42} x2={gx * 1.08} y2={92} stroke="#5d3c2b" strokeWidth={4} />
          ))}
          {[-8, 28, 62].map((gy, j) => (
            <line key={j} x1={-288 - j * 10} y1={gy} x2={288 + j * 10} y2={gy} stroke="#5d3c2b" strokeWidth={4} />
          ))}
          <ellipse cx={-90} cy={24} rx={120} ry={28} fill="#b8c4d0" opacity={0.28} />
          <ellipse cx={125} cy={38} rx={110} ry={24} fill="#b8c4d0" opacity={0.25} />
        </g>
      </g>
      {/* Right-rear: Bare brass composing sticks on pegs & stripped steel chases */}
      <g transform="translate(1435 320)">
        <rect x={-255} y={-195} width={510} height={300} rx={6} fill="#1f1a17" stroke="#0d0a08" strokeWidth={6} />
        <text x={0} y={-144} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={2} fill="#c4bba8">EMPTY TYPE RACKS • SOLD 1974</text>
        {/* Three bare brass composing sticks hanging empty */}
        {[-140, 0, 140].map((sx, i) => (
          <g key={i} transform={`translate(${sx} -35)`}>
            <circle cx={0} cy={-62} r={7} fill="#5c6675" />
            <rect x={-22} y={-52} width={44} height={118} rx={4} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
            <rect x={-12} y={-36} width={24} height={84} fill="#1f1a17" />
          </g>
        ))}
      </g>
      {/* Foreground right: Cold granite imposing stone with faint patient tremor rings */}
      <g transform="translate(1335 760)">
        <rect x={-355} y={-95} width={710} height={165} rx={8} fill="url(#mahoganyWood)" stroke="#120a06" strokeWidth={7} />
        <polygon points="-375,-95 375,-95 335,-168 -335,-168" fill="url(#graniteStone)" stroke="#0d1218" strokeWidth={6} />
        {/* Faint tremor rings pulsing across the cold granite stone */}
        <ellipse cx={0} cy={-130} rx={65 + tremor * 210} ry={12 + tremor * 36} fill="none" stroke="#ffd88c" strokeWidth={3} opacity={(1 - tremor) * 0.52} />
        {/* Dry horsehair brush resting on corner */}
        <g transform="translate(215 -132) rotate(-14)">
          <rect x={-48} y={-12} width={96} height={24} rx={5} fill="#5a3a22" stroke="#180e08" strokeWidth={3} />
          <rect x={-44} y={10} width={88} height={12} fill="#9c8a6e" />
        </g>
        <text x={-95} y={-124} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} letterSpacing={1.8} fill="#d2dce8" opacity={0.82}>COLD IMPOSING STONE</text>
      </g>
      <Lantern x={245} y={865} s={1.08} frame={frame} />
      <Lantern x={1695} y={865} s={1.05} frame={frame} />
    </Base>
  );
};

const HandbillsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="handbills" fogOp={0.38} moonX={1520}>
    {/* Recessed frosted front storefront vestibule */}
    <rect x={90} y={45} width={1740} height={960} fill="#14171e" stroke="#090c11" strokeWidth={10} />
    {/* Frosted inner doorway glass & oak door frame behind threshold */}
    <g transform="translate(960 320)">
      <rect x={-520} y={-235} width={1040} height={470} fill="url(#mahoganyWood)" stroke="#0d0805" strokeWidth={8} />
      {[-320, 0, 320].map((px, i) => (
        <rect key={i} x={px - 135} y={-195} width={270} height={360} rx={4} fill="url(#frostGlass)" stroke="#18120c" strokeWidth={6} />
      ))}
    </g>
    {/* Wooden vestibule floor */}
    <rect x={90} y={640} width={1740} height={365} fill="url(#shopFloor)" stroke="#100a06" strokeWidth={8} />
    <ellipse cx={960} cy={635} rx={680} ry={250} fill="url(#amberGlow)" opacity={0.36 * pulse(frame, 2.5)} />
    {/* Four immaculate twine-tied stacks of crisp cream rag-paper handbills flush against threshold */}
    <HandbillStack x={425} y={685} s={0.92} sheets={7} label="BUNDLE I" />
    <HandbillStack x={775} y={685} s={1.0} sheets={8} label="BUNDLE II" />
    <HandbillStack x={1145} y={685} s={1.0} sheets={8} label="BUNDLE III" />
    <HandbillStack x={1495} y={685} s={0.92} sheets={7} label="BUNDLE IV" />
    {/* Foreground close-up handbill sheet resting in lantern light */}
    <g transform="translate(960 875)">
      <rect x={-430} y={-92} width={860} height={158} rx={6} fill="url(#ragPaper)" stroke="#4c3e2a" strokeWidth={6} />
      <rect x={-412} y={-76} width={824} height={126} fill="none" stroke="#1c1915" strokeWidth={3.5} />
      <text x={0} y={-34} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2.2} fill="#181512">GRAND WRENFORD WINTER FAIR</text>
      <text x={0} y={4} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={1.4} fill="#362f26">GABLE STREET • CIDER STALLS &amp; WINTER LANTERN BOOTHS</text>
      <text x={0} y={38} textAnchor="middle" fontFamily="Georgia,serif" fontStyle="italic" fontSize={22} letterSpacing={1.2} fill="#8c2b22">JANUARY — SECOND YEAR OF 1911 (A YEAR NEVER HELD)</text>
    </g>
    <Lantern x={235} y={865} s={1.08} frame={frame} />
    <Lantern x={1685} y={865} s={1.08} frame={frame} />
  </Base>
);

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.36}>
    {/* Bookkeeper's counter alcove */}
    <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={80} y1={115 + i * 52} x2={1840} y2={115 + i * 52} stroke="#231a13" strokeWidth={4} opacity={0.7} />
    ))}
    <rect x={120} y={625} width={1680} height={335} fill="url(#shopFloor)" stroke="#120b07" strokeWidth={8} />
    {/* Wooden invoice pigeonhole box & dry brass inkstand */}
    <g transform="translate(345 225) rotate(-5)">
      <rect x={-135} y={-64} width={270} height={128} rx={8} fill="url(#mahoganyWood)" stroke="#110b06" strokeWidth={6} />
      <line x1={-135} y1={-14} x2={135} y2={-14} stroke="#0d0804" strokeWidth={5} />
      <rect x={-22} y={-24} width={44} height={26} rx={3} fill="url(#brassMetal)" stroke="#1d1409" strokeWidth={3} />
    </g>
    {/* Open cloth-bound Mercer Print Shop Job Ledger */}
    <g transform="translate(740 505) rotate(-2)">
      <rect x={-468} y={-255} width={936} height={510} rx={12} fill="#2c2420" stroke="#120f0c" strokeWidth={8} />
      <rect x={-444} y={-235} width={440} height={470} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-235} width={440} height={470} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-235} x2={0} y2={235} stroke="#6e5e44" strokeWidth={7} />
      {/* Linen bookmark ribbon */}
      <polygon points="-14,-235 12,-235 12,185 -1,164 -14,185" fill="#9c2f24" opacity={0.85} />
      <text x={-222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={1.4} fill="#33261a">MERCER JOB LEDGER</text>
      <text x={222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19.5} letterSpacing={1.2} fill="#46566e">1911 PRINTING CHARTER</text>
      {["JAN 1971 - TAX NOTICES PAID", "JAN 1972 - SEED LIST PAID", "JAN 1973 - WARRANTS PAID", "JAN 1911 - JOB ORDER 84", "CLERK RELEASE: BLANK"].map((l, i) => (
        <g key={i}>
          <line x1={-412} y1={-120 + i * 65} x2={-36} y2={-120 + i * 65} stroke="#b3a37f" strokeWidth={2} />
          <text x={-404} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={19.5} fill={i >= 3 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["FAIR COMMITTEE: PAID", "RUN: 500 RAG HANDBILLS", "STATUS: LEGALLY OPEN", "CHARTER: UNRETIRED (1911)", "RELEASE: ________________"].map((l, i) => (
        <g key={i}>
          <line x1={36} y1={-120 + i * 65} x2={412} y2={-120 + i * 65} stroke="#b3a894" strokeWidth={2} />
          <text x={44} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={19.5} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Rowan County Gable Street Village Plat Map on right */}
    <g transform="translate(1485 520) rotate(6)">
      <rect x={-195} y={-150} width={390} height={300} rx={8} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-100} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={1.4} fill="#33261a">ROWAN CO. VILLAGE PLAT</text>
      <path d="M-150,48 Q-65,-38 15,-10 Q95,22 155,-26" fill="none" stroke="#475569" strokeWidth={4} strokeDasharray="8 6" />
      <path d="M-145,84 Q-20,30 145,76" fill="none" stroke="#64748b" strokeWidth={3} />
      <rect x={-12} y={-24} width={36} height={28} fill="none" stroke="#a33327" strokeWidth={4} strokeDasharray="5 3" />
      <text x={8} y={36} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} fill="#8c2b22">GABLE ST • ORDER 84</text>
    </g>
    <Lantern x={275} y={830} s={1.08} frame={frame} />
  </Base>
);

const RulesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 4.1);
  return (
    <Base frame={frame} dur={dur} kind="rules" fogOp={0.34}>
      {/* Ruth Mercer's warm hearth-lit table surface */}
      <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
      <rect x={110} y={130} width={1700} height={830} fill="url(#shopFloor)" stroke="#110a06" strokeWidth={8} />
      <ellipse cx={960} cy={490} rx={680} ry={340} fill="url(#amberGlow)" opacity={0.34 * glow} />
      {/* Left: Edmund Mercer's yellowed press-room margin notes */}
      <g transform="translate(520 515) rotate(-4)">
        <rect x={-295} y={-270} width={590} height={540} rx={10} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={6} />
        <text x={0} y={-206} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.5} fill="#33261a">MARGIN NOTES — E. MERCER</text>
        <line x1={-255} y1={-178} x2={255} y2={-178} stroke="#8a7a5c" strokeWidth={3} />
        {[
          "Jan 1974 — Bolted Gable St shop for good.",
          "1911 Charter & Order 84 still sit open.",
          "Spoken words call the fair an audience.",
          "Setting your name binds you to the chase.",
          "Ash tells the press the batch spoiled.",
          "Dry iron prints until the charter closes.",
        ].map((line, i) => (
          <g key={i}>
            <line x1={-255} y1={-108 + i * 62} x2={255} y2={-108 + i * 62} stroke="#b3a37f" strokeWidth={2} />
            <text x={-248} y={-120 + i * 62} fontFamily="Georgia,serif" fontSize={19} fill={i >= 4 ? "#8c2b22" : "#3a352c"}>{line}</text>
          </g>
        ))}
      </g>
      {/* Right: Yellowed Three Print Shop Rules card weighted by brass composing rule */}
      <g transform="translate(1285 505) rotate(2.5)">
        <rect x={-370} y={-265} width={740} height={530} rx={10} fill="url(#paper)" stroke="#4f402a" strokeWidth={6} />
        <text x={0} y={-188} textAnchor="middle" fontFamily="Georgia,serif" fontSize={33} letterSpacing={2} fill="#33261a">THREE PRINT SHOP RULES</text>
        <line x1={-325} y1={-156} x2={325} y2={-156} stroke="#8a7a5c" strokeWidth={3} />
        <text x={-322} y={-82} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">1. Never read a wet sheet aloud</text>
        <text x={-322} y={-2} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">2. Never set your own name in type</text>
        <text x={-322} y={78} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">3. Never burn a proof</text>
        <g transform="rotate(-5 0 175)">
          <rect x={-295} y={132} width={590} height={82} fill="none" stroke="#a33327" strokeWidth={7} />
          <text x={0} y={184} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={1.5} fill="#a33327">NEVER READ IT ALOUD</text>
        </g>
        {/* Brass printer's composing rule resting across top-right corner */}
        <g transform="translate(225 -212) rotate(22)">
          <rect x={-110} y={-12} width={220} height={24} rx={3} fill="url(#brassMetal)" stroke="#241807" strokeWidth={3.5} />
          {Array.from({ length: 11 }).map((_, j) => (
            <line key={j} x1={-95 + j * 18} y1={-12} x2={-95 + j * 18} y2={j % 2 === 0 ? 2 : -4} stroke="#241807" strokeWidth={2} />
          ))}
        </g>
      </g>
      <Lantern x={245} y={855} s={1.12} frame={frame} />
    </Base>
  );
};

const PrintingScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.9);
  // Crisp rag sheets rising through empty air onto the delivery board in steady letterpress tempo
  const lift1 = ((frame * 1.4) % 90) / 90;
  const lift2 = (((frame * 1.4) + 45) % 90) / 90;
  const rnd = mulberry32(4308);
  const motes = Array.from({ length: 24 }, () => ({
    x: 420 + rnd() * 1080,
    y: 240 + rnd() * 480,
    ph: rnd() * 6.28,
    r: 2 + rnd() * 3,
  }));
  return (
    <Base frame={frame} dur={dur} kind="printing" fogOp={0.42}>
      <rect x={70} y={40} width={1780} height={970} fill="#120f0c" stroke="#090604" strokeWidth={10} />
      {/* Press room ceiling and walls flushed bright furnace amber at midnight */}
      <ellipse cx={960} cy={350} rx={790} ry={350} fill="url(#amberGlow)" opacity={0.56 * glow} />
      {[-520, -180, 180, 520].map((rx, i) => (
        <line key={i} x1={960 + rx} y1={45} x2={960 + rx * 0.65} y2={380} stroke="#2e1d11" strokeWidth={22} opacity={0.85} />
      ))}
      <polygon points="70,990 1850,990 1540,570 380,570" fill="url(#shopFloor)" stroke="#0e0905" strokeWidth={7} />
      {/* Motionless rusted flatbed press running through an unseen midnight print run */}
      <FlatbedPress x={885} y={645} s={1.12} running frame={frame} />
      {/* Phantom freshly printed cotton-rag sheets floating from unseen cylinder onto delivery rack */}
      {[lift1, lift2].map((t, idx) => {
        const sx = 890 + t * 440;
        const sy = 490 - Math.sin(t * Math.PI) * 185 + t * 55;
        const rot = -18 + t * 34;
        const inkOp = clamp01((t - 0.18) / 0.45);
        return (
          <g key={idx} transform={`translate(${sx} ${sy}) rotate(${rot})`} opacity={0.94 * (1 - Math.pow(t, 4) * 0.5)}>
            <rect x={-96} y={-62} width={192} height={124} rx={3} fill="url(#ragPaper)" stroke="#4c3e2a" strokeWidth={3.5} />
            <g opacity={inkOp}>
              <rect x={-82} y={-50} width={164} height={100} fill="none" stroke="#181512" strokeWidth={2.5} />
              <text x={0} y={-14} textAnchor="middle" fontFamily="Georgia,serif" fontSize={13} letterSpacing={1} fill="#181512">WRENFORD FAIR</text>
              <line x1={-62} y1={6} x2={62} y2={6} stroke="#2a241e" strokeWidth={2.5} />
              <text x={0} y={32} textAnchor="middle" fontFamily="Georgia,serif" fontSize={11} fill="#8c2b22">SECOND YEAR 1911</text>
            </g>
          </g>
        );
      })}
      {/* Growing neat delivery stack on right */}
      <HandbillStack x={1470} y={735} s={0.95} sheets={9} />
      {/* Shimmering golden paper-dust motes drifting in the amber air */}
      {motes.map((m, i) => (
        <circle key={i} cx={m.x + Math.sin(frame * 0.03 + m.ph) * 24} cy={m.y + Math.cos(frame * 0.025 + m.ph) * 18} r={m.r} fill="#ffe29c" opacity={0.55 * glow} />
      ))}
      {/* Frosted glass thaw-strip border framing the midnight gaze */}
      <path d="M70,40 L310,40 Q180,145 70,255 Z" fill="#d9e8f5" opacity={0.28} />
      <path d="M1850,40 L1610,40 Q1740,145 1850,255 Z" fill="#d9e8f5" opacity={0.28} />
      <Lantern x={215} y={875} s={1.08} frame={frame} />
      <Lantern x={1705} y={875} s={1.08} frame={frame} />
    </Base>
  );
};

const RhythmScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.3);
  const pulseRing = (frame % 45) / 45;
  const pulseRing2 = ((frame + 15) % 45) / 45;
  const slipOut = 14 + Math.sin(frame * 0.05) * 12;
  return (
    <Base frame={frame} dur={dur} kind="rhythm" fogOp={0.4}>
      {/* Exterior weathered brick storefront wall */}
      <rect x={70} y={40} width={1780} height={970} fill="url(#shopBrick)" stroke="#0e131a" strokeWidth={10} />
      {Array.from({ length: 18 }).map((_, i) => (
        <line key={i} x1={76} y1={95 + i * 48} x2={1844} y2={95 + i * 48} stroke="#1a202b" strokeWidth={3} opacity={0.62} />
      ))}
      {/* Left-center: Frosted oak storefront door glowing amber + brass mail slot pushing out damp handbill */}
      <g transform="translate(580 465)">
        <ellipse cx={0} cy={-40} rx={420} ry={340} fill="url(#amberGlow)" opacity={0.6 * glow} />
        <rect x={-230} y={-340} width={460} height={680} rx={6} fill="url(#mahoganyWood)" stroke="#0c0805" strokeWidth={9} />
        {/* Upper frosted glass door pane glowing amber */}
        <rect x={-182} y={-292} width={364} height={295} rx={4} fill="url(#amberPane)" stroke="#1b120b" strokeWidth={7} opacity={0.92 * glow} />
        <line x1={0} y1={-292} x2={0} y2={3} stroke="#1b120b" strokeWidth={6} />
        <line x1={-182} y1={-145} x2={182} y2={-145} stroke="#1b120b" strokeWidth={6} />
        {/* Three-beat letterpress cadence rings */}
        <ellipse cx={0} cy={-140} rx={105 + pulseRing * 210} ry={85 + pulseRing * 165} fill="none" stroke="#ffe7b0" strokeWidth={4} opacity={(1 - pulseRing) * 0.65} />
        <ellipse cx={0} cy={-140} rx={105 + pulseRing2 * 210} ry={85 + pulseRing2 * 165} fill="none" stroke="#ffb84d" strokeWidth={3} opacity={(1 - pulseRing2) * 0.48} />
        {/* Gleaming brass mail slot with fresh damp handbill corner peeking out */}
        <g transform="translate(0 120)">
          <rect x={-125} y={-28} width={250} height={56} rx={6} fill="url(#brassMetal)" stroke="#241807" strokeWidth={5} />
          <rect x={-100} y={-9} width={200} height={18} rx={3} fill="#140e09" />
          <g transform={`translate(0 ${slipOut})`}>
            <polygon points="-86,0 86,0 94,76 -94,76" fill="url(#ragPaper)" stroke="#4c3e2a" strokeWidth={3.5} />
            <text x={0} y={32} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} letterSpacing={1} fill="#181512">WRENFORD WINTER FAIR</text>
            <text x={0} y={56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={12} fill="#8c2b22">SECOND YEAR OF 1911</text>
          </g>
        </g>
        <text x={0} y={295} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={3.4} fill="#ffd996" opacity={0.88 * glow}>FEED • IMPRESSION • DRAW</text>
      </g>
      {/* Right-center: County clipboard with embossed Rowan County Heritage Reclassification & Charter Retirement Notice */}
      <g transform="translate(1355 475)">
        <rect x={-315} y={-290} width={630} height={580} rx={14} fill="url(#mahoganyWood)" stroke="#0d0805" strokeWidth={9} />
        <rect x={-96} y={-312} width={192} height={46} rx={8} fill="url(#brassMetal)" stroke="#241807" strokeWidth={5} />
        <g transform="translate(0 16)">
          <rect x={-275} y={-240} width={550} height={480} rx={6} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
          <text x={0} y={-186} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.2} fill="#2b2116">CHARTER RETIREMENT NOTICE</text>
          <line x1={-242} y1={-162} x2={242} y2={-162} stroke="#8a7a5c" strokeWidth={3} />
          <text x={-232} y={-112} fontFamily="Georgia,serif" fontSize={20} fill="#2d334c">SITE: MERCER PRINT SHOP</text>
          <text x={-232} y={-62} fontFamily="Georgia,serif" fontSize={20} fill="#2d334c">1911 CHARTER: RETIRED</text>
          <text x={-232} y={-12} fontFamily="Georgia,serif" fontSize={19.5} fill="#2d334c">JOB ORDER 84: CANCELLED</text>
          <text x={-232} y={38} fontFamily="Georgia,serif" fontSize={20} fill="#2f6630">CLASS: HISTORIC LANDMARK</text>
          <text x={-232} y={84} fontFamily="Georgia,serif" fontSize={18.5} fill="#2f6630">ZERO HANDBILLS DUE • CLOSED</text>
          <g transform="rotate(-5 -15 162)">
            <rect x={-215} y={126} width={400} height={68} fill="none" stroke="#2f6630" strokeWidth={6} />
            <text x={-15} y={170} textAnchor="middle" fontFamily="Georgia,serif" fontSize={28} letterSpacing={1.8} fill="#2f6630">CHARTER RETIRED</text>
          </g>
        </g>
      </g>
      {/* Snowy timber porch rail foreground with Arthur's leather satchel & brass county embosser */}
      <rect x={70} y={845} width={1780} height={165} fill="url(#shopFloor)" stroke="#120b07" strokeWidth={8} />
      <g transform="translate(1585 825) rotate(-4)">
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
    {/* Calm snow-blanketed Gable Street at pale pewter dawn */}
    <path d="M-220,835 Q540,795 1120,840 Q1580,875 2120,820 L2120,1140 L-220,1140 Z" fill="#8b9db0" opacity={0.88} />
    {/* Quiet unlit, dark Mercer Print Shop at dawn with preservation seal on door */}
    <PrintShopBuilding x={475} y={655} s={0.62} frame={frame} lit={false} sealed />
    {/* Dawn inspection inset showing cold rusted press & bare swept threshold */}
    <g transform="translate(970 775) rotate(-3)">
      <rect x={-184} y={-112} width={368} height={224} rx={10} fill="#1b2430" stroke="#475569" strokeWidth={6} />
      <g transform="translate(-72 22) scale(0.24)">
        <FlatbedPress x={0} y={0} s={1} running={false} frame={frame} />
      </g>
      <g transform="translate(74 28)">
        <rect x={-68} y={-24} width={136} height={46} rx={4} fill="url(#mahoganyWood)" stroke="#110b06" strokeWidth={4} />
        <ellipse cx={0} cy={-16} rx={58} ry={12} fill="#dce8f4" opacity={0.88} />
      </g>
      <text x={0} y={-64} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16.5} letterSpacing={1.1} fill="#cbd5e1">COLD PRESS &amp; BARE THRESHOLD</text>
      <text x={0} y={90} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} letterSpacing={1.1} fill="#94a3b8">ZERO HANDBILLS AT DAWN</text>
      <g transform="translate(148 -88)">
        <circle cx={0} cy={0} r={34} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5d7b0" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Rowan County Charter Retirement Certificate */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="ROWAN COUNTY REGISTER"
      lines={["MERCER PRINT SHOP — GABLE ST", "RECLASSIFIED: HISTORIC LANDMARK", "1911 PRINTING CHARTER RETIRED"]}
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
      case "printshop": return <PrintShopScene frame={frame} dur={dur} />;
      case "press": return <PressScene frame={frame} dur={dur} />;
      case "typecase": return <TypeCaseScene frame={frame} dur={dur} />;
      case "handbills": return <HandbillsScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "rules": return <RulesScene frame={frame} dur={dur} />;
      case "printing": return <PrintingScene frame={frame} dur={dur} />;
      case "rhythm": return <RhythmScene frame={frame} dur={dur} />;
      case "charter": return <CharterScene frame={frame} dur={dur} />;
      default: return <PrintShopScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-printshop.webp")} style={{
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
