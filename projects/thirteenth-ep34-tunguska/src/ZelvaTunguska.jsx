import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_tunguska';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep34 THE SKY EXPLODED — Tunguska 1908 (87.0s, 2610 frames @30fps)
// Night File 2.5D parallax edition: deep blue-green Siberian taiga dawn, cream/gold/amber accents,
// amber-white fireball glow & smoke trail, clean pine silhouettes (trunk + layered triangle branches),
// fallen trees as angled trunks pointing one direction, standing stripped bare trunks at epicenter,
// Evenki camp with reindeer silhouettes, expanding shockwave rings & European seismograph card,
// Kulik 1927 public-domain archive photo & butterfly-shaped fallen-tree diagram,
// deep layered parallax in every beat (0.15x / 0.45x / 1.0x / 1.72x / 1.95x),
// slow sin motion only (zero flicker), overlapping crossfades (never a black frame),
// respectful tone (no bodies, no alien/supernatural imagery).
// Beats (frames):
//   1 Hook (0.0 - 8.7s):                0 - 260
//   2 The Morning (8.2 - 25.3s):      245 - 760
//   3 The Blast (24.8 - 41.0s):       745 - 1230
//   4 Kulik 1927 (40.5 - 64.3s):     1215 - 1930
//   5 Archive Notes (63.8 - 80.0s):  1915 - 2400
//   6 End Card (79.5 - 87.0s):       2385 - 2610

const RED = '#e11d2e';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
const AMBER = '#ffad3b';
const TEAL = '#4d9bb5';
const MONO = 'Courier New, monospace';

const DEPTH = {
  FAR: 0.15,
  MID: 0.45,
  MAIN_BACK: 0.84,
  MAIN: 1.0,
  MAIN_FRONT: 1.16,
  FG: 1.72,
  FG_FOG: 1.95,
};

const smoothGlide = (t) => 0.58 * t + 0.42 * (t * t * (3 - 2 * t));

const makeCam = (frame, f0, f1, x0, x1, y0 = 0, y1 = 0, z0 = 0, z1 = 0) => {
  const raw = interpolate(frame, [f0, f1], [0, 1], clamp);
  const t = smoothGlide(raw);
  return {
    x: x0 + (x1 - x0) * t,
    y: y0 + (y1 - y0) * t,
    zoom: z0 + (z1 - z0) * t,
  };
};

const ParallaxLayer = ({cam, depth = 1, ox = 360, oy = 640, opacity = 1, children}) => {
  const tx = -(cam.x || 0) * depth;
  const ty = -(cam.y || 0) * depth;
  const s = 1 + (cam.zoom || 0) * depth;
  return (
    <g
      transform={`translate(${ox + tx},${oy + ty}) scale(${s}) translate(${-ox},${-oy})`}
      opacity={opacity}
    >
      {children}
    </g>
  );
};

// Shared SVG defs mounted once at composition root so IDs never collide during crossfades
const SharedDefs = () => (
  <svg
    width={1}
    height={1}
    style={{position: 'absolute', left: -10, top: -10, pointerEvents: 'none'}}
  >
    <defs>
      {/* Deep blue-green Siberian taiga dawn sky */}
      <linearGradient id="tgSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#020b10" />
        <stop offset="34%" stopColor="#071f27" />
        <stop offset="68%" stopColor="#0f363d" />
        <stop offset="100%" stopColor="#1b5154" />
      </linearGradient>
      {/* Slightly brighter taiga morning sky (Beat 2) */}
      <linearGradient id="tgDawnBright" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#041118" />
        <stop offset="36%" stopColor="#0c2832" />
        <stop offset="70%" stopColor="#17444b" />
        <stop offset="100%" stopColor="#2a605e" />
      </linearGradient>
      {/* Deep Siberian night sky for blast/bright-night-sky & archive */}
      <linearGradient id="tgDeepNightSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#02080d" />
        <stop offset="48%" stopColor="#061922" />
        <stop offset="100%" stopColor="#0e2f38" />
      </linearGradient>
      {/* Dark blue-green Siberian taiga valley floor */}
      <linearGradient id="tgTaigaFloor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0c282d" />
        <stop offset="34%" stopColor="#071a1f" />
        <stop offset="72%" stopColor="#041015" />
        <stop offset="100%" stopColor="#02070a" />
      </linearGradient>
      {/* Subtle taiga dawn atmospheric veil */}
      <linearGradient id="tgDawnVeil" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#236b70" stopOpacity="0" />
        <stop offset="34%" stopColor="#358a8c" stopOpacity="0.16" />
        <stop offset="68%" stopColor="#5aa6a0" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#236b70" stopOpacity="0" />
      </linearGradient>
      {/* Warm dawn amber horizon strip */}
      <linearGradient id="tgHorizonHaze" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#2f6e6f" stopOpacity="0" />
        <stop offset="48%" stopColor="#e3a656" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#071a20" stopOpacity="0" />
      </linearGradient>
      {/* Anomalous bright night horizon glow over Siberia & Europe (Beat 3) */}
      <linearGradient id="tgBrightNightHorizon" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#4c8c99" stopOpacity="0" />
        <stop offset="45%" stopColor="#ffe599" stopOpacity="0.58" />
        <stop offset="78%" stopColor="#ffad3b" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#07171d" stopOpacity="0" />
      </linearGradient>
      {/* Intense amber-white fireball core halo */}
      <radialGradient id="tgFireballGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
        <stop offset="18%" stopColor="#fff8d6" stopOpacity="0.95" />
        <stop offset="44%" stopColor="#ffc857" stopOpacity="0.62" />
        <stop offset="74%" stopColor="#e87a24" stopOpacity="0.24" />
        <stop offset="100%" stopColor="#e87a24" stopOpacity="0" />
      </radialGradient>
      {/* Low-horizon brighter-than-sun sky flash bloom (Beat 2) */}
      <radialGradient id="tgFlashBloom" cx="50%" cy="62%" r="64%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
        <stop offset="22%" stopColor="#fff4c4" stopOpacity="0.82" />
        <stop offset="48%" stopColor="#ffba47" stopOpacity="0.46" />
        <stop offset="78%" stopColor="#cf6b24" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#091f26" stopOpacity="0" />
      </radialGradient>
      {/* Luminous fireball smoke trail */}
      <linearGradient id="tgSmokeTrail" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#a9c9cc" stopOpacity="0.06" />
        <stop offset="48%" stopColor="#e6dec8" stopOpacity="0.48" />
        <stop offset="82%" stopColor="#ffe1a3" stopOpacity="0.78" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0.94" />
      </linearGradient>
      {/* Taiga river dawn reflection */}
      <linearGradient id="tgRiverGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#0d323b" />
        <stop offset="50%" stopColor="#26646c" />
        <stop offset="100%" stopColor="#0d323b" />
      </linearGradient>
      {/* Cold Siberian taiga fog band */}
      <linearGradient id="tgFogBand" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#6ea8ab" stopOpacity="0" />
        <stop offset="28%" stopColor="#9ecbc9" stopOpacity="0.7" />
        <stop offset="72%" stopColor="#82b8b8" stopOpacity="0.62" />
        <stop offset="100%" stopColor="#6ea8ab" stopOpacity="0" />
      </linearGradient>
      {/* Pale dawn moon halo */}
      <radialGradient id="tgMoonHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#e3f7f5" stopOpacity="0.42" />
        <stop offset="42%" stopColor="#72b5b5" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#3e8085" stopOpacity="0" />
      </radialGradient>
      {/* Campfire warm glow (Evenki camp) */}
      <radialGradient id="tgCampGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffe49e" stopOpacity="0.72" />
        <stop offset="46%" stopColor="#ff9b30" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#ff9b30" stopOpacity="0" />
      </radialGradient>
      {/* Archive wall background (deep blue-green slate) */}
      <linearGradient id="tgWallGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#07151b" />
        <stop offset="55%" stopColor="#0b2029" />
        <stop offset="100%" stopColor="#040d12" />
      </linearGradient>
      {/* Desk lamp warm pool */}
      <radialGradient id="tgLampPool" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffd27d" stopOpacity="0.42" />
        <stop offset="48%" stopColor="#f59e33" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#f59e33" stopOpacity="0" />
      </radialGradient>
      {/* Drawer glow */}
      <linearGradient id="tgDrawerGlow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd21f" stopOpacity="0.86" />
        <stop offset="45%" stopColor="#ffb833" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
      </linearGradient>
      {/* Vignette */}
      <radialGradient id="tgVig" cx="50%" cy="46%" r="76%">
        <stop offset="56%" stopColor="#000000" stopOpacity="0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.64" />
      </radialGradient>
      <filter id="tgFgBlur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3.6" />
      </filter>
      <filter id="tgFogSoft" x="-20%" y="-45%" width="140%" height="190%">
        <feGaussianBlur stdDeviation="10" />
      </filter>
    </defs>
  </svg>
);

// Clean Siberian pine tree silhouette: straight trunk + 4 layered triangle branches.
const PineTree = ({
  x = 0,
  y = 0,
  s = 1,
  fill = '#06171d',
  rim = '#1e4b52',
  lean = 0,
  opacity = 1,
}) => (
  <g transform={`translate(${x},${y}) rotate(${lean}) scale(${s})`} opacity={opacity}>
    {/* Trunk */}
    <rect x={-5.5} y={-28} width={11} height={32} fill={fill} />
    {/* Bottom triangle branch tier */}
    <polygon points="0,-78 -38,-22 38,-22" fill={fill} stroke={rim} strokeWidth={1.1} strokeLinejoin="round" />
    {/* Lower-mid triangle branch tier */}
    <polygon points="0,-108 -32,-48 32,-48" fill={fill} stroke={rim} strokeWidth={1.1} strokeLinejoin="round" />
    {/* Upper-mid triangle branch tier */}
    <polygon points="0,-134 -24,-78 24,-78" fill={fill} stroke={rim} strokeWidth={1.0} strokeLinejoin="round" />
    {/* Crown triangle */}
    <polygon points="0,-156 -15,-106 15,-106" fill={fill} stroke={rim} strokeWidth={0.9} strokeLinejoin="round" />
  </g>
);

