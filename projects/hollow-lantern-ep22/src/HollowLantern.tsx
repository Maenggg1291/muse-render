import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Sequence, Img, staticFile } from "remotion";
import { SCENES, CAPTIONS, TOTAL_FRAMES } from "./data";

// Hollow Lantern Ep22 — The Drive-In on Route 9 That Screens Films for Cars That Never Park.
// Night File 2.5D layered parallax fog/forest + abandoned snowbound Silverpine Drive-In cinema.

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
const flicker = (f: number, s: number) => 0.86 + 0.08 * Math.sin(f * 0.42 + s) + 0.06 * Math.sin(f * 1.17 + s * 1.7);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

type Cam = { x: number; y: number; z: number };
const CAMS: Record<string, [number, number, number, number, number, number]> = {
  casewall: [-18, 16, 6, -6, 1.0, 1.045],
  highway: [28, -26, -8, 10, 1.01, 1.09],
  drivein: [-22, 24, 12, -12, 1.01, 1.1],
  projector: [20, -22, -10, 8, 1.01, 1.09],
  screen: [-16, 18, 14, -14, 1.02, 1.11],
  ticketbooth: [16, -16, -8, 10, 1.01, 1.08],
  speakers: [-24, 22, 10, -10, 1.02, 1.1],
  projectionist: [18, -18, -10, 8, 1.01, 1.08],
  carfield: [-28, 26, -8, 12, 1.01, 1.09],
  reelcan: [18, -16, 10, -10, 1.0, 1.09],
};
const getCam = (kind: string, frame: number, dur: number): Cam => {
  const c = CAMS[kind] || CAMS.highway;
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
    <radialGradient id="screenHalo" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e5f0fc" stopOpacity="0.72" /><stop offset="48%" stopColor="#9ab9d9" stopOpacity="0.28" /><stop offset="100%" stopColor="#6c8fb5" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="beamCone" x1="0" y1="0" x2="1" y2="0.18">
      <stop offset="0%" stopColor="#ffdf9e" stopOpacity="0.88" /><stop offset="35%" stopColor="#dceaf7" stopOpacity="0.46" /><stop offset="100%" stopColor="#b9d0e8" stopOpacity="0.04" />
    </linearGradient>
    <linearGradient id="beamConeLeft" x1="1" y1="0" x2="0" y2="0.15">
      <stop offset="0%" stopColor="#ffdf9e" stopOpacity="0.86" /><stop offset="38%" stopColor="#dceaf7" stopOpacity="0.44" /><stop offset="100%" stopColor="#b9d0e8" stopOpacity="0.03" />
    </linearGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0.52" /><stop offset="100%" stopColor="#e8ecf2" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="blockWall" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1a2433" /><stop offset="42%" stopColor="#2f3d50" /><stop offset="100%" stopColor="#151e2b" />
    </linearGradient>
    <linearGradient id="aluminumCan" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#dce4ec" /><stop offset="45%" stopColor="#9aa9b8" /><stop offset="78%" stopColor="#6d7c8c" /><stop offset="100%" stopColor="#495663" />
    </linearGradient>
    <linearGradient id="rustSteel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#26201c" /><stop offset="45%" stopColor="#4a3c32" /><stop offset="100%" stopColor="#1e1916" />
    </linearGradient>
    <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e8cb7f" /><stop offset="48%" stopColor="#b0873b" /><stop offset="100%" stopColor="#5c4217" />
    </linearGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e9dfc8" /><stop offset="100%" stopColor="#cbbd9c" />
    </linearGradient>
    <linearGradient id="yellowTag" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f3dc8a" /><stop offset="55%" stopColor="#e0bf5c" /><stop offset="100%" stopColor="#b89535" />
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

const Stars: React.FC<{ seed?: number; n?: number; op?: number }> = ({ seed = 22, n = 140, op = 0.84 }) => {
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
    const rnd = mulberry32(52);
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

const ForegroundBranches: React.FC<{ frame: number; seed?: number }> = ({ frame, seed = 112 }) => {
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
  const rnd = mulberry32(202622);
  const flakes = Array.from({ length: n }, () => ({ x: rnd() * 2200 - 140, y: rnd() * 1200, r: 1.5 + rnd() * 3.6, ph: rnd() * 6.28, v: 0.6 + rnd() * 0.85 }));
  return <g opacity={op}>{flakes.map((f, i) => {
    const y = ((f.y + frame * speed * f.v) % 1240) - 80;
    const x = f.x + Math.sin(frame * 0.015 + f.ph) * 14;
    return <circle key={i} cx={x} cy={y} r={f.r} fill="#eef3fa" opacity={0.4 + (i % 5) * 0.11} />;
  })}</g>;
};

// ---------- Ep22 Silverpine Drive-In Components ----------

const DriveInScreen: React.FC<{
  x: number; y: number; s?: number; frame: number; filmOn?: boolean; finalReel?: boolean;
}> = ({ x, y, s = 1, frame, filmOn = false, finalReel = false }) => {
  const fl = flicker(frame, 1.4);
  // Slatted vertical boards — missing gaps at indices 3, 4, 11, 12, 13, 19
  const missing = new Set([3, 4, 11, 12, 13, 19]);
  const totalPlanks = 24;
  const screenW = 680;
  const screenH = 360;
  const plankW = screenW / totalPlanks;

  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Massive timber A-frame support legs & diagonal bracing */}
      {[-290, -145, 0, 145, 290].map((lx, i) => (
        <g key={i} stroke="#141d29">
          <rect x={lx - 13} y="-175" width="26" height="190" fill="#1e2938" strokeWidth="4" />
          <line x1={lx} y1="-535" x2={lx + (lx < 0 ? -36 : 36)} y2="12" stroke="#182230" strokeWidth="10" />
        </g>
      ))}
      <line x1="-300" y1="-82" x2="300" y2="-82" stroke="#1a2433" strokeWidth="12" />
      <line x1="-290" y1="-150" x2="290" y2="-150" stroke="#1e2938" strokeWidth="14" />

      {/* Ambient screen illumination halo when the phantom film is running */}
      {filmOn && (
        <ellipse cx="0" cy="-355" rx="520" ry="300" fill="url(#screenHalo)" opacity={0.58 * fl} />
      )}

      {/* Outer heavy structural steel/timber screen box frame */}
      <rect x={-screenW / 2 - 16} y={-535 - 16} width={screenW + 32} height={screenH + 32} fill="#16202e" stroke="#0c121b" strokeWidth="7" />
      {/* Exposed dark truss grid visible behind torn missing boards */}
      <rect x={-screenW / 2} y={-535} width={screenW} height={screenH} fill="#0a1322" />
      {[-475, -415, -355, -295, -235].map((gy, i) => (
        <line key={i} x1={-screenW / 2} y1={gy} x2={screenW / 2} y2={gy} stroke="#182436" strokeWidth="5" />
      ))}
      {[-240, -120, 0, 120, 240].map((gx, i) => (
        <line key={i} x1={gx} y1={-535} x2={gx} y2={-175} stroke="#182436" strokeWidth="5" />
      ))}

      {/* Vertical weathered white screen planks (with jagged torn gaps) */}
      {Array.from({ length: totalPlanks }, (_, i) => {
        const px = -screenW / 2 + i * plankW;
        if (missing.has(i)) {
          // Jagged broken board stubs at top & bottom of torn gap
          const topStub = 24 + ((i * 19) % 48);
          const botStub = 26 + ((i * 23) % 52);
          return (
            <g key={i}>
              <polygon points={`${px},-535 ${px + plankW - 1},-535 ${px + plankW - 1},${-535 + topStub} ${px + plankW * 0.45},${-535 + topStub + 14} ${px},${-535 + topStub - 6}`}
                fill={filmOn ? "#bacbde" : "#627387"} stroke="#1d2938" strokeWidth="1.5" />
              <polygon points={`${px},${-175 - botStub} ${px + plankW * 0.55},${-175 - botStub - 12} ${px + plankW - 1},${-175 - botStub + 6} ${px + plankW - 1},-175 ${px},-175`}
                fill={filmOn ? "#b2c4d8" : "#5b6c80"} stroke="#1d2938" strokeWidth="1.5" />
            </g>
          );
        }
        return (
          <rect key={i} x={px} y={-535} width={plankW - 1.2} height={screenH}
            fill={filmOn ? "#c8d7e6" : "#6d7e92"} stroke="#243242" strokeWidth="1.4" opacity={filmOn ? 0.96 : 0.86} />
        );
      })}

      {/* Ghostly monochrome film image glowing across BOTH solid boards AND the torn fog gaps */}
      {filmOn && (
        <g opacity={0.86 * fl}>
          {/* Seamless fog-caught projection glow spanning the entire screen area */}
          <rect x={-screenW / 2} y={-535} width={screenW} height={screenH} fill="#d7e4f2" opacity="0.22" />
          {finalReel ? (
            /* Final reel: eerie POV shot from the booth showing the snowy lot and Owen's glowing amber ticket booth */
            <g>
              <rect x={-screenW / 2 + 10} y={-525} width={screenW - 20} height={screenH - 20} fill="#1a2430" opacity="0.58" />
              {/* Snowy ramps receding */}
              <polygon points="-320,-185 -110,-330 110,-330 320,-185" fill="#b7c6d6" opacity="0.55" />
              {/* Dark pine treeline inside monochrome film */}
              <polygon points="-330,-320 -250,-445 -180,-330 -90,-430 0,-325 110,-440 200,-335 330,-420 330,-315 -330,-315" fill="#0d1520" opacity="0.72" />
              {/* Tiny wooden ticket booth in center-right of final reel with pulsing amber window */}
              <g transform={`translate(75 -310) scale(${1 + Math.sin(frame * 0.02) * 0.08})`}>
                <rect x="-42" y="-44" width="84" height="82" fill="#232c38" stroke="#0d131c" strokeWidth="3" />
                <polygon points="-52,-44 0,-70 52,-44" fill="#171f29" />
                <rect x="-24" y="-28" width="48" height="32" fill="#ffb84d" opacity={0.9 * fl} />
                <circle cx="0" cy="-12" r="64" fill="url(#amberGlow)" opacity={0.55 * fl} />
              </g>
            </g>
          ) : (
            /* Unnamed monochrome winter highway movie: dark snowy road, oncoming pale headlights, shadowy sedans */
            <g>
              <rect x={-screenW / 2 + 10} y={-525} width={screenW - 20} height={screenH - 20} fill="#212d3b" opacity="0.52" />
              <polygon points="-280,-185 -55,-365 55,-365 280,-185" fill="#cbd8e6" opacity="0.5" />
              {/* Silhouette sedans parked along highway edge inside the film */}
              <path d="M-245,-255 L-220,-290 L-130,-290 L-105,-255 L-95,-225 L-255,-225 Z" fill="#111822" opacity="0.78" />
              <path d="M105,-250 L130,-285 L220,-285 L245,-250 L255,-220 L95,-220 Z" fill="#111822" opacity="0.78" />
              {/* Oncoming ghostly pale headlights sweeping forward */}
              <circle cx={-34 + Math.sin(frame * 0.025) * 14} cy="-330" r="16" fill="#ffffff" opacity="0.92" />
              <circle cx={34 + Math.sin(frame * 0.025) * 14} cy="-330" r="16" fill="#ffffff" opacity="0.92" />
              <ellipse cx={Math.sin(frame * 0.025) * 14} cy="-326" rx="135" ry="48" fill="#e8f2fc" opacity="0.32" filter="url(#blur14)" />
            </g>
          )}
          {/* Vertical 35mm film scratches flickering across the picture */}
          <line x1={-180 + ((frame * 37) % 360)} y1="-530" x2={-180 + ((frame * 37) % 360)} y2="-180" stroke="#ffffff" strokeWidth="1.5" opacity="0.28" />
          <line x1={80 - ((frame * 23) % 260)} y1="-530" x2={80 - ((frame * 23) % 260)} y2="-180" stroke="#0d1520" strokeWidth="1.5" opacity="0.25" />
        </g>
      )}

      {/* Snow drift cresting along the top header of the giant screen */}
      <path d={`M${-screenW / 2 - 14},-551 Q0,-574 ${screenW / 2 + 14},-551 L${screenW / 2 + 14},-544 L${-screenW / 2 - 14},-544 Z`} fill="#dce7f3" opacity="0.92" />
    </g>
  );
};

