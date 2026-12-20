import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep21 — The Water Tower on Harlan Ridge That Fills Itself Every December.
// Night File 2.5D layered parallax fog/forest + decommissioned snowbound municipal water tower.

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
  casewall: [-18, 16, 6, -6, 1.0, 1.045],
  ridge: [28, -28, -8, 10, 1.01, 1.09],
  tower: [-20, 22, 14, -14, 1.01, 1.1],
  gauge: [16, -18, -10, 8, 1.01, 1.09],
  icicles: [-16, 18, 16, -16, 1.02, 1.11],
  logbook: [16, -16, -8, 10, 1.01, 1.08],
  knocking: [-22, 20, 10, -10, 1.02, 1.1],
  caretaker: [18, -20, -10, 8, 1.01, 1.08],
  townbelow: [-28, 26, -8, 12, 1.01, 1.09],
  valve: [18, -16, 10, -10, 1.0, 1.09],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.ridge;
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
      <stop offset="0%" stopColor="#1f2f46" /><stop offset="56%" stopColor="#4f6076" /><stop offset="100%" stopColor="#94a3b5" />
    </linearGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.9" /><stop offset="45%" stopColor="#ff9a2e" stopOpacity="0.34" /><stop offset="100%" stopColor="#ff9a2e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="iceGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#dff1ff" stopOpacity="0.82" /><stop offset="50%" stopColor="#9ac3e8" stopOpacity="0.32" /><stop offset="100%" stopColor="#7ca7cf" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="steelTank" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#121c29" /><stop offset="32%" stopColor="#28394f" /><stop offset="64%" stopColor="#1b293b" /><stop offset="100%" stopColor="#0d1520" />
    </linearGradient>
    <linearGradient id="steelPipe" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#151f2c" /><stop offset="40%" stopColor="#3c4f66" /><stop offset="100%" stopColor="#121a24" />
    </linearGradient>
    <linearGradient id="brassRim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e8cb7f" /><stop offset="48%" stopColor="#b0873b" /><stop offset="100%" stopColor="#5c4217" />
    </linearGradient>
    <linearGradient id="valveRed" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#c4423b" /><stop offset="55%" stopColor="#8d2924" /><stop offset="100%" stopColor="#4c1512" />
    </linearGradient>
    <linearGradient id="iceSpire" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f2f9ff" stopOpacity="0.96" /><stop offset="55%" stopColor="#b9d7f0" stopOpacity="0.86" /><stop offset="100%" stopColor="#6f97bd" stopOpacity="0.72" />
    </linearGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e9dfc8" /><stop offset="100%" stopColor="#cbbd9c" />
    </linearGradient>
    <linearGradient id="tinTag" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e2e8ef" /><stop offset="50%" stopColor="#b7c3cf" /><stop offset="100%" stopColor="#7c8a99" />
    </linearGradient>
    <linearGradient id="snowg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#aebfd2" /><stop offset="100%" stopColor="#5c708a" />
    </linearGradient>
    <clipPath id="polaroidClip">
      <rect x="-118" y="-100" width="236" height="216" />
    </clipPath>
    <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="blur14" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
    <filter id="blur28" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="28" /></filter>
  </defs>
);

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 21, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(51);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 109 }) => {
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
  const rnd = mulberry32(202621);
  const flakes = Array.from({ length: n }, () => ({ x: rnd() * 2200 - 140, y: rnd() * 1200, r: 1.5 + rnd() * 3.6, ph: rnd() * 6.28, v: 0.6 + rnd() * 0.85 }));
  return <g opacity={op}>{flakes.map((f, i) => {
    const y = ((f.y + frame * speed * f.v) % 1240) - 80;
    const x = f.x + Math.sin(frame * 0.015 + f.ph) * 14;
    return <circle key={i} cx={x} cy={y} r={f.r} fill="#eef3fa" opacity={0.4 + (i % 5) * 0.11} />;
  })}</g>;
};

// ---------- Ep21 Harlan Ridge Water Tower Components ----------

const UpwardIcicleRow: React.FC<{ x: number; y: number; width: number; count?: number; maxH?: number; seed?: number }> =
  ({ x, y, width, count = 16, maxH = 62, seed = 31 }) => {
    const rnd = mulberry32(seed);
    return (
      <g>
        {Array.from({ length: count }, (_, i) => {
          const ix = x + (width * (i + 0.5)) / count + (rnd() - 0.5) * 6;
          const ih = maxH * (0.45 + rnd() * 0.65);
          const iw = 5 + rnd() * 6;
          return (
            <g key={i}>
              <polygon points={`${ix - iw},${y} ${ix},${y - ih} ${ix + iw},${y}`} fill="url(#iceSpire)" stroke="#d9edff" strokeWidth="1.2" />
              <line x1={ix} y1={y - ih * 0.92} x2={ix + iw * 0.15} y2={y - 2} stroke="#ffffff" strokeWidth="1.4" opacity="0.72" />
            </g>
          );
        })}
      </g>
    );
  };