// Fallen tree silhouette: angled bare/snapped trunk pointing uniformly in one direction.
const FallenTrunk = ({
  x = 0,
  y = 0,
  len = 120,
  thick = 9,
  angle = -14,
  fill = '#061419',
  rim = '#2f5e63',
  opacity = 1,
}) => (
  <g transform={`translate(${x},${y}) rotate(${angle})`} opacity={opacity}>
    {/* Tapered main trunk pointing right/along angle */}
    <polygon
      points={`0,${-thick * 0.55} ${len},${-thick * 0.22} ${len},${thick * 0.22} 0,${thick * 0.55}`}
      fill={fill}
      stroke={rim}
      strokeWidth={1.1}
      strokeLinejoin="round"
    />
    {/* Snapped root flare at base */}
    <polygon
      points={`-8,${-thick * 0.9} 4,${-thick * 0.4} 4,${thick * 0.4} -6,${thick * 0.85}`}
      fill={fill}
    />
    {/* Two small broken branch stubs pointing along the blast direction */}
    <line x1={len * 0.46} y1={-thick * 0.3} x2={len * 0.62} y2={-thick * 1.35} stroke={rim} strokeWidth={2.2} strokeLinecap="round" />
    <line x1={len * 0.72} y1={thick * 0.25} x2={len * 0.86} y2={thick * 1.1} stroke={rim} strokeWidth={1.8} strokeLinecap="round" />
  </g>
);

// Standing stripped bare trunk near epicenter ("telegraph pole" forest, Beat 4)
const BareTrunk = ({
  x = 0,
  y = 0,
  h = 160,
  w = 9,
  lean = 0,
  fill = '#07161c',
  rim = '#396b70',
  opacity = 1,
}) => (
  <g transform={`translate(${x},${y}) rotate(${lean})`} opacity={opacity}>
    <polygon
      points={`${-w * 0.6},4 ${-w * 0.26},${-h} ${w * 0.22},${-h} ${w * 0.6},4`}
      fill={fill}
      stroke={rim}
      strokeWidth={1.2}
    />
    {/* Stripped short branch stubs */}
    <line x1={-w * 0.35} y1={-h * 0.62} x2={-w * 1.5} y2={-h * 0.68} stroke={rim} strokeWidth={1.8} strokeLinecap="round" />
    <line x1={w * 0.32} y1={-h * 0.78} x2={w * 1.4} y2={-h * 0.84} stroke={rim} strokeWidth={1.6} strokeLinecap="round" />
  </g>
);

// Clean reindeer silhouette for Evenki camp (Beat 2)
const ReindeerSilhouette = ({x = 0, y = 0, s = 1, dir = 1, rim = '#5a8f91', opacity = 1}) => (
  <g transform={`translate(${x},${y}) scale(${dir * s},${s})`} opacity={opacity}>
    {/* Legs with subtle rim outline so they read cleanly against dark taiga ground */}
    <line x1={-16} y1={-4} x2={-20} y2={24} stroke={rim} strokeWidth={4.2} strokeLinecap="round" opacity={0.78} />
    <line x1={-16} y1={-4} x2={-20} y2={24} stroke="#061318" strokeWidth={2.4} strokeLinecap="round" />
    <line x1={-9} y1={-4} x2={-6} y2={24} stroke={rim} strokeWidth={3.8} strokeLinecap="round" opacity={0.72} />
    <line x1={-9} y1={-4} x2={-6} y2={24} stroke="#061318" strokeWidth={2.2} strokeLinecap="round" />
    <line x1={12} y1={-4} x2={10} y2={24} stroke={rim} strokeWidth={3.8} strokeLinecap="round" opacity={0.72} />
    <line x1={12} y1={-4} x2={10} y2={24} stroke="#061318" strokeWidth={2.2} strokeLinecap="round" />
    <line x1={18} y1={-4} x2={23} y2={24} stroke={rim} strokeWidth={4.2} strokeLinecap="round" opacity={0.78} />
    <line x1={18} y1={-4} x2={23} y2={24} stroke="#061318" strokeWidth={2.4} strokeLinecap="round" />
    {/* Body, neck, head & snout */}
    <path
      d="M-24,-6 C-26,-16 -12,-20 6,-18 L18,-20 L28,-38 L38,-37 L42,-32 L34,-28 L26,-14 C24,-2 14,0 -4,-2 C-16,-2 -22,-2 -24,-6 Z"
      fill="#061318"
      stroke={rim}
      strokeWidth={1.2}
      strokeLinejoin="round"
    />
    {/* Tail */}
    <path d="M-23,-10 L-29,-6" stroke="#061318" strokeWidth={3} strokeLinecap="round" />
    {/* Branching antlers */}
    <path
      d="M29,-37 L24,-54 M26,-46 L18,-51 M26,-49 L32,-57 M32,-38 L36,-52 M34,-45 L42,-48"
      fill="none"
      stroke={rim}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </g>
);

// Clean conical Evenki chum (traditional Siberian reindeer-herder tent)
const EvenkiChum = ({x = 0, y = 0, s = 1, glow = 0.5, rim = '#5a8f91'}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {/* Crossed wooden apex poles */}
    <line x1={-12} y1={-104} x2={4} y2={-78} stroke={rim} strokeWidth={2.2} strokeLinecap="round" />
    <line x1={12} y1={-104} x2={-4} y2={-78} stroke={rim} strokeWidth={2.2} strokeLinecap="round" />
    <line x1={0} y1={-108} x2={0} y2={-80} stroke={rim} strokeWidth={2} strokeLinecap="round" />
    {/* Conical birch-bark / hide body */}
    <polygon
      points="0,-86 -54,0 54,0"
      fill="#07161c"
      stroke={rim}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    {/* Subtle warm interior hearth light at entrance flap */}
    <polygon
      points="0,-32 -12,0 12,0"
      fill={AMBER}
      opacity={0.35 + glow * 0.25}
    />
  </g>
);

// Bright amber-white fireball streaking across the Siberian sky with smooth smoke trail
const FireballStreak = ({
  x0 = 90,
  y0 = 260,
  x1 = 560,
  y1 = 490,
  progress = 0.7,
  frame = 0,
  scale = 1,
  opacity = 1,
}) => {
  const cx = x0 + (x1 - x0) * progress;
  const cy = y0 + (y1 - y0) * progress;
  const pulse = 1 + Math.sin(frame * 0.06) * 0.05;
  const mx = (x0 + cx) * 0.5;
  const my = (y0 + cy) * 0.5 - 24;

  return (
    <g opacity={opacity}>
      {/* Wide translucent outer smoke/condensation trail */}
      <path
        d={`M${x0},${y0} Q${mx},${my} ${cx},${cy}`}
        fill="none"
        stroke="url(#tgSmokeTrail)"
        strokeWidth={22 * scale}
        strokeLinecap="round"
        opacity={0.42}
      />
      {/* Bright inner ionized plasma/smoke wake */}
      <path
        d={`M${x0},${y0} Q${mx},${my} ${cx},${cy}`}
        fill="none"
        stroke="url(#tgSmokeTrail)"
        strokeWidth={8.5 * scale}
        strokeLinecap="round"
        opacity={0.86}
      />
      <path
        d={`M${x0 + (cx - x0) * 0.45},${y0 + (cy - y0) * 0.45 - 8} Q${mx + (cx - mx) * 0.5},${my + (cy - my) * 0.5} ${cx},${cy}`}
        fill="none"
        stroke="#fffbe6"
        strokeWidth={3.4 * scale}
        strokeLinecap="round"
        opacity={0.92}
      />
      {/* Amber-white glowing fireball head */}
      <g transform={`translate(${cx},${cy}) scale(${pulse * scale})`}>
        <circle r={96} fill="url(#tgFireballGlow)" opacity={0.82} />
        <circle r={34} fill="#ffd982" opacity={0.75} />
        <circle r={16} fill="#fffef0" opacity={0.98} />
      </g>
    </g>
  );
};

