import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep46 — The Winter Ropewalk on Splice Lane Where the Strands Twist Without Hands.
// Night File 2.5D layered parallax fog/forest + shuttered winter ropewalk in Calder County.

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
// Distinct slow drift/zoom direction per beat for 2.5D layered parallax
const CAMS: Record<string, [number, number, number, number, number, number]> = {
  casewall: [-18, 16, 6, -6, 1.0, 1.045],
  ropewalk: [-28, 24, 12, -12, 1.01, 1.1],
  hooks: [24, -22, -10, 12, 1.01, 1.095],
  hempbales: [-22, 24, -12, 10, 1.02, 1.105],
  coils: [22, -20, 10, -10, 1.01, 1.095],
  ledger: [-18, 18, -8, 10, 1.01, 1.085],
  rules: [18, -18, 12, -10, 1.01, 1.09],
  twisting: [-26, 26, 16, -16, 1.02, 1.115],
  windowlight: [20, -22, -14, 14, 1.02, 1.105],
  contract: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.ropewalk;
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
      <stop offset="0%" stopColor="#26303b" /><stop offset="50%" stopColor="#3a4554" /><stop offset="100%" stopColor="#1a222b" />
    </linearGradient>
    <linearGradient id="shedTimber" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#362619" /><stop offset="50%" stopColor="#5c422a" /><stop offset="100%" stopColor="#23180f" />
    </linearGradient>
    <linearGradient id="shedFloor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#443324" /><stop offset="52%" stopColor="#2a1f16" /><stop offset="100%" stopColor="#150f0a" />
    </linearGradient>
    <linearGradient id="rottedHemp" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#42362a" /><stop offset="52%" stopColor="#292119" /><stop offset="100%" stopColor="#17120d" />
    </linearGradient>
    <linearGradient id="hempGold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f0d599" /><stop offset="55%" stopColor="#cfa862" /><stop offset="100%" stopColor="#8c6932" />
    </linearGradient>
    <linearGradient id="frostRime" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f2f8ff" /><stop offset="55%" stopColor="#cfe0f2" /><stop offset="100%" stopColor="#8fa8c4" />
    </linearGradient>
    <linearGradient id="granitePier" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#454f5c" /><stop offset="50%" stopColor="#2e3742" /><stop offset="100%" stopColor="#1a212b" />
    </linearGradient>
    <linearGradient id="amberSlit" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffe1a8" stopOpacity="0.96" /><stop offset="55%" stopColor="#ffb84d" stopOpacity="0.86" /><stop offset="100%" stopColor="#9c5c20" stopOpacity="0.86" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f0cb75" /><stop offset="48%" stopColor="#c4933b" /><stop offset="100%" stopColor="#6e4d18" />
    </linearGradient>
    <linearGradient id="copperMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#df9166" /><stop offset="50%" stopColor="#a85c38" /><stop offset="100%" stopColor="#592e1b" />
    </linearGradient>
    <linearGradient id="ironMetal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1b212a" /><stop offset="48%" stopColor="#445060" /><stop offset="100%" stopColor="#141920" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 46, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(146);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 246 }) => {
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
  const rnd = mulberry32(202746);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={76} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={131} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep46 Splice Lane Winter Ropewalk Components ----------

const IronWhirlHook: React.FC<{ x: number; y: number; s?: number; frame: number; spinning?: boolean; frosted?: boolean; freshFiber?: boolean }> =
  ({ x, y, s = 1, frame, spinning = false, frosted = true, freshFiber = false }) => {
    const spinAng = spinning ? (frame * 14) % 360 : 0;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Heavy iron spindle collar mounted through oak jack-beam */}
        <circle cx={0} cy={0} r={24} fill="url(#ironMetal)" stroke="#090c11" strokeWidth={5} />
        <g transform={`rotate(${spinAng})`}>
          <circle cx={0} cy={0} r={14} fill="#364150" stroke="#0d1218" strokeWidth={3} />
          {/* Curved iron whirl hook */}
          <path d="M0,-6 L0,28 C0,48 26,48 26,28 C26,16 14,12 10,20" fill="none" stroke="url(#ironMetal)" strokeWidth={11} strokeLinecap="round" />
          <path d="M0,-6 L0,28 C0,48 26,48 26,28 C26,16 14,12 10,20" fill="none" stroke="#6f7d8f" strokeWidth={3} strokeLinecap="round" opacity={0.65} />
          {frosted && !spinning && (
            <path d="M-8,8 Q6,26 24,22 Q16,42 -4,38 Z" fill="url(#frostRime)" opacity={0.78} />
          )}
        </g>
        {/* Fresh golden hemp fiber clamped in the iron hook eye */}
        {freshFiber && (
          <g>
            <path d="M4,34 Q18,52 10,74 Q2,92 16,112" fill="none" stroke="url(#hempGold)" strokeWidth={8} strokeLinecap="round" />
            <path d="M12,34 Q0,54 14,74 Q22,92 8,112" fill="none" stroke="#f5dfa8" strokeWidth={4} strokeLinecap="round" />
            <circle cx={10} cy={36} r={7} fill="#e6c37a" stroke="#5e4318" strokeWidth={2} />
          </g>
        )}
      </g>
    );
  };

const JackFrame: React.FC<{ x: number; y: number; s?: number; frame: number; spinning?: boolean; freshFiber?: boolean }> =
  ({ x, y, s = 1, frame, spinning = false, freshFiber = false }) => {
    const wheelAng = spinning ? (frame * 7) % 360 : 0;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Heavy weathered oak A-frame posts & crossbeam */}
        <rect x={-185} y={-145} width={38} height={315} rx={4} fill="url(#shedTimber)" stroke="#110a06" strokeWidth={6} />
        <rect x={147} y={-145} width={38} height={315} rx={4} fill="url(#shedTimber)" stroke="#110a06" strokeWidth={6} />
        <rect x={-210} y={-110} width={420} height={54} rx={5} fill="url(#shedTimber)" stroke="#110a06" strokeWidth={6} />
        <rect x={-205} y={135} width={410} height={38} rx={4} fill="#3a2819" stroke="#110a06" strokeWidth={6} />
        {/* Large wooden hand-drive wheel mounted above jack beam */}
        <g transform={`translate(0 -168) rotate(${wheelAng})`}>
          <circle cx={0} cy={0} r={96} fill="none" stroke="#4f3723" strokeWidth={18} />
          <circle cx={0} cy={0} r={96} fill="none" stroke="#170f08" strokeWidth={5} />
          {[0, 45, 90, 135].map((a, idx) => (
            <line key={idx} x1={-88} y1={0} x2={88} y2={0} stroke="#3c2919" strokeWidth={9} transform={`rotate(${a})`} />
          ))}
          <circle cx={0} cy={0} r={22} fill="url(#ironMetal)" stroke="#0c1015" strokeWidth={5} />
        </g>
        {/* Frost glaze along top beam when motionless */}
        {!spinning && (
          <path d="M-204,-110 Q-80,-122 0,-114 Q100,-124 204,-110 L204,-96 L-204,-96 Z" fill="url(#frostRime)" opacity={0.72} />
        )}
        {/* Three wrought-iron whirl hooks along the crossbeam */}
        <IronWhirlHook x={-105} y={-82} s={1.0} frame={frame} spinning={spinning} frosted={!spinning} freshFiber={false} />
        <IronWhirlHook x={0} y={-82} s={1.08} frame={frame} spinning={spinning} frosted={!spinning} freshFiber={freshFiber} />
        <IronWhirlHook x={105} y={-82} s={1.0} frame={frame} spinning={spinning} frosted={!spinning} freshFiber={false} />
      </g>
    );
  };