const WaterTower: React.FC<{
  x: number; y: number; s?: number; frame: number;
  catwalkLantern?: boolean; shedLantern?: boolean; showUpwardIcicles?: boolean; showShed?: boolean;
}> = ({ x, y, s = 1, frame, catwalkLantern = false, shedLantern = true, showUpwardIcicles = false, showShed = true }) => {
  const p = pulse(frame, 2.3);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Concrete anchor piers */}
      {[-195, -88, 88, 195].map((px, i) => (
        <g key={i}>
          <polygon points={`${px - 26},12 ${px - 18},-24 ${px + 18},-24 ${px + 26},12`} fill="#495666" stroke="#18202a" strokeWidth="4" />
          <path d={`M${px - 20},-24 Q${px},-34 ${px + 20},-24 Z`} fill="#d8e5f2" opacity="0.9" />
        </g>
      ))}
      {/* Back inner legs */}
      <line x1="-88" y1="-22" x2="-62" y2="-490" stroke="#131c28" strokeWidth="14" />
      <line x1="88" y1="-22" x2="62" y2="-490" stroke="#131c28" strokeWidth="14" />
      {/* Central vertical frost-cased iron riser pipe */}
      <rect x="-26" y="-510" width="52" height="512" fill="url(#steelPipe)" stroke="#0d141d" strokeWidth="5" />
      {[-420, -340, -260, -180].map((ry, i) => (
        <rect key={i} x="-30" y={ry} width="60" height="10" rx="2" fill="#2c3d52" stroke="#0d141d" strokeWidth="2.5" />
      ))}
      {/* Cross-bracing X-rods between outer steel legs */}
      <g stroke="#1b2838" strokeWidth="6" opacity="0.92">
        <line x1="-186" y1="-40" x2="176" y2="-175" />
        <line x1="186" y1="-40" x2="-176" y2="-175" />
        <line x1="-174" y1="-175" x2="156" y2="-335" />
        <line x1="174" y1="-175" x2="-156" y2="-335" />
        <line x1="-156" y1="-335" x2="136" y2="-480" />
        <line x1="156" y1="-335" x2="-136" y2="-480" />
        {/* Horizontal structural tie girders */}
        <line x1="-178" y1="-175" x2="178" y2="-175" strokeWidth="9" />
        <line x1="-158" y1="-335" x2="158" y2="-335" strokeWidth="9" />
        <line x1="-138" y1="-478" x2="138" y2="-478" strokeWidth="10" />
      </g>
      {/* Front outer legs */}
      <line x1="-195" y1="-22" x2="-132" y2="-495" stroke="#1f2e40" strokeWidth="18" />
      <line x1="195" y1="-22" x2="132" y2="-495" stroke="#1f2e40" strokeWidth="18" />
      <line x1="-195" y1="-22" x2="-132" y2="-495" stroke="#364a63" strokeWidth="4" opacity="0.45" />

      {/* Narrow iron climbing ladder along left leg with 4 horizontal landings */}
      <g stroke="#29394d" strokeWidth="5">
        <line x1="-166" y1="-18" x2="-166" y2="-528" />
        <line x1="-142" y1="-18" x2="-142" y2="-528" />
        {Array.from({ length: 24 }, (_, i) => (
          <line key={i} x1="-166" y1={-32 - i * 21} x2="-142" y2={-32 - i * 21} strokeWidth="3.2" />
        ))}
        {/* Four landings */}
        {[-125, -245, -365, -485].map((ly, i) => (
          <g key={i}>
            <rect x="-184" y={ly} width="54" height="9" fill="#233245" stroke="#0d141d" strokeWidth="2.5" />
            <line x1="-184" y1={ly - 22} x2="-130" y2={ly - 22} stroke="#364b64" strokeWidth="3" />
          </g>
        ))}
      </g>

      {/* Cedar frost-box pump shed nestled beneath the legs */}
      {showShed && (
        <g transform="translate(0 4)">
          {shedLantern && <circle cx="-112" cy="-76" r="185" fill="url(#amberGlow)" opacity={0.44 * p} />}
          <rect x="-102" y="-128" width="204" height="128" fill="#2d231c" stroke="#120e0b" strokeWidth="6" />
          {[-106, -84, -62, -40, -18].map((ly, i) => (
            <line key={i} x1="-102" y1={ly} x2="102" y2={ly} stroke="#1b1410" strokeWidth="3" />
          ))}
          {/* Snow-laden pitched shed roof */}
          <polygon points="-124,-126 0,-172 124,-126" fill="#1d2530" stroke="#0e131a" strokeWidth="5" />
          <polygon points="-124,-126 0,-172 124,-126 98,-126 0,-158 -98,-126" fill="#dce7f3" opacity="0.94" />
          {/* Heavy padlocked timber shed door */}
          <rect x="-66" y="-108" width="60" height="106" fill="#3b2d23" stroke="#16100c" strokeWidth="4" />
          <rect x="-14" y="-60" width="12" height="16" rx="2" fill="#c29842" />
          {/* Warm frosted pump-shed window */}
          <rect x="18" y="-102" width="58" height="48" fill={shedLantern ? "#ffb84d" : "#152336"} opacity={shedLantern ? 0.78 * p : 0.9} stroke="#1a130e" strokeWidth="5" />
          <line x1="47" y1="-102" x2="47" y2="-54" stroke="#221912" strokeWidth="4" />
          <line x1="18" y1="-78" x2="76" y2="-78" stroke="#221912" strokeWidth="4" />
          {/* Shed porch amber lantern */}
          {shedLantern && <Lantern x={-114} y={-76} s={0.46} frame={frame} />}
        </g>
      )}

      {/* Hemispherical riveted tank bottom bowl */}
      <path d="M-162,-548 Q0,-452 162,-548 Z" fill="#182434" stroke="#0c131c" strokeWidth="6" />
      {/* Main riveted steel water tank cylinder */}
      <rect x="-162" y="-760" width="324" height="214" fill="url(#steelTank)" stroke="#0b121b" strokeWidth="7" />
      {/* Horizontal steel plate seams & rivet lines */}
      {[-710, -658, -606, -554].map((sy, i) => (
        <g key={i}>
          <line x1="-160" y1={sy} x2="160" y2={sy} stroke="#0e1722" strokeWidth="3.5" />
          {Array.from({ length: 13 }, (_, j) => (
            <circle key={j} cx={-144 + j * 24} cy={sy - 5} r="2.2" fill="#465b75" opacity="0.65" />
          ))}
        </g>
      ))}
      {/* Faded weathered municipal lettering across tank belly */}
      <text x="0" y="-666" textAnchor="middle" fontFamily="Georgia, serif" fontSize="26" letterSpacing="5" fill="#9fb2c7" opacity="0.52" fontWeight="bold">HARLAN RIDGE</text>
      <text x="0" y="-634" textAnchor="middle" fontFamily="Georgia, serif" fontSize="16" letterSpacing="4" fill="#8ca0b8" opacity="0.46">COLDBROOK WATER</text>

      {/* Conical steel roof with winter snow drift + dead aviation bulb at peak */}
      <polygon points="-178,-758 0,-864 178,-758" fill="#182332" stroke="#0c121b" strokeWidth="6" />
      <polygon points="-178,-758 0,-864 178,-758 144,-758 0,-840 -144,-758" fill="#d9e5f2" opacity="0.9" />
      {/* Dead aviation light mast */}
      <line x1="0" y1="-864" x2="0" y2="-902" stroke="#243242" strokeWidth="6" />
      <circle cx="0" cy="-908" r="9" fill="#322126" stroke="#141a22" strokeWidth="3" />

      {/* Circular steel catwalk & safety railing */}
      <rect x="-204" y="-546" width="408" height="14" rx="3" fill="#233245" stroke="#0c131c" strokeWidth="4" />
      <line x1="-202" y1="-584" x2="202" y2="-584" stroke="#364b64" strokeWidth="5" />
      <line x1="-202" y1="-565" x2="202" y2="-565" stroke="#2b3d52" strokeWidth="3.5" />
      {Array.from({ length: 11 }, (_, i) => (
        <line key={i} x1={-196 + i * 39.2} y1="-584" x2={-196 + i * 39.2} y2="-546" stroke="#2e4157" strokeWidth="4" />
      ))}

      {/* Optional upward-growing icicles lining the catwalk railing */}
      {showUpwardIcicles && <UpwardIcicleRow x={-196} y={-584} width={392} count={20} maxH={44} seed={71} />}

      {/* Optional unexplained amber lantern glowing high on the catwalk */}
      {catwalkLantern && (
        <g transform={`translate(152 -562) rotate(${Math.sin(frame * 0.04) * 3})`}>
          <circle cx="0" cy="0" r="115" fill="url(#amberGlow)" opacity={0.82 * p} />
          <Lantern x={0} y={0} s={0.42} frame={frame} />
        </g>
      )}
    </g>
  );
};