// FAR LAYER (0.15x): Overscanned Siberian dawn taiga sky, static stars (zero flicker),
// pale dawn moon, slow clouds, optional bright night horizon or low flash bloom.
const FarSkyLayer = ({
  cam,
  frame,
  moonX = 560,
  moonY = 190,
  moonR = 36,
  mode = 'dawn', // 'dawn' | 'bright' | 'night'
  showMoon = true,
  showHorizon = true,
  horizonY = 740,
  brightNightOp = 0,
  flashBloomOp = 0,
  flashX = 480,
  flashY = 690,
}) => {
  const cloud1 = ((frame * 0.22) % 1360) - 260;
  const cloud2 = ((frame * 0.14 + 640) % 1360) - 260;
  const veilDrift = Math.sin(frame * 0.02) * 30;
  const skyGrad =
    mode === 'bright'
      ? 'url(#tgDawnBright)'
      : mode === 'night'
        ? 'url(#tgDeepNightSky)'
        : 'url(#tgSky)';
  const cloudFill = mode === 'night' ? '#081a21' : '#0d2c33';
  const cloudRim = brightNightOp > 0.2 ? '#d4b472' : mode === 'night' ? '#244d57' : '#356d72';
  const starOp = mode === 'night' ? 0.86 : mode === 'bright' ? 0.45 : 0.68;

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      <rect x={-260} y={-220} width={1240} height={1720} fill={skyGrad} />

      {/* Static starfield (zero flicker) */}
      <g opacity={starOp}>
        {Array.from({length: 90}).map((_, i) => {
          const sx = -200 + rnd(i, 21) * 1120;
          const sy = -140 + rnd(i, 22) * 560;
          const r = 0.7 + rnd(i, 23) * 1.35;
          const baseOp = 0.22 + rnd(i, 25) * 0.56;
          return <circle key={i} cx={sx} cy={sy} r={r} fill="#d9f5f2" opacity={baseOp} />;
        })}
      </g>

      {/* Slow-drifting Siberian dawn veil */}
      <path
        d={`M${-240 + veilDrift},260 Q140,200 390,246 Q670,292 980,218 L980,322 Q660,388 380,336 Q120,298 ${-240 + veilDrift},362 Z`}
        fill="url(#tgDawnVeil)"
        opacity={mode === 'night' ? 0.42 : 0.82}
      />

      {/* Pale moon above the Siberian taiga */}
      {showMoon && (
        <g transform={`translate(${moonX},${moonY})`}>
          <circle r={moonR * 3.1} fill="url(#tgMoonHalo)" opacity={0.84} />
          <circle r={moonR} fill="#e6f5f3" opacity={0.82} />
          <circle cx={-moonR * 0.22} cy={-moonR * 0.16} r={moonR * 0.22} fill="#9ebfc2" opacity={0.28} />
          <circle cx={moonR * 0.24} cy={moonR * 0.18} r={moonR * 0.15} fill="#9ebfc2" opacity={0.24} />
        </g>
      )}

      {/* Slow drifting upper taiga dawn clouds */}
      <g opacity={0.54}>
        {[
          {x: cloud1, y: 235, s: 1.06},
          {x: cloud1 - 1360, y: 235, s: 1.06},
          {x: cloud2, y: 370, s: 0.96},
          {x: cloud2 - 1360, y: 370, s: 0.96},
        ].map((c, idx) => (
          <g key={idx} transform={`translate(${c.x},${c.y}) scale(${c.s})`}>
            <path
              d="M-220,18 Q-154,-24 -76,-10 Q-8,-40 74,-16 Q148,-30 222,12 Q246,26 212,36 L-220,36 Q-248,28 -220,18 Z"
              fill={cloudFill}
            />
            <path
              d="M-188,12 Q-130,-16 -66,-8 Q-4,-32 72,-12 Q136,-22 194,6"
              fill="none"
              stroke={cloudRim}
              strokeWidth={2}
              opacity={0.48}
            />
          </g>
        ))}
      </g>

      {/* Low-horizon amber-white flash bloom (Beat 2) */}
      {flashBloomOp > 0.01 && (
        <g opacity={flashBloomOp}>
          <circle cx={flashX} cy={flashY} r={540} fill="url(#tgFlashBloom)" />
          <ellipse cx={flashX} cy={horizonY - 24} rx={520} ry={130} fill="#fff3c7" opacity={0.34} />
        </g>
      )}

      {/* Far taiga dawn horizon & valley */}
      {showHorizon && (
        <g>
          <rect x={-260} y={horizonY - 135} width={1240} height={220} fill="url(#tgHorizonHaze)" />
          {brightNightOp > 0.01 && (
            <rect
              x={-260}
              y={horizonY - 210}
              width={1240}
              height={290}
              fill="url(#tgBrightNightHorizon)"
              opacity={brightNightOp}
            />
          )}
          <rect x={-260} y={horizonY} width={1240} height={820} fill="url(#tgTaigaFloor)" />
          {/* Distant Siberian low hills silhouette on the far horizon */}
          <path
            d={`M-280,${horizonY + 8} Q-120,${horizonY - 46} 60,${horizonY - 18} Q240,${horizonY - 64} 420,${horizonY - 22} Q620,${horizonY - 58} 820,${horizonY - 16} Q940,${horizonY - 38} 1020,${horizonY + 8} L1020,${horizonY + 120} L-280,${horizonY + 120} Z`}
            fill="#0a242b"
            stroke={brightNightOp > 0.25 ? '#d6aa5a' : '#2a5e63'}
            strokeWidth={1.6}
          />
        </g>
      )}
    </ParallaxLayer>
  );
};

// MID LAYER (0.45x): Distant Siberian pine ridges (clean trunk + layered triangle pine silhouettes)
// and optional winding Podkamennaya Tunguska River glint.
const MidTaigaLayer = ({
  cam,
  frame,
  baseY = 770,
  showRiver = false,
  rimTint = '#285a60',
  clearedCenter = false,
}) => {
  const mistDrift = Math.sin(frame * 0.02) * 24;

  // Deterministic pine tree positions along two distant taiga ridges
  const backRidgeTrees = [-210, -145, -80, -18, 46, 112, 178, 244, 310, 376, 442, 508, 574, 640, 706, 772, 838, 904];
  const frontRidgeTrees = [-190, -110, -35, 38, 108, 182, 260, 336, 412, 490, 566, 644, 720, 796, 872];

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.MID}>
      {/* Back pine ridge silhouette */}
      <path
        d={`M-320,${baseY + 28} Q-140,${baseY - 42} 80,${baseY - 8} Q280,${baseY - 54} 490,${baseY - 12} Q710,${baseY - 48} 1060,${baseY + 14} L1060,1480 L-320,1480 Z`}
        fill="#082027"
        stroke={rimTint}
        strokeWidth={1.8}
      />
      {/* Pine silhouettes crowning back ridge */}
      <g opacity={0.86}>
        {backRidgeTrees.map((tx, i) => {
          if (clearedCenter && tx > 210 && tx < 520) return null;
          const hillOffset = Math.sin(tx * 0.008) * 18;
          const scale = 0.44 + rnd(i, 31) * 0.2;
          return (
            <PineTree
              key={i}
              x={tx}
              y={baseY + 6 + hillOffset}
              s={scale}
              fill="#082027"
              rim={rimTint}
            />
          );
        })}
      </g>

      {/* Low mist ribbon nestled between ridges */}
      <g transform={`translate(${mistDrift},0)`} opacity={0.32}>
        <ellipse cx={160} cy={baseY + 34} rx={340} ry={24} fill="url(#tgFogBand)" />
        <ellipse cx={580} cy={baseY + 46} rx={360} ry={26} fill="url(#tgFogBand)" />
      </g>

      {/* Closer mid-ground taiga ridge */}
      <path
        d={`M-320,${baseY + 95} Q-90,${baseY + 46} 140,${baseY + 84} Q360,${baseY + 42} 600,${baseY + 88} Q820,${baseY + 52} 1080,${baseY + 96} L1080,1480 L-320,1480 Z`}
        fill="#05161c"
        stroke="#1b4349"
        strokeWidth={2}
      />
      {/* Pine silhouettes crowning closer ridge */}
      <g>
        {frontRidgeTrees.map((tx, i) => {
          if (clearedCenter && tx > 170 && tx < 550) return null;
          const hillOffset = Math.cos(tx * 0.009) * 16;
          const scale = 0.56 + rnd(i, 41) * 0.24;
          return (
            <PineTree
              key={i}
              x={tx}
              y={baseY + 84 + hillOffset}
              s={scale}
              fill="#05161c"
              rim="#214d54"
            />
          );
        })}
      </g>

      {/* Optional Podkamennaya Tunguska River curving through valley */}
      {showRiver && (
        <g opacity={0.84}>
          <path
            d={`M-260,${baseY + 128} Q40,${baseY + 106} 290,${baseY + 148} Q520,${baseY + 188} 960,${baseY + 142} L960,${baseY + 182} Q520,${baseY + 232} 270,${baseY + 182} Q20,${baseY + 138} -260,${baseY + 162} Z`}
            fill="url(#tgRiverGrad)"
            stroke="#4e8d91"
            strokeWidth={1.6}
          />
          {Array.from({length: 6}).map((_, i) => {
            const rx = -80 + i * 165 + Math.sin(frame * 0.03 + i) * 14;
            const ry = baseY + 148 + (i % 2) * 18;
            return <ellipse key={i} cx={rx} cy={ry} rx={52} ry={2.6} fill="#bfe6e3" opacity={0.28} />;
          })}
        </g>
      )}
    </ParallaxLayer>
  );
};

