import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep15 — Christmas tree farm on Blackpine Road. Night File 2.5D fog/forest.
// Written by Muse after Neon + Hydrogen quota limits (18 Dec 2026).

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
  casewall: [-26, 22, 10, -8, 1.0, 1.06],
  farmrows: [30, -34, -6, 8, 1.02, 1.09],
  shack: [-20, 18, 14, -16, 1.0, 1.08],
  interior: [16, -14, -8, 6, 1.03, 1.1],
  redtag: [-12, 10, 8, -6, 1.04, 1.12],
  lane: [18, -16, 10, -10, 1.0, 1.07],
  rows: [-30, 26, -6, 8, 1.01, 1.08],
  door: [14, -18, -14, 12, 1.02, 1.09],
  collect: [-14, 12, 6, -8, 1.04, 1.11],
  dawn: [20, -20, 8, -10, 1.0, 1.07],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.farmrows;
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
    <linearGradient id="snowg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#aebfd2" /><stop offset="100%" stopColor="#5f738c" />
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
const Sky: React.FC<{ dawn?: boolean }> = ({ dawn = false }) => (
  <g><rect x="-260" y="-160" width="2440" height="1400" fill={dawn ? "url(#dawn)" : "url(#sky)"} />
    {!dawn && <Stars />}</g>
);

// snow-covered fir tree, optional amber lights + red tag
const Fir: React.FC<{ x: number; groundY: number; h: number; color?: string; snow?: boolean; lights?: boolean; tag?: boolean; frame?: number; op?: number }> =
  ({ x, groundY, h, color = "#10241c", snow = true, lights = false, tag = false, frame = 0, op = 1 }) => {
    const w = h * 0.46;
    const tiers = [0, 1, 2, 3];
    const rnd = mulberry32(Math.round(x * 3 + h));
    const bulbs = lights ? Array.from({ length: 26 }, () => {
      const t = rnd(); const y = groundY - h * 0.12 - t * h * 0.8;
      const half = w * 0.5 * (1 - t * 0.78);
      return { cx: x + (rnd() * 2 - 1) * half, cy: y, r: 4 + rnd() * 5, ph: rnd() * 6.28 };
    }) : [];
    return (
      <g opacity={op}>
        <rect x={x - h * 0.025} y={groundY - h * 0.1} width={h * 0.05} height={h * 0.12} fill="#2a1c12" />
        {tiers.map((i) => {
          const t = i / 4;
          const ty = groundY - h * (0.06 + t * 0.78);
          const tw = w * (1 - t * 0.62);
          const top = ty - h * 0.34;
          return (
            <g key={i}>
              <polygon points={`${x},${top} ${x - tw / 2},${ty} ${x + tw / 2},${ty}`} fill={color} />
              {snow && <polygon points={`${x},${top} ${x - tw * 0.3},${top + h * 0.16} ${x + tw * 0.3},${top + h * 0.16}`} fill="#d7e2ee" opacity="0.75" />}
              {snow && <path d={`M${x - tw / 2},${ty} Q${x},${ty - h * 0.05} ${x + tw / 2},${ty} L${x + tw / 2},${ty - h * 0.035} Q${x},${ty - h * 0.085} ${x - tw / 2},${ty - h * 0.035} Z`} fill="#c9d8e8" opacity="0.55" />}
            </g>
          );
        })}
        {bulbs.map((b, i) => (
          <g key={i}><circle cx={b.cx} cy={b.cy} r={b.r * 3.2} fill="url(#amberGlow)" opacity={0.7 * pulse(frame, b.ph)} />
            <circle cx={b.cx} cy={b.cy} r={b.r} fill="#ffd9a0" opacity={pulse(frame, b.ph)} /></g>
        ))}
        {tag && (
          <g transform={`translate(${x + w * 0.22} ${groundY - h * 0.52}) rotate(6)`}>
            <line x1="0" y1="-34" x2="0" y2="0" stroke="#cbbd9c" strokeWidth="4" />
            <rect x="-34" y="0" width="68" height="92" rx="6" fill="#b02a24" />
            <circle cx="0" cy="14" r="7" fill="#e9dfc8" />
            <line x1="-20" y1="40" x2="20" y2="40" stroke="#f2d8d5" strokeWidth="5" opacity="0.85" />
            <line x1="-20" y1="60" x2="14" y2="60" stroke="#f2d8d5" strokeWidth="5" opacity="0.7" />
          </g>
        )}
      </g>
    );
  };

