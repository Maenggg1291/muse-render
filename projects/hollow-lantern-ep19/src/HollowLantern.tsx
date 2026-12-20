import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep19 — The Ferris Wheel at the Winter Fairgrounds That Turns Without Power.
// Night File 2.5D layered parallax fog/forest + winter county fairgrounds.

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
  casewall: [-24, 22, 10, -8, 1.0, 1.06],
  fairgrounds: [30, -32, -8, 8, 1.01, 1.08],
  wheel: [-18, 18, 16, -18, 1.0, 1.09],
  booth: [22, -18, -10, 8, 1.02, 1.1],
  gondola: [-14, 14, 8, -10, 1.03, 1.12],
  midway: [16, -16, 12, -12, 1.0, 1.1],
  lights: [-28, 24, -10, 10, 1.02, 1.09],
  watchman: [20, -22, -12, 10, 1.01, 1.08],
  snowfield: [-24, 26, 8, -8, 1.02, 1.09],
  ticket: [18, -18, 10, -10, 1.0, 1.09],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.fairgrounds;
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
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.5" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e9dfc8" /><stop offset="100%" stopColor="#cbbd9c" />
    </linearGradient>
    <linearGradient id="snowg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#aebfd2" /><stop offset="100%" stopColor="#5f738c" />
    </linearGradient>
    <linearGradient id="ticketRed" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#b93a32" /><stop offset="100%" stopColor="#86231e" />
    </linearGradient>
    <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="blur14" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
    <filter id="blur28" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="28" /></filter>
  </defs>
);

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 19, n = 135, op = 0.82 }) => {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: n }, () => ({ x: rnd() * 2100 - 90, y: rnd() * 560 - 40, r: 0.8 + rnd() * 1.9, o: 0.25 + rnd() * 0.75 }));
  return <g opacity={op}>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe7f2" opacity={s.o} />)}</g>;
};
const Moon: React.FC<{ x?: number; y?: number; r?: number }> = ({ x = 1560, y = 165, r = 58 }) => (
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
    const rnd = mulberry32(41);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number; fence?: boolean }> = ({ frame, seed = 99, fence = true }) => {
  const rnd = mulberry32(seed);
  const branches = Array.from({ length: 8 }, (_, i) => ({
    x: (i % 2 === 0 ? -70 + rnd() * 300 : 1680 + rnd() * 300), y: rnd() * 940, len: 250 + rnd() * 400,
    ang: (i % 2 === 0 ? 18 + rnd() * 28 : 134 + rnd() * 28), ph: rnd() * 6.28,
  }));
  return (
    <g filter="url(#blur6)" opacity="0.52">
      {fence && (
        <g stroke="#060f1a" fill="#060f1a">
          <rect x="40" y="640" width="38" height="480" />
          <rect x="1840" y="620" width="42" height="500" />
          <line x1="-120" y1="760" x2="290" y2="795" strokeWidth="14" />
          <line x1="-120" y1="880" x2="270" y2="915" strokeWidth="14" />
          <line x1="1640" y1="780" x2="2040" y2="750" strokeWidth="14" />
          <line x1="1660" y1="900" x2="2040" y2="870" strokeWidth="14" />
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

const Snowfall: React.FC<{ frame: number; n?: number; op?: number; speed?: number }> = ({ frame, n = 140, op = 0.82, speed = 2.1 }) => {
  const rnd = mulberry32(1919);
  const flakes = Array.from({ length: n }, () => ({ x: rnd() * 2200 - 140, y: rnd() * 1200, r: 1.5 + rnd() * 4.0, ph: rnd() * 6.28, v: 0.6 + rnd() * 0.85 }));
  return <g opacity={op}>{flakes.map((f, i) => {
    const y = ((f.y + frame * speed * f.v) % 1240) - 80;
    const x = f.x + Math.sin(frame * 0.02 + f.ph) * 24 + ((frame * 0.3 * f.v) % 200);
    return <circle key={i} cx={x} cy={y} r={f.r} fill="#eef3fa" opacity={0.42 + (i % 5) * 0.11} />;
  })}</g>;
};

// ---------- Ep19 Fairgrounds & Ferris Wheel Components ----------

const FerrisWheel: React.FC<{
  cx: number; cy: number; r: number; frame: number;
  speed?: number; lit?: boolean; frozen?: boolean; showMotorShack?: boolean; openBottomCar?: boolean;
}> = ({ cx, cy, r, frame, speed = 0.0045, lit = false, frozen = false, showMotorShack = false, openBottomCar = true }) => {
  // Car index 8 (Car Nine) starts near bottom when frozen=false, or up on eastern arc when frozen=true
  const baseAngle = frozen ? -0.35 : Math.PI / 2 - (8 * Math.PI * 2) / 12 + frame * speed;
  const spokeCount = 12;
  const legSpread = r * 0.56;
  const baseY = cy + r * 1.16;

  return (
    <g>
      {lit && (
        <circle cx={cx} cy={cy} r={r * 1.45} fill="url(#amberGlow)" opacity={0.34 * pulse(frame, 1.5)} />
      )}
      {/* Rear A-frame support legs */}
      <g stroke="#131e2c" strokeWidth={Math.max(8, r * 0.042)} strokeLinecap="round">
        <line x1={cx - r * 0.06} y1={cy} x2={cx - legSpread} y2={baseY} />
        <line x1={cx + r * 0.06} y1={cy} x2={cx + legSpread} y2={baseY} />
        <line x1={cx - legSpread * 0.56} y1={cy + r * 0.62} x2={cx + legSpread * 0.56} y2={cy + r * 0.62} strokeWidth={Math.max(5, r * 0.024)} />
      </g>
      {/* Rotating wheel structure */}
      <g>
        {/* Outer and inner steel rims */}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#182738" strokeWidth={Math.max(6, r * 0.03)} />
        <circle cx={cx} cy={cy} r={r * 0.86} fill="none" stroke="#1d2f44" strokeWidth={Math.max(4, r * 0.018)} />
        <circle cx={cx} cy={cy} r={r * 0.44} fill="none" stroke="#152333" strokeWidth={Math.max(3, r * 0.015)} />
        {frozen && (
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#d5e2ef" strokeWidth={Math.max(2, r * 0.01)} opacity="0.65" strokeDasharray="18 14" />
        )}
        {/* 12 spokes + cross braces + rim bulbs */}
        {Array.from({ length: spokeCount }, (_, i) => {
          const a = baseAngle + (i * Math.PI * 2) / spokeCount;
          const aNext = baseAngle + ((i + 1) * Math.PI * 2) / spokeCount;
          const x2 = cx + Math.cos(a) * r;
          const y2 = cy + Math.sin(a) * r;
          const xm = cx + Math.cos(a) * (r * 0.86);
          const ym = cy + Math.sin(a) * (r * 0.86);
          const xn = cx + Math.cos(aNext) * (r * 0.86);
          const yn = cy + Math.sin(aNext) * (r * 0.86);
          const b1x = cx + Math.cos(a) * (r * 0.66);
          const b1y = cy + Math.sin(a) * (r * 0.66);
          const bMidA = (a + aNext) / 2;
          const b2x = cx + Math.cos(bMidA) * r;
          const b2y = cy + Math.sin(bMidA) * r;
          const p1 = pulse(frame, i * 0.9);
          const p2 = pulse(frame, i * 1.4 + 2);
          return (
            <g key={i}>
              <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#1a2c40" strokeWidth={Math.max(3, r * 0.014)} />
              <line x1={xm} y1={ym} x2={xn} y2={yn} stroke="#142231" strokeWidth={Math.max(2, r * 0.009)} />
              {frozen && <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#cfe0ee" strokeWidth={Math.max(1.5, r * 0.005)} opacity="0.4" />}
              {lit && (
                <g>
                  <circle cx={x2} cy={y2} r={r * 0.065} fill="url(#amberGlow)" opacity={0.85 * p1} />
                  <circle cx={x2} cy={y2} r={Math.max(3.5, r * 0.016)} fill="#ffd898" opacity={p1} />
                  <circle cx={b2x} cy={b2y} r={r * 0.055} fill="url(#amberGlow)" opacity={0.78 * p2} />
                  <circle cx={b2x} cy={b2y} r={Math.max(3, r * 0.013)} fill="#ffb84d" opacity={p2} />
                  <circle cx={b1x} cy={b1y} r={r * 0.048} fill="url(#amberGlow)" opacity={0.68 * p1} />
                  <circle cx={b1x} cy={b1y} r={Math.max(2.6, r * 0.011)} fill="#ffb84d" opacity={p1} />
                </g>
              )}
            </g>
          );
        })}
        {/* Hub axle */}
        <circle cx={cx} cy={cy} r={r * 0.095} fill="#0e1724" stroke="#2d435c" strokeWidth={Math.max(3, r * 0.014)} />
        <circle cx={cx} cy={cy} r={r * 0.04} fill={lit ? "#ffb84d" : "#25374c"} opacity={lit ? 0.9 * pulse(frame, 4) : 1} />

        {/* 12 Upright Hanging Gondolas */}
        {Array.from({ length: spokeCount }, (_, i) => {
          const a = baseAngle + (i * Math.PI * 2) / spokeCount;
          const gx = cx + Math.cos(a) * r;
          const gy = cy + Math.sin(a) * r;
          const isCarNine = i === 8;
          const gw = r * 0.14;
          const gh = r * 0.16;
          const sway = frozen ? 0 : Math.sin(frame * 0.025 + i * 1.1) * 1.6;
          return (
            <g key={i} transform={`translate(${gx} ${gy}) rotate(${sway})`}>
              {/* Hanger bar */}
              <line x1="0" y1="0" x2="0" y2={gh * 0.42} stroke="#233447" strokeWidth={Math.max(2.5, r * 0.01)} />
              {/* Canopy roof */}
              <path d={`M${-gw * 0.65},${gh * 0.42} Q0,${gh * 0.22} ${gw * 0.65},${gh * 0.42} Z`} fill={isCarNine ? "#2c4c6b" : "#162332"} />
              {/* Support struts */}
              <line x1={-gw * 0.46} y1={gh * 0.42} x2={-gw * 0.46} y2={gh * 0.92} stroke="#1c2c3d" strokeWidth={Math.max(2, r * 0.008)} />
              <line x1={gw * 0.46} y1={gh * 0.42} x2={gw * 0.46} y2={gh * 0.92} stroke="#1c2c3d" strokeWidth={Math.max(2, r * 0.008)} />
              {/* Gondola tub */}
              <rect x={-gw * 0.52} y={gh * 0.86} width={gw * 1.04} height={gh * 0.52} rx={gw * 0.12} fill={isCarNine ? "#3b658c" : "#1c2c3d"} stroke="#0d1622" strokeWidth={Math.max(1.5, r * 0.006)} />
              {/* Car Nine open half-door & lifted bar */}
              {isCarNine && openBottomCar && !frozen && (
                <g>
                  <line x1={gw * 0.52} y1={gh * 0.9} x2={gw * 0.96} y2={gh * 1.05} stroke="#4e7ea8" strokeWidth={Math.max(3, r * 0.014)} strokeLinecap="round" />
                  <line x1={-gw * 0.4} y1={gh * 0.86} x2={gw * 0.28} y2={gh * 0.56} stroke="#9bb2c9" strokeWidth={Math.max(2, r * 0.008)} />
                </g>
              )}
              {frozen && <rect x={-gw * 0.58} y={gh * 0.34} width={gw * 1.16} height={gh * 0.09} rx="2" fill="#d7e4f0" opacity="0.75" />}
            </g>
          );
        })}
      </g>

      {/* Wooden loading platform at base */}
      <g transform={`translate(${cx} ${baseY})`}>
        <rect x={-r * 0.72} y="-18" width={r * 1.44} height="34" fill="#2c2119" stroke="#140e0a" strokeWidth="4" />
        <path d={`M${-r * 0.74},-18 Q0,-34 ${r * 0.74},-18 L${r * 0.74},-6 Q0,-20 ${-r * 0.74},-6 Z`} fill="#cad8e8" opacity="0.9" />
        <rect x={-r * 0.62} y="16" width="18" height="44" fill="#1e1610" />
        <rect x={r * 0.62 - 18} y="16" width="18" height="44" fill="#1e1610" />
      </g>

      {/* Empty concrete motor drive shack with severed cables */}
      {showMotorShack && (
        <g transform={`translate(${cx + legSpread + r * 0.26} ${baseY + 20})`}>
          <circle cx="0" cy="-70" r="170" fill="url(#amberGlow)" opacity={0.38 * pulse(frame, 3.2)} />
          {/* Tin drive shack shell */}
          <rect x="-110" y="-175" width="220" height="175" fill="#27313d" stroke="#111720" strokeWidth="6" />
          <polygon points="-128,-175 0,-225 128,-175" fill="#1c242e" />
          <polygon points="-128,-175 0,-225 128,-175 104,-175 0,-208 -104,-175" fill="#d7e4f0" opacity="0.9" />
          {/* Open doorway revealing bare concrete pad */}
          <rect x="-70" y="-142" width="140" height="142" fill="#0d141d" stroke="#18212b" strokeWidth="5" />
          {/* Concrete motor pad */}
          <rect x="-52" y="-34" width="104" height="34" fill="#5e6873" />
          {/* Four bare anchor bolts */}
          {[-34, -12, 12, 34].map((bx, idx) => (
            <rect key={idx} x={bx - 3} y="-50" width="6" height="18" fill="#7c4f34" />
          ))}
          {/* Severed copper feeder cables hanging from conduit */}
          <path d="M-64,-120 Q-38,-102 -42,-74" fill="none" stroke="#9b5a34" strokeWidth="6" strokeLinecap="round" />
          <path d="M-54,-120 Q-26,-98 -24,-68" fill="none" stroke="#1b1b1b" strokeWidth="7" strokeLinecap="round" />
          <path d="M58,-120 Q34,-96 42,-70" fill="none" stroke="#9b5a34" strokeWidth="6" strokeLinecap="round" />
          {/* Snow drift in doorway */}
          <path d="M-70,0 Q-20,-18 70,0 Z" fill="#c9d8e8" opacity="0.88" />
        </g>
      )}
    </g>
  );
};

const TicketBooth: React.FC<{ x: number; y: number; s?: number; frame: number; shutterOpen?: boolean; bellRing?: boolean }> =
  ({ x, y, s = 1, frame, shutterOpen = false, bellRing = false }) => {
    const ringPulse = bellRing ? (Math.sin(frame * 0.25) > 0.35 ? 1 : 0.25) : 0;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <circle cx="0" cy="-210" r="360" fill="url(#amberGlow)" opacity={0.44 * pulse(frame, 2.2)} />
        {/* Wooden booth body */}
        <rect x="-175" y="-390" width="350" height="390" fill="#3a2c24" stroke="#18120e" strokeWidth="9" />
        {[-120, -60, 0, 60, 120].map((lx, i) => (
          <line key={i} x1={lx} y1="-390" x2={lx} y2="0" stroke="#241b15" strokeWidth="5" />
        ))}
        {/* Peaked roof with heavy snow */}
        <polygon points="-225,-390 0,-520 225,-390" fill="#231915" stroke="#120d0b" strokeWidth="8" />
        <polygon points="-225,-390 0,-520 225,-390 185,-390 0,-486 -185,-390" fill="#d9e4ef" opacity="0.95" />
        {/* TICKETS header fascia */}
        <rect x="-148" y="-374" width="296" height="58" rx="4" fill="#5e2420" stroke="#221210" strokeWidth="5" />
        <text x="0" y="-334" textAnchor="middle" fontFamily="Georgia, serif" fontSize="36" letterSpacing="7" fill="#e9dfc8">TICKETS</text>
        {/* Window opening + brass grate */}
        <rect x="-126" y="-296" width="252" height="168" fill="#09111c" stroke="#1a130e" strokeWidth="9" />
        {/* Brass bars */}
        {[-84, -42, 0, 42, 84].map((bx, i) => (
          <line key={i} x1={bx} y1="-296" x2={bx} y2="-128" stroke="#9c7e44" strokeWidth="6" />
        ))}
        <line x1="-126" y1="-212" x2="126" y2="-212" stroke="#9c7e44" strokeWidth="5" />
        {/* Slatted shutter */}
        {!shutterOpen ? (
          <g>
            <rect x="-122" y="-292" width="244" height="122" fill="#2e241d" opacity="0.9" />
            {[-270, -244, -218, -192].map((sy, i) => (
              <line key={i} x1="-122" y1={sy} x2="122" y2={sy} stroke="#1a130e" strokeWidth="4" />
            ))}
          </g>
        ) : (
          <rect x="-122" y="-292" width="244" height="36" fill="#2e241d" />
        )}
        {/* Counter sill with snow */}
        <rect x="-165" y="-128" width="330" height="24" rx="4" fill="#523e2f" stroke="#18120e" strokeWidth="5" />
        <path d="M-162,-128 Q-80,-142 0,-128 Q80,-140 162,-128 Z" fill="#d7e4f0" opacity="0.88" />
        {/* Brass counter service bell on sill */}
        <g transform="translate(0 -128)">
          <rect x="-26" y="-8" width="52" height="9" rx="3" fill="#755a2c" />
          <path d="M-22,-8 Q0,-34 22,-8 Z" fill="#d2aa52" stroke="#5c461f" strokeWidth="2.5" />
          <circle cx="0" cy="-24" r="4.5" fill="#f2d68a" />
          {bellRing && (
            <g fill="none" stroke="#ffb84d" strokeWidth="3.5" opacity={0.75 * ringPulse}>
              <path d="M-40,-24 Q-48,-16 -40,-8" />
              <path d="M40,-24 Q48,-16 40,-8" />
              <path d="M-54,-32 Q-66,-16 -54,0" opacity="0.55" />
              <path d="M54,-32 Q66,-16 54,0" opacity="0.55" />
            </g>
          )}
        </g>
        {/* Padlock on lower shutter hasp */}
        {!shutterOpen && (
          <g transform="translate(86 -144)">
            <path d="M-8,-12 Q0,-26 8,-12" fill="none" stroke="#9aa5b0" strokeWidth="4" />
            <rect x="-12" y="-12" width="24" height="22" rx="3" fill="#b48d3e" stroke="#4a3817" strokeWidth="2" />
          </g>
        )}
        {/* Hanging lantern on iron bracket */}
        <line x1="-175" y1="-310" x2="-228" y2="-310" stroke="#161210" strokeWidth="8" />
        <Lantern x={-228} y={-246} s={0.74} frame={frame} />
      </g>
    );
  };

const FairgroundStall: React.FC<{ x: number; y: number; s?: number; flip?: boolean }> = ({ x, y, s = 1, flip = false }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <rect x="-160" y="-270" width="320" height="270" fill="#2c2420" stroke="#130f0d" strokeWidth="7" />
    {/* Shuttered game window */}
    <rect x="-128" y="-212" width="256" height="106" fill="#1b1614" stroke="#100c0b" strokeWidth="6" />
    {[-80, -30, 20, 70].map((bx, i) => <line key={i} x1={bx} y1="-212" x2={bx} y2="-106" stroke="#2d241f" strokeWidth="5" />)}
    {/* Striped sagging awning */}
    <polygon points="-188,-270 188,-270 172,-206 -172,-206" fill="#632624" />
    {[-140, -60, 20, 100].map((ax, i) => (
      <polygon key={i} points={`${ax},-270 ${ax + 40},-270 ${ax + 34},-206 ${ax - 6},-206`} fill="#cfc5b2" opacity="0.82" />
    ))}
    {/* Snow crust on roof */}
    <path d="M-192,-270 Q0,-304 192,-270 L186,-254 Q0,-282 -186,-254 Z" fill="#d4e1ee" opacity="0.92" />
    <ellipse cx="0" cy="4" rx="185" ry="26" fill="#c2d2e3" opacity="0.72" />
  </g>
);

const StringLights: React.FC<{
  x1: number; y1: number; x2: number; y2: number; sag?: number; count?: number; frame: number; lit?: boolean; litCount?: number;
}> = ({ x1, y1, x2, y2, sag = 70, count = 9, frame, lit = true, litCount }) => {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 + sag;
  const activeMax = litCount !== undefined ? litCount : (lit ? count : 0);
  return (
    <g>
      <path d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`} fill="none" stroke="#131d29" strokeWidth="4" />
      {Array.from({ length: count }, (_, i) => {
        const t = (i + 1) / (count + 1);
        const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
        const by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
        const on = i < activeMax;
        const p = pulse(frame, i * 1.3 + x1 * 0.01);
        return (
          <g key={i}>
            <line x1={bx} y1={by} x2={bx} y2={by + 12} stroke="#1a2430" strokeWidth="3" />
            {on ? (
              <g>
                <circle cx={bx} cy={by + 18} r="44" fill="url(#amberGlow)" opacity={0.82 * p} />
                <circle cx={bx} cy={by + 18} r="9" fill="#ffe1a8" opacity={p} />
              </g>
            ) : (
              <circle cx={bx} cy={by + 18} r="7" fill="#233142" opacity="0.85" />
            )}
          </g>
        );
      })}
    </g>
  );
};

const CrowdChainSign: React.FC<{ x: number; y: number; s?: number; closedVisible?: boolean }> =
  ({ x, y, s = 1, closedVisible = true }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Left & right snow-capped wooden boarding posts */}
      <rect x="-240" y="-170" width="32" height="190" fill="#2b2018" stroke="#120d0a" strokeWidth="5" />
      <rect x="208" y="-170" width="32" height="190" fill="#2b2018" stroke="#120d0a" strokeWidth="5" />
      <path d="M-246,-170 Q-224,-188 -202,-170 Z" fill="#d7e4f0" />
      <path d="M202,-170 Q224,-188 246,-170 Z" fill="#d7e4f0" />
      {/* Rusted iron crowd-chain draped across posts */}
      <path d="M-212,-128 Q0,-56 212,-128" fill="none" stroke="#5b3a29" strokeWidth="12" strokeDasharray="16 8" strokeLinecap="round" />
      <path d="M-212,-128 Q0,-56 212,-128" fill="none" stroke="#2d1c13" strokeWidth="4" strokeDasharray="8 16" />
      {/* Weathered tin CLOSED sign */}
      {closedVisible && (
        <g transform="translate(0 -92) rotate(-2)">
          <rect x="-126" y="-44" width="252" height="88" rx="6" fill="#d8cfb9" stroke="#4a3829" strokeWidth="6" />
          <rect x="-114" y="-32" width="228" height="64" fill="none" stroke="#8a2f2b" strokeWidth="4" />
          <text x="0" y="13" textAnchor="middle" fontFamily="Georgia, serif" fontSize="42" letterSpacing="8" fill="#8a2f2b" fontWeight="bold">CLOSED</text>
        </g>
      )}
    </g>
  );

const RedTicket: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = -6 }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${rot})`}>
    <rect x="-195" y="-98" width="390" height="196" rx="10" fill="url(#ticketRed)" stroke="#4c1411" strokeWidth="6" />
    {/* Scalloped side ticket notches */}
    <circle cx="-195" cy="0" r="24" fill="#0d1724" />
    <circle cx="195" cy="0" r="24" fill="#0d1724" />
    <rect x="-166" y="-76" width="332" height="152" fill="none" stroke="#efe3c8" strokeWidth="4" strokeDasharray="10 6" />
    <text x="0" y="-38" textAnchor="middle" fontFamily="Georgia, serif" fontSize="21" letterSpacing="3" fill="#f3e6cc">HOLLIS COUNTY FAIR</text>
    <line x1="-140" y1="-22" x2="140" y2="-22" stroke="#efe3c8" strokeWidth="2.5" opacity="0.8" />
    <text x="0" y="18" textAnchor="middle" fontFamily="Georgia, serif" fontSize="31" letterSpacing="2" fill="#fff3d6" fontWeight="bold">ADMIT ONE — DEC 27</text>
    <text x="0" y="54" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" letterSpacing="1" fill="#f2d6c4">CAR NINE • HELD FOR NEXT TURN</text>
  </g>
);

// ---------- Base Scene Wrapper ----------

const Base: React.FC<{ frame: number; dur: number; kind: string; dawn?: boolean; snow?: boolean; children: React.ReactNode }> =
  ({ frame, dur, kind, dawn = false, snow = true, children }) => {
    const cam = getCam(kind, frame, dur);
    return (
      <g>
        <Sky dawn={dawn} />
        {!dawn && <Moon />}
        <Layer cam={cam} depth={0.22}><PineBand seed={31} baseY={640} h={290} color={dawn ? "#39485b" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={77} baseY={720} h={350} color={dawn ? "#283645" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={dawn ? 0.34 : 0.46} speed={0.55} tint={dawn ? "#d4dde6" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={145} op={0.78} speed={2.1} />}
      </g>
    );
  };

// ---------- 10 Distinct Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cam = getCam("casewall", frame, dur);
  const cards = [
    { x: 300, y: 295, r: -4, label: "WHEEL", kind: "wheel" },
    { x: 635, y: 248, r: 3, label: "BOOTH", kind: "booth" },
    { x: 965, y: 306, r: -2, label: "GONDOLA", kind: "gondola" },
    { x: 1295, y: 252, r: 4, label: "MIDWAY", kind: "midway" },
    { x: 1588, y: 312, r: -3, label: "TICKET", kind: "ticket" },
  ];
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#10151f" />
      <rect x="-260" y="-160" width="2440" height="1400" fill="#1c2735" opacity="0.55" />
      <Layer cam={cam} depth={1}>
        <text x="960" y="148" textAnchor="middle" fontFamily="Georgia, serif" fontSize="50" letterSpacing="6" fill="#e8e2d0">CASE FILE - WINTER FAIRGROUNDS</text>
        <line x1="360" y1="164" x2="1560" y2="164" stroke="#8a2f2b" strokeWidth="4" />
        {cards.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y + 56}) rotate(${c.r})`}>
            <rect x="-132" y="-118" width="264" height="300" fill="#e9e4d6" />
            <rect x="-114" y="-100" width="228" height="216" fill="#0d1c33" />
            {c.kind === "wheel" && (
              <g transform="translate(0 8) scale(0.24)">
                <FerrisWheel cx={0} cy={-40} r={290} frame={frame} lit={false} />
              </g>
            )}
            {c.kind === "booth" && (
              <g transform="translate(0 96) scale(0.36)">
                <TicketBooth x={0} y={0} frame={frame} bellRing />
              </g>
            )}
            {c.kind === "gondola" && (
              <g transform="translate(0 16)">
                <rect x="-92" y="66" width="184" height="24" fill="#3a2c22" />
                <path d="M-54,-46 Q0,-68 54,-46 Z" fill="#2c4c6b" />
                <line x1="-42" y1="-46" x2="-42" y2="24" stroke="#1e2f42" strokeWidth="5" />
                <line x1="42" y1="-46" x2="42" y2="24" stroke="#1e2f42" strokeWidth="5" />
                <rect x="-48" y="12" width="96" height="44" rx="6" fill="#3b658c" />
                <line x1="48" y1="18" x2="88" y2="34" stroke="#5a8ab5" strokeWidth="7" strokeLinecap="round" />
                <circle cx="0" cy="-76" r="24" fill="url(#amberGlow)" opacity={0.8 * pulse(frame, 2)} />
                <circle cx="0" cy="-76" r="5" fill="#ffb84d" />
              </g>
            )}
            {c.kind === "midway" && (
              <g transform="translate(0 40)">
                <polygon points="-108,74 -34,-40 34,-40 108,74" fill="#6b7e96" />
                <rect x="-102" y="-12" width="54" height="58" fill="#322722" />
                <rect x="48" y="-12" width="54" height="58" fill="#322722" />
                <circle cx="0" cy="-76" r="46" fill="none" stroke="#ffb84d" strokeWidth="4" opacity="0.7" />
              </g>
            )}
            {c.kind === "ticket" && (
              <g transform="translate(0 6) scale(0.5)">
                <RedTicket x={0} y={0} rot={-4} />
              </g>
            )}
            <text x="0" y="156" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" letterSpacing="3" fill="#33302a">{c.label}</text>
            <circle cx="0" cy="-118" r="13" fill="#b03a32" /><circle cx="-4" cy="-122" r="4" fill="#e8a49e" />
          </g>
        ))}
        {/* Connecting red string */}
        <polyline points="300,234 635,188 965,246 1295,192 1588,252" fill="none" stroke="#b03a32" strokeWidth="4" opacity="0.86" />
        <polyline points="300,234 965,246 1588,252" fill="none" stroke="#b03a32" strokeWidth="3" opacity="0.52" />
        {/* Owen Brooks's three winter watchman rules */}
        <g transform="translate(610 742) rotate(-2)">
          <rect x="-370" y="-122" width="740" height="244" fill="url(#paper)" />
          <text x="0" y="-68" textAnchor="middle" fontFamily="Georgia, serif" fontSize="32" fill="#4a3b26">WINTER WATCHMAN RULES — O. BROOKS</text>
          <text x="0" y="-14" textAnchor="middle" fontFamily="Georgia, serif" fontSize="29" fill="#5a4a33">1. Never count the lit bulbs.</text>
          <text x="0" y="34" textAnchor="middle" fontFamily="Georgia, serif" fontSize="29" fill="#5a4a33">2. Never answer the ticket booth bell.</text>
          <text x="0" y="82" textAnchor="middle" fontFamily="Georgia, serif" fontSize="29" fill="#5a4a33">3. Never step into the open gondola.</text>
        </g>
        {/* Warning stamp */}
        <g transform={`translate(1395 742) rotate(${closing ? -7 : -5})`}>
          <rect x="-345" y="-62" width="690" height="124" fill="none" stroke="#b03a32" strokeWidth="7" opacity="0.92" />
          <text x="0" y="15" textAnchor="middle" fontFamily="Georgia, serif" fontSize="37" letterSpacing="3" fill="#c94f46">
            {closing ? "DO NOT BOARD CAR NINE" : "DO NOT COUNT THE BULBS"}
          </text>
        </g>
        {closing && (
          <g transform="translate(1070 618) rotate(8) scale(0.46)">
            <RedTicket x={0} y={0} rot={0} />
            <circle cx="0" cy="-84" r="18" fill="#b03a32" />
          </g>
        )}
        <Lantern x={176} y={880} s={0.95} frame={frame} />
        <Lantern x={1760} y={880} s={0.95} frame={frame} />
      </Layer>
      <Fog frame={frame} y={1000} op={0.24} speed={0.4} />
    </g>
  );
};

const FairgroundsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="fairgrounds">
    {/* Distant Ferris wheel towering behind the snow-covered grounds */}
    <FerrisWheel cx={1280} cy={435} r={240} frame={frame} speed={0.0025} lit={false} />
    {/* Shuttered fair barns */}
    <g transform="translate(360 760)">
      <rect x="-220" y="-170" width="440" height="170" fill="#231c1a" stroke="#110d0b" strokeWidth="6" />
      <polygon points="-250,-170 0,-290 250,-170" fill="#1b1514" />
      <polygon points="-250,-170 0,-290 250,-170 210,-170 0,-260 -210,-170" fill="#d1deec" opacity="0.92" />
      <rect x="-66" y="-110" width="132" height="110" fill="#15100f" />
    </g>
    <FairgroundStall x={1650} y={810} s={0.78} flip />
    {/* Snowy entrance road */}
    <polygon points="580,1080 860,700 1080,700 1380,1080" fill="#63768d" opacity="0.88" />
    {/* Weathered timber fairgrounds entrance archway */}
    <g transform="translate(960 880)">
      <rect x="-320" y="-420" width="36" height="440" fill="#2c2018" stroke="#120d0a" strokeWidth="5" />
      <rect x="284" y="-420" width="36" height="440" fill="#2c2018" stroke="#120d0a" strokeWidth="5" />
      <path d="M-340,-390 Q0,-490 340,-390 L340,-315 Q0,-412 -340,-315 Z" fill="#382920" stroke="#140e0b" strokeWidth="6" />
      <path d="M-344,-390 Q0,-494 344,-390 L330,-374 Q0,-474 -330,-374 Z" fill="#d7e4f0" opacity="0.9" />
      <text x="0" y="-364" textAnchor="middle" fontFamily="Georgia, serif" fontSize="36" letterSpacing="6" fill="#dfd5bf">HOLLIS COUNTY FAIR</text>
      {/* Snow-topped chain-link fence flanking gate */}
      <g stroke="#2a394b" strokeWidth="4" opacity="0.8">
        <line x1="-880" y1="-160" x2="-320" y2="-160" /><line x1="-880" y1="-90" x2="-320" y2="-90" />
        <line x1="320" y1="-160" x2="880" y2="-160" /><line x1="320" y1="-90" x2="880" y2="-90" />
      </g>
      <Lantern x={-302} y={-240} s={0.68} frame={frame} />
      <Lantern x={302} y={-240} s={0.68} frame={frame} />
    </g>
  </Base>
);

const WheelScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="wheel">
    <FerrisWheel cx={860} cy={430} r={345} frame={frame} speed={0.0052} lit={false} showMotorShack openBottomCar />
    {/* Watchman lantern lighting the empty concrete pad */}
    <Lantern x={1255} y={845} s={0.85} frame={frame} />
  </Base>
);

const BoothScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="booth">
    {/* Looming dark turning wheel behind pines */}
    <FerrisWheel cx={1430} cy={410} r={260} frame={frame} speed={0.0048} lit={false} />
    {/* Hero Ticket Booth with ringing brass counter bell */}
    <TicketBooth x={740} y={960} s={1.18} frame={frame} shutterOpen={false} bellRing />
    <ellipse cx="740" cy="968" rx="340" ry="44" fill="#c9d8e8" opacity="0.88" />
  </Base>
);

const GondolaScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("gondola", frame, dur);
  const sway = Math.sin(frame * 0.025) * 1.4;
  return (
    <g>
      <Sky /><Moon x={1580} y={150} r={52} />
      <Layer cam={cam} depth={0.25}><PineBand seed={43} baseY={640} h={280} color="#0b1a2b" /></Layer>
      <Layer cam={cam} depth={0.55}><PineBand seed={81} baseY={730} h={340} color="#0a1c14" /></Layer>
      <SnowGround y={700} />
      <Layer cam={cam} depth={1}>
        {/* Towering lattice spokes & wheel rim curving upward behind Car Nine */}
        <g stroke="#172536" strokeWidth="18" fill="none">
          <circle cx="960" cy="40" r="680" />
          <circle cx="960" cy="40" r="590" strokeWidth="10" />
          {[-42, -22, 0, 22, 42].map((deg, i) => {
            const rad = ((90 + deg) * Math.PI) / 180;
            return <line key={i} x1="960" y1="40" x2={960 + Math.cos(rad) * 700} y2={40 + Math.sin(rad) * 700} strokeWidth="11" />;
          })}
        </g>
        {/* Single warm amber bulb overhead above boarding ramp */}
        <g transform="translate(960 220)">
          <line x1="0" y1="-220" x2="0" y2="0" stroke="#141e2a" strokeWidth="6" />
          <circle cx="0" cy="18" r="360" fill="url(#amberGlow)" opacity={0.62 * pulse(frame, 2)} />
          <circle cx="0" cy="18" r="18" fill="#ffe2a8" opacity={pulse(frame, 2)} />
        </g>
        {/* Snowy wooden loading platform & steps */}
        <g transform="translate(960 930)">
          <rect x="-560" y="-28" width="1120" height="72" fill="#32251c" stroke="#140e0a" strokeWidth="8" />
          <rect x="-580" y="-36" width="1160" height="18" rx="6" fill="#d7e4f0" opacity="0.92" />
          <rect x="-360" y="44" width="720" height="36" fill="#261c15" />
          <rect x="-380" y="42" width="760" height="12" fill="#cad8e8" opacity="0.88" />
          {/* Wooden boarding railings */}
          <rect x="-510" y="-190" width="24" height="170" fill="#2c2119" />
          <rect x="486" y="-190" width="24" height="170" fill="#2c2119" />
          <rect x="-520" y="-175" width="260" height="20" fill="#3a2c22" />
          <rect x="260" y="-175" width="260" height="20" fill="#3a2c22" />
        </g>
        {/* Close-up of Car Nine halted dead-center with door swung open & safety bar up */}
        <g transform={`translate(960 560) rotate(${sway})`}>
          {/* Hanger steel yoke */}
          <line x1="0" y1="-240" x2="0" y2="-110" stroke="#26384d" strokeWidth="18" />
          {/* Canopy roof */}
          <path d="M-215,-110 Q0,-176 215,-110 Z" fill="#2b4c6b" stroke="#111e2b" strokeWidth="8" />
          <path d="M-210,-112 Q0,-172 210,-112 L185,-106 Q0,-156 -185,-106 Z" fill="#d7e4f0" opacity="0.86" />
          {/* Side struts */}
          <line x1="-168" y1="-110" x2="-168" y2="140" stroke="#1c2f42" strokeWidth="14" />
          <line x1="168" y1="-110" x2="168" y2="140" stroke="#1c2f42" strokeWidth="14" />
          {/* Interior swept bone-dry wooden bench & ribbed floor */}
          <rect x="-152" y="44" width="304" height="96" fill="#182430" />
          <rect x="-142" y="54" width="284" height="28" fill="#4f3e2e" />
          <rect x="-152" y="132" width="304" height="22" fill="#324152" />
          {/* Faded blue steel gondola body */}
          <rect x="-185" y="102" width="240" height="148" rx="14" fill="#3a638a" stroke="#132230" strokeWidth="9" />
          {/* Number 9 stencil */}
          <text x="-70" y="198" textAnchor="middle" fontFamily="Georgia, serif" fontSize="66" fill="#d9e2ec" opacity="0.86">9</text>
          {/* Open half-door swung wide outward to the right */}
          <g transform="translate(58 102) skewY(12)">
            <rect x="0" y="0" width="175" height="142" rx="10" fill="#4a79a3" stroke="#132230" strokeWidth="8" />
            <circle cx="146" cy="54" r="10" fill="#c7a552" />
          </g>
          {/* Raised iron safety lap bar */}
          <line x1="-158" y1="88" x2="128" y2="-38" stroke="#9eb2c7" strokeWidth="12" strokeLinecap="round" />
        </g>
      </Layer>
      <Fog frame={frame} y={840} op={0.5} speed={0.6} />
      <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} seed={105} /></Layer>
      <Snowfall frame={frame} n={130} op={0.78} />
    </g>
  );
};

const MidwayScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="midway">
    {/* Snow-covered perspective midway corridor */}
    <polygon points="340,1080 810,670 1110,670 1580,1080" fill="#60738a" />
    <polygon points="480,1080 860,675 1060,675 1440,1080" fill="#8296ad" opacity="0.88" />
    {/* Ferris wheel turning slowly at the far end of the midway */}
    <FerrisWheel cx={960} cy={410} r={260} frame={frame} speed={0.0042} lit={false} />
    {/* Flanking shuttered game stalls receding into perspective */}
    <FairgroundStall x={590} y={760} s={0.62} />
    <FairgroundStall x={1330} y={760} s={0.62} flip />
    <FairgroundStall x={340} y={910} s={0.96} />
    <FairgroundStall x={1580} y={910} s={0.96} flip />
    {/* Unlit festoon wires sagging across the midway */}
    <StringLights x1={220} y1={520} x2={1700} y2={520} sag={95} count={11} frame={frame} lit={false} />
    <StringLights x1={480} y1={590} x2={1440} y2={590} sag={65} count={9} frame={frame} lit={false} />
    {/* Wooden boarding queue rails leading toward the wheel */}
    <g stroke="#2a1f18" strokeWidth="14" strokeLinecap="round">
      <line x1="650" y1="1060" x2="840" y2="750" />
      <line x1="1270" y1="1060" x2="1080" y2="750" />
    </g>
    <Lantern x={480} y={920} s={0.78} frame={frame} />
  </Base>
);

const LightsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="lights">
    {/* Warm amber spill reflecting across snow */}
    <ellipse cx="960" cy="880" rx="860" ry="180" fill="url(#amberGlow)" opacity={0.38 * pulse(frame, 1)} />
    {/* Fully illuminated turning Ferris wheel with 48 glowing bulbs */}
    <FerrisWheel cx={960} cy={435} r={330} frame={frame} speed={0.0056} lit openBottomCar />
    {/* Midway stalls lit softly from above */}
    <FairgroundStall x={290} y={920} s={0.9} />
    <FairgroundStall x={1630} y={920} s={0.9} flip />
    {/* Glowing amber festoon string lights crisscrossing the night */}
    <StringLights x1={120} y1={320} x2={1800} y2={360} sag={110} count={11} frame={frame} lit />
    <StringLights x1={220} y1={490} x2={1700} y2={470} sag={85} count={10} frame={frame} lit />
    <StringLights x1={420} y1={620} x2={1500} y2={620} sag={55} count={8} frame={frame} lit />
  </Base>
);

const WatchmanScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("watchman", frame, dur);
  return (
    <g>
      <Sky /><Moon x={1520} y={160} r={48} />
      <Layer cam={cam} depth={0.45}><PineBand seed={61} baseY={620} h={300} color="#0a1c14" /></Layer>
      <SnowGround y={610} />
      {/* Turning lit wheel visible outside cabin window */}
      <Layer cam={cam} depth={0.85}>
        <FerrisWheel cx={1080} cy={380} r={245} frame={frame} speed={0.005} lit />
      </Layer>
      <Snowfall frame={frame} n={90} op={0.62} />
      {/* Cabin interior wall & frosted multi-pane window frame */}
      <g>
        <path d="M0,0 L1920,0 L1920,1080 L0,1080 Z M260,96 L1660,96 L1660,640 L260,640 Z" fill="#18120e" fillRule="evenodd" opacity="0.98" />
        <rect x="260" y="96" width="1400" height="24" fill="#2d2119" />
        <line x1="960" y1="96" x2="960" y2="640" stroke="#221913" strokeWidth="26" />
        <line x1="260" y1="368" x2="1660" y2="368" stroke="#221913" strokeWidth="22" />
        {/* Window frost */}
        <g fill="#dfe8f2" opacity="0.45" filter="url(#blur14)">
          <ellipse cx="330" cy="175" rx="140" ry="80" /><ellipse cx="1590" cy="180" rx="150" ry="85" />
          <ellipse cx="340" cy="590" rx="170" ry="65" /><ellipse cx="1580" cy="590" rx="170" ry="65" />
        </g>
        {/* Wooden watchman desk */}
        <rect x="0" y="640" width="1920" height="440" fill="#2a1e16" />
        <rect x="0" y="640" width="1920" height="26" fill="#423023" />
        {/* Open leather maintenance ledger with Owen Brooks's rules + footnote */}
        <g transform="translate(890 835) rotate(-1.5)">
          <rect x="-415" y="-170" width="830" height="330" rx="8" fill="#3a2318" stroke="#180e0a" strokeWidth="8" />
          <rect x="-392" y="-154" width="388" height="298" fill="url(#paper)" />
          <rect x="4" y="-154" width="388" height="298" fill="#dfd2b4" />
          <line x1="0" y1="-156" x2="0" y2="146" stroke="#634f35" strokeWidth="6" />
          {/* Left page: Rules */}
          <text x="-198" y="-104" textAnchor="middle" fontFamily="Georgia, serif" fontSize="26" fill="#4a3b26">HOLLIS WATCHMAN LOG</text>
          <line x1="-350" y1="-84" x2="-46" y2="-84" stroke="#8a2f2b" strokeWidth="3" />
          <text x="-198" y="-36" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fill="#4e402c">1. Never count the lit bulbs.</text>
          <text x="-198" y="14" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fill="#4e402c">2. Never answer the booth bell.</text>
          <text x="-198" y="64" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fill="#4e402c">3. Never step into Car Nine.</text>
          {/* Right page: 1979 clerk note & defense */}
          <text x="198" y="-104" textAnchor="middle" fontFamily="Georgia, serif" fontSize="24" fill="#8a2f2b">DEC 27, 1979 — NOTE</text>
          <text x="198" y="-44" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#4e402c">49 bulbs on a 48-bulb rim.</text>
          <text x="198" y="4" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#4e402c">The wheel keeps fair hours.</text>
          <text x="198" y="54" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fontStyle="italic" fill="#8a2f2b">Do not fight cold iron.</text>
          <text x="198" y="96" textAnchor="middle" fontFamily="Georgia, serif" fontSize="25" fontStyle="italic" fontWeight="bold" fill="#8a2f2b">Close the season.</text>
        </g>
        {/* Weathered tin CLOSED sign leaning on right of desk */}
        <g transform="translate(1545 825) rotate(8)">
          <rect x="-165" y="-62" width="330" height="124" rx="8" fill="#d8cfb9" stroke="#4a3829" strokeWidth="7" />
          <rect x="-148" y="-46" width="296" height="92" fill="none" stroke="#8a2f2b" strokeWidth="4" />
          <text x="0" y="18" textAnchor="middle" fontFamily="Georgia, serif" fontSize="54" letterSpacing="8" fill="#8a2f2b" fontWeight="bold">CLOSED</text>
        </g>
        {/* Storm lantern warming the desk */}
        <Lantern x={290} y={805} s={1.18} frame={frame} />
      </g>
      <Fog frame={frame} y={1030} op={0.18} speed={0.32} />
    </g>
  );
};

const SnowfieldScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  // Midway string lights click off progressively toward the wheel
  const litRemaining = Math.max(2, 9 - Math.floor((frame / Math.max(1, dur)) * 8));
  return (
    <Base frame={frame} dur={dur} kind="snowfield">
      {/* Glowing wheel & open Car Nine pulling focus in the distance */}
      <FerrisWheel cx={1260} cy={420} r={290} frame={frame} speed={0.0046} lit openBottomCar />
      {/* Ticket booth with shutter rattled open & bell ringing */}
      <TicketBooth x={1620} y={840} s={0.68} frame={frame} shutterOpen bellRing />
      {/* Midway string lights extinguishing from left (highway) toward the platform */}
      <StringLights x1={120} y1={520} x2={1120} y2={480} sag={70} count={9} frame={frame} litCount={litRemaining} />
      {/* Wooden queue railing & hooked crowd-chain with CLOSED sign facing the wheel */}
      <g stroke="#2a1f18" strokeWidth="14">
        <line x1="600" y1="840" x2="1040" y2="750" />
        <line x1="600" y1="900" x2="1040" y2="800" />
      </g>
      <CrowdChainSign x={720} y={910} s={1.06} closedVisible />
      {/* Deep fresh boot tracks vaulting sideways out of the queue rail into the dark snowfield */}
      <g fill="#42556c" opacity="0.88">
        {[
          { x: 640, y: 905, r: -48 },
          { x: 545, y: 928, r: -62 },
          { x: 455, y: 960, r: -54 },
          { x: 358, y: 988, r: -65 },
          { x: 255, y: 1020, r: -58 },
          { x: 155, y: 1048, r: -60 },
        ].map((p, i) => (
          <ellipse key={i} cx={p.x} cy={p.y} rx="34" ry="15" transform={`rotate(${p.r} ${p.x} ${p.y})`} />
        ))}
      </g>
    </Base>
  );
};

const TicketScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ticket" dawn snow={false}>
    {/* Frozen, silent Ferris wheel under pale gray winter dawn */}
    <FerrisWheel cx={1310} cy={430} r={275} frame={frame} lit={false} frozen />
    {/* Sharp foreground wooden boarding post + hooked crowd-chain + crisp red fair ticket */}
    <g transform="translate(760 880)">
      {/* Thick weathered wooden post */}
      <rect x="-320" y="-420" width="110" height="580" fill="#3a2b21" stroke="#18110c" strokeWidth="9" />
      <path d="M-330,-420 Q-265,-468 -200,-420 Z" fill="#e1eaf2" />
      {/* Iron eye-bolt & heavy rusted chain hook */}
      <circle cx="-210" cy="-210" r="24" fill="none" stroke="#473125" strokeWidth="12" />
      <path d="M-192,-206 Q80,-120 420,-220" fill="none" stroke="#5b3a29" strokeWidth="22" strokeDasharray="28 12" strokeLinecap="round" />
      <path d="M-192,-206 Q80,-120 420,-220" fill="none" stroke="#2c1a11" strokeWidth="8" strokeDasharray="12 28" />
      {/* Crisp red vintage fairground ticket tucked cleanly under the iron latch */}
      <RedTicket x={-45} y={-110} s={1.45} rot={-8} />
      {/* Iron hook overlapping top edge of ticket */}
      <path d="M-185,-225 Q-115,-220 -118,-158 Q-122,-112 -162,-124" fill="none" stroke="#5d3c2b" strokeWidth="18" strokeLinecap="round" />
    </g>
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "fairgrounds": return <FairgroundsScene frame={frame} dur={dur} />;
      case "wheel": return <WheelScene frame={frame} dur={dur} />;
      case "booth": return <BoothScene frame={frame} dur={dur} />;
      case "gondola": return <GondolaScene frame={frame} dur={dur} />;
      case "midway": return <MidwayScene frame={frame} dur={dur} />;
      case "lights": return <LightsScene frame={frame} dur={dur} />;
      case "watchman": return <WatchmanScene frame={frame} dur={dur} />;
      case "snowfield": return <SnowfieldScene frame={frame} dur={dur} />;
      case "ticket": return <TicketScene frame={frame} dur={dur} />;
      default: return <FairgroundsScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-ferris.webp")} style={{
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