// FOREGROUND LAYER (1.72x blurred foreground pine branches & 1.95x fog crossing in front)
const ForegroundLayer = ({
  cam,
  frame,
  mode = 'taiga', // 'taiga' | 'heavy' | 'archive'
  fogOpacity = 0.3,
  fogY = 820,
}) => {
  const fogX1 = -340 + ((frame * 1.15) % 1560);
  const fogX2 = -340 + ((frame * 0.8 + 760) % 1560);
  const fogX3 = 1180 - ((frame * 0.94 + 420) % 1560);
  const sway = Math.sin(frame * 0.032) * 2.2;

  return (
    <>
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        <g filter="url(#tgFgBlur)" opacity={0.92}>
          {(mode === 'taiga' || mode === 'heavy') && (
            <g>
              {/* Blurred dark pine boughs overhanging top-left and top-right corners */}
              <g transform={`translate(-45,10) rotate(${sway})`}>
                <polygon points="-240,-120 145,-120 35,45 -95,120 -240,145" fill="#02090d" opacity={0.86} />
                <polygon points="-140,-40 120,10 -15,75 -180,95" fill="#030d12" opacity={0.9} />
                <polygon points="-200,30 30,65 -85,135 -240,150" fill="#020a0e" opacity={0.86} />
              </g>
              <g transform={`translate(765,10) rotate(${-sway})`}>
                <polygon points="240,-120 -145,-120 -35,45 95,120 240,145" fill="#02090d" opacity={0.86} />
                <polygon points="140,-40 -120,10 15,75 180,95" fill="#030d12" opacity={0.9} />
                <polygon points="200,30 -30,65 85,135 240,150" fill="#020a0e" opacity={0.86} />
              </g>
              {/* Blurred lower-edge pine silhouettes framing bottom corners */}
              <g transform={`translate(-35,1255) scale(1.65)`}>
                <PineTree x={0} y={0} s={1.25} fill="#02080b" rim="#081d22" />
                <PineTree x={82} y={40} s={1.0} fill="#02080b" rim="#081d22" />
              </g>
              <g transform={`translate(755,1255) scale(1.65)`}>
                <PineTree x={0} y={0} s={1.25} fill="#02080b" rim="#081d22" />
                <PineTree x={-82} y={40} s={1.0} fill="#02080b" rim="#081d22" />
              </g>
              {mode === 'heavy' && (
                <>
                  <ellipse cx={-60} cy={620} rx={170} ry={280} fill="#0f2c33" opacity={0.34} />
                  <ellipse cx={780} cy={590} rx={180} ry={290} fill="#0f2c33" opacity={0.34} />
                </>
              )}
            </g>
          )}
          {mode === 'archive' && (
            <g>
              <rect x={-310} y={-120} width={255} height={1580} fill="#020609" opacity={0.86} />
              <rect x={775} y={-120} width={255} height={1580} fill="#020609" opacity={0.86} />
              <path d="M-320,1500 L-320,1075 L185,1140 L235,1500 Z" fill="#020609" />
              <path d="M1040,1500 L1040,1070 L540,1140 L485,1500 Z" fill="#020609" />
            </g>
          )}
        </g>
      </ParallaxLayer>

      {/* Taiga fog crossing in front of subject (1.95x depth) */}
      {fogOpacity > 0.01 && (
        <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
          <g filter="url(#tgFogSoft)">
            <ellipse cx={fogX1} cy={fogY} rx={360} ry={48} fill="url(#tgFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX1 - 1560} cy={fogY} rx={360} ry={48} fill="url(#tgFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX2} cy={fogY + 122} rx={400} ry={56} fill="url(#tgFogBand)" opacity={fogOpacity * 0.8} />
            <ellipse cx={fogX2 - 1560} cy={fogY + 122} rx={400} ry={56} fill="url(#tgFogBand)" opacity={fogOpacity * 0.8} />
            <ellipse cx={fogX3} cy={fogY - 92} rx={290} ry={36} fill="url(#tgFogBand)" opacity={fogOpacity * 0.56} />
          </g>
        </ParallaxLayer>
      )}
    </>
  );
};

// Monospace Night File DateStamp (reused verbatim from reference)
const DateStamp = ({line1, line2, opacity = 1}) => (
  <g opacity={opacity} fontFamily={MONO} fontWeight={700}>
    <text x={44} y={96} fontSize={30} fill={CREAM} letterSpacing={2}>{line1}</text>
    <text x={44} y={136} fontSize={22} fill="#9ecbd0" letterSpacing={2}>{line2}</text>
    <line x1={44} y1={154} x2={348} y2={154} stroke={RED} strokeWidth={4} />
  </g>
);

const BigText = ({y, text, size = 40, color = '#f5f7fa', opacity = 1}) => (
  <text
    x={360}
    y={y}
    textAnchor="middle"
    fontFamily="Arial, Helvetica, sans-serif"
    fontWeight={900}
    fontSize={size}
    fill={color}
    stroke="#040a0e"
    strokeWidth={6}
    opacity={opacity}
    style={{paintOrder: 'stroke'}}
  >
    {text}
  </text>
);

const Grain = ({frame}) => (
  <g fill="#ffffff">
    {Array.from({length: 64}).map((_, i) => {
      const x = (i * 173 + frame * 37) % 720;
      const y = (i * 311 + frame * 53) % 1280;
      return <circle key={i} cx={x} cy={y} r={1.25} opacity={0.04 + ((i * 7) % 4) * 0.014} />;
    })}
    <rect width={720} height={1280} fill="url(#tgVig)" />
  </g>
);

// ============================================================================
// BEAT 1 (0.0 - 8.7s | frames 0 - 260): HOOK
// Vast Siberian pine forest at dawn, bright fireball streaking across sky leaving smoke trail,
// THE SKY EXPLODED big title, card TUNGUSKA / SIBERIA.
// Camera: Left-to-right pan (-54 -> +54), gentle upward tilt (+18 -> -16), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene1Hook = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [248, 260], [1, 0], clamp);
  const cam = makeCam(frame, 0, 260, -54, 54, 18, -16, -0.02, 0.09);

  const titleIn = interpolate(frame, [8, 34], [0, 1], clamp);
  const titleScale = interpolate(frame, [8, 38], [1.14, 1], clamp);
  const subIn = interpolate(frame, [34, 60], [0, 1], clamp);
  const cardIn = interpolate(frame, [62, 94], [0, 1], clamp);
  const cardY = interpolate(frame, [62, 96], [462, 428], clamp) + Math.sin(frame * 0.045) * 3;

  // Fireball smoothly streaks across upper-middle dawn sky
  const fireProg = smoothGlide(interpolate(frame, [0, 260], [0.14, 0.96], clamp));

  const mainPines = [
    {x: -60, y: 1030, s: 1.38},
    {x: 35, y: 1005, s: 1.24},
    {x: 122, y: 1042, s: 1.42},
    {x: 215, y: 1010, s: 1.18},
    {x: 302, y: 1048, s: 1.35},
    {x: 392, y: 1018, s: 1.22},
    {x: 478, y: 1044, s: 1.4},
    {x: 568, y: 1008, s: 1.24},
    {x: 656, y: 1036, s: 1.38},
    {x: 750, y: 1012, s: 1.26},
  ];

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={190} moonR={36} mode="dawn" horizonY={742} />
        <MidTaigaLayer cam={cam} frame={frame} baseY={776} showRiver rimTint="#336b70" />

        {/* Main layer (1.0x): Bright fireball streaking across dawn sky + vast Siberian pine forest */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <FireballStreak
            x0={46}
            y0={492}
            x1={636}
            y1={648}
            progress={fireProg}
            frame={frame}
            scale={1.08}
          />
          {/* Rolling foreground taiga ridge + dense clean pine silhouettes */}
          <path
            d="M-260,995 Q80,958 360,992 Q640,1022 980,978 L980,1460 L-260,1460 Z"
            fill="#041217"
            stroke="#1b4349"
            strokeWidth={2}
          />
          {mainPines.map((p, idx) => (
            <PineTree key={idx} x={p.x} y={p.y} s={p.s} fill="#041116" rim="#28585e" />
          ))}
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="taiga" fogOpacity={0.3} fogY={855} />

        <DateStamp line1="JUNE 30, 1908" line2="SIBERIAN TAIGA" />

        {/* Big Title: THE SKY EXPLODED */}
        <g transform={`translate(360,260) scale(${titleScale}) translate(-360,-260)`} opacity={titleIn}>
          <text
            x={360}
            y={260}
            textAnchor="middle"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight={900}
            fontSize={54}
            letterSpacing={1.5}
            fill={GOLD}
            stroke="#040a0e"
            strokeWidth={10}
            style={{paintOrder: 'stroke'}}
          >
            THE SKY EXPLODED
          </text>
        </g>
        <text
          x={360}
          y={308}
          textAnchor="middle"
          fontFamily={MONO}
          fontWeight={700}
          fontSize={21}
          letterSpacing={2.2}
          fill={CREAM}
          opacity={subIn}
        >
          MILLIONS OF TREES • NO CRATER
        </text>

        {/* Case Card: TUNGUSKA / SIBERIA */}
        <g transform={`translate(360,${cardY}) rotate(-1.2)`} opacity={cardIn}>
          <rect x={-214} y={-62} width={440} height={134} rx={10} fill="#02070a" opacity={0.8} />
          <rect x={-220} y={-68} width={440} height={134} rx={8} fill={CREAM} stroke="#11242b" strokeWidth={4} />
          <rect x={-220} y={-68} width={440} height={34} rx={4} fill="#0d2229" />
          <text x={0} y={-45} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD} letterSpacing={2.5}>
            REMOTE TAIGA • 60°53&apos;N 101°53&apos;E
          </text>
          <text x={0} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={38} fill="#102229" letterSpacing={3}>
            TUNGUSKA
          </text>
          <text x={0} y={46} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={RED} letterSpacing={4}>
            SIBERIA
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (8.2 - 25.3s | frames 245 - 760): THE MORNING
// DateStamp JUNE 30 1908 / 7:13 AM, small Evenki camp with reindeer silhouettes,
// fireball flash brighter than sun low on horizon, text BRIGHTER THAN THE SUN.
// Camera: Right-to-left pan (+54 -> -54), gentle downward tilt (-12 -> +14), dolly-in (0 -> +0.08)
// ============================================================================
const Scene2Morning = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 245, 256, 748, 760);
  const cam = makeCam(frame, 245, 760, 54, -54, -12, 14, 0, 0.08);

  // Header smoothly transitions from dawn camp caption -> BRIGHTER THAN THE SUN at flash cue (~f510)
  const campHdrOp = fadeWin(frame, 254, 280, 490, 514);
  const sunHdrOp = interpolate(frame, [510, 538], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.042) * 3;

  // Fireball descends toward low horizon (~f360 -> f540), then blooms brighter than the sun (~f520 -> f660)
  const fireballOp = fadeWin(frame, 360, 392, 548, 578);
  const fireballProg = smoothGlide(interpolate(frame, [360, 555], [0.05, 1.0], clamp));
  const flashBloomOp =
    interpolate(frame, [508, 554], [0, 0.96], clamp) *
    interpolate(frame, [620, 745], [1, 0.34], clamp);
  const flashPulse = 1 + Math.sin(frame * 0.045) * 0.04;

  // Subtle Evenki camp note strip
  const campCardIn = interpolate(frame, [282, 314], [0, 1], clamp);
  const thunderCardIn = interpolate(frame, [582, 616], [0, 1], clamp);
  const hearthGlow = 0.5 + Math.sin(frame * 0.05) * 0.25;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer
          cam={cam}
          frame={frame}
          moonX={605}
          moonY={148}
          moonR={32}
          mode="bright"
          horizonY={705}
          flashBloomOp={flashBloomOp}
          flashX={495}
          flashY={640}
        />
        <MidTaigaLayer
          cam={cam}
          frame={frame}
          baseY={730}
          showRiver
          rimTint={flashBloomOp > 0.35 ? '#d9a457' : '#2f6569'}
        />

        {/* Main layer (1.0x): Descending fireball + low-horizon flash + Evenki camp & reindeer silhouettes */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Fireball descending diagonally toward low eastern horizon */}
          <FireballStreak
            x0={82}
            y0={290}
            x1={495}
            y1={640}
            progress={fireballProg}
            frame={frame}
            scale={1.15}
            opacity={fireballOp}
          />

          {/* Low-horizon amber-white flash core brighter than the sun (smooth, zero flicker) */}
          {flashBloomOp > 0.02 && (
            <g transform={`translate(495,640) scale(${flashPulse})`} opacity={flashBloomOp}>
              <circle r={230} fill="url(#tgFireballGlow)" opacity={0.92} />
              <circle r={88} fill="#fff8d9" opacity={0.86} />
              <circle r={38} fill="#ffffff" opacity={0.98} />
              {/* Soft horizontal horizon light flare */}
              <ellipse cx={0} cy={12} rx={360} ry={16} fill="#fff5cc" opacity={0.55} />
            </g>
          )}

          {/* Clearing ground for Evenki reindeer herders' camp */}
          <path
            d="M-260,920 Q100,884 360,910 Q640,938 980,898 L980,1460 L-260,1460 Z"
            fill="#041116"
            stroke={flashBloomOp > 0.35 ? '#a37c46' : '#1f494f'}
            strokeWidth={2.2}
          />

          {/* Framing taiga pines flanking the Evenki clearing */}
          <PineTree x={-45} y={965} s={1.34} fill="#041015" rim="#255459" />
          <PineTree x={42} y={942} s={1.14} fill="#051319" rim="#2a5d63" />
          <PineTree x={642} y={946} s={1.16} fill="#051319" rim="#2a5d63" />
          <PineTree x={732} y={968} s={1.36} fill="#041015" rim="#255459" />

          {/* Small Evenki camp: two conical chum tents + warm campfire pool */}
          <g transform="translate(215,922)">
            <circle cx={68} cy={-6} r={54} fill="url(#tgCampGlow)" opacity={0.6 + hearthGlow * 0.2} />
            <EvenkiChum x={0} y={0} s={1.08} glow={hearthGlow} rim={flashBloomOp > 0.35 ? '#e0b775' : '#5e9699'} />
            <EvenkiChum x={128} y={14} s={0.84} glow={hearthGlow} rim={flashBloomOp > 0.35 ? '#e0b775' : '#5e9699'} />
            {/* Small camp hearth stones & gentle smoke wisp */}
            <ellipse cx={68} cy={6} rx={12} ry={4.5} fill="#08151a" stroke="#476c70" strokeWidth={1.2} />
            <circle cx={68} cy={1} r={5} fill={AMBER} opacity={0.78} />
            <path
              d={`M68,-6 Q${62 + Math.sin(frame * 0.04) * 5},-38 74,-68`}
              fill="none"
              stroke="#9cc2c4"
              strokeWidth={2.4}
              strokeLinecap="round"
              opacity={0.34}
            />
          </g>

          {/* Reindeer silhouettes standing in the taiga clearing facing the lit horizon */}
          <ReindeerSilhouette x={414} y={916} s={0.94} dir={1} rim={flashBloomOp > 0.35 ? '#ebca8d' : '#659ea1'} />
          <ReindeerSilhouette x={496} y={928} s={0.84} dir={1} rim={flashBloomOp > 0.35 ? '#ebca8d' : '#659ea1'} />
          <ReindeerSilhouette x={578} y={920} s={0.78} dir={-1} rim={flashBloomOp > 0.35 ? '#ebca8d' : '#659ea1'} />
          <ReindeerSilhouette x={108} y={932} s={0.76} dir={1} rim={flashBloomOp > 0.35 ? '#ebca8d' : '#659ea1'} />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="taiga" fogOpacity={0.28} fogY={840} />

        <DateStamp line1="JUNE 30 1908" line2="7:13 AM" />

        {/* Dynamic Beat Header -> BRIGHTER THAN THE SUN */}
        <BigText y={236} text="PODKAMENNAYA TUNGUSKA" size={35} color={CREAM} opacity={campHdrOp} />
        <BigText y={238} text="BRIGHTER THAN THE SUN" size={41} color={GOLD} opacity={sunHdrOp} />

        {/* Witness Context Card (upper-mid) */}
        <g transform={`translate(360,${342 + floatY}) rotate(-0.8)`} opacity={campCardIn}>
          <rect x={-266} y={-44} width={544} height={98} rx={10} fill="#02070a" opacity={0.8} />
          <rect x={-272} y={-50} width={544} height={98} rx={8} fill="#0a1f26" stroke={GOLD} strokeWidth={3} />
          <text x={0} y={-14} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={21} fill={GOLD} letterSpacing={2}>
            EVENKI REINDEER HERDERS
          </text>
          <text x={0} y={22} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={CREAM} letterSpacing={1.5}>
            FIREBALL TRAILING SMOKE • 7:13 – 7:15 AM
          </text>
        </g>

        {/* Shock / Thunder witness note (appears when narration reaches thunder & blast wave) */}
        <g transform={`translate(360,${766 + floatY})`} opacity={thunderCardIn}>
          <rect x={-278} y={-30} width={556} height={60} rx={8} fill="#071920" fillOpacity={0.9} stroke={AMBER} strokeWidth={2.8} />
          <text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={19} fill={CREAM} letterSpacing={1.8}>
            BLINDING FLASH • THUNDEROUS SHOCKWAVE
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 (24.8 - 41.0s | frames 745 - 1230): THE BLAST
// Shockwave rings expanding over forest, seismograph needle card,
// bright night sky with glowing horizon, stamp 15 MEGATONS, text SEEN 800 KM AWAY.
// Camera: Diagonal push-in Left-to-right (-48 -> +48), upward rise (+16 -> -14), dolly-out (+0.08 -> -0.02)
// ============================================================================
const Scene3Blast = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 745, 756, 1218, 1230);
  const cam = makeCam(frame, 745, 1230, -48, 48, 16, -14, 0.08, -0.02);

  // Header transitions cleanly to SEEN 800 KM AWAY when narration hits 800 km (~f920)
  const airburstHdrOp = fadeWin(frame, 752, 778, 902, 926);
  const seenHdrOp = interpolate(frame, [920, 948], [0, 1], clamp);

  // Stamp 15 MEGATONS (~f770)
  const stampIn = interpolate(frame, [768, 798], [0, 1], clamp);
  const stampScale = interpolate(frame, [768, 802], [1.4, 1], clamp);

  // Seismograph Needle Card (~f980 - f1230)
  const seismoIn = interpolate(frame, [980, 1014], [0, 1], clamp);
  // Bright night sky glowing horizon builds smoothly (~f1055 - f1230)
  const brightNightOp = interpolate(frame, [1055, 1125], [0, 0.96], clamp);
  const nightBadgeIn = interpolate(frame, [1090, 1124], [0, 1], clamp);

  const floatY = Math.sin(frame * 0.042) * 3;
  const localF = Math.max(0, frame - 745);

  // Smooth seismograph ink wave inside card [-210 .. +115]
  const seismoPoints = Array.from({length: 44}).map((_, i) => {
    const px = -210 + i * 7.4;
    // Quiet baseline on left, sharp seismic spike wave sweeping across middle/right
    const phase = i * 0.45 - frame * 0.14;
    const envelope = Math.exp(-Math.pow((i - 26) / 10, 2));
    const amp = 4 + envelope * 36;
    const py = 12 + Math.sin(phase) * amp * Math.cos(phase * 0.37);
    return `${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`;
  });
  const needleTipY = 12 + Math.sin(43 * 0.45 - frame * 0.14) * 18;

  // Forest pines bending subtly with slow smooth wave
  const forestPines = [-40, 48, 134, 224, 314, 404, 494, 584, 672, 760];

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer
          cam={cam}
          frame={frame}
          moonX={618}
          moonY={144}
          moonR={32}
          mode="night"
          horizonY={735}
          brightNightOp={brightNightOp}
        />
        <MidTaigaLayer
          cam={cam}
          frame={frame}
          baseY={770}
          rimTint={brightNightOp > 0.3 ? '#e3b96d' : '#2f6569'}
        />

        {/* Main layer (1.0x): Expanding atmospheric shockwave rings over Siberian forest */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Airburst epicenter glow point high above forest */}
          <g transform="translate(360,555)">
            <circle r={135} fill="url(#tgFireballGlow)" opacity={0.48 + Math.sin(frame * 0.04) * 0.08} />
            {/* 4 continuously expanding elliptical shockwave rings over the forest (smooth, zero flicker) */}
            {[0, 0.25, 0.5, 0.75].map((offset, idx) => {
              const prog = ((localF * 0.0085 + offset) % 1);
              const rx = 54 + prog * 470;
              const ry = 26 + prog * 235;
              const ringOp = Math.sin(prog * Math.PI) * 0.82;
              return (
                <g key={idx} opacity={ringOp}>
                  <ellipse
                    cx={0}
                    cy={prog * 80}
                    rx={rx}
                    ry={ry}
                    fill="none"
                    stroke={idx % 2 === 0 ? GOLD : '#fff3c9'}
                    strokeWidth={4.2 - prog * 2.2}
                  />
                  <ellipse
                    cx={0}
                    cy={prog * 80}
                    rx={rx * 0.96}
                    ry={ry * 0.96}
                    fill="none"
                    stroke={AMBER}
                    strokeWidth={1.6}
                    strokeDasharray="12 10"
                    opacity={0.6}
                  />
                </g>
              );
            })}
          </g>

          {/* Siberian pine forest beneath the expanding blast wave */}
          <path
            d="M-260,975 Q120,948 360,972 Q620,996 980,964 L980,1460 L-260,1460 Z"
            fill="#041116"
            stroke={brightNightOp > 0.3 ? '#997a48' : '#1d474d'}
            strokeWidth={2}
          />
          {forestPines.map((px, i) => {
            const leanDir = px < 360 ? -1 : 1;
            const lean = leanDir * (5 + Math.sin(frame * 0.045 + i * 0.5) * 3.5);
            return (
              <PineTree
                key={i}
                x={px}
                y={1012 + (i % 2) * 18}
                s={1.2 + (i % 3) * 0.1}
                lean={lean}
                fill="#041015"
                rim={brightNightOp > 0.3 ? '#7d6945' : '#28595e'}
              />
            );
          })}
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="taiga" fogOpacity={0.28} fogY={855} />

        <DateStamp line1="AIRBURST SHOCKWAVE" line2="SIBERIA TO EUROPE" />

        {/* Dynamic Beat Header -> SEEN 800 KM AWAY */}
        <BigText y={236} text="1,000× HIROSHIMA" size={44} color={CREAM} opacity={airburstHdrOp} />
        <BigText y={236} text="SEEN 800 KM AWAY" size={44} color={GOLD} opacity={seenHdrOp} />

        {/* Red Official Stamp: 15 MEGATONS */}
        <g transform={`translate(360,${348 + floatY}) rotate(-2.8) scale(${stampScale})`} opacity={stampIn}>
          <rect x={-236} y={-44} width={472} height={88} rx={8} fill={CREAM} fillOpacity={0.94} stroke={RED} strokeWidth={5.5} />
          <text y={4} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={RED} letterSpacing={3.2}>
            15 MEGATONS
          </text>
          <text y={30} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill="#1b2b34" letterSpacing={2}>
            ESTIMATED AIRBURST ENERGY
          </text>
        </g>

        {/* European Seismograph Needle Card */}
        <g transform={`translate(360,${604 + floatY}) rotate(0.9)`} opacity={seismoIn}>
          <rect x={-278} y={-106} width={568} height={222} rx={10} fill="#02070a" opacity={0.84} />
          <rect x={-284} y={-112} width={568} height={222} rx={8} fill={CREAM} stroke="#11242b" strokeWidth={4} />
          <rect x={-284} y={-112} width={568} height={36} rx={4} fill="#0d2229" />
          <text x={0} y={-88} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD} letterSpacing={2.2}>
            EUROPEAN SEISMOGRAPH • JUNE 30, 1908
          </text>

          {/* Dark recording drum paper area */}
          <rect x={-262} y={-62} width={524} height={148} rx={4} fill="#07161c" stroke="#2a5159" strokeWidth={2} />
          {/* Horizontal calibration grid lines */}
          {[-34, -12, 12, 36, 60].map((gy) => (
            <line key={gy} x1={-262} y1={gy} x2={262} y2={gy} stroke="#183840" strokeWidth={1.2} />
          ))}
          {[-180, -90, 0, 90, 180].map((gx) => (
            <line key={gx} x1={gx} y1={-62} x2={gx} y2={86} stroke="#183840" strokeWidth={1.2} />
          ))}

          {/* Live smooth seismograph trace */}
          <path d={seismoPoints.join(' ')} fill="none" stroke={AMBER} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />

          {/* Pivoted mechanical seismograph stylus needle */}
          <g>
            <line x1={226} y1={12} x2={114} y2={needleTipY} stroke={CREAM} strokeWidth={3.2} strokeLinecap="round" />
            <circle cx={226} cy={12} r={11} fill="#18363e" stroke={GOLD} strokeWidth={2.5} />
            <circle cx={226} cy={12} r={4} fill={GOLD} />
            <circle cx={114} cy={needleTipY} r={4.5} fill={RED} />
          </g>

          <text x={-246} y={76} fontFamily={MONO} fontWeight={700} fontSize={13} fill="#96c4c7" letterSpacing={1.4}>
            BAROGRAPH &amp; SEISMIC WAVE DETECTED
          </text>
        </g>

        {/* Bright Night Skies callout strip */}
        <g transform={`translate(360,${764 + floatY})`} opacity={nightBadgeIn}>
          <rect x={-278} y={-28} width={556} height={56} rx={8} fill="#081a21" fillOpacity={0.9} stroke={GOLD} strokeWidth={2.6} />
          <text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill={CREAM} letterSpacing={1.7}>
            BRIGHT NIGHT SKIES • SIBERIA &amp; EUROPE
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (40.5 - 64.3s | frames 1215 - 1930): KULIK 1927
// Insert tunguska-archive.jpg as framed photo card mid-beat,
// butterfly-shaped fallen-tree pattern diagram, standing stripped bare trunks near center,
// fallen trees as angled trunks pointing one direction,
// text 2,000 KM² FLATTENED and NO CRATER.
// Camera: Right-to-left tracking (+54 -> -54), gentle downward settle (-14 -> +14), dolly-in (-0.02 -> +0.08)
// ============================================================================
const Scene4Kulik = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1215, 1226, 1918, 1930);
  const cam = makeCam(frame, 1215, 1930, 54, -54, -14, 14, -0.02, 0.08);

  // Dynamic headers matching narration:
  // 1225-1385: LEONID KULIK • 1927
  // 1385-1690: 2,000 KM² FLATTENED
  // 1690-1930: NO CRATER
  const kulikHdrOp = fadeWin(frame, 1222, 1248, 1368, 1392);
  const flatHdrOp = fadeWin(frame, 1386, 1412, 1672, 1696);
  const craterHdrOp = interpolate(frame, [1690, 1718], [0, 1], clamp);

  // Mid-beat Framed Archive Photo Card (tunguska-archive.jpg — Kulik expedition fallen trees)
  const photoOp = fadeWin(frame, 1240, 1266, 1474, 1500);
  const photoZoom = 1.02 + interpolate(frame, [1240, 1500], [0, 0.07], clamp);
  const photoPanX = interpolate(frame, [1240, 1500], [-8, 8], clamp);

  // Butterfly-shaped fallen-tree pattern diagram card (f1495 - f1925)
  const diagOp = interpolate(frame, [1495, 1526], [0, 1], clamp);
  const noCraterStampOp = interpolate(frame, [1702, 1732], [0, 1], clamp);
  const noCraterStampScale = interpolate(frame, [1702, 1736], [1.4, 1], clamp);
  const fragBarOp = interpolate(frame, [1822, 1854], [0, 1], clamp);

  const floatY = Math.sin(frame * 0.042) * 3;

  // Radial fallen-tree arrow vectors inside butterfly diagram
  const wingVectors = [
    // Left wing (pointing outward left / up-left / down-left)
    {x: -44, y: -12, ang: 196},
    {x: -88, y: -26, ang: 204},
    {x: -128, y: -42, ang: 210},
    {x: -54, y: 18, ang: 162},
    {x: -98, y: 34, ang: 156},
    {x: -136, y: 46, ang: 148},
    {x: -86, y: 2, ang: 180},
    // Right wing (pointing outward right / up-right / down-right)
    {x: 44, y: -12, ang: -16},
    {x: 88, y: -26, ang: -24},
    {x: 128, y: -42, ang: -30},
    {x: 54, y: 18, ang: 18},
    {x: 98, y: 34, ang: 24},
    {x: 136, y: 46, ang: 32},
    {x: 86, y: 2, ang: 0},
  ];

  // Landscape standing stripped bare trunks near center ("telegraph poles")
  const bareTrunks = [
    {x: 248, y: 970, h: 148, w: 8, lean: -2},
    {x: 288, y: 964, h: 172, w: 9, lean: 1},
    {x: 332, y: 960, h: 185, w: 9.5, lean: -1},
    {x: 374, y: 962, h: 176, w: 9, lean: 2},
    {x: 416, y: 966, h: 162, w: 8.5, lean: -1.5},
    {x: 458, y: 972, h: 146, w: 8, lean: 1.5},
  ];

  // Fallen trees as angled trunks pointing uniformly in one direction (left-to-right sweep)
  const fallenTrunks = [
    {x: -45, y: 978, len: 135, thick: 9.5, angle: 16},
    {x: 40, y: 996, len: 145, thick: 10, angle: 14},
    {x: 132, y: 1018, len: 138, thick: 9.5, angle: 15},
    {x: 264, y: 1026, len: 148, thick: 10, angle: 14},
    {x: 392, y: 1016, len: 144, thick: 9.5, angle: 16},
    {x: 506, y: 994, len: 140, thick: 10, angle: 15},
    {x: 598, y: 978, len: 136, thick: 9.5, angle: 14},
    {x: 6, y: 1044, len: 156, thick: 11, angle: 15},
    {x: 196, y: 1054, len: 160, thick: 11, angle: 14},
    {x: 446, y: 1048, len: 158, thick: 11, angle: 15},
  ];

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={605} moonY={148} moonR={34} mode="dawn" horizonY={745} />
        <MidTaigaLayer cam={cam} frame={frame} baseY={780} clearedCenter rimTint="#2f6166" />

        {/* Main layer (1.0x): Standing stripped bare trunks at center + angled fallen trunks pointing one direction */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Flattened epicenter ridge */}
          <path
            d="M-260,968 Q120,938 360,956 Q620,972 980,948 L980,1460 L-260,1460 Z"
            fill="#06161c"
            stroke="#244f54"
            strokeWidth={2}
          />
          {/* Standing stripped bare trunks right near center (epicenter "telegraph pole" forest) */}
          {bareTrunks.map((t, idx) => (
            <BareTrunk key={idx} x={t.x} y={t.y} h={t.h} w={t.w} lean={t.lean} fill="#07171d" rim="#487d82" />
          ))}
          {/* Fallen trees as angled trunks pointing uniformly in one direction */}
          {fallenTrunks.map((ft, idx) => (
            <FallenTrunk
              key={idx}
              x={ft.x}
              y={ft.y}
              len={ft.len}
              thick={ft.thick}
              angle={ft.angle}
              fill="#041015"
              rim="#3b6e73"
            />
          ))}
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="heavy" fogOpacity={0.28} fogY={870} />

        <DateStamp line1="1927 • KULIK" line2="EPICENTER SURVEY" />

        {/* Dynamic Beat Headers: LEONID KULIK -> 2,000 KM² FLATTENED -> NO CRATER */}
        <BigText y={236} text="FIRST EXPEDITION • 1927" size={38} color={CREAM} opacity={kulikHdrOp} />
        <BigText y={236} text="2,000 KM² FLATTENED" size={42} color={GOLD} opacity={flatHdrOp} />
        <BigText y={238} text="NO CRATER" size={50} color={GOLD} opacity={craterHdrOp} />

        {/* Butterfly-Shaped Fallen-Tree Pattern Diagram Card (mid-to-late beat) */}
        <g transform={`translate(360,${520 + floatY}) rotate(-0.7)`} opacity={diagOp}>
          <rect x={-284} y={-196} width={580} height={404} rx={10} fill="#02070a" opacity={0.86} />
          <rect x={-290} y={-202} width={580} height={404} rx={8} fill={CREAM} stroke="#11242b" strokeWidth={4} />
          <rect x={-290} y={-202} width={580} height={38} rx={4} fill="#0d2229" />
          <text x={0} y={-177} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD} letterSpacing={2.2}>
            BUTTERFLY FALLEN-TREE PATTERN • 2,000 KM²
          </text>

          {/* Dark cartographic diagram viewport */}
          <rect x={-270} y={-152} width={540} height={284} rx={4} fill="#071920" stroke="#295259" strokeWidth={2} />
          {/* Subtle survey grid */}
          {[-180, -90, 0, 90, 180].map((gx) => (
            <line key={gx} x1={gx} y1={-152} x2={gx} y2={132} stroke="#16363e" strokeWidth={1.2} />
          ))}
          {[-80, -10, 60].map((gy) => (
            <line key={gy} x1={-270} y1={gy} x2={270} y2={gy} stroke="#16363e" strokeWidth={1.2} />
          ))}

          {/* Butterfly-shaped blast zone silhouette */}
          <g transform="translate(0,-2)">
            {/* Left butterfly wing */}
            <path
              d="M0,-28 C-56,-98 -178,-112 -214,-54 C-238,-14 -194,26 -170,38 C-198,64 -176,108 -116,104 C-62,100 -24,58 0,24 Z"
              fill={AMBER}
              fillOpacity={0.18}
              stroke={GOLD}
              strokeWidth={3}
              strokeDasharray="8 5"
            />
            {/* Right butterfly wing */}
            <path
              d="M0,-28 C56,-98 178,-112 214,-54 C238,-14 194,26 170,38 C198,64 176,108 116,104 C62,100 24,58 0,24 Z"
              fill={AMBER}
              fillOpacity={0.18}
              stroke={GOLD}
              strokeWidth={3}
              strokeDasharray="8 5"
            />

            {/* Radial fallen-tree trunk arrows pointing outward from epicenter */}
            {wingVectors.map((v, i) => (
              <g key={i} transform={`translate(${v.x},${v.y}) rotate(${v.ang})`}>
                <line x1={-14} y1={0} x2={14} y2={0} stroke={CREAM} strokeWidth={2.4} strokeLinecap="round" />
                <polygon points="18,0 10,-4.5 10,4.5" fill={GOLD} />
              </g>
            ))}

            {/* Center epicenter circle: standing bare trunks */}
            <circle cx={0} cy={0} r={28} fill="#0c262e" stroke={RED} strokeWidth={3} />
            {/* Tiny vertical standing bare trunk marks at center */}
            <line x1={-8} y1={10} x2={-8} y2={-10} stroke={CREAM} strokeWidth={2.4} />
            <line x1={0} y1={12} x2={0} y2={-12} stroke={CREAM} strokeWidth={2.6} />
            <line x1={8} y1={10} x2={8} y2={-10} stroke={CREAM} strokeWidth={2.4} />

            {/* Epicenter label */}
            <text x={0} y={-118} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={14} fill={CREAM} letterSpacing={1.6}>
              EPICENTER: STANDING BARE TRUNKS
            </text>
            <line x1={0} y1={-110} x2={0} y2={-30} stroke={RED} strokeWidth={1.8} strokeDasharray="4 4" />
          </g>

          {/* Diagram footer notes */}
          <text x={-258} y={162} fontFamily={MONO} fontWeight={900} fontSize={16} fill="#102229" letterSpacing={1.4}>
            AIRBURST: 5–10 KM UP
          </text>
          <text x={258} y={162} textAnchor="end" fontFamily={MONO} fontWeight={900} fontSize={16} fill={RED} letterSpacing={1.6}>
            ~80 MILLION TREES
          </text>

          {/* Red Stamp: NO CRATER (appears when narration says leaving no crater) */}
          <g transform={`translate(110,64) rotate(-6) scale(${noCraterStampScale})`} opacity={noCraterStampOp}>
            <rect x={-126} y={-30} width={252} height={60} rx={7} fill={CREAM} fillOpacity={0.94} stroke={RED} strokeWidth={5} />
            <text y={9} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={28} fill={RED} letterSpacing={3}>
              NO CRATER
            </text>
          </g>
        </g>

        {/* Bottom factual note strip: fragments under 1 mm */}
        <g transform={`translate(360,${784 + floatY})`} opacity={fragBarOp}>
          <rect x={-278} y={-28} width={556} height={56} rx={8} fill="#081a21" fillOpacity={0.92} stroke={GOLD} strokeWidth={2.5} />
          <text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={CREAM} letterSpacing={1.6}>
            ONLY FRAGMENTS UNDER 1 MILLIMETER FOUND
          </text>
        </g>

        <Grain frame={frame} />
      </svg>

      {/* Mid-beat Framed Archive Photo Card (tunguska-archive.jpg — Kulik expedition fallen trees) */}
      <AbsoluteFill
        style={{
          justifyContent: 'flex-start',
          alignItems: 'center',
          paddingTop: 282,
          opacity: photoOp,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            backgroundColor: CREAM,
            padding: '10px 10px 36px 10px',
            borderRadius: 8,
            boxShadow: '0 20px 52px rgba(0,0,0,0.88)',
            transform: 'rotate(-1.1deg)',
          }}
        >
          <div
            style={{
              width: 520,
              height: 356,
              overflow: 'hidden',
              borderRadius: 3,
              backgroundColor: '#061419',
            }}
          >
            <Img
              src={staticFile('tunguska-archive.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 50%',
                transform: `translateX(${photoPanX}px) scale(${photoZoom})`,
                filter: 'sepia(0.14) contrast(1.06) brightness(0.96)',
              }}
            />
          </div>
          <div
            style={{
              marginTop: 10,
              textAlign: 'center',
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 16,
              letterSpacing: 2,
              color: '#13262e',
            }}
          >
            KULIK EXPEDITION • 1927 ARCHIVE PHOTO
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (63.8 - 80.0s | frames 1915 - 2400): ARCHIVE NOTES
// Archive folder ARCHIVE NOTES CASE SUMMARY, stamps ASTEROID? / COMET?,
// text STILL UNKNOWN, question WHAT REALLY EXPLODED ABOVE TUNGUSKA?
// Camera: Left-to-right drift (-40 -> +40), upward rise (+12 -> -12), dolly-out (+0.08 -> -0.01)
// ============================================================================
const Scene5ArchiveNotes = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1915, 1926, 2388, 2400);
  const cam = makeCam(frame, 1915, 2400, -40, 40, 12, -12, 0.08, -0.01);

  const folderIn = interpolate(frame, [1924, 1954], [0, 1], clamp);
  // Stamp 1: ASTEROID? (~f1990)
  const stamp1In = interpolate(frame, [1986, 2016], [0, 1], clamp);
  const stamp1Scale = interpolate(frame, [1986, 2020], [1.4, 1], clamp);
  // Stamp 2: COMET? (~f2026)
  const stamp2In = interpolate(frame, [2024, 2054], [0, 1], clamp);
  const stamp2Scale = interpolate(frame, [2024, 2058], [1.4, 1], clamp);
  // Banner: STILL UNKNOWN inside folder (~f2108)
  const unknownBannerIn = interpolate(frame, [2104, 2136], [0, 1], clamp);

  // Top BigText: STILL UNKNOWN (~f2095 - f2320) -> Question (~f2325 - f2400)
  const unknownTopOp = fadeWin(frame, 2096, 2124, 2306, 2330);
  const questionOp = interpolate(frame, [2326, 2354], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={155} moonR={40} mode="night" showHorizon={false} />

        {/* Mid layer (0.45x): Archive room filing cabinets & warm desk lamp pool */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={-120} width={1380} height={1520} fill="url(#tgWallGrad)" opacity={0.86} />
          {/* Tall window blinds revealing deep Siberian night sky */}
          <g transform="translate(525,165)">
            <rect x={-110} y={-80} width={220} height={290} fill="#0a262e" stroke="#2a575e" strokeWidth={4} />
            {Array.from({length: 11}).map((_, i) => (
              <line key={i} x1={-106} y1={-60 + i * 24} x2={106} y2={-60 + i * 24} stroke="#183f47" strokeWidth={5} />
            ))}
          </g>
          {/* Steel archive filing cabinets */}
          {[-190, -20, 150, 560, 730].map((cx, idx) => (
            <g key={idx} transform={`translate(${cx},310)`}>
              <rect x={0} y={0} width={145} height={740} fill="#091a21" stroke="#1d4047" strokeWidth={3} />
              {[0, 1, 2, 3].map((d) => (
                <g key={d} transform={`translate(14,${24 + d * 172})`}>
                  <rect width={117} height={152} rx={3} fill="#0d232c" stroke="#244c54" strokeWidth={2} />
                  <rect x={36} y={24} width={45} height={20} rx={2} fill="#1d4047" />
                  <rect x={42} y={76} width={33} height={9} rx={4} fill="#5c8a8f" />
                </g>
              ))}
            </g>
          ))}
          <circle cx={360} cy={560} r={340} fill="url(#tgLampPool)" />
        </ParallaxLayer>

        {/* Main layer (1.0x): Archive case-file folder + ASTEROID? / COMET? stamps */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-320,875 L1040,875 L1040,1360 L-320,1360 Z" fill="#06141a" stroke="#23484f" strokeWidth={3} />

          {/* Manila Case-File Folder */}
          <g transform={`translate(360,${660 + floatY}) rotate(-1.1)`} opacity={folderIn}>
            <rect x={-292} y={-236} width={604} height={512} rx={12} fill="#020608" opacity={0.78} />
            {/* Back folder tab */}
            <path
              d="M-300,-244 L-300,-284 Q-300,-296 -288,-296 L46,-296 Q62,-296 72,-282 L94,-244 L300,-244 L300,264 L-300,264 Z"
              fill="#c9b896"
              stroke="#78694e"
              strokeWidth={3}
            />
            <text x={-272} y={-262} fontFamily={MONO} fontWeight={900} fontSize={20} fill="#14262e" letterSpacing={2}>
              FILE # TUNGUSKA • 1908
            </text>

            {/* Cream dossier sheet */}
            <rect x={-274} y={-220} width={548} height={460} rx={4} fill={CREAM} stroke="#b3a58c" strokeWidth={2} />
            <rect x={-274} y={-220} width={548} height={58} fill="#0d2229" />
            <text x={0} y={-182} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={25} fill={GOLD} letterSpacing={2.8}>
              ARCHIVE NOTES • CASE SUMMARY
            </text>

            {/* Factual Tunguska summary metadata */}
            <g fontFamily={MONO} fontWeight={700} fontSize={19} fill="#162a32">
              <text x={-246} y={-124}>DATE:     JUNE 30, 1908 (7:13 AM)</text>
              <text x={-246} y={-84}>SITE:     PODKAMENNAYA TUNGUSKA</text>
              <text x={-246} y={-44}>ENERGY:   UP TO 15 MEGATONS</text>
              <text x={-246} y={-4}>DAMAGE:   ~2,000 KM² • NO CRATER</text>
              <text x={-246} y={36}>LEGACY:   INT&apos;L ASTEROID DAY</text>
            </g>
            <line x1={-246} y1={58} x2={246} y2={58} stroke="#bfb29a" strokeWidth={2} strokeDasharray="8 6" />

            {/* Stamp 1: ASTEROID? */}
            <g transform={`translate(-124,114) rotate(-4.5) scale(${stamp1Scale})`} opacity={stamp1In}>
              <rect x={-124} y={-34} width={248} height={68} rx={8} fill={CREAM} fillOpacity={0.9} stroke={RED} strokeWidth={5.5} />
              <text y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={RED} letterSpacing={2.5}>
                ASTEROID?
              </text>
            </g>

            {/* Stamp 2: COMET? */}
            <g transform={`translate(132,114) rotate(3.8) scale(${stamp2Scale})`} opacity={stamp2In}>
              <rect x={-114} y={-34} width={228} height={68} rx={8} fill={CREAM} fillOpacity={0.9} stroke="#0f2c36" strokeWidth={5.5} />
              <text y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill="#0f2c36" letterSpacing={3}>
                COMET?
              </text>
            </g>

            {/* Bottom Summary Banner: STILL UNKNOWN */}
            <g transform="translate(0,206) rotate(0.8)" opacity={unknownBannerIn}>
              <rect x={-254} y={-40} width={508} height={80} rx={8} fill="#0d2229" stroke={GOLD} strokeWidth={4} />
              <text y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={GOLD} letterSpacing={3.5}>
                STILL UNKNOWN
              </text>
              <text y={25} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={CREAM} letterSpacing={1.6}>
                SIZE, ORIGIN &amp; MAKEUP UNCONFIRMED
              </text>
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="archive" fogOpacity={0.18} fogY={830} />

        <DateStamp line1="ARCHIVE NOTES" line2="CASE FILE — TUNGUSKA" />

        {/* Text: STILL UNKNOWN */}
        <g opacity={unknownTopOp}>
          <BigText y={248} text="STILL UNKNOWN" size={46} color={GOLD} />
        </g>

        {/* Key Open Question: WHAT REALLY EXPLODED ABOVE TUNGUSKA? */}
        <g opacity={questionOp}>
          <BigText y={226} text="WHAT REALLY EXPLODED" size={36} color={CREAM} />
          <BigText y={274} text="ABOVE TUNGUSKA?" size={40} color={GOLD} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (79.5 - 87.0s | frames 2385 - 2610): END CARD
// Thirteenth drawer opening gold light, Siberian pine forest behind,
// SUBSCRIBE TO OPEN THE NEXT DRAWER CTA.
// Camera: Gentle right-to-left drift (+28 -> -28), downward settle (-14 -> +14), dolly-in (-0.01 -> +0.07)
// ============================================================================
const Scene6EndCard = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2385, 2396], [0, 1], clamp);
  const cam = makeCam(frame, 2385, 2610, 28, -28, -14, 14, -0.01, 0.07);

  const qIn = interpolate(frame, [2394, 2422], [0, 1], clamp);
  const drawerSlide = interpolate(frame, [2404, 2528], [0, 1], clamp);
  const ctaIn = interpolate(frame, [2420, 2454], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={565} moonY={170} moonR={40} mode="dawn" horizonY={770} />
        <MidTaigaLayer cam={cam} frame={frame} baseY={810} rimTint="#2f6369" />

        {/* Main layer (1.0x): Signature Thirteenth Drawer cabinet motif + subtle fireball sky echo */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <g opacity={0.34}>
            <FireballStreak x0={110} y0={400} x1={590} y1={505} progress={0.86} frame={frame} scale={0.78} />
          </g>

          <g transform="translate(360,645)">
            {/* Cabinet outer housing */}
            <rect x={-236} y={-146} width={472} height={292} rx={10} fill="#091a21" stroke="#36656e" strokeWidth={4} />
            <rect x={-216} y={-126} width={432} height={252} rx={4} fill="#030b0f" />

            {/* Warm golden mystery light rising out of the opening drawer */}
            <polygon
              points={`-200,${-28 + drawerSlide * 22} 200,${-28 + drawerSlide * 22} 274,-236 -274,-236`}
              fill="url(#tgDrawerGlow)"
              opacity={0.28 + 0.72 * drawerSlide}
            />

            {/* Manila case file peeking out inside the drawer */}
            <g transform={`translate(0,${-42 - drawerSlide * 26})`}>
              <path d="M-164,34 L-164,-28 L120,-28 L138,-10 L164,-10 L164,34 Z" fill={CREAM} opacity={0.92} />
              <text x={-148} y={-4} fontFamily={MONO} fontWeight={900} fontSize={15} fill="#10242c">
                EP. 34 — THE SKY EXPLODED
              </text>
            </g>

            {/* Sliding Drawer #13 front panel */}
            <g transform={`translate(0,${drawerSlide * 46})`}>
              <polygon points="-208,-46 -188,-92 188,-92 208,-46" fill="#102932" stroke="#42767f" strokeWidth={2.5} />
              <rect x={-212} y={-46} width={424} height={154} rx={6} fill="#0c2029" stroke={GOLD} strokeWidth={3.5} />
              <rect x={-196} y={-32} width={392} height={126} rx={4} fill="#08171e" stroke="#2c5761" strokeWidth={2} />

              {/* Brass label holder */}
              <rect x={-94} y={-16} width={188} height={42} rx={4} fill="#142f38" stroke={GOLD} strokeWidth={2.5} />
              <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={GOLD} letterSpacing={3}>
                DRAWER 13
              </text>

              {/* Brass drawer pull handle */}
              <path
                d="M-46,56 Q0,84 46,56"
                fill="none"
                stroke={GOLD}
                strokeWidth={8}
                strokeLinecap="round"
              />
              <circle cx={-48} cy={56} r={7} fill={CREAM} stroke={GOLD} strokeWidth={2} />
              <circle cx={48} cy={56} r={7} fill={CREAM} stroke={GOLD} strokeWidth={2} />
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="taiga" fogOpacity={0.22} fogY={825} />

        <DateStamp line1="THE THIRTEENTH DRAWER" line2="EPISODE 34 — THE SKY EXPLODED" />

        {/* Closing Question */}
        <g opacity={qIn}>
          <BigText y={260} text="WHAT REALLY EXPLODED" size={38} color={CREAM} />
          <BigText y={322} text="ABOVE TUNGUSKA?" size={40} color={GOLD} />
        </g>

        {/* CTA Banner */}
        <g transform="translate(360,910)" opacity={ctaIn}>
          <rect x={-286} y={-52} width={572} height={106} rx={12} fill="#081a21" fillOpacity={0.92} stroke={RED} strokeWidth={4} />
          <text y={-8} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={30} fill={CREAM} letterSpacing={2}>
            SUBSCRIBE TO OPEN
          </text>
          <text y={34} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={GOLD} letterSpacing={3}>
            THE NEXT DRAWER
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// Word-by-word captions at bottom (current/spoken words highlighted gold, matching reference verbatim)
const Captions = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  let active = -1;
  PHRASES.forEach(([a, b], i) => {
    if (t >= WORDS[a][1] - 0.04 && t <= WORDS[b - 1][2] + 0.22) active = i;
  });
  if (active < 0) return null;
  const [a, b] = PHRASES[active];
  const slice = WORDS.slice(a, b);
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 108}}>
      <div
        style={{
          maxWidth: 660,
          textAlign: 'center',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          fontFamily: 'Arial, Helvetica, sans-serif',
          fontWeight: 900,
          fontSize: 47,
          lineHeight: 1.25,
          textTransform: 'uppercase',
        }}
      >
        {slice.map(([w, s], i) => {
          const next = slice[i + 1]?.[0] || '';
          const tight =
            next.startsWith(',') ||
            next.startsWith('-') ||
            next.startsWith("'") ||
            next.startsWith('.');
          return (
            <span
              key={i}
              style={{
                color: t >= s - 0.03 ? GOLD : '#f4f6f9',
                textShadow: '0 3px 0 #000, 2px 0 0 #000, -2px 0 0 #000, 0 -2px 0 #000',
                marginRight: tight ? 0 : 12,
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const ZelvaTunguska = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#020b10'}}>
      <SharedDefs />
      <Audio src={staticFile('narration-tunguska.mp3')} />
      {frame < 262 && <Scene1Hook />}
      {frame >= 245 && frame < 762 && <Scene2Morning />}
      {frame >= 745 && frame < 1232 && <Scene3Blast />}
      {frame >= 1215 && frame < 1932 && <Scene4Kulik />}
      {frame >= 1915 && frame < 2402 && <Scene5ArchiveNotes />}
      {frame >= 2385 && <Scene6EndCard />}
      <Captions />
    </AbsoluteFill>
  );
};