const PressureGauge: React.FC<{
  x: number; y: number; r?: number; psi: number; jitter?: number;
}> = ({ x, y, r = 170, psi, jitter = 0 }) => {
  // Map 0..70 PSI to -135deg..+135deg
  const clamped = Math.max(0, Math.min(72, psi));
  const angle = -135 + (clamped / 70) * 270 + jitter;
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* Pipe stem & mounting flange */}
      <rect x={-r * 0.14} y={r * 0.9} width={r * 0.28} height={r * 0.65} fill="url(#brassRim)" stroke="#3b2a10" strokeWidth="5" />
      <rect x={-r * 0.24} y={r * 1.15} width={r * 0.48} height={r * 0.18} rx="4" fill="#9c7530" stroke="#3b2a10" strokeWidth="4" />
      {/* Heavy antique brass bezel */}
      <circle cx="0" cy="0" r={r + 18} fill="url(#brassRim)" stroke="#36260e" strokeWidth="7" />
      <circle cx="0" cy="0" r={r + 4} fill="#5e451b" />
      {/* Cream enamel dial face */}
      <circle cx="0" cy="0" r={r} fill="#ece3ce" stroke="#2c2214" strokeWidth="5" />
      <circle cx="0" cy="0" r={r * 0.9} fill="none" stroke="#85755c" strokeWidth="2.5" />
      {/* Red danger zone arc (55..70 PSI) */}
      <path
        d={`M ${Math.cos(((-135 + (55 / 70) * 270 - 90) * Math.PI) / 180) * r * 0.78} ${Math.sin(((-135 + (55 / 70) * 270 - 90) * Math.PI) / 180) * r * 0.78} A ${r * 0.78} ${r * 0.78} 0 0 1 ${Math.cos(((135 - 90) * Math.PI) / 180) * r * 0.78} ${Math.sin(((135 - 90) * Math.PI) / 180) * r * 0.78}`}
        fill="none" stroke="#a6332c" strokeWidth={r * 0.08} opacity="0.82"
      />
      {/* Tick marks & numerals 0..70 */}
      {Array.from({ length: 15 }, (_, i) => {
        const val = i * 5;
        const deg = -135 + (val / 70) * 270;
        const rad = ((deg - 90) * Math.PI) / 180;
        const major = i % 2 === 0;
        const r1 = r * (major ? 0.72 : 0.78);
        const r2 = r * 0.88;
        const rt = r * 0.56;
        return (
          <g key={i}>
            <line x1={Math.cos(rad) * r1} y1={Math.sin(rad) * r1} x2={Math.cos(rad) * r2} y2={Math.sin(rad) * r2}
              stroke={val >= 55 ? "#9c2d26" : "#221c15"} strokeWidth={major ? 4.5 : 2.5} />
            {major && (
              <text x={Math.cos(rad) * rt} y={Math.sin(rad) * rt + r * 0.06} textAnchor="middle"
                fontFamily="Georgia, serif" fontSize={r * 0.145} fontWeight="bold" fill={val >= 60 ? "#9c2d26" : "#241d15"}>{val}</text>
            )}
          </g>
        );
      })}
      <text x="0" y={-r * 0.24} textAnchor="middle" fontFamily="Georgia, serif" fontSize={r * 0.095} letterSpacing="2" fill="#4f4332">COLDBROOK</text>
      <text x="0" y={r * 0.34} textAnchor="middle" fontFamily="Georgia, serif" fontSize={r * 0.12} letterSpacing="3" fontWeight="bold" fill="#2e261c">HEAD PSI</text>
      <text x="0" y={r * 0.49} textAnchor="middle" fontFamily="Georgia, serif" fontSize={r * 0.085} letterSpacing="1.5" fill="#6b5c47">HARLAN RIDGE</text>
      {/* Black steel pointer needle */}
      <g transform={`rotate(${angle})`}>
        <polygon points={`-7,24 -2,${-r * 0.78} 2,${-r * 0.78} 7,24`} fill="#17191d" />
        <circle cx="0" cy="0" r={r * 0.1} fill="#2d323a" stroke="#b99240" strokeWidth="4" />
      </g>
      {/* Subtle curved glass reflection & frost corners */}
      <path d={`M${-r * 0.72},${-r * 0.45} Q0,${-r * 0.92} ${r * 0.65},${-r * 0.52}`} fill="none" stroke="#ffffff" strokeWidth="6" opacity="0.28" strokeLinecap="round" />
    </g>
  );
};

const DrainValveWheel: React.FC<{
  x: number; y: number; r?: number; chained?: boolean; condemned?: boolean; showTag?: boolean; shake?: number;
}> = ({ x, y, r = 165, chained = true, condemned = false, showTag = false, shake = 0 }) => (
  <g transform={`translate(${x + shake} ${y})`}>
    {/* Cast-iron valve hub & spokes */}
    <circle cx="0" cy="0" r={r} fill="none" stroke="url(#valveRed)" strokeWidth={r * 0.19} />
    <circle cx="0" cy="0" r={r} fill="none" stroke="#360e0c" strokeWidth="4" />
    {[0, 60, 120, 180, 240, 300].map((deg, i) => {
      const rad = (deg * Math.PI) / 180;
      return <line key={i} x1="0" y1="0" x2={Math.cos(rad) * r * 0.94} y2={Math.sin(rad) * r * 0.94} stroke="url(#valveRed)" strokeWidth={r * 0.13} strokeLinecap="round" />;
    })}
    {/* Center nut & stem */}
    <circle cx="0" cy="0" r={r * 0.25} fill="#5c1a16" stroke="#240908" strokeWidth="5" />
    <polygon points={`${-r * 0.13},${-r * 0.08} 0,${-r * 0.15} ${r * 0.13},${-r * 0.08} ${r * 0.13},${r * 0.08} 0,${r * 0.15} ${-r * 0.13},${r * 0.08}`} fill="#8f9aa6" stroke="#242c36" strokeWidth="3" />
    {/* Frost highlights across top rim */}
    <path d={`M${-r * 0.72},${-r * 0.68} Q0,${-r * 1.08} ${r * 0.72},${-r * 0.68}`} fill="none" stroke="#dce9f5" strokeWidth="8" opacity="0.62" strokeLinecap="round" />

    {/* Heavy galvanized security chain wrapping wheel to pipe */}
    {chained && (
      <g>
        <ellipse cx={r * 0.54} cy={r * 0.36} rx={r * 0.56} ry={r * 0.28} transform={`rotate(24 ${r * 0.54} ${r * 0.36})`} fill="none" stroke="#8e9dac" strokeWidth="14" strokeDasharray="18 8" />
        <ellipse cx={r * 0.5} cy={r * 0.44} rx={r * 0.52} ry={r * 0.25} transform={`rotate(24 ${r * 0.5} ${r * 0.44})`} fill="none" stroke="#5e6d7d" strokeWidth="10" strokeDasharray="14 8" />
      </g>
    )}

    {/* Steel condemnation lockout collar clamped across the spokes */}
    {condemned && (
      <g>
        <rect x={-r * 0.28} y={-r * 1.12} width={r * 0.56} height={r * 2.24} rx="12" fill="#2c3948" stroke="#0d131a" strokeWidth="7" opacity="0.96" />
        <rect x={-r * 0.18} y={-r * 0.96} width={r * 0.36} height={r * 1.92} rx="6" fill="#3f5166" stroke="#18222e" strokeWidth="4" />
        <circle cx="0" cy={-r * 0.78} r="10" fill="#8fa0b2" stroke="#141c26" strokeWidth="3" />
        <circle cx="0" cy={r * 0.78} r="10" fill="#8fa0b2" stroke="#141c26" strokeWidth="3" />
        {/* Fresh brass padlock securing collar hasp */}
        <g transform={`translate(${r * 0.44} ${r * 0.58}) rotate(-6)`}>
          <path d="M-20,-18 Q0,-56 20,-18" fill="none" stroke="#c7d3df" strokeWidth="11" />
          <rect x="-32" y="-18" width="64" height="62" rx="8" fill="url(#brassRim)" stroke="#473311" strokeWidth="5" />
          <circle cx="0" cy="10" r="6.5" fill="#2c1f09" />
          <rect x="-3.5" y="12" width="7" height="16" fill="#2c1f09" />
        </g>
      </g>
    )}

    {/* Stamped tin SERVICE TERMINATED municipal tag */}
    {showTag && (
      <g transform={`translate(${r * 1.18} ${r * 0.72}) rotate(-9)`}>
        <line x1={-r * 0.62} y1={-r * 0.22} x2="-92" y2="-16" stroke="#b9c6d4" strokeWidth="5" />
        <rect x="-112" y="-56" width="248" height="118" rx="8" fill="url(#tinTag)" stroke="#3e4b59" strokeWidth="5" />
        <circle cx="-90" cy="0" r="9" fill="#18202a" stroke="#586778" strokeWidth="3" />
        <rect x="-72" y="-44" width="194" height="94" fill="none" stroke="#8f2c26" strokeWidth="3.5" />
        <text x="25" y="-14" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fontWeight="bold" letterSpacing="1.5" fill="#8f2c26">SERVICE TERMINATED</text>
        <text x="25" y="14" textAnchor="middle" fontFamily="Georgia, serif" fontSize="17" fontWeight="bold" letterSpacing="1.5" fill="#242e3a">LINE CONDEMNED</text>
        <text x="25" y="38" textAnchor="middle" fontFamily="Georgia, serif" fontSize="13" letterSpacing="1.5" fill="#465260">DEC 29 — ZERO FLOW</text>
      </g>
    )}
  </g>
);

