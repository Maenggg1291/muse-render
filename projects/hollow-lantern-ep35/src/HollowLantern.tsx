import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep35 — The Winter Observatory on Bald Knob Where the Telescope Turns by Itself.
// Night File 2.5D layered parallax fog/forest + circular fieldstone winter observatory atop Bald Knob, Garnet County.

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
  observatory: [-24, 22, 12, -12, 1.01, 1.1],
  dome: [24, -22, 14, -14, 1.02, 1.11],
  telescope: [-22, 24, -10, 12, 1.01, 1.095],
  starfield: [20, -20, 12, -10, 1.02, 1.11],
  charts: [-18, 20, -10, 10, 1.01, 1.085],
  rules: [18, -18, 10, -10, 1.01, 1.09],
  gears: [-20, 22, -14, 14, 1.02, 1.105],
  eyepiece: [18, -20, -12, 12, 1.02, 1.11],
  certificate: [20, -18, 10, -10, 1.0, 1.085],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.observatory;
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
      <stop offset="0%" stopColor="#040914" /><stop offset="62%" stopColor="#0c1b31" /><stop offset="100%" stopColor="#182d46" />
    </linearGradient>
    <linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1c2c42" /><stop offset="56%" stopColor="#4c5f76" /><stop offset="100%" stopColor="#94a3b5" />
    </linearGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.94" /><stop offset="45%" stopColor="#ff9a2e" stopOpacity="0.36" /><stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="eyepieceGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff4cf" stopOpacity="0.98" /><stop offset="38%" stopColor="#ffb84d" stopOpacity="0.82" /><stop offset="76%" stopColor="#b36218" stopOpacity="0.34" /><stop offset="100%" stopColor="#b36218" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="fieldStone" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#262f3b" /><stop offset="48%" stopColor="#3c4756" /><stop offset="100%" stopColor="#19212b" />
    </linearGradient>
    <linearGradient id="graniteDark" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#353f4d" /><stop offset="52%" stopColor="#232b36" /><stop offset="100%" stopColor="#121820" />
    </linearGradient>
    <linearGradient id="domeMetal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1d2b30" /><stop offset="42%" stopColor="#374b52" /><stop offset="76%" stopColor="#4c3e32" /><stop offset="100%" stopColor="#192126" />
    </linearGradient>
    <linearGradient id="rustMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#693e28" /><stop offset="50%" stopColor="#472b1e" /><stop offset="100%" stopColor="#241711" />
    </linearGradient>
    <linearGradient id="oakTimber" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#2b1e14" /><stop offset="50%" stopColor="#4c3523" /><stop offset="100%" stopColor="#1e140d" />
    </linearGradient>
    <linearGradient id="oakDesk" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4a3320" /><stop offset="55%" stopColor="#322114" /><stop offset="100%" stopColor="#191009" />
    </linearGradient>
    <linearGradient id="brassTube" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f5d584" /><stop offset="35%" stopColor="#d4a348" /><stop offset="72%" stopColor="#8f6621" /><stop offset="100%" stopColor="#4a320d" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f0cb75" /><stop offset="48%" stopColor="#c4933b" /><stop offset="100%" stopColor="#6e4d18" />
    </linearGradient>
    <linearGradient id="bronzeMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#c9905d" /><stop offset="50%" stopColor="#8a5a32" /><stop offset="100%" stopColor="#472a15" />
    </linearGradient>
    <linearGradient id="ironMetal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1c222b" /><stop offset="48%" stopColor="#3b4554" /><stop offset="100%" stopColor="#141920" />
    </linearGradient>
    <linearGradient id="leatherSatchel" x1="0" y1="0" x2="1" y2="1">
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
    <linearGradient id="amberBeam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.62" /><stop offset="65%" stopColor="#ffb84d" stopOpacity="0.16" /><stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
    </linearGradient>
    <clipPath id="polaroidClip">
      <rect x="-126" y="-108" width="252" height="222" />
    </clipPath>
    <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="blur14" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
    <filter id="blur28" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="28" /></filter>
  </defs>
);

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 35, n = 155, op = 0.88 }) => {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: n }, () => ({ x: rnd() * 2100 - 90, y: rnd() * 580 - 40, r: 0.8 + rnd() * 2.0, o: 0.25 + rnd() * 0.75 }));
  return <g opacity={op}>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe7f2" opacity={s.o} />)}</g>;
};

