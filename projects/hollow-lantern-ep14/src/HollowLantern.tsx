import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep14 — Kestrel Peak fire tower. Night File 2.5D fog/forest.
// Written by Muse after Neon + Hydrogen quota limits (17 Dec 2026).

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
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

type Cam = { x: number; y: number; z: number };
const CAMS: Record<string, [number, number, number, number, number, number]> = {
  // x0 x1 y0 y1 z0 z1  (different pan/zoom direction per beat)
  casewall: [-26, 22, 10, -8, 1.0, 1.06],
  forest: [30, -34, -6, 8, 1.02, 1.09],
  tower: [-20, 18, 14, -16, 1.0, 1.08],
  interior: [16, -14, -8, 6, 1.03, 1.1],
  logbook: [-12, 10, 8, -6, 1.04, 1.12],
  door: [18, -16, 10, -10, 1.0, 1.07],
  ridge: [-30, 26, -6, 8, 1.01, 1.08],
  stairs: [14, -18, -14, 12, 1.02, 1.09],
  radio: [-14, 12, 6, -8, 1.04, 1.11],
  lantern: [20, -20, 8, -10, 1.0, 1.07],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.forest;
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
      <stop offset="0%" stopColor="#27354d" /><stop offset="58%" stopColor="#5d6474" /><stop offset="100%" stopColor="#a08b74" />
    </linearGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.85" /><stop offset="45%" stopColor="#ff9a2e" stopOpacity="0.32" /><stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.5" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e9dfc8" /><stop offset="100%" stopColor="#cbbd9c" />
    </linearGradient>
    <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="blur14" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
    <filter id="blur28" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="28" /></filter>
  </defs>
);

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 7, n = 130, op = 0.8 }) => {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: n }, () => ({ x: rnd() * 2100 - 90, y: rnd() * 560 - 40, r: 0.8 + rnd() * 1.9, o: 0.25 + rnd() * 0.75 }));
  return <g opacity={op}>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe7f2" opacity={s.o} />)}</g>;
};
const Moon: React.FC<{ x?: number; y?: number; r?: number }> = ({ x = 1560, y = 168, r = 62 }) => (
  <g><circle cx={x} cy={y} r={r * 2.6} fill="url(#moonGlow)" /><circle cx={x} cy={y} r={r} fill="#e6ebf2" />
    <circle cx={x - r * 0.34} cy={y - r * 0.18} r={r * 0.16} fill="#c9d2de" opacity="0.7" />
    <circle cx={x + r * 0.28} cy={y + r * 0.34} r={r * 0.12} fill="#c9d2de" opacity="0.6" /></g>
);

