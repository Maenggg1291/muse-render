import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep29 — The Blacksmith Forge in Cinder Hollow Where the Bellows Breathe on Their Own.
// Night File 2.5D layered parallax fog/forest + shuttered January stone blacksmith forge in western Virginia.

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
  forge: [24, -22, -10, 12, 1.01, 1.095],
  bellows: [-22, 24, 14, -12, 1.01, 1.1],
  anvil: [20, -22, -12, 10, 1.02, 1.11],
  horseshoe: [-20, 22, 12, -12, 1.01, 1.1],
  forgehouse: [18, -18, -8, 10, 1.01, 1.08],
  ledger: [-18, 18, 12, -10, 1.01, 1.09],
  embers: [14, -16, 20, -20, 1.02, 1.12],
  chimney: [-24, 24, -14, 14, 1.01, 1.11],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.forge;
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
    <radialGradient id="emberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ff5b2e" stopOpacity="0.88" /><stop offset="42%" stopColor="#c42514" stopOpacity="0.44" /><stop offset="100%" stopColor="#5c0d07" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="fieldstone" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#262d36" /><stop offset="48%" stopColor="#414b57" /><stop offset="100%" stopColor="#1d232b" />
    </linearGradient>
    <linearGradient id="hearthBrick" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#3b302c" /><stop offset="52%" stopColor="#292220" /><stop offset="100%" stopColor="#171312" />
    </linearGradient>
    <linearGradient id="oakTimber" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#291f17" /><stop offset="50%" stopColor="#453426" /><stop offset="100%" stopColor="#1f1711" />
    </linearGradient>
    <linearGradient id="leatherGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4a3122" /><stop offset="50%" stopColor="#332016" /><stop offset="100%" stopColor="#1e130d" />
    </linearGradient>
    <linearGradient id="ironMetal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1c222b" /><stop offset="48%" stopColor="#3c4654" /><stop offset="100%" stopColor="#161b22" />
    </linearGradient>
    <linearGradient id="anvilSteel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#6c7887" /><stop offset="32%" stopColor="#38414d" /><stop offset="100%" stopColor="#191e26" />
    </linearGradient>
    <linearGradient id="hotIron" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#ff7b3b" /><stop offset="48%" stopColor="#cf2b17" /><stop offset="100%" stopColor="#69150d" />
    </linearGradient>
    <linearGradient id="rustIron" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#6e432e" /><stop offset="50%" stopColor="#472d22" /><stop offset="100%" stopColor="#241916" />
    </linearGradient>
    <linearGradient id="bronzeSeal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e6c37a" /><stop offset="55%" stopColor="#b5893e" /><stop offset="100%" stopColor="#6e4f1e" />
    </linearGradient>
    <linearGradient id="iceGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#eef6ff" /><stop offset="55%" stopColor="#9ec2e6" /><stop offset="100%" stopColor="#5b82ab" />
    </linearGradient>
    <linearGradient id="blackIce" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0f233b" /><stop offset="55%" stopColor="#1b3654" /><stop offset="100%" stopColor="#29486b" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 29, n = 140, op = 0.84 }) => {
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 129 }) => {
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
  const rnd = mulberry32(202729);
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

// ---------- Ep29 Cinder Hollow Blacksmith Forge Components ----------

const ForgeBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean }> =
  ({ x, y, s, frame, lit = true }) => {
    const glow = flicker(frame, 4.1);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Tall exterior fieldstone blacksmith chimney on right side, ice-capped */}
        <rect x={235} y={-505} width={132} height={740} fill="url(#fieldstone)" stroke="#11161d" strokeWidth={9} />
        {Array.from({ length: 13 }).map((_, r) => (
          <line key={r} x1={239} y1={-460 + r * 52} x2={363} y2={-460 + r * 52} stroke="#1a2029" strokeWidth={3.5} opacity={0.68} />
        ))}
        {/* Thick winter ice cap and icicles sealing the top of the cold chimney */}
        <rect x={222} y={-522} width={158} height={24} rx={5} fill="#d7e6f5" stroke="#5b82ab" strokeWidth={4} />
        <polygon points="234,-498 248,-408 262,-498" fill="url(#iceGrad)" opacity={0.9} />
        <polygon points="274,-498 292,-382 310,-498" fill="url(#iceGrad)" opacity={0.92} />
        <polygon points="326,-498 342,-420 356,-498" fill="url(#iceGrad)" opacity={0.88} />
        {/* Low squat fieldstone blacksmith shop body */}
        <rect x={-355} y={-195} width={625} height={430} fill="url(#fieldstone)" stroke="#11161d" strokeWidth={9} />
        {Array.from({ length: 9 }).map((_, r) => (
          <g key={r}>
            <line x1={-350} y1={-150 + r * 44} x2={265} y2={-150 + r * 44} stroke="#1b212a" strokeWidth={3.5} opacity={0.66} />
            {Array.from({ length: 6 }).map((__, c) => {
              const vx = -290 + c * 96 + (r % 2 === 0 ? 0 : 44);
              return vx < 250 ? <line key={c} x1={vx} y1={-194 + r * 44} x2={vx} y2={-150 + r * 44} stroke="#1b212a" strokeWidth={3} opacity={0.55} /> : null;
            })}
          </g>
        ))}
        {/* Steep snow-laden slate gable roof */}
        <polygon points="-415,-190 -40,-395 330,-190" fill="#1e252e" stroke="#0d1117" strokeWidth={9} />
        <polygon points="-426,-196 -40,-408 340,-196 318,-176 -40,-376 -404,-176" fill="#cddbea" opacity={0.92} />
        {/* Weathered timber sign board beneath gable */}
        <rect x={-165} y={-232} width={250} height={46} rx={4} fill="#261c14" stroke="#0e0a07" strokeWidth={5} />
        <text x={-40} y={-201} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={2.5} fill="#c4b59b">MERCER FORGE</text>
        {/* Heavy iron-strapped oak double shop door */}
        <rect x={-260} y={-28} width={164} height={263} fill="#281d15" stroke="#0f0b08" strokeWidth={8} />
        <line x1={-178} y1={-28} x2={-178} y2={235} stroke="#120c08" strokeWidth={6} />
        <rect x={-258} y={32} width={118} height={14} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={3} />
        <rect x={-258} y={162} width={118} height={14} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={3} />
        <rect x={-164} y={96} width={22} height={28} rx={4} fill="url(#bronzeSeal)" stroke="#1a120a" strokeWidth={3} />
        {/* Shuttered forge window showing faint dull-red hearth pulse through cracked slats */}
        {lit && <circle cx={88} cy={52} r={175} fill="url(#emberGlow)" opacity={0.52 * glow} />}
        <rect x={16} y={-18} width={144} height={138} fill="#141921" stroke="#0b0f14" strokeWidth={8} />
        {[0, 32, 64, 96].map((dy, i) => (
          <g key={i}>
            <rect x={24} y={-10 + dy} width={128} height={24} fill="#2b2017" stroke="#110c08" strokeWidth={3} />
            {lit && i === 2 && <rect x={26} y={14 + dy} width={124} height={7} fill="#ff5b2e" opacity={0.85 * glow} />}
          </g>
        ))}
        <rect x={8} y={120} width={160} height={14} fill="#c4d3e3" opacity={0.88} />
        {/* Exterior iron ash-cleanout draft shutter on chimney base */}
        <rect x={262} y={76} width={78} height={96} rx={4} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={6} />
        <line x1={262} y1={124} x2={340} y2={124} stroke="#141922" strokeWidth={4} />
      </g>
    );
  };