// perspective rows of firs either side of a lane
const FirRows: React.FC<{ frame: number; litTree?: boolean; tagTree?: boolean; dark?: boolean }> =
  ({ frame, litTree = false, tagTree = false, dark = false }) => {
    const rows: React.ReactNode[] = [];
    for (let i = 0; i < 7; i++) {
      const t = i / 6; // 0 far, 1 near
      const y = 620 + t * 430;
      const h = 150 + t * 520;
      const spread = 180 + t * 760;
      rows.push(<Fir key={`l${i}`} x={960 - spread} groundY={y} h={h} color={dark ? "#08170f" : "#10241c"} op={0.75 + t * 0.25} />);
      rows.push(<Fir key={`r${i}`} x={960 + spread} groundY={y} h={h} color={dark ? "#08170f" : "#0d2018"} op={0.75 + t * 0.25} />);
      rows.push(<Fir key={`l2-${i}`} x={960 - spread - 260 - t * 240} groundY={y + 10} h={h * 0.92} color="#0a1c14" op={0.8} />);
      rows.push(<Fir key={`r2-${i}`} x={960 + spread + 260 + t * 240} groundY={y + 10} h={h * 0.92} color="#0a1c14" op={0.8} />);
    }
    return (
      <g>
        <polygon points="760,1080 910,600 1010,600 1180,1080" fill="#77879c" opacity="0.9" />
        <polygon points="820,1080 935,610 985,610 1060,1080" fill="#93a5ba" opacity="0.75" />
        {rows}
        {litTree && <Fir x={1390} groundY={980} h={620} color="#12291e" lights tag={tagTree} frame={frame} />}
        {tagTree && !litTree && <Fir x={520} groundY={990} h={640} color="#12291e" tag frame={frame} />}
      </g>
    );
  };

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
  ({ frame, y = 760, op = 0.5, speed = 0.55, tint = "#b9c9dc" }) => {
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

const TallFigure: React.FC<{ x: number; y: number; s?: number; op?: number; frame?: number; carry?: boolean }> =
  ({ x, y, s = 1, op = 0.92, frame = 0, carry = false }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
      {carry && (
        <g transform="translate(30 -300) rotate(96)">
          <Fir x={0} groundY={260} h={560} color="#0d2018" lights frame={frame} />
        </g>
      )}
      <g fill="#050b13">
        <ellipse cx="0" cy="-252" rx="58" ry="14" />
        <circle cx="0" cy="-232" r="27" />
        <path d="M-36,0 Q-42,-168 -16,-208 L16,-208 Q42,-168 36,0 Q0,16 -36,0 Z" />
        <path d="M-18,-192 Q-84,-120 -76,-44 L-50,-40 Q-54,-108 -8,-162 Z" />
        <path d="M18,-192 Q82,-140 92,-76 L66,-68 Q52,-128 8,-162 Z" />
      </g>
      <path d="M-40,-206 Q0,-226 40,-206 L34,-188 Q0,-204 -34,-188 Z" fill="#d7e2ee" opacity="0.8" />
      <Lantern x={104} y={-52} s={0.62} frame={frame} />
    </g>
  );

// wooden sales shack
const Shack: React.FC<{ x: number; groundY: number; s?: number; frame: number; glow?: number }> =
  ({ x, groundY, s = 1, frame, glow = 1 }) => (
    <g transform={`translate(${x} ${groundY}) scale(${s}) translate(${-x} ${-groundY})`}>
      <circle cx={x} cy={groundY - 210} r={360} fill="url(#amberGlow)" opacity={0.65 * glow * pulse(frame, 2)} />
      <rect x={x - 300} y={groundY - 330} width="600" height="330" fill="#3a2a1c" />
      {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={x - 300} y1={groundY - 330 + i * 56} x2={x + 300} y2={groundY - 330 + i * 56} stroke="#241a12" strokeWidth="7" opacity="0.8" />)}
      <polygon points={`${x - 360},${groundY - 330} ${x},${groundY - 500} ${x + 360},${groundY - 330}`} fill="#241a12" />
      <polygon points={`${x - 360},${groundY - 330} ${x},${groundY - 500} ${x + 360},${groundY - 330} ${x + 300},${groundY - 330} ${x},${groundY - 462} ${x - 300},${groundY - 330}`} fill="#d7e2ee" opacity="0.85" />
      {/* sign */}
      <g transform={`translate(${x} ${groundY - 392})`}>
        <rect x="-230" y="-38" width="460" height="76" rx="8" fill="#57402a" stroke="#241a12" strokeWidth="6" />
        <text x="0" y="14" textAnchor="middle" fontFamily="Georgia, serif" fontSize="42" letterSpacing="4" fill="#f2e4c4">VOSS TREE FARM</text>
      </g>
      {/* window + door */}
      <rect x={x - 250} y={groundY - 270} width="190" height="170" fill="#ffb84d" opacity={0.82 * glow * pulse(frame, 3)} stroke="#241a12" strokeWidth="10" />
      <line x1={x - 155} y1={groundY - 270} x2={x - 155} y2={groundY - 100} stroke="#241a12" strokeWidth="8" />
      <line x1={x - 250} y1={groundY - 185} x2={x - 60} y2={groundY - 185} stroke="#241a12" strokeWidth="8" />
      <g fill="#1a120b" opacity="0.85"><circle cx={x - 150} cy={groundY - 205} r="24" /><path d={`M${x - 186},${groundY - 100} Q${x - 150},${groundY - 168} ${x - 114},${groundY - 100} Z`} /></g>
      <rect x={x + 60} y={groundY - 300} width="150" height="300" fill="#2e2116" stroke="#17100a" strokeWidth="8" />
      <rect x={x + 84} y={groundY - 272} width="102" height="110" fill="#ffb84d" opacity={0.55 * glow * pulse(frame, 5)} stroke="#17100a" strokeWidth="7" />
      <circle cx={x + 190} cy={groundY - 140} r="10" fill="#c8a24a" />
      {/* woodpile + sled + saws */}
      <g>{[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (
        <circle key={`${r}-${c}`} cx={x + 268 + c * 34 - r * 14} cy={groundY - 24 - r * 32} r="17" fill="#57402a" stroke="#241a12" strokeWidth="5" />
      )))}</g>
      <g transform={`translate(${x - 390} ${groundY - 8})`} stroke="#7a4a28" strokeWidth="10" fill="none">
        <path d="M-110,0 L110,0 Q150,0 150,-34" /><line x1="-80" y1="-34" x2="90" y2="-34" />
        <line x1="-60" y1="0" x2="-60" y2="-34" /><line x1="40" y1="0" x2="40" y2="-34" />
      </g>
      <Lantern x={x + 252} y={groundY - 300} s={0.72} frame={frame} dim={glow} />
    </g>
  );