const HempBaleStack: React.FC<{ x: number; y: number; s?: number; rising?: boolean; frame?: number }> =
  ({ x, y, s = 1, rising = false, frame = 0 }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Timber dunnage skids */}
      <rect x={-190} y={110} width={380} height={22} rx={3} fill="#362415" stroke="#100a06" strokeWidth={5} />
      {/* Bottom row: slumped dark rotted hemp bales */}
      {[-94, 96].map((bx, i) => (
        <g key={i} transform={`translate(${bx} 52)`}>
          <path d="M-88,-50 Q0,-60 86,-46 L94,54 Q0,62 -92,52 Z" fill="url(#rottedHemp)" stroke="#120d09" strokeWidth={6} />
          {/* Damp rot texture strokes */}
          <line x1={-66} y1={-16} x2={68} y2={-12} stroke="#1a140e" strokeWidth={4} opacity={0.8} />
          <line x1={-72} y1={18} x2={74} y2={22} stroke="#1a140e" strokeWidth={4} opacity={0.8} />
          {/* Loose rusted iron binding wires */}
          <path d="M-42,-54 Q-48,4 -40,56" fill="none" stroke="#6e3c25" strokeWidth={4.5} />
          <path d="M38,-50 Q46,4 36,56" fill="none" stroke="#6e3c25" strokeWidth={4.5} />
          <path d="M38,-22 Q68,-10 78,12" fill="none" stroke="#7d472c" strokeWidth={3} strokeDasharray="6 4" />
        </g>
      ))}
      {/* Top slumped rotted bale */}
      <g transform="translate(-8 -52) rotate(-3)">
        <path d="M-112,-48 Q-10,-62 110,-44 L118,52 Q0,60 -116,48 Z" fill="url(#rottedHemp)" stroke="#120d09" strokeWidth={6} />
        <path d="M-54,-52 Q-60,0 -52,52" fill="none" stroke="#6e3c25" strokeWidth={4.5} />
        <path d="M48,-48 Q54,0 44,54" fill="none" stroke="#6e3c25" strokeWidth={4.5} />
        {/* White frost dusting along sagging upper crust */}
        <path d="M-104,-46 Q0,-66 102,-42 Q35,-36 -104,-46 Z" fill="url(#frostRime)" opacity={0.76} />
      </g>
      {/* Rising pale golden hemp fibers pulling free during midnight twist */}
      {rising && [-60, 0, 58].map((rx, idx) => {
        const wave = Math.sin(frame * 0.14 + idx * 1.9) * 16;
        return (
          <path
            key={idx}
            d={`M${rx},-94 Q${rx + wave},-170 ${rx * 0.4 + 140},-245`}
            fill="none"
            stroke="url(#hempGold)"
            strokeWidth={6}
            strokeLinecap="round"
            opacity={0.9}
          />
        );
      })}
    </g>
  );

const CoiledHawser: React.FC<{ x: number; y: number; s?: number; tagTop?: string; tagBot?: string }> =
  ({ x, y, s = 1, tagTop = "WRENFORD FERRY", tagBot = "ORDER 47" }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Concentric coiled layers of thick three-strand golden hemp hawser */}
      {[108, 86, 64, 42].map((rx, i) => (
        <g key={i}>
          <ellipse cx={0} cy={0} rx={rx} ry={rx * 0.44} fill="none" stroke="#5e431a" strokeWidth={22} />
          <ellipse cx={0} cy={-2} rx={rx} ry={rx * 0.44} fill="none" stroke="url(#hempGold)" strokeWidth={16} />
          <ellipse cx={0} cy={-3} rx={rx} ry={rx * 0.44} fill="none" stroke="#f7e3b2" strokeWidth={4} strokeDasharray="10 12" opacity={0.85} />
        </g>
      ))}
      {/* Tucked rope tail & splice binding */}
      <path d="M72,22 Q112,38 134,26" fill="none" stroke="url(#hempGold)" strokeWidth={15} strokeLinecap="round" />
      <path d="M72,22 Q112,38 134,26" fill="none" stroke="#5e431a" strokeWidth={4} strokeDasharray="6 8" />
      {/* Wired stiff parchment shipping tag */}
      <g transform="translate(88 -42) rotate(12)">
        <line x1={-34} y1={24} x2={-14} y2={6} stroke="#788494" strokeWidth={2.5} />
        <rect x={-18} y={-28} width={156} height={58} rx={5} fill="url(#parchment)" stroke="#5c4930" strokeWidth={3.5} />
        <circle cx={-6} cy={0} r={5} fill="#4d3d28" />
        <text x={66} y={-4} textAnchor="middle" fontFamily="Georgia,serif" fontSize={12.5} letterSpacing={0.8} fill="#261c12">{tagTop}</text>
        <text x={66} y={16} textAnchor="middle" fontFamily="Georgia,serif" fontSize={12} letterSpacing={1.1} fill="#8c2b22">{tagBot}</text>
      </g>
    </g>
  );

const RopewalkBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; sealed?: boolean; waveSpeed?: number }> =
  ({ x, y, s, frame, lit = true, sealed = false, waveSpeed = 0.055 }) => {
    const glow = pulse(frame, 1.8) * flicker(frame, 0.7);
    const numWins = 8;
    // Traveling amber wave position along the long row of side windows (0..numWins-1)
    const wavePos = ((Math.sin(frame * waveSpeed) + 1) / 2) * (numWins - 1);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Stone piers along the entire length of the low ropewalk */}
        {[-495, -340, -185, -30, 125, 280, 435].map((px, i) => (
          <rect key={i} x={px} y={128} width={44} height={64} fill="url(#granitePier)" stroke="#0d131b" strokeWidth={5} />
        ))}
        {/* Long low timber twisting shed extending right */}
        <rect x={-260} y={-52} width={775} height={182} fill="url(#shedWallNight)" stroke="#0f141c" strokeWidth={7} />
        {/* Vertical weathered batten lines */}
        {Array.from({ length: 20 }).map((_, i) => (
          <line key={i} x1={-230 + i * 38} y1={-48} x2={-230 + i * 38} y2={126} stroke="#1a2029" strokeWidth={3} opacity={0.78} />
        ))}
        {/* Sagging snow-heavy low twisting shed roof */}
        <path d="M-282,-48 Q125,-12 542,-48 L528,-130 Q125,-86 -268,-130 Z" fill="#18202b" stroke="#0c1016" strokeWidth={7} />
        <path d="M-292,-56 Q125,-20 550,-56 L534,-142 Q125,-98 -276,-142 Z" fill="#d3e1ef" opacity={0.95} />
        {/* Long unbroken row of small frosted side windows with running amber light wave */}
        {Array.from({ length: numWins }).map((_, wIdx) => {
          const wx = -195 + wIdx * 88;
          const dist = Math.abs(wIdx - wavePos);
          const winLit = lit ? Math.max(0.24, Math.exp(-dist * dist * 0.55)) * glow : 0;
          return (
            <g key={wIdx} transform={`translate(${wx} 26)`}>
              {lit && <ellipse cx={0} cy={0} rx={72} ry={58} fill="url(#amberGlow)" opacity={0.72 * winLit} />}
              <rect x={-28} y={-26} width={56} height={52} rx={3} fill={lit ? "url(#amberSlit)" : "#10161f"} opacity={lit ? Math.min(1, 0.35 + 0.65 * winLit) : 0.94} stroke="#0d1117" strokeWidth={5} />
              <line x1={0} y1={-26} x2={0} y2={26} stroke="#151b24" strokeWidth={3.5} />
              <line x1={-28} y1={0} x2={28} y2={0} stroke="#151b24" strokeWidth={3.5} />
              {/* Warm amber bar cast onto snow below */}
              {lit && <polygon points="-24,104 24,104 42,168 -42,168" fill="#ffb84d" opacity={0.22 * winLit} />}
            </g>
          );
        })}
        {/* Taller head-house gable on left end */}
        <g transform="translate(-390 0)">
          <rect x={-135} y={-155} width={270} height={286} fill="url(#shedWallNight)" stroke="#10151c" strokeWidth={8} />
          {Array.from({ length: 7 }).map((_, i) => (
            <line key={i} x1={-105 + i * 35} y1={-150} x2={-105 + i * 35} y2={126} stroke="#1a2029" strokeWidth={3.5} opacity={0.78} />
          ))}
          <polygon points="-165,-150 0,-292 165,-150" fill="#18202b" stroke="#0c1016" strokeWidth={8} />
          <polygon points="-174,-154 0,-308 174,-154 148,-136 0,-272 -148,-136" fill="#d3e1ef" opacity={0.95} />
          {/* Cut power wire hanging dead at left eave */}
          <g transform="translate(-142 -132)">
            <rect x={-14} y={-8} width={20} height={15} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={3} />
            <path d="M-12,4 C-36,18 -42,48 -24,64 C-8,76 -32,96 -16,116" fill="none" stroke="#171d26" strokeWidth={4.5} strokeLinecap="round" />
          </g>
          {/* Head-house loft window */}
          <g transform="translate(0 -188)">
            {lit && <ellipse cx={0} cy={0} rx={68} ry={58} fill="url(#amberGlow)" opacity={0.58 * glow} />}
            <rect x={-26} y={-24} width={52} height={48} rx={3} fill={lit ? "url(#amberSlit)" : "#10161f"} stroke="#0d1117" strokeWidth={5} />
            <line x1={0} y1={-24} x2={0} y2={24} stroke="#161d26" strokeWidth={3.5} />
          </g>
          {/* Faded painted timber sign */}
          <rect x={-124} y={-126} width={248} height={36} fill="#212832" stroke="#0f141b" strokeWidth={3.5} />
          <text x={0} y={-102} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16.5} letterSpacing={1.8} fill="#d2d8de" opacity={0.9}>SPLICE LANE ROPEWALK</text>
          {/* Heavy plank head-house door + bolted exterior cast-iron county inspection box */}
          <g transform="translate(-14 34)">
            <rect x={-48} y={-72} width={96} height={166} fill="url(#shedTimber)" stroke="#120c08" strokeWidth={7} />
            <line x1={-40} y1={-60} x2={40} y2={84} stroke="#1c120a" strokeWidth={5} />
            <line x1={40} y1={-60} x2={-40} y2={84} stroke="#1c120a" strokeWidth={5} />
            <rect x={-38} y={6} width={20} height={22} rx={4} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={3} />
            <g transform="translate(72 -14)">
              <rect x={-18} y={-24} width={36} height={48} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
              <rect x={-11} y={-16} width={22} height={32} fill={sealed ? "#e8dfc8" : "#2b3847"} />
              {sealed && <circle cx={0} cy={6} r={6} fill="#2f6630" />}
            </g>
          </g>
        </g>
        {/* Snow banks resting against piers */}
        <ellipse cx={-380} cy={186} rx={145} ry={22} fill="#cfe0f0" opacity={0.82} />
        <ellipse cx={165} cy={188} rx={295} ry={24} fill="#cfe0f0" opacity={0.78} />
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