const BellowsUnit: React.FC<{ x: number; y: number; s: number; frame: number; rapid?: boolean; breathing?: boolean }> =
  ({ x, y, s, frame, rapid = false, breathing = true }) => {
    const phase = breathing ? Math.sin(frame * (rapid ? 0.14 : 0.055)) : -0.35;
    const swell = breathing ? phase * (rapid ? 38 : 24) : 0;
    const puff = breathing ? clamp01(-Math.cos(frame * (rapid ? 0.14 : 0.055))) : 0;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Heavy timber gallows frame supporting the double-chamber bellows */}
        <rect x={-195} y={-230} width={34} height={470} fill="url(#oakTimber)" stroke="#110c08" strokeWidth={7} />
        <rect x={-225} y={-246} width={410} height={32} fill="url(#oakTimber)" stroke="#110c08" strokeWidth={7} />
        {/* Overhead wooden pumping pole — completely UNTOUCHED and still */}
        <g transform="translate(-85 -228) rotate(-14)">
          <rect x={-235} y={-10} width={390} height={20} rx={4} fill="#4d3826" stroke="#150f0a" strokeWidth={5} />
          <line x1={-205} y1={10} x2={-205} y2={165} stroke="#636e7d" strokeWidth={5} strokeDasharray="8 6" />
          <circle cx={-205} cy={175} r={14} fill="none" stroke="#636e7d" strokeWidth={5} />
        </g>
        {/* Fixed center wooden mid-board */}
        <polygon points="-245,8 195,-14 195,14 -245,26" fill="url(#oakTimber)" stroke="#120d09" strokeWidth={6} />
        {/* Upper breathing leather chamber expanding upward */}
        <path
          d={`M-235,8 L175,-12 L175,${-56 - swell * 0.35} Q-45,${-165 - swell} -235,${-105 - swell} Z`}
          fill="url(#leatherGrad)"
          stroke="#120c08"
          strokeWidth={7}
        />
        {/* Leather accordion folds (upper) */}
        {[0.25, 0.52, 0.78].map((t, i) => (
          <path
            key={i}
            d={`M-230,${8 - t * (108 + swell)} Q-35,${-14 - t * (145 + swell)} 172,${-12 - t * (44 + swell * 0.35)}`}
            fill="none"
            stroke="#1b110c"
            strokeWidth={5}
            opacity={0.78}
          />
        ))}
        {/* Upper hinged wooden leaf */}
        <path
          d={`M-246,${-104 - swell} Q-45,${-174 - swell} 182,${-58 - swell * 0.35} L182,${-42 - swell * 0.35} Q-45,${-152 - swell} -246,${-84 - swell} Z`}
          fill="url(#oakTimber)"
          stroke="#120c08"
          strokeWidth={6}
        />
        {/* Lower breathing leather chamber expanding downward */}
        <path
          d={`M-235,24 L175,14 L175,${54 + swell * 0.35} Q-45,${158 + swell * 0.85} -235,${106 + swell * 0.85} Z`}
          fill="url(#leatherGrad)"
          stroke="#120c08"
          strokeWidth={7}
        />
        {[0.3, 0.65].map((t, i) => (
          <path
            key={i}
            d={`M-230,${24 + t * (80 + swell * 0.85)} Q-35,${34 + t * (118 + swell * 0.85)} 172,${14 + t * (40 + swell * 0.35)}`}
            fill="none"
            stroke="#1b110c"
            strokeWidth={5}
            opacity={0.78}
          />
        ))}
        {/* Lower hinged wooden board + counterweight iron */}
        <path
          d={`M-246,${102 + swell * 0.85} Q-45,${168 + swell * 0.85} 182,${56 + swell * 0.35} L182,${42 + swell * 0.35} Q-45,${148 + swell * 0.85} -246,${86 + swell * 0.85} Z`}
          fill="url(#oakTimber)"
          stroke="#120c08"
          strokeWidth={6}
        />
        {/* Brass upholstery rivets along bellows seam */}
        {[-205, -145, -85, -25, 35, 95, 145].map((rx, i) => (
          <circle key={i} cx={rx} cy={14 - i * 2} r={4.5} fill="#c49b56" />
        ))}
        {/* Tapered wrought-iron blast nozzle (tuyere pipe) extending right into hearth */}
        <polygon points="175,-24 305,-10 305,12 175,24" fill="url(#ironMetal)" stroke="#0c1017" strokeWidth={6} />
        {/* Cold ash / frost air puff expelled into dead coal bed */}
        {breathing && puff > 0.08 && (
          <g opacity={puff * (rapid ? 0.72 : 0.45)} filter="url(#blur6)">
            <ellipse cx={355 + puff * 48} cy={0} rx={52 + puff * 38} ry={18 + puff * 14} fill="#cedae8" />
            <ellipse cx={395 + puff * 64} cy={-12} rx={36 + puff * 26} ry={12 + puff * 10} fill="#e4edf7" />
          </g>
        )}
      </g>
    );
  };