// layered pine silhouette band
const PineBand: React.FC<{ seed: number; baseY: number; h: number; color: string; op?: number }> = ({ seed, baseY, h, color, op = 1 }) => {
  const rnd = mulberry32(seed);
  const trees: React.ReactNode[] = [];
  let x = -160;
  let i = 0;
  while (x < 2100) {
    const th = h * (0.62 + rnd() * 0.62);
    const tw = th * (0.34 + rnd() * 0.14);
    const cx = x + tw / 2;
    trees.push(
      <g key={i} fill={color}>
        <rect x={cx - 4} y={baseY - th * 0.16} width="8" height={th * 0.18} />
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
  ({ frame, y = 760, op = 0.5, speed = 0.55, tint = "#b9c9dc" }) => {
    const rnd = mulberry32(41);
    const blobs = Array.from({ length: 16 }, (_, i) => ({ bx: rnd() * 2400 - 300, by: y + (rnd() - 0.5) * 150, rx: 240 + rnd() * 380, ry: 34 + rnd() * 52, ph: rnd() * 6.28 }));
    return (
      <g filter="url(#blur28)" opacity={op}>
        {blobs.map((b, i) => {
          const drift = ((frame * speed * (0.7 + (i % 5) * 0.14) + b.ph * 120) % 2800) - 500;
          return <ellipse key={i} cx={b.bx + drift * 0.24} cy={b.by + Math.sin(frame * 0.01 + b.ph) * 12} rx={b.rx} ry={b.ry} fill={tint} />;
        })}
      </g>
    );
  };

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 99 }) => {
  const rnd = mulberry32(seed);
  const branches = Array.from({ length: 9 }, (_, i) => ({
    x: (i % 2 === 0 ? -60 + rnd() * 320 : 1660 + rnd() * 320), y: rnd() * 980, len: 260 + rnd() * 420,
    ang: (i % 2 === 0 ? 18 + rnd() * 30 : 132 + rnd() * 30), ph: rnd() * 6.28,
  }));
  return (
    <g filter="url(#blur6)" opacity="0.92">
      {branches.map((b, i) => {
        const sway = Math.sin(frame * 0.016 + b.ph) * 9;
        const rad = (b.ang * Math.PI) / 180;
        const x2 = b.x + Math.cos(rad) * b.len, y2 = b.y + Math.sin(rad) * b.len * 0.42 + sway;
        const needles = Array.from({ length: 13 }, (_, j) => {
          const t = j / 12, nx = b.x + (x2 - b.x) * t, ny = b.y + (y2 - b.y) * t;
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
      <circle cx="0" cy="0" r={150} fill="url(#amberGlow)" opacity={0.85 * p} />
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

// fire lookout tower: legs, zigzag stairs, glass cab
const Tower: React.FC<{ x: number; groundY: number; s?: number; frame: number; glow?: number; silhouette?: boolean }> =
  ({ x, groundY, s = 1, frame, glow = 1, silhouette = false }) => {
    const leg = silhouette ? "#0a1420" : "#2a1f16";
    const wood = silhouette ? "#0d1826" : "#3d2c1e";
    const cabH = 150, cabW = 300, topY = groundY - 640;
    const stairs: React.ReactNode[] = [];
    for (let f = 0; f < 5; f++) {
      const y0 = groundY - f * 98, y1 = y0 - 98;
      const dir = f % 2 === 0 ? 1 : -1;
      const x0 = x - dir * 118, x1 = x + dir * 118;
      stairs.push(<line key={`r${f}`} x1={x0} y1={y0} x2={x1} y2={y1} stroke={wood} strokeWidth="13" />);
      for (let st = 0; st <= 8; st++) {
        const t = st / 8;
        stairs.push(<line key={`s${f}-${st}`} x1={x0 + (x1 - x0) * t - 20} y1={y0 + (y1 - y0) * t} x2={x0 + (x1 - x0) * t + 20} y2={y0 + (y1 - y0) * t} stroke={wood} strokeWidth="7" />);
      }
      stairs.push(<line key={`h${f}`} x1={x0} y1={y0 - 52} x2={x1} y2={y1 - 52} stroke={wood} strokeWidth="6" opacity="0.85" />);
    }
    return (
      <g transform={`translate(${x} ${groundY}) scale(${s}) translate(${-x} ${-groundY})`}>
        <circle cx={x} cy={topY + cabH / 2} r={330} fill="url(#amberGlow)" opacity={0.75 * glow * pulse(frame, 2)} />
        {/* legs + cross braces */}
        <line x1={x - 150} y1={groundY} x2={x - 128} y2={topY + cabH} stroke={leg} strokeWidth="20" />
        <line x1={x + 150} y1={groundY} x2={x + 128} y2={topY + cabH} stroke={leg} strokeWidth="20" />
        <line x1={x - 62} y1={groundY} x2={x - 52} y2={topY + cabH} stroke={leg} strokeWidth="13" opacity="0.8" />
        <line x1={x + 62} y1={groundY} x2={x + 52} y2={topY + cabH} stroke={leg} strokeWidth="13" opacity="0.8" />
        {[0, 1, 2, 3].map((f) => (
          <g key={f} stroke={leg} strokeWidth="9" opacity="0.75">
            <line x1={x - 146 + f * 5} y1={groundY - f * 122} x2={x + 141 - f * 5} y2={groundY - (f + 1) * 122} />
            <line x1={x + 146 - f * 5} y1={groundY - f * 122} x2={x - 141 + f * 5} y2={groundY - (f + 1) * 122} />
          </g>
        ))}
        {stairs}
        {/* cab */}
        <rect x={x - cabW / 2 - 16} y={topY + cabH} width={cabW + 32} height="20" fill={wood} />
        <rect x={x - cabW / 2} y={topY} width={cabW} height={cabH} fill={silhouette ? "#101c2c" : "#57402a"} />
        {[-1, 0, 1].map((i) => (
          <rect key={i} x={x + i * 96 - 42} y={topY + 18} width="84" height="96" fill="#ffb84d" opacity={(0.5 + 0.42 * pulse(frame, i + 3)) * glow} stroke="#241a12" strokeWidth="6" />
        ))}
        {/* lookout silhouette in center pane */}
        <g fill="#1a120b" opacity={0.88 * glow}>
          <circle cx={x + 6} cy={topY + 62} r="17" />
          <path d={`M${x - 20},${topY + 114} Q${x + 6},${topY + 76} ${x + 32},${topY + 114} Z`} />
        </g>
        <polygon points={`${x - cabW / 2 - 34},${topY} ${x},${topY - 74} ${x + cabW / 2 + 34},${topY}`} fill={silhouette ? "#0a1420" : "#2e2116"} />
        <line x1={x} y1={topY - 74} x2={x} y2={topY - 118} stroke={leg} strokeWidth="6" />
        <circle cx={x} cy={topY - 122} r="6" fill="#ffb84d" opacity={pulse(frame, 5) * glow} />
      </g>
    );
  };

const SmokeColumn: React.FC<{ x: number; baseY: number; frame: number; s?: number }> = ({ x, baseY, frame, s = 1 }) => {
  const rnd = mulberry32(214);
  const puffs = Array.from({ length: 26 }, (_, i) => {
    const t = i / 25;
    return { cy: baseY - t * 560, r: 34 + t * 96, off: (rnd() - 0.5) * 46, ph: rnd() * 6.28, o: 0.34 - t * 0.16 };
  });
  return (
    <g transform={`translate(${x} ${baseY}) scale(${s}) translate(${-x} ${-baseY})`}>
      <ellipse cx={x} cy={baseY - 280} rx="210" ry="330" fill="#c7d2df" opacity="0.16" filter="url(#blur28)" />
      {puffs.map((p, i) => (
        <circle key={i} cx={x + p.off + Math.sin(frame * 0.012 + p.ph) * 10} cy={p.cy - ((frame * 0.35 + i * 22) % 44)} r={p.r} fill="#cfd9e6" opacity={p.o} filter="url(#blur14)" />
      ))}
      {/* darker shapes inside, facing the tower */}
      {[0.24, 0.44, 0.64].map((t, i) => (
        <g key={i} fill="#26344a" opacity="0.5" filter="url(#blur6)">
          <circle cx={x + (i - 1) * 44} cy={baseY - t * 560 - 34} r="17" />
          <path d={`M${x + (i - 1) * 44 - 24},${baseY - t * 560 + 52} Q${x + (i - 1) * 44},${baseY - t * 560 - 18} ${x + (i - 1) * 44 + 24},${baseY - t * 560 + 52} Z`} />
        </g>
      ))}
    </g>
  );
};

const TallFigure: React.FC<{ x: number; y: number; s?: number; op?: number }> = ({ x, y, s = 1, op = 0.9 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#050b13" opacity={op}>
    <circle cx="0" cy="-196" r="24" />
    <path d="M-30,0 Q-34,-140 -14,-172 L14,-172 Q34,-140 30,0 Q0,14 -30,0 Z" />
    <path d="M-16,-158 Q-72,-96 -64,-30 L-42,-26 Q-46,-88 -6,-132 Z" />
    <path d="M16,-158 Q74,-104 68,-38 L46,-34 Q44,-92 6,-132 Z" />
  </g>
);

const Sky: React.FC<{ dawn?: boolean }> = ({ dawn = false }) => (
  <g><rect x="-260" y="-160" width="2440" height="1400" fill={dawn ? "url(#dawn)" : "url(#sky)"} />
    {!dawn && <Stars />}</g>
);

// ---------- scenes ----------
const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cam = getCam("casewall", frame, dur);
  const cards = [
    { x: 300, y: 300, r: -4, label: "FIRE TOWER", kind: "tower" },
    { x: 640, y: 250, r: 3, label: "KESTREL PEAK", kind: "ridge" },
    { x: 980, y: 310, r: -2, label: "THE LOGBOOK", kind: "book" },
    { x: 1320, y: 250, r: 4, label: "BEARING 214", kind: "map" },
    { x: 1620, y: 320, r: -3, label: "PINE RIDGE", kind: "pines" },
  ];
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#10151f" />
      <rect x="-260" y="-160" width="2440" height="1400" fill="#1c2735" opacity="0.55" />
      <Layer cam={cam} depth={1}>
        <text x="960" y="152" textAnchor="middle" fontFamily="Georgia, serif" fontSize="64" letterSpacing="10" fill="#e8e2d0">CASE FILE — KESTREL PEAK</text>
        <line x1="420" y1="162" x2="1500" y2="162" stroke="#8a2f2b" strokeWidth="4" />
        {cards.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
            <rect x="-132" y="-118" width="264" height="300" fill="#e9e4d6" />
            <rect x="-114" y="-100" width="228" height="216" fill="#0d1c33" />
            {c.kind === "tower" && <g stroke="#3d2c1e" strokeWidth="7"><line x1="-58" y1="104" x2="-34" y2="-30" /><line x1="58" y1="104" x2="34" y2="-30" /><rect x="-52" y="-78" width="104" height="50" fill="#ffb84d" opacity="0.9" /><polygon points="-66,-78 0,-108 66,-78" fill="#2e2116" /></g>}
            {c.kind === "ridge" && <g><circle cx="62" cy="-58" r="24" fill="#e6ebf2" /><polygon points="-114,116 -30,-28 40,52 84,-6 114,116" fill="#12263c" /></g>}
            {c.kind === "book" && <g><rect x="-76" y="-72" width="152" height="168" fill="url(#paper)" stroke="#6b5a3e" strokeWidth="5" />{[0, 1, 2, 3, 4].map((j) => <line key={j} x1="-56" y1={-38 + j * 28} x2="56" y2={-38 + j * 28} stroke="#5a4a33" strokeWidth="4" opacity="0.7" />)}<text x="0" y="86" textAnchor="middle" fontFamily="Georgia, serif" fontSize="25" fill="#7a2d28">AUG 14</text></g>}
            {c.kind === "map" && <g><circle cx="0" cy="8" r="86" fill="none" stroke="#9db4cc" strokeWidth="4" /><circle cx="0" cy="8" r="52" fill="none" stroke="#9db4cc" strokeWidth="3" opacity="0.7" /><line x1="0" y1="8" x2="-64" y2="76" stroke="#c0392b" strokeWidth="6" /><text x="0" y="-84" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fill="#e8e2d0">214°</text></g>}
            {c.kind === "pines" && <g fill="#0a1a2c">{[-72, -24, 28, 76].map((px, j) => <polygon key={j} points={`${px},${-84 + (j % 2) * 22} ${px - 34},116 ${px + 34},116`} />)}</g>}
            <text x="0" y="156" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" letterSpacing="3" fill="#33302a">{c.label}</text>
            <circle cx="0" cy="-118" r="13" fill="#b03a32" /><circle cx="-4" cy="-122" r="4" fill="#e8a49e" />
          </g>
        ))}
        {/* red string */}
        <polyline points="300,182 640,132 980,192 1320,132 1620,202" fill="none" stroke="#b03a32" strokeWidth="4" opacity="0.85" />
        <polyline points="300,182 980,192 1620,202" fill="none" stroke="#b03a32" strokeWidth="3" opacity="0.5" />
        {/* rules note */}
        <g transform="translate(620 742) rotate(-2)">
          <rect x="-330" y="-118" width="660" height="236" fill="url(#paper)" />
          <text x="0" y="-66" textAnchor="middle" fontFamily="Georgia, serif" fontSize="34" fill="#4a3b26">THREE RULES — A. FINCH</text>
          <text x="0" y="-12" textAnchor="middle" fontFamily="Georgia, serif" fontSize="29" fill="#5a4a33">1. Log what the glass shows.</text>
          <text x="0" y="36" textAnchor="middle" fontFamily="Georgia, serif" fontSize="29" fill="#5a4a33">2. Never chase smoke you cannot smell.</text>
          <text x="0" y="84" textAnchor="middle" fontFamily="Georgia, serif" fontSize="29" fill="#5a4a33">3. Do not reply to your own call sign.</text>
        </g>
        <g transform={`translate(1400 742) rotate(${closing ? -7 : -5})`}>
          <rect x="-360" y="-62" width="720" height="124" fill="none" stroke="#b03a32" strokeWidth="7" opacity="0.9" />
          <text x="0" y="16" textAnchor="middle" fontFamily="Georgia, serif" fontSize="36" letterSpacing="3" fill="#c94f46">{closing ? "DO NOT REPLY" : "LOG WHAT THE GLASS SHOWS"}</text>
        </g>
        <Lantern x={176} y={880} s={0.95} frame={frame} />
        <Lantern x={1760} y={880} s={0.95} frame={frame} />
      </Layer>
      <Fog frame={frame} y={1000} op={0.22} speed={0.4} />
    </g>
  );
};

const ForestScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("forest", frame, dur);
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.15}><Moon x={340} y={170} r={56} /></Layer>
      <Layer cam={cam} depth={0.45}><PineBand seed={11} baseY={640} h={330} color="#16283e" op={0.9} /></Layer>
      <Layer cam={cam} depth={0.85}>
        <polygon points="700,1080 1010,660 1090,660 1330,1080" fill="#1d2733" />
        <polygon points="985,1080 1042,680 1062,680 1085,1080" fill="#2c3a49" opacity="0.8" />
        <Tower x={1470} groundY={700} s={0.52} frame={frame} />
        <PineBand seed={23} baseY={830} h={430} color="#0d1e30" />
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={720} op={0.42} /></Layer>
      <Layer cam={cam} depth={1.72} filter="url(#blur6)"><PineBand seed={37} baseY={1120} h={560} color="#050f1a" /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={51} /><Fog frame={frame} y={950} op={0.34} speed={0.8} /></Layer>
    </g>
  );
};

const TowerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("tower", frame, dur);
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.15}><Moon x={1620} y={160} r={64} /></Layer>
      <Layer cam={cam} depth={0.45}><PineBand seed={13} baseY={680} h={360} color="#15273d" op={0.92} /></Layer>
      <Layer cam={cam} depth={1}>
        <rect x="-220" y="980" width="2380" height="200" fill="#0a1826" />
        <Tower x={980} groundY={1000} s={0.94} frame={frame} />
        <Lantern x={700} y={930} s={0.8} frame={frame} />
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={800} op={0.4} /></Layer>
      <Layer cam={cam} depth={1.72}><PineBand seed={29} baseY={1160} h={430} color="#050f1a" /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={61} /><Fog frame={frame} y={980} op={0.3} speed={0.85} /></Layer>
    </g>
  );
};

const InteriorScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("interior", frame, dur);
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.45}><Moon x={1520} y={190} r={52} /><PineBand seed={17} baseY={620} h={300} color="#13253b" op={0.9} /></Layer>
      <Layer cam={cam} depth={1}>
        {/* cab window frame */}
        <rect x="120" y="70" width="1680" height="700" fill="none" stroke="#2e2116" strokeWidth="34" />
        {[0, 1, 2, 3].map((i) => <line key={i} x1={120 + i * 420} y1="70" x2={120 + i * 420} y2="770" stroke="#2e2116" strokeWidth="20" />)}
        <rect x="120" y="70" width="1680" height="700" fill="#b9c9dc" opacity="0.07" />
        {/* table with Osborne fire finder */}
        <rect x="330" y="800" width="1080" height="42" fill="#3d2c1e" />
        <rect x="400" y="842" width="36" height="240" fill="#2a1f16" /><rect x="1300" y="842" width="36" height="240" fill="#2a1f16" />
        <ellipse cx="820" cy="792" rx="330" ry="86" fill="url(#paper)" stroke="#6b5a3e" strokeWidth="6" />
        <ellipse cx="820" cy="792" rx="230" ry="58" fill="none" stroke="#8a7550" strokeWidth="3" opacity="0.8" />
        <ellipse cx="820" cy="792" rx="128" ry="32" fill="none" stroke="#8a7550" strokeWidth="3" opacity="0.7" />
        <line x1="820" y1="792" x2="598" y2="838" stroke="#b03a32" strokeWidth="7" />
        <circle cx="820" cy="792" r="17" fill="#57402a" />
        <g transform="translate(820 792) rotate(-168)"><rect x="-8" y="-196" width="16" height="120" fill="#57402a" /><rect x="-26" y="-214" width="52" height="26" fill="#3d2c1e" /></g>
        <text x="560" y="884" fontFamily="Georgia, serif" fontSize="34" fill="#7a2d28">214°</text>
        {/* open logbook */}
        <g transform="translate(1280 790) rotate(-3)">
          <path d="M0,0 Q-110,-26 -210,-6 L-210,74 Q-110,54 0,80 Q110,54 210,74 L210,-6 Q110,-26 0,0 Z" fill="url(#paper)" stroke="#6b5a3e" strokeWidth="5" />
          {[0, 1, 2].map((j) => <g key={j} stroke="#5a4a33" strokeWidth="4" opacity="0.65"><line x1="-182" y1={14 + j * 22} x2="-30" y2={26 + j * 22} /><line x1="30" y1={26 + j * 22} x2="182" y2={14 + j * 22} /></g>)}
        </g>
        {/* lookout silhouette */}
        <g fill="#0a0f16">
          <circle cx="430" cy="560" r="52" />
          <path d="M330,1080 Q340,680 430,622 Q540,680 548,1080 Z" />
          <path d="M500,700 Q620,740 700,782 L682,820 Q580,776 486,748 Z" />
        </g>
        <Lantern x={1620} y={700} s={1.05} frame={frame} />
        {/* wood stove */}
        <g><rect x="1560" y="880" width="190" height="170" rx="16" fill="#14181f" /><rect x="1624" y="730" width="44" height="160" fill="#14181f" />
          <rect x="1600" y="930" width="110" height="76" rx="10" fill="#ff9a2e" opacity={0.55 * pulse(frame, 8)} /></g>
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={700} op={0.2} speed={0.4} /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={71} /></Layer>
    </g>
  );
};

const LogbookScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("logbook", frame, dur);
  const entries = ["AUG 14 — SMOKE RISING", "BEARING 214° · NO FLAME", "NO SMELL OF BURNING", "IT HAS SEEN THE LANTERN", "IT KNOWS THE STEPS", "IT HAS LEARNED MY NAME", "NEXT YEAR, A WOMAN"];
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#131a26" />
      <Layer cam={cam} depth={0.45}><PineBand seed={19} baseY={560} h={280} color="#0f2034" op={0.8} /></Layer>
      <Layer cam={cam} depth={1}>
        <rect x="180" y="830" width="1560" height="50" fill="#3d2c1e" />
        <g transform="translate(960 540) rotate(-1.5)">
          <path d="M0,-330 Q-320,-386 -640,-330 L-640,300 Q-320,244 0,300 Q320,244 640,300 L640,-330 Q320,-386 0,-330 Z" fill="url(#paper)" stroke="#6b5a3e" strokeWidth="8" />
          <line x1="0" y1="-330" x2="0" y2="300" stroke="#a08b64" strokeWidth="6" />
          <text x="-320" y="-252" textAnchor="middle" fontFamily="Georgia, serif" fontSize="40" fill="#4a3b26">INSIDE THE FRONT COVER</text>
          {["1. Log what the glass shows.", "2. Never chase smoke", "     you cannot smell.", "3. Do not reply to", "     your own call sign."].map((t, i) => (
            <text key={i} x="-560" y={-168 + i * 74} fontFamily="Georgia, serif" fontSize="41" fill="#5a4a33">{t}</text>
          ))}
          <text x="320" y="-252" textAnchor="middle" fontFamily="Georgia, serif" fontSize="40" fill="#4a3b26">AUGUST ENTRIES</text>
          {entries.map((t, i) => (
            <text key={i} x="76" y={-168 + i * 62} fontFamily="Georgia, serif" fontSize={i === 6 ? 44 : 37} fill={i === 6 ? "#7a2d28" : "#5a4a33"} opacity={0.55 + i * 0.07}>{t}</text>
          ))}
          {/* ash specks */}
          {Array.from({ length: 40 }, (_, i) => { const r = mulberry32(300 + i); return <circle key={i} cx={-600 + r() * 1200} cy={-300 + r() * 560} r={2 + r() * 4} fill="#6e6a60" opacity="0.55" />; })}
        </g>
        <g transform="translate(1500 900) rotate(24)"><rect x="-170" y="-11" width="300" height="22" fill="#c8a24a" /><polygon points="130,-11 196,0 130,11" fill="#e9dfc8" /><polygon points="176,-4 196,0 176,4" fill="#222" /></g>
        <Lantern x={240} y={700} s={1.1} frame={frame} />
        <Lantern x={1700} y={700} s={1.1} frame={frame} />
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={960} op={0.26} speed={0.45} /></Layer>
    </g>
  );
};

const DoorScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("door", frame, dur);
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.45}><SmokeColumn x={1450} baseY={640} frame={frame} s={0.72} /><PineBand seed={31} baseY={660} h={320} color="#12253c" op={0.92} /></Layer>
      <Layer cam={cam} depth={1}>
        <rect x="90" y="60" width="1740" height="660" fill="none" stroke="#2e2116" strokeWidth="32" />
        {[0, 1, 2, 3].map((i) => <line key={i} x1={90 + i * 435} y1="60" x2={90 + i * 435} y2="720" stroke="#2e2116" strokeWidth="18" />)}
        {/* floor + trapdoor with light cracks */}
        <polygon points="-100,1080 420,720 1500,720 2020,1080" fill="#241a12" />
        {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={300 + i * 260} y1="1080" x2={560 + i * 160} y2="720" stroke="#17100a" strokeWidth="8" />)}
        <g transform="translate(830 880)">
          <polygon points="-300,120 -190,-110 250,-110 360,120" fill="#33241a" stroke="#17100a" strokeWidth="10" />
          <polygon points="-300,120 -190,-110 250,-110 360,120" fill="none" stroke="#ffb84d" strokeWidth="5" opacity={0.35 + 0.3 * pulse(frame, 4)} />
          <circle cx="190" cy="6" r="26" fill="none" stroke="#8a7550" strokeWidth="9" />
          <rect x="-60" y="-126" width="120" height="26" fill="#57402a" />
        </g>
        {/* stairs descending into fog, right */}
        <g stroke="#3d2c1e" strokeWidth="14">
          <line x1="1500" y1="760" x2="1860" y2="1080" />
          {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={1500 + i * 62 - 56} y1={790 + i * 54} x2={1500 + i * 62 + 56} y2={790 + i * 54} strokeWidth="10" />)}
        </g>
        <Lantern x={330} y={820} s={1.0} frame={frame} />
        {/* radio desk left */}
        <g transform="translate(330 640)"><rect x="-190" y="60" width="380" height="26" fill="#3d2c1e" />
          <rect x="-130" y="-70" width="260" height="132" rx="14" fill="#22262e" stroke="#0d0f13" strokeWidth="6" />
          <circle cx="-62" cy="-4" r="40" fill="#14181f" stroke="#4a505c" strokeWidth="5" />
          <rect x="16" y="-46" width="92" height="34" fill="#ffb84d" opacity={0.75 * pulse(frame, 6)} />
          <line x1="96" y1="-70" x2="196" y2="-240" stroke="#9aa4b2" strokeWidth="5" /></g>
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={980} op={0.44} /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={81} /></Layer>
    </g>
  );
};

const RidgeScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("ridge", frame, dur);
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.15}><Moon x={430} y={160} r={58} /></Layer>
      <Layer cam={cam} depth={0.45}><PineBand seed={43} baseY={700} h={380} color="#16283e" op={0.92} /></Layer>
      <Layer cam={cam} depth={1}>
        <Tower x={330} groundY={900} s={0.66} frame={frame} />
        <line x1="330" y1="470" x2="1330" y2="700" stroke="#c0392b" strokeWidth="5" strokeDasharray="22 16" opacity="0.8" />
        <text x="760" y="540" fontFamily="Georgia, serif" fontSize="44" fill="#e8e2d0" opacity="0.92">214°</text>
        <SmokeColumn x={1400} baseY={820} frame={frame} s={1.08} />
        <PineBand seed={47} baseY={920} h={430} color="#0c1d2f" />
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={840} op={0.42} /></Layer>
      <Layer cam={cam} depth={1.72}><PineBand seed={53} baseY={1150} h={580} color="#050f1a" /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={91} /><Fog frame={frame} y={1000} op={0.3} speed={0.85} /></Layer>
    </g>
  );
};

const StairsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("stairs", frame, dur);
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.45}><Moon x={1580} y={170} r={54} /><PineBand seed={59} baseY={760} h={420} color="#13263c" op={0.94} /></Layer>
      <Layer cam={cam} depth={1}>
        <Tower x={420} groundY={1020} s={0.92} frame={frame} />
        {/* big diagonal stair flight foreground */}
        <g>
          <line x1="760" y1="180" x2="1720" y2="1020" stroke="#2e2116" strokeWidth="26" />
          <line x1="760" y1="300" x2="1720" y2="1140" stroke="#241a12" strokeWidth="20" />
          {Array.from({ length: 13 }, (_, i) => {
            const t = i / 12, x = 760 + 960 * t, y = 180 + 840 * t;
            return <g key={i}><rect x={x - 96} y={y} width="192" height="24" fill="#3d2c1e" stroke="#17100a" strokeWidth="5" />
              <line x1={x + 84} y1={y} x2={x + 84} y2={y - 118} stroke="#2e2116" strokeWidth="11" /></g>;
          })}
          <line x1="844" y1="62" x2="1804" y2="902" stroke="#3d2c1e" strokeWidth="13" />
        </g>
        <TallFigure x={1330} y={1010} s={1.5} op={0.88} />
        <Lantern x={700} y={240} s={0.9} frame={frame} />
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={900} op={0.46} /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={101} /><Fog frame={frame} y={1020} op={0.32} speed={0.85} /></Layer>
    </g>
  );
};

const RadioScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("radio", frame, dur);
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#0d1420" />
      <Layer cam={cam} depth={0.85}>
        {/* closed wooden shutters with ash-gray light at cracks */}
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect x={110 + i * 435} y="60" width="405" height="640" fill="#2b2016" stroke="#17100a" strokeWidth="10" />
            {Array.from({ length: 9 }, (_, j) => <line key={j} x1={126 + i * 435} y1={120 + j * 66} x2={499 + i * 435} y2={120 + j * 66} stroke="#17100a" strokeWidth="9" />)}
            <rect x={110 + i * 435} y="60" width="405" height="640" fill="#cfd9e6" opacity={0.05 + 0.05 * pulse(frame, i)} />
          </g>
        ))}
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={100 + i * 435} y="52" width="12" height="656" fill="#e6edf5" opacity={0.28 + 0.2 * pulse(frame, i + 2)} filter="url(#blur6)" />)}
      </Layer>
      <Layer cam={cam} depth={1}>
        <rect x="240" y="850" width="1440" height="44" fill="#3d2c1e" />
        <rect x="330" y="894" width="38" height="200" fill="#2a1f16" /><rect x="1550" y="894" width="38" height="200" fill="#2a1f16" />
        {/* radio close-up */}
        <g transform="translate(760 640)">
          <rect x="-330" y="-190" width="660" height="372" rx="26" fill="#22262e" stroke="#0d0f13" strokeWidth="9" />
          <circle cx="-170" cy="-10" r="118" fill="#14181f" stroke="#4a505c" strokeWidth="8" />
          {[0, 1, 2, 3].map((i) => <circle key={i} cx="-170" cy="-10" r={92 - i * 24} fill="none" stroke="#39414e" strokeWidth="7" />)}
          <rect x="10" y="-130" width="268" height="92" rx="10" fill="#ffb84d" opacity={0.8 * pulse(frame, 6)} />
          {Array.from({ length: 9 }, (_, i) => <line key={i} x1={36 + i * 28} y1="-130" x2={36 + i * 28} y2={i % 2 ? -96 : -78} stroke="#5a3c14" strokeWidth="5" />)}
          <line x1={60 + 150 * (0.5 + 0.5 * Math.sin(frame * 0.02))} y1="-134" x2={60 + 150 * (0.5 + 0.5 * Math.sin(frame * 0.02))} y2="-34" stroke="#7a2d28" strokeWidth="7" />
          <text x="144" y="6" textAnchor="middle" fontFamily="Georgia, serif" fontSize="36" letterSpacing="4" fill="#cfd9e6">KESTREL PEAK</text>
          {[-70, 60, 190].map((kx, i) => <g key={i}><circle cx={kx} cy="104" r="40" fill="#14181f" stroke="#4a505c" strokeWidth="7" /><line x1={kx} y1="104" x2={kx + 26} y2="80" stroke="#9aa4b2" strokeWidth="8" /></g>)}
          <line x1="290" y1="-190" x2="470" y2="-470" stroke="#9aa4b2" strokeWidth="7" />
          <circle cx="470" cy="-470" r="9" fill="#ffb84d" opacity={pulse(frame, 9)} />
        </g>
        {/* logbook + pencil */}
        <g transform="translate(1400 800) rotate(-3)">
          <path d="M0,-70 Q-120,-94 -240,-70 L-240,60 Q-120,36 0,60 Q120,36 240,60 L240,-70 Q120,-94 0,-70 Z" fill="url(#paper)" stroke="#6b5a3e" strokeWidth="6" />
          <text x="0" y="-18" textAnchor="middle" fontFamily="Georgia, serif" fontSize="33" fill="#7a2d28">I DO NOT REPLY</text>
          {[0, 1].map((j) => <line key={j} x1="-200" y1={14 + j * 26} x2="200" y2={14 + j * 26} stroke="#5a4a33" strokeWidth="4" opacity="0.6" />)}
        </g>
        <Lantern x={300} y={730} s={1.05} frame={frame} />
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={990} op={0.3} speed={0.5} /></Layer>
    </g>
  );
};

const LanternScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("lantern", frame, dur);
  const dawnT = smooth(frame / Math.max(1, dur));
  return (
    <g><Sky dawn />
      <Layer cam={cam} depth={0.45}><PineBand seed={67} baseY={680} h={370} color="#2c3d4a" op={0.9} /></Layer>
      <Layer cam={cam} depth={1}>
        <Tower x={1280} groundY={990} s={0.98} frame={frame} glow={0.45} silhouette />
        <PineBand seed={71} baseY={950} h={440} color="#1c3328" />
        {/* ash-dusted logbook foreground */}
        <g transform="translate(560 880) rotate(-4)">
          <path d="M0,-90 Q-170,-122 -340,-90 L-340,90 Q-170,58 0,90 Q170,58 340,90 L340,-90 Q170,-122 0,-90 Z" fill="url(#paper)" stroke="#6b5a3e" strokeWidth="7" />
          <text x="0" y="-28" textAnchor="middle" fontFamily="Georgia, serif" fontSize="38" fill="#4a3b26">AUG 14 — NO BURN SCAR</text>
          <text x="0" y="30" textAnchor="middle" fontFamily="Georgia, serif" fontSize="34" fill="#7a2d28">SHE MAY KEEP THE TOWER</text>
        </g>
        <Lantern x={250} y={640} s={1.5} frame={frame} dim={1 - dawnT * 0.45} />
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={880} op={0.36} tint="#d8d5cc" /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={111} /></Layer>
    </g>
  );
};

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "forest": return <ForestScene frame={frame} dur={dur} />;
      case "tower": return <TowerScene frame={frame} dur={dur} />;
      case "interior": return <InteriorScene frame={frame} dur={dur} />;
      case "logbook": return <LogbookScene frame={frame} dur={dur} />;
      case "door": return <DoorScene frame={frame} dur={dur} />;
      case "ridge": return <RidgeScene frame={frame} dur={dur} />;
      case "stairs": return <StairsScene frame={frame} dur={dur} />;
      case "radio": return <RadioScene frame={frame} dur={dur} />;
      case "lantern": return <LanternScene frame={frame} dur={dur} />;
      default: return <ForestScene frame={frame} dur={dur} />;
    }
  };
  return (
    <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <Defs />{render()}
    </svg>
  );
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
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeIn * fadeOut }}>
      {SCENES.map((s, i) => (
        <Sequence key={i} from={s.start} durationInFrames={s.dur} premountFor={30}>
          <SceneInner kind={s.kind} dur={s.dur} overlap={i > 0 ? 18 : 0} index={i} />
        </Sequence>
      ))}
      {frame < 200 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 22 }}>
          <div style={{
            fontFamily: "Georgia, serif", letterSpacing: 14, fontSize: 40, color: "#e8e4d8",
            opacity: interpolate(frame, [12, 40, 170, 200], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            textShadow: "0 2px 16px rgba(0,0,0,0.9)",
          }}>HOLLOW LANTERN</div>
        </AbsoluteFill>
      )}
      {frame >= 3900 && frame < 4140 && (
        <AbsoluteFill style={{ opacity: interpolate(frame, [3900, 3930, 4110, 4140], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <Img src={staticFile("simulasi-firetower.webp")} style={{
            width: "100%", height: "100%", objectFit: "cover",
            transform: `scale(${interpolate(frame, [3900, 4140], [1.03, 1.1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}) translate(${interpolate(frame, [3900, 4140], [18, -18], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px, ${interpolate(frame, [3900, 4140], [6, -6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
          }} />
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
