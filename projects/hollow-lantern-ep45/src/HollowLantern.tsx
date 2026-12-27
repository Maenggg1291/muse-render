import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep45 — The Winter Tannery on Hide Creek Where the Vats Steam Without Hides.
// Night File 2.5D layered parallax fog/forest + shuttered oak-bark tannery in Caldwell County.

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
  tannery: [-26, 22, 12, -12, 1.01, 1.1],
  vatshed: [24, -22, -10, 12, 1.01, 1.095],
  creekice: [-22, 24, -12, 10, 1.02, 1.105],
  leatherstack: [22, -20, 10, -10, 1.01, 1.095],
  ledger: [-18, 18, -8, 10, 1.01, 1.085],
  rules: [18, -18, 12, -10, 1.01, 1.09],
  steaming: [-24, 24, 16, -16, 1.02, 1.115],
  vapors: [18, -20, -14, 14, 1.02, 1.105],
  contract: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.tannery;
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
      <stop offset="0%" stopColor="#262f3b" /><stop offset="50%" stopColor="#3a4554" /><stop offset="100%" stopColor="#1a212b" />
    </linearGradient>
    <linearGradient id="shedTimber" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#362417" /><stop offset="50%" stopColor="#5c3f28" /><stop offset="100%" stopColor="#21160e" />
    </linearGradient>
    <linearGradient id="shedFloor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#402f21" /><stop offset="52%" stopColor="#271c13" /><stop offset="100%" stopColor="#130d08" />
    </linearGradient>
    <linearGradient id="vatFrozen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1b2634" /><stop offset="55%" stopColor="#0f151f" /><stop offset="100%" stopColor="#070a0f" />
    </linearGradient>
    <linearGradient id="tanninLiquor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#c77a32" stopOpacity="0.92" /><stop offset="45%" stopColor="#5e3114" stopOpacity="0.94" /><stop offset="100%" stopColor="#1f0e06" stopOpacity="0.98" />
    </linearGradient>
    <linearGradient id="oakBark" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#523724" /><stop offset="55%" stopColor="#382315" /><stop offset="100%" stopColor="#1c110a" />
    </linearGradient>
    <linearGradient id="bootLeather" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#7a4224" /><stop offset="48%" stopColor="#522914" /><stop offset="100%" stopColor="#2a1308" />
    </linearGradient>
    <linearGradient id="creekIceGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#a7c0d8" /><stop offset="52%" stopColor="#7390ad" /><stop offset="100%" stopColor="#435d78" />
    </linearGradient>
    <linearGradient id="brickMasonry" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#6b3d30" /><stop offset="52%" stopColor="#4a2b24" /><stop offset="100%" stopColor="#291815" />
    </linearGradient>
    <linearGradient id="linenTag" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#eee3c8" /><stop offset="58%" stopColor="#d8c7a3" /><stop offset="100%" stopColor="#b59f75" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 45, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(145);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 245 }) => {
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
  const rnd = mulberry32(202745);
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
        <Layer cam={cam} depth={0.22}><PineBand seed={75} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={130} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep45 Hide Creek Winter Tannery Components ----------

const HideTag: React.FC<{ x: number; y: number; s?: number; rot?: number; line1?: string; line2?: string; blank?: boolean }> =
  ({ x, y, s = 1, rot = 0, line1 = "4TH WINTER REGT", line2 = "3RD RIDGE TROOP", blank = false }) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      {/* Looped waxed twine */}
      <path d="M0,-62 C-16,-94 18,-96 6,-62" fill="none" stroke="#c8b083" strokeWidth={3.2} strokeLinecap="round" />
      {/* Clipped-corner heavy linen hide tag */}
      <polygon points="-44,-60 44,-60 56,-44 56,56 -56,56 -56,-44" fill="url(#linenTag)" stroke="#4c3b23" strokeWidth={3.5} />
      {/* Brass reinforcement eyelet */}
      <circle cx={0} cy={-42} r={8.5} fill="url(#brassMetal)" stroke="#2b1e0a" strokeWidth={2.5} />
      <circle cx={0} cy={-42} r={3.5} fill="#18120c" />
      {blank ? (
        <g>
          <line x1={-38} y1={-6} x2={38} y2={-6} stroke="#78664b" strokeWidth={2} />
          <line x1={-38} y1={16} x2={38} y2={16} stroke="#78664b" strokeWidth={2} />
          <line x1={-30} y1={36} x2={30} y2={36} stroke="#78664b" strokeWidth={2} />
        </g>
      ) : (
        <g>
          <line x1={-40} y1={-18} x2={40} y2={-18} stroke="#8f7c5e" strokeWidth={1.8} />
          <text x={0} y={4} textAnchor="middle" fontFamily="Georgia,serif" fontSize={10.5} letterSpacing={0.6} fill="#1d1814">{line1}</text>
          <text x={0} y={24} textAnchor="middle" fontFamily="Georgia,serif" fontSize={9.5} letterSpacing={0.5} fill="#3a2f24">{line2}</text>
          <text x={0} y={44} textAnchor="middle" fontFamily="Georgia,serif" fontSize={8.5} letterSpacing={0.7} fill="#6e2b20">C-62 • 1911</text>
        </g>
      )}
    </g>
  );

