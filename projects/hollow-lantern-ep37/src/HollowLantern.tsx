import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep37 — The Winter Boathouse on Loon Lake Where the Oars Row in the Dark.
// Night File 2.5D layered parallax fog/forest + weathered cedar winter boathouse on frozen Loon Lake, Balsam County, Maine.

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
  boathouse: [-24, 22, 12, -12, 1.01, 1.1],
  lakeshore: [26, -24, -10, 12, 1.01, 1.095],
  boat: [-20, 22, -12, 10, 1.02, 1.11],
  oars: [22, -22, 10, -10, 1.01, 1.095],
  logbook: [-18, 18, -8, 10, 1.01, 1.085],
  rules: [18, -18, 12, -10, 1.01, 1.09],
  lanterns: [-22, 22, 18, -16, 1.02, 1.11],
  launch: [16, -18, -14, 14, 1.02, 1.11],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.boathouse;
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
    <radialGradient id="waterGlint" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#4d7ca8" stopOpacity="0.65" /><stop offset="55%" stopColor="#1b3552" stopOpacity="0.35" /><stop offset="100%" stopColor="#0a1624" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="cedarShingle" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#26201a" /><stop offset="50%" stopColor="#3d342b" /><stop offset="100%" stopColor="#1a1511" />
    </linearGradient>
    <linearGradient id="cedarTimber" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#322317" /><stop offset="50%" stopColor="#5a3f28" /><stop offset="100%" stopColor="#22170e" />
    </linearGradient>
    <linearGradient id="skiffHull" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#704e32" /><stop offset="48%" stopColor="#4f3520" /><stop offset="100%" stopColor="#25180d" />
    </linearGradient>
    <linearGradient id="ashWood" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#6b5237" /><stop offset="50%" stopColor="#9c7b54" /><stop offset="100%" stopColor="#4a3723" />
    </linearGradient>
    <linearGradient id="wetAshBlade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#57412b" /><stop offset="55%" stopColor="#2c241e" /><stop offset="100%" stopColor="#162330" />
    </linearGradient>
    <linearGradient id="timberPlank" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4e3724" /><stop offset="52%" stopColor="#352417" /><stop offset="100%" stopColor="#1b120b" />
    </linearGradient>
    <linearGradient id="graniteStone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#434d59" /><stop offset="50%" stopColor="#2c3540" /><stop offset="100%" stopColor="#181f28" />
    </linearGradient>
    <linearGradient id="lakeIce" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#15263b" /><stop offset="48%" stopColor="#243e59" /><stop offset="100%" stopColor="#0d1a2a" />
    </linearGradient>
    <linearGradient id="boatWellDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#070e18" /><stop offset="55%" stopColor="#0d1b2c" /><stop offset="100%" stopColor="#04080f" />
    </linearGradient>
    <linearGradient id="warmAmberPane" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffd796" stopOpacity="0.88" /><stop offset="55%" stopColor="#ffb84d" stopOpacity="0.7" /><stop offset="100%" stopColor="#9c5c20" stopOpacity="0.76" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 37, n = 140, op = 0.84 }) => {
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 137 }) => {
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
  const rnd = mulberry32(202737);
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
        <Layer cam={cam} depth={0.52}><PineBand seed={113} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep37 Loon Lake Winter Boathouse Components ----------

const BoardedWindow: React.FC<{ x: number; y: number; w?: number; h?: number; lit?: boolean; intensity?: number; frame: number }> =
  ({ x, y, w = 118, h = 142, lit = true, intensity = 1, frame }) => {
    const breath = (0.72 + 0.28 * Math.sin(frame * 0.065 + x * 0.01)) * flicker(frame, x * 0.02) * intensity;
    return (
      <g transform={`translate(${x} ${y})`}>
        {lit && <ellipse cx={0} cy={0} rx={w * 1.4} ry={h * 1.15} fill="url(#amberGlow)" opacity={0.56 * breath} />}
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#141e2b" stroke="#110c08" strokeWidth={7} />
        {lit ? (
          <rect x={-w / 2 + 5} y={-h / 2 + 5} width={w - 10} height={h - 10} fill="url(#warmAmberPane)" opacity={0.94 * breath} />
        ) : (
          <rect x={-w / 2 + 5} y={-h / 2 + 5} width={w - 10} height={h - 10} fill="#1b2938" />
        )}
        {/* Horizontal nailed weathered boards with thin amber breathing gaps between planks */}
        {[-h * 0.34, -h * 0.11, h * 0.12, h * 0.35].map((by, i) => (
          <g key={i} transform={`rotate(${i % 2 === 0 ? -1.2 : 1.1} 0 ${by})`}>
            <rect x={-w / 2 - 8} y={by - h * 0.085} width={w + 16} height={h * 0.165} rx={2} fill="url(#cedarTimber)" stroke="#120b07" strokeWidth={4} />
            <circle cx={-w / 2 + 8} cy={by} r={3} fill="#0c0e12" />
            <circle cx={w / 2 - 8} cy={by} r={3} fill="#0c0e12" />
          </g>
        ))}
        {/* Snow sill */}
        <rect x={-w / 2 - 10} y={h / 2 - 2} width={w + 20} height={14} rx={2} fill="#cddbe8" stroke="#18202b" strokeWidth={3} />
      </g>
    );
  };

const ChainedRowboat: React.FC<{ x: number; y: number; scale?: number; frame: number; sway?: boolean; phase?: number }> =
  ({ x, y, scale = 1, frame, sway = false, phase = 0 }) => {
    const rot = sway ? Math.sin(frame * 0.045 + phase) * 3.6 : 0;
    const dx = sway ? Math.sin(frame * 0.045 + phase) * 6 : 0;
    return (
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        {/* Heavy overhead rack timber beam */}
        <rect x={-215} y={-118} width={430} height={24} rx={3} fill="url(#cedarTimber)" stroke="#110b06" strokeWidth={5} />
        {/* Iron chains & padlocks suspending the upside-down cedar hull */}
        <g transform={`translate(${dx} 0) rotate(${rot} 0 -106)`}>
          {[-125, 125].map((cx, i) => (
            <g key={i}>
              {[0, 1, 2, 3, 4].map((k) => (
                <ellipse key={k} cx={cx} cy={-94 + k * 19} rx={6} ry={11} fill="none" stroke="url(#ironMetal)" strokeWidth={4.5} />
              ))}
              {/* Heavy brass/iron padlock on winter rack chain */}
              <rect x={cx - 11} y={-14} width={22} height={22} rx={3} fill="url(#brassMetal)" stroke="#1d1407" strokeWidth={3} />
            </g>
          ))}
          {/* Upside-down lapstrake cedar rowboat hull */}
          <path d="M-195,52 Q-145,-34 0,-42 Q145,-34 195,52 Z" fill="url(#skiffHull)" stroke="#120b07" strokeWidth={7} />
          {/* Keel ridge & winter dust */}
          <path d="M-160,-10 Q0,-46 160,-10" fill="none" stroke="#c5d4e3" strokeWidth={4} opacity={0.48} />
          {/* Lapstrake planking curves */}
          <path d="M-178,18 Q0,-22 178,18" fill="none" stroke="#23160c" strokeWidth={3.5} opacity={0.8} />
          <path d="M-188,36 Q0,2 188,36" fill="none" stroke="#23160c" strokeWidth={3.5} opacity={0.8} />
          {/* Gunwale trim */}
          <rect x={-198} y={48} width={396} height={14} rx={4} fill="#2e1e12" stroke="#110a06" strokeWidth={4} />
        </g>
      </g>
    );
  };

const BrassOarlock: React.FC<{ x: number; y: number; scale?: number; frame: number; active?: boolean; speed?: number; phase?: number }> =
  ({ x, y, scale = 1, frame, active = true, speed = 0.085, phase = 0 }) => {
    const rock = active ? Math.sin(frame * speed + phase) * 26 : 0;
    return (
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        {/* Gunwale iron socket plate */}
        <rect x={-26} y={24} width={52} height={16} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={3.5} />
        <g transform={`rotate(${rock} 0 24)`}>
          {/* Brass stem */}
          <rect x={-6} y={-8} width={12} height={36} rx={3} fill="url(#brassMetal)" stroke="#241807" strokeWidth={3} />
          {/* U-shaped brass oarlock horns */}
          <path d="M-26,-48 C-26,-10 -12,-4 0,-4 C12,-4 26,-10 26,-48" fill="none" stroke="url(#brassMetal)" strokeWidth={13} strokeLinecap="round" />
          <path d="M-26,-48 C-26,-10 -12,-4 0,-4 C12,-4 26,-10 26,-48" fill="none" stroke="#241807" strokeWidth={3} strokeLinecap="round" />
        </g>
      </g>
    );
  };

const WetAshOar: React.FC<{ x: number; y: number; scale?: number; frame: number; dripping?: boolean; speed?: number; phase?: number }> =
  ({ x, y, scale = 1, frame, dripping = true, speed = 2.4, phase = 0 }) => {
    const drop1 = ((frame * speed + phase * 37) % 130);
    const drop2 = ((frame * speed + phase * 37 + 65) % 130);
    return (
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        {/* Carved ash oar grip & shaft */}
        <rect x={-7} y={-230} width={14} height={240} rx={6} fill="url(#ashWood)" stroke="#1b120b" strokeWidth={4} />
        {/* Leather collar wrap */}
        <rect x={-11} y={-105} width={22} height={34} rx={4} fill="#3c2415" stroke="#140c06" strokeWidth={3} />
        {/* Broad ash oar blade (darkened & glistening when wet) */}
        <path d="M-9,6 L-28,68 C-32,126 -24,174 0,180 C24,174 32,126 28,68 L9,6 Z" fill={dripping ? "url(#wetAshBlade)" : "url(#ashWood)"} stroke="#140d07" strokeWidth={5} />
        <line x1={0} y1={10} x2={0} y2={172} stroke="#2a1e14" strokeWidth={3} opacity={0.7} />
        {dripping && (
          <g>
            {/* Wet amber-lit water sheen down blade */}
            <path d="M-12,72 Q-4,122 -8,162" fill="none" stroke="#9ec5e6" strokeWidth={4} opacity={0.52} strokeLinecap="round" />
            <path d="M10,84 Q14,126 8,164" fill="none" stroke="#ffb84d" strokeWidth={3} opacity={0.42} strokeLinecap="round" />
            {/* Animated falling lake-water droplets */}
            <path d={`M0,${180 + drop1} Q-6,${190 + drop1} 0,${196 + drop1} Q6,${190 + drop1} 0,${180 + drop1} Z`} fill="#7ab0d9" opacity={1 - drop1 / 135} />
            <path d={`M6,${180 + drop2} Q1,${189 + drop2} 6,${194 + drop2} Q11,${189 + drop2} 6,${180 + drop2} Z`} fill="#a3cde8" opacity={0.85 * (1 - drop2 / 135)} />
          </g>
        )}
      </g>
    );
  };

const BoathouseBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; sealed?: boolean }> =
  ({ x, y, s, frame, lit = true, sealed = false }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Timber cribbing & granite lakeside pilings */}
      <rect x={-390} y={136} width={780} height={82} fill="url(#graniteStone)" stroke="#0e141c" strokeWidth={7} />
      {[-345, -210, -75, 60, 195, 315].map((px, i) => (
        <rect key={i} x={px} y={146} width={44} height={78} rx={3} fill="url(#cedarTimber)" stroke="#110c07" strokeWidth={4} />
      ))}
      {/* Main weathered cedar-shingle winter boathouse */}
      <rect x={-375} y={-165} width={750} height={305} fill="url(#cedarShingle)" stroke="#100c09" strokeWidth={9} />
      {Array.from({ length: 13 }).map((_, i) => (
        <line key={i} x1={-370} y1={-144 + i * 23} x2={370} y2={-144 + i * 23} stroke="#1a1410" strokeWidth={3} opacity={0.72} />
      ))}
      {/* Steep snow-laden gable roof */}
      <polygon points="-440,-160 0,-365 440,-160" fill="#1b1815" stroke="#0d0b09" strokeWidth={9} />
      <polygon points="-452,-166 0,-380 452,-166 422,-144 0,-344 -422,-144" fill="#d0deec" opacity={0.94} />
      {/* Roof ridge vent dormer */}
      <g transform="translate(0 -344)">
        <rect x={-46} y={-42} width={92} height={58} rx={4} fill="url(#cedarTimber)" stroke="#120c08" strokeWidth={6} />
        <polygon points="-60,-42 0,-74 60,-42" fill="#cddbea" stroke="#141a22" strokeWidth={5} />
        {[-24, -12, 0].map((ly, j) => (
          <line key={j} x1={-30} y1={ly} x2={30} y2={ly} stroke={lit ? "#ffb84d" : "#0e1217"} strokeWidth={4} opacity={lit ? 0.55 : 0.85} />
        ))}
      </g>
      {/* Faded painted timber landing frieze */}
      <rect x={-215} y={-148} width={430} height={36} fill="#1f1914" stroke="#110d0a" strokeWidth={3} />
      <text x={0} y={-123} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={3} fill="#c4bba6" opacity={0.8}>LOON LAKE BOATHOUSE</text>
      {/* Three boarded windows breathing amber light */}
      <BoardedWindow x={-235} y={-22} w={118} h={142} lit={lit} frame={frame} />
      <BoardedWindow x={55} y={-22} w={118} h={142} lit={lit} frame={frame} />
      <BoardedWindow x={245} y={-22} w={118} h={142} lit={lit} frame={frame} />
      {/* Landside plank service door + exterior iron county notice box */}
      <g transform="translate(-95 22)">
        <rect x={-52} y={-68} width={104} height={186} fill="url(#cedarTimber)" stroke="#120c08" strokeWidth={7} />
        <line x1={0} y1={-68} x2={0} y2={118} stroke="#140d08" strokeWidth={5} />
        <rect x={-38} y={14} width={76} height={12} rx={2} fill="url(#ironMetal)" />
        {/* Exterior iron notice box */}
        <g transform="translate(68 -14)">
          <rect x={-18} y={-24} width={36} height={48} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
          <rect x={-11} y={-16} width={22} height={32} fill={sealed ? "#e8dfc8" : "#2b3847"} />
          {sealed && <circle cx={0} cy={6} r={6} fill="#2f6630" />}
        </g>
      </g>
      {/* Raised timber porch deck & mooring cleat posts */}
      <rect x={-414} y={118} width={828} height={24} fill="url(#timberPlank)" stroke="#120b07" strokeWidth={6} />
      {[-370, 354].map((mx, j) => (
        <g key={j} transform={`translate(${mx} 88)`}>
          <rect x={-10} y={-18} width={20} height={54} rx={3} fill="url(#cedarTimber)" stroke="#110c08" strokeWidth={4} />
          <rect x={-18} y={-10} width={36} height={8} rx={2} fill="url(#ironMetal)" />
        </g>
      ))}
      {/* Porch steps */}
      <rect x={-162} y={142} width={134} height={20} fill="#402d1e" stroke="#110c08" strokeWidth={4} />
      <rect x={-176} y={162} width={162} height={22} fill="#362518" stroke="#110c08" strokeWidth={4} />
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
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 10 148)">
        <rect x={-265} y={108} width={550} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={10} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={27} letterSpacing={1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep37 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "BOATHOUSE", fs: 22, ls: 1.5 },
    { x: 775, y: 308, r: 2, label: "OARS", fs: 25, ls: 2.0 },
    { x: 1145, y: 335, r: -2, label: "LOGBOOK", fs: 23, ls: 1.6 },
    { x: 1515, y: 308, r: 2.5, label: "LANTERN", fs: 23, ls: 1.6 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={46} letterSpacing={3.5} fill="#e8dfc8">CASE FILE - OARS ROW IN DARK</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0d1c33" />
            {i === 0 && (
              <g transform="translate(0 40) scale(0.24)">
                <BoathouseBuilding x={0} y={0} s={1} frame={frame} lit={!closing} sealed={closing} />
              </g>
            )}
            {i === 1 && (
              <g>
                <ellipse cx={0} cy={10} rx={110} ry={90} fill="url(#amberGlow)" opacity={0.38} />
                <WetAshOar x={-48} y={-6} scale={0.44} frame={frame} dripping={!closing} phase={0.2} />
                <WetAshOar x={48} y={-6} scale={0.44} frame={frame} dripping={!closing} phase={1.7} />
                <BrassOarlock x={0} y={32} scale={0.78} frame={frame} active={!closing} />
              </g>
            )}
            {i === 2 && (
              <g transform="translate(0 4) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="LOON LAKE LOG" lines={["1908 SLIP CHARTER", "NOV 1984 RETURN BLANK", "WATCH UNCLOSED"]} stamp="DO NOT UNCHAIN" />
              </g>
            )}
            {i === 3 && (
              <g>
                <rect x={-126} y={36} width={252} height={78} fill="url(#boatWellDark)" />
                <line x1={0} y1={-108} x2={0} y2={-48} stroke="url(#ironMetal)" strokeWidth={6} />
                <Lantern x={0} y={0} s={0.72} frame={frame} />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={c.fs} letterSpacing={c.ls} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={29} letterSpacing={1.5} fill="#33261a">HANNAH CORWIN&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">1. Never unchain a hull from the winter racks</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">2. Never step in the water beneath the oars</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">3. Never hang a lantern over the boat well</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={29} letterSpacing={1.2} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "LANDING VACATED" : "DO NOT UNCHAIN THE HULLS"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const BoathouseScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="boathouse" fogOp={0.46} moonX={1580}>
    {/* Frozen Loon Lake cove stretching across lower right */}
    <path d="M920,820 Q1380,800 2120,850 L2120,1140 L790,1140 Z" fill="url(#lakeIce)" opacity={0.92} />
    <ellipse cx={1420} cy={900} rx={360} ry={46} fill="url(#amberGlow)" opacity={0.3 * pulse(frame, 1.4)} />
    {/* Snow-drifted cedar lane leading down to the landside porch */}
    <path d="M80,1080 Q440,940 740,815 L895,815 Q635,945 340,1100 Z" fill="#8ea4bc" opacity={0.45} stroke="#364b63" strokeWidth={4} />
    <ellipse cx={395} cy={925} rx={210} ry={34} fill="#c4d6e8" opacity={0.5} />
    {/* Weathered cedar cove sign post */}
    <g transform="translate(215 760)">
      <rect x={-10} y={-55} width={20} height={140} fill="url(#cedarTimber)" stroke="#110c08" strokeWidth={4} />
      <rect x={-64} y={-42} width={128} height={36} rx={3} fill="#2e2319" stroke="#110c08" strokeWidth={4} />
      <text x={0} y={-18} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16} letterSpacing={1.5} fill="#c8bfaa">LOON LAKE</text>
    </g>
    {/* Hero weathered winter boathouse */}
    <BoathouseBuilding x={1095} y={625} s={0.94} frame={frame} lit />
    <Lantern x={285} y={890} s={1.1} frame={frame} />
  </Base>
);

const LakeshoreScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cadence = 0.5 + 0.5 * Math.sin(frame * 0.09);
  return (
    <Base frame={frame} dur={dur} kind="lakeshore" fogOp={0.48} moonX={1485}>
      {/* Wide frozen expanse of Loon Lake locked shore to shore under black winter ice */}
      <path d="M-220,745 Q480,695 1040,735 Q1540,775 2120,705 L2120,1140 L-220,1140 Z" fill="url(#lakeIce)" stroke="#0d1826" strokeWidth={6} />
      {/* Ice stress cracks & wind-scoured snow ridges */}
      <path d="M160,865 L540,895 L820,855 L1220,915 L1640,865" fill="none" stroke="#8fb3d4" strokeWidth={3} opacity={0.42} />
      <path d="M480,960 L920,940 L1380,995" fill="none" stroke="#8fb3d4" strokeWidth={2.5} opacity={0.34} />
      <path d="M-220,715 Q360,685 830,735 L830,795 Q320,765 -220,795 Z" fill="#c7d8ea" opacity={0.72} />
      {/* Rhythmic pulsing amber window light across snow & dark lake ice in double-oared cadence */}
      <g opacity={0.42 + 0.36 * cadence} filter="url(#blur6)">
        {[830, 864, 900, 938, 976].map((ry, i) => (
          <ellipse
            key={i}
            cx={910 + Math.sin(frame * 0.04 + i) * 14}
            cy={ry}
            rx={185 - i * 16}
            ry={11}
            fill="#ffb84d"
            opacity={0.72 - i * 0.1}
          />
        ))}
      </g>
      {/* Left lakeside boathouse gable, granite footings, timber cribbing, and ice-locked double launch doors */}
      <g transform="translate(515 545)">
        <polygon points="-320,-240 0,-390 320,-240" fill="#1b1815" stroke="#0d0b09" strokeWidth={8} />
        <polygon points="-332,-244 0,-404 332,-244 304,-226 0,-372 -304,-226" fill="#d0deec" opacity={0.93} />
        <rect x={-295} y={-240} width={590} height={315} fill="url(#cedarShingle)" stroke="#100c09" strokeWidth={8} />
        {/* Boarded upper gable window breathing amber */}
        <BoardedWindow x={0} y={-145} w={132} h={116} lit frame={frame} />
        {/* Wide double lakeside launch doors bolted shut & frozen into shore ice */}
        <rect x={-160} y={-10} width={320} height={215} fill="url(#cedarTimber)" stroke="#110b06" strokeWidth={8} />
        <line x1={0} y1={-10} x2={0} y2={205} stroke="#0f0a06" strokeWidth={6} />
        {/* Hoarfrost-caked overhead iron slide track */}
        <rect x={-215} y={-24} width={430} height={18} rx={3} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={4} />
        <rect x={-205} y={-28} width={410} height={8} rx={3} fill="#e6f0fa" opacity={0.85} />
        {/* Heavy iron locking bar across double launch doors */}
        <rect x={-110} y={84} width={220} height={16} rx={3} fill="url(#ironMetal)" stroke="#080b0f" strokeWidth={3} />
        {/* Granite cribbing piers & thick shelf of shore ice locking door bottoms */}
        <rect x={-310} y={165} width={140} height={74} fill="url(#graniteStone)" stroke="#0c1118" strokeWidth={6} />
        <rect x={170} y={165} width={140} height={74} fill="url(#graniteStone)" stroke="#0c1118" strokeWidth={6} />
        <path d="M-210,192 Q-80,174 0,188 Q90,176 210,194 L220,235 L-220,235 Z" fill="#d2e4f5" opacity={0.86} stroke="#4e6985" strokeWidth={4} />
      </g>
      {/* Right shoreline ice-locked mooring pilings & frosted channel marker */}
      <g transform="translate(1450 690)">
        {[-120, -20, 95].map((px, i) => (
          <g key={i} transform={`translate(${px} ${i * 12})`}>
            <rect x={-18} y={-110} width={36} height={165} rx={6} fill="url(#cedarTimber)" stroke="#110b06" strokeWidth={5} />
            <ellipse cx={0} cy={-110} rx={20} ry={7} fill="#d7e4f0" opacity={0.9} />
            <ellipse cx={0} cy={52} rx={38} ry={10} fill="#c4d9ed" opacity={0.72} />
          </g>
        ))}
        <path d="M-105,-54 Q-60,-20 -25,-42 Q35,-12 85,-32" fill="none" stroke="#42362a" strokeWidth={7} />
      </g>
      <Lantern x={255} y={890} s={1.08} frame={frame} />
    </Base>
  );
};

const BoatScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 2.2);
  return (
    <Base frame={frame} dur={dur} kind="boat" fogOp={0.36}>
      {/* Cavernous timber boathouse interior */}
      <rect x={70} y={40} width={1780} height={970} fill="#140f0b" stroke="#090604" strokeWidth={10} />
      <polygon points="70,40 540,205 540,735 70,985" fill="url(#cedarShingle)" stroke="#0d0906" strokeWidth={7} />
      <polygon points="1850,40 1380,205 1380,735 1850,985" fill="url(#cedarShingle)" stroke="#0d0906" strokeWidth={7} />
      {/* Raised timber catwalks flanking the shadowed central boat well */}
      <polygon points="70,985 1850,985 1380,735 540,735" fill="url(#timberPlank)" stroke="#0d0805" strokeWidth={7} />
      {/* Dark frozen central boat well recess */}
      <polygon points="620,985 1300,985 1135,735 785,735" fill="url(#boatWellDark)" stroke="#120b06" strokeWidth={8} />
      <line x1={785} y1={735} x2={620} y2={985} stroke="#4e3724" strokeWidth={10} />
      <line x1={1135} y1={735} x2={1300} y2={985} stroke="#4e3724" strokeWidth={10} />
      {/* Far lakeside wall with boarded window & double launch bay doors */}
      <rect x={540} y={205} width={840} height={530} fill="#231a13" stroke="#0d0906" strokeWidth={7} />
      <BoardedWindow x={960} y={340} w={210} h={165} lit intensity={1.08} frame={frame} />
      <rect x={775} y={470} width={370} height={265} fill="url(#cedarTimber)" stroke="#100a06" strokeWidth={7} />
      <line x1={960} y1={470} x2={960} y2={735} stroke="#0f0a06" strokeWidth={6} />
      {/* Warm amber light spilling over the central boat well */}
      <ellipse cx={960} cy={610} rx={580} ry={220} fill="url(#amberGlow)" opacity={0.32 * glow} />
      {/* Exposed spruce ceiling rafters */}
      {[120, 200, 280].map((ry, i) => (
        <line key={i} x1={120 + i * 160} y1={ry} x2={1800 - i * 160} y2={ry} stroke="#2a1d13" strokeWidth={16 - i * 3} />
      ))}
      {/* Left & right chained rowboats motionless on winter timber racks */}
      <ChainedRowboat x={410} y={425} scale={0.68} frame={frame} sway={false} />
      <ChainedRowboat x={410} y={625} scale={0.78} frame={frame} sway={false} />
      <ChainedRowboat x={1510} y={425} scale={0.68} frame={frame} sway={false} />
      <ChainedRowboat x={1510} y={625} scale={0.78} frame={frame} sway={false} />
      {/* Center lapstrake cedar skiff chained upside down above the boat well — swaying gently */}
      <ChainedRowboat x={960} y={540} scale={1.18} frame={frame} sway phase={0.4} />
      {/* Silent iron slipway winch bolted beside right catwalk beam */}
      <g transform="translate(1415 840)">
        <rect x={-52} y={-44} width={104} height={74} rx={6} fill="url(#ironMetal)" stroke="#090c10" strokeWidth={5} />
        <circle cx={0} cy={-8} r={26} fill="#2b333e" stroke="#0c1016" strokeWidth={5} />
        <line x1={0} y1={-8} x2={38} y2={-44} stroke="url(#ironMetal)" strokeWidth={9} strokeLinecap="round" />
      </g>
      <Lantern x={245} y={865} s={1.08} frame={frame} />
    </Base>
  );
};

const OarsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 3.1);
  const ripple = (frame % 46) / 46;
  return (
    <Base frame={frame} dur={dur} kind="oars" fogOp={0.36}>
      {/* Timber inner boathouse wall & catwalk boards */}
      <rect x={70} y={40} width={1780} height={970} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
      {Array.from({ length: 13 }).map((_, i) => (
        <line key={i} x1={70} y1={100 + i * 52} x2={1850} y2={100 + i * 52} stroke="#241b14" strokeWidth={4} opacity={0.72} />
      ))}
      {/* Bone-dry pine catwalk floor */}
      <rect x={70} y={725} width={1780} height={285} fill="url(#timberPlank)" stroke="#100a06" strokeWidth={8} />
      {[780, 845, 915].map((fy, i) => (
        <line key={i} x1={70} y1={fy} x2={1850} y2={fy} stroke="#1a110a" strokeWidth={4} />
      ))}
      {/* Warm amber light illuminating the oar racks */}
      <ellipse cx={960} cy={520} rx={680} ry={290} fill="url(#amberGlow)" opacity={0.34 * glow} />
      {/* Horizontal notched cedar oar-rack beams */}
      <rect x={140} y={240} width={1640} height={28} rx={4} fill="url(#cedarTimber)" stroke="#110a06" strokeWidth={5} />
      <rect x={140} y={480} width={1640} height={32} rx={4} fill="url(#cedarTimber)" stroke="#110a06" strokeWidth={5} />
      {/* Row of racked upright wet ash oars dripping black lake water onto dry floorboards */}
      {[420, 680, 960, 1240, 1500].map((ox, i) => (
        <g key={i}>
          <WetAshOar x={ox} y={445} scale={1.16} frame={frame} dripping speed={2.5} phase={i * 0.7} />
          {/* Expanding dark wet lake-water puddles on bone-dry floorboards */}
          <ellipse cx={ox} cy={835} rx={78 + (i % 2) * 14} ry={16} fill="#0b1724" opacity={0.86} />
          <ellipse cx={ox} cy={835} rx={52} ry={9} fill="url(#waterGlint)" opacity={0.68} />
          <ellipse cx={ox} cy={835} rx={16 + ripple * 48} ry={3 + ripple * 9} fill="none" stroke="#9ec5e6" strokeWidth={2.5} opacity={(1 - ripple) * 0.65} />
        </g>
      ))}
      {/* Foreground catwalk rail with empty brass oarlocks pivoting in synchronized rowing rhythm */}
      <rect x={70} y={645} width={1780} height={30} fill="url(#cedarTimber)" stroke="#100a06" strokeWidth={6} />
      {[330, 580, 830, 1090, 1340, 1590].map((lx, i) => (
        <BrassOarlock key={i} x={lx} y={625} scale={1.18} frame={frame} active speed={0.09} phase={0} />
      ))}
      <Lantern x={245} y={865} s={1.08} frame={frame} />
    </Base>
  );
};

const LogbookScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="logbook" fogOp={0.36}>
    {/* Keeper's spruce cubby wall & slanted desk */}
    <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={80} y1={115 + i * 52} x2={1840} y2={115 + i * 52} stroke="#231a13" strokeWidth={4} opacity={0.7} />
    ))}
    <rect x={120} y={625} width={1680} height={335} fill="url(#timberPlank)" stroke="#120b07" strokeWidth={8} />
    <line x1={120} y1={720} x2={1800} y2={720} stroke="#21140b" strokeWidth={4} />
    <line x1={120} y1={825} x2={1800} y2={825} stroke="#21140b" strokeWidth={4} />
    {/* Latched cedar chart box behind desk */}
    <g transform="translate(345 240) rotate(-5)">
      <rect x={-130} y={-70} width={260} height={140} rx={8} fill="url(#cedarTimber)" stroke="#110b06" strokeWidth={6} />
      <line x1={-130} y1={-18} x2={130} y2={-18} stroke="#0d0804" strokeWidth={5} />
      <rect x={-20} y={-28} width={40} height={28} rx={3} fill="url(#brassMetal)" stroke="#1d1409" strokeWidth={3} />
    </g>
    {/* Open canvas-bound Loon Lake Boat-Landing Logbook */}
    <g transform="translate(740 505) rotate(-2)">
      <rect x={-468} y={-255} width={936} height={510} rx={12} fill="#2c2a24" stroke="#120f0c" strokeWidth={8} />
      <rect x={-444} y={-235} width={440} height={470} rx={4} fill="url(#parchment)" />
      <rect x={4} y={-235} width={440} height={470} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-235} x2={0} y2={235} stroke="#6e5e44" strokeWidth={7} />
      <text x={-222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={1.4} fill="#33261a">LOON LAKE LOGBOOK</text>
      <text x={222} y={-182} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} letterSpacing={1.3} fill="#46566e">1908 ROWING-LANDING CHARTER</text>
      {["NOV 1962 - SKIFFS RACKED", "NOV 1979 - SKIFFS RACKED", "NOV 1984 - GALE SHUTDOWN", "FINAL RETURN: BLANK", "CHARTER NEVER VACATED"].map((l, i) => (
        <g key={i}>
          <line x1={-412} y1={-120 + i * 65} x2={-36} y2={-120 + i * 65} stroke="#b3a37f" strokeWidth={2} />
          <text x={-404} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={21} fill={i >= 2 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {["SLIP NO. 1: LEGALLY OPEN", "ROWBOATS: CHAINED DRY", "OARLOCKS: ROWING UNISON", "DUTY: UNCLOSED WATCH", "CHECK-IN: _______________"].map((l, i) => (
        <g key={i}>
          <line x1={36} y1={-120 + i * 65} x2={412} y2={-120 + i * 65} stroke="#b3a894" strokeWidth={2} />
          <text x={44} y={-132 + i * 65} fontFamily="Georgia,serif" fontSize={20.5} fill="#364a6b">{l}</text>
        </g>
      ))}
    </g>
    {/* Rolled county shoreline map & brass dividers on right desk corner */}
    <g transform="translate(1485 520) rotate(6)">
      <rect x={-195} y={-150} width={390} height={300} rx={8} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-100} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.8} fill="#33261a">BALSAM CO. COVE PLAT</text>
      <path d="M-145,40 Q-50,-40 40,20 Q110,60 155,-20 L155,105 L-145,105 Z" fill="#29425e" opacity={0.42} stroke="#2a3d52" strokeWidth={3} />
      <circle cx={-12} cy={12} r={9} fill="#a33327" />
      <text x={-12} y={54} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} fill="#8c2b22">SLIP NO. 1 (ACTIVE)</text>
    </g>
    <Lantern x={275} y={830} s={1.08} frame={frame} />
  </Base>
);

const RulesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 4.1);
  return (
    <Base frame={frame} dur={dur} kind="rules" fogOp={0.34}>
      {/* Desk surface bathed in warm storm-lantern glow */}
      <rect x={80} y={50} width={1760} height={940} fill="#18120d" stroke="#0a0705" strokeWidth={10} />
      <rect x={110} y={130} width={1700} height={830} fill="url(#timberPlank)" stroke="#110a06" strokeWidth={8} />
      <ellipse cx={960} cy={490} rx={680} ry={340} fill="url(#amberGlow)" opacity={0.34 * glow} />
      {/* Left: Open back endpaper of logbook with Hannah Corwin's penciled margin notes */}
      <g transform="translate(520 515) rotate(-4)">
        <rect x={-295} y={-270} width={590} height={540} rx={10} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={6} />
        <text x={0} y={-206} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={1.8} fill="#33261a">ENDPAPER NOTES — H. CORWIN</text>
        <line x1={-255} y1={-178} x2={255} y2={-178} stroke="#8a7a5c" strokeWidth={3} />
        {[
          "Nov 1984 — Last padlock turned.",
          "Charter still lists Slip 1 open.",
          "Freeing a hull signals launch.",
          "Stepping in oar water binds boot.",
          "Light over well calls a passenger.",
          "Do not answer the old watch.",
        ].map((line, i) => (
          <g key={i}>
            <line x1={-255} y1={-108 + i * 62} x2={255} y2={-108 + i * 62} stroke="#b3a37f" strokeWidth={2} />
            <text x={-248} y={-120 + i * 62} fontFamily="Georgia,serif" fontSize={22} fill={i >= 4 ? "#8c2b22" : "#3a352c"}>{line}</text>
          </g>
        ))}
      </g>
      {/* Right: Large handwritten Three Rules card weighted by tarnished brass oarlock pin */}
      <g transform="translate(1285 505) rotate(2.5)">
        <rect x={-370} y={-265} width={740} height={530} rx={10} fill="url(#paper)" stroke="#4f402a" strokeWidth={6} />
        <text x={0} y={-188} textAnchor="middle" fontFamily="Georgia,serif" fontSize={36} letterSpacing={2.2} fill="#33261a">THREE BOATHOUSE RULES</text>
        <line x1={-325} y1={-156} x2={325} y2={-156} stroke="#8a7a5c" strokeWidth={3} />
        <text x={-322} y={-82} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">1. Never unchain a hull from the winter racks</text>
        <text x={-322} y={-2} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">2. Never step in the water beneath the oars</text>
        <text x={-322} y={78} fontFamily="Georgia,serif" fontSize={26} fill="#2d334c">3. Never hang a lantern over the boat well</text>
        <text x={0} y={185} textAnchor="middle" fontFamily="Georgia,serif" fontSize={28} letterSpacing={1.4} fill="#8c2b22">— HANNAH CORWIN, KEEPER</text>
        {/* Tarnished brass oarlock pin weighting the top-right corner */}
        <g transform="translate(235 -215) rotate(28)">
          <BrassOarlock x={0} y={0} scale={1.15} frame={frame} active={false} />
        </g>
      </g>
      <Lantern x={255} y={845} s={1.08} frame={frame} />
    </Base>
  );
};

const LanternsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.9);
  return (
    <Base frame={frame} dur={dur} kind="lanterns" fogOp={0.44}>
      {/* Wide dramatic perspective down the boathouse catwalk above the dark boat well */}
      <rect x={70} y={40} width={1780} height={970} fill="#120d09" stroke="#080604" strokeWidth={10} />
      <polygon points="70,40 530,210 530,720 70,985" fill="url(#cedarShingle)" stroke="#0c0805" strokeWidth={7} />
      <polygon points="1850,40 1390,210 1390,720 1850,985" fill="url(#cedarShingle)" stroke="#0c0805" strokeWidth={7} />
      <polygon points="70,985 1850,985 1390,720 530,720" fill="url(#timberPlank)" stroke="#0c0805" strokeWidth={7} />
      {/* Dark frozen central boat well glowing with eerie amber reflections from unseen landing lights */}
      <polygon points="560,985 1360,985 1145,720 775,720" fill="url(#boatWellDark)" stroke="#120b06" strokeWidth={8} />
      <ellipse cx={960} cy={835} rx={360} ry={115} fill="url(#amberGlow)" opacity={0.58 * glow} />
      {/* Far boarded lakeside window flaring bright amber */}
      <rect x={530} y={210} width={860} height={510} fill="#1f1711" stroke="#0d0906" strokeWidth={7} />
      <BoardedWindow x={960} y={395} w={270} h={210} lit intensity={1.25} frame={frame} />
      {/* Exposed crossbeams with rusted iron lantern hooks swinging in unison above the boat well */}
      {[160, 265, 370].map((ry, i) => {
        const swing = Math.sin(frame * 0.075 + i * 0.8) * 16;
        return (
          <g key={i}>
            <rect x={140 + i * 165} y={ry} width={1640 - i * 330} height={24 - i * 3} fill="url(#cedarTimber)" stroke="#0c0805" strokeWidth={4} />
            {/* Swinging iron lantern hook + ghostly amber beckoning halo */}
            <g transform={`translate(960 ${ry + 22}) rotate(${swing})`}>
              <line x1={0} y1={0} x2={0} y2={110 - i * 16} stroke="url(#ironMetal)" strokeWidth={7 - i} />
              <path d={`M0,${110 - i * 16} C0,${134 - i * 16} 24,${134 - i * 16} 24,${114 - i * 16}`} fill="none" stroke="url(#ironMetal)" strokeWidth={6 - i} strokeLinecap="round" />
              <circle cx={6} cy={128 - i * 16} r={88 - i * 14} fill="url(#amberGlow)" opacity={0.55 * glow} />
            </g>
          </g>
        );
      })}
      {/* Accelerating wet oars & fast-pivoting brass oarlocks along left & right catwalk edges */}
      <WetAshOar x={320} y={540} scale={0.95} frame={frame} dripping speed={4.4} phase={0.3} />
      <WetAshOar x={1600} y={540} scale={0.95} frame={frame} dripping speed={4.4} phase={1.4} />
      <BrassOarlock x={485} y={775} scale={1.1} frame={frame} active speed={0.18} />
      <BrassOarlock x={1435} y={775} scale={1.1} frame={frame} active speed={0.18} />
      {/* Caleb's own storm lantern clutched tight at lower left, kept strictly away from the central hooks */}
      <Lantern x={235} y={855} s={1.14} frame={frame} />
    </Base>
  );
};

const LaunchScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.3);
  const pulseRing = (frame % 46) / 46;
  return (
    <Base frame={frame} dur={dur} kind="launch" fogOp={0.4}>
      {/* Exterior landside boathouse cedar-shingle wall */}
      <rect x={70} y={40} width={1780} height={970} fill="url(#cedarShingle)" stroke="#0e0a07" strokeWidth={10} />
      {Array.from({ length: 15 }).map((_, i) => (
        <line key={i} x1={70} y1={95 + i * 58} x2={1850} y2={95 + i * 58} stroke="#19130e" strokeWidth={4} opacity={0.72} />
      ))}
      {/* Left-center glowing boarded launch window with straining rowing-stroke pulse rings */}
      <g transform="translate(595 450)">
        <ellipse cx={0} cy={0} rx={420} ry={340} fill="url(#amberGlow)" opacity={0.62 * glow} />
        <BoardedWindow x={0} y={0} w={560} h={490} lit intensity={1.18} frame={frame} />
        <ellipse cx={0} cy={12} rx={95 + pulseRing * 195} ry={65 + pulseRing * 135} fill="none" stroke="#ffe7b0" strokeWidth={4} opacity={(1 - pulseRing) * 0.65} />
      </g>
      {/* Right-center exterior bolted iron county notice box holding the embossed Landing Vacation filing */}
      <g transform="translate(1355 485)">
        <rect x={-320} y={-280} width={640} height={560} rx={12} fill="url(#ironMetal)" stroke="#090c11" strokeWidth={10} />
        <text x={0} y={-228} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={2.6} fill="#c9d5e2">EXTERIOR COUNTY NOTICE BOX</text>
        <g transform="translate(0 18)">
          <rect x={-278} y={-215} width={556} height={425} rx={6} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
          <text x={0} y={-162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.4} fill="#2b2116">LANDING VACATION CERTIFICATE</text>
          <line x1={-245} y1={-138} x2={245} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
          <text x={-236} y={-90} fontFamily="Georgia,serif" fontSize={21.5} fill="#2d334c">SITE: LOON LAKE BOATHOUSE</text>
          <text x={-236} y={-40} fontFamily="Georgia,serif" fontSize={21.5} fill="#2d334c">1908 SLIP CHARTER: REVOKED</text>
          <text x={-236} y={10} fontFamily="Georgia,serif" fontSize={21.5} fill="#2d334c">CLASS: DRY TIMBER STOREHOUSE</text>
          <text x={-236} y={60} fontFamily="Georgia,serif" fontSize={21.5} fill="#2f6630">ZERO WATER DUTY DECLARED</text>
          <g transform="rotate(-5 -15 135)">
            <rect x={-215} y={100} width={400} height={68} fill="none" stroke="#2f6630" strokeWidth={6} />
            <text x={-15} y={144} textAnchor="middle" fontFamily="Georgia,serif" fontSize={25} letterSpacing={1.4} fill="#2f6630">LANDING VACATED</text>
          </g>
        </g>
        <rect x={286} y={-30} width={44} height={74} rx={6} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
      </g>
      {/* Snowy porch rail foreground with Caleb's survey folio & brass county embosser */}
      <rect x={70} y={845} width={1780} height={165} fill="url(#timberPlank)" stroke="#120b07" strokeWidth={8} />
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
    {/* Frozen Loon Lake glinting steel-blue at calm pewter dawn */}
    <path d="M-220,835 Q540,795 1120,840 Q1580,875 2120,820 L2120,1140 L-220,1140 Z" fill="#5e768f" opacity={0.86} />
    {/* Quiet unlit, dark winter boathouse at dawn with sealed county notice box */}
    <BoathouseBuilding x={495} y={655} s={0.64} frame={frame} lit={false} sealed />
    {/* Dawn inspection inset showing motionless chained skiff & bone-dry ash oars */}
    <g transform="translate(970 775) rotate(-3)">
      <rect x={-178} y={-108} width={356} height={216} rx={10} fill="#1b2430" stroke="#475569" strokeWidth={6} />
      <ChainedRowboat x={-52} y={14} scale={0.34} frame={frame} sway={false} />
      <WetAshOar x={78} y={18} scale={0.34} frame={frame} dripping={false} />
      <BrassOarlock x={118} y={40} scale={0.55} frame={frame} active={false} />
      <text x={0} y={-62} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} letterSpacing={1.2} fill="#cbd5e1">STILL HULLS &amp; DRY OARS</text>
      <text x={0} y={88} textAnchor="middle" fontFamily="Georgia,serif" fontSize={16.5} letterSpacing={1.1} fill="#94a3b8">ZERO WATER AT DAWN</text>
      <g transform="translate(142 -84)">
        <circle cx={0} cy={0} r={34} fill="url(#copperMetal)" stroke="#2b170e" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5d7b0" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Balsam County Dry-Timber Reclassification Certificate */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="BALSAM COUNTY REGISTER"
      lines={["LOON LAKE BOATHOUSE PARCEL", "RECLASSIFIED: DRY TIMBER ARCHIVE", "1908 ROWING CHARTER VACATED"]}
      stamp="LANDING VACATED"
      stampColor="#2f6630"
    />
    <Lantern x={245} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "boathouse": return <BoathouseScene frame={frame} dur={dur} />;
      case "lakeshore": return <LakeshoreScene frame={frame} dur={dur} />;
      case "boat": return <BoatScene frame={frame} dur={dur} />;
      case "oars": return <OarsScene frame={frame} dur={dur} />;
      case "logbook": return <LogbookScene frame={frame} dur={dur} />;
      case "rules": return <RulesScene frame={frame} dur={dur} />;
      case "lanterns": return <LanternsScene frame={frame} dur={dur} />;
      case "launch": return <LaunchScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <BoathouseScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-boathouse.webp")} style={{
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