const AnvilUnit: React.FC<{ x: number; y: number; s: number; frame: number; ringing?: boolean }> =
  ({ x, y, s, frame, ringing = false }) => {
    const ringWave = ringing ? (frame * 0.032) % 1 : 0;
    const ringWave2 = ringing ? ((frame * 0.032 + 0.5) % 1) : 0;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Acoustic shockwave rings when the anvil chimes once with no hammer near */}
        {ringing && (
          <g>
            <circle cx={-10} cy={-78} r={95 + ringWave * 310} fill="none" stroke="#dbe7f5" strokeWidth={6 * (1 - ringWave)} opacity={(1 - ringWave) * 0.75} />
            <circle cx={-10} cy={-78} r={95 + ringWave2 * 310} fill="none" stroke="#ffb84d" strokeWidth={5 * (1 - ringWave2)} opacity={(1 - ringWave2) * 0.55} />
          </g>
        )}
        {/* Massive scarred white-oak stump with iron hoop bands */}
        <path d="M-148,54 L148,54 L172,330 L-172,330 Z" fill="url(#oakTimber)" stroke="#120c08" strokeWidth={9} />
        {[-95, -35, 25, 85].map((sx, i) => (
          <line key={i} x1={sx} y1={62} x2={sx + (i - 1.5) * 14} y2={324} stroke="#1a120d" strokeWidth={5} opacity={0.68} />
        ))}
        <rect x={-156} y={108} width={312} height={22} fill="url(#ironMetal)" stroke="#0c1017" strokeWidth={5} />
        <rect x={-166} y={248} width={332} height={24} fill="url(#ironMetal)" stroke="#0c1017" strokeWidth={5} />
        {/* 200-lb wrought-iron London-pattern blacksmith anvil */}
        <path
          d="M-268,-88 Q-192,-124 -92,-124 L182,-124 L182,-76 L112,-58 Q88,-24 106,18 L142,36 L142,60 L-138,60 L-138,36 L-96,18 Q-76,-22 -106,-54 Q-195,-58 -268,-88 Z"
          fill="url(#anvilSteel)"
          stroke="#0c1017"
          strokeWidth={9}
        />
        {/* Fresh bright crescent of burnished steel scrubbed clean on the working face */}
        <ellipse cx={28} cy={-114} rx={88} ry={10} fill="#c4d3e3" opacity={0.82} />
        <rect x={118} y={-120} width={20} height={10} fill="#141921" />
        <circle cx={154} cy={-114} r={5} fill="#141921" />
        {/* Forged iron hold-down straps bolting anvil feet to the oak stump */}
        <rect x={-116} y={42} width={24} height={68} rx={3} fill="url(#rustIron)" stroke="#0e0a07" strokeWidth={4} />
        <rect x={92} y={42} width={24} height={68} rx={3} fill="url(#rustIron)" stroke="#0e0a07" strokeWidth={4} />
      </g>
    );
  };