const TanningVat: React.FC<{ x: number; y: number; w?: number; h?: number; steaming?: boolean; wet?: boolean; frame: number }> =
  ({ x, y, w = 380, h = 112, steaming = false, wet = false, frame }) => {
    const hum = steaming ? flicker(frame, x * 0.02 + 1.4) : 1;
    const rnd = mulberry32(4500 + Math.round(Math.abs(x)));
    const plumes = Array.from({ length: 8 }, () => ({
      ox: (rnd() - 0.5) * w * 0.72,
      rx: 30 + rnd() * 34,
      ry: 16 + rnd() * 18,
      sp: 1.35 + rnd() * 1.35,
      ph: rnd() * 90,
    }));
    const bubbles = Array.from({ length: 12 }, () => ({
      bx: (rnd() - 0.5) * w * 0.72,
      by: -h * 0.12 + (rnd() - 0.5) * 26,
      ph: rnd() * 40,
      mr: 5 + rnd() * 6,
    }));
    return (
      <g transform={`translate(${x} ${y})`}>
        {steaming && (
          <g>
            <ellipse cx={0} cy={-h * 1.15} rx={w * 0.68} ry={h * 1.5} fill="url(#amberGlow)" opacity={0.44 * hum} />
            <g filter="url(#blur14)" opacity={0.6 * hum}>
              {plumes.map((p, i) => {
                const t = ((frame * p.sp + p.ph) % 100) / 100;
                const py = -h * 0.35 - t * 225;
                const px = p.ox + Math.sin(frame * 0.03 + i) * 18;
                return (
                  <ellipse
                    key={i}
                    cx={px}
                    cy={py}
                    rx={p.rx * (0.7 + t * 0.9)}
                    ry={p.ry * (0.7 + t * 0.85)}
                    fill={i % 2 === 0 ? "#ffd899" : "#c79e72"}
                    opacity={(1 - t) * 0.82}
                  />
                );
              })}
            </g>
          </g>
        )}
        {/* Outer sunken oak cribbing rim flush with dark vat-house floor */}
        <polygon
          points={`${-w / 2},${-h * 0.48} ${w / 2},${-h * 0.48} ${w * 0.56},${h * 0.52} ${-w * 0.56},${h * 0.52}`}
          fill="url(#shedTimber)"
          stroke="#110b06"
          strokeWidth={6}
        />
        {/* Corner iron strap brackets on timber rim */}
        <rect x={-w * 0.52} y={-h * 0.48} width={22} height={18} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={2.5} />
        <rect x={w * 0.52 - 22} y={-h * 0.48} width={22} height={18} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={2.5} />
        <rect x={-w * 0.56} y={h * 0.34} width={24} height={18} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={2.5} />
        <rect x={w * 0.56 - 24} y={h * 0.34} width={24} height={18} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={2.5} />
        {/* Sunken vat interior cavity: dark bubbling oak-bark liquor vs frozen black empty pit */}
        <polygon
          points={`${-w * 0.43},${-h * 0.34} ${w * 0.43},${-h * 0.34} ${w * 0.47},${h * 0.34} ${-w * 0.47},${h * 0.34}`}
          fill={steaming ? "url(#tanninLiquor)" : "url(#vatFrozen)"}
          stroke="#0a0d12"
          strokeWidth={4.5}
        />
        {/* Inner sunken timber plank shadow line */}
        <line x1={-w * 0.43} y1={-h * 0.16} x2={w * 0.43} y2={-h * 0.16} stroke="#1a120b" strokeWidth={3} opacity={0.72} />
        {/* Black winter frost / rime crusting along vat rim */}
        <path
          d={`M${-w * 0.46},${-h * 0.42} Q${-w * 0.2},${-h * 0.49} 0,${-h * 0.44} Q${w * 0.24},${-h * 0.5} ${w * 0.46},${-h * 0.42}`}
          fill="none"
          stroke={wet || steaming ? "#c8dce8" : "#9ab0c7"}
          strokeWidth={6}
          strokeLinecap="round"
          opacity={0.74}
        />
        {/* Surface fracture lines when frozen black and empty */}
        {!steaming && (
          <g stroke="#5c7691" strokeWidth={2} opacity={0.48}>
            <path d={`M${-w * 0.28},-6 L${-w * 0.08},10 L${w * 0.14},-4`} fill="none" />
            <path d={`M${w * 0.02},6 L${w * 0.26},18`} fill="none" />
          </g>
        )}
        {/* Animated bubbling dark oak-bark liquor */}
        {steaming && bubbles.map((b, i) => {
          const t = ((frame * 1.35 + b.ph) % 36) / 36;
          return (
            <circle
              key={i}
              cx={b.bx}
              cy={b.by - t * 6}
              r={2.2 + t * b.mr}
              fill="none"
              stroke="#ffdca0"
              strokeWidth={2.2}
              opacity={(1 - t) * 0.86}
            />
          );
        })}
        {/* Fresh glistening dark chestnut droplets + thin mist when wet */}
        {wet && (
          <g>
            {[-0.34, -0.14, 0.1, 0.3].map((f, i) => (
              <circle key={i} cx={w * f} cy={h * 0.38 + (i % 2) * 5} r={4.2} fill="#a85c26" stroke="#f0c896" strokeWidth={1.2} opacity={0.92} />
            ))}
            <g filter="url(#blur14)" opacity={0.34 * pulse(frame, x * 0.01)}>
              <ellipse cx={-w * 0.16} cy={-h * 0.55 - ((frame * 0.6) % 36)} rx={48} ry={16} fill="#f2cf94" />
              <ellipse cx={w * 0.18} cy={-h * 0.72 - ((frame * 0.5 + 18) % 36)} rx={42} ry={14} fill="#dce8f5" />
            </g>
          </g>
        )}
      </g>
    );
  };

const CollapsedBarkShed: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {/* Dark mound of rotted oak bark resting underneath collapsed timbers */}
    <path d="M-195,95 Q-115,35 -10,55 Q95,28 190,95 Z" fill="url(#oakBark)" stroke="#140c06" strokeWidth={4} />
    {/* Buckled, snow-crushed bark shed frame and snapped ridge pole */}
    <rect x={-188} y={-22} width={22} height={118} fill="url(#shedTimber)" stroke="#120b06" strokeWidth={5} />
    <rect x={162} y={-8} width={22} height={104} fill="url(#shedTimber)" stroke="#120b06" strokeWidth={5} />
    <rect x={-26} y={24} width={20} height={72} transform="rotate(14 -16 60)" fill="url(#shedTimber)" stroke="#120b06" strokeWidth={4} />
    {/* V-shaped sagged roof beams collapsed under winter snow */}
    <polygon points="-212,-28 -18,38 198,-12 190,8 -18,56 -206,-10" fill="#1b222c" stroke="#0d1118" strokeWidth={6} />
    {/* Heavy blanket of drifted January snow crushing the roof */}
    <path d="M-216,-32 Q-112,-14 -18,32 Q88,6 202,-18 Q186,2 90,22 Q-18,48 -118,12 Q-192,-6 -216,-32 Z" fill="#d4e2f0" stroke="#99b0c7" strokeWidth={3} />
    <ellipse cx={-125} cy={96} rx={78} ry={14} fill="#cde0f0" opacity={0.85} />
    <ellipse cx={125} cy={98} rx={82} ry={15} fill="#cde0f0" opacity={0.85} />
  </g>
);