// ---------- 10 Distinct Ep46 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "ROPEWALK", fs: 22, ls: 1.4 },
    { x: 775, y: 308, r: 2, label: "HOOKS", fs: 24, ls: 2.0 },
    { x: 1145, y: 335, r: -2, label: "LEDGER", fs: 24, ls: 1.8 },
    { x: 1515, y: 308, r: 2.5, label: "COILS", fs: 24, ls: 2.0 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={44} letterSpacing={3.2} fill="#e8dfc8">CASE FILE - STRANDS TWIST ALONE</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g transform="translate(0 38) scale(0.22)">
                <RopewalkBuilding x={0} y={0} s={1} frame={frame} lit={!closing} sealed={closing} />
              </g>
            )}
            {i === 1 && (
              <g>
                <ellipse cx={0} cy={-8} rx={110} ry={95} fill="url(#amberGlow)" opacity={closing ? 0.14 : 0.44} />
                <JackFrame x={0} y={32} s={0.44} frame={frame} spinning={!closing} freshFiber={!closing} />
              </g>
            )}
            {i === 2 && (
              <g transform="translate(0 4) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="SPLICE LANE LEDGER" lines={["1898 FERRY-ROPE ORDER", "ORDER 47 UNFILLED", "WINTER BOND OPEN"]} stamp="NEVER HOLD" />
              </g>
            )}
            {i === 3 && (
              <g>
                <ellipse cx={0} cy={-4} rx={112} ry={82} fill="url(#amberGlow)" opacity={closing ? 0.12 : 0.36 * pulse(frame, 1.5)} />
                <CoiledHawser x={-18} y={34} s={0.76} tagTop={closing ? "BARE BENCH" : "WRENFORD"} tagBot={closing ? "RETIRED" : "ORDER 47"} />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={c.fs} letterSpacing={c.ls} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1.4} fill="#33261a">CALEB TORRANCE&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">1. Never hold a turning strand</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">2. Never count the coils aloud</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">3. Never cut a finished rope inside the shed</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={1.4} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "ORDER RETIRED" : "NEVER HOLD A STRAND"}
        </text>
      </g>
      {/* Closing anthology detail: single fresh tight three-ply curl of golden hemp twine beside left lantern */}
      {closing && (
        <g transform="translate(362 908)">
          <ellipse cx={0} cy={4} rx={36} ry={16} fill="none" stroke="#5e431a" strokeWidth={11} />
          <ellipse cx={0} cy={2} rx={36} ry={16} fill="none" stroke="url(#hempGold)" strokeWidth={7} />
          <ellipse cx={0} cy={2} rx={22} ry={9} fill="none" stroke="url(#hempGold)" strokeWidth={6} />
          <path d="M26,12 Q46,20 56,10" fill="none" stroke="#f5dfa8" strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const RopewalkScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ropewalk" fogOp={0.46} moonX={1580}>
    {/* Snowy Calder County hollow ridge & icy bank */}
    <path d="M-240,865 Q380,785 960,745 Q1520,715 2140,805 L2140,1140 L-240,1140 Z" fill="#89a0b8" opacity={0.88} />
    <path d="M480,765 Q1090,718 1720,770 Q1380,838 820,838 Z" fill="#c7d8e8" opacity={0.55} />
    {/* Warm amber wash spilled across untouched snow along the long twisting shed */}
    <ellipse cx={1160} cy={815} rx={520} ry={52} fill="url(#amberGlow)" opacity={0.38 * pulse(frame, 1.4)} />
    {/* Untouched snow-drifted lane curving up from Splice Lane bend */}
    <path d="M60,1095 Q360,955 645,808 L810,808 Q550,960 285,1105 Z" fill="#7c93ac" opacity={0.45} stroke="#364b63" strokeWidth={4} />
    {/* Leaning stripped cedar utility pole on left */}
    <g transform="translate(335 640) rotate(-7)">
      <rect x={-10} y={-220} width={20} height={310} fill="url(#shedTimber)" stroke="#110c08" strokeWidth={4} />
      <rect x={-52} y={-195} width={104} height={14} fill="#3c2a1b" stroke="#110c08" strokeWidth={3} />
      <path d="M-38,-181 Q-54,-112 -22,-66" fill="none" stroke="#18202a" strokeWidth={3.5} />
    </g>
    {/* Weathered Splice Lane signpost */}
    <g transform="translate(205 760)">
      <rect x={-10} y={-55} width={20} height={140} fill="url(#shedTimber)" stroke="#110c08" strokeWidth={4} />
      <rect x={-86} y={-42} width={172} height={36} rx={3} fill="#252c36" stroke="#0d1117" strokeWidth={4} />
      <text x={0} y={-18} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} letterSpacing={1.8} fill="#d2dae3">SPLICE LANE</text>
    </g>
    {/* Hero long low sagging winter ropewalk */}
    <RopewalkBuilding x={1150} y={625} s={0.96} frame={frame} lit waveSpeed={0.055} />
    <Lantern x={285} y={890} s={1.1} frame={frame} />
  </Base>
);

const HooksScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cadence = 0.5 + 0.5 * Math.sin(frame * 0.09);
  return (
    <Base frame={frame} dur={dur} kind="hooks" fogOp={0.44} moonX={1485}>
      {/* Weathered exterior ropewalk siding occupying left & center */}
      <g transform="translate(760 515)">
        <rect x={-690} y={-440} width={1220} height={860} fill="url(#shedWallNight)" stroke="#0f141c" strokeWidth={9} />
        {Array.from({ length: 16 }).map((_, i) => (
          <line key={i} x1={-640 + i * 74} y1={-436} x2={-640 + i * 74} y2={416} stroke="#1a2029" strokeWidth={4.5} opacity={0.78} />
        ))}
        {/* Sagging cornice + heavy curtain of winter icicles */}
        <path d="M-720,-458 Q-80,-432 560,-458 L560,-418 Q-80,-394 -720,-418 Z" fill="#1b222c" stroke="#0b0f14" strokeWidth={6} />
        <path d="M-720,-470 Q-80,-444 560,-470 L560,-448 Q-80,-422 -720,-448 Z" fill="#d6e4f2" opacity={0.94} />
        {Array.from({ length: 16 }).map((_, i) => (
          <polygon key={i} points={`${-640 + i * 76},-418 ${-622 + i * 76},-418 ${-631 + i * 76},${-350 + (i % 3) * 28}`} fill="#c9e0f5" opacity={0.84} />
        ))}
        {/* Frost-sealed narrow side window on left */}
        <g transform="translate(-415 -15)">
          <rect x={-96} y={-145} width={192} height={290} fill="#1b2430" stroke="#0d1117" strokeWidth={7} />
          <rect x={-82} y={-130} width={164} height={260} fill="url(#amberSlit)" opacity={0.25 + 0.16 * cadence} />
          <line x1={0} y1={-130} x2={0} y2={130} stroke="#141a22" strokeWidth={7} />
          <line x1={-82} y1={0} x2={82} y2={0} stroke="#141a22" strokeWidth={7} />
          <path d="M-82,-130 L10,-130 Q-40,-70 -82,-30 Z" fill="#dbe9f7" opacity={0.62} />
          <path d="M82,130 L-12,130 Q38,74 82,30 Z" fill="#dbe9f7" opacity={0.58} />
        </g>
        {/* Cleared frosted window cutaway peering into amber-lit head-house jack-frame & twisting track */}
        <g transform="translate(88 15)">
          <rect x={-322} y={-275} width={624} height={520} rx={10} fill="#0e131a" stroke="#dbe9f7" strokeWidth={6} />
          <ellipse cx={0} cy={-40} rx={340} ry={260} fill="url(#amberGlow)" opacity={0.44 + 0.16 * cadence} />
          {/* Perspective raised wooden twisting track running straight back into dark */}
          <polygon points="-285,240 275,240 65,10 -75,10" fill="#231910" stroke="#0c0805" strokeWidth={4} />
          <line x1={-185} y1={240} x2={-38} y2={10} stroke="#543c26" strokeWidth={9} />
          <line x1={175} y1={240} x2={28} y2={10} stroke="#543c26" strokeWidth={9} />
          <line x1={-185} y1={240} x2={-38} y2={10} stroke="#cfe2f5" strokeWidth={2.5} opacity={0.65} />
          <line x1={175} y1={240} x2={28} y2={10} stroke="#cfe2f5" strokeWidth={2.5} opacity={0.65} />
          {/* Heavy oak jack-frame with frost-locked iron whirl hooks */}
          <JackFrame x={0} y={88} s={0.92} frame={frame} spinning={false} freshFiber={false} />
          {/* Corner frost framing */}
          <path d="M-322,-275 L-220,-275 Q-275,-225 -322,-185 Z" fill="#dbe8f5" opacity={0.58} />
          <path d="M302,-275 L205,-275 Q260,-230 302,-190 Z" fill="#dbe8f5" opacity={0.54} />
        </g>
      </g>
      {/* Golden light spilled onto exterior snow */}
      <ellipse cx={860} cy={955} rx={360} ry={46} fill="url(#amberGlow)" opacity={0.36 + 0.22 * cadence} />
      {/* Drifted fence posts on far right */}
      <g transform="translate(1580 735)">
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

const HempbalesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="hempbales" fogOp={0.36}>
    {/* Freezing head-house interior */}
    <rect x={70} y={40} width={1780} height={970} fill="#121417" stroke="#090705" strokeWidth={10} />
    {/* Low sagging timber roof trusses */}
    {[-420, 0, 420].map((tx, i) => (
      <g key={i} transform={`translate(${960 + tx} 165)`}>
        <line x1={-230} y1={-120} x2={230} y2={-120} stroke="#281d15" strokeWidth={16} />
        <line x1={-210} y1={-120} x2={0} y2={22} stroke="#221811" strokeWidth={10} />
        <line x1={210} y1={-120} x2={0} y2={22} stroke="#221811" strokeWidth={10} />
      </g>
    ))}
    {/* Wide plank shed floor */}
    <polygon points="70,990 1850,990 1510,550 410,550" fill="url(#shedFloor)" stroke="#0d0905" strokeWidth={7} />
    {/* Left: Stacked dark rotted hemp bales slumped in storage bay */}
    <HempBaleStack x={465} y={705} s={1.08} />
    {/* Center: Frost-coated endless twisting track & frozen wooden traveling sledge */}
    <g transform="translate(960 725)">
      <line x1={-125} y1={240} x2={-42} y2={-170} stroke="#4e3824" strokeWidth={14} />
      <line x1={125} y1={240} x2={42} y2={-170} stroke="#4e3824" strokeWidth={14} />
      <line x1={-125} y1={240} x2={-42} y2={-170} stroke="#dce9f7" strokeWidth={4} opacity={0.7} />
      <line x1={125} y1={240} x2={42} y2={-170} stroke="#dce9f7" strokeWidth={4} opacity={0.7} />
      {/* Frozen traveling sledge */}
      <g transform="translate(0 32)">
        <rect x={-96} y={-28} width={192} height={46} rx={5} fill="url(#shedTimber)" stroke="#110a06" strokeWidth={5} />
        <path d="M-92,-28 Q0,-44 92,-28 Z" fill="url(#frostRime)" opacity={0.82} />
        <circle cx={-66} cy={22} r={16} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
        <circle cx={66} cy={22} r={16} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
      </g>
    </g>
    {/* Right: Frosted oak jack-frame hook holding a fresh golden-tan hemp twist */}
    <ellipse cx={1425} cy={620} rx={320} ry={220} fill="url(#amberGlow)" opacity={0.3 * pulse(frame, 2.2)} />
    <JackFrame x={1425} y={675} s={1.06} frame={frame} spinning={false} freshFiber />
    <Lantern x={245} y={865} s={1.08} frame={frame} />
    <Lantern x={1675} y={865} s={1.08} frame={frame} />
  </Base>
);

const CoilsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="coils" fogOp={0.38} moonX={1520}>
    {/* Covered loading bay & shuttered timber dispatch doors */}
    <rect x={110} y={65} width={1700} height={80} fill="url(#shedTimber)" stroke="#110a06" strokeWidth={8} />
    <rect x={155} y={140} width={54} height={740} fill="url(#shedTimber)" stroke="#110a06" strokeWidth={7} />
    <rect x={1710} y={140} width={54} height={740} fill="url(#shedTimber)" stroke="#110a06" strokeWidth={7} />
    {/* Heavy timber dispatch bench */}
    <rect x={125} y={660} width={1670} height={360} fill="url(#shedFloor)" stroke="#100a06" strokeWidth={8} />
    <rect x={125} y={640} width={1670} height={36} fill="#523b26" stroke="#100a06" strokeWidth={6} />
    <ellipse cx={960} cy={580} rx={700} ry={260} fill="url(#amberGlow)" opacity={0.34 * pulse(frame, 2.5)} />
    {/* Neat spirals of thick fresh golden hemp hawsers tagged for Wrenford Ferry Landing */}
    <CoiledHawser x={495} y={615} s={1.16} tagTop="WRENFORD FERRY" tagBot="ORDER 47" />
    <CoiledHawser x={960} y={605} s={1.24} tagTop="WRENFORD FERRY" tagBot="WINTER HAWSER" />
    <CoiledHawser x={1425} y={615} s={1.16} tagTop="WRENFORD FERRY" tagBot="ORDER 47" />
    {/* Second stacked tier peeking behind */}
    <CoiledHawser x={725} y={485} s={0.94} tagTop="WRENFORD FERRY" tagBot="1898 BOND" />
    <CoiledHawser x={1195} y={485} s={0.94} tagTop="WRENFORD FERRY" tagBot="1898 BOND" />
    {/* Foreground shipping tag detail plaque */}
    <g transform="translate(960 888)">
      <rect x={-430} y={-68} width={860} height={116} rx={8} fill="url(#parchment)" stroke="#4c3419" strokeWidth={6} />
      <text x={-390} y={-14} fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.4} fill="#1f1b16">ORDER 47 — WRENFORD FERRY LANDING</text>
      <text x={-390} y={24} fontFamily="Georgia,serif" fontSize={19.5} fill="#5c3d22">FRESH GOLDEN HEMP HAWSERS • LANDING WASHED AWAY IN 1899</text>
    </g>
    <Lantern x={245} y={865} s={1.08} frame={frame} />
    <Lantern x={1675} y={865} s={1.08} frame={frame} />
  </Base>
);

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.36}>
    {/* Narrow timber clerk's nook & weathered oak desktop */}
    <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={80} y1={115 + i * 52} x2={1840} y2={115 + i * 52} stroke="#231a13" strokeWidth={4} opacity={0.7} />
    ))}
    <rect x={120} y={625} width={1680} height={335} fill="url(#shedFloor)" stroke="#120b07" strokeWidth={8} />
    {/* Brass rope-sizing gauge & smooth hardwood fid pin on upper left */}
    <g transform="translate(345 215) rotate(-5)">
      <rect x={-145} y={-58} width={290} height={116} rx={8} fill="url(#shedTimber)" stroke="#110b06" strokeWidth={6} />
      <rect x={-114} y={-34} width={228} height={68} rx={4} fill="url(#brassMetal)" stroke="#2b1e0a" strokeWidth={4} />
      <text x={0} y={8} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19} letterSpacing={2.0} fill="#2b1e0a">HAWSER GAUGE 3&quot;</text>
    </g>
    {/* Open cloth-bound Splice Lane Ropewalk Ledger */}
    <g transform="translate(740 505) rotate(-2)">
      <rect x={-468} y={-255} width={936} height={510} rx={12} fill="#2c2a24" stroke="#120f0c" strokeWidth={8} />
      <rect x={-444} y={-235} width={440} height={470} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-235} width={440} height={470} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-235} x2={0} y2={235} stroke="#6e5e44" strokeWidth={7} />
      <text x={-222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19.5} letterSpacing={1.3} fill="#33261a">SPLICE LANE ROPEWALK LEDGER</text>
      <text x={222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19.5} letterSpacing={1.2} fill="#46566e">1898 FERRY-ROPE ORDER</text>
      {["JAN 1959 - ORDER RECEIVED", "JAN 1960 - ORDER RECEIVED", "JAN 1961 - ORDER RECEIVED", "JAN 18 1898 - ORDER 47", "COUNTY RELEASE: BLANK"].map((l, i) => (
        <g key={i}>
          <line x1={-412} y1={-120 + i * 65} x2={-36} y2={-120 + i * 65} stroke="#b3a37f" strokeWidth={2} />
          <text x={-404} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={20} fill={i >= 3 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["SIGNER: ELIHU CRANDALL", "LOAD: 12 WINTER HAWSERS", "STATUS: LEGALLY OPEN", "BOND: UNRETIRED (1898)", "RELEASE: ________________"].map((l, i) => (
        <g key={i}>
          <line x1={36} y1={-120 + i * 65} x2={412} y2={-120 + i * 65} stroke="#b3a894" strokeWidth={2} />
          <text x={44} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={19.5} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Calder County River Landing Archive Chart on right (paper chart only) */}
    <g transform="translate(1485 520) rotate(6)">
      <rect x={-195} y={-150} width={390} height={300} rx={8} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-100} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19} letterSpacing={1.2} fill="#33261a">CALDER CO. ARCHIVE PLAT</text>
      <path d="M-155,24 Q-55,-24 25,14 Q100,48 160,-6" fill="none" stroke="#4d6d8c" strokeWidth={18} opacity={0.45} />
      <path d="M-155,24 Q-55,-24 25,14 Q100,48 160,-6" fill="none" stroke="#365370" strokeWidth={3} strokeDasharray="8 6" />
      <line x1={-16} y1={-14} x2={22} y2={24} stroke="#a33327" strokeWidth={5} />
      <line x1={22} y1={-14} x2={-16} y2={24} stroke="#a33327" strokeWidth={5} />
      <text x={0} y={84} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16.5} fill="#33261a">WRENFORD FERRY LANDING</text>
      <text x={0} y={118} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16.5} fill="#8c2b22">WASHED AWAY — FLOOD 1899</text>
    </g>
    <Lantern x={275} y={830} s={1.08} frame={frame} />
  </Base>
);

const RulesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 4.1);
  return (
    <Base frame={frame} dur={dur} kind="rules" fogOp={0.34}>
      {/* Clerk desk bathed in warm lantern light */}
      <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
      <rect x={110} y={130} width={1700} height={830} fill="url(#shedFloor)" stroke="#110a06" strokeWidth={8} />
      <ellipse cx={960} cy={490} rx={680} ry={340} fill="url(#amberGlow)" opacity={0.34 * glow} />
      {/* Left: Back endpaper of ledger with Caleb Torrance's margin notes */}
      <g transform="translate(520 515) rotate(-4)">
        <rect x={-295} y={-270} width={590} height={540} rx={10} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={6} />
        <text x={0} y={-206} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.4} fill="#33261a">ENDPAPER NOTES — C. TORRANCE</text>
        <line x1={-255} y1={-178} x2={255} y2={-178} stroke="#8a7a5c" strokeWidth={3} />
        {[
          "Jan 1962 — Closed the twisting shed.",
          "1898 Order 47 still sits legally open.",
          "Gripping a live strand binds your hands.",
          "Counting coils signs an unseen receipt.",
          "Cutting a rope restarts from bale one.",
          "Shed only knows an open county order.",
        ].map((line, i) => (
          <g key={i}>
            <line x1={-255} y1={-108 + i * 62} x2={255} y2={-108 + i * 62} stroke="#b3a37f" strokeWidth={2} />
            <text x={-248} y={-120 + i * 62} fontFamily="Georgia,serif" fontSize={19} fill={i >= 4 ? "#8c2b22" : "#3a352c"}>{line}</text>
          </g>
        ))}
      </g>
      {/* Right: Yellowed Three Ropewalk Rules card weighted by a hardwood fid pin */}
      <g transform="translate(1285 505) rotate(2.5)">
        <rect x={-370} y={-265} width={740} height={530} rx={10} fill="url(#paper)" stroke="#4f402a" strokeWidth={6} />
        <text x={0} y={-188} textAnchor="middle" fontFamily="Georgia,serif" fontSize={32} letterSpacing={2} fill="#33261a">THREE ROPEWALK RULES</text>
        <line x1={-325} y1={-156} x2={325} y2={-156} stroke="#8a7a5c" strokeWidth={3} />
        <text x={-322} y={-82} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">1. Never hold a turning strand</text>
        <text x={-322} y={-2} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">2. Never count the coils aloud</text>
        <text x={-322} y={78} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">3. Never cut a finished rope inside the shed</text>
        <g transform="rotate(-5 0 175)">
          <rect x={-295} y={132} width={590} height={82} fill="none" stroke="#a33327" strokeWidth={7} />
          <text x={0} y={184} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={1.5} fill="#a33327">NEVER HOLD A STRAND</text>
        </g>
        {/* Turned hardwood splicing fid pin resting across top-right corner */}
        <g transform="translate(235 -214) rotate(26)">
          <polygon points="-108,-15 95,-4 108,0 95,4 -108,15" fill="#7d5630" stroke="#1b1108" strokeWidth={4} />
          <line x1={-96} y1={-5} x2={68} y2={-2} stroke="#b38452" strokeWidth={3} opacity={0.75} />
        </g>
      </g>
      <Lantern x={245} y={855} s={1.12} frame={frame} />
    </Base>
  );
};

const TwistingScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.9);
  const rnd = mulberry32(4608);
  const motes = Array.from({ length: 28 }, () => ({
    ox: 320 + rnd() * 1280,
    speed: 1.5 + rnd() * 2.3,
    phase: rnd() * 80,
    r: 2.0 + rnd() * 2.8,
  }));
  const buildHelix = (yBase: number, phaseOffset: number, amp: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const sx = 435 + t * 1055;
      const sy = yBase + Math.sin(t * 22 - frame * 0.24 + phaseOffset) * amp * (1 - 0.55 * t);
      pts.push(`${i === 0 ? "M" : "L"}${sx.toFixed(1)},${sy.toFixed(1)}`);
    }
    return pts.join(" ");
  };
  return (
    <Base frame={frame} dur={dur} kind="twisting" fogOp={0.42}>
      <rect x={70} y={40} width={1780} height={970} fill="#111010" stroke="#090604" strokeWidth={10} />
      {/* Low rafters flushed deep amber at midnight */}
      <ellipse cx={960} cy={310} rx={860} ry={340} fill="url(#amberGlow)" opacity={0.58 * glow} />
      {[-520, -180, 180, 520].map((rx, i) => (
        <line key={i} x1={960 + rx} y1={45} x2={960 + rx * 0.65} y2={355} stroke="#2e1d11" strokeWidth={22} opacity={0.85} />
      ))}
      {/* Long perspective plank walk & timber twisting track */}
      <polygon points="70,990 1850,990 1560,565 360,565" fill="url(#shedFloor)" stroke="#0e0905" strokeWidth={7} />
      <line x1={390} y1={990} x2={820} y2={565} stroke="#4e3824" strokeWidth={12} />
      <line x1={1530} y1={990} x2={1100} y2={565} stroke="#4e3824" strokeWidth={12} />
      {/* Left: Dark rotted bales with bright golden fibers lifting into midair */}
      <HempBaleStack x={335} y={765} s={0.88} rising frame={frame} />
      {/* Center-left: Spinning oak jack-frame turning iron whirl hooks with NO hands */}
      <JackFrame x={465} y={605} s={0.96} frame={frame} spinning />
      {/* Glowing taut golden strands plaiting themselves midair down the endless walk */}
      <g opacity={0.95}>
        <path d={buildHelix(505, 0, 26)} fill="none" stroke="#5e431a" strokeWidth={17} strokeLinecap="round" />
        <path d={buildHelix(505, 0, 26)} fill="none" stroke="url(#hempGold)" strokeWidth={11} strokeLinecap="round" />
        <path d={buildHelix(505, 2.1, 26)} fill="none" stroke="#ffe5a3" strokeWidth={9} strokeLinecap="round" />
        <path d={buildHelix(505, 4.2, 26)} fill="none" stroke="#d49d46" strokeWidth={9} strokeLinecap="round" />
      </g>
      {/* Right: Self-coiling freshly laid hawser tightening at the far bench */}
      <g transform="translate(1525 655)">
        <ellipse cx={0} cy={-35} rx={165} ry={120} fill="url(#amberGlow)" opacity={0.42 * glow} />
        <CoiledHawser x={0} y={35} s={0.92} tagTop="WRENFORD" tagBot="ORDER 47" />
      </g>
      {/* Floating golden hemp dust motes */}
      {motes.map((m, i) => {
        const t = ((frame * m.speed + m.phase) % 90) / 90;
        const my = 620 - t * 430;
        const mx = m.ox + Math.sin(frame * 0.04 + i) * 26;
        return <circle key={i} cx={mx} cy={my} r={m.r} fill={i % 2 === 0 ? "#fff3d1" : "#f2c66d"} opacity={(1 - t) * 0.8} />;
      })}
      <Lantern x={215} y={875} s={1.08} frame={frame} />
      <Lantern x={1705} y={875} s={1.08} frame={frame} />
    </Base>
  );
};

const WindowlightScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.3);
  const pulseRing = (frame % 48) / 48;
  const pulseRing2 = ((frame + 16) % 48) / 48;
  const wavePos = ((Math.sin(frame * 0.08) + 1) / 2) * 3;
  return (
    <Base frame={frame} dur={dur} kind="windowlight" fogOp={0.4}>
      {/* Exterior weathered ropewalk plank wall */}
      <rect x={70} y={40} width={1780} height={970} fill="url(#shedWallNight)" stroke="#0e131a" strokeWidth={10} />
      {Array.from({ length: 24 }).map((_, i) => (
        <line key={i} x1={120 + i * 74} y1={45} x2={120 + i * 74} y2={1005} stroke="#1a2029" strokeWidth={4.5} opacity={0.75} />
      ))}
      {/* Left-center: Row of low frosted ropewalk windows with racing amber light wave */}
      <g transform="translate(565 440)">
        <ellipse cx={(wavePos - 1.5) * 165} cy={0} rx={360} ry={290} fill="url(#amberGlow)" opacity={0.62 * glow} />
        {[0, 1, 2, 3].map((idx) => {
          const wx = -270 + idx * 180;
          const dist = Math.abs(idx - wavePos);
          const litAmt = Math.max(0.24, Math.exp(-dist * dist * 0.72)) * glow;
          return (
            <g key={idx} transform={`translate(${wx} 0)`}>
              <rect x={-72} y={-110} width={144} height={220} rx={6} fill="#18202a" stroke="#0b0f14" strokeWidth={8} />
              <rect x={-58} y={-96} width={116} height={192} fill="url(#amberSlit)" opacity={Math.min(1, 0.28 + 0.72 * litAmt)} />
              <line x1={0} y1={-96} x2={0} y2={96} stroke="#141b24" strokeWidth={6} />
              <line x1={-58} y1={0} x2={58} y2={0} stroke="#141b24" strokeWidth={6} />
              <path d="M-58,-96 L0,-96 Q-32,-60 -58,-28 Z" fill="#dbe9f7" opacity={0.42} />
            </g>
          );
        })}
        {/* Slow rhythmic amber hum rings */}
        <ellipse cx={(wavePos - 1.5) * 165} cy={0} rx={110 + pulseRing * 210} ry={80 + pulseRing * 155} fill="none" stroke="#ffe7b0" strokeWidth={4} opacity={(1 - pulseRing) * 0.62} />
        <ellipse cx={(wavePos - 1.5) * 165} cy={0} rx={110 + pulseRing2 * 210} ry={80 + pulseRing2 * 155} fill="none" stroke="#ffb84d" strokeWidth={3} opacity={(1 - pulseRing2) * 0.45} />
        <text x={0} y={196} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={3.4} fill="#ffd996" opacity={0.85 * glow}>TWIST • LAY • COIL</text>
      </g>
      {/* Right-center: Bolted exterior cast-iron county inspection box with stamped Order Retirement */}
      <g transform="translate(1355 485)">
        <rect x={-320} y={-280} width={640} height={560} rx={12} fill="url(#ironMetal)" stroke="#090c11" strokeWidth={10} />
        <text x={0} y={-228} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={2.4} fill="#c9d5e2">COUNTY INSPECTION BOX</text>
        <g transform="translate(0 18)">
          <rect x={-278} y={-215} width={556} height={425} rx={6} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
          <text x={0} y={-162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.2} fill="#2b2116">HERITAGE RECLASSIFICATION</text>
          <line x1={-245} y1={-138} x2={245} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
          <text x={-236} y={-90} fontFamily="Georgia,serif" fontSize={20.5} fill="#2d334c">SITE: SPLICE LANE ROPEWALK</text>
          <text x={-236} y={-40} fontFamily="Georgia,serif" fontSize={20.5} fill="#2d334c">1898 ORDER 47: RETIRED</text>
          <text x={-236} y={10} fontFamily="Georgia,serif" fontSize={19.5} fill="#2d334c">CLASS: DECOMMISSIONED LANDMARK</text>
          <text x={-236} y={60} fontFamily="Georgia,serif" fontSize={20.5} fill="#2f6630">ZERO HAWSERS DUE • LANDING GONE</text>
          <g transform="rotate(-5 -15 135)">
            <rect x={-215} y={100} width={410} height={68} fill="none" stroke="#2f6630" strokeWidth={6} />
            <text x={-10} y={144} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1.6} fill="#2f6630">ORDER RETIRED</text>
          </g>
        </g>
        {/* Heavy brass latch */}
        <rect x={286} y={-30} width={44} height={74} rx={6} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
      </g>
      {/* Snowy timber step + Martin's leather satchel & brass county seal */}
      <rect x={70} y={845} width={1780} height={165} fill="url(#shedFloor)" stroke="#120b07" strokeWidth={8} />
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
    {/* Calm snow-blanketed Splice Lane ridge at pale pewter dawn */}
    <path d="M-220,835 Q540,795 1120,840 Q1580,875 2120,820 L2120,1140 L-220,1140 Z" fill="#8b9db0" opacity={0.88} />
    {/* Quiet dark unlit ropewalk at dawn with sealed exterior inspection box */}
    <RopewalkBuilding x={535} y={660} s={0.56} frame={frame} lit={false} sealed />
    {/* Dawn survey inset showing frost-locked iron hook & bare empty dispatch bench */}
    <g transform="translate(970 775) rotate(-3)">
      <rect x={-184} y={-112} width={368} height={224} rx={10} fill="#1b2430" stroke="#475569" strokeWidth={6} />
      <g transform="translate(-76 10) scale(0.95)">
        <IronWhirlHook x={0} y={-18} s={1} frame={frame} spinning={false} frosted freshFiber={false} />
      </g>
      <g transform="translate(68 24)">
        <rect x={-74} y={-22} width={148} height={44} rx={4} fill="url(#shedTimber)" stroke="#110b06" strokeWidth={4} />
        <ellipse cx={0} cy={-16} rx={62} ry={11} fill="#dce8f4" opacity={0.88} />
      </g>
      <text x={0} y={-64} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16.5} letterSpacing={1.1} fill="#cbd5e1">FROSTED HOOKS &amp; BARE BENCH</text>
      <text x={0} y={90} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16.5} letterSpacing={1.1} fill="#94a3b8">ZERO COILS AT DAWN</text>
      <g transform="translate(148 -88)">
        <circle cx={0} cy={0} r={34} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5d7b0" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Calder County Order Retirement Certificate */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="CALDER COUNTY REGISTER"
      lines={["SPLICE LANE ROPEWALK", "RECLASSIFIED: HISTORIC LANDMARK", "1898 FERRY-ROPE ORDER RETIRED"]}
      stamp="ORDER RETIRED"
      stampColor="#2f6630"
    />
    <Lantern x={245} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "ropewalk": return <RopewalkScene frame={frame} dur={dur} />;
      case "hooks": return <HooksScene frame={frame} dur={dur} />;
      case "hempbales": return <HempbalesScene frame={frame} dur={dur} />;
      case "coils": return <CoilsScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "rules": return <RulesScene frame={frame} dur={dur} />;
      case "twisting": return <TwistingScene frame={frame} dur={dur} />;
      case "windowlight": return <WindowlightScene frame={frame} dur={dur} />;
      case "contract": return <ContractScene frame={frame} dur={dur} />;
      default: return <RopewalkScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-ropewalk.webp")} style={{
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