const SpeakerPost: React.FC<{
  x: number; y: number; s?: number; frame: number; active?: boolean; tremble?: boolean; tilt?: number;
}> = ({ x, y, s = 1, frame, active = false, tremble = false, tilt = 0 }) => {
  const shiver = tremble ? Math.sin(frame * 0.65) * 2.4 : 0;
  const wave = (frame % 64) / 64;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${tilt})`}>
      {/* Snow mound at post base */}
      <ellipse cx="0" cy="4" rx="28" ry="11" fill="#c7d6e6" opacity="0.88" />
      {/* Galvanized rusted iron standpipe */}
      <rect x="-7" y="-172" width="14" height="176" fill="url(#rustSteel)" stroke="#120f0d" strokeWidth="3" />
      {/* Junction box cap */}
      <rect x="-24" y="-186" width="48" height="22" rx="4" fill="#3a332d" stroke="#14110f" strokeWidth="3" />
      {/* Left cast-aluminum drive-in window speaker */}
      <g transform={`translate(-34 -154) rotate(${-8 + shiver})`}>
        <path d="M12,-14 Q20,-26 24,-10" fill="none" stroke="#181b20" strokeWidth="3.5" />
        <path d="M-20,-26 L12,-22 L16,24 L-18,28 Q-28,2 -20,-26 Z" fill="#6f7d8c" stroke="#19212a" strokeWidth="3.5" />
        {/* Speaker grille louvers */}
        {[-12, -4, 4, 12].map((gy, i) => (
          <line key={i} x1="-14" y1={gy} x2="8" y2={gy} stroke="#232c36" strokeWidth="2.8" />
        ))}
        {/* Hanging coiled speaker cord */}
        <path d="M4,24 Q18,52 16,12" fill="none" stroke="#151920" strokeWidth="3.2" />
      </g>
      {/* Right cast-aluminum drive-in window speaker */}
      <g transform={`translate(34 -154) rotate(${8 - shiver * 0.5})`}>
        <path d="M-12,-14 Q-20,-26 -24,-10" fill="none" stroke="#181b20" strokeWidth="3.5" />
        <path d="M20,-26 L-12,-22 L-16,24 L18,28 Q28,2 20,-26 Z" fill="#778696" stroke="#19212a" strokeWidth="3.5" />
        {[-12, -4, 4, 12].map((gy, i) => (
          <line key={i} x1="-8" y1={gy} x2="14" y2={gy} stroke="#232c36" strokeWidth="2.8" />
        ))}
        <path d="M-4,24 Q-18,52 -16,12" fill="none" stroke="#151920" strokeWidth="3.2" />
      </g>
      {/* Pale static/dialogue crackle waves radiating from active speakers */}
      {active && (
        <g fill="none" stroke="#d5e8fc">
          <circle cx="-38" cy="-154" r={16 + wave * 56} strokeWidth="3" opacity={(1 - wave) * 0.65} />
          <circle cx="38" cy="-154" r={12 + ((wave + 0.5) % 1) * 52} strokeWidth="2.6" opacity={(1 - ((wave + 0.5) % 1)) * 0.55} />
        </g>
      )}
    </g>
  );
};

const ProjectionHouse: React.FC<{
  x: number; y: number; s?: number; frame: number; beamOn?: boolean; beamDir?: "right" | "left";
}> = ({ x, y, s = 1, frame, beamOn = true, beamDir = "right" }) => {
  const fl = flicker(frame, 2.7);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* Flat-roofed cinderblock projection booth body */}
      <rect x="-175" y="-245" width="350" height="245" fill="url(#blockWall)" stroke="#0d141d" strokeWidth="7" />
      {/* Cinderblock horizontal & staggered mortar courses */}
      {[-210, -175, -140, -105, -70, -35].map((by, i) => (
        <g key={i} stroke="#141d29" strokeWidth="2.2" opacity="0.72">
          <line x1="-175" y1={by} x2="175" y2={by} />
          {Array.from({ length: 7 }, (_, j) => (
            <line key={j} x1={-150 + j * 50 + (i % 2) * 22} y1={by} x2={-150 + j * 50 + (i % 2) * 22} y2={by + 35} />
          ))}
        </g>
      ))}
      {/* Flat overhang roof with heavy winter snow cap */}
      <rect x="-195" y="-264" width="390" height="22" rx="3" fill="#182230" stroke="#0b111a" strokeWidth="5" />
      <path d="M-192,-264 Q0,-292 192,-264 Z" fill="#dce7f3" opacity="0.94" />

      {/* Heavy steel door with rusted chain & frozen iron padlock */}
      <rect x="-132" y="-170" width="94" height="170" fill="#222d3b" stroke="#0d131b" strokeWidth="5" />
      <rect x="-120" y="-154" width="70" height="58" fill="#18212d" stroke="#314154" strokeWidth="3" />
      {/* Rusted security chain & padlock across door hasp */}
      <path d="M-136,-86 Q-85,-72 -32,-86" fill="none" stroke="#6c5848" strokeWidth="8" strokeDasharray="10 5" />
      <g transform="translate(-44 -82)">
        <path d="M-9,-10 Q0,-26 9,-10" fill="none" stroke="#9caab8" strokeWidth="5" />
        <rect x="-14" y="-10" width="28" height="28" rx="4" fill="#5e4b3c" stroke="#221912" strokeWidth="3" />
      </g>

      {/* Snapped external power conduit pipe on left side wall */}
      <path d="M-175,-190 L-204,-190 L-204,-112" fill="none" stroke="#425163" strokeWidth="9" />
      <path d="M-204,-112 L-214,-90 M-202,-112 L-194,-88" fill="none" stroke="#687a6b" strokeWidth="3" />

      {/* Upper horizontal projection glass shutter slot */}
      <rect x="18" y="-212" width="118" height="34" rx="3" fill={beamOn ? "#fff1ca" : "#0b121c"} stroke="#0e1620" strokeWidth="5" />
      {beamOn && (
        <g>
          <circle cx="77" cy="-195" r="95" fill="url(#amberGlow)" opacity={0.78 * fl} />
          {/* Luminous volumetric projector beam cone slicing through the freezing fog */}
          {beamDir === "right" ? (
            <polygon points="118,-208 1180,-490 1180,145 118,-182" fill="url(#beamCone)" opacity={0.78 * fl} />
          ) : (
            <polygon points="36,-208 -1080,-480 -1080,145 36,-182" fill="url(#beamConeLeft)" opacity={0.78 * fl} />
          )}
        </g>
      )}
    </g>
  );
};

const TicketBooth: React.FC<{
  x: number; y: number; s?: number; frame: number; lit?: boolean;
}> = ({ x, y, s = 1, frame, lit = true }) => {
  const p = pulse(frame, 3.1);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {lit && <circle cx="0" cy="-115" r="220" fill="url(#amberGlow)" opacity={0.48 * p} />}
      {/* Clapboard timber booth body */}
      <rect x="-86" y="-210" width="172" height="210" fill="#2d221a" stroke="#120d09" strokeWidth="6" />
      {[-180, -150, -120, -90, -60, -30].map((ly, i) => (
        <line key={i} x1="-86" y1={ly} x2="86" y2={ly} stroke="#1a130e" strokeWidth="3" />
      ))}
      {/* Ticket counter shelf */}
      <rect x="-98" y="-92" width="196" height="16" rx="3" fill="#423125" stroke="#140e0a" strokeWidth="4" />
      {/* Frosted ticket window */}
      <rect x="-64" y="-190" width="128" height="94" fill={lit ? "#ffb84d" : "#152336"} opacity={lit ? 0.8 * p : 0.9} stroke="#1a130e" strokeWidth="5" />
      <line x1="0" y1="-190" x2="0" y2="-96" stroke="#221912" strokeWidth="4" />
      <line x1="-64" y1="-142" x2="64" y2="-142" stroke="#221912" strokeWidth="4" />
      {/* Small circular speaking grille in glass */}
      <circle cx="0" cy="-118" r="14" fill="none" stroke="#2a1f16" strokeWidth="3.5" />
      {/* Pitched shingled roof with heavy snow drift */}
      <polygon points="-112,-208 0,-266 112,-208" fill="#1e2733" stroke="#0d121a" strokeWidth="5" />
      <polygon points="-112,-208 0,-266 112,-208 86,-208 0,-250 -86,-208" fill="#dce7f3" opacity="0.95" />
      {/* Faded TICKETS header plank */}
      <rect x="-62" y="-234" width="124" height="24" rx="2" fill="#d9ceb6" stroke="#2c2119" strokeWidth="3" />
      <text x="0" y="-217" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" fontWeight="bold" letterSpacing="3" fill="#32251a">TICKETS</text>
      {lit && <Lantern x={-96} y={-115} s={0.44} frame={frame} />}
    </g>
  );
};

const ReelCanister: React.FC<{
  x: number; y: number; r?: number; showTag?: boolean; signed?: boolean;
}> = ({ x, y, r = 138, showTag = true, signed = false }) => (
  <g transform={`translate(${x} ${y})`}>
    {/* Outer octagonal/round dented 35mm aluminum shipping canister */}
    <circle cx="0" cy="0" r={r + 12} fill="#445261" stroke="#141c24" strokeWidth="6" />
    <circle cx="0" cy="0" r={r} fill="url(#aluminumCan)" stroke="#232e3a" strokeWidth="5" />
    {/* Stamped concentric stiffening ribs on lid */}
    <circle cx="0" cy="0" r={r * 0.82} fill="none" stroke="#536273" strokeWidth="4" />
    <circle cx="0" cy="0" r={r * 0.62} fill="none" stroke="#c8d4e0" strokeWidth="3" opacity="0.7" />
    <circle cx="0" cy="0" r={r * 0.24} fill="#7e8d9c" stroke="#2d3845" strokeWidth="4" />
    {/* Stamped canister lettering */}
    <text x="0" y={-r * 0.42} textAnchor="middle" fontFamily="Georgia, serif" fontSize={r * 0.14} fontWeight="bold" letterSpacing="2" fill="#242e38">SILVERPINE</text>
    <text x="0" y={r * 0.46} textAnchor="middle" fontFamily="Georgia, serif" fontSize={r * 0.17} fontWeight="bold" letterSpacing="3" fill="#8f2c26">REEL 4</text>
    <text x="0" y={r * 0.66} textAnchor="middle" fontFamily="Georgia, serif" fontSize={r * 0.1} letterSpacing="2" fill="#2f3a47">35MM — EMPTY</text>
    {/* Metal clasp & wire loop */}
    <rect x={r - 6} y="-18" width="24" height="36" rx="4" fill="#637282" stroke="#18202a" strokeWidth="4" />

    {/* Yellow film-exchange courier return tag wired to clasp */}
    {showTag && (
      <g transform={`translate(${r * 1.48} ${r * 0.42}) rotate(-8)`}>
        <line x1={-r * 0.46} y1={-r * 0.36} x2="-112" y2="-16" stroke="#c2cedb" strokeWidth="5" />
        <rect x="-126" y="-66" width="276" height="132" rx="8" fill="url(#yellowTag)" stroke="#614d1c" strokeWidth="5" />
        <circle cx="-102" cy="0" r="10" fill="#261e12" stroke="#7d6424" strokeWidth="3.5" />
        <rect x="-82" y="-52" width="218" height="104" fill="none" stroke="#8f2c26" strokeWidth="3.5" />
        <text x="27" y="-20" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fontWeight="bold" letterSpacing="1.5" fill="#8f2c26">
          {signed ? "SHOW CANCELLED" : "FILM EXCHANGE"}
        </text>
        <text x="27" y="10" textAnchor="middle" fontFamily="Georgia, serif" fontSize="17" fontWeight="bold" letterSpacing="1.5" fill="#2a2216">
          {signed ? "DEC 30 — ZERO CARS" : "RETURN REEL 4"}
        </text>
        <text x="27" y="38" textAnchor="middle" fontFamily="Georgia, serif" fontSize="13" letterSpacing="1.5" fill="#4f4024">
          {signed ? "ROUTE 9 COURIER BOX" : "UNSCREENED — SIGN TO CLOSE"}
        </text>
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
        <Layer cam={cam} depth={0.22}><PineBand seed={38} baseY={640} h={290} color={dawn ? "#344457" : "#0b1a2b"} op={0.95} /></Layer>
        <Layer cam={cam} depth={0.52}><PineBand seed={84} baseY={720} h={350} color={dawn ? "#253445" : "#0a1c14"} /></Layer>
        <SnowGround y={670} dawn={dawn} />
        <Layer cam={cam} depth={1}>{children}</Layer>
        <Fog frame={frame} y={810} op={fogOp !== undefined ? fogOp : (dawn ? 0.3 : 0.48)} speed={0.55} tint={dawn ? "#ced9e4" : "#b9c9dc"} />
        <Layer cam={cam} depth={1.7}><ForegroundBranches frame={frame} /></Layer>
        {snow && <Snowfall frame={frame} n={135} op={0.78} speed={1.9} />}
      </g>
    );
  };

// ---------- 10 Distinct Ep22 Scene Visuals (11 slots: casewall opens and closes) ----------

const Casewall: React.FC<{ frame: number; dur: number; closing?: boolean }> = ({ frame, dur, closing }) => {
  const cam = getCam("casewall", frame, dur);
  const cards = [
    { x: 360, y: 288, r: -3.2, label: "SCREEN", kind: "screen" },
    { x: 760, y: 248, r: 2.4, label: "PROJECTOR", kind: "projector" },
    { x: 1160, y: 294, r: -2.0, label: "SPEAKERS", kind: "speakers" },
    { x: 1560, y: 254, r: 3.0, label: "TICKET", kind: "ticket" },
  ];
  return (
    <g>
      <rect x="-260" y="-160" width="2440" height="1400" fill="#10151f" />
      <rect x="-260" y="-160" width="2440" height="1400" fill="#1c2735" opacity="0.55" />
      <Layer cam={cam} depth={1}>
        <text x="960" y="144" textAnchor="middle" fontFamily="Georgia, serif" fontSize="50" letterSpacing="6" fill="#e8e2d0">CASE FILE - THE LAST REEL</text>
        <line x1="340" y1="162" x2="1580" y2="162" stroke="#8a2f2b" strokeWidth="4" />
        {cards.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y + 56}) rotate(${c.r})`}>
            <rect x="-136" y="-118" width="272" height="302" fill="#e9e4d6" />
            <rect x="-118" y="-100" width="236" height="216" fill="#0d1c33" />
            <g clipPath="url(#polaroidClip)">
              {c.kind === "screen" && (
                <g transform="translate(0 112) scale(0.28)">
                  <DriveInScreen x={0} y={0} frame={frame} filmOn={!closing} />
                </g>
              )}
              {c.kind === "projector" && (
                <g transform="translate(-26 78) scale(0.36)">
                  <ProjectionHouse x={0} y={0} frame={frame} beamOn={!closing} beamDir="right" />
                </g>
              )}
              {c.kind === "speakers" && (
                <g transform="translate(0 94)">
                  <rect x="-118" y="-42" width="236" height="90" fill="#6f849d" />
                  <SpeakerPost x={-52} y={10} s={0.58} frame={frame} active={!closing} tilt={-3} />
                  <SpeakerPost x={48} y={24} s={0.72} frame={frame} active={!closing} tremble={!closing} tilt={2} />
                </g>
              )}
              {c.kind === "ticket" && (
                <g transform="translate(8 96) scale(0.62)">
                  <TicketBooth x={0} y={0} frame={frame} lit />
                </g>
              )}
            </g>
            {/* Labels safely centered and well inside the 272px polaroid card */}
            <text x="0" y="158" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" letterSpacing="2" fill="#33302a">{c.label}</text>
            <circle cx="0" cy="-118" r="13" fill="#b03a32" /><circle cx="-4" cy="-122" r="4" fill="#e8a49e" />
          </g>
        ))}
        {/* Connecting red investigation string */}
        <polyline points="360,226 760,186 1160,232 1560,192" fill="none" stroke="#b03a32" strokeWidth="4" opacity="0.88" />
        <polyline points="360,226 1160,232 1560,192" fill="none" stroke="#b03a32" strokeWidth="3" opacity="0.52" />

        {/* Milton Greer's three consistent drive-in rules */}
        <g transform="translate(590 744) rotate(-1.6)">
          <rect x="-414" y="-124" width="828" height="248" fill="url(#paper)" />
          <text x="0" y="-72" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" fill="#4a3b26">DRIVE-IN RULES — M. GREER</text>
          <text x="0" y="-16" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#5a4a33">1. Never park or step in the front row once the beam turns on.</text>
          <text x="0" y="32" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#5a4a33">2. Never lift a speaker off its post when voices start.</text>
          <text x="0" y="80" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#5a4a33">3. Never watch the final reel through to its end.</text>
        </g>

        {/* Warning stamp */}
        <g transform={`translate(1415 744) rotate(${closing ? -5.5 : -4})`}>
          <rect x="-325" y="-62" width="650" height="124" fill="none" stroke="#b03a32" strokeWidth="7" opacity="0.92" />
          <text x="0" y="12" textAnchor="middle" fontFamily="Georgia, serif" fontSize={closing ? 27 : 29} letterSpacing="1.8" fill="#c94f46">
            {closing ? "SHOW CANCELLED - REEL RETURNED" : "DO NOT WATCH THE FINAL REEL"}
          </text>
        </g>

        {/* Closing yellow film-exchange return tag pinned to board */}
        {closing && (
          <g transform="translate(1082 608) rotate(7) scale(0.58)">
            <rect x="-132" y="-58" width="264" height="116" rx="8" fill="url(#yellowTag)" stroke="#614d1c" strokeWidth="5" />
            <rect x="-114" y="-44" width="228" height="88" fill="none" stroke="#8f2c26" strokeWidth="3.5" />
            <text x="0" y="-8" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fontWeight="bold" fill="#8f2c26">SHOW CANCELLED</text>
            <text x="0" y="24" textAnchor="middle" fontFamily="Georgia, serif" fontSize="16" fill="#2a2216">DEC 30 — ZERO CARS</text>
            <circle cx="0" cy="-58" r="14" fill="#b03a32" />
          </g>
        )}

        <Lantern x={144} y={890} s={0.92} frame={frame} />
        <Lantern x={1776} y={890} s={0.92} frame={frame} />
      </Layer>
      <Fog frame={frame} y={1000} op={0.24} speed={0.4} />
    </g>
  );
};

const HighwayScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="highway" moonX={1520}>
    {/* Distant silhouette of the giant torn Silverpine screen rising behind the pine ridge */}
    <DriveInScreen x={1115} y={718} s={0.34} frame={frame} filmOn={false} />
    {/* Snowbound Route 9 two-lane pine highway curving toward the horizon */}
    <polygon points="210,1080 810,695 1030,695 1540,1080" fill="#6b7f96" opacity="0.88" />
    <polygon points="360,1080 860,698 985,698 1390,1080" fill="#8ea3ba" opacity="0.82" />
    {/* Faint snow-covered highway center dashed line */}
    <line x1="922" y1="712" x2="880" y2="1080" stroke="#c8d6e4" strokeWidth="6" strokeDasharray="36 28" opacity="0.55" />
    {/* Snowbanks framing Route 9 */}
    <path d="M-200,825 Q260,720 680,835 L680,1180 L-200,1180 Z" fill="#8da2b9" opacity="0.92" />
    <path d="M1240,835 Q1620,730 2120,825 L2120,1180 L1240,1180 Z" fill="#8499b0" opacity="0.92" />
    {/* Tilted weathered Silverpine Drive-In marquee sign buried in left snowbank */}
    <g transform="translate(460 892) rotate(-5)">
      <rect x="-124" y="-235" width="18" height="260" fill="#2c221b" />
      <rect x="106" y="-235" width="18" height="260" fill="#2c221b" />
      <rect x="-185" y="-250" width="370" height="145" rx="8" fill="#d7ceb8" stroke="#3c2f24" strokeWidth="7" />
      <rect x="-168" y="-234" width="336" height="113" fill="none" stroke="#6f332c" strokeWidth="3.5" />
      <text x="0" y="-194" textAnchor="middle" fontFamily="Georgia, serif" fontSize="27" letterSpacing="3" fill="#273240" fontWeight="bold">SILVERPINE</text>
      <text x="0" y="-160" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" letterSpacing="4" fill="#6b342d" fontWeight="bold">DRIVE-IN — RTE 9</text>
      {/* Missing & crooked black marquee letters */}
      <text x="-84" y="-128" fontFamily="Georgia, serif" fontSize="20" fill="#1e242b" transform="rotate(-8 -84 -128)">C L</text>
      <text x="26" y="-126" fontFamily="Georgia, serif" fontSize="20" fill="#1e242b" transform="rotate(11 26 -126)">E D</text>
      <path d="M-182,-250 Q0,-272 182,-250 Z" fill="#dce7f3" opacity="0.94" />
    </g>
    {/* Dead wooden utility pole on right bank with three severed copper cables hanging lifeless */}
    <g transform="translate(1485 920)">
      <rect x="-14" y="-420" width="28" height="440" fill="#2a211a" stroke="#130f0c" strokeWidth="4" />
      <rect x="-92" y="-384" width="184" height="16" fill="#32271f" stroke="#130f0c" strokeWidth="3" />
      {[-66, 0, 66].map((ix, i) => (
        <g key={i}>
          <rect x={ix - 6} y="-398" width="12" height="16" rx="3" fill="#6f8799" />
          {/* Severed hanging dead power wire */}
          <path d={`M${ix},-392 Q${ix - 18 + i * 8},-315 ${ix - 10 + i * 12},-230`} fill="none" stroke="#1a222b" strokeWidth="4" />
          <circle cx={ix - 10 + i * 12} cy="-230" r="4" fill="#6d9c86" />
        </g>
      ))}
    </g>
  </Base>
);

const DriveinScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="drivein" moonX={1590} fogOp={0.5}>
    {/* Wide snowbound clearing of the Silverpine Drive-In */}
    <ellipse cx="960" cy="885" rx="820" ry="118" fill="#b9cade" opacity="0.65" />
    {/* Towering torn wooden screen at north center */}
    <DriveInScreen x={960} y={765} s={0.96} frame={frame} filmOn={false} />
    {/* Padlocked cinderblock projection house mid-left */}
    <ProjectionHouse x={410} y={845} s={0.56} frame={frame} beamOn={false} />
    {/* Receding rows of crooked drive-in speaker posts poking from drifts */}
    {[
      { x: 640, y: 810, s: 0.42, t: -2 },
      { x: 820, y: 812, s: 0.42, t: 3 },
      { x: 1090, y: 814, s: 0.42, t: -3 },
      { x: 1270, y: 812, s: 0.42, t: 2 },
      { x: 540, y: 905, s: 0.62, t: 4 },
      { x: 785, y: 912, s: 0.64, t: -2 },
      { x: 1060, y: 910, s: 0.64, t: 3 },
      { x: 1315, y: 906, s: 0.62, t: -4 },
    ].map((sp, i) => (
      <SpeakerPost key={i} x={sp.x} y={sp.y} s={sp.s} frame={frame} tilt={sp.t} />
    ))}
    {/* Weathered wooden ticket booth on right with warm amber lantern */}
    <TicketBooth x={1565} y={915} s={0.86} frame={frame} lit />
    <ellipse cx="1490" cy="918" rx="195" ry="40" fill="url(#amberGlow)" opacity={0.35 * pulse(frame, 2.2)} />
  </Base>
);

const ProjectorScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const fl = flicker(frame, 1.9);
  const rnd = mulberry32(2204);
  const motes = Array.from({ length: 42 }, () => ({
    x: 680 + rnd() * 1160,
    y: 260 + rnd() * 440,
    r: 1.5 + rnd() * 3.2,
    ph: rnd() * 6.28,
  }));
  return (
    <Base frame={frame} dur={dur} kind="projector" moonX={1580} fogOp={0.54}>
      {/* Snow clearing & distant dark speaker posts */}
      <SpeakerPost x={1220} y={845} s={0.54} frame={frame} tilt={-3} />
      <SpeakerPost x={1480} y={870} s={0.62} frame={frame} tilt={2} />
      {/* Hero padlocked cinderblock projection house firing bright pale-amber beam cone into the night fog */}
      <ProjectionHouse x={545} y={925} s={1.42} frame={frame} beamOn beamDir="right" />
      {/* Swirling snow motes catching the bright volumetric projector beam */}
      <g opacity={0.82 * fl}>
        {motes.map((m, i) => (
          <circle key={i} cx={m.x + Math.sin(frame * 0.03 + m.ph) * 18} cy={m.y + Math.cos(frame * 0.025 + m.ph) * 12} r={m.r} fill="#fff3d1" opacity={0.45 + (i % 4) * 0.14} />
        ))}
      </g>
      {/* Subtle amber lantern pool from narrator standing off-left */}
      <Lantern x={205} y={860} s={0.84} frame={frame} />
    </Base>
  );
};

const ScreenScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const fl = flicker(frame, 3.2);
  return (
    <Base frame={frame} dur={dur} kind="screen" moonX={1580} fogOp={0.52}>
      {/* Wide radiant screen glow across the snowy lot */}
      <ellipse cx="960" cy="835" rx="740" ry="125" fill="url(#screenHalo)" opacity={0.42 * fl} />
      {/* Hero giant torn Silverpine screen alive with the unnamed monochrome winter film */}
      <DriveInScreen x={960} y={865} s={1.42} frame={frame} filmOn finalReel={false} />
      {/* Foreground silhouettes of empty snowbound speaker posts facing the glowing screen */}
      <SpeakerPost x={360} y={965} s={0.78} frame={frame} tilt={-3} />
      <SpeakerPost x={720} y={978} s={0.82} frame={frame} tilt={2} />
      <SpeakerPost x={1210} y={975} s={0.82} frame={frame} tilt={-2} />
      <SpeakerPost x={1565} y={965} s={0.78} frame={frame} tilt={3} />
    </Base>
  );
};

const TicketboothScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("ticketbooth", frame, dur);
  return (
    <g>
      <Sky /><Moon x={1510} y={150} r={46} />
      <Layer cam={cam} depth={0.42}><PineBand seed={62} baseY={605} h={285} color="#0a1c14" /></Layer>
      <SnowGround y={595} />
      {/* Distant glowing drive-in screen & beam visible outside the frosted ticket booth window */}
      <Layer cam={cam} depth={0.82}>
        <DriveInScreen x={1080} y={640} s={0.62} frame={frame} filmOn finalReel={false} />
        <SpeakerPost x={660} y={645} s={0.44} frame={frame} />
      </Layer>
      <Snowfall frame={frame} n={80} op={0.54} />
      {/* Interior clapboard wooden ticket booth frame */}
      <g>
        <path d="M0,0 L1920,0 L1920,1080 L0,1080 Z M260,82 L1660,82 L1660,555 L260,555 Z" fill="#1b140f" fillRule="evenodd" opacity="0.98" />
        <rect x="260" y="82" width="1400" height="24" fill="#2f231a" />
        <line x1="960" y1="82" x2="960" y2="555" stroke="#231a13" strokeWidth="22" />
        <line x1="260" y1="318" x2="1660" y2="318" stroke="#231a13" strokeWidth="18" />
        {/* Frosted glass corners */}
        <g fill="#dfe8f2" opacity="0.48" filter="url(#blur14)">
          <ellipse cx="330" cy="148" rx="145" ry="68" /><ellipse cx="1590" cy="152" rx="155" ry="72" />
          <ellipse cx="340" cy="515" rx="175" ry="60" /><ellipse cx="1580" cy="515" rx="175" ry="60" />
        </g>
        {/* Wooden ticket booth counter */}
        <rect x="0" y="555" width="1920" height="525" fill="#2b1f17" />
        <rect x="0" y="555" width="1920" height="24" fill="#443124" />

        {/* Milton Greer's yellowed handwritten three-rules index card pinned prominently beside window */}
        <g transform="translate(885 785) rotate(-1.6)">
          <rect x="-392" y="-168" width="784" height="336" rx="6" fill="url(#paper)" stroke="#4c3d28" strokeWidth="6" />
          <circle cx="0" cy="-152" r="12" fill="#a8352e" />
          <text x="0" y="-102" textAnchor="middle" fontFamily="Georgia, serif" fontSize="28" fontWeight="bold" fill="#3f311f">SILVERPINE RULES — MILTON GREER</text>
          <line x1="-320" y1="-84" x2="320" y2="-84" stroke="#7d694b" strokeWidth="3" />
          <text x="0" y="-34" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fill="#2e3f52">1. Never park or step in the front row once the beam turns on.</text>
          <text x="0" y="16" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fill="#2e3f52">2. Never lift a speaker off its post when voices start.</text>
          <text x="0" y="66" textAnchor="middle" fontFamily="Georgia, serif" fontSize="23" fill="#2e3f52">3. Never watch the final reel to its end.</text>
          {/* Red ink stamp at bottom */}
          <rect x="-208" y="96" width="416" height="44" fill="none" stroke="#992e28" strokeWidth="3.5" />
          <text x="0" y="125" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fontWeight="bold" letterSpacing="2" fill="#992e28">KEEP YOUR EYES ON THE SNOW</text>
        </g>

        {/* Bolted antique brass ticket dispenser on right of counter */}
        <g transform="translate(1540 770)">
          <rect x="-94" y="-82" width="188" height="164" rx="10" fill="url(#brassMetal)" stroke="#3e2c10" strokeWidth="6" />
          <rect x="-64" y="-52" width="128" height="24" rx="4" fill="#261c0c" />
          <rect x="-54" y="-48" width="108" height="34" fill="#d8685a" stroke="#471d18" strokeWidth="3" />
          <text x="0" y="-25" textAnchor="middle" fontFamily="Georgia, serif" fontSize="14" fontWeight="bold" fill="#fff2dc">ADMIT ONE</text>
          <circle cx="0" cy="36" r="22" fill="#5e4418" stroke="#241908" strokeWidth="4" />
        </g>

        <Lantern x={275} y={765} s={1.24} frame={frame} />
      </g>
      <Fog frame={frame} y={1030} op={0.18} speed={0.32} />
    </g>
  );
};

const SpeakersScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => (
  <Base frame={frame} dur={dur} kind="speakers" fogOp={0.56} moonX={1580}>
    {/* Distant glowing torn screen beyond the snowbound speaker rows */}
    <DriveInScreen x={1180} y={705} s={0.56} frame={frame} filmOn finalReel={false} />
    {/* Receding snowbound rows of drive-in speaker posts crackling with dialogue */}
    <SpeakerPost x={1320} y={775} s={0.52} frame={frame} active tilt={-3} />
    <SpeakerPost x={985} y={795} s={0.64} frame={frame} active tilt={2} />
    <SpeakerPost x={665} y={830} s={0.78} frame={frame} active tilt={-2} />
    <SpeakerPost x={1425} y={865} s={0.94} frame={frame} active tilt={3} />
    <SpeakerPost x={410} y={915} s={1.16} frame={frame} active tilt={-4} />
    {/* Hero foreground aluminum speaker post shivering on its iron cradle — untouched (Rule 2) */}
    <SpeakerPost x={965} y={1020} s={1.88} frame={frame} active tremble tilt={-1.5} />
    {/* Subtle warm lantern light spilling from ticket booth edge on left */}
    <ellipse cx="140" cy="910" rx="260" ry="90" fill="url(#amberGlow)" opacity={0.32 * pulse(frame, 1.8)} />
  </Base>
);

const ProjectionistScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const cam = getCam("projectionist", frame, dur);
  return (
    <g>
      <Sky /><Moon x={1540} y={145} r={44} />
      <Layer cam={cam} depth={0.42}><PineBand seed={64} baseY={615} h={285} color="#0a1c14" /></Layer>
      <SnowGround y={605} />
      {/* Projector beam slicing across the dark lot outside the frosted ticket booth glass */}
      <Layer cam={cam} depth={0.85}>
        <ProjectionHouse x={540} y={640} s={0.62} frame={frame} beamOn beamDir="right" />
        <DriveInScreen x={1360} y={645} s={0.48} frame={frame} filmOn finalReel={false} />
      </Layer>
      <Snowfall frame={frame} n={90} op={0.58} />
      {/* Interior booth frame */}
      <g>
        <path d="M0,0 L1920,0 L1920,1080 L0,1080 Z M260,82 L1660,82 L1660,555 L260,555 Z" fill="#18120e" fillRule="evenodd" opacity="0.98" />
        <rect x="260" y="82" width="1400" height="24" fill="#2d2119" />
        <line x1="960" y1="82" x2="960" y2="555" stroke="#221913" strokeWidth="22" />
        <line x1="260" y1="318" x2="1660" y2="318" stroke="#221913" strokeWidth="18" />
        <g fill="#dce9f6" opacity="0.52" filter="url(#blur14)">
          <ellipse cx="320" cy="140" rx="185" ry="88" /><ellipse cx="1600" cy="145" rx="195" ry="90" />
          <ellipse cx="330" cy="525" rx="205" ry="70" /><ellipse cx="1590" cy="525" rx="205" ry="70" />
        </g>
        {/* Ticket booth desk foreground */}
        <rect x="0" y="555" width="1920" height="525" fill="#2a1e16" />
        <rect x="0" y="555" width="1920" height="24" fill="#423023" />

        {/* Open cloth-bound Silverpine Projection Logbook */}
        <g transform="translate(820 792) rotate(-1.2)">
          <rect x="-440" y="-186" width="880" height="362" rx="8" fill="#3a2318" stroke="#180e0a" strokeWidth="8" />
          <rect x="-418" y="-168" width="414" height="326" fill="url(#paper)" />
          <rect x="4" y="-168" width="414" height="326" fill="#dfd2b4" />
          <line x1="0" y1="-170" x2="0" y2="160" stroke="#634f35" strokeWidth="6" />
          {/* Left page: Dec 30, 1987 final show log */}
          <text x="-211" y="-118" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#4a3b26" fontWeight="bold">SILVERPINE PROJECTION LOG</text>
          <line x1="-374" y1="-98" x2="-48" y2="-98" stroke="#45566b" strokeWidth="3" />
          <text x="-211" y="-50" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fill="#354457">DEC 30, 1987 — FINAL SHOW</text>
          <text x="-211" y="-4" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fill="#354457">WHITEOUT ON ROUTE 9</text>
          <text x="-211" y="42" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fill="#354457">COURIER NEVER REACHED GATE</text>
          <text x="-211" y="96" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fontStyle="italic" fill="#5e4b34">Previous operator lost in Row 1. — M.G.</text>
          {/* Right page: Milton Greer's red-ink margin survival note */}
          <text x="211" y="-118" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill="#8a2f2b" fontWeight="bold">WATCHMAN NOTE — M. GREER</text>
          <line x1="48" y1="-98" x2="374" y2="-98" stroke="#8a2f2b" strokeWidth="3" />
          <text x="211" y="-48" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fill="#4e402c">Lot holds no malice. Unclosed run.</text>
          <text x="211" y="-2" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fill="#4e402c">Searching empty rows for a viewer.</text>
          <text x="211" y="44" textAnchor="middle" fontFamily="Georgia, serif" fontSize="20" fontStyle="italic" fill="#8a2f2b">Cannot finish a returned print.</text>
          <text x="211" y="98" textAnchor="middle" fontFamily="Georgia, serif" fontSize="21" fontStyle="italic" fontWeight="bold" fill="#8a2f2b">Sign out Reel 4 to close the lot.</text>
        </g>

        {/* Dented empty aluminum 35mm Reel Four canister resting beside ledger */}
        <ReelCanister x={1485} y={790} r={116} showTag signed={false} />
        <Lantern x={205} y={800} s={1.18} frame={frame} />
      </g>
      <Fog frame={frame} y={1035} op={0.18} speed={0.32} />
    </g>
  );
};

const CarfieldScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const progress = clamp01(frame / Math.max(1, dur));
  // Fresh parallel tire tracks silently press forward across empty snow rows toward Row 1
  const row3Reveal = clamp01(progress * 2.4);
  const row2Reveal = clamp01((progress - 0.24) * 2.2);
  const row1Reveal = clamp01((progress - 0.48) * 2.1);

  return (
    <Base frame={frame} dur={dur} kind="carfield" fogOp={0.48} moonX={1540}>
      {/* Giant torn screen glowing in the background with the eerie FINAL REEL showing Owen's booth */}
      <DriveInScreen x={960} y={718} s={0.92} frame={frame} filmOn finalReel />
      {/* Wide untouched snow field across parking ramps — ZERO cars parked */}
      <polygon points="-240,1080 340,700 1580,700 2160,1080" fill="#b4c6d9" opacity="0.82" />

      {/* Subtle curved snow parking ramp ridges */}
      <path d="M180,785 Q960,745 1740,785" fill="none" stroke="#859bb3" strokeWidth="6" opacity="0.55" />
      <path d="M60,880 Q960,830 1860,880" fill="none" stroke="#7d93ab" strokeWidth="8" opacity="0.58" />
      <path d="M-80,985 Q960,928 2000,985" fill="none" stroke="#748aa3" strokeWidth="10" opacity="0.6" />

      {/* Fresh parallel invisible-car tire tracks carving into Row 3, Row 2, and Row 1 */}
      <g fill="none" stroke="#475b72" strokeLinecap="round">
        {/* Row 3 tracks curving neatly beside left-mid speaker post */}
        <path d="M210,1065 Q410,975 590,905" strokeWidth="14" strokeDasharray="520" strokeDashoffset={520 * (1 - row3Reveal)} opacity="0.72" />
        <path d="M275,1072 Q465,986 638,914" strokeWidth="14" strokeDasharray="520" strokeDashoffset={520 * (1 - row3Reveal)} opacity="0.72" />
        {/* Row 2 tracks rolling silently to center-right speaker post */}
        <path d="M1610,1065 Q1410,955 1235,845" strokeWidth="12" strokeDasharray="560" strokeDashoffset={560 * (1 - row2Reveal)} opacity="0.76" />
        <path d="M1672,1072 Q1465,965 1280,852" strokeWidth="12" strokeDasharray="560" strokeDashoffset={560 * (1 - row2Reveal)} opacity="0.76" />
        {/* Row 1 front-row deep parallel tracks halting dead center beneath the glowing screen */}
        <path d="M840,1075 Q880,910 912,768" strokeWidth="13" strokeDasharray="460" strokeDashoffset={460 * (1 - row1Reveal)} opacity="0.82" />
        <path d="M955,1075 Q985,910 1002,768" strokeWidth="13" strokeDasharray="460" strokeDashoffset={460 * (1 - row1Reveal)} opacity="0.82" />
      </g>

      {/* Rows of empty snowbound speaker posts flanking the fresh tracks */}
      <SpeakerPost x={665} y={778} s={0.44} frame={frame} active={progress < 0.72} />
      <SpeakerPost x={1255} y={778} s={0.44} frame={frame} active={progress < 0.72} />
      <SpeakerPost x={560} y={892} s={0.62} frame={frame} active={progress < 0.72} />
      <SpeakerPost x={1355} y={890} s={0.62} frame={frame} active={progress < 0.72} />
      <SpeakerPost x={365} y={995} s={0.82} frame={frame} active={progress < 0.72} />
      <SpeakerPost x={1565} y={995} s={0.82} frame={frame} active={progress < 0.72} />

      {/* Amber lantern glow at far right edge marking Owen's ticket booth */}
      <Lantern x={1765} y={870} s={0.78} frame={frame} />
    </Base>
  );
};

const ReelcanScene: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const progress = clamp01(frame / Math.max(1, dur));
  const beamActive = progress < 0.26;
  const dawnActive = progress > 0.58;
  return (
    <Base frame={frame} dur={dur} kind="reelcan" dawn={dawnActive} snow={!dawnActive} fogOp={0.3} moonX={1520}>
      {/* Distant Silverpine screen & projection house going dark as Reel Four is returned */}
      <DriveInScreen x={1445} y={735} s={0.54} frame={frame} filmOn={beamActive} finalReel />
      <ProjectionHouse x={1095} y={755} s={0.34} frame={frame} beamOn={beamActive} beamDir="right" />

      {/* Weathered wooden LOT CLOSED — NO SHOW TONIGHT gate bar swung across Route 9 exit lane */}
      <g transform="translate(1210 855)">
        <rect x="-260" y="-12" width="540" height="24" rx="4" fill="#d9ceb6" stroke="#2c2219" strokeWidth="5" />
        <rect x="-215" y="-56" width="380" height="58" rx="4" fill="#2c2119" stroke="#140e0a" strokeWidth="5" />
        <text x="-25" y="-19" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fontWeight="bold" letterSpacing="2.5" fill="#e9dfc8">NO SHOW TONIGHT</text>
      </g>

      {/* Hero foreground Route 9 roadside iron FILM EXCHANGE courier drop box bolted to gatepost */}
      <g transform="translate(650 670)">
        {/* Heavy snow-capped wooden highway gatepost */}
        <rect x="-245" y="-210" width="76" height="620" fill="#2d2219" stroke="#120d09" strokeWidth="6" />
        <path d="M-248,-210 Q-207,-236 -166,-210 Z" fill="#dce7f3" opacity="0.94" />

        {/* Rusted galvanized iron Film Exchange courier box */}
        <rect x="-178" y="-135" width="440" height="350" rx="12" fill="url(#rustSteel)" stroke="#14100d" strokeWidth="8" />
        <rect x="-152" y="-108" width="388" height="296" rx="6" fill="#242d38" stroke="#10151c" strokeWidth="5" />
        {/* Open-front courier shelf header */}
        <rect x="-188" y="-172" width="460" height="46" rx="6" fill="#3a3029" stroke="#140f0c" strokeWidth="6" />
        <text x="42" y="-141" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fontWeight="bold" letterSpacing="3" fill="#e2d7be">FILM EXCHANGE — RTE 9</text>

        {/* Hero dented 35mm aluminum Reel Four canister placed inside with signed yellow return tag */}
        <ReelCanister x={22} y={42} r={126} showTag signed />
      </g>
    </Base>
  );
};

const SceneVisual: React.FC<{ kind: string; frame: number; dur: number; index: number }> = ({ kind, frame, dur, index }) => {
  const render = () => {
    switch (kind) {
      case "casewall": return <Casewall frame={frame} dur={dur} closing={index > 0} />;
      case "highway": return <HighwayScene frame={frame} dur={dur} />;
      case "drivein": return <DriveinScene frame={frame} dur={dur} />;
      case "projector": return <ProjectorScene frame={frame} dur={dur} />;
      case "screen": return <ScreenScene frame={frame} dur={dur} />;
      case "ticketbooth": return <TicketboothScene frame={frame} dur={dur} />;
      case "speakers": return <SpeakersScene frame={frame} dur={dur} />;
      case "projectionist": return <ProjectionistScene frame={frame} dur={dur} />;
      case "carfield": return <CarfieldScene frame={frame} dur={dur} />;
      case "reelcan": return <ReelcanScene frame={frame} dur={dur} />;
      default: return <HighwayScene frame={frame} dur={dur} />;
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
          <Img src={staticFile("simulasi-drivein.webp")} style={{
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