const LeatherRackStack: React.FC<{ x: number; y: number; s?: number; tiers?: number; unitLabel?: string; empty?: boolean }> =
  ({ x, y, s = 1, tiers = 4, unitLabel, empty = false }) => {
    const rw = 264;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Cedar curing rack upright posts & base frame */}
        <rect x={-rw / 2 - 14} y={-tiers * 48 - 40} width={20} height={tiers * 48 + 78} rx={3} fill="url(#shedTimber)" stroke="#110b06" strokeWidth={4.5} />
        <rect x={rw / 2 - 6} y={-tiers * 48 - 40} width={20} height={tiers * 48 + 78} rx={3} fill="url(#shedTimber)" stroke="#110b06" strokeWidth={4.5} />
        <rect x={-rw / 2 - 22} y={24} width={rw + 44} height={14} rx={3} fill="#4d3724" stroke="#110b06" strokeWidth={3.5} />
        {/* Horizontal cedar rack shelves + heavy folded dark russet winter boot leather bends */}
        {Array.from({ length: tiers }).map((_, r) => {
          const sy = 14 - r * 48;
          return (
            <g key={r}>
              <rect x={-rw / 2} y={sy} width={rw} height={10} rx={2} fill="#5c4028" stroke="#110b06" strokeWidth={3} />
              {!empty && (
                <g transform={`translate(0 ${sy})`}>
                  {/* Layered folded bends of oil-dressed dark russet winter boot leather */}
                  <rect x={-rw * 0.44} y={-28} width={rw * 0.88} height={28} rx={9} fill="url(#bootLeather)" stroke="#1a0b04" strokeWidth={3.5} />
                  <line x1={-rw * 0.42} y1={-19} x2={rw * 0.42} y2={-19} stroke="#9c5c34" strokeWidth={2.2} opacity={0.78} />
                  <line x1={-rw * 0.42} y1={-10} x2={rw * 0.42} y2={-10} stroke="#241006" strokeWidth={2.5} opacity={0.85} />
                  {/* Waxed twine bundle bindings */}
                  <line x1={-rw * 0.24} y1={-30} x2={-rw * 0.24} y2={2} stroke="#d4be92" strokeWidth={3} />
                  <line x1={rw * 0.24} y1={-30} x2={rw * 0.24} y2={2} stroke="#d4be92" strokeWidth={3} />
                  {/* Hanging linen hide tag on center-right bundle */}
                  {r % 2 === 1 && (
                    <g transform={`translate(${rw * 0.24} 16) scale(0.32)`}>
                      <HideTag x={0} y={0} rot={r === 1 ? -6 : 5} line1="4TH REGT" line2="BOOT LTHR" />
                    </g>
                  )}
                </g>
              )}
            </g>
          );
        })}
        {unitLabel && (
          <g transform={`translate(0 ${-tiers * 48 - 44})`}>
            <rect x={-108} y={-24} width={216} height={28} rx={4} fill="#231a12" stroke="#5c4228" strokeWidth={2.5} />
            <text x={0} y={-5} textAnchor="middle" fontFamily="Georgia,serif" fontSize={13.5} letterSpacing={1.2} fill="#f2d7a0">{unitLabel}</text>
          </g>
        )}
      </g>
    );
  };

const TanneryBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; sealed?: boolean; steaming?: boolean }> =
  ({ x, y, s, frame, lit = true, sealed = false, steaming = false }) => {
    const glow = pulse(frame, 1.8) * flicker(frame, 0.7);
    const rnd = mulberry32(4511);
    const roofSteam = Array.from({ length: 7 }, () => ({
      ox: -200 + rnd() * 260,
      rx: 38 + rnd() * 44,
      ry: 18 + rnd() * 20,
      sp: 1.1 + rnd() * 1.1,
      ph: rnd() * 90,
    }));
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Collapsed snow-crushed oak-bark shed on left flank */}
        <CollapsedBarkShed x={-525} y={42} s={0.94} />
        {/* Stone foundation piers & snowy yard apron */}
        {[-375, -195, -15, 165, 345].map((px, i) => (
          <rect key={i} x={px} y={134} width={58} height={74} fill="url(#granitePier)" stroke="#0d131b" strokeWidth={6} />
        ))}
        <rect x={-410} y={118} width={820} height={24} fill="url(#shedTimber)" stroke="#120b07" strokeWidth={6} />
        {/* Cold rime-capped brick boiler chimney at rear right */}
        <g transform="translate(268 -310)">
          <polygon points="-28,155 -28,-62 -10,-78 6,-56 26,-70 28,155" fill="url(#brickMasonry)" stroke="#160c0a" strokeWidth={6} />
          <path d="M-30,-62 L-10,-82 L6,-58 L28,-72 L28,-58 L-30,-48 Z" fill="#dce8f4" opacity={0.94} />
        </g>
        {/* Covered curing gallery extension on right */}
        <g transform="translate(295 20)">
          <rect x={-95} y={-110} width={220} height={208} fill="#14181e" stroke="#0c1016" strokeWidth={6} />
          {lit && <ellipse cx={12} cy={8} rx={115} ry={85} fill="url(#amberGlow)" opacity={0.34 * glow} />}
          <polygon points="-108,-108 138,-60 138,-44 -108,-90" fill="#18202b" stroke="#0c1016" strokeWidth={6} />
          <polygon points="-112,-116 144,-66 138,-56 -112,-104" fill="#d3e1ef" opacity={0.94} />
          <rect x={106} y={-52} width={22} height={150} fill="url(#shedTimber)" stroke="#100a06" strokeWidth={5} />
          <LeatherRackStack x={6} y={76} s={0.56} tiers={3} empty={!lit} />
        </g>
        {/* Main weathered board-and-batten vat-house body */}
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
        {/* Long raised louvered steam ridge vent along roof */}
        <g transform="translate(-70 -288)">
          {lit && <ellipse cx={0} cy={0} rx={215} ry={88} fill="url(#amberGlow)" opacity={0.64 * glow} />}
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
        {/* Cut utility wire hanging dead at left eave */}
        <g transform="translate(-398 -142)">
          <rect x={-16} y={-8} width={22} height={16} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={3} />
          <path d="M-14,4 C-38,18 -44,48 -26,64 C-10,76 -34,98 -18,118" fill="none" stroke="#171d26" strokeWidth={4.5} strokeLinecap="round" />
        </g>
        {/* Faded painted timber sign */}
        <rect x={-292} y={-146} width={444} height={38} fill="#212832" stroke="#0f141b" strokeWidth={3.5} />
        <text x={-70} y={-120} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} letterSpacing={2.4} fill="#d2d8de" opacity={0.88}>HIDE CREEK TANNERY</text>
        {/* Shuttered vat-house louver bay on left front */}
        <g transform="translate(-258 -16)">
          {lit && <ellipse cx={0} cy={0} rx={115} ry={120} fill="url(#amberGlow)" opacity={0.56 * glow} />}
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
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={24} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 10 148)">
        <rect x={-265} y={108} width={550} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={10} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1.1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep45 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "TANNERY", fs: 23, ls: 1.6 },
    { x: 775, y: 308, r: 2, label: "VATS", fs: 24, ls: 2.0 },
    { x: 1145, y: 335, r: -2, label: "LEDGER", fs: 24, ls: 1.8 },
    { x: 1515, y: 308, r: 2.5, label: "LEATHER", fs: 23, ls: 1.6 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={46} letterSpacing={3.5} fill="#e8dfc8">CASE FILE - VATS STEAM ALONE</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g transform="translate(22 42) scale(0.21)">
                <TanneryBuilding x={0} y={0} s={1} frame={frame} lit={!closing} sealed={closing} steaming={!closing} />
              </g>
            )}
            {i === 1 && (
              <g>
                <ellipse cx={0} cy={-16} rx={110} ry={95} fill="url(#amberGlow)" opacity={closing ? 0.14 : 0.44} />
                <TanningVat x={0} y={32} w={196} h={64} steaming={!closing} frame={frame} />
              </g>
            )}
            {i === 2 && (
              <g transform="translate(0 4) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="HIDE CREEK LEDGER" lines={["1911 BOOT-LEATHER BOND", "CONTRACT 62 UNFILLED", "WINTER ORDER OPEN"]} stamp="NEVER READ" />
              </g>
            )}
            {i === 3 && (
              <g>
                <ellipse cx={0} cy={-8} rx={115} ry={82} fill="url(#amberGlow)" opacity={closing ? 0.12 : 0.36 * pulse(frame, 1.5)} />
                <LeatherRackStack x={0} y={76} s={0.72} tiers={3} empty={closing} unitLabel={closing ? "BARE RACKS" : "4TH WINTER REGT"} />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={c.fs} letterSpacing={c.ls} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={28} letterSpacing={1.5} fill="#33261a">CLARA VENN&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">1. Never stir a vat with bare hands</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">2. Never read a hide tag aloud</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">3. Never step over a vat rim backward</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={1.3} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "CONTRACT RETIRED" : "NEVER READ A TAG ALOUD"}
        </text>
      </g>
      {/* Closing anthology detail: single blank dry linen hide tag on waxed twine beside left lantern */}
      {closing && (
        <g transform="translate(366 908)">
          <HideTag x={0} y={0} s={0.58} rot={18} blank />
        </g>
      )}
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const TanneryScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="tannery" fogOp={0.46} moonX={1580}>
    {/* Snowy hollow slopes + unbroken frozen Hide Creek winding across foreground */}
    <path d="M-240,865 Q380,785 960,745 Q1520,715 2140,805 L2140,1140 L-240,1140 Z" fill="#89a0b8" opacity={0.88} />
    <path d="M-220,965 Q380,910 920,940 Q1480,972 2140,895 L2140,1045 Q1480,1095 920,1048 Q380,1005 -220,1065 Z" fill="url(#creekIceGrad)" stroke="#3b536b" strokeWidth={5} />
    {/* Fine stress fractures across unbroken winter creek ice */}
    <path d="M220,975 L410,956 L580,982 M960,975 L1190,992 L1380,966 M1520,952 L1760,972" fill="none" stroke="#dbeaf7" strokeWidth={2.2} opacity={0.55} />
    {/* Warm amber bars spilling across untouched snow below vat-house */}
    <ellipse cx={1145} cy={820} rx={395} ry={52} fill="url(#amberGlow)" opacity={0.38 * pulse(frame, 1.4)} />
    {/* Untouched snow-drifted lane curving from Hide Creek Road */}
    <path d="M80,1095 Q420,940 760,810 L920,810 Q610,955 315,1105 Z" fill="#7c93ac" opacity={0.44} stroke="#364b63" strokeWidth={4} />
    {/* Leaning stripped utility pole on far left */}
    <g transform="translate(320 635) rotate(-7)">
      <rect x={-10} y={-220} width={20} height={310} fill="url(#shedTimber)" stroke="#110c08" strokeWidth={4} />
      <rect x={-52} y={-195} width={104} height={14} fill="#3c2a1b" stroke="#110c08" strokeWidth={3} />
      <path d="M-38,-181 Q-54,-112 -22,-66" fill="none" stroke="#18202a" strokeWidth={3.5} />
    </g>
    {/* Weathered Hide Creek Road signpost */}
    <g transform="translate(205 765)">
      <rect x={-10} y={-55} width={20} height={140} fill="url(#shedTimber)" stroke="#110c08" strokeWidth={4} />
      <rect x={-96} y={-42} width={192} height={36} rx={3} fill="#252c36" stroke="#0d1117" strokeWidth={4} />
      <text x={0} y={-18} textAnchor="middle" fontFamily="Georgia,serif" fontSize={15} letterSpacing={1.4} fill="#d2dae3">HIDE CREEK RD</text>
    </g>
    {/* Hero shuttered Hide Creek oak-bark tannery with collapsed bark shed & glowing louvers */}
    <TanneryBuilding x={1155} y={605} s={0.86} frame={frame} lit steaming />
    <Lantern x={285} y={890} s={1.1} frame={frame} />
  </Base>
);

const VatshedScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cadence = 0.5 + 0.5 * Math.sin(frame * 0.09);
  return (
    <Base frame={frame} dur={dur} kind="vatshed" fogOp={0.44} moonX={1485}>
      {/* Weathered exterior vat-house flank wall occupying left & center */}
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
        {/* Frost-locked wooden vat-house louver shutter on left */}
        <g transform="translate(-405 -15)">
          <rect x={-88} y={-210} width={176} height={420} fill="#252f3a" stroke="#0d1117" strokeWidth={7} />
          {Array.from({ length: 9 }).map((_, j) => (
            <line key={j} x1={-68} y1={-172 + j * 42} x2={68} y2={-172 + j * 42} stroke="#141a22" strokeWidth={6} />
          ))}
          <ellipse cx={72} cy={-126} rx={36} ry={16} fill="#cfe3f5" opacity={0.62} />
          <ellipse cx={72} cy={124} rx={36} ry={16} fill="#cfe3f5" opacity={0.62} />
        </g>
        {/* Split hemlock plank cutaway peering into amber-lit vat floor */}
        <g transform="translate(85 15)">
          <rect x={-320} y={-275} width={620} height={520} rx={10} fill="#0e131a" stroke="#dbe9f7" strokeWidth={6} />
          <ellipse cx={0} cy={-40} rx={340} ry={260} fill="url(#amberGlow)" opacity={0.44 + 0.16 * cadence} />
          {/* Empty overhead beamhouse hide-drying poles (zero hides hanging) */}
          <line x1={-285} y1={-178} x2={265} y2={-178} stroke="#45301f" strokeWidth={11} />
          <line x1={-285} y1={-124} x2={265} y2={-124} stroke="#362417" strokeWidth={9} />
          {/* Dark plank floor */}
          <polygon points="-316,240 296,240 230,30 -250,30" fill="url(#shedFloor)" stroke="#110b06" strokeWidth={4} />
          {/* Two rows of sunken timber tanning vats steaming and bubbling without hides */}
          <TanningVat x={-126} y={128} w={215} h={74} steaming frame={frame} />
          <TanningVat x={118} y={128} w={215} h={74} steaming frame={frame} />
          {/* Frost border along peek opening */}
          <path d="M-320,-275 L-220,-275 Q-275,-225 -320,-185 Z" fill="#dbe8f5" opacity={0.56} />
          <path d="M300,-275 L205,-275 Q260,-230 300,-190 Z" fill="#dbe8f5" opacity={0.52} />
        </g>
      </g>
      {/* Golden light spilled across exterior snow */}
      <ellipse cx={860} cy={955} rx={360} ry={46} fill="url(#amberGlow)" opacity={0.36 + 0.22 * cadence} />
      {/* Collapsed bark shed edge on far right */}
      <CollapsedBarkShed x={1625} y={760} s={0.78} />
      <Lantern x={245} y={890} s={1.08} frame={frame} />
    </Base>
  );
};

const CreekiceScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="creekice" fogOp={0.36}>
    {/* Freezing vat-house interior framing the rear open sluice shutter */}
    <rect x={70} y={40} width={1780} height={970} fill="#121417" stroke="#090705" strokeWidth={10} />
    {/* Rear open timber shutter overlooking unbroken frozen Hide Creek */}
    <g transform="translate(650 365)">
      <rect x={-465} y={-235} width={930} height={395} fill="#0d1c33" stroke="#362417" strokeWidth={14} />
      {/* Snowy willow banks and granite ledge */}
      <path d="M-460,55 Q-220,10 0,32 Q240,56 460,18 L460,155 L-460,155 Z" fill="#89a1b8" />
      {/* Thick unbroken winter creek ice sheet */}
      <path d="M-460,82 Q-160,58 140,76 Q310,88 460,64 L460,155 L-460,155 Z" fill="url(#creekIceGrad)" stroke="#3e5770" strokeWidth={4} />
      <path d="M-380,108 L-150,94 L45,114 L290,96 L420,118" fill="none" stroke="#e4f0fa" strokeWidth={2.5} opacity={0.62} />
      <path d="M-240,136 L-30,124 L195,142" fill="none" stroke="#d0e4f5" strokeWidth={2} opacity={0.5} />
      {/* Granite boulders snow-capped on far bank */}
      <polygon points="180,52 245,14 335,28 365,58" fill="url(#granitePier)" stroke="#111822" strokeWidth={4} />
      <path d="M190,46 Q250,10 335,26 Q285,32 190,46 Z" fill="#dce8f4" opacity={0.9} />
      {/* Open wooden shutters swung outward */}
      <rect x={-525} y={-242} width={60} height={410} fill="url(#shedTimber)" stroke="#100a06" strokeWidth={5} />
      <rect x={465} y={-242} width={60} height={410} fill="url(#shedTimber)" stroke="#100a06" strokeWidth={5} />
      <text x={0} y={-188} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} letterSpacing={2.2} fill="#cddbeb" opacity={0.86}>HIDE CREEK — UNBROKEN WINTER ICE</text>
    </g>
    {/* Wide plank vat-house floor */}
    <polygon points="70,990 1850,990 1560,555 360,555" fill="url(#shedFloor)" stroke="#0d0905" strokeWidth={7} />
    {/* Left: Bone-dry snow-choked timber intake flume & rime-locked iron headgate wheel */}
    <g transform="translate(520 680)">
      <polygon points="-220,-18 225,8 212,56 -210,30" fill="url(#shedTimber)" stroke="#110b06" strokeWidth={6} />
      <path d="M-195,-8 Q-80,-26 40,-10 Q135,-24 195,-4 L188,16 L-190,6 Z" fill="#d9e7f4" opacity={0.88} />
      {/* Frozen cast-iron headgate wheel */}
      <g transform="translate(-165 -68)">
        <rect x={-10} y={0} width={20} height={95} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
        <circle cx={0} cy={-26} r={54} fill="none" stroke="url(#ironMetal)" strokeWidth={13} />
        <circle cx={0} cy={-26} r={54} fill="none" stroke="#d2e4f5" strokeWidth={3.5} strokeDasharray="16 14" opacity={0.78} />
        {[0, 60, 120].map((a, idx) => (
          <line key={idx} x1={0} y1={-26 - 50} x2={0} y2={-26 + 50} transform={`rotate(${a} 0 -26)`} stroke="#36404d" strokeWidth={7} />
        ))}
        <circle cx={0} cy={-26} r={12} fill="#4b5666" stroke="#090c10" strokeWidth={3} />
      </g>
    </g>
    {/* Right: Nearest sunken tanning vat frozen black with fresh glistening chestnut droplets & thin mist */}
    <ellipse cx={1355} cy={650} rx={340} ry={180} fill="url(#amberGlow)" opacity={0.3 * pulse(frame, 2.2)} />
    <TanningVat x={1355} y={715} w={450} h={132} steaming={false} wet frame={frame} />
    <Lantern x={245} y={865} s={1.08} frame={frame} />
    <Lantern x={1675} y={865} s={1.08} frame={frame} />
  </Base>
);

const LeatherstackScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="leatherstack" fogOp={0.38} moonX={1520}>
    {/* Cold curing gallery beams and cedar rafters */}
    <rect x={110} y={65} width={1700} height={80} fill="url(#shedTimber)" stroke="#110a06" strokeWidth={8} />
    <rect x={155} y={140} width={54} height={740} fill="url(#shedTimber)" stroke="#110a06" strokeWidth={7} />
    <rect x={1710} y={140} width={54} height={740} fill="url(#shedTimber)" stroke="#110a06" strokeWidth={7} />
    {/* Plank gallery deck */}
    <rect x={90} y={760} width={1740} height={260} fill="url(#shedFloor)" stroke="#100a06" strokeWidth={8} />
    <ellipse cx={960} cy={595} rx={680} ry={265} fill="url(#amberGlow)" opacity={0.34 * pulse(frame, 2.5)} />
    {/* Three tidy cedar drying racks stacked with folded russet winter boot leather bends */}
    <LeatherRackStack x={515} y={720} s={1.04} tiers={4} unitLabel="4TH WINTER REGT" />
    <LeatherRackStack x={960} y={720} s={1.08} tiers={5} unitLabel="3RD RIDGE TROOP" />
    <LeatherRackStack x={1405} y={720} s={1.04} tiers={4} unitLabel="CALDWELL MILITIA" />
    {/* Foreground linen hide-tag stencil detail banner */}
    <g transform="translate(960 888)">
      <rect x={-430} y={-68} width={860} height={116} rx={8} fill="url(#linenTag)" stroke="#4c3419" strokeWidth={6} />
      <circle cx={-392} cy={-10} r={14} fill="url(#brassMetal)" stroke="#2b1e0a" strokeWidth={3.5} />
      <circle cx={-392} cy={-10} r={5} fill="#18120c" />
      <text x={-354} y={-14} fontFamily="Georgia,serif" fontSize={22.5} letterSpacing={1.3} fill="#1f1b16">CONTRACT 62 — CALDWELL CO. MILITIA RESERVE</text>
      <text x={-354} y={24} fontFamily="Georgia,serif" fontSize={19.5} fill="#4a3822">FINISHED WINTER BOOT LEATHER • TAGGED FOR DISBANDED UNIT</text>
    </g>
    <Lantern x={245} y={865} s={1.08} frame={frame} />
    <Lantern x={1675} y={865} s={1.08} frame={frame} />
  </Base>
);

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ledger" fogOp={0.36}>
    {/* Cramped foreman's tally booth & tannin-stained oak desktop */}
    <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={80} y1={115 + i * 52} x2={1840} y2={115 + i * 52} stroke="#231a13" strokeWidth={4} opacity={0.7} />
    ))}
    <rect x={120} y={625} width={1680} height={335} fill="url(#shedFloor)" stroke="#120b07" strokeWidth={8} />
    {/* Brass hide-stamp tray & worn bone slicker on upper left */}
    <g transform="translate(345 220) rotate(-5)">
      <rect x={-145} y={-64} width={290} height={128} rx={8} fill="url(#shedTimber)" stroke="#110b06" strokeWidth={6} />
      <rect x={-114} y={-36} width={228} height={72} rx={4} fill="url(#brassMetal)" stroke="#2b1e0a" strokeWidth={4} />
      <text x={0} y={8} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19} letterSpacing={2.1} fill="#2b1e0a">4TH WINTER REGT</text>
    </g>
    {/* Open canvas-bound Hide Creek Tannery Ledger */}
    <g transform="translate(740 505) rotate(-2)">
      <rect x={-468} y={-255} width={936} height={510} rx={12} fill="#2c241d" stroke="#120f0c" strokeWidth={8} />
      <rect x={-444} y={-235} width={440} height={470} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-235} width={440} height={470} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-235} x2={0} y2={235} stroke="#6e5e44" strokeWidth={7} />
      <text x={-222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19.5} letterSpacing={1.3} fill="#33261a">HIDE CREEK TANNERY LEDGER</text>
      <text x={222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19.5} letterSpacing={1.1} fill="#46566e">1911 BOOT-LEATHER CONTRACT</text>
      {["JAN 1954 - RUN RECEIVED", "JAN 1955 - RUN RECEIVED", "JAN 1956 - RUN RECEIVED", "JAN 19 1911 - CONTRACT 62", "COUNTY RELEASE: BLANK"].map((l, i) => (
        <g key={i}>
          <line x1={-412} y1={-120 + i * 65} x2={-36} y2={-120 + i * 65} stroke="#b3a37f" strokeWidth={2} />
          <text x={-404} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={20} fill={i >= 3 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["SIGNER: EDWARD HARGRAVE", "ORDER: 400 PAIRS LEATHER", "STATUS: LEGALLY OPEN", "BOND: UNRETIRED (1911)", "RELEASE: ________________"].map((l, i) => (
        <g key={i}>
          <line x1={36} y1={-120 + i * 65} x2={412} y2={-120 + i * 65} stroke="#b3a894" strokeWidth={2} />
          <text x={44} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={19.5} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Caldwell County Militia Highland Muster Map on right */}
    <g transform="translate(1485 520) rotate(6)">
      <rect x={-195} y={-150} width={390} height={300} rx={8} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-100} textAnchor="middle" fontFamily="Georgia,serif" fontSize={19.5} letterSpacing={1.2} fill="#33261a">CALDWELL CO. MUSTER MAP</text>
      <path d="M-150,48 Q-65,-38 15,-10 Q95,22 155,-26" fill="none" stroke="#476682" strokeWidth={5} />
      <path d="M-140,-16 Q-20,-64 135,-42" fill="none" stroke="#a33327" strokeWidth={3.5} strokeDasharray="8 6" />
      <circle cx={-52} cy={-24} r={9} fill="#a33327" />
      <circle cx={88} cy={-38} r={9} fill="#a33327" />
      <text x={0} y={118} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16.5} fill="#8c2b22">MILITIA UNIT DISBANDED (1916)</text>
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
      {/* Left: Back endpaper of ledger with Clara Venn's 1957 margin notes */}
      <g transform="translate(520 515) rotate(-4)">
        <rect x={-295} y={-270} width={590} height={540} rx={10} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={6} />
        <text x={0} y={-206} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={1.5} fill="#33261a">ENDPAPER NOTES — C. VENN</text>
        <line x1={-255} y1={-178} x2={255} y2={-178} stroke="#8a7a5c" strokeWidth={3} />
        {[
          "Jan 1957 — Father drained the last vat.",
          "1911 Contract 62 still sits legally open.",
          "Bare skin in liquor draws unfinished stock.",
          "Speaking a tag countersigns the muster.",
          "Never turn your back on an open pit.",
          "Tannery only knows an unretired order.",
        ].map((line, i) => (
          <g key={i}>
            <line x1={-255} y1={-108 + i * 62} x2={255} y2={-108 + i * 62} stroke="#b3a37f" strokeWidth={2} />
            <text x={-248} y={-120 + i * 62} fontFamily="Georgia,serif" fontSize={19} fill={i >= 4 ? "#8c2b22" : "#3a352c"}>{line}</text>
          </g>
        ))}
      </g>
      {/* Right: Yellowed Three Tannery Rules card weighted by brass hide-stamp */}
      <g transform="translate(1285 505) rotate(2.5)">
        <rect x={-370} y={-265} width={740} height={530} rx={10} fill="url(#paper)" stroke="#4f402a" strokeWidth={6} />
        <text x={0} y={-188} textAnchor="middle" fontFamily="Georgia,serif" fontSize={32} letterSpacing={2} fill="#33261a">THREE TANNERY RULES</text>
        <line x1={-325} y1={-156} x2={325} y2={-156} stroke="#8a7a5c" strokeWidth={3} />
        <text x={-322} y={-82} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">1. Never stir a vat with bare hands</text>
        <text x={-322} y={-2} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">2. Never read a hide tag aloud</text>
        <text x={-322} y={78} fontFamily="Georgia,serif" fontSize={23.5} fill="#2d334c">3. Never step over a vat rim backward</text>
        <g transform="rotate(-5 0 175)">
          <rect x={-305} y={132} width={610} height={82} fill="none" stroke="#a33327" strokeWidth={7} />
          <text x={0} y={184} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={1.3} fill="#a33327">NEVER READ A TAG ALOUD</text>
        </g>
        {/* Tarnished brass hide-stamp resting across top-right corner */}
        <g transform="translate(245 -212) rotate(24)">
          <rect x={-78} y={-16} width={120} height={32} rx={6} fill="url(#brassMetal)" stroke="#2b1e0a" strokeWidth={4} />
          <rect x={36} y={-28} width={38} height={56} rx={5} fill="url(#shedTimber)" stroke="#1b1108" strokeWidth={4} />
          <text x={-18} y={5} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#2b1e0a">C-62</text>
        </g>
      </g>
      <Lantern x={245} y={855} s={1.12} frame={frame} />
    </Base>
  );
};

const SteamingScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.9);
  const rnd = mulberry32(4508);
  const motes = Array.from({ length: 24 }, () => ({
    ox: 340 + rnd() * 1240,
    speed: 1.6 + rnd() * 2.4,
    phase: rnd() * 80,
    r: 2.2 + rnd() * 3.0,
  }));
  const tagDriftY = Math.sin(frame * 0.04) * 8;
  return (
    <Base frame={frame} dur={dur} kind="steaming" fogOp={0.42}>
      <rect x={70} y={40} width={1780} height={970} fill="#111010" stroke="#090604" strokeWidth={10} />
      {/* Rafters flushed deep lantern amber at midnight */}
      <ellipse cx={960} cy={290} rx={820} ry={340} fill="url(#amberGlow)" opacity={0.55 * glow} />
      {[-520, -180, 180, 520].map((rx, i) => (
        <line key={i} x1={960 + rx} y1={45} x2={960 + rx * 0.65} y2={360} stroke="#2e1d11" strokeWidth={22} opacity={0.85} />
      ))}
      {/* Bare overhead hide-drying beams (empty of raw hides) */}
      <line x1={260} y1={245} x2={1660} y2={245} stroke="#362417" strokeWidth={14} />
      <line x1={320} y1={315} x2={1600} y2={315} stroke="#2a1b10" strokeWidth={10} />
      {/* Vat-house plank floor & narrow central catwalk */}
      <polygon points="70,990 1850,990 1540,545 380,545" fill="url(#shedFloor)" stroke="#0e0905" strokeWidth={7} />
      {/* Three sunken timber tanning vats steaming and bubbling violently with dark oak-bark liquor */}
      <TanningVat x={510} y={695} w={365} h={110} steaming frame={frame} />
      <TanningVat x={960} y={695} w={390} h={116} steaming frame={frame} />
      <TanningVat x={1410} y={695} w={365} h={110} steaming frame={frame} />
      {/* Narrow foreground timber walkway */}
      <rect x={160} y={835} width={1600} height={95} fill="url(#shedTimber)" stroke="#100a06" strokeWidth={7} />
      {/* Stray linen hide tag drifted face up near walkway edge */}
      <HideTag x={1150} y={878 + tagDriftY * 0.25} s={0.72} rot={-18} line1="4TH WINTER REGT" line2="3RD RIDGE TROOP" />
      {/* Rising amber-tinted tannin vapor motes */}
      {motes.map((m, i) => {
        const t = ((frame * m.speed + m.phase) % 90) / 90;
        const my = 605 - t * 465;
        const mx = m.ox + Math.sin(frame * 0.04 + i) * 24;
        return <circle key={i} cx={mx} cy={my} r={m.r} fill={i % 2 === 0 ? "#ffe7b5" : "#d9b78c"} opacity={(1 - t) * 0.78} />;
      })}
      <Lantern x={215} y={875} s={1.08} frame={frame} />
      <Lantern x={1705} y={875} s={1.08} frame={frame} />
    </Base>
  );
};

const VaporsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.3);
  const pulseRing = (frame % 48) / 48;
  const pulseRing2 = ((frame + 16) % 48) / 48;
  const rnd = mulberry32(4509);
  const vaporClouds = Array.from({ length: 10 }, () => ({
    ox: -150 + rnd() * 300,
    rx: 55 + rnd() * 65,
    ry: 28 + rnd() * 34,
    sp: 1.4 + rnd() * 1.3,
    ph: rnd() * 90,
  }));
  return (
    <Base frame={frame} dur={dur} kind="vapors" fogOp={0.4}>
      {/* Exterior weathered vat-house cedar wall */}
      <rect x={70} y={40} width={1780} height={970} fill="url(#shedWallNight)" stroke="#0e131a" strokeWidth={10} />
      {Array.from({ length: 24 }).map((_, i) => (
        <line key={i} x1={120 + i * 74} y1={45} x2={120 + i * 74} y2={1005} stroke="#1a2029" strokeWidth={4.5} opacity={0.75} />
      ))}
      {/* Left-center glowing vat-house louvers pouring rhythmic amber-lit oak-bark vapor */}
      <g transform="translate(590 440)">
        <ellipse cx={0} cy={0} rx={420} ry={340} fill="url(#amberGlow)" opacity={0.62 * glow} />
        <rect x={-210} y={-230} width={420} height={460} rx={8} fill="#1d242e" stroke="#0c1016" strokeWidth={8} />
        {Array.from({ length: 8 }).map((_, j) => (
          <rect key={j} x={-182} y={-190 + j * 52} width={364} height={26} rx={3} fill="url(#amberSlit)" opacity={0.92 * glow} />
        ))}
        {/* Rising billows of amber tannin vapor */}
        <g filter="url(#blur14)" opacity={0.62 * glow}>
          {vaporClouds.map((vc, idx) => {
            const t = ((frame * vc.sp + vc.ph) % 100) / 100;
            return (
              <ellipse
                key={idx}
                cx={vc.ox + Math.sin(frame * 0.025 + idx) * 26}
                cy={40 - t * 340}
                rx={vc.rx * (0.7 + t * 0.9)}
                ry={vc.ry * (0.7 + t * 0.85)}
                fill={idx % 2 === 0 ? "#ffe0a3" : "#d9e7f5"}
                opacity={(1 - t) * 0.85}
              />
            );
          })}
        </g>
        {/* Slow rhythmic vapor rings */}
        <ellipse cx={0} cy={0} rx={110 + pulseRing * 210} ry={85 + pulseRing * 165} fill="none" stroke="#ffe7b0" strokeWidth={4} opacity={(1 - pulseRing) * 0.62} />
        <ellipse cx={0} cy={0} rx={110 + pulseRing2 * 210} ry={85 + pulseRing2 * 165} fill="none" stroke="#ffb84d" strokeWidth={3} opacity={(1 - pulseRing2) * 0.45} />
        <text x={0} y={282} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={3.4} fill="#ffd996" opacity={0.85 * glow}>STEAM • BUBBLE • SETTLE</text>
      </g>
      {/* Right-center bolted exterior cast-iron county inspection box with stamped Reclassification Order */}
      <g transform="translate(1355 485)">
        <rect x={-320} y={-280} width={640} height={560} rx={12} fill="url(#ironMetal)" stroke="#090c11" strokeWidth={10} />
        <text x={0} y={-228} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={2.4} fill="#c9d5e2">COUNTY INSPECTION BOX</text>
        <g transform="translate(0 18)">
          <rect x={-278} y={-215} width={556} height={425} rx={6} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
          <text x={0} y={-162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.2} fill="#2b2116">HERITAGE RECLASSIFICATION</text>
          <line x1={-245} y1={-138} x2={245} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
          <text x={-236} y={-90} fontFamily="Georgia,serif" fontSize={20.5} fill="#2d334c">SITE: HIDE CREEK TANNERY</text>
          <text x={-236} y={-40} fontFamily="Georgia,serif" fontSize={20.5} fill="#2d334c">1911 CONTRACT 62: RETIRED</text>
          <text x={-236} y={10} fontFamily="Georgia,serif" fontSize={19.5} fill="#2d334c">CLASS: DECOMMISSIONED LANDMARK</text>
          <text x={-236} y={60} fontFamily="Georgia,serif" fontSize={20} fill="#2f6630">ZERO LEATHER DUE • UNIT DISBANDED</text>
          <g transform="rotate(-5 -15 135)">
            <rect x={-215} y={100} width={410} height={68} fill="none" stroke="#2f6630" strokeWidth={6} />
            <text x={-10} y={144} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1.6} fill="#2f6630">CONTRACT RETIRED</text>
          </g>
        </g>
        {/* Heavy brass latch */}
        <rect x={286} y={-30} width={44} height={74} rx={6} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
      </g>
      {/* Snowy threshold step + Martin's leather survey satchel & brass seal */}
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
    {/* Calm snow-blanketed Hide Creek hollow at pale pewter dawn */}
    <path d="M-220,835 Q540,795 1120,840 Q1580,875 2120,820 L2120,1140 L-220,1140 Z" fill="#8b9db0" opacity={0.88} />
    {/* Quiet unlit, dark tannery at dawn with sealed exterior county inspection box */}
    <TanneryBuilding x={535} y={655} s={0.58} frame={frame} lit={false} sealed steaming={false} />
    {/* Dawn survey inset showing frozen dry vat & bare cedar racks */}
    <g transform="translate(970 775) rotate(-3)">
      <rect x={-184} y={-112} width={368} height={224} rx={10} fill="#1b2430" stroke="#475569" strokeWidth={6} />
      <g transform="translate(-72 16) scale(0.42)">
        <TanningVat x={0} y={0} w={290} h={92} steaming={false} frame={frame} />
      </g>
      <g transform="translate(72 34) scale(0.42)">
        <LeatherRackStack x={0} y={0} tiers={3} empty />
      </g>
      <text x={0} y={-64} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} letterSpacing={1.1} fill="#cbd5e1">FROZEN VATS &amp; BARE RACKS</text>
      <text x={0} y={90} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16.5} letterSpacing={1.1} fill="#94a3b8">ZERO LEATHER AT DAWN</text>
      <g transform="translate(148 -88)">
        <circle cx={0} cy={0} r={34} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5d7b0" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Caldwell County Contract Retirement Certificate */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="CALDWELL COUNTY REGISTER"
      lines={["HIDE CREEK OAK-BARK TANNERY", "RECLASSIFIED: HISTORIC LANDMARK", "1911 BOOT-LEATHER ORDER RETIRED"]}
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
      case "tannery": return <TanneryScene frame={frame} dur={dur} />;
      case "vatshed": return <VatshedScene frame={frame} dur={dur} />;
      case "creekice": return <CreekiceScene frame={frame} dur={dur} />;
      case "leatherstack": return <LeatherstackScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "rules": return <RulesScene frame={frame} dur={dur} />;
      case "steaming": return <SteamingScene frame={frame} dur={dur} />;
      case "vapors": return <VaporsScene frame={frame} dur={dur} />;
      case "contract": return <ContractScene frame={frame} dur={dur} />;
      default: return <TanneryScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-tannery.webp")} style={{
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