const StringLights: React.FC<{ frame: number; lit?: number }> = ({ frame, lit = 1 }) => {
  const posts = [0, 1, 2, 3, 4, 5];
  return (
    <g>
      {posts.map((i) => {
        const t = i / 5;
        const lx = 700 - t * 60, rx = 1220 + t * 60;
        const y = 640 + t * 360;
        const postH = 90 + t * 150;
        const on = lit > i / 6;
        return (
          <g key={i}>
            <line x1={lx} y1={y} x2={lx} y2={y - postH} stroke="#241a12" strokeWidth={5 + t * 6} />
            <line x1={rx} y1={y} x2={rx} y2={y - postH} stroke="#241a12" strokeWidth={5 + t * 6} />
            <path d={`M${lx},${y - postH} Q960,${y - postH + 46 + t * 40} ${rx},${y - postH}`} fill="none" stroke="#14100c" strokeWidth="4" opacity="0.8" />
            {Array.from({ length: 9 }, (_, j) => {
              const bt = (j + 0.5) / 9;
              const bx = lx + (rx - lx) * bt;
              const by = y - postH + Math.sin(bt * Math.PI) * (40 + t * 34) + 8;
              return on ? (
                <g key={j}><circle cx={bx} cy={by} r={16 + t * 18} fill="url(#amberGlow)" opacity={0.75 * pulse(frame, i * 3 + j)} />
                  <circle cx={bx} cy={by} r={4 + t * 4} fill="#ffd9a0" opacity={pulse(frame, i + j)} /></g>
              ) : <circle key={j} cx={bx} cy={by} r={4 + t * 4} fill="#3a4656" opacity="0.8" />;
            })}
          </g>
        );
      })}
    </g>
  );
};

const SnowGround: React.FC<{ y?: number; dawn?: boolean }> = ({ y = 900, dawn = false }) => (
  <g><rect x="-260" y={y} width="2440" height={1240 - y} fill={dawn ? "#8d99a8" : "url(#snowg)"} opacity="0.92" /></g>
);