// ---------- Base Scene Wrapper ----------

const Base: React.FC<{ frame: number; dur: number; kind: string; dawn?: boolean; snow?: boolean; fogOp?: number; moonX?: number; children: React.ReactNode }> =
  ({ frame, dur, kind, dawn = false, snow = true, fogOp, moonX = 1560, children }) => {
    const cam = getCam(kind, frame, dur);
    return (
      <g>
        <Sky dawn={dawn} />
        {!dawn && <Moon x={moonX} y={165} r={54} />}
        <Layer cam={cam} depth={0.22}><PineBand seed={37} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={83} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- 10 Distinct Ep21 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cam = getCam("casewall", frame, dur);
  const cards = [
    { x: 360, y: 288, r: -3.2, label: "TOWER", kind: "tower" },
    { x: 760, y: 248, r: 2.4, label: "GAUGE", kind: "gauge" },
    { x: 1160, y: 294, r: -2.0, label: "ICICLES", kind: "icicles" },
    { x: 1560, y: 254, r: 3.0, label: "VALVE", kind: "valve" },
  ];
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#10151f" />
      <rect x="-260" y="-160" width="2440" height="1400" fill="#1c2735" opacity="0.55" />
      <Layer cam={cam} depth={1}>
        <text x="960" y="144" textAnchor="middle" fontFamily="Georgia, serif" fontSize="50" letterSpacing="6" fill="#e8e2d0">CASE FILE - THE EMPTY TANK</text>
        <line x1="340" y1="162" x2="1580" y2="162" stroke="#8a2f2b" strokeWidth="4" />
        {cards.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y + 56}) rotate(${c.r})`}>
            <rect x="-136" y="-118" width="272" height="302" fill="#e9e4d6" />
            <rect x="-118" y="-100" width="236" height="216" fill="#0d1c33" />
            <g clipPath="url(#polaroidClip)">
              {c.kind === "tower" && (
                <g transform="translate(0 106) scale(0.22)">
                  <WaterTower x={0} y={0} frame={frame} catwalkLantern shedLantern />
                </g>
              )}
              {c.kind === "gauge" && (
                <g transform="translate(0 4) scale(0.46)">
                  <PressureGauge x={0} y={0} r={160} psi={64} />
                </g>
              )}
              {c.kind === "icicles" && (
                <g transform="translate(0 10)">
                  <rect x="-118" y="-100" width="236" height="216" fill="#0c1b30" />
                  <circle cx="62" cy="-58" r="24" fill="#e6ebf2" opacity="0.88" />
                  <rect x="-118" y="34" width="236" height="16" fill="#253447" />
                  <UpwardIcicleRow x={-110} y={34} width={220} count={11} maxH={78} seed={44} />
                  <circle cx="-62" cy="-26" r="56" fill="url(#amberGlow)" opacity="0.65" />
                </g>
              )}
              {c.kind === "valve" && (
                <g transform="translate(-8 6) scale(0.48)">
                  <rect x="-42" y="-220" width="84" height="440" fill="url(#steelPipe)" />
                  <DrainValveWheel x={0} y={0} r={148} chained condemned={Boolean(closing)} />
                </g>
              )}
            </g>
            {/* Labels safely centered and well within the 272px polaroid card */}
            <text x="0" y="158" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" letterSpacing="3" fill="#33302a">{c.label}</text>
            <circle cx="0" cy="-118" r="13" fill="#b03a32" /><circle cx="-4" cy="-122" r="4" fill="#e8a49e" />
          </g>
        ))}
        {/* Connecting red investigation string */}
        <polyline points="360,226 760,186 1160,232 1560,192" fill="none" stroke="#b03a32" strokeWidth="4" opacity="0.88" />
        <polyline points="360,226 1160,232 1560,192" fill="none" stroke="#b03a32" strokeWidth="3" opacity="0.52" />

        {/* Walter Finch's three consistent winter water-tower rules */}
        <g transform="translate(590 744) rotate(-1.6)">
          <rect x="-404" y="-124" width="808" height="248" fill="url(#paper)" />
          <text x="0" y="-72" textAnchor="middle" fontFamily="Georgia, serif" fontSize="28" fill="#4a3b26">WATER TOWER RULES — W. FINCH</text>
          <text x="0" y="-16" textAnchor="middle" fontFamily="Georgia, serif" fontSize="24" fill="#5a4a33">1. Never climb past the third landing after midnight.</text>
          <text x="0" y="32" textAnchor="middle" fontFamily="Georgia, serif" fontSize="24" fill="#5a4a33">2. Never answer the knocking with a knock of your own.</text>
          <text x="0" y="80" textAnchor="middle" fontFamily="Georgia, serif" fontSize="24" fill="#5a4a33">3. Never open the drain valve while the gauge reads full.</text>
        </g>

        {/* Warning stamp */}
        <g transform={`translate(1410 744) rotate(${closing ? -5.5 : -4})`}>
          <rect x="-325" y="-62" width="650" height="124" fill="none" stroke="#b03a32" strokeWidth="7" opacity="0.92" />
          <text x="0" y="12" textAnchor="middle" fontFamily="Georgia, serif" fontSize={closing ? 28 : 34} letterSpacing="2" fill="#c94f46">
            {closing ? "LINE CONDEMNED - DO NOT OPEN" : "DO NOT OPEN THE VALVE"}
          </text>
        </g>

        {/* Closing stamped tin service-terminated tag pinned to board */}
        {closing && (
          <g transform="translate(1078 608) rotate(8) scale(0.58)">
            <rect x="-126" y="-56" width="252" height="112" rx="8" fill="url(#tinTag)" stroke="#3e4b59" strokeWidth="5" />
            <rect x="-108" y="-42" width="216" height="84" fill="none" stroke="#8f2c26" strokeWidth="3.5" />
            <text x="0" y="-6" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fontWeight="bold" fill="#8f2c26">SERVICE TERMINATED</text>
            <text x="0" y="24" textAnchor="middle" fontFamily="Georgia, serif" fontSize="16" fill="#26303c">DEC 29 — ZERO FLOW</text>
            <circle cx="0" cy="-56" r="14" fill="#b03a32" />
          </g>
        )}

        <Lantern x={144} y={890} s={0.92} frame={frame} />
        <Lantern x={1776} y={890} s={0.92} frame={frame} />
      </Layer>
      <Fog frame={frame} y={1000} op={0.24} speed={0.4} />
    </g>
  );
};

const RidgeScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="ridge" moonX={1520}>
    {/* Distant Harlan Ridge Water Tower rising above the upper pine crest */}
    <WaterTower x={1085} y={718} s={0.42} frame={frame} shedLantern catwalkLantern={false} />
    {/* Snowbound switchback access road curving up Harlan Ridge */}
    <polygon points="280,1080 820,695 1040,695 1480,1080" fill="#70849c" opacity="0.86" />
    <polygon points="410,1080 865,698 995,698 1340,1080" fill="#92a7be" opacity="0.82" />
    {/* Snow-buried pine ridge slopes flanking the access trail */}
    <path d="M-200,820 Q280,715 720,825 L720,1180 L-200,1180 Z" fill="#8da2b9" opacity="0.92" />
    <path d="M1220,835 Q1620,730 2120,825 L2120,1180 L1220,1180 Z" fill="#8499b0" opacity="0.92" />
    {/* Weathered wooden HARLAN RIDGE — WATER STATION municipal sign on left snowbank */}
    <g transform="translate(465 885) rotate(-3)">
      <rect x="-12" y="-210" width="24" height="240" fill="#2c2119" />
      <rect x="-164" y="-220" width="328" height="118" rx="6" fill="#d9d0bb" stroke="#3c2e22" strokeWidth="6" />
      <rect x="-150" y="-208" width="300" height="94" fill="none" stroke="#2f4156" strokeWidth="3.5" />
      <text x="0" y="-172" textAnchor="middle" fontFamily="Georgia, serif" fontSize="25" letterSpacing="3" fill="#243140" fontWeight="bold">HARLAN RIDGE</text>
      <text x="0" y="-138" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" letterSpacing="2" fill="#5e3a2b" fontWeight="bold">WATER STATION — CLOSED</text>
    </g>
    {/* Snow-drifted wooden utility pole & iced wire along right bank */}
    <g stroke="#1b2634" fill="#261e18">
      <rect x="1480" y="540" width="24" height="390" />
      <rect x="1416" y="576" width="152" height="14" />
      <path d="M1426,584 Q1240,636 1085,610" fill="none" stroke="#182230" strokeWidth="3.5" />
    </g>
  </Base>
);

const TowerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="tower" moonX={1590} fogOp={0.5}>
    {/* Shoveled ridge clearing under the four concrete piers */}
    <ellipse cx="960" cy="952" rx="540" ry="62" fill="#c7d6e7" opacity="0.82" />
    {/* Hero Harlan Ridge Water Tower full 90-foot silhouette + cedar frost-box shed */}
    <WaterTower x={960} y={945} s={0.96} frame={frame} shedLantern catwalkLantern={false} showShed />
    {/* Warm amber lantern pool spilling onto shoveled stoop */}
    <ellipse cx="835" cy="948" rx="220" ry="44" fill="url(#amberGlow)" opacity={0.34 * pulse(frame, 1.9)} />
  </Base>
);

const GaugeScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("gauge", frame, dur);
  const progress = clamp01(frame / Math.max(1, dur));
  // Needle quietly lifts off zero toward 44 PSI across the scene
  const psi = interpolate(progress, [0, 0.2, 1], [0, 8, 44], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <g>
      <Sky /><Moon x={1540} y={160} r={44} />
      <Layer cam={cam} depth={0.4}><PineBand seed={61} baseY={610} h={280} color="#0a1c14" /></Layer>
      <Snowfall frame={frame} n={75} op={0.52} />
      {/* Interior timber walls of the cedar frost-box pump shed */}
      <g>
        <path d="M0,0 L1920,0 L1920,1080 L0,1080 Z M1330,130 L1760,130 L1760,480 L1330,480 Z" fill="#1b1511" fillRule="evenodd" />
        {/* Horizontal cedar wall planks */}
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1="0" y1={i * 96} x2="1328" y2={i * 96} stroke="#110d0a" strokeWidth="5" />
        ))}
        {/* Frosted shed window frame on right */}
        <rect x="1330" y="130" width="430" height="350" fill="none" stroke="#30241b" strokeWidth="18" />
        <line x1="1545" y1="130" x2="1545" y2="480" stroke="#281d16" strokeWidth="14" />
        <line x1="1330" y1="305" x2="1760" y2="305" stroke="#281d16" strokeWidth="14" />
        <ellipse cx="1410" cy="450" rx="120" ry="42" fill="#d9e7f4" opacity="0.4" filter="url(#blur14)" />
      </g>
      <Layer cam={cam} depth={1}>
        {/* Heavy vertical frost-rimmed central cast-iron riser pipe */}
        <rect x="745" y="-120" width="220" height="1320" fill="url(#steelPipe)" stroke="#0d141d" strokeWidth="10" />
        <rect x="720" y="185" width="270" height="44" rx="6" fill="#2a3a4e" stroke="#0d141d" strokeWidth="6" />
        <rect x="720" y="760" width="270" height="44" rx="6" fill="#2a3a4e" stroke="#0d141d" strokeWidth="6" />
        {/* Frost rime streaks down riser pipe */}
        <path d="M770,228 L770,740 M932,235 L932,745" stroke="#c8dcf0" strokeWidth="6" opacity="0.28" strokeDasharray="45 24" />
        {/* Horizontal gauge tap pipe & hero brass PressureGauge */}
        <rect x="945" y="476" width="110" height="42" fill="url(#brassRim)" stroke="#3d2c11" strokeWidth="5" />
        <PressureGauge x={1015} y={475} r={220} psi={psi} />
        {/* Walter Finch's pinned oilskin rules card softly visible on timber wall */}
        <g transform="translate(460 350) rotate(-2.5)">
          <rect x="-185" y="-135" width="370" height="270" rx="5" fill="url(#paper)" stroke="#4c3d28" strokeWidth="5" />
          <circle cx="0" cy="-120" r="10" fill="#a8352e" />
          <text x="0" y="-76" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fontWeight="bold" fill="#3f311f">WINTER RULES</text>
          <line x1="-140" y1="-60" x2="140" y2="-60" stroke="#7d694b" strokeWidth="2.5" />
          <text x="0" y="-22" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fill="#4f402c">1. Never pass 3rd landing</text>
          <text x="0" y="24" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fill="#4f402c">2. Never answer the knocks</text>
          <text x="0" y="70" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fill="#4f402c">3. Never open full drain</text>
        </g>
        {/* Warm amber storm lantern illuminating the brass dial */}
        <Lantern x={275} y={760} s={1.24} frame={frame} />
      </Layer>
      <Fog frame={frame} y={1020} op={0.2} speed={0.32} />
    </g>
  );
};

const IciclesScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("icicles", frame, dur);
  const p = pulse(frame, 3.3);
  return (
    <g>
      <Sky /><Moon x={1520} y={185} r={62} />
      <Layer cam={cam} depth={0.22}><PineBand seed={41} baseY={960} h={290} color="#0b1a2b" op={0.92} /></Layer>
      <Layer cam={cam} depth={0.5}><PineBand seed={89} baseY={1020} h={330} color="#0a1c14" /></Layer>
      {/* Dramatic steep upward view looking past the 3rd landing toward the catwalk & upward icicles */}
      <Layer cam={cam} depth={1}>
        {/* Towering riveted underside of the water tank looming overhead */}
        <path d="M220,260 Q960,520 1700,260 L1700,-180 L220,-180 Z" fill="url(#steelTank)" stroke="#0a111a" strokeWidth="8" />
        <ellipse cx="960" cy="255" rx="740" ry="125" fill="#152130" stroke="#0c141f" strokeWidth="6" />
        {/* Riveted seam rings */}
        <path d="M280,140 Q960,265 1640,140" fill="none" stroke="#0c141e" strokeWidth="5" />
        <path d="M240,30 Q960,155 1680,30" fill="none" stroke="#0c141e" strokeWidth="5" />
        {/* Heavy sloped steel tower legs converging upward */}
        <line x1="210" y1="1160" x2="430" y2="335" stroke="#1c2a3c" strokeWidth="36" />
        <line x1="1710" y1="1160" x2="1490" y2="335" stroke="#1c2a3c" strokeWidth="36" />
        <rect x="910" y="345" width="100" height="820" fill="url(#steelPipe)" stroke="#0c131c" strokeWidth="7" />

        {/* High circular catwalk deck & iron safety rail */}
        <rect x="190" y="355" width="1540" height="28" rx="4" fill="#243347" stroke="#0c131c" strokeWidth="6" />
        <line x1="195" y1="275" x2="1725" y2="275" stroke="#3c526d" strokeWidth="9" />
        <line x1="195" y1="316" x2="1725" y2="316" stroke="#2c3e54" strokeWidth="6" />
        {Array.from({ length: 15 }, (_, i) => (
          <line key={i} x1={220 + i * 106} y1="275" x2={220 + i * 106} y2="355" stroke="#30445c" strokeWidth="7" />
        ))}

        {/* Hero eerie upward-growing crystal icicles jutting straight skyward off the catwalk rail */}
        <g filter="url(#blur14)" opacity="0.34">
          <ellipse cx="960" cy="220" rx="680" ry="70" fill="#b7daf7" />
        </g>
        <UpwardIcicleRow x={210} y={275} width={1500} count={34} maxH={148} seed={91} />

        {/* Unexplained warm amber lantern swaying gently on the high catwalk above the 3rd landing */}
        <g transform={`translate(1320 265) rotate(${Math.sin(frame * 0.045) * 4})`}>
          <circle cx="0" cy="0" r="240" fill="url(#amberGlow)" opacity={0.86 * p} />
          <Lantern x={0} y={0} s={0.78} frame={frame} />
        </g>

        {/* Steel climbing ladder & 3rd landing platform in foreground left */}
        <g transform="translate(495 360)">
          <line x1="-58" y1="0" x2="-92" y2="760" stroke="#2a3b50" strokeWidth="14" />
          <line x1="58" y1="0" x2="24" y2="760" stroke="#2a3b50" strokeWidth="14" />
          {Array.from({ length: 16 }, (_, i) => {
            const y = 32 + i * 46;
            const shift = -i * 2.1;
            return <line key={i} x1={-58 + shift} y1={y} x2={58 + shift} y2={y} stroke="#445c78" strokeWidth="8" />;
          })}
          {/* Third landing steel grate & stencil */}
          <rect x="-145" y="340" width="290" height="24" rx="4" fill="#233245" stroke="#0d141d" strokeWidth="5" />
          <rect x="-126" y="370" width="224" height="44" rx="4" fill="#1a2533" stroke="#536880" strokeWidth="3" />
          <text x="-14" y="400" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" letterSpacing="3" fill="#dce6f2">LANDING 3</text>
          {/* Smaller upward icicles beginning right above landing 3 */}
          <UpwardIcicleRow x={-136} y={340} width={272} count={9} maxH={58} seed={53} />
        </g>
      </Layer>
      <Fog frame={frame} y={840} op={0.46} speed={0.5} />
      <Layer cam={cam} depth={1.68}><ForegroundBranches frame={frame} seed={121} /></Layer>
      <Snowfall frame={frame} n={125} op={0.76} />
    </g>
  );
};

const LogbookScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("logbook", frame, dur);
  return (
    <g>
      <Sky /><Moon x={1510} y={150} r={46} />
      <Layer cam={cam} depth={0.42}><PineBand seed={61} baseY={605} h={285} color="#0a1c14" /></Layer>
      <SnowGround y={595} />
      {/* Dark cross-braced legs of the water tower visible outside the frosted shed window */}
      <Layer cam={cam} depth={0.8}>
        <WaterTower x={1090} y={655} s={0.58} frame={frame} catwalkLantern shedLantern={false} showShed={false} />
      </Layer>
      <Snowfall frame={frame} n={80} op={0.54} />
      {/* Interior cedar pump-shed wall & frosted window frame */}
      <g>
        <path d="M0,0 L1920,0 L1920,1080 L0,1080 Z M260,82 L1660,82 L1660,545 L260,545 Z" fill="#18120e" fillRule="evenodd" opacity="0.98" />
        <rect x="260" y="82" width="1400" height="22" fill="#2d2119" />
        <line x1="960" y1="82" x2="960" y2="545" stroke="#221913" strokeWidth="24" />
        <line x1="260" y1="312" x2="1660" y2="312" stroke="#221913" strokeWidth="20" />
        <g fill="#dfe8f2" opacity="0.46" filter="url(#blur14)">
          <ellipse cx="330" cy="148" rx="140" ry="68" /><ellipse cx="1590" cy="152" rx="150" ry="72" />
          <ellipse cx="340" cy="505" rx="170" ry="58" /><ellipse cx="1580" cy="505" rx="170" ry="58" />
        </g>
        {/* Wooden pump-house workbench */}
        <rect x="0" y="545" width="1920" height="535" fill="#2a1e16" />
        <rect x="0" y="545" width="1920" height="24" fill="#423023" />
        {/* Open leather Coldbrook Water Works logbook */}
        <g transform="translate(955 788) rotate(-1.1)">
          <rect x="-468" y="-192" width="936" height="374" rx="8" fill="#3a2318" stroke="#180e0a" strokeWidth="8" />
          <rect x="-444" y="-174" width="440" height="338" fill="url(#paper)" />
          <rect x="4" y="-174" width="440" height="338" fill="#dfd2b4" />
          <line x1="0" y1="-176" x2="0" y2="166" stroke="#634f35" strokeWidth="6" />
          {/* Left page: Walter Finch's winter zero-gallon log */}
          <text x="-224" y="-122" textAnchor="middle" fontFamily="Georgia, serif" fontSize="24" fill="#4a3b26" fontWeight="bold">COLDBROOK WATER LOG</text>
          <line x1="-396" y1="-102" x2="-52" y2="-102" stroke="#45566b" strokeWidth="3" />
          <text x="-224" y="-54" textAnchor="middle" fontFamily="Georgia, serif" fontSize="21" fill="#354457">DEC 28 — 0 GAL — LINE SHUT</text>
          <text x="-224" y="-6" textAnchor="middle" fontFamily="Georgia, serif" fontSize="21" fill="#354457">DEC 29 — 0 GAL — 60 PSI</text>
          <text x="-224" y="42" textAnchor="middle" fontFamily="Georgia, serif" fontSize="21" fill="#354457">VALVE CHAINED &amp; UNTOUCHED</text>
          <text x="-224" y="96" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fontStyle="italic" fill="#5e4b34">Windless night. Drain bone dry. — W.F.</text>
          {/* Right page: Martin Kowalski's 1974 faded red-ink margin warning */}
          <text x="224" y="-122" textAnchor="middle" fontFamily="Georgia, serif" fontSize="24" fill="#8a2f2b" fontWeight="bold">DEC 1974 — M. KOWALSKI</text>
          <line x1="52" y1="-102" x2="396" y2="-102" stroke="#8a2f2b" strokeWidth="3" />
          <text x="224" y="-50" textAnchor="middle" fontFamily="Georgia, serif" fontSize="21" fill="#4e402c">Dry freeze. Tank reads full head.</text>
          <text x="224" y="-2" textAnchor="middle" fontFamily="Georgia, serif" fontSize="21" fill="#4e402c">Cannot split the iron on its own.</text>
          <text x="224" y="46" textAnchor="middle" fontFamily="Georgia, serif" fontSize="21" fontStyle="italic" fill="#8a2f2b">Do not answer the counting knocks.</text>
          <text x="224" y="100" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fontStyle="italic" fontWeight="bold" fill="#8a2f2b">Never crack the drain wheel.</text>
        </g>
        {/* Brass padlock & utility pliers resting right of logbook */}
        <g transform="translate(1610 815) rotate(14)">
          <path d="M-42,-88 L26,48 M42,-88 L-26,48" stroke="#536375" strokeWidth="16" strokeLinecap="round" />
          <circle cx="0" cy="-22" r="16" fill="#2c3745" stroke="#0f151d" strokeWidth="4" />
        </g>
        <Lantern x={265} y={765} s={1.22} frame={frame} />
      </g>
      <Fog frame={frame} y={1030} op={0.18} speed={0.32} />
    </g>
  );
};

const KnockingScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  // Rhythmic slow counting pulse ripples (beats 1..7) radiating from inside the riveted tank & riser
  const beatCycle = (frame % 75) / 75;
  const ripple1R = 80 + beatCycle * 360;
  const ripple1Op = (1 - beatCycle) * 0.52;
  const ripple2Cycle = ((frame + 36) % 75) / 75;
  const ripple2R = 60 + ripple2Cycle * 280;
  const ripple2Op = (1 - ripple2Cycle) * 0.42;

  return (
    <Base frame={frame} dur={dur} kind="knocking" fogOp={0.56} moonX={1580}>
      {/* Hero riveted steel water tower with amber catwalk glow & upward icicles */}
      <WaterTower x={980} y={960} s={1.06} frame={frame} catwalkLantern shedLantern showUpwardIcicles />
      {/* Concentric pale acoustic vibration rings echoing from inside the empty tank belly & down the riser */}
      <g fill="none" stroke="#cfe5fa">
        <circle cx="980" cy="275" r={ripple1R} strokeWidth="5" opacity={ripple1Op} />
        <circle cx="980" cy="275" r={ripple2R} strokeWidth="3.5" opacity={ripple2Op} />
        {/* Knock traveling straight down the central riser column */}
        <ellipse cx="980" cy={560 + beatCycle * 260} rx={44 + beatCycle * 95} ry={16 + beatCycle * 28} strokeWidth="4" opacity={ripple1Op * 0.85} />
      </g>
      {/* Foreground wooden bench edge on left with heavy steel mechanic's wrench resting silent on folded wool rag */}
      <g transform="translate(310 925)">
        <rect x="-240" y="-28" width="480" height="190" rx="8" fill="#261b14" stroke="#110c09" strokeWidth="7" />
        {/* Folded dark-gray wool rag */}
        <rect x="-175" y="-12" width="350" height="96" rx="14" fill="#465260" stroke="#222a33" strokeWidth="5" />
        <line x1="-155" y1="32" x2="155" y2="32" stroke="#313b47" strokeWidth="4" />
        {/* Heavy steel pipe wrench resting motionless & silent (Rule 2 honored) */}
        <g transform="translate(0 28) rotate(-8)">
          <rect x="-130" y="-13" width="235" height="26" rx="6" fill="#6f7e8f" stroke="#1b232c" strokeWidth="4" />
          <path d="M92,-28 L138,-22 L138,24 L92,28 L108,8 L108,-8 Z" fill="#8998a8" stroke="#1b232c" strokeWidth="4" />
          <circle cx="-106" cy="0" r="6" fill="#232c36" />
        </g>
      </g>
    </Base>
  );
};

const CaretakerScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("caretaker", frame, dur);
  const p = pulse(frame, 4.1);
  const needleTremor = Math.sin(frame * 0.9) * 1.4;
  return (
    <g>
      <Sky /><Moon x={1540} y={145} r={44} />
      <Layer cam={cam} depth={0.42}><PineBand seed={63} baseY={615} h={285} color="#0a1c14" /></Layer>
      <SnowGround y={605} />
      {/* Unexplained bright amber catwalk lantern burning high outside in freezing mist */}
      <Layer cam={cam} depth={0.85}>
        <WaterTower x={1080} y={880} s={0.78} frame={frame} catwalkLantern shedLantern={false} showUpwardIcicles showShed={false} />
        <circle cx="1198" cy="438" r="190" fill="url(#amberGlow)" opacity={0.76 * p} />
      </Layer>
      <Snowfall frame={frame} n={95} op={0.62} />
      {/* Frosted interior pump-shed frame */}
      <g>
        <path d="M0,0 L1920,0 L1920,1080 L0,1080 Z M260,82 L1660,82 L1660,575 L260,575 Z" fill="#18120e" fillRule="evenodd" opacity="0.98" />
        <rect x="260" y="82" width="1400" height="24" fill="#2d2119" />
        <line x1="960" y1="82" x2="960" y2="575" stroke="#221913" strokeWidth="24" />
        <line x1="260" y1="328" x2="1660" y2="328" stroke="#221913" strokeWidth="20" />
        {/* Heavy creeping winter rime frost around interior window & door hinges */}
        <g fill="#dce9f6" opacity="0.56" filter="url(#blur14)">
          <ellipse cx="320" cy="140" rx="185" ry="90" /><ellipse cx="1600" cy="145" rx="195" ry="95" />
          <ellipse cx="330" cy="540" rx="210" ry="75" /><ellipse cx="1590" cy="540" rx="210" ry="75" />
        </g>
        {/* Pinned brass pressure gauge trembling at 70 PSI on left riser */}
        <rect x="295" y="450" width="90" height="580" fill="url(#steelPipe)" stroke="#0d141d" strokeWidth="6" />
        <PressureGauge x={450} y={485} r={118} psi={70} jitter={needleTremor} />

        {/* Pump-shed workbench foreground */}
        <rect x="0" y="575" width="1920" height="505" fill="#2a1e16" />
        <rect x="0" y="575" width="1920" height="24" fill="#423023" />

        {/* Heavy steel condemnation collar + brass padlock + stamped SERVICE TERMINATED tag readied on counter */}
        <g transform="translate(880 795)">
          {/* Heavy steel lockout collar */}
          <rect x="-255" y="-108" width="210" height="216" rx="16" fill="#2f3d4d" stroke="#0f151d" strokeWidth="7" />
          <rect x="-220" y="-76" width="140" height="152" rx="8" fill="#1c2530" stroke="#4f6378" strokeWidth="4" />
          <text x="-150" y="8" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" letterSpacing="2" fill="#cdd9e5">LOCKOUT</text>
          {/* Fresh brass padlock */}
          <g transform="translate(45 12) rotate(10)">
            <path d="M-24,-22 Q0,-68 24,-22" fill="none" stroke="#c7d3df" strokeWidth="13" />
            <rect x="-40" y="-22" width="80" height="76" rx="9" fill="url(#brassRim)" stroke="#473311" strokeWidth="5" />
            <circle cx="0" cy="12" r="8" fill="#2c1f09" />
            <rect x="-4" y="14" width="8" height="20" fill="#2c1f09" />
          </g>
          {/* Official tin SERVICE TERMINATED tag */}
          <g transform="translate(335 -8) rotate(-5)">
            <rect x="-155" y="-74" width="310" height="148" rx="9" fill="url(#tinTag)" stroke="#3e4b59" strokeWidth="6" />
            <circle cx="-126" cy="0" r="11" fill="#18202a" stroke="#586778" strokeWidth="3.5" />
            <rect x="-102" y="-58" width="242" height="116" fill="none" stroke="#8f2c26" strokeWidth="4" />
            <text x="19" y="-18" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fontWeight="bold" letterSpacing="1.5" fill="#8f2c26">SERVICE TERMINATED</text>
            <text x="19" y="16" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fontWeight="bold" letterSpacing="1.5" fill="#242e3a">LINE CONDEMNED</text>
            <text x="19" y="44" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" letterSpacing="1.5" fill="#465260">COLDBROOK WATER WORKS</text>
          </g>
        </g>

        {/* Open municipal logbook edge & warm lantern */}
        <g transform="translate(1590 830) rotate(6)">
          <rect x="-175" y="-115" width="350" height="230" rx="6" fill="#3a2318" stroke="#180e0a" strokeWidth="6" />
          <rect x="-158" y="-98" width="316" height="196" fill="url(#paper)" />
          <text x="0" y="-44" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fontWeight="bold" fill="#4a3b26">DEC 29 — ENTRY</text>
          <text x="0" y="6" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fill="#8a2f2b" fontWeight="bold">ZERO GALLONS</text>
          <text x="0" y="44" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fill="#3c3021">LINE CONDEMNED</text>
        </g>
        <Lantern x={205} y={810} s={1.16} frame={frame} />
      </g>
      <Fog frame={frame} y={1035} op={0.18} speed={0.32} />
    </g>
  );
};

const TownbelowScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("townbelow", frame, dur);
  const rnd = mulberry32(2109);
  const houses = Array.from({ length: 28 }, () => ({
    x: 420 + rnd() * 1240,
    y: 660 + rnd() * 160,
    w: 22 + rnd() * 26,
    h: 14 + rnd() * 16,
    lit: rnd() > 0.22,
    ph: rnd() * 6.28,
  }));
  return (
    <g>
      <Sky /><Moon x={1560} y={155} r={54} />
      {/* Far distant mountain ridge across the valley */}
      <Layer cam={cam} depth={0.18}>
        <polygon points="-240,680 340,460 880,585 1440,435 2140,645 2140,1120 -240,1120" fill="#0d1d33" />
        <PineBand seed={31} baseY={655} h={175} color="#091626" op={0.95} />
      </Layer>
      {/* Sleeping snowbound Coldbrook valley floor with tiny warm amber house lights */}
      <Layer cam={cam} depth={0.44}>
        <path d="M-240,665 Q960,595 2160,675 L2160,1160 L-240,1160 Z" fill="#2c3e54" />
        <ellipse cx="1040" cy="755" rx="760" ry="115" fill="#6b819b" opacity="0.34" />
        {/* Warm sleeping house windows of Coldbrook far below */}
        {houses.map((h, i) => {
          const glow = 0.65 + 0.28 * Math.sin(frame * 0.03 + h.ph);
          return (
            <g key={i} transform={`translate(${h.x} ${h.y})`}>
              <polygon points={`${-h.w * 0.56},0 0,${-h.h * 0.72} ${h.w * 0.56},0`} fill="#172333" />
              <rect x={-h.w * 0.48} y="0" width={h.w * 0.96} height={h.h} fill="#121c29" />
              {h.lit && (
                <g>
                  <circle cx="0" cy={h.h * 0.45} r={h.w * 0.9} fill="url(#amberGlow)" opacity={0.34 * glow} />
                  <rect x={-h.w * 0.28} y={h.h * 0.24} width={h.w * 0.2} height={h.h * 0.34} fill="#ffb84d" opacity={glow} />
                  <rect x={h.w * 0.08} y={h.h * 0.24} width={h.w * 0.2} height={h.h * 0.34} fill="#ffd585" opacity={glow * 0.9} />
                </g>
              )}
            </g>
          );
        })}
        {/* Soft valley mist band rolling above rooftops */}
        <ellipse cx="1020" cy="740" rx="820" ry="52" fill="#9eb5ce" opacity="0.24" filter="url(#blur28)" />
      </Layer>
      {/* Mid spruce flank of Harlan Ridge dropping down toward Coldbrook */}
      <Layer cam={cam} depth={0.68}>
        <PineBand seed={77} baseY={850} h={280} color="#091914" />
      </Layer>
      {/* Sharp foreground ridge snowbank + dark steel tower pier & cross-bracing anchoring the left */}
      <Layer cam={cam} depth={1}>
        <path d="M-220,860 Q380,820 820,995 L820,1180 L-220,1180 Z" fill="url(#snowg)" />
        {/* Massive steel tower pier & leg silhouette overlooking Coldbrook */}
        <polygon points="110,940 140,860 270,860 300,940" fill="#465466" stroke="#161f29" strokeWidth="6" />
        <line x1="205" y1="862" x2="365" y2="-140" stroke="#182433" strokeWidth="36" />
        <line x1="230" y1="620" x2="-120" y2="290" stroke="#1b2838" strokeWidth="16" />
        <line x1="265" y1="360" x2="-140" y2="690" stroke="#1b2838" strokeWidth="16" />
        <rect x="445" y="-140" width="84" height="1060" fill="url(#steelPipe)" stroke="#0d141d" strokeWidth="7" />
        <Lantern x={345} y={765} s={0.78} frame={frame} />
      </Layer>
      <Fog frame={frame} y={880} op={0.44} speed={0.48} />
      <Layer cam={cam} depth={1.68}><ForegroundBranches frame={frame} seed={143} /></Layer>
      <Snowfall frame={frame} n={120} op={0.74} />
    </g>
  );
};

const ValveScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const progress = clamp01(frame / Math.max(1, dur));
  // Gauge glides smoothly down from 68 PSI back to dead 0 PSI as condemnation seal holds
  const psi = interpolate(progress, [0, 0.25, 0.78, 1], [68, 62, 0, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shake = progress < 0.28 ? Math.sin(frame * 1.1) * 2.2 : 0;
  return (
    <Base frame={frame} dur={dur} kind="valve" dawn={progress > 0.62} snow={progress < 0.65} fogOp={0.28} moonX={1520}>
      {/* Distant silhouette of silent Harlan Ridge tower pier behind the foreground valve assembly */}
      <WaterTower x={1515} y={765} s={0.48} frame={frame} catwalkLantern={false} shedLantern={false} />
      {/* Sharp hero foreground cast-iron riser tee, dry drain spout, and chained condemned red drain valve wheel */}
      <g transform="translate(780 610)">
        {/* Vertical frost-rimmed cast-iron riser column */}
        <rect x="-155" y="-760" width="210" height="1320" fill="url(#steelPipe)" stroke="#0d141d" strokeWidth="10" />
        <rect x="-175" y="-230" width="250" height="44" rx="6" fill="#2a3a4e" stroke="#0d141d" strokeWidth="6" />
        <rect x="-175" y="190" width="250" height="44" rx="6" fill="#2a3a4e" stroke="#0d141d" strokeWidth="6" />

        {/* Horizontal bone-dry cast-iron drain spout protruding left with dry pine needles inside */}
        <rect x="-520" y="16" width="380" height="106" rx="8" fill="url(#steelPipe)" stroke="#0d141d" strokeWidth="8" />
        <ellipse cx="-520" cy="69" rx="28" ry="53" fill="#101720" stroke="#3c4f66" strokeWidth="7" />
        {/* Dry pine needles & dust resting inside the bone-dry drain lip */}
        <g stroke="#6b563c" strokeWidth="3.5" strokeLinecap="round">
          <line x1="-530" y1="108" x2="-498" y2="96" />
          <line x1="-524" y1="112" x2="-488" y2="105" />
          <line x1="-514" y1="104" x2="-484" y2="112" />
        </g>

        {/* Secondary pressure gauge dropping smoothly to zero above the spout */}
        <rect x="-320" y="-120" width="32" height="145" fill="url(#brassRim)" stroke="#3d2c11" strokeWidth="4" />
        <PressureGauge x={-304} y={-230} r={108} psi={psi} />

        {/* Hero red-painted cast-iron drain valve wheel locked immovable with steel condemnation collar + padlock + tin tag */}
        <DrainValveWheel x={15} y={10} r={185} chained condemned showTag shake={shake} />
      </g>
    </Base>
  );
};

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "ridge": return <RidgeScene frame={frame} dur={dur} />;
      case "tower": return <TowerScene frame={frame} dur={dur} />;
      case "gauge": return <GaugeScene frame={frame} dur={dur} />;
      case "icicles": return <IciclesScene frame={frame} dur={dur} />;
      case "logbook": return <LogbookScene frame={frame} dur={dur} />;
      case "knocking": return <KnockingScene frame={frame} dur={dur} />;
      case "caretaker": return <CaretakerScene frame={frame} dur={dur} />;
      case "townbelow": return <TownbelowScene frame={frame} dur={dur} />;
      case "valve": return <ValveScene frame={frame} dur={dur} />;
      default: return <RidgeScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-watertower.webp")} style={{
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