const Moon: React.FC<{ x?: number; y?: number; r?: number }> = ({ x = 1560, y = 165, r = 54 }) => (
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
    const rnd = mulberry32(91);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 135 }) => {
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
  const rnd = mulberry32(202735);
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

const Base: React.FC<{ frame: number; dur: number; kind: string; dawn?: boolean; snow?: boolean; fogOp?: number; moonX?: number; showMoon?: boolean; children: React.ReactNode }> =
  ({ frame, dur, kind, dawn = false, snow = true, fogOp, moonX = 1560, showMoon = true, children }) => {
    const cam = getCam(kind, frame, dur);
    return (
      <g>
        <Sky dawn={dawn} />
        {!dawn && showMoon && <Moon x={moonX} y={165} r={54} />}
        <Layer cam={cam} depth={0.22}><PineBand seed={57} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={109} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- Ep35 Bald Knob Winter Observatory Components ----------

const GearWheel: React.FC<{ x: number; y: number; r: number; teeth: number; rot: number; fill?: string }> =
  ({ x, y, r, teeth, rot, fill = "url(#brassMetal)" }) => {
    const toothNodes = Array.from({ length: teeth }, (_, i) => {
      const ang = (i * 360) / teeth;
      return <rect key={i} x={-r * 0.11} y={-r - r * 0.18} width={r * 0.22} height={r * 0.26} rx={3} fill={fill} stroke="#2a1c08" strokeWidth={2.5} transform={`rotate(${ang})`} />;
    });
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot})`}>
        {toothNodes}
        <circle cx={0} cy={0} r={r} fill={fill} stroke="#2a1c08" strokeWidth={5} />
        <circle cx={0} cy={0} r={r * 0.66} fill="#141a22" stroke="#2a1c08" strokeWidth={4} />
        {[0, 60, 120, 180, 240, 300].map((a, i) => (
          <line key={i} x1={0} y1={0} x2={Math.cos((a * Math.PI) / 180) * r * 0.66} y2={Math.sin((a * Math.PI) / 180) * r * 0.66} stroke={fill} strokeWidth={r * 0.14} />
        ))}
        <circle cx={0} cy={0} r={r * 0.24} fill={fill} stroke="#241706" strokeWidth={4} />
        <circle cx={0} cy={0} r={r * 0.09} fill="#161d26" />
      </g>
    );
  };

const ObservatoryBuilding: React.FC<{ x: number; y: number; s: number; frame: number; lit?: boolean; sealed?: boolean }> =
  ({ x, y, s, frame, lit = true, sealed = false }) => {
    const glow = flicker(frame, 2.3);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* Amber atmospheric spillover when dome slit is active */}
        {lit && <ellipse cx={22} cy={-260} rx={310} ry={220} fill="url(#amberGlow)" opacity={0.52 * glow} />}
        {/* Snow-banked granite base plinth */}
        <path d="M-360,155 Q0,130 360,155 L395,212 L-395,212 Z" fill="url(#graniteDark)" stroke="#0d131b" strokeWidth={7} />
        <ellipse cx={-255} cy={195} rx={155} ry={28} fill="#c8d8e8" opacity={0.78} />
        <ellipse cx={265} cy={198} rx={155} ry={26} fill="#c8d8e8" opacity={0.72} />
        {/* Circular fieldstone observatory drum */}
        <rect x={-315} y={-110} width={630} height={272} rx={12} fill="url(#fieldStone)" stroke="#0f151e" strokeWidth={9} />
        {/* Horizontal fieldstone masonry courses */}
        {[-65, -20, 25, 70, 115].map((cy, idx) => (
          <g key={idx}>
            <line x1={-310} y1={cy} x2={310} y2={cy} stroke="#19212c" strokeWidth={3.5} opacity={0.75} />
            {[-230, -110, 15, 135, 240].map((cx, j) => (
              <line key={j} x1={cx + (idx % 2) * 38} y1={cy} x2={cx + (idx % 2) * 38} y2={cy + 44} stroke="#1a222e" strokeWidth={3} opacity={0.65} />
            ))}
          </g>
        ))}
        {/* Severed overhead power cable coiled dead on left wall bracket */}
        <g transform="translate(-315 -35)">
          <line x1={0} y1={0} x2={-42} y2={-10} stroke="#1e2630" strokeWidth={8} />
          <path d="M-36,-6 Q-58,28 -32,54 Q-12,72 -44,98" fill="none" stroke="#141920" strokeWidth={6} strokeLinecap="round" />
        </g>
        {/* Heavy stone cornice & rusted rotating dome track fused with icicles */}
        <rect x={-338} y={-136} width={676} height={32} rx={6} fill="#252f3c" stroke="#0d131b" strokeWidth={7} />
        <rect x={-332} y={-144} width={664} height={14} rx={4} fill="#ceddeb" opacity={0.9} />
        {[-285, -210, -145, -70, 55, 130, 215, 285].map((ix, i) => (
          <polygon key={i} points={`${ix},-106 ${ix + 11},-106 ${ix + 5},${-74 - (i % 3) * 14}`} fill="#d7ecff" opacity={0.85} />
        ))}
        {/* Hemispherical weathered copper/iron observatory dome */}
        <path d="M-312,-136 A312,285 0 0,1 312,-136 Z" fill="url(#domeMetal)" stroke="#0d141a" strokeWidth={9} />
        {/* Curved steel dome meridian ribs */}
        <path d="M-195,-136 Q-155,-340 0,-420" fill="none" stroke="#182229" strokeWidth={6} opacity={0.8} />
        <path d="M195,-136 Q155,-340 0,-420" fill="none" stroke="#182229" strokeWidth={6} opacity={0.8} />
        <path d="M-95,-136 Q-75,-355 0,-420" fill="none" stroke="#4f3524" strokeWidth={5} opacity={0.65} />
        {/* Narrow vertical dome shutter housing & amber-lit viewing slit */}
        <path d="M-24,-136 Q-18,-330 6,-420 L56,-414 Q36,-325 32,-136 Z" fill="url(#rustMetal)" stroke="#120c09" strokeWidth={6} />
        {lit ? (
          <path d="M-4,-142 Q0,-322 22,-412 L38,-408 Q20,-320 16,-142 Z" fill="#ffb84d" opacity={0.95 * glow} />
        ) : (
          <path d="M-4,-142 Q0,-322 22,-412 L38,-408 Q20,-320 16,-142 Z" fill="#131b24" />
        )}
        {/* Bolted iron cross-straps over shutters */}
        {[-195, -265, -335].map((sy, i) => (
          <line key={i} x1={-18 + i * 7} y1={sy} x2={36 + i * 7} y2={sy - 4} stroke="#1d140f" strokeWidth={5} />
        ))}
        {/* Narrow frost-rimmed stone side slit windows */}
        {[-205, 205].map((wx, i) => (
          <g key={i} transform={`translate(${wx} 8)`}>
            <rect x={-26} y={-46} width={52} height={92} rx={24} fill={lit ? "#ffb84d" : "#162230"} opacity={lit ? 0.45 * glow : 0.9} stroke="#0f151e" strokeWidth={6} />
            <line x1={0} y1={-46} x2={0} y2={46} stroke="#141a22" strokeWidth={4} />
          </g>
        ))}
        {/* Arched weathered oak entrance door & bronze meridian plate */}
        <g transform="translate(0 44)">
          <path d="M-54,116 L-54,-38 A54,48 0 0,1 54,-38 L54,116 Z" fill="url(#oakTimber)" stroke="#0f0a06" strokeWidth={8} />
          <line x1={0} y1={-84} x2={0} y2={116} stroke="#140d08" strokeWidth={5} />
          <circle cx={26} cy={30} r={7} fill="url(#brassMetal)" />
          {/* Exterior bronze meridian box */}
          <g transform="translate(88 6)">
            <rect x={-20} y={-28} width={40} height={56} rx={4} fill="url(#bronzeMetal)" stroke="#140d07" strokeWidth={4} />
            <rect x={-12} y={-19} width={24} height={38} fill={sealed ? "#e8dfc8" : "#222f3d"} />
            {sealed && <circle cx={0} cy={8} r={6} fill="#2f6630" />}
          </g>
        </g>
        {/* Stone threshold steps */}
        <rect x={-96} y={160} width={192} height={22} fill="#3a4554" stroke="#10161f" strokeWidth={5} />
        <rect x={-114} y={182} width={228} height={24} fill="#2f3946" stroke="#10161f" strokeWidth={5} />
      </g>
    );
  };

const DocumentCard: React.FC<{ x: number; y: number; s: number; rot?: number; title: string; lines: string[]; stamp: string; stampColor?: string }> =
  ({ x, y, s, rot = 0, title, lines, stamp, stampColor = "#a33327" }) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-330} y={-230} width={660} height={460} rx={10} fill="url(#paper)" stroke="#5c4d35" strokeWidth={5} />
      <text x={0} y={-166} textAnchor="middle" fontFamily="Georgia,serif" fontSize={31} letterSpacing={1.8} fill="#33261a">{title}</text>
      <line x1={-290} y1={-138} x2={290} y2={-138} stroke="#8a7a5c" strokeWidth={3} />
      {lines.map((l, i) => (
        <g key={i}>
          <line x1={-290} y1={-82 + i * 62} x2={290} y2={-82 + i * 62} stroke="#b3a37f" strokeWidth={2} />
          <text x={-280} y={-94 + i * 62} fontFamily="Georgia,serif" fontSize={25} fill="#2d334c">{l}</text>
        </g>
      ))}
      <g transform="rotate(-6 10 148)">
        <rect x={-265} y={108} width={550} height={80} fill="none" stroke={stampColor} strokeWidth={6} />
        <text x={10} y={159} textAnchor="middle" fontFamily="Georgia,serif" fontSize={26} letterSpacing={1} fill={stampColor}>{stamp}</text>
      </g>
    </g>
  );

// ---------- 10 Distinct Ep35 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cards = [
    { x: 405, y: 335, r: -2.5, label: "OBSERVATORY", fs: 20, ls: 1.1 },
    { x: 775, y: 308, r: 2, label: "DOME", fs: 26, ls: 2.2 },
    { x: 1145, y: 335, r: -2, label: "TELESCOPE", fs: 22, ls: 1.4 },
    { x: 1515, y: 308, r: 2.5, label: "CHARTS", fs: 25, ls: 2.0 },
  ];
  return (
    <Base frame={frame} dur={dur} kind="casewall" fogOp={0.34}>
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="#241a12" />
      <rect x={160} y={86} width={1600} height={810} rx={16} fill="none" stroke="#0f0a06" strokeWidth={12} />
      <text x={960} y={172} textAnchor="middle" fontFamily="Georgia,serif" fontSize={46} letterSpacing={3.5} fill="#e8dfc8">CASE FILE - TELESCOPE TURNS ITSELF</text>
      <polyline points="405,236 775,209 1145,236 1515,209" fill="none" stroke="#a33327" strokeWidth={5} />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
          <rect x={-144} y={-124} width={288} height={316} rx={4} fill="#ece2cb" stroke="#18110c" strokeWidth={4} />
          <g clipPath="url(#polaroidClip)">
            <rect x={-126} y={-108} width={252} height={222} fill="#0a172b" />
            {i === 0 && (
              <g transform="translate(0 58) scale(0.29)">
                <ObservatoryBuilding x={0} y={0} s={1} frame={frame} lit />
              </g>
            )}
            {i === 1 && (
              <g transform="translate(0 78)">
                <circle cx={14} cy={-95} r={85} fill="url(#amberGlow)" opacity={0.62} />
                <path d="M-110,18 A112,115 0 0,1 112,18 Z" fill="url(#domeMetal)" stroke="#0d141a" strokeWidth={5} />
                <path d="M-8,18 Q-2,-55 10,-96 L24,-92 Q14,-54 10,18 Z" fill="#ffb84d" />
                <rect x={-120} y={16} width={240} height={24} fill="#2a3544" />
              </g>
            )}
            {i === 2 && (
              <g transform="translate(0 18)">
                <ellipse cx={-48} cy={-48} rx={78} ry={58} fill="url(#amberGlow)" opacity={0.45} />
                <rect x={-20} y={8} width={40} height={95} fill="url(#ironMetal)" stroke="#0a0e14" strokeWidth={4} />
                <g transform="rotate(-34)">
                  <rect x={-98} y={-18} width={198} height={34} rx={6} fill="url(#brassTube)" stroke="#2b1b07" strokeWidth={4} />
                  <rect x={92} y={-11} width={24} height={20} fill="url(#brassMetal)" stroke="#2b1b07" strokeWidth={3} />
                </g>
              </g>
            )}
            {i === 3 && (
              <g transform="translate(0 4) scale(0.35)">
                <DocumentCard x={0} y={0} s={1} title="BALD KNOB LOG" lines={["1909 MERIDIAN CHARTER", "JAN 7, 1976 W. AMES", "BLANK DARK SECTOR"]} stamp="DO NOT LOOK" />
              </g>
            )}
          </g>
          <circle cx={0} cy={-102} r={9} fill="#a33327" stroke="#2c0c09" strokeWidth={3} />
          <text x={0} y={162} textAnchor="middle" fontFamily="Georgia,serif" fontSize={c.fs} letterSpacing={c.ls} fill="#33261a">{c.label}</text>
        </g>
      ))}
      <g transform="translate(610 730)">
        <rect x={-345} y={-106} width={690} height={212} rx={6} fill="url(#paper)" stroke="#4a3a26" strokeWidth={4} />
        <text x={0} y={-56} textAnchor="middle" fontFamily="Georgia,serif" fontSize={29} letterSpacing={1.4} fill="#33261a">DR. HARRIET CRANE&apos;S RULES</text>
        <text x={-315} y={-4} fontFamily="Georgia,serif" fontSize={22} fill="#2d334c">1. Never look in eyepiece after amber glow</text>
        <text x={-315} y={38} fontFamily="Georgia,serif" fontSize={22} fill="#2d334c">2. Never name aloud the constellation</text>
        <text x={-315} y={80} fontFamily="Georgia,serif" fontSize={22} fill="#2d334c">3. Never wind the clock drive backward</text>
      </g>
      <g transform="translate(1335 730) rotate(-6)">
        <rect x={-315} y={-72} width={630} height={144} fill="none" stroke={closing ? "#3d6b35" : "#a33327"} strokeWidth={8} />
        <text x={0} y={13} textAnchor="middle" fontFamily="Georgia,serif" fontSize={30} letterSpacing={1.2} fill={closing ? "#3d6b35" : "#a33327"}>
          {closing ? "SECTOR UNOBSERVED" : "DO NOT LOOK THROUGH"}
        </text>
      </g>
      <Lantern x={245} y={880} s={1.05} frame={frame} />
      <Lantern x={1685} y={880} s={1.05} frame={frame} />
    </Base>
  );
};

const ObservatoryScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="observatory" fogOp={0.46} moonX={1580}>
    {/* Sweeping snow-draped crest of Bald Knob */}
    <path d="M-240,860 Q520,660 1120,685 Q1620,705 2160,880 L2160,1140 L-240,1140 Z" fill="#8ca3bc" stroke="#4d6278" strokeWidth={6} />
    <ellipse cx={1080} cy={765} rx={680} ry={66} fill="#c8d8e8" opacity={0.55} />
    {/* Winding snow-packed stone trail climbing toward the hilltop observatory */}
    <path d="M80,1100 Q460,955 770,845 Q925,795 1045,795 L1140,805 Q960,845 775,920 Q520,1010 340,1120 Z" fill="#5e7288" opacity={0.82} />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => {
      const t = i / 6;
      const sx = 310 + t * 680;
      const sy = 1040 - t * 235;
      return <ellipse key={i} cx={sx} cy={sy} rx={36 - t * 14} ry={10 - t * 3} fill="#3a4757" opacity={0.72} />;
    })}
    {/* Hero circular fieldstone winter observatory perched atop Bald Knob */}
    <ObservatoryBuilding x={1080} y={590} s={0.95} frame={frame} lit />
    <Lantern x={275} y={890} s={1.1} frame={frame} />
  </Base>
);

const DomeScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.1);
  const pulseRing = (frame % 60) / 60;
  return (
    <Base frame={frame} dur={dur} kind="dome" fogOp={0.44} moonX={1645}>
      {/* Dramatic low-angle close-up looking up at the seized iron dome & amber vertical slit */}
      <g transform="translate(960 760)">
        {/* Golden spillover beam climbing out of the narrow vertical shutter slit */}
        <polygon points="-25,-635 85,-635 280,-860 -210,-860" fill="url(#amberBeam)" opacity={0.55 * glow} />
        <ellipse cx={30} cy={-420} rx={480} ry={340} fill="url(#amberGlow)" opacity={0.58 * glow} />
        {/* Massive curved riveted iron dome */}
        <path d="M-640,0 A640,590 0 0,1 640,0 Z" fill="url(#domeMetal)" stroke="#0c1218" strokeWidth={12} />
        {/* Curved panel seams and rust patches */}
        <path d="M-430,0 Q-340,-445 0,-590" fill="none" stroke="#18222a" strokeWidth={8} />
        <path d="M430,0 Q340,-445 0,-590" fill="none" stroke="#18222a" strokeWidth={8} />
        <path d="M-215,0 Q-175,-465 0,-590" fill="none" stroke="#5c3824" strokeWidth={7} opacity={0.75} />
        <path d="M215,0 Q175,-465 0,-590" fill="none" stroke="#5c3824" strokeWidth={7} opacity={0.75} />
        {/* Rusted twin steel shutter casing */}
        <path d="M-65,0 Q-48,-415 2,-590 L118,-582 Q82,-405 72,0 Z" fill="url(#rustMetal)" stroke="#120b08" strokeWidth={9} />
        {/* Glowing narrow vertical dome slit */}
        <path d="M-12,-8 Q0,-408 42,-578 L74,-572 Q38,-402 30,-8 Z" fill="#ffb84d" opacity={0.96 * glow} />
        <path d="M-2,-12 Q8,-404 48,-572 L62,-568 Q28,-400 20,-12 Z" fill="#fff2cc" opacity={0.82 * glow} />
        {/* Bolted iron crossbars & frost-encrusted pins locking the shutters */}
        {[-120, -240, -360, -470].map((sy, i) => (
          <g key={i}>
            <line x1={-52 + i * 16} y1={sy} x2={82 + i * 16} y2={sy - 6} stroke="#1a120d" strokeWidth={10} />
            <circle cx={-38 + i * 16} cy={sy} r={7} fill="#5e402d" />
            <circle cx={68 + i * 16} cy={sy - 5} r={7} fill="#5e402d" />
          </g>
        ))}
        {/* Granite cornice ring & thick curtains of winter icicles fusing dome skirt to stonework */}
        <rect x={-700} y={-10} width={1400} height={68} rx={8} fill="#25303d" stroke="#0c1118" strokeWidth={10} />
        <rect x={-690} y={-24} width={1380} height={22} rx={6} fill="#d2e0ee" opacity={0.92} />
        <rect x={-660} y={56} width={1320} height={280} fill="url(#fieldStone)" stroke="#0d131b" strokeWidth={10} />
        {[-580, -460, -350, -220, -110, 15, 140, 265, 390, 510, 610].map((ix, i) => (
          <polygon key={i} points={`${ix},48 ${ix + 22},48 ${ix + 10},${118 + (i % 4) * 26}`} fill="#d7ecff" opacity={0.88} />
        ))}
        {/* Faint concentric vibration ripples pulsing through the cold granite wall */}
        <ellipse cx={0} cy={175} rx={120 + pulseRing * 320} ry={22 + pulseRing * 52} fill="none" stroke="#ffb84d" strokeWidth={3} opacity={(1 - pulseRing) * 0.42} />
      </g>
      <Lantern x={245} y={880} s={1.08} frame={frame} />
    </Base>
  );
};

const TelescopeScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 3.1);
  // Great brass refractor slowly turns on its own across the scene
  const tubeAngle = -38 + interpolate(frame, [0, Math.max(1, dur)], [0, 14], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Base frame={frame} dur={dur} kind="telescope" fogOp={0.38} showMoon={false}>
      {/* Circular interior stone chamber wall & curved dome ribs overhead */}
      <rect x={60} y={40} width={1800} height={990} fill="#101824" stroke="#090e15" strokeWidth={10} />
      {/* Curved interior masonry background */}
      <rect x={140} y={460} width={1640} height={540} fill="url(#fieldStone)" opacity={0.85} stroke="#0c121a" strokeWidth={8} />
      {[540, 620, 700, 780].map((sy, i) => (
        <line key={i} x1={140} y1={sy} x2={1780} y2={sy} stroke="#19222d" strokeWidth={4} opacity={0.68} />
      ))}
      {/* Interior dome concavity & bright amber dome slit pouring golden light inward */}
      <path d="M140,460 A820,420 0 0,1 1780,460 Z" fill="#172330" stroke="#0d131c" strokeWidth={9} />
      <path d="M460,460 Q580,145 960,42" fill="none" stroke="#223142" strokeWidth={8} />
      <path d="M1460,460 Q1340,145 960,42" fill="none" stroke="#223142" strokeWidth={8} />
      <path d="M1195,460 Q1175,180 1085,46 L1185,54 Q1265,190 1285,460 Z" fill="#ffb84d" opacity={0.9 * glow} />
      {/* Slanted shaft of warm amber light illuminating the brass telescope */}
      <polygon points="1085,52 1265,245 785,840 505,740" fill="url(#amberBeam)" opacity={0.62 * glow} />
      {/* Dusted pine floorboards */}
      <polygon points="80,990 1840,990 1640,815 280,815" fill="url(#oakDesk)" stroke="#120c07" strokeWidth={8} />
      {[420, 690, 960, 1230, 1500].map((fx, i) => (
        <line key={i} x1={320 + i * 320} y1={815} x2={fx} y2={990} stroke="#1a1109" strokeWidth={4} opacity={0.75} />
      ))}
      {/* Wooden observing ladder/platform on left */}
      <g transform="translate(455 745)">
        <rect x={-75} y={-115} width={150} height={24} fill="url(#oakTimber)" stroke="#120b07" strokeWidth={5} />
        <line x1={-60} y1={-92} x2={-95} y2={115} stroke="#3c2818" strokeWidth={14} />
        <line x1={60} y1={-92} x2={95} y2={115} stroke="#3c2818" strokeWidth={14} />
        {[-45, 5, 55].map((ry, i) => (
          <line key={i} x1={-70 - i * 8} y1={ry} x2={70 + i * 8} y2={ry} stroke="#4d3522" strokeWidth={10} />
        ))}
      </g>
      {/* Heavy cast-iron equatorial pier bolted to floor (rust & hardened grease collars) */}
      <g transform="translate(945 625)">
        <polygon points="-145,230 -86,-72 86,-72 145,230" fill="url(#ironMetal)" stroke="#0a0e14" strokeWidth={9} />
        <rect x={-172} y={222} width={344} height={36} rx={6} fill="#1f2733" stroke="#0a0e14" strokeWidth={7} />
        {/* Brass declination setting circle & equatorial yoke */}
        <circle cx={0} cy={-105} r={78} fill="none" stroke="url(#brassMetal)" strokeWidth={14} />
        <circle cx={0} cy={-105} r={54} fill="url(#ironMetal)" stroke="#5c3621" strokeWidth={8} />
        {/* Towering tarnished brass refracting telescope slowly pivoting */}
        <g transform={`translate(0 -105) rotate(${tubeAngle})`}>
          {/* Counterweight rod */}
          <line x1={0} y1={0} x2={0} y2={165} stroke="#2b3440" strokeWidth={14} />
          <rect x={-34} y={115} width={68} height={38} rx={6} fill="url(#ironMetal)" stroke="#0d1118" strokeWidth={5} />
          {/* Main 12-foot brass refractor tube */}
          <polygon points="-410,-44 430,-62 430,62 -410,44" fill="url(#brassTube)" stroke="#2b1b07" strokeWidth={8} />
          {/* Brass reinforcing rings */}
          {[-260, -80, 95, 290].map((rx, i) => (
            <rect key={i} x={rx} y={-58} width={22} height={116} rx={4} fill="url(#brassMetal)" stroke="#2b1b07" strokeWidth={4} />
          ))}
          {/* Dew shield & objective lens pointing toward amber slit */}
          <rect x={425} y={-70} width={96} height={140} rx={6} fill="url(#brassTube)" stroke="#2b1b07" strokeWidth={7} />
          {/* Finder scope mounted along top */}
          <rect x={-260} y={-92} width={310} height={22} rx={4} fill="url(#brassMetal)" stroke="#2b1b07" strokeWidth={4} />
          <line x1={-205} y1={-70} x2={-205} y2={-46} stroke="#2b1b07" strokeWidth={8} />
          <line x1={-15} y1={-70} x2={-15} y2={-52} stroke="#2b1b07" strokeWidth={8} />
          {/* Focuser drawtube & glowing brass eyepiece on lower-left end */}
          <rect x={-486} y={-24} width={78} height={48} rx={4} fill="url(#brassMetal)" stroke="#2b1b07" strokeWidth={6} />
          <circle cx={-486} cy={0} r={22} fill="url(#eyepieceGlow)" opacity={0.85 * glow} />
        </g>
      </g>
      <Lantern x={245} y={860} s={1.08} frame={frame} />
    </Base>
  );
};

const StarfieldScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const rnd = mulberry32(3505);
  // Dense field of winter stars EXCEPT inside the circular starless black void at (960, 415) radius 168
  const denseStars = Array.from({ length: 320 }, () => {
    const x = rnd() * 2040 - 60;
    const y = rnd() * 780 - 20;
    const dist = Math.hypot(x - 960, y - 415);
    return { x, y, r: 0.9 + rnd() * 2.4, o: 0.35 + rnd() * 0.65, inside: dist < 176 };
  }).filter((s) => !s.inside);
  const pulseRet = pulse(frame, 5.2);
  return (
    <Base frame={frame} dur={dur} kind="starfield" fogOp={0.36} showMoon={false}>
      {/* Deep clear January night sky vault */}
      <rect x={-160} y={-120} width={2240} height={920} fill="url(#sky)" />
      {/* Surrounding crisp winter stars & delicate faint constellation arcs */}
      <g>
        {denseStars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e6f0ff" opacity={s.o * (0.85 + 0.15 * Math.sin(frame * 0.05 + i))} />
        ))}
        {/* Faint constellation lines outside the void */}
        <polyline points="260,210 385,265 495,220 570,340 430,415" fill="none" stroke="#8fb3d9" strokeWidth={1.6} opacity={0.38} />
        <polyline points="1330,195 1455,250 1585,225 1665,335 1530,425" fill="none" stroke="#8fb3d9" strokeWidth={1.6} opacity={0.38} />
        <polyline points="540,565 655,515 735,610" fill="none" stroke="#8fb3d9" strokeWidth={1.6} opacity={0.32} />
        <polyline points="1220,545 1345,595 1445,525" fill="none" stroke="#8fb3d9" strokeWidth={1.6} opacity={0.32} />
      </g>
      {/* Stark circular pocket of absolute starless darkness where no star should be */}
      <g transform="translate(960 415)">
        <circle cx={0} cy={0} r={198} fill="#02050c" filter="url(#blur14)" opacity={0.85} />
        <circle cx={0} cy={0} r={168} fill="#010307" stroke="#182a40" strokeWidth={2.5} />
        {/* Faint golden astronomical reticle & right-ascension crosshair arcs framing the void */}
        <circle cx={0} cy={0} r={215} fill="none" stroke="#ffb84d" strokeWidth={2.5} strokeDasharray="14 10" opacity={0.62 * pulseRet} />
        <circle cx={0} cy={0} r={265} fill="none" stroke="#ffb84d" strokeWidth={1.5} opacity={0.34 * pulseRet} />
        <line x1={-310} y1={0} x2={-188} y2={0} stroke="#ffb84d" strokeWidth={2} opacity={0.55} />
        <line x1={188} y1={0} x2={310} y2={0} stroke="#ffb84d" strokeWidth={2} opacity={0.55} />
        <line x1={0} y1={-300} x2={0} y2={-188} stroke="#ffb84d" strokeWidth={2} opacity={0.55} />
        <line x1={0} y1={188} x2={0} y2={295} stroke="#ffb84d" strokeWidth={2} opacity={0.55} />
      </g>
      {/* Lower silhouette of the stone observatory dome & brass objective barrel pointing directly up at the void */}
      <g transform="translate(960 980)">
        <path d="M-470,40 A470,320 0 0,1 470,40 Z" fill="#0d1622" stroke="#223144" strokeWidth={7} />
        <path d="M-42,40 L-12,-270 L46,-266 L24,40 Z" fill="#ffb84d" opacity={0.42 * pulseRet} />
        {/* Brass telescope objective jutting slightly in silhouette toward the empty black patch */}
        <g transform="translate(0 -165) rotate(-88)">
          <rect x={-120} y={-28} width={250} height={56} rx={6} fill="url(#brassTube)" stroke="#1b1206" strokeWidth={6} />
        </g>
      </g>
      <Lantern x={245} y={880} s={1.04} frame={frame} />
    </Base>
  );
};

const ChartsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="charts" fogOp={0.36} showMoon={false}>
    {/* Curved stone interior backdrop & scarred oak astronomer's observing desk */}
    <rect x={80} y={40} width={1760} height={980} fill="#141c27" stroke="#090e14" strokeWidth={10} />
    <rect x={110} y={560} width={1700} height={430} fill="url(#oakDesk)" stroke="#120b06" strokeWidth={9} />
    <line x1={110} y1={680} x2={1810} y2={680} stroke="#1f130a" strokeWidth={4} />
    <line x1={110} y1={815} x2={1810} y2={815} stroke="#1f130a" strokeWidth={4} />
    {/* Unrolled yellowed celestial star chart on top-left */}
    <g transform="translate(420 270) rotate(-6)">
      <rect x={-265} y={-145} width={530} height={290} rx={8} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
      <ellipse cx={0} cy={0} rx={210} ry={108} fill="#102036" stroke="#5c4d35" strokeWidth={4} />
      <line x1={-210} y1={0} x2={210} y2={0} stroke="#6384a8" strokeWidth={1.5} opacity={0.55} />
      <line x1={0} y1={-108} x2={0} y2={108} stroke="#6384a8" strokeWidth={1.5} opacity={0.55} />
      {[-140, -90, -45, 75, 130, 160].map((sx, i) => (
        <circle key={i} cx={sx} cy={((i * 47) % 130) - 65} r={3} fill="#f2f6fc" />
      ))}
      <circle cx={24} cy={-12} r={28} fill="#02050a" stroke="#a33327" strokeWidth={3} strokeDasharray="6 4" />
      <text x={0} y={132} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} letterSpacing={1.5} fill="#33261a">NORTHERN WINTER CHART — 1909</text>
    </g>
    {/* Open cloth-bound Bald Knob Transit Register in center */}
    <g transform="translate(880 540) rotate(-1.5)">
      <rect x={-490} y={-255} width={980} height={510} rx={12} fill="#2e241b" stroke="#120c08" strokeWidth={8} />
      <rect x={-464} y={-232} width={458} height={464} rx={4} fill="url(#parchment)" />
      <rect x={6} y={-232} width={458} height={464} rx={4} fill="url(#paper)" />
      <line x1={0} y1={-232} x2={0} y2={232} stroke="#6e5e44" strokeWidth={7} />
      <text x={-235} y={-180} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.4} fill="#33261a">BALD KNOB TRANSIT LOG</text>
      <text x={235} y={-180} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={1.4} fill="#3c4c63">JAN 7, 1976 — UNCLOSED</text>
      {["1909 MERIDIAN CHARTER", "JAN 1962 — CLOSED", "JAN 1971 — CLOSED", "JAN 7, 1976 — W. AMES", "CLOSING LINE: ________"].map((l, i) => (
        <g key={i}>
          <line x1={-430} y1={-118 + i * 64} x2={-36} y2={-118 + i * 64} stroke="#b3a37f" strokeWidth={2} />
          <text x={-422} y={-130 + i * 64} fontFamily="Georgia,serif" fontSize={22} fill={i >= 3 ? "#8c2b22" : "#3a2e20"}>{l}</text>
        </g>
      ))}
      {/* Right page: penciled black circle where no star belonged + trembling ink entry */}
      <g transform="translate(235 -18)">
        <circle cx={0} cy={-38} r={74} fill="#141a24" stroke="#8c2b22" strokeWidth={4} />
        <circle cx={0} cy={-38} r={96} fill="none" stroke="#6b5c42" strokeWidth={2} strokeDasharray="7 5" />
        <text x={0} y={96} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} fill="#8c2b22">NO STAR RECORDED</text>
        <text x={0} y={142} textAnchor="middle" fontFamily="Georgia,serif" fontSize={21} fill="#334155">NIGHT WATCH STILL OPEN</text>
        <text x={0} y={188} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} fill="#5c4d35">CONSTELLATION: [BLANK]</text>
      </g>
    </g>
    {/* Tarnished brass dividers resting on desk lower-right */}
    <g transform="translate(1545 645) rotate(24)">
      <circle cx={0} cy={-125} r={18} fill="url(#brassMetal)" stroke="#2e1e08" strokeWidth={4} />
      <polygon points="-8,-112 -52,135 -36,135 2,-108" fill="url(#brassMetal)" stroke="#2e1e08" strokeWidth={3} />
      <polygon points="8,-112 52,135 36,135 -2,-108" fill="url(#brassMetal)" stroke="#2e1e08" strokeWidth={3} />
      <path d="M-34,12 Q0,30 34,12" fill="none" stroke="url(#brassMetal)" strokeWidth={7} />
    </g>
    <Lantern x={245} y={845} s={1.08} frame={frame} />
  </Base>
);

const RulesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = pulse(frame, 3.3);
  return (
    <Base frame={frame} dur={dur} kind="rules" fogOp={0.36} showMoon={false}>
      {/* Intimate oak desk surface bathed in warm storm-lantern glow */}
      <rect x={70} y={40} width={1780} height={990} fill="url(#oakDesk)" stroke="#0f0a06" strokeWidth={10} />
      {Array.from({ length: 12 }).map((_, i) => (
        <line key={i} x1={70} y1={110 + i * 78} x2={1850} y2={110 + i * 78} stroke="#20140b" strokeWidth={4} opacity={0.72} />
      ))}
      <ellipse cx={960} cy={490} rx={720} ry={430} fill="url(#amberGlow)" opacity={0.34 * glow} />
      {/* Tarnished brass planisphere / astrolabe disc on upper-left */}
      <g transform="translate(415 390) rotate(-14)">
        <circle cx={0} cy={0} r={195} fill="url(#brassMetal)" stroke="#2b1b07" strokeWidth={8} />
        <circle cx={0} cy={0} r={155} fill="#142236" stroke="#2b1b07" strokeWidth={6} />
        <circle cx={0} cy={0} r={112} fill="none" stroke="#d4a348" strokeWidth={3} strokeDasharray="8 6" />
        <line x1={-155} y1={0} x2={155} y2={0} stroke="#d4a348" strokeWidth={2.5} />
        <line x1={0} y1={-155} x2={0} y2={155} stroke="#d4a348" strokeWidth={2.5} />
        <circle cx={0} cy={0} r={14} fill="url(#brassMetal)" stroke="#2b1b07" strokeWidth={4} />
      </g>
      {/* Hero yellowed three-rule warning card from Dr. Harriet Crane */}
      <g transform="translate(1065 490) rotate(2)">
        <rect x={-455} y={-325} width={910} height={650} rx={12} fill="url(#parchment)" stroke="#4f402a" strokeWidth={7} />
        <text x={0} y={-242} textAnchor="middle" fontFamily="Georgia,serif" fontSize={40} letterSpacing={2.5} fill="#2e2115">BALD KNOB — THREE RULES</text>
        <line x1={-390} y1={-205} x2={390} y2={-205} stroke="#8a7a5c" strokeWidth={4} />
        <text x={-385} y={-118} fontFamily="Georgia,serif" fontSize={32} fill="#232c45">1. Never look through the eyepiece</text>
        <text x={-342} y={-74} fontFamily="Georgia,serif" fontSize={30} fill="#3a4563">after the dome light turns amber.</text>
        <text x={-385} y={6} fontFamily="Georgia,serif" fontSize={32} fill="#232c45">2. Never name aloud the constellation</text>
        <text x={-342} y={50} fontFamily="Georgia,serif" fontSize={30} fill="#3a4563">the brass telescope is pointing at.</text>
        <text x={-385} y={130} fontFamily="Georgia,serif" fontSize={32} fill="#232c45">3. Never wind the clock drive backward.</text>
        <line x1={-390} y1={182} x2={390} y2={182} stroke="#b3a37f" strokeWidth={2.5} />
        <text x={0} y={232} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} fontStyle="italic" fill="#6b2820">Do not confirm through glass, name aloud, or turn hours back.</text>
        <text x={0} y={285} textAnchor="middle" fontFamily="Georgia,serif" fontSize={28} letterSpacing={1.5} fill="#8c2b22">— DR. HARRIET CRANE, 1976</text>
        {/* Heavy rusted observatory key resting across top-right corner */}
        <g transform="translate(315 -268) rotate(-26)">
          <circle cx={-56} cy={0} r={32} fill="none" stroke="url(#ironMetal)" strokeWidth={12} />
          <rect x={-26} y={-7} width={132} height={14} rx={4} fill="url(#ironMetal)" stroke="#0d1118" strokeWidth={3} />
          <rect x={64} y={7} width={14} height={26} fill="url(#ironMetal)" />
          <rect x={88} y={7} width={14} height={20} fill="url(#ironMetal)" />
        </g>
      </g>
      <Lantern x={255} y={845} s={1.1} frame={frame} />
    </Base>
  );
};

const GearsScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 4.7);
  // Ticking escapement motion: stepped mechanical pulse + slow continuous drive
  const tickStep = Math.floor(frame / 10) * 6 + smooth((frame % 10) / 10) * 6;
  const gearRot = frame * 0.45;
  return (
    <Base frame={frame} dur={dur} kind="gears" fogOp={0.4} showMoon={false}>
      {/* Pine chamber floor surrounding the open recessed timber floor hatch */}
      <rect x={60} y={40} width={1800} height={990} fill="url(#oakDesk)" stroke="#110b06" strokeWidth={10} />
      {/* Deep stone clock-drive cellar pit inside open hatch */}
      <rect x={235} y={135} width={1450} height={795} rx={12} fill="#0b1018" stroke="#18110b" strokeWidth={16} />
      <rect x={265} y={165} width={1390} height={735} fill="url(#graniteDark)" opacity={0.72} />
      {/* Warm amber glow inside pit illuminating the self-turning brass gears */}
      <ellipse cx={960} cy={460} rx={580} ry={340} fill="url(#amberGlow)" opacity={0.44 * glow} />
      {/* Vertical brass drive shaft rising up toward observatory floor */}
      <rect x={936} y={145} width={48} height={470} fill="url(#brassTube)" stroke="#291a07" strokeWidth={6} />
      {/* Massive interlocking brass gear train turning on its own */}
      <GearWheel x={765} y={425} r={148} teeth={18} rot={gearRot} />
      <GearWheel x={1015} y={485} r={116} teeth={14} rot={-gearRot * 1.28} />
      <GearWheel x={1215} y={375} r={96} teeth={12} rot={tickStep} fill="url(#bronzeMetal)" />
      <GearWheel x={575} y={545} r={88} teeth={12} rot={-gearRot * 1.65} fill="url(#bronzeMetal)" />
      {/* Damp granite cellar floor below with UNHOOKED lead drive weights & snapped steel cables */}
      <rect x={265} y={735} width={1390} height={165} fill="#1f2732" stroke="#0d1219" strokeWidth={6} />
      {/* Two heavy cylindrical lead weights lying idle on the stone floor */}
      <g transform="translate(520 818)">
        <rect x={-78} y={-44} width={156} height={88} rx={14} fill="url(#ironMetal)" stroke="#090c11" strokeWidth={6} />
        <rect x={-16} y={-68} width={32} height={26} rx={6} fill="#364150" stroke="#090c11" strokeWidth={4} />
        <text x={0} y={8} textAnchor="middle" fontFamily="Georgia,serif" fontSize={20} fill="#9aa8b8">UNHOOKED</text>
      </g>
      <g transform="translate(1365 824) rotate(12)">
        <rect x={-74} y={-40} width={148} height={80} rx={14} fill="url(#ironMetal)" stroke="#090c11" strokeWidth={6} />
        <rect x={-96} y={-14} width={24} height={28} rx={4} fill="#364150" stroke="#090c11" strokeWidth={4} />
      </g>
      {/* Snapped coiled steel cables resting uselessly beside weights */}
      <path d="M615,825 Q700,790 745,845 Q785,880 855,835" fill="none" stroke="#6c7a89" strokeWidth={6} strokeDasharray="10 4" />
      <path d="M1260,840 Q1170,875 1110,825" fill="none" stroke="#6c7a89" strokeWidth={6} strokeDasharray="10 4" />
      {/* Open heavy oak hatch door swung back at top-left */}
      <polygon points="180,145 255,145 255,925 180,925" fill="url(#oakTimber)" stroke="#110b06" strokeWidth={8} />
      <Lantern x={335} y={285} s={1.02} frame={frame} />
    </Base>
  );
};

const EyepieceScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const glow = flicker(frame, 5.1);
  const lureRing = (frame % 48) / 48;
  return (
    <Base frame={frame} dur={dur} kind="eyepiece" fogOp={0.38} showMoon={false}>
      {/* Circular fieldstone interior wall */}
      <rect x={60} y={40} width={1800} height={990} fill="url(#fieldStone)" stroke="#0c121a" strokeWidth={10} />
      {[160, 290, 420, 550, 680, 810].map((sy, i) => (
        <line key={i} x1={60} y1={sy} x2={1860} y2={sy} stroke="#19212c" strokeWidth={4} opacity={0.68} />
      ))}
      {/* Left half: Massive glowing brass telescope eyepiece angled invitingly toward the viewer */}
      <g transform="translate(530 475)">
        <ellipse cx={75} cy={35} rx={380} ry={320} fill="url(#amberGlow)" opacity={0.68 * glow} />
        {/* Angled brass refractor tail barrel */}
        <g transform="rotate(24)">
          <rect x={-480} y={-115} width={520} height={230} rx={12} fill="url(#brassTube)" stroke="#241605" strokeWidth={10} />
          <rect x={25} y={-78} width={115} height={156} rx={10} fill="url(#brassMetal)" stroke="#241605" strokeWidth={8} />
          {/* Focuser rack & tempting brass hand-crank wheel below */}
          <circle cx={-85} cy={145} r={54} fill="none" stroke="url(#brassMetal)" strokeWidth={12} />
          <line x1={-85} y1={91} x2={-85} y2={199} stroke="url(#brassMetal)" strokeWidth={8} />
          <line x1={-139} y1={145} x2={-31} y2={145} stroke="url(#brassMetal)" strokeWidth={8} />
        </g>
        {/* Glowing curved amber eyepiece glass lens */}
        <ellipse cx={142} cy={58} rx={72} ry={88} fill="#1f1407" stroke="url(#brassMetal)" strokeWidth={14} />
        <ellipse cx={142} cy={58} rx={54} ry={68} fill="url(#eyepieceGlow)" opacity={0.96 * glow} />
        {/* Expanding hypnotic amber invitation ripples */}
        <ellipse cx={142} cy={58} rx={76 + lureRing * 170} ry={92 + lureRing * 170} fill="none" stroke="#ffe5a3" strokeWidth={4} opacity={(1 - lureRing) * 0.68} />
      </g>
      {/* Right half: Bolted bronze meridian wall frame holding Simon Greer's embossed Daylight-Only & Unobserved Sector filing */}
      <g transform="translate(1365 485)">
        <rect x={-330} y={-285} width={660} height={570} rx={12} fill="url(#bronzeMetal)" stroke="#1b1008" strokeWidth={10} />
        <text x={0} y={-232} textAnchor="middle" fontFamily="Georgia,serif" fontSize={23} letterSpacing={2.8} fill="#f2dec0">BRONZE MERIDIAN WALL FRAME</text>
        <g transform="translate(0 18)">
          <rect x={-284} y={-220} width={568} height={432} rx={6} fill="url(#parchment)" stroke="#5c4d35" strokeWidth={5} />
          <text x={0} y={-166} textAnchor="middle" fontFamily="Georgia,serif" fontSize={22} letterSpacing={1.3} fill="#2b2116">GEODETIC SURVEY &amp; STAR CHART FILING</text>
          <line x1={-250} y1={-142} x2={250} y2={-142} stroke="#8a7a5c" strokeWidth={3} />
          <text x={-242} y={-94} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">SITE: BALD KNOB OBSERVATORY</text>
          <text x={-242} y={-44} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">CLASS: DAYLIGHT-ONLY MONUMENT</text>
          <text x={-242} y={6} fontFamily="Georgia,serif" fontSize={21} fill="#2d334c">DARK SECTOR: LEGALLY UNOBSERVED</text>
          <text x={-242} y={56} fontFamily="Georgia,serif" fontSize={21} fill="#2f6630">NO NIGHT TRANSIT REQUIRED</text>
          <g transform="rotate(-5 -15 136)">
            <rect x={-225} y={102} width={420} height={68} fill="none" stroke="#2f6630" strokeWidth={6} />
            <text x={-15} y={146} textAnchor="middle" fontFamily="Georgia,serif" fontSize={24} letterSpacing={1.2} fill="#2f6630">SEALED — DAYLIGHT ONLY</text>
          </g>
        </g>
        {/* Heavy bronze locking latch */}
        <rect x={294} y={-32} width={44} height={78} rx={6} fill="url(#brassMetal)" stroke="#241807" strokeWidth={4} />
      </g>
      {/* Stone ledge foreground with leather survey satchel & brass county seal embosser */}
      <rect x={60} y={845} width={1800} height={175} fill="#27313d" stroke="#0d131b" strokeWidth={8} />
      <g transform="translate(1590 830) rotate(-4)">
        <rect x={-135} y={-42} width={270} height={95} rx={12} fill="url(#leatherSatchel)" stroke="#140a05" strokeWidth={6} />
        <ellipse cx={-75} cy={-44} rx={36} ry={16} fill="url(#brassMetal)" stroke="#291c09" strokeWidth={4} />
        <rect x={-89} y={-96} width={28} height={54} rx={8} fill="#362216" stroke="#120b07" strokeWidth={4} />
      </g>
      <Lantern x={235} y={865} s={1.04} frame={frame} />
    </Base>
  );
};

const CertificateScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="certificate" dawn fogOp={0.28}>
    {/* Snow-draped Bald Knob ridge under pale slate winter dawn */}
    <path d="M-240,840 Q520,760 1120,810 Q1620,845 2160,805 L2160,1140 L-240,1140 Z" fill="#7d90a6" opacity={0.86} />
    {/* Quiet, dark, unlit stone observatory atop Bald Knob with sealed meridian box */}
    <ObservatoryBuilding x={495} y={645} s={0.64} frame={frame} lit={false} sealed />
    {/* Morning inset: Officially stamped Unobserved-Sector Star Chart */}
    <g transform="translate(970 775) rotate(-3)">
      <rect x={-172} y={-108} width={344} height={216} rx={10} fill="#182230" stroke="#475569" strokeWidth={6} />
      <circle cx={0} cy={-8} r={54} fill="#070c14" stroke="#64748b" strokeWidth={3} strokeDasharray="7 4" />
      <line x1={-42} y1={-44} x2={42} y2={28} stroke="#3d6b35" strokeWidth={5} />
      <line x1={42} y1={-44} x2={-42} y2={28} stroke="#3d6b35" strokeWidth={5} />
      <text x={0} y={-74} textAnchor="middle" fontFamily="Georgia,serif" fontSize={18} letterSpacing={1.3} fill="#cbd5e1">OFFICIAL STAR CHART ADDENDUM</text>
      <text x={0} y={82} textAnchor="middle" fontFamily="Georgia,serif" fontSize={17} letterSpacing={1.2} fill="#94a3b8">SECTOR LEGALLY UNOBSERVED</text>
      {/* Stamped bronze county seal pinned to frame corner */}
      <g transform="translate(136 -84)">
        <circle cx={0} cy={0} r={34} fill="url(#bronzeMetal)" stroke="#2b170e" strokeWidth={5} />
        <circle cx={0} cy={0} r={22} fill="none" stroke="#f5d7b0" strokeWidth={2.5} />
        <text x={0} y={6} textAnchor="middle" fontFamily="Georgia,serif" fontSize={14} fill="#fff2db">SEAL</text>
      </g>
    </g>
    {/* Official Garnet County Register Filing extinguishing the 1909 Night-Transit Charter */}
    <DocumentCard
      x={1375}
      y={435}
      s={0.96}
      rot={2}
      title="GARNET COUNTY REGISTER"
      lines={["BALD KNOB OBSERVATORY", "DAYLIGHT-ONLY SURVEY MONUMENT", "DARK SECTOR: LEGALLY UNOBSERVED"]}
      stamp="1909 CHARTER EXTINGUISHED"
      stampColor="#2f6630"
    />
    <Lantern x={245} y={890} s={0.92} frame={frame} dim={0.68} />
  </Base>
);

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "observatory": return <ObservatoryScene frame={frame} dur={dur} />;
      case "dome": return <DomeScene frame={frame} dur={dur} />;
      case "telescope": return <TelescopeScene frame={frame} dur={dur} />;
      case "starfield": return <StarfieldScene frame={frame} dur={dur} />;
      case "charts": return <ChartsScene frame={frame} dur={dur} />;
      case "rules": return <RulesScene frame={frame} dur={dur} />;
      case "gears": return <GearsScene frame={frame} dur={dur} />;
      case "eyepiece": return <EyepieceScene frame={frame} dur={dur} />;
      case "certificate": return <CertificateScene frame={frame} dur={dur} />;
      default: return <ObservatoryScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-observatory.webp")} style={{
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