// ---------- scenes ----------
const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cam = getCam("casewall", frame, dur);
  const cards = [
    { x: 300, y: 300, r: -4, label: "TREE FARM", kind: "farm" },
    { x: 640, y: 250, r: 3, label: "ROW NINE", kind: "rows" },
    { x: 980, y: 310, r: -2, label: "THE RED TAG", kind: "tag" },
    { x: 1320, y: 250, r: 4, label: "SALES SHACK", kind: "shack" },
    { x: 1620, y: 320, r: -3, label: "BLACKPINE RD", kind: "road" },
  ];
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#10151f" />
      <rect x="-260" y="-160" width="2440" height="1400" fill="#1c2735" opacity="0.55" />
      <Layer cam={cam} depth={1}>
        <text x="960" y="104" textAnchor="middle" fontFamily="Georgia, serif" fontSize="54" letterSpacing="7" fill="#e8e2d0">CASE FILE — BLACKPINE ROAD</text>
        <line x1="420" y1="118" x2="1500" y2="118" stroke="#8a2f2b" strokeWidth="4" />
        {cards.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
            <rect x="-132" y="-118" width="264" height="300" fill="#e9e4d6" />
            <rect x="-114" y="-100" width="228" height="216" fill="#0d1c33" />
            {c.kind === "farm" && <g><Fir x={-56} groundY={104} h={170} /><Fir x={20} groundY={110} h={196} lights frame={frame} /><Fir x={82} groundY={104} h={150} /></g>}
            {c.kind === "rows" && <g><polygon points="-24,116 0,-60 24,116" fill="#93a5ba" opacity="0.8" /><Fir x={-70} groundY={108} h={180} /><Fir x={70} groundY={108} h={180} /></g>}
            {c.kind === "tag" && <g transform="rotate(5)"><rect x="-58" y="-84" width="116" height="168" rx="10" fill="#b02a24" /><circle cx="0" cy="-56" r="12" fill="#e9dfc8" /><text x="0" y="4" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" fill="#fff">AMOS</text><text x="0" y="44" textAnchor="middle" fontFamily="Georgia, serif" fontSize="24" fill="#f2d8d5">DEC 20</text></g>}
            {c.kind === "shack" && <g><rect x="-82" y="-16" width="164" height="122" fill="#3a2a1c" /><polygon points="-98,-16 0,-84 98,-16" fill="#241a12" /><rect x="-58" y="14" width="52" height="58" fill="#ffb84d" opacity="0.9" /><rect x="18" y="4" width="44" height="102" fill="#2e2116" /></g>}
            {c.kind === "road" && <g><circle cx="62" cy="-58" r="24" fill="#e6ebf2" /><polygon points="-40,116 -8,-40 14,-40 52,116" fill="#77879c" /><Fir x={-76} groundY={110} h={170} /><Fir x={84} groundY={110} h={150} /></g>}
            <text x="0" y="156" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" letterSpacing="3" fill="#33302a">{c.label}</text>
            <circle cx="0" cy="-118" r="13" fill="#b03a32" /><circle cx="-4" cy="-122" r="4" fill="#e8a49e" />
          </g>
        ))}
        <polyline points="300,182 640,132 980,192 1320,132 1620,202" fill="none" stroke="#b03a32" strokeWidth="4" opacity="0.85" />
        <polyline points="300,182 980,192 1620,202" fill="none" stroke="#b03a32" strokeWidth="3" opacity="0.5" />
        <g transform="translate(620 742) rotate(-2)">
          <rect x="-330" y="-118" width="660" height="236" fill="url(#paper)" />
          <text x="0" y="-66" textAnchor="middle" fontFamily="Georgia, serif" fontSize="34" fill="#4a3b26">CLOSING HABITS — H. VOSS</text>
          <text x="0" y="-12" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fill="#5a4a33">1. Stay on the lane after the bell.</text>
          <text x="0" y="36" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fill="#5a4a33">2. Lights off, road to woods.</text>
          <text x="0" y="84" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fill="#5a4a33">3. Never touch a red-tagged tree.</text>
        </g>
        <g transform={`translate(1400 742) rotate(${closing ? -7 : -5})`}>
          <rect x="-360" y="-62" width="720" height="124" fill="none" stroke="#b03a32" strokeWidth="7" opacity="0.9" />
          <text x="0" y="16" textAnchor="middle" fontFamily="Georgia, serif" fontSize="38" letterSpacing="3" fill="#c94f46">{closing ? "STAY ON THE ROAD" : "NEVER CUT A CLAIMED TREE"}</text>
        </g>
        <Lantern x={176} y={880} s={0.95} frame={frame} />
        <Lantern x={1760} y={880} s={0.95} frame={frame} />
      </Layer>
      <Fog frame={frame} y={1000} op={0.22} speed={0.4} />
    </g>
  );
};

const FarmrowsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("farmrows", frame, dur);
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.15}><Moon x={340} y={170} r={56} /></Layer>
      <Layer cam={cam} depth={0.45}><PineBand seed={11} baseY={640} h={330} color="#16283e" op={0.9} /></Layer>
      <Layer cam={cam} depth={0.85}><SnowGround y={600} /><FirRows frame={frame} /><StringLights frame={frame} /></Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={720} op={0.42} /></Layer>
      <Layer cam={cam} depth={1.72} filter="url(#blur6)"><Fir x={90} groundY={1160} h={760} color="#050f0a" /><Fir x={1850} groundY={1160} h={800} color="#050f0a" /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={51} /><Fog frame={frame} y={950} op={0.34} speed={0.8} /></Layer>
    </g>
  );
};

const ShackScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("shack", frame, dur);
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.15}><Moon x={1620} y={160} r={64} /></Layer>
      <Layer cam={cam} depth={0.45}><PineBand seed={13} baseY={680} h={360} color="#15273d" op={0.92} /></Layer>
      <Layer cam={cam} depth={1}>
        <SnowGround y={860} />
        <Fir x={300} groundY={980} h={620} /><Fir x={520} groundY={960} h={500} />
        <Shack x={1080} groundY={1010} s={1.02} frame={frame} />
        <Fir x={1620} groundY={990} h={580} tag frame={frame} />
        <Lantern x={700} y={940} s={0.8} frame={frame} />
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={820} op={0.4} /></Layer>
      <Layer cam={cam} depth={1.72}><Fir x={70} groundY={1180} h={700} color="#050f0a" /><Fir x={1880} groundY={1180} h={720} color="#050f0a" /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={61} /><Fog frame={frame} y={980} op={0.3} speed={0.85} /></Layer>
    </g>
  );
};

const InteriorScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("interior", frame, dur);
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.45}><Moon x={1520} y={190} r={52} /><PineBand seed={17} baseY={620} h={300} color="#13253b" op={0.9} />
        <Fir x={420} groundY={700} h={420} /><Fir x={760} groundY={710} h={470} tag frame={frame} /><Fir x={1180} groundY={700} h={430} /></Layer>
      <Layer cam={cam} depth={1}>
        <rect x="120" y="70" width="1680" height="640" fill="none" stroke="#2e2116" strokeWidth="34" />
        {[0, 1, 2, 3].map((i) => <line key={i} x1={120 + i * 420} y1="70" x2={120 + i * 420} y2="710" stroke="#2e2116" strokeWidth="20" />)}
        <rect x="120" y="70" width="1680" height="640" fill="#b9c9dc" opacity="0.07" />
        <rect x="240" y="820" width="1180" height="42" fill="#3d2c1e" />
        <rect x="320" y="862" width="36" height="220" fill="#2a1f16" /><rect x="1300" y="862" width="36" height="220" fill="#2a1f16" />
        {/* old register */}
        <g transform="translate(620 700)">
          <rect x="-190" y="-40" width="380" height="130" rx="16" fill="#22262e" stroke="#0d0f13" strokeWidth="8" />
          <path d="M-150,-40 Q0,-170 150,-40 Z" fill="#2c333e" stroke="#0d0f13" strokeWidth="7" />
          <rect x="-86" y="-128" width="172" height="58" rx="8" fill="#e9dfc8" />
          <text x="0" y="-88" textAnchor="middle" fontFamily="Georgia, serif" fontSize="36" fill="#4a3b26">$ 12.00</text>
          {[-120, -60, 0, 60, 120].map((kx, i) => <circle key={i} cx={kx} cy="34" r="22" fill="#cbbd9c" stroke="#6b5a3e" strokeWidth="5" />)}
        </g>
        {/* tags on a nail */}
        <g transform="translate(1080 560)">
          <circle cx="0" cy="-120" r="12" fill="#8a8f98" />
          {[-70, -24, 24, 70].map((tx, i) => (
            <g key={i} transform={`translate(${tx} 0) rotate(${-8 + i * 5})`}>
              <line x1={-tx} y1="-120" x2="0" y2="-60" stroke="#cbbd9c" strokeWidth="4" />
              <rect x="-42" y="-60" width="84" height="128" rx="8" fill={i === 2 ? "#b02a24" : "#e9e4d6"} stroke="#6b5a3e" strokeWidth="4" />
              <circle cx="0" cy="-42" r="8" fill="#10151f" opacity="0.55" />
              <line x1="-24" y1="-8" x2="24" y2="-8" stroke={i === 2 ? "#f2d8d5" : "#5a4a33"} strokeWidth="5" opacity="0.8" />
              <line x1="-24" y1="20" x2="16" y2="20" stroke={i === 2 ? "#f2d8d5" : "#5a4a33"} strokeWidth="5" opacity="0.65" />
            </g>
          ))}
          <text x="0" y="150" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fill="#e8e2d0">COUNTED EVERY MORNING</text>
        </g>
        {/* keeper silhouette */}
        <g fill="#0a0f16">
          <circle cx="380" cy="580" r="52" />
          <path d="M280,1080 Q290,700 380,642 Q490,700 498,1080 Z" />
          <path d="M450,720 Q560,760 640,800 L622,838 Q530,796 436,768 Z" />
        </g>
        <Lantern x={1620} y={700} s={1.05} frame={frame} />
        <g><rect x="1560" y="880" width="190" height="170" rx="16" fill="#14181f" /><rect x="1624" y="730" width="44" height="160" fill="#14181f" />
          <rect x="1600" y="930" width="110" height="76" rx="10" fill="#ff9a2e" opacity={0.55 * pulse(frame, 8)} /></g>
        {/* brass bell */}
        <g transform="translate(1500 300)">
          <line x1="0" y1="-120" x2="0" y2="-30" stroke="#6b5a3e" strokeWidth="7" />
          <path d="M-52,44 Q-52,-34 0,-40 Q52,-34 52,44 L66,66 L-66,66 Z" fill="#c8a24a" stroke="#7a5c1e" strokeWidth="6" />
          <circle cx="0" cy="84" r="15" fill="#7a5c1e" />
        </g>
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={720} op={0.2} speed={0.4} /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={71} /></Layer>
    </g>
  );
};

const RedtagScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("redtag", frame, dur);
  const sway = Math.sin(frame * 0.03) * 3;
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.45}><Moon x={380} y={170} r={54} /><PineBand seed={19} baseY={640} h={340} color="#12253c" op={0.9} /></Layer>
      <Layer cam={cam} depth={1}>
        <SnowGround y={900} />
        <Fir x={560} groundY={1040} h={880} />
        <Fir x={1420} groundY={1020} h={760} color="#0d2018" />
        {/* big red tag */}
        <g transform={`translate(880 520) rotate(${sway})`}>
          <path d="M-260,-190 Q-120,-90 0,-150" fill="none" stroke="#10241c" strokeWidth="34" strokeLinecap="round" />
          <line x1="0" y1="-150" x2="0" y2="-96" stroke="#cbbd9c" strokeWidth="7" />
          <rect x="-190" y="-96" width="380" height="520" rx="22" fill="#b02a24" stroke="#7a1c18" strokeWidth="9" />
          <circle cx="0" cy="-44" r="24" fill="#e9dfc8" stroke="#7a1c18" strokeWidth="7" />
          <text x="0" y="86" textAnchor="middle" fontFamily="Georgia, serif" fontSize="72" letterSpacing="4" fill="#fff">AMOS VOSS</text>
          <line x1="-130" y1="130" x2="130" y2="130" stroke="#f2d8d5" strokeWidth="6" opacity="0.8" />
          <text x="0" y="216" textAnchor="middle" fontFamily="Georgia, serif" fontSize="52" fill="#f2d8d5">PICKUP</text>
          <text x="0" y="296" textAnchor="middle" fontFamily="Georgia, serif" fontSize="64" fill="#fff">DEC 20</text>
          <text x="0" y="378" textAnchor="middle" fontFamily="Georgia, serif" fontSize="36" fill="#f2d8d5" opacity="0.85">CLAIMED — DO NOT CUT</text>
        </g>
        <Lantern x={300} y={820} s={1.1} frame={frame} />
        <Lantern x={1680} y={820} s={1.1} frame={frame} />
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={940} op={0.34} speed={0.5} /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={77} /></Layer>
    </g>
  );
};

const LaneScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("lane", frame, dur);
  const lit = 1 - smooth(frame / Math.max(1, dur)) * 0.92;
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.15}><Moon x={1560} y={170} r={58} /></Layer>
      <Layer cam={cam} depth={0.45}><PineBand seed={31} baseY={660} h={350} color="#12253c" op={0.92} /></Layer>
      <Layer cam={cam} depth={1}>
        <SnowGround y={600} />
        <FirRows frame={frame} dark />
        <StringLights frame={frame} lit={lit} />
        {/* footprints + drag line */}
        <g fill="#4c5e73" opacity="0.85">
          {Array.from({ length: 9 }, (_, i) => {
            const t = i / 8;
            return <ellipse key={i} cx={1010 + t * 330 + (i % 2 ? 26 : -26)} cy={1010 - t * 330} rx={20 - t * 10} ry={34 - t * 18} transform={`rotate(24 ${1010 + t * 330} ${1010 - t * 330})`} />;
          })}
        </g>
        <path d="M1120,1030 Q1300,860 1420,700" fill="none" stroke="#5f738c" strokeWidth="26" opacity="0.65" strokeLinecap="round" />
        <TallFigure x={1360} y={760} s={0.82} frame={frame} op={0.9} />
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={860} op={0.44} /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={81} /><Fog frame={frame} y={1000} op={0.3} speed={0.85} /></Layer>
    </g>
  );
};

const RowsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("rows", frame, dur);
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.15}><Moon x={430} y={160} r={58} /></Layer>
      <Layer cam={cam} depth={0.45}><PineBand seed={43} baseY={700} h={380} color="#16283e" op={0.92} /></Layer>
      <Layer cam={cam} depth={1}>
        <SnowGround y={620} />
        <FirRows frame={frame} litTree tagTree />
        <TallFigure x={1080} y={900} s={1.05} frame={frame} op={0.88} />
        <Lantern x={420} y={920} s={0.9} frame={frame} />
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={840} op={0.42} /></Layer>
      <Layer cam={cam} depth={1.72}><Fir x={60} groundY={1180} h={780} color="#050f0a" /><Fir x={1880} groundY={1180} h={760} color="#050f0a" /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={91} /><Fog frame={frame} y={1000} op={0.3} speed={0.85} /></Layer>
    </g>
  );
};

const DoorScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("door", frame, dur);
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.45}><Moon x={420} y={170} r={52} /><PineBand seed={59} baseY={680} h={360} color="#13263c" op={0.94} />
        <Fir x={1330} groundY={920} h={700} lights tag frame={frame} />
        <TallFigure x={1010} y={880} s={1.0} frame={frame} op={0.9} /></Layer>
      <Layer cam={cam} depth={1}>
        <rect x="90" y="60" width="1740" height="680" fill="none" stroke="#2e2116" strokeWidth="32" />
        {[0, 1, 2, 3].map((i) => <line key={i} x1={90 + i * 435} y1="60" x2={90 + i * 435} y2="740" stroke="#2e2116" strokeWidth="18" />)}
        <rect x="90" y="60" width="1740" height="680" fill="#b9c9dc" opacity="0.08" />
        <polygon points="-100,1080 420,740 1500,740 2020,1080" fill="#241a12" />
        {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={300 + i * 260} y1="1080" x2={560 + i * 160} y2="740" stroke="#17100a" strokeWidth="8" />)}
        {/* threshold line of lantern light */}
        <rect x="620" y="1006" width="680" height="16" fill="#ffb84d" opacity={0.4 + 0.3 * pulse(frame, 4)} filter="url(#blur6)" />
        {/* brass bell on hook */}
        <g transform="translate(330 430)">
          <line x1="0" y1="-150" x2="0" y2="-40" stroke="#6b5a3e" strokeWidth="8" />
          <path d="M-64,56 Q-64,-42 0,-50 Q64,-42 64,56 L80,82 L-80,82 Z" fill="#c8a24a" stroke="#7a5c1e" strokeWidth="7" />
          <circle cx="0" cy="104" r="18" fill="#7a5c1e" />
          <text x="0" y="170" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fill="#e8e2d0">SELLING IS DONE</text>
        </g>
        <Lantern x={1620} y={860} s={1.0} frame={frame} />
        <g><rect x="1500" y="920" width="180" height="150" rx="14" fill="#14181f" />
          <rect x="1540" y="962" width="100" height="68" rx="9" fill="#ff9a2e" opacity={0.5 * pulse(frame, 8)} /></g>
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={960} op={0.3} speed={0.5} /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={101} /></Layer>
    </g>
  );
};

const CollectScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("collect", frame, dur);
  const t = smooth(frame / Math.max(1, dur));
  const figX = 1180 + t * 330;
  const figY = 960 - t * 190;
  const figS = 1.18 - t * 0.42;
  return (
    <g><Sky />
      <Layer cam={cam} depth={0.15}><Moon x={380} y={165} r={56} /></Layer>
      <Layer cam={cam} depth={0.45}><PineBand seed={67} baseY={680} h={370} color="#15273d" op={0.92} /></Layer>
      <Layer cam={cam} depth={1}>
        <SnowGround y={620} />
        <FirRows frame={frame} dark />
        <StringLights frame={frame} lit={0.12} />
        <TallFigure x={figX} y={figY} s={figS} frame={frame} carry op={0.94} />
        {/* stump left behind */}
        <g transform="translate(560 990)">
          <ellipse cx="0" cy="26" rx="150" ry="34" fill="#2e2620" />
          <rect x="-56" y="-44" width="112" height="72" fill="#57402a" />
          <ellipse cx="0" cy="-44" rx="56" ry="17" fill="#cbbd9c" />
          <ellipse cx="0" cy="-44" rx="34" ry="10" fill="none" stroke="#8a7550" strokeWidth="4" />
          <ellipse cx="0" cy="-44" rx="16" ry="5" fill="none" stroke="#8a7550" strokeWidth="3" />
        </g>
        {/* red tag fluttering to lane */}
        <g transform={`translate(${760 + Math.sin(frame * 0.05) * 26} ${900 + t * 110}) rotate(${Math.sin(frame * 0.07) * 18})`}>
          <rect x="-34" y="-48" width="68" height="96" rx="7" fill="#b02a24" />
          <circle cx="0" cy="-30" r="8" fill="#e9dfc8" />
        </g>
        <Lantern x={330} y={930} s={0.95} frame={frame} />
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={880} op={0.44} /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={111} /><Fog frame={frame} y={1010} op={0.3} speed={0.85} /></Layer>
    </g>
  );
};

const DawnScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("dawn", frame, dur);
  const dawnT = smooth(frame / Math.max(1, dur));
  return (
    <g><Sky dawn />
      <Layer cam={cam} depth={0.45}><PineBand seed={71} baseY={680} h={370} color="#2c3d4a" op={0.9} /></Layer>
      <Layer cam={cam} depth={1}>
        <SnowGround y={840} dawn />
        <Fir x={360} groundY={980} h={560} color="#1c3328" />
        <Fir x={620} groundY={970} h={470} color="#1c3328" />
        <Shack x={1300} groundY={1000} s={0.96} frame={frame} glow={0.4} />
        {/* clean stump + blank tag */}
        <g transform="translate(820 1000)">
          <ellipse cx="0" cy="30" rx="170" ry="38" fill="#3a322a" />
          <rect x="-62" y="-50" width="124" height="82" fill="#57402a" />
          <ellipse cx="0" cy="-50" rx="62" ry="19" fill="#e9dfc8" />
          <ellipse cx="0" cy="-50" rx="38" ry="11" fill="none" stroke="#8a7550" strokeWidth="4" />
          <ellipse cx="0" cy="-50" rx="17" ry="5" fill="none" stroke="#8a7550" strokeWidth="3" />
          <g transform="translate(150 6) rotate(14)">
            <rect x="-40" y="-56" width="80" height="112" rx="8" fill="#b02a24" opacity="0.92" />
            <circle cx="0" cy="-36" r="9" fill="#e9dfc8" />
            <text x="0" y="24" textAnchor="middle" fontFamily="Georgia, serif" fontSize="24" fill="#f2d8d5" opacity="0.75">DEC 23</text>
          </g>
        </g>
        <Lantern x={240} y={700} s={1.35} frame={frame} dim={1 - dawnT * 0.5} />
      </Layer>
      <Layer cam={cam} depth={1.15}><Fog frame={frame} y={900} op={0.34} tint="#d8d5cc" /></Layer>
      <Layer cam={cam} depth={1.95}><ForegroundBranches frame={frame} seed={121} /></Layer>
    </g>
  );
};

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "farmrows": return <FarmrowsScene frame={frame} dur={dur} />;
      case "shack": return <ShackScene frame={frame} dur={dur} />;
      case "interior": return <InteriorScene frame={frame} dur={dur} />;
      case "redtag": return <RedtagScene frame={frame} dur={dur} />;
      case "lane": return <LaneScene frame={frame} dur={dur} />;
      case "rows": return <RowsScene frame={frame} dur={dur} />;
      case "door": return <DoorScene frame={frame} dur={dur} />;
      case "collect": return <CollectScene frame={frame} dur={dur} />;
      case "dawn": return <DawnScene frame={frame} dur={dur} />;
      default: return <FarmrowsScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-treefarm.webp")} style={{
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