const GlowingHorseshoe: React.FC<{ x: number; y: number; s: number; frame: number; intense?: boolean }> =
  ({ x, y, s, frame, intense = false }) => {
    const p = pulse(frame, 2.3) * (intense ? 1.15 : 0.92);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <circle cx={0} cy={0} r={intense ? 250 : 185} fill="url(#emberGlow)" opacity={0.82 * p} />
        {/* Half-turned wrought-iron horseshoe glowing dull red */}
        <path
          d="M-74,88 C-112,24 -102,-78 -36,-112 C28,-144 106,-92 104,4 C102,42 86,74 64,96 L38,76 C56,56 68,28 68,0 C68,-64 16,-98 -24,-78 C-66,-56 -72,18 -44,68 Z"
          fill="url(#hotIron)"
          stroke={intense ? "#ffaa5c" : "#6e170e"}
          strokeWidth={6}
        />
        {/* Hot inner core highlight along the bend */}
        <path
          d="M-64,58 C-86,12 -80,-62 -28,-88 C20,-112 80,-72 78,2"
          fill="none"
          stroke={intense ? "#ffd591" : "#ff894d"}
          strokeWidth={intense ? 9 : 6}
          strokeLinecap="round"
          opacity={0.78 * p}
          filter="url(#blur6)"
        />
        {/* Punched nail holes along the fuller groove */}
        {[-72, -62, -36, 18, 62, 74].map((nx, i) => {
          const ny = [24, -22, -68, -76, -34, 18][i];
          return <circle key={i} cx={nx} cy={ny} r={5.5} fill="#330b07" />;
        })}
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
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={28} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 10 148)">
        <rect x={-255} y={108} width={530} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={10} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep29 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "FORGE" },
    { x: 775, y: 308, r: 2, label: "BELLOWS" },
    { x: 1145, y: 335, r: -2, label: "ANVIL" },
    { x: 1515, y: 308, r: 2.5, label: "LEDGER" },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={52} letterSpacing={4.5} fill="#e8dfc8">CASE FILE - THE BREATHING BELLOWS</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && <g transform="translate(8 42) scale(0.24)"><ForgeBuilding x={0} y={0} s={1} frame={frame} /></g>}
            {i === 1 && <g transform="translate(-8 8) scale(0.35)"><BellowsUnit x={0} y={0} s={1} frame={frame} /></g>}
            {i === 2 && <g transform="translate(8 2) scale(0.36)"><AnvilUnit x={0} y={0} s={1} frame={frame} /></g>}
            {i === 3 && (
              <g transform="translate(0 2) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="SHOEING LEDGER" lines={["JAN 6, 1974 - CORBIN", "JAN 6, 2027 - COLD", "NEXT SMITH: ______"]} stamp="DO NOT ANSWER" />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={2} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={1.5} fill="#33261a">HARLAN MERCER&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">1. Never work the bellows after dark</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">2. Never lift iron warm in winter</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">3. Never answer the anvil&apos;s single ring</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={closing ? 29 : 32} letterSpacing={1.3} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "COLD-IRON MONUMENT FILED" : "DO NOT ANSWER THE RING"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const ForgeScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const orbit = frame * 0.013;
  const orbX = 760 + Math.cos(orbit) * 320;
  const orbY = 790 + Math.sin(orbit) * 58;
  const orbPulse = pulse(frame, 3.1);
  return (
    <Base frame={frame} dur={dur} kind="forge" fogOp={0.48} moonX={1510}>
      {/* Snowbound hollow lane curving toward Mercer Forge */}
      <path d="M-220,1040 Q280,920 620,825 Q960,745 1420,765 L1960,825 L1960,1120 L-220,1120 Z" fill="#90a5bc" opacity={0.86} />
      <path d="M-120,1025 Q340,910 695,845 Q980,795 1290,820" fill="none" stroke="#697f99" strokeWidth={24} opacity={0.45} />
      {/* Buried split-rail wooden fences on left flank */}
      {[120, 265, 410].map((fx, i) => (
        <g key={i}>
          <rect x={fx} y={725 - i * 16} width={16} height={125} fill="#2e231b" stroke="#120d09" strokeWidth={4} />
          <line x1={fx + 8} y1={752 - i * 16} x2={fx + 150} y2={738 - i * 16} stroke="#3b2d23" strokeWidth={12} />
          <line x1={fx + 8} y1={792 - i * 16} x2={fx + 150} y2={778 - i * 16} stroke="#33271e" strokeWidth={12} />
        </g>
      ))}
      {/* Shuttered fieldstone Mercer Forge with ice-capped chimney */}
      <ForgeBuilding x={1220} y={605} s={0.96} frame={frame} lit />
      {/* Solitary amber lantern glow circling the snowy yard outside with no figure */}
      <ellipse cx={orbX} cy={orbY + 52} rx={94} ry={22} fill="url(#amberGlow)" opacity={0.45 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={118} fill="url(#amberGlow)" opacity={0.84 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={22} fill="#ffe9b0" opacity={0.95 * orbPulse} />
      <circle cx={orbX} cy={orbY} r={10} fill="#ffffff" opacity={0.9} />
      {/* Surveyor's storm lantern in lower left */}
      <Lantern x={275} y={880} s={1.1} frame={frame} />
    </Base>
  );
};

const BellowsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="bellows" fogOp={0.44}>
    {/* Dark stone-and-timber blacksmith shop interior */}
    <rect x={100} y={82} width={1720} height={880} fill="#161412" stroke="#0b0908" strokeWidth={10} />
    {Array.from({ length: 16 }).map((_, i) => (
      <line key={i} x1={160 + i * 102} y1={82} x2={160 + i * 102} y2={962} stroke="#241e19" strokeWidth={4} opacity={0.72} />
    ))}
    {/* Flagstone interior floor */}
    <rect x={100} y={730} width={1720} height={232} fill="#252a32" stroke="#11151b" strokeWidth={6} />
    {[340, 620, 910, 1210, 1520].map((fx, i) => (
      <line key={i} x1={fx} y1={730} x2={fx - 45} y2={962} stroke="#161a21" strokeWidth={4} />
    ))}
    {/* Wide cold stone hearth and frosted brick hood on right */}
    <rect x={1150} y={485} width={610} height={275} fill="url(#fieldstone)" stroke="#11161d" strokeWidth={9} />
    <polygon points="1185,485 1295,120 1740,120 1740,485" fill="url(#hearthBrick)" stroke="#120d0b" strokeWidth={9} />
    {/* Banked frozen gray ash and frost crystals inside dead hearth */}
    <ellipse cx={1435} cy={492} rx={215} ry={42} fill="#5c6470" stroke="#222830" strokeWidth={5} />
    <ellipse cx={1435} cy={486} rx={165} ry={24} fill="#272c34" />
    <polygon points="1225,468 1245,442 1264,470" fill="#cde0f2" opacity={0.75} />
    <polygon points="1592,468 1612,438 1630,470" fill="#cde0f2" opacity={0.72} />
    {/* Great double-chambered leather bellows breathing on their own beside the cold hearth */}
    <BellowsUnit x={735} y={480} s={1.24} frame={frame} breathing />
    <Lantern x={275} y={870} s={1.08} frame={frame} />
  </Base>
);

const AnvilScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="anvil" fogOp={0.44}>
    {/* Shadowed forgehouse walls */}
    <rect x={100} y={85} width={1720} height={875} fill="#151413" stroke="#0a0908" strokeWidth={10} />
    {/* Frosted front shuttered window on left */}
    <rect x={175} y={195} width={220} height={275} fill="#132942" stroke="#0c0a08" strokeWidth={9} />
    <line x1={285} y1={195} x2={285} y2={470} stroke="#0c0a08" strokeWidth={6} />
    <line x1={175} y1={332} x2={395} y2={332} stroke="#0c0a08" strokeWidth={6} />
    {/* Cedar wall hammer rack on far right — every hammer hanging UNTOUCHED in frost */}
    <rect x={1360} y={245} width={385} height={26} fill="#3c2b1e" stroke="#140e0a" strokeWidth={5} />
    {[1415, 1505, 1595, 1685].map((hx, i) => (
      <g key={i} transform={`translate(${hx} 271)`}>
        <line x1={0} y1={0} x2={0} y2={165 + (i === 3 ? 45 : 0)} stroke="#5e462f" strokeWidth={12} strokeLinecap="round" />
        <rect x={-32 - (i === 3 ? 10 : 0)} y={-18} width={64 + (i === 3 ? 20 : 0)} height={34} rx={4} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={4} />
        <rect x={-28} y={-18} width={56} height={8} fill="#cce0f2" opacity={0.62} />
      </g>
    ))}
    {/* Flagstone floor around the oak anvil stump */}
    <polygon points="100,960 1820,960 1755,705 165,705" fill="#262c36" stroke="#10141a" strokeWidth={7} />
    {[420, 760, 1110, 1450].map((fx, i) => (
      <line key={i} x1={fx} y1={705} x2={fx + (i - 1.5) * 70} y2={960} stroke="#161b22" strokeWidth={4} />
    ))}
    {/* Subtle vibration ripple in dust around stump base */}
    <ellipse cx={895} cy={875} rx={275 + Math.sin(frame * 0.08) * 14} ry={46} fill="none" stroke="#9db2c7" strokeWidth={4} opacity={0.35} />
    {/* Massive 200-lb wrought-iron anvil on white-oak stump — no hammer near it */}
    <AnvilUnit x={895} y={555} s={1.18} frame={frame} />
    <Lantern x={305} y={875} s={1.08} frame={frame} />
  </Base>
);

const HorseshoeScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const rnd = mulberry32(529);
  const coals = Array.from({ length: 44 }, () => ({
    x: 615 + rnd() * 690,
    y: 445 + rnd() * 255,
    rx: 22 + rnd() * 34,
    ry: 14 + rnd() * 20,
    rot: rnd() * 180,
  }));
  return (
    <Base frame={frame} dur={dur} kind="horseshoe" fogOp={0.42}>
      {/* Masonry stone hearth table framing the firepot */}
      <rect x={125} y={110} width={1670} height={840} fill="url(#hearthBrick)" stroke="#0d0a09" strokeWidth={10} />
      {/* Frost-rimmed stone border around the firepot */}
      <ellipse cx={960} cy={565} rx={485} ry={255} fill="#252c35" stroke="#465363" strokeWidth={18} />
      <ellipse cx={960} cy={565} rx={455} ry={232} fill="#14181f" stroke="#b8cde0" strokeWidth={5} strokeDasharray="34 22" opacity={0.85} />
      {/* Dead blackened coke, clinker, and frosted gray ash chunks */}
      {coals.map((c, i) => (
        <ellipse
          key={i}
          cx={c.x}
          cy={c.y}
          rx={c.rx}
          ry={c.ry}
          fill={i % 4 === 0 ? "#38404a" : "#181d24"}
          stroke="#0c0f14"
          strokeWidth={3}
          transform={`rotate(${c.rot} ${c.x} ${c.y})`}
        />
      ))}
      {/* Single half-turned iron horseshoe glowing steady dull red atop the dead coal */}
      <GlowingHorseshoe x={960} y={545} s={1.45} frame={frame} />
      {/* Blue-white frost crystals along cold outer hearth bricks */}
      {[340, 495, 1445, 1590].map((bx, i) => (
        <g key={i} opacity={0.72}>
          <polygon points={`${bx},270 ${bx + 22},235 ${bx + 44},272`} fill="url(#iceGrad)" />
          <polygon points={`${bx + 18},795 ${bx + 36},760 ${bx + 54},798`} fill="url(#iceGrad)" />
        </g>
      ))}
      <Lantern x={275} y={855} s={1.06} frame={frame} />
    </Base>
  );
};

const ForgehouseScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const printOp = 0.55 + 0.35 * Math.sin(frame * 0.045);
  const apronSway = Math.sin(frame * 0.032) * 2.4;
  return (
    <Base frame={frame} dur={dur} kind="forgehouse" fogOp={0.46}>
      {/* Wide shadowed forgehouse interior */}
      <rect x={105} y={88} width={1710} height={865} fill="#151412" stroke="#0a0908" strokeWidth={10} />
      {[330, 825, 1280, 1690].map((px, i) => (
        <rect key={i} x={px} y={88} width={44} height={865} fill="#2d261f" stroke="#120e0b" strokeWidth={5} />
      ))}
      {/* Hanging leather blacksmith apron stiffened with frost */}
      <g transform={`translate(1485 215) rotate(${apronSway})`}>
        <path d="M-38,0 L38,0 L72,270 L12,270 L8,180 L-8,180 L-12,270 L-72,270 Z" fill="url(#leatherGrad)" stroke="#120c08" strokeWidth={6} />
        <path d="M-32,0 Q0,-48 32,0" fill="none" stroke="#4a3122" strokeWidth={8} />
        <line x1={-56} y1={135} x2={56} y2={135} stroke="#a6bdd4" strokeWidth={3} opacity={0.45} />
      </g>
      {/* Hanging iron tongs, hoof rasps & bar stock on wall rack */}
      <rect x={925} y={248} width={310} height={24} fill="#36281c" stroke="#140e0a" strokeWidth={4} />
      {[975, 1055, 1140, 1205].map((tx, i) => (
        <g key={i} transform={`translate(${tx} 270)`}>
          <line x1={-8} y1={0} x2={-14} y2={175} stroke="#4e5866" strokeWidth={7} strokeLinecap="round" />
          <line x1={8} y1={0} x2={14} y2={175} stroke="#4e5866" strokeWidth={7} strokeLinecap="round" />
          <circle cx={0} cy={38} r={7} fill="#252c36" />
        </g>
      ))}
      {/* Stone flag floor */}
      <polygon points="105,953 1815,953 1760,715 160,715" fill="#242932" stroke="#101319" strokeWidth={6} />
      {/* Left stone hearth & faint red shoe glow */}
      <rect x={165} y={445} width={455} height={330} fill="url(#fieldstone)" stroke="#11161d" strokeWidth={9} />
      <polygon points="185,445 255,130 585,130 605,445" fill="url(#hearthBrick)" stroke="#120d0b" strokeWidth={8} />
      <circle cx={390} cy={455} r={115} fill="url(#emberGlow)" opacity={0.58 * pulse(frame, 1.4)} />
      {/* Clean pair of forging tongs laid neatly on stone hearth ledge as an invitation */}
      <g transform="translate(545 485) rotate(14)">
        <line x1={-78} y1={-8} x2={78} y2={12} stroke="#8f9dad" strokeWidth={7} strokeLinecap="round" />
        <line x1={-78} y1={12} x2={78} y2={-8} stroke="#6c7887" strokeWidth={7} strokeLinecap="round" />
        <circle cx={-12} cy={2} r={8} fill="#1d222b" />
      </g>
      {/* Iron-hooped oak slack tub frozen solid with black ice */}
      <g transform="translate(885 685)">
        <path d="M-128,-55 L-114,125 A114,32 0 0,0 114,125 L128,-55 Z" fill="url(#oakTimber)" stroke="#120d09" strokeWidth={8} />
        <path d="M-124,8 A124,32 0 0,0 124,8" fill="none" stroke="url(#ironMetal)" strokeWidth={11} />
        <path d="M-118,86 A118,32 0 0,0 118,86" fill="none" stroke="url(#ironMetal)" strokeWidth={11} />
        <ellipse cx={0} cy={-55} rx={128} ry={34} fill="url(#blackIce)" stroke="#4f6c8a" strokeWidth={6} />
        <path d="M-65,-58 L12,-46 L72,-62 M-18,-72 L12,-46 L35,-30" fill="none" stroke="#b5cfe8" strokeWidth={3} opacity={0.75} />
      </g>
      {/* Two soot-dark boot prints stopping neatly beside the frozen slack tub */}
      <g opacity={printOp}>
        <ellipse cx={1115} cy={835} rx={36} ry={15} fill="#0b0d11" stroke="#3c4452" strokeWidth={2} transform="rotate(-14 1115 835)" />
        <ellipse cx={1160} cy={825} rx={15} ry={12} fill="#0b0d11" stroke="#3c4452" strokeWidth={2} transform="rotate(-14 1160 825)" />
        <ellipse cx={1230} cy={868} rx={36} ry={15} fill="#0b0d11" stroke="#3c4452" strokeWidth={2} transform="rotate(-8 1230 868)" />
        <ellipse cx={1275} cy={862} rx={15} ry={12} fill="#0b0d11" stroke="#3c4452" strokeWidth={2} transform="rotate(-8 1275 862)" />
      </g>
      <Lantern x={1565} y={855} s={1.06} frame={frame} />
    </Base>
  );
};

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.38}>
    {/* Oil-stained oak blacksmith tally bench */}
    <rect x={140} y={130} width={1640} height={810} fill="#191410" stroke="#0c0907" strokeWidth={10} />
    <rect x={170} y={640} width={1580} height={290} fill="#2e2116" stroke="#120c08" strokeWidth={8} />
    <line x1={170} y1={720} x2={1750} y2={720} stroke="#1e150e" strokeWidth={4} />
    <line x1={170} y1={815} x2={1750} y2={815} stroke="#1e150e" strokeWidth={4} />
    {/* Open canvas-bound Mercer shoeing ledger */}
    <g transform="translate(725 485) rotate(-2)">
      <rect x={-460} y={-250} width={920} height={500} rx={12} fill="#3c2f24" stroke="#140e09" strokeWidth={8} />
      <rect x={-436} y={-230} width={432} height={460} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-230} width={432} height={460} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-230} x2={0} y2={230} stroke="#6e5e44" strokeWidth={7} />
      <text x={-220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={25} letterSpacing={1.8} fill="#33261a">MERCER SHOEING LEDGER</text>
      <text x={220} y={-178} textAnchor="middle" fontFamily="Georgia,serif" fontSize={25} letterSpacing={1.8} fill="#38414d">SOOT-DARK ENTRIES</text>
      {["NOV 1969 - 4 SHOES", "DEC 1971 - AXLE TIRE", "OCT 1973 - 6 SHOES", "JAN 6, 1974 - CORBIN", "FORGE SHUTTERED"].map((l, i) => (
        <g key={i}>
          <line x1={-405} y1={-118 + i * 64} x2={-35} y2={-118 + i * 64} stroke="#b3a37f" strokeWidth={2} />
          <text x={-398} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={23} fill={i >= 3 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["JAN 6, 1981 - UNSHOD", "JAN 6, 2004 - UNSHOD", "JAN 6, 2026 - UNSHOD", "JAN 6, 2027 - TONIGHT", "NEXT SMITH: _______"].map((l, i) => (
        <g key={i}>
          <line x1={35} y1={-118 + i * 64} x2={405} y2={-118 + i * 64} stroke="#b3a894" strokeWidth={2} />
          <text x={42} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={23} fill="#232933">{l}</text>
        </g>
      ))}
    </g>
    {/* Folded Harlan Mercer rules card weighted by an iron blacksmith fuller */}
    <g transform="translate(1455 470) rotate(3)">
      <rect x={-235} y={-195} width={470} height={390} rx={8} fill="url(#paper)" stroke="#4f402a" strokeWidth={5} />
      <text x={0} y={-132} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={2} fill="#33261a">THREE RULES</text>
      <line x1={-200} y1={-106} x2={200} y2={-106} stroke="#8a7a5c" strokeWidth={3} />
      <text x={-202} y={-44} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">1. Never work bellows after dark</text>
      <text x={-202} y={18} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">2. Never lift warm winter iron</text>
      <text x={-202} y={80} fontFamily="Georgia,serif" fontSize={23} fill="#2d334c">3. Never answer the anvil&apos;s ring</text>
      <text x={0} y={152} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} fill="#8c2b22">— HARLAN MERCER</text>
      {/* Heavy wrought-iron fuller tool pinning the top right corner */}
      <g transform="translate(95 -172) rotate(-12)">
        <rect x={-56} y={-24} width={112} height={46} rx={8} fill="url(#ironMetal)" stroke="#0d1117" strokeWidth={5} />
        <rect x={-18} y={22} width={36} height={34} rx={4} fill="url(#rustIron)" stroke="#0d1117" strokeWidth={4} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} fill="#b8c4d1">FULLER</text>
      </g>
    </g>
    <Lantern x={275} y={825} s={1.08} frame={frame} />
  </Base>
);

const EmbersScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const rnd = mulberry32(929);
  const motes = Array.from({ length: 28 }, () => ({ x: 260 + rnd() * 1380, y: 200 + rnd() * 680, r: 2 + rnd() * 3.5, ph: rnd() * 6.28 }));
  const tongShake = Math.sin(frame * 1.4) * 3.2;
  return (
    <Base frame={frame} dur={dur} kind="embers" fogOp={0.54}>
      {/* Dramatic deep-hour interior shot inside Mercer Forge */}
      <rect x={95} y={80} width={1730} height={880} fill="#121110" stroke="#090807" strokeWidth={10} />
      <polygon points="95,960 1825,960 1740,635 180,635" fill="#21252e" stroke="#0e1116" strokeWidth={7} />
      {/* Fierce red ember aura washing across the hearth and stone floor */}
      <circle cx={680} cy={520} r={420} fill="url(#emberGlow)" opacity={0.78 * flicker(frame, 5.2)} />
      {/* Rapidly heaving bellows on left */}
      <BellowsUnit x={355} y={465} s={0.86} frame={frame} breathing rapid />
      {/* Stone firepot glowing with ember veins and fierce cherry-red horseshoe */}
      <rect x={580} y={490} width={385} height={240} fill="url(#fieldstone)" stroke="#11161d" strokeWidth={8} />
      <ellipse cx={772} cy={496} rx={165} ry={38} fill="#261310" stroke="#6e170e" strokeWidth={6} />
      <GlowingHorseshoe x={772} y={472} s={0.74} frame={frame} intense />
      {/* Wrought-iron anvil ringing ONCE with expanding acoustic shock rings and no hammer */}
      <AnvilUnit x={1355} y={565} s={1.04} frame={frame} ringing />
      {/* Trembling forging tongs on masonry ledge beside the hearth */}
      <g transform={`translate(${995 + tongShake} 775) rotate(-18)`}>
        <line x1={-95} y1={-10} x2={95} y2={14} stroke="#9aa8b8" strokeWidth={9} strokeLinecap="round" />
        <line x1={-95} y1={14} x2={95} y2={-10} stroke="#6b7787" strokeWidth={9} strokeLinecap="round" />
        <circle cx={-16} cy={2} r={9} fill="#1d222b" />
      </g>
      {/* Swirling cold gray ash and faint red ember motes */}
      <g opacity={0.72}>
        {motes.map((m, i) => (
          <circle
            key={i}
            cx={m.x + Math.sin(frame * 0.03 + m.ph) * 20}
            cy={m.y - ((frame * 0.6 + i * 24) % 150)}
            r={m.r}
            fill={i % 3 === 0 ? "#ff7a3d" : "#d8e0ea"}
          />
        ))}
      </g>
      <Lantern x={265} y={875} s={1.04} frame={frame} />
    </Base>
  );
};

const ChimneyScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const orbPulse = pulse(frame, 4.4);
  return (
    <Base frame={frame} dur={dur} kind="chimney" fogOp={0.44} moonX={1520}>
      {/* Edge of snow-drifted pines in distance with hovering amber lantern watching */}
      <circle cx={1545} cy={635} r={105} fill="url(#amberGlow)" opacity={0.78 * orbPulse} />
      <circle cx={1545} cy={635} r={18} fill="#ffe9b0" opacity={0.94 * orbPulse} />
      {/* Side wall of stone forge on left */}
      <rect x={115} y={245} width={520} height={685} fill="url(#fieldstone)" stroke="#11161d" strokeWidth={9} />
      <polygon points="85,250 435,105 645,250" fill="#1e252e" stroke="#0d1117" strokeWidth={8} />
      <polygon points="75,244 435,94 655,244 635,260 435,120 95,260" fill="#cddbea" opacity={0.92} />
      {/* Towering exterior fieldstone chimney breast dominating center */}
      <rect x={635} y={85} width={455} height={850} fill="url(#fieldstone)" stroke="#11161d" strokeWidth={10} />
      {Array.from({ length: 13 }).map((_, r) => (
        <g key={r}>
          <line x1={640} y1={145 + r * 60} x2={1085} y2={145 + r * 60} stroke="#1a2029" strokeWidth={4} opacity={0.7} />
          <line x1={785 + (r % 2) * 120} y1={85 + r * 60} x2={785 + (r % 2) * 120} y2={145 + r * 60} stroke="#1a2029" strokeWidth={3.5} opacity={0.58} />
        </g>
      ))}
      {/* Solid winter ice cap and jagged bluish icicles sealing the flue top */}
      <rect x={610} y={64} width={505} height={36} rx={6} fill="#dbe9f7" stroke="#5b82ab" strokeWidth={5} />
      <polygon points="645,100 668,245 692,100" fill="url(#iceGrad)" opacity={0.9} />
      <polygon points="735,100 765,288 795,100" fill="url(#iceGrad)" opacity={0.92} />
      <polygon points="865,100 892,265 920,100" fill="url(#iceGrad)" opacity={0.88} />
      <polygon points="985,100 1012,235 1038,100" fill="url(#iceGrad)" opacity={0.9} />
      {/* Heavy exterior iron hearth-draft shutter bolted tightly closed */}
      <rect x={715} y={495} width={295} height={265} rx={6} fill="url(#ironMetal)" stroke="#0c1017" strokeWidth={9} />
      <rect x={742} y={525} width={241} height={205} fill="none" stroke="#4c5868" strokeWidth={4} />
      {/* Horizontal locking draft bar + county brass padlock */}
      <rect x={695} y={608} width={340} height={30} rx={4} fill="url(#rustIron)" stroke="#120c08" strokeWidth={6} />
      <g transform="translate(998 638)">
        <path d="M-18,-22 A18,20 0 0,1 18,-22 L18,4 L-18,4 Z" fill="none" stroke="#c8d6e6" strokeWidth={8} />
        <rect x={-26} y={0} width={52} height={54} rx={6} fill="url(#bronzeSeal)" stroke="#2e200c" strokeWidth={5} />
        <circle cx={0} cy={26} r={7} fill="#2e200c" />
      </g>
      {/* Wired stamped county Cold-Iron Monument bronze survey seal */}
      <g transform="translate(1152 678) rotate(-7)">
        <path d="M-128,-48 Q-48,-52 0,0" fill="none" stroke="#d5e2f0" strokeWidth={4.5} />
        <rect x={-76} y={0} width={152} height={74} rx={8} fill="url(#bronzeSeal)" stroke="#2b1e0c" strokeWidth={5} />
        <text x={0} y={32} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} fill="#1f1508">COUNTY SEAL</text>
        <text x={0} y={58} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} fill="#7a1f16">COLD-IRON</text>
      </g>
      <Lantern x={375} y={865} s={1.08} frame={frame} />
    </Base>
  );
};

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="certificate" dawn fogOp={0.28}>
    {/* Quiet silent stone Mercer Forge at pale steel-blue winter dawn — dark shutters, ice-capped chimney */}
    <ForgeBuilding x={495} y={665} s={0.68} frame={frame} lit={false} />
    {/* Closed Mercer shoeing ledger bound with wired county lead tag */}
    <g transform="translate(1035 775) rotate(-5)">
      <rect x={-180} y={-95} width={360} height={190} rx={10} fill="#36291f" stroke="#120c08" strokeWidth={7} />
      <line x1={-145} y1={-95} x2={-145} y2={95} stroke="#1f1610" strokeWidth={6} />
      <rect x={-110} y={-44} width={245} height={58} fill="none" stroke="#a33327" strokeWidth={5} />
      <text x={12} y={-6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} fill="#a33327">HEARTH RETIRED</text>
      {/* Wired silver county lead seal */}
      <path d="M180,-12 Q235,12 220,66" fill="none" stroke="#c8d6e6" strokeWidth={5} />
      <circle cx={218} cy={72} r={22} fill="#95a7ba" stroke="#2d3845" strokeWidth={5} />
      <text x={218} y={78} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} fill="#182029">VA</text>
    </g>
    {/* Official County Historic Trades Register filing designating Cold-Iron Monument */}
    <DocumentCard
      x={1360}
      y={445}
      s={0.96}
      rot={2}
      title="COUNTY HISTORIC REGISTER"
      lines={["CINDER HOLLOW, VIRGINIA", "MERCER STONE FORGE", "ANVIL: RETIRED PROPERTY"]}
      stamp="COLD-IRON MONUMENT"
      stampColor="#2f6630"
    />
    <Lantern x={270} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "forge": return <ForgeScene frame={frame} dur={dur} />;
      case "bellows": return <BellowsScene frame={frame} dur={dur} />;
      case "anvil": return <AnvilScene frame={frame} dur={dur} />;
      case "horseshoe": return <HorseshoeScene frame={frame} dur={dur} />;
      case "forgehouse": return <ForgehouseScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "embers": return <EmbersScene frame={frame} dur={dur} />;
      case "chimney": return <ChimneyScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <ForgeScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-forge.webp")} style={{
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
