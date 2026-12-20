import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep20 — The Tollhouse Keeper Who Collects From Cars That Never Arrive.
// Night File 2.5D layered parallax fog/forest + snow-closed winter mountain turnpike tollhouse.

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
  casewall: [-20, 18, 8, -8, 1.0, 1.05],
  tollroad: [28, -30, -8, 10, 1.01, 1.09],
  booth: [-22, 20, 12, -10, 1.01, 1.09],
  barrier: [24, -22, -10, 8, 1.02, 1.1],
  headlights: [-18, 22, 10, -12, 1.02, 1.11],
  ledger: [16, -16, -8, 10, 1.01, 1.08],
  coins: [-16, 16, 10, -10, 1.02, 1.1],
  keeper: [20, -20, -10, 8, 1.01, 1.08],
  snowfield: [-26, 28, 8, -10, 1.01, 1.09],
  receipt: [18, -18, 10, -10, 1.0, 1.09],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.tollroad;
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
      <stop offset="0%" stopColor="#27354d" /><stop offset="58%" stopColor="#5d697a" /><stop offset="100%" stopColor="#9fa8b2" />
    </linearGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.88" /><stop offset="45%" stopColor="#ff9a2e" stopOpacity="0.34" /><stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="headlightGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#f4f8ff" stopOpacity="0.96" /><stop offset="35%" stopColor="#cce0f8" stopOpacity="0.52" /><stop offset="100%" stopColor="#8eb0d8" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="beamCone" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e8f2ff" stopOpacity="0.46" /><stop offset="60%" stopColor="#c5daf2" stopOpacity="0.16" /><stop offset="100%" stopColor="#9eb8d6" stopOpacity="0" />
    </linearGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.5" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e9dfc8" /><stop offset="100%" stopColor="#cbbd9c" />
    </linearGradient>
    <linearGradient id="receiptPaper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f2ebd8" /><stop offset="100%" stopColor="#d8ccb0" />
    </linearGradient>
    <linearGradient id="silverCoin" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f4f7fb" /><stop offset="45%" stopColor="#bcc8d6" /><stop offset="100%" stopColor="#758496" />
    </linearGradient>
    <linearGradient id="snowg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#aebfd2" /><stop offset="100%" stopColor="#5f738c" />
    </linearGradient>
    <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="blur14" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
    <filter id="blur28" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="28" /></filter>
  </defs>
);

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 20, n = 135, op = 0.82 }) => {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: n }, () => ({ x: rnd() * 2100 - 90, y: rnd() * 560 - 40, r: 0.8 + rnd() * 1.9, o: 0.25 + rnd() * 0.75 }));
  return <g opacity={op}>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe7f2" opacity={s.o} />)}</g>;
};
const Moon: React.FC<{ x?: number; y?: number; r?: number }> = ({ x = 1560, y = 165, r = 56 }) => (
  <g><circle cx={x} cy={y} r={r * 2.6} fill="url(#moonGlow)" /><circle cx={x} cy={y} r={r} fill="#e6ebf2" />
    <circle cx={x - r * 0.34} cy={y - r * 0.18} r={r * 0.16} fill="#c9d2de" opacity="0.7" />
    <circle cx={x + r * 0.28} cy={y + r * 0.34} r={r * 0.12} fill="#c9d2de" opacity="0.6" /></g>
);
const Sky: React.FC<{ dawn?: boolean }> = ({ dawn = false }) => (
  <g><rect x="-260" y="-160" width="2440" height="1400" fill={dawn ? "url(#dawn)" : "url(#sky)"} />
    {!dawn && <Stars />}</g>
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
    const rnd = mulberry32(47);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number; guardrail?: boolean }> = ({ frame, seed = 99, guardrail = true }) => {
  const rnd = mulberry32(seed);
  const branches = Array.from({ length: 8 }, (_, i) => ({
    x: (i % 2 === 0 ? -70 + rnd() * 300 : 1680 + rnd() * 300), y: rnd() * 940, len: 250 + rnd() * 400,
    ang: (i % 2 === 0 ? 18 + rnd() * 28 : 134 + rnd() * 28), ph: rnd() * 6.28,
  }));
  return (
    <g filter="url(#blur6)" opacity="0.52">
      {guardrail && (
        <g stroke="#060f1a" fill="#060f1a">
          <rect x="44" y="680" width="36" height="440" />
          <rect x="1840" y="660" width="40" height="460" />
          <line x1="-120" y1="780" x2="290" y2="812" strokeWidth="16" />
          <line x1="1640" y1="795" x2="2040" y2="765" strokeWidth="16" />
        </g>
      )}
      {branches.map((b, i) => {
        const sway = Math.sin(frame * 0.016 + b.ph) * 9;
        const rad = (b.ang * Math.PI) / 180;
        const x2 = b.x + Math.cos(rad) * b.len, y2 = b.y + Math.sin(rad) * b.len * 0.42 + sway;
        const needles = Array.from({ length: 12 }, (_, j) => {
          const t = j / 11, nx = b.x + (x2 - b.x) * t, ny = b.y + (y2 - b.y) * t;
          const nl = 52 * (1 - t * 0.55);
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
    <rect x="-260" y={y} width="2440" height={1240 - y} fill={dawn ? "#9aa7b6" : "url(#snowg)"} opacity="0.94" />
    <ellipse cx="420" cy={y + 80} rx="520" ry="48" fill={dawn ? "#b6c2cf" : "#c6d5e6"} opacity="0.4" />
    <ellipse cx="1480" cy={y + 95} rx="560" ry="52" fill={dawn ? "#b6c2cf" : "#c6d5e6"} opacity="0.35" />
  </g>
);

const Snowfall: React.FC<{ frame: number; n?: number; op?: number; speed?: number }> = ({ frame, n = 140, op = 0.82, speed = 2.0 }) => {
  const rnd = mulberry32(2026);
  const flakes = Array.from({ length: n }, () => ({ x: rnd() * 2200 - 140, y: rnd() * 1200, r: 1.5 + rnd() * 3.8, ph: rnd() * 6.28, v: 0.6 + rnd() * 0.85 }));
  return <g opacity={op}>{flakes.map((f, i) => {
    const y = ((f.y + frame * speed * f.v) % 1240) - 80;
    const x = f.x + Math.sin(frame * 0.015 + f.ph) * 14;
    return <circle key={i} cx={x} cy={y} r={f.r} fill="#eef3fa" opacity={0.42 + (i % 5) * 0.11} />;
  })}</g>;
};

// ---------- Ep20 Winter Turnpike & Tollhouse Components ----------

const TollBooth: React.FC<{
  x: number; y: number; s?: number; frame: number; lit?: boolean; closedPlacard?: boolean; showChimney?: boolean;
}> = ({ x, y, s = 1, frame, lit = true, closedPlacard = false, showChimney = true }) => {
  const p = pulse(frame, 1.7);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {lit && <circle cx="15" cy="-215" r="390" fill="url(#amberGlow)" opacity={0.46 * p} />}
      {/* Stove chimney pipe with soft coal smoke */}
      {showChimney && (
        <g>
          <rect x="-120" y="-565" width="32" height="140" fill="#1e242c" stroke="#0d1117" strokeWidth="5" />
          <rect x="-132" y="-572" width="56" height="12" rx="3" fill="#2c343f" />
          <ellipse cx="-104" cy={-605 - (frame % 90) * 0.4} rx="26" ry="14" fill="#c3d2e2" opacity="0.22" filter="url(#blur6)" />
        </g>
      )}
      {/* Dark clapboard timber booth body */}
      <rect x="-185" y="-400" width="370" height="400" fill="#2f2621" stroke="#120e0b" strokeWidth="9" />
      {[-355, -310, -265, -220, -175, -130, -85, -40].map((ly, i) => (
        <line key={i} x1="-185" y1={ly} x2="185" y2={ly} stroke="#1c1613" strokeWidth="4" />
      ))}
      {/* Pitched tin roof with deep winter snow */}
      <polygon points="-242,-398 0,-522 242,-398" fill="#1c232d" stroke="#0f141b" strokeWidth="8" />
      <polygon points="-242,-398 0,-522 242,-398 198,-398 0,-490 -198,-398" fill="#dbe6f2" opacity="0.95" />
      {/* Overhanging wooden awning above window */}
      <polygon points="-168,-312 168,-312 192,-282 -192,-282" fill="#241c17" stroke="#100c0a" strokeWidth="5" />
      <path d="M-192,-282 Q0,-298 192,-282 L182,-272 Q0,-284 -182,-272 Z" fill="#d7e4f0" opacity="0.92" />
      {/* TOLLHOUSE 4 fascia header */}
      <rect x="-152" y="-382" width="304" height="58" rx="4" fill="#1e2a38" stroke="#0e151e" strokeWidth="5" />
      <text x="0" y="-342" textAnchor="middle" fontFamily="Georgia, serif" fontSize="31" letterSpacing="5" fill="#e9dfc8">TOLLHOUSE 4</text>
      {/* Glowing collector window */}
      <rect x="-126" y="-270" width="252" height="156" fill={lit ? "#ffb84d" : "#111c2b"} opacity={lit ? 0.86 * p : 0.95} stroke="#1a130e" strokeWidth="9" />
      {lit && <rect x="-112" y="-256" width="224" height="128" fill="#ffe1a3" opacity={0.44 * p} />}
      {/* Window sash mullions & frost corners */}
      <line x1="0" y1="-270" x2="0" y2="-114" stroke="#241a13" strokeWidth="8" />
      <line x1="-126" y1="-194" x2="126" y2="-194" stroke="#241a13" strokeWidth="8" />
      <path d="M-122,-266 L-74,-266 L-122,-220 Z" fill="#e4eef7" opacity="0.45" />
      <path d="M122,-266 L74,-266 L122,-220 Z" fill="#e4eef7" opacity="0.45" />
      {/* Optional ROAD CLOSED placard displayed in window */}
      {closedPlacard && (
        <g transform="translate(0 -162)">
          <rect x="-92" y="-32" width="184" height="64" rx="4" fill="#e8dfc8" stroke="#5c2420" strokeWidth="5" />
          <text x="0" y="-4" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fontWeight="bold" fill="#8a2f2b">ROAD CLOSED</text>
          <text x="0" y="20" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" fill="#4a3b26">NO TOLL COLLECTED</text>
        </g>
      )}
      {/* Frosty collector's wooden sill */}
      <rect x="-162" y="-114" width="324" height="24" rx="4" fill="#4f3d2f" stroke="#18120e" strokeWidth="5" />
      <path d="M-158,-114 Q-70,-128 0,-114 Q80,-126 158,-114 Z" fill="#d9e6f2" opacity="0.9" />
      {/* Faded fare plaque beneath sill */}
      <rect x="-96" y="-76" width="192" height="44" rx="3" fill="#232c38" stroke="#475466" strokeWidth="3" />
      <text x="0" y="-48" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" letterSpacing="2" fill="#dfd5bf">TOLL — 75¢</text>
      {/* Hanging amber storm lantern on iron bracket */}
      <line x1="-185" y1="-298" x2="-242" y2="-298" stroke="#161210" strokeWidth="8" />
      <Lantern x={-242} y={-232} s={0.76} frame={frame} dim={lit ? 1 : 0.35} />
    </g>
  );
};

const BarrierArm: React.FC<{
  x: number; y: number; width?: number; s?: number; taut?: boolean; frame?: number; showSign?: boolean;
}> = ({ x, y, width = 760, s = 1, taut = false, frame = 0, showSign = true }) => {
  const jitter = taut ? Math.sin(frame * 0.45) * 2.2 : 0;
  const stripeW = 54;
  const stripeCount = Math.floor(width / stripeW);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Left heavy iron hinge pedestal */}
      <rect x="-56" y="-185" width="76" height="205" rx="6" fill="#222c38" stroke="#0d131a" strokeWidth="6" />
      <rect x="-68" y="-198" width="100" height="22" rx="4" fill="#2e3b4a" />
      <path d="M-66,-198 Q-18,-216 30,-198 Z" fill="#dce7f3" opacity="0.9" />
      <circle cx="-18" cy="-124" r="24" fill="#465363" stroke="#121820" strokeWidth="5" />
      {/* Counterweight box */}
      <rect x="-152" y="-154" width="98" height="58" rx="5" fill="#1b222c" stroke="#0d1117" strokeWidth="5" />

      {/* Red-and-white striped wooden barrier beam */}
      <g transform={`translate(0 ${jitter})`}>
        <rect x="-18" y="-142" width={width + 38} height="34" rx="5" fill="#e6e1d5" stroke="#191e26" strokeWidth="5" />
        {Array.from({ length: stripeCount }, (_, i) => (
          i % 2 === 0 ? (
            <polygon
              key={i}
              points={`${i * stripeW},-140 ${i * stripeW + 30},-140 ${i * stripeW + 12},-110 ${i * stripeW - 18},-110`}
              fill="#9e2d29"
            />
          ) : null
        ))}
        {/* Snow ridge resting on top of arm */}
        <path d={`M-12,-142 Q${width * 0.35},-158 ${width * 0.72},-142 Q${width * 0.88},-152 ${width + 16},-142 Z`} fill="#d8e4f0" opacity="0.92" />
        {/* Mounted ROAD CLOSED sign */}
        {showSign && (
          <g transform={`translate(${width * 0.45} -124)`}>
            <rect x="-132" y="-36" width="264" height="72" rx="5" fill="#dfd6c2" stroke="#3c2f24" strokeWidth="5" />
            <rect x="-120" y="-26" width="240" height="52" fill="none" stroke="#8f2b26" strokeWidth="3.5" />
            <text x="0" y="9" textAnchor="middle" fontFamily="Georgia, serif" fontSize="29" letterSpacing="4" fontWeight="bold" fill="#8f2b26">ROAD CLOSED</text>
          </g>
        )}
      </g>

      {/* Right weathered catch-post */}
      <rect x={width - 14} y="-176" width="54" height="200" fill="#2c221b" stroke="#120d0a" strokeWidth="6" />
      <path d={`M${width - 20},-176 Q${width + 13},-198 ${width + 46},-176 Z`} fill="#dce7f3" opacity="0.92" />

      {/* Triple-wrapped galvanized steel chain + frosted brass padlock */}
      <g transform={`translate(${width + 12} -122)`}>
        <ellipse cx="0" cy="0" rx="44" ry="30" fill="none" stroke="#8b99a8" strokeWidth="10" strokeDasharray="12 6" />
        <ellipse cx="2" cy="10" rx="42" ry="26" fill="none" stroke="#63707e" strokeWidth="9" strokeDasharray="10 6" />
        <ellipse cx="-2" cy="20" rx="38" ry="24" fill="none" stroke="#99a7b6" strokeWidth="8" strokeDasharray="10 6" />
        {/* Brass padlock hanging from chain loop */}
        <g transform={`translate(0 ${taut ? 40 : 48}) rotate(${taut ? -8 : 3})`}>
          <path d="M-12,-14 Q0,-36 12,-14" fill="none" stroke="#b5c2cf" strokeWidth="7" />
          <rect x="-20" y="-14" width="40" height="38" rx="5" fill="#b9903e" stroke="#473413" strokeWidth="4" />
          <circle cx="0" cy="5" r="4.5" fill="#2e210b" />
          <rect x="-2.5" y="6" width="5" height="10" fill="#2e210b" />
        </g>
      </g>
    </g>
  );
};

const GhostHeadlights: React.FC<{
  cx: number; cy: number; spread?: number; r?: number; frame: number; intensity?: number; beams?: boolean;
}> = ({ cx, cy, spread = 240, r = 34, frame, intensity = 1, beams = true }) => {
  const p = (0.94 + 0.06 * Math.sin(frame * 0.09 + cx * 0.01)) * intensity;
  const lx = cx - spread / 2;
  const rx = cx + spread / 2;
  return (
    <g opacity={p}>
      {/* Volumetric pale headlight beams pouring forward through fog */}
      {beams && (
        <g filter="url(#blur14)">
          <polygon points={`${lx - r * 0.5},${cy} ${lx + r * 0.5},${cy} ${lx + spread * 0.65},${cy + r * 11} ${lx - spread * 1.1},${cy + r * 11}`} fill="url(#beamCone)" />
          <polygon points={`${rx - r * 0.5},${cy} ${rx + r * 0.5},${cy} ${rx + spread * 1.1},${cy + r * 11} ${rx - spread * 0.65},${cy + r * 11}`} fill="url(#beamCone)" />
        </g>
      )}
      {/* Floating twin lamps — deliberately NO chrome grille, hood, or car body */}
      <circle cx={lx} cy={cy} r={r * 4.4} fill="url(#headlightGlow)" opacity="0.72" />
      <circle cx={rx} cy={cy} r={r * 4.4} fill="url(#headlightGlow)" opacity="0.72" />
      <circle cx={lx} cy={cy} r={r * 1.35} fill="#e6f2ff" opacity="0.88" />
      <circle cx={rx} cy={cy} r={r * 1.35} fill="#e6f2ff" opacity="0.88" />
      <circle cx={lx} cy={cy} r={r * 0.85} fill="#ffffff" />
      <circle cx={rx} cy={cy} r={r * 0.85} fill="#ffffff" />
    </g>
  );
};

const Coin2027: React.FC<{ x: number; y: number; r?: number; label?: string; tilt?: number }> =
  ({ x, y, r = 68, label = "25¢", tilt = 0 }) => (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <ellipse cx="4" cy="8" rx={r} ry={r * 0.96} fill="#08101a" opacity="0.45" />
      <circle cx="0" cy="0" r={r} fill="url(#silverCoin)" stroke="#5b6a7c" strokeWidth="5" />
      <circle cx="0" cy="0" r={r * 0.86} fill="none" stroke="#eef4fa" strokeWidth="2.5" strokeDasharray="6 4" opacity="0.85" />
      <text x="0" y={-r * 0.34} textAnchor="middle" fontFamily="Georgia, serif" fontSize={r * 0.28} letterSpacing="2" fill="#2f3c4c" fontWeight="bold">{label}</text>
      <circle cx="0" cy={-r * 0.02} r={r * 0.16} fill="#93a3b5" opacity="0.55" />
      <text x="0" y={r * 0.5} textAnchor="middle" fontFamily="Georgia, serif" fontSize={r * 0.42} letterSpacing="2" fill="#192433" fontWeight="bold">2027</text>
    </g>
  );

const TollReceipt: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = -6 }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${rot})`}>
    <rect x="-195" y="-115" width="390" height="230" rx="6" fill="url(#receiptPaper)" stroke="#6c5d46" strokeWidth="5" />
    <rect x="-176" y="-96" width="352" height="192" fill="none" stroke="#9e8e72" strokeWidth="2.5" strokeDasharray="8 5" />
    <text x="0" y="-60" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" letterSpacing="3" fill="#2c2419" fontWeight="bold">ALDER GAP TURNPIKE</text>
    <text x="0" y="-34" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" letterSpacing="2" fill="#5b4d38">TOLLHOUSE FOUR — OFFICIAL RECEIPT</text>
    <line x1="-150" y1="-20" x2="150" y2="-20" stroke="#7d6d53" strokeWidth="2" />
    <g transform="rotate(-4)">
      <rect x="-132" y="-8" width="264" height="44" fill="none" stroke="#9a2f2a" strokeWidth="3.5" opacity="0.88" />
      <text x="0" y="22" textAnchor="middle" fontFamily="Georgia, serif" fontSize="25" letterSpacing="3" fill="#9a2f2a" fontWeight="bold">PAID IN FULL</text>
    </g>
    <text x="0" y="64" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" letterSpacing="2" fill="#2b2217" fontWeight="bold">DEC 28, 2027</text>
    <text x="0" y="88" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" letterSpacing="1.5" fill="#5e4d37">ONE PASSAGE RESERVED</text>
  </g>
);

// ---------- Base Scene Wrapper ----------

const Base: React.FC<{ frame: number; dur: number; kind: string; dawn?: boolean; snow?: boolean; fogOp?: number; children: React.ReactNode }> =
  ({ frame, dur, kind, dawn = false, snow = true, fogOp, children }) => {
    const cam = getCam(kind, frame, dur);
    return (
      <g>
        <Sky dawn={dawn} />
        {!dawn && <Moon />}
        <Layer cam={cam} depth={0.22}><PineBand seed={33} baseY={640} h={290} color={dawn ? "#39485b" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={79} baseY={720} h={350} color={dawn ? "#283645" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.32 : 0.48)} speed={0.55} tint={dawn ? "#d4dde6" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={140} op={0.78} speed={1.95} />}
      </g>
    );
  };

// ---------- 10 Distinct Ep20 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cam = getCam("casewall", frame, dur);
  const cards = [
    { x: 360, y: 288, r: -3.5, label: "BOOTH", kind: "booth" },
    { x: 760, y: 248, r: 2.5, label: "BARRIER", kind: "barrier" },
    { x: 1160, y: 294, r: -2, label: "COINS", kind: "coins" },
    { x: 1560, y: 254, r: 3.5, label: "RECEIPT", kind: "receipt" },
  ];
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#10151f" />
      <rect x="-260" y="-160" width="2440" height="1400" fill="#1c2735" opacity="0.55" />
      <Layer cam={cam} depth={1}>
        <text x="960" y="146" textAnchor="middle" fontFamily="Georgia, serif" fontSize="50" letterSpacing="6" fill="#e8e2d0">CASE FILE - THE CLOSED TURNPIKE</text>
        <line x1="340" y1="164" x2="1580" y2="164" stroke="#8a2f2b" strokeWidth="4" />
        {cards.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y + 56}) rotate(${c.r})`}>
            <rect x="-136" y="-118" width="272" height="302" fill="#e9e4d6" />
            <rect x="-118" y="-100" width="236" height="216" fill="#0d1c33" />
            {c.kind === "booth" && (
              <g transform="translate(12 96) scale(0.32)">
                <TollBooth x={0} y={0} frame={frame} showChimney={false} />
              </g>
            )}
            {c.kind === "barrier" && (
              <g transform="translate(-76 58) scale(0.22)">
                <BarrierArm x={0} y={0} width={760} frame={frame} showSign />
              </g>
            )}
            {c.kind === "coins" && (
              <g transform="translate(0 8)">
                <rect x="-118" y="34" width="236" height="82" fill="#3a2d22" />
                <Coin2027 x={-52} y={14} r={34} label="25¢" tilt={-6} />
                <Coin2027 x={2} y={-2} r={34} label="25¢" tilt={3} />
                <Coin2027 x={56} y={16} r={34} label="25¢" tilt={8} />
              </g>
            )}
            {c.kind === "receipt" && (
              <g transform="translate(0 8) scale(0.5)">
                <TollReceipt x={0} y={0} rot={-4} />
              </g>
            )}
            <text x="0" y="158" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" letterSpacing="3" fill="#33302a">{c.label}</text>
            <circle cx="0" cy="-118" r="13" fill="#b03a32" /><circle cx="-4" cy="-122" r="4" fill="#e8a49e" />
          </g>
        ))}
        {/* Connecting red string */}
        <polyline points="360,226 760,186 1160,232 1560,192" fill="none" stroke="#b03a32" strokeWidth="4" opacity="0.88" />
        <polyline points="360,226 1160,232 1560,192" fill="none" stroke="#b03a32" strokeWidth="3" opacity="0.52" />
        {/* Arthur Brennan's three winter tollhouse rules */}
        <g transform="translate(615 744) rotate(-1.8)">
          <rect x="-378" y="-124" width="756" height="248" fill="url(#paper)" />
          <text x="0" y="-70" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fill="#4a3b26">WINTER TOLLHOUSE RULES — A. BRENNAN</text>
          <text x="0" y="-14" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" fill="#5a4a33">1. Never lift the barrier arm before dawn.</text>
          <text x="0" y="34" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" fill="#5a4a33">2. Never open the cash drawer after midnight.</text>
          <text x="0" y="82" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" fill="#5a4a33">3. Never touch a coin dated next year.</text>
        </g>
        {/* Warning stamp */}
        <g transform={`translate(1395 744) rotate(${closing ? -6 : -4})`}>
          <rect x="-345" y="-62" width="690" height="124" fill="none" stroke="#b03a32" strokeWidth="7" opacity="0.92" />
          <text x="0" y="13" textAnchor="middle" fontFamily="Georgia, serif" fontSize={closing ? 28 : 34} letterSpacing="2" fill="#c94f46">
            {closing ? "SEASON CLOSED - DO NOT COLLECT" : "DO NOT LIFT THE BARRIER"}
          </text>
        </g>
        {closing && (
          <g transform="translate(1075 612) rotate(7) scale(0.45)">
            <TollReceipt x={0} y={0} rot={0} />
            <circle cx="0" cy="-98" r="18" fill="#b03a32" />
          </g>
        )}
        <Lantern x={176} y={880} s={0.95} frame={frame} />
        <Lantern x={1760} y={880} s={0.95} frame={frame} />
      </Layer>
      <Fog frame={frame} y={1000} op={0.24} speed={0.4} />
    </g>
  );
};

const TollroadScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="tollroad">
    {/* Snow-buried two-lane Alder Gap Turnpike curving into the mountain pines */}
    <polygon points="360,1080 830,680 1090,680 1580,1080" fill="#6b7e96" opacity="0.88" />
    <polygon points="485,1080 875,682 1045,682 1455,1080" fill="#8fa3ba" opacity="0.85" />
    {/* Distant warm amber window of Tollhouse Four nestled beside the turnpike */}
    <TollBooth x={810} y={775} s={0.44} frame={frame} lit />
    <BarrierArm x={895} y={770} width={420} s={0.48} frame={frame} showSign={false} />
    {/* Leaning rusted Milepost 14 marker on right snowbank */}
    <g transform="translate(1390 885) rotate(6)">
      <rect x="-14" y="-150" width="28" height="175" fill="#3a3029" stroke="#18120e" strokeWidth="4" />
      <rect x="-46" y="-145" width="92" height="68" rx="4" fill="#cfc7b4" stroke="#4a3a2a" strokeWidth="4" />
      <text x="0" y="-116" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fill="#3b2f23" fontWeight="bold">MILE</text>
      <text x="0" y="-88" textAnchor="middle" fontFamily="Georgia, serif" fontSize="28" fill="#3b2f23" fontWeight="bold">14</text>
    </g>
    {/* Weathered wooden TURNPIKE CLOSED FOR WINTER roadside sign on left */}
    <g transform="translate(470 865) rotate(-3)">
      <rect x="-12" y="-215" width="24" height="240" fill="#2c2119" />
      <rect x="-152" y="-225" width="304" height="118" rx="5" fill="#d9d0bb" stroke="#3c2e22" strokeWidth="6" />
      <rect x="-138" y="-212" width="276" height="92" fill="none" stroke="#8a2f2b" strokeWidth="3.5" />
      <text x="0" y="-176" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" letterSpacing="2" fill="#3a2d21" fontWeight="bold">ALDER GAP TURNPIKE</text>
      <text x="0" y="-140" textAnchor="middle" fontFamily="Georgia, serif" fontSize="25" letterSpacing="3" fill="#8a2f2b" fontWeight="bold">CLOSED FOR WINTER</text>
    </g>
    {/* Sagging roadside wire fence posts */}
    <g stroke="#1b2634" strokeWidth="6" fill="#241c16">
      <rect x="260" y="750" width="18" height="140" />
      <rect x="615" y="715" width="14" height="110" />
      <line x1="160" y1="810" x2="620" y2="755" strokeWidth="4" />
      <line x1="160" y1="845" x2="620" y2="788" strokeWidth="4" />
    </g>
  </Base>
);

const BoothScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="booth">
    {/* Buried winter lane passing in front of the tollhouse */}
    <polygon points="620,1080 960,680 1320,680 1820,1080" fill="#6f839b" opacity="0.86" />
    {/* Chained barrier extending from booth edge across the lane */}
    <BarrierArm x={1010} y={920} width={640} s={0.84} frame={frame} showSign />
    {/* Hero Tollhouse Four with warm amber lantern window */}
    <TollBooth x={655} y={960} s={1.18} frame={frame} lit />
    <ellipse cx="660" cy="968" rx="345" ry="44" fill="#c9d8e8" opacity="0.88" />
  </Base>
);

const BarrierScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="barrier" fogOp={0.56}>
    {/* Buried turnpike vanishing uphill into white fog */}
    <polygon points="280,1080 780,670 1160,670 1720,1080" fill="#687c94" opacity="0.88" />
    {/* Tollhouse amber glow anchoring the left side of the lane */}
    <TollBooth x={365} y={885} s={0.86} frame={frame} lit />
    {/* Hero red-and-white striped chained barrier arm right across center frame */}
    <BarrierArm x={580} y={940} width={920} s={1.06} frame={frame} showSign />
    {/* Soft amber lantern spill hitting the snow beside the pedestal */}
    <ellipse cx="520" cy="940" rx="280" ry="70" fill="url(#amberGlow)" opacity={0.28 * pulse(frame, 3.1)} />
  </Base>
);

const HeadlightsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="headlights" fogOp={0.62}>
    {/* Buried winter turnpike lane bathed in cold pale light */}
    <polygon points="340,1080 830,670 1180,670 1740,1080" fill="#778ca6" opacity="0.9" />
    {/* Dense bank of mist swallowing the middle lane behind the headlights */}
    <g filter="url(#blur28)" opacity="0.72">
      <ellipse cx="1080" cy="640" rx="460" ry="185" fill="#b7c8db" />
      <ellipse cx="1160" cy="700" rx="520" ry="150" fill="#c9d7e6" />
    </g>
    {/* Twin headlights glowing starkly in fog with NO car body behind them */}
    <GhostHeadlights cx={1120} cy={675} spread={270} r={34} frame={frame} intensity={1} beams />
    {/* Tollhouse Four dark timber edge & glowing collector window at left */}
    <TollBooth x={390} y={960} s={1.15} frame={frame} lit />
    {/* Closed barrier arm behind/beside the glare */}
    <BarrierArm x={630} y={945} width={640} s={0.82} frame={frame} showSign={false} />
  </Base>
);

const LedgerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("ledger", frame, dur);
  return (
    <g>
      <Sky /><Moon x={1520} y={155} r={46} />
      <Layer cam={cam} depth={0.42}><PineBand seed={61} baseY={610} h={290} color="#0a1c14" /></Layer>
      <SnowGround y={600} />
      {/* Silent pale headlight glare waiting outside frosted window */}
      <Layer cam={cam} depth={0.8}>
        <GhostHeadlights cx={1120} cy={430} spread={230} r={26} frame={frame} intensity={0.85} beams={false} />
      </Layer>
      <Snowfall frame={frame} n={85} op={0.56} />
      {/* Interior cabin wall + frosted window frame */}
      <g>
        <path d="M0,0 L1920,0 L1920,1080 L0,1080 Z M260,82 L1660,82 L1660,550 L260,550 Z" fill="#18120e" fillRule="evenodd" opacity="0.98" />
        <rect x="260" y="82" width="1400" height="22" fill="#2d2119" />
        <line x1="960" y1="82" x2="960" y2="550" stroke="#221913" strokeWidth="24" />
        <line x1="260" y1="316" x2="1660" y2="316" stroke="#221913" strokeWidth="20" />
        <g fill="#dfe8f2" opacity="0.48" filter="url(#blur14)">
          <ellipse cx="330" cy="150" rx="140" ry="70" /><ellipse cx="1590" cy="155" rx="150" ry="75" />
          <ellipse cx="340" cy="510" rx="170" ry="60" /><ellipse cx="1580" cy="510" rx="170" ry="60" />
        </g>
        {/* Wooden tollhouse counter */}
        <rect x="0" y="550" width="1920" height="530" fill="#2a1e16" />
        <rect x="0" y="550" width="1920" height="24" fill="#423023" />
        {/* Open leather turnpike ledger */}
        <g transform="translate(945 785) rotate(-1.2)">
          <rect x="-460" y="-190" width="920" height="370" rx="8" fill="#3a2318" stroke="#180e0a" strokeWidth="8" />
          <rect x="-436" y="-172" width="432" height="334" fill="url(#paper)" />
          <rect x="4" y="-172" width="432" height="334" fill="#dfd2b4" />
          <line x1="0" y1="-174" x2="0" y2="164" stroke="#634f35" strokeWidth="6" />
          {/* Left page: Decades of Dec 28 log lines */}
          <text x="-220" y="-120" textAnchor="middle" fontFamily="Georgia, serif" fontSize="25" fill="#4a3b26" fontWeight="bold">ALDER GAP TURNPIKE LOG</text>
          <line x1="-390" y1="-100" x2="-48" y2="-100" stroke="#8a2f2b" strokeWidth="3" />
          <text x="-220" y="-52" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#4e402c">DEC 28, 1989 — ZERO COLLECTED</text>
          <text x="-220" y="-4" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#4e402c">DEC 28, 2004 — ZERO COLLECTED</text>
          <text x="-220" y="44" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#4e402c">DEC 28, 2018 — ZERO COLLECTED</text>
          <text x="-220" y="96" textAnchor="middle" fontFamily="Georgia, serif" fontSize="21" fontStyle="italic" fill="#6b563a">Fog windless. Barrier stayed chained.</text>
          {/* Right page: Harlan Webb 1968 margin warning */}
          <text x="220" y="-120" textAnchor="middle" fontFamily="Georgia, serif" fontSize="24" fill="#8a2f2b" fontWeight="bold">DEC 28, 1968 — H. WEBB</text>
          <line x1="48" y1="-100" x2="390" y2="-100" stroke="#8a2f2b" strokeWidth="3" />
          <text x="220" y="-48" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#4e402c">Chartered 1894. Winter lane closed.</text>
          <text x="220" y="0" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#4e402c">Do not accept next-year coins.</text>
          <text x="220" y="48" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fontStyle="italic" fill="#8a2f2b">Refuse tender &amp; close the books.</text>
          <text x="220" y="102" textAnchor="middle" fontFamily="Georgia, serif" fontSize="24" fontStyle="italic" fontWeight="bold" fill="#8a2f2b">A closed road owes no passage.</text>
        </g>
        {/* Ink pad + wooden county stamp on right */}
        <g transform="translate(1615 805)">
          <rect x="-82" y="-36" width="164" height="72" rx="6" fill="#1f252e" stroke="#0d1117" strokeWidth="5" />
          <rect x="-66" y="-22" width="132" height="44" rx="3" fill="#0d0f14" />
          <g transform="translate(-14 -105) rotate(8)">
            <rect x="-56" y="16" width="112" height="24" rx="4" fill="#5e3e27" stroke="#24160d" strokeWidth="4" />
            <rect x="-18" y="-44" width="36" height="64" rx="8" fill="#6c482e" stroke="#24160d" strokeWidth="4" />
          </g>
        </g>
        {/* Amber storm lantern warming the open ledger */}
        <Lantern x={275} y={765} s={1.22} frame={frame} />
      </g>
      <Fog frame={frame} y={1030} op={0.18} speed={0.32} />
    </g>
  );
};

const CoinsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("coins", frame, dur);
  const handShift = Math.sin(frame * 0.02) * 5;
  return (
    <g>
      <Sky /><Moon x={1580} y={145} r={48} />
      <Layer cam={cam} depth={0.28}><PineBand seed={55} baseY={620} h={280} color="#0b1a2b" /></Layer>
      <Layer cam={cam} depth={0.55}><PineBand seed={88} baseY={700} h={330} color="#0a1c14" /></Layer>
      <Layer cam={cam} depth={1}>
        {/* Pale cold fog & floating headlight glow outside the sill */}
        <g filter="url(#blur28)" opacity="0.65">
          <ellipse cx="1220" cy="480" rx="560" ry="260" fill="#c2d4e8" />
        </g>
        <GhostHeadlights cx={1360} cy={390} spread={310} r={34} frame={frame} intensity={0.78} beams={false} />
        {/* Overhead faded EXACT FARE 75¢ board */}
        <rect x="460" y="90" width="620" height="84" rx="6" fill="#232c38" stroke="#10161e" strokeWidth="7" />
        <text x="770" y="146" textAnchor="middle" fontFamily="Georgia, serif" fontSize="38" letterSpacing="5" fill="#e6dcc6">EXACT FARE — 75¢</text>
        {/* Frost-rimmed wooden collector's sill across foreground */}
        <rect x="-120" y="690" width="2160" height="440" fill="#3a2c21" stroke="#18110c" strokeWidth="10" />
        <rect x="-120" y="690" width="2160" height="36" fill="#523f30" />
        <path d="M-100,694 Q320,664 720,694 Q1120,672 1520,694 Q1760,678 2020,694 L2020,726 L-100,726 Z" fill="#dce7f3" opacity="0.82" />
        {/* Warm amber lantern wash from upper left */}
        <circle cx="310" cy="460" r="460" fill="url(#amberGlow)" opacity={0.58 * pulse(frame, 1.4)} />
        {/* Three gleaming silver-bright quarters dated 2027 resting on the frosty sill */}
        <Coin2027 x={575} y={765} r={86} label="25¢" tilt={-8} />
        <Coin2027 x={775} y={745} r={86} label="25¢" tilt={3} />
        <Coin2027 x={970} y={772} r={86} label="25¢" tilt={9} />
        {/* Gray wool cuff & stiff leather-gloved hand dissolving into fog on the right */}
        <g transform={`translate(${1150 + handShift} 640)`}>
          {/* Fog-dissolved wool sleeve */}
          <path d="M235,-55 L520,-90 L520,120 L225,85 Z" fill="#4d5968" opacity="0.72" />
          <ellipse cx="470" cy="20" rx="195" ry="125" fill="#c3d4e6" opacity="0.88" filter="url(#blur28)" />
          {/* Wool cuff */}
          <rect x="195" y="-58" width="76" height="148" rx="10" fill="#3e4855" stroke="#1e252e" strokeWidth="5" />
          {/* Stiff dark leather glove & outstretched fingers */}
          <path d="M200,-42 Q115,-56 50,-32 L-45,-12 Q-68,-4 -60,18 Q-52,36 -25,30 L42,20 L-36,42 Q-56,52 -46,72 Q-36,88 -8,78 L75,58 L198,74 Z" fill="#1e2228" stroke="#0c0e12" strokeWidth="6" />
          <line x1="88" y1="-22" x2="176" y2="-16" stroke="#343b45" strokeWidth="4" />
          <line x1="92" y1="8" x2="178" y2="12" stroke="#343b45" strokeWidth="4" />
          <line x1="96" y1="36" x2="174" y2="38" stroke="#343b45" strokeWidth="4" />
        </g>
        {/* Window jambs framing left edge */}
        <rect x="-120" y="-120" width="240" height="1280" fill="#1b140f" />
        <Lantern x={245} y={390} s={0.95} frame={frame} />
      </Layer>
      <Fog frame={frame} y={860} op={0.44} speed={0.5} />
      <Layer cam={cam} depth={1.65}><ForegroundBranches frame={frame} seed={112} guardrail={false} /></Layer>
      <Snowfall frame={frame} n={110} op={0.7} />
    </g>
  );
};

const KeeperScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("keeper", frame, dur);
  return (
    <g>
      <Sky /><Moon x={1540} y={145} r={44} />
      <Layer cam={cam} depth={0.42}><PineBand seed={63} baseY={615} h={285} color="#0a1c14" /></Layer>
      <SnowGround y={605} />
      {/* Three stacked pairs of silent headlights outside in thick fog + taut barrier */}
      <Layer cam={cam} depth={0.85}>
        <g filter="url(#blur28)" opacity="0.65">
          <ellipse cx="980" cy="480" rx="680" ry="180" fill="#bfd0e2" />
        </g>
        <GhostHeadlights cx={910} cy={410} spread={92} r={12} frame={frame} intensity={0.62} beams={false} />
        <GhostHeadlights cx={980} cy={448} spread={155} r={18} frame={frame} intensity={0.8} beams={false} />
        <GhostHeadlights cx={1060} cy={495} spread={250} r={28} frame={frame} intensity={0.98} beams={false} />
        <BarrierArm x={500} y={620} width={760} s={0.68} taut frame={frame} showSign={false} />
      </Layer>
      <Snowfall frame={frame} n={95} op={0.6} />
      {/* Interior cabin framing & frosted multi-pane window */}
      <g>
        <path d="M0,0 L1920,0 L1920,1080 L0,1080 Z M240,86 L1680,86 L1680,610 L240,610 Z" fill="#18120e" fillRule="evenodd" opacity="0.98" />
        <rect x="240" y="86" width="1440" height="24" fill="#2d2119" />
        <line x1="960" y1="86" x2="960" y2="610" stroke="#221913" strokeWidth="24" />
        <line x1="240" y1="348" x2="1680" y2="348" stroke="#221913" strokeWidth="20" />
        {/* Single gleaming 2027 silver dollar resting on the sill outside cracked sash */}
        <Coin2027 x={1260} y={592} r={42} label="$1" tilt={-6} />
        {/* Wooden booth counter inside */}
        <rect x="0" y="610" width="1920" height="470" fill="#2a1e16" />
        <rect x="0" y="610" width="1920" height="24" fill="#423023" />
        {/* Locked brass-handled cash drawer underneath counter front */}
        <g transform="translate(1540 935)">
          <rect x="-250" y="-75" width="500" height="150" rx="6" fill="#211711" stroke="#0f0a07" strokeWidth="6" />
          <rect x="-228" y="-56" width="456" height="112" fill="#2d2017" stroke="#150e0a" strokeWidth="4" />
          <rect x="-54" y="-12" width="108" height="24" rx="8" fill="#b99242" stroke="#4a3817" strokeWidth="4" />
          <text x="0" y="42" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" letterSpacing="3" fill="#9c8a6c">CASH DRAWER — LOCKED</text>
        </g>
        {/* Wooden desk ruler angled toward the sill to push back the coin */}
        <g transform="translate(1155 690) rotate(-32)">
          <rect x="-185" y="-16" width="370" height="32" rx="3" fill="#c79e5e" stroke="#4d3719" strokeWidth="4" />
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1={-155 + i * 28} y1="-16" x2={-155 + i * 28} y2={i % 2 === 0 ? -2 : -7} stroke="#3a2912" strokeWidth="2.5" />
          ))}
        </g>
        {/* Stamped open ledger — SEASON CLOSED / TENDER REFUSED */}
        <g transform="translate(765 825) rotate(-2)">
          <rect x="-335" y="-145" width="670" height="285" rx="7" fill="#3a2318" stroke="#180e0a" strokeWidth="7" />
          <rect x="-315" y="-130" width="310" height="255" fill="url(#paper)" />
          <rect x="5" y="-130" width="310" height="255" fill="#dfd2b4" />
          <line x1="0" y1="-132" x2="0" y2="128" stroke="#634f35" strokeWidth="5" />
          <text x="-160" y="-82" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#4a3b26">DEC 28 — SHIFT LOG</text>
          <text x="-160" y="-30" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fill="#4e402c">Drawer: LOCKED</text>
          <text x="-160" y="14" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fill="#4e402c">Barrier: CHAINED</text>
          <text x="-160" y="58" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fill="#4e402c">Collected: ZERO</text>
          <g transform="translate(160 -4) rotate(-6)">
            <rect x="-132" y="-58" width="264" height="116" fill="none" stroke="#1d222b" strokeWidth="5" />
            <text x="0" y="-16" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fontWeight="bold" fill="#1d222b">SEASON CLOSED</text>
            <text x="0" y="16" textAnchor="middle" fontFamily="Georgia, serif" fontSize="21" fontWeight="bold" fill="#8a2f2b">TENDER REFUSED</text>
            <text x="0" y="44" textAnchor="middle" fontFamily="Georgia, serif" fontSize="17" fill="#1d222b">ZERO COLLECTED</text>
          </g>
        </g>
        {/* Flipped ROAD CLOSED placard leaning up toward the window */}
        <g transform="translate(1545 735) rotate(6)">
          <rect x="-165" y="-62" width="330" height="124" rx="7" fill="#dfd6c2" stroke="#4a3829" strokeWidth="7" />
          <rect x="-148" y="-46" width="296" height="92" fill="none" stroke="#8a2f2b" strokeWidth="4" />
          <text x="0" y="15" textAnchor="middle" fontFamily="Georgia, serif" fontSize="42" letterSpacing="5" fill="#8a2f2b" fontWeight="bold">ROAD CLOSED</text>
        </g>
        <Lantern x={245} y={790} s={1.16} frame={frame} />
      </g>
      <Fog frame={frame} y={1035} op={0.18} speed={0.32} />
    </g>
  );
};

const SnowfieldScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  // Three distant pairs of headlights extinguish one by one across the scene duration
  const progress = clamp01(frame / Math.max(1, dur));
  const farOp = clamp01(1 - progress * 3.2);
  const midOp = clamp01(1.35 - progress * 2.5);
  const nearOp = clamp01(1.75 - progress * 2.2);
  return (
    <Base frame={frame} dur={dur} kind="snowfield" fogOp={0.38}>
      {/* Wide, flat, completely trackless snowfield & buried turnpike under moonlight */}
      <polygon points="340,1080 810,670 1130,670 1640,1080" fill="#8ea3bb" opacity="0.88" />
      <ellipse cx="970" cy="885" rx="680" ry="90" fill="#c7d6e7" opacity="0.34" />
      {/* Distant headlights dimming out one by one into the dark pine line */}
      {farOp > 0.02 && <GhostHeadlights cx={970} cy={655} spread={62} r={8} frame={frame} intensity={farOp * 0.72} beams={false} />}
      {midOp > 0.02 && <GhostHeadlights cx={985} cy={692} spread={104} r={12} frame={frame} intensity={midOp * 0.85} beams={false} />}
      {nearOp > 0.02 && <GhostHeadlights cx={1005} cy={742} spread={152} r={16} frame={frame} intensity={nearOp * 0.92} beams={false} />}
      {/* Tollhouse Four with ROAD CLOSED placard displayed in window */}
      <TollBooth x={365} y={915} s={0.82} frame={frame} lit closedPlacard />
      {/* Slack chained barrier arm standing guard over completely untouched snow */}
      <BarrierArm x={580} y={915} width={760} s={0.88} taut={false} frame={frame} showSign />
      {/* Soft warm amber glow reflecting onto unbroken snow */}
      <ellipse cx="470" cy="940" rx="260" ry="62" fill="url(#amberGlow)" opacity={0.28 * pulse(frame, 2.4)} />
    </Base>
  );
};

const ReceiptScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="receipt" dawn snow={false} fogOp={0.26}>
    {/* Distant silent snow-covered tollhouse under pale winter dawn */}
    <TollBooth x={1440} y={765} s={0.52} frame={frame} lit={false} showChimney />
    {/* Buried dawn turnpike stretching empty behind the post */}
    <polygon points="960,1080 1180,680 1340,680 1620,1080" fill="#8898aa" opacity="0.72" />
    {/* Sharp foreground weathered barrier catch-post + frozen chain + brass padlock + crisp 2027 receipt */}
    <g transform="translate(765 885)">
      {/* Thick weathered wooden barrier post */}
      <rect x="-325" y="-420" width="114" height="585" fill="#3a2b21" stroke="#18110c" strokeWidth="9" />
      <path d="M-335,-420 Q-268,-468 -201,-420 Z" fill="#e1eaf2" />
      {/* End tip of red-and-white striped barrier arm resting on catch bracket */}
      <rect x="-460" y="-265" width="320" height="56" rx="6" fill="#e4dfd2" stroke="#1f252e" strokeWidth="6" />
      <polygon points="-410,-263 -355,-263 -385,-211 -440,-211" fill="#9a2c28" />
      <polygon points="-290,-263 -235,-263 -265,-211 -320,-211" fill="#9a2c28" />
      {/* Heavy triple-wrapped frozen galvanized chain */}
      <ellipse cx="-265" cy="-232" rx="88" ry="52" fill="none" stroke="#8f9dac" strokeWidth="18" strokeDasharray="22 10" />
      <ellipse cx="-262" cy="-214" rx="84" ry="48" fill="none" stroke="#63707f" strokeWidth="15" strokeDasharray="18 10" />
      {/* Brass padlock hanging off right side of post */}
      <g transform="translate(-142 -152)">
        <path d="M-26,-24 Q0,-76 26,-24" fill="none" stroke="#c0cdd9" strokeWidth="15" />
        {/* Crisp bone-dry paper toll receipt tucked cleanly under frozen iron shackle */}
        <TollReceipt x={175} y={14} s={1.25} rot={-7} />
        {/* Padlock shackle & body overlapping left edge of receipt */}
        <path d="M-26,-24 Q0,-76 26,-24" fill="none" stroke="#aebcc9" strokeWidth="14" strokeDasharray="60 40" />
        <rect x="-44" y="-24" width="88" height="82" rx="10" fill="#be9644" stroke="#4c3814" strokeWidth="6" />
        <circle cx="0" cy="14" r="9" fill="#2e210b" />
        <rect x="-5" y="16" width="10" height="20" fill="#2e210b" />
      </g>
    </g>
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "tollroad": return <TollroadScene frame={frame} dur={dur} />;
      case "booth": return <BoothScene frame={frame} dur={dur} />;
      case "barrier": return <BarrierScene frame={frame} dur={dur} />;
      case "headlights": return <HeadlightsScene frame={frame} dur={dur} />;
      case "ledger": return <LedgerScene frame={frame} dur={dur} />;
      case "coins": return <CoinsScene frame={frame} dur={dur} />;
      case "keeper": return <KeeperScene frame={frame} dur={dur} />;
      case "snowfield": return <SnowfieldScene frame={frame} dur={dur} />;
      case "receipt": return <ReceiptScene frame={frame} dur={dur} />;
      default: return <TollroadScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-tollhouse.webp")} style={{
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
