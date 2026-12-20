import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_hessdalen';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep28 VALLEY LIGHTS — The Hessdalen Lights (85s, 2550 frames @30fps)
// Night File 2.5D parallax edition: deep blue-teal Norwegian valley night, cream/gold/red accents,
// glowing white/yellow/red orbs with soft halos (slow pulse only), monospace date stamps,
// deep layered parallax in every beat (0.15x / 0.45x / 1.0x / 1.72x / 1.95x),
// clean two-arm/two-leg distant observer silhouettes, zero flicker, overlapping crossfades (never a black frame).
// Beats (frames):
//   1 Hook (0.0 - 7.7s):             0 - 230
//   2 Peak (7.2 - 30.3s):          215 - 910
//   3 Instruments (29.8 - 43.7s):  895 - 1310
//   4 Theories (43.2 - 68.7s):    1295 - 2060
//   5 Misidentified (68.2 - 77.7):2045 - 2330
//   6 Archive Notes (77.2 - 82.0):2315 - 2460
//   7 End Card (81.5 - 85.0s):    2445 - 2550

const RED = '#e11d2e';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
const TEAL = '#3fa3b8';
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
      {/* Deep blue-teal Norwegian valley night sky */}
      <linearGradient id="nfSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#020710" />
        <stop offset="36%" stopColor="#061626" />
        <stop offset="70%" stopColor="#0c283d" />
        <stop offset="100%" stopColor="#163e54" />
      </linearGradient>
      {/* Slightly luminous valley surge night sky */}
      <linearGradient id="nfValleySurgeSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#030a16" />
        <stop offset="40%" stopColor="#092033" />
        <stop offset="74%" stopColor="#12364d" />
        <stop offset="100%" stopColor="#1f5066" />
      </linearGradient>
      {/* Deep midnight sky for archive / instrumentation */}
      <linearGradient id="nfDeepNightSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#02050c" />
        <stop offset="50%" stopColor="#061221" />
        <stop offset="100%" stopColor="#0f2438" />
      </linearGradient>
      {/* Subtle Nordic night mist / soft aurora veil */}
      <linearGradient id="nfAuroraVeil" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#2b7e91" stopOpacity="0" />
        <stop offset="32%" stopColor="#3fa3b8" stopOpacity="0.16" />
        <stop offset="68%" stopColor="#5cc7ba" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#2b7e91" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="nfHorizonHaze" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#2f667d" stopOpacity="0" />
        <stop offset="52%" stopColor="#46859c" stopOpacity="0.26" />
        <stop offset="100%" stopColor="#0a1c2e" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="nfFogBand" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#85b5c9" stopOpacity="0" />
        <stop offset="28%" stopColor="#a9d1e0" stopOpacity="0.78" />
        <stop offset="72%" stopColor="#8ebbd0" stopOpacity="0.7" />
        <stop offset="100%" stopColor="#85b5c9" stopOpacity="0" />
      </linearGradient>
      {/* Far snow-dusted Norwegian mountain slope */}
      <linearGradient id="nfMountainFar" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#153247" />
        <stop offset="48%" stopColor="#0b1f30" />
        <stop offset="100%" stopColor="#06121f" />
      </linearGradient>
      {/* Mid pine-forested valley hillside */}
      <linearGradient id="nfMountainMid" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0b2030" />
        <stop offset="58%" stopColor="#061421" />
        <stop offset="100%" stopColor="#030a12" />
      </linearGradient>
      {/* Hesja River dark reflective water */}
      <linearGradient id="nfRiverGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#174059" />
        <stop offset="48%" stopColor="#0d293d" />
        <stop offset="100%" stopColor="#061422" />
      </linearGradient>
      {/* Valley meadow / snow-frosted floor */}
      <linearGradient id="nfValleyFloor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0d2433" />
        <stop offset="50%" stopColor="#081824" />
        <stop offset="100%" stopColor="#030a12" />
      </linearGradient>
      {/* Cross-section rock strata (geological battery slopes) */}
      <linearGradient id="nfStrataLeft" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#17384d" />
        <stop offset="45%" stopColor="#102536" />
        <stop offset="100%" stopColor="#07121c" />
      </linearGradient>
      <linearGradient id="nfStrataRight" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#262e3d" />
        <stop offset="45%" stopColor="#181f2b" />
        <stop offset="100%" stopColor="#090e17" />
      </linearGradient>
      {/* Quartz crystal translucent facet gradient */}
      <linearGradient id="nfQuartzGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#e8f8ff" stopOpacity="0.92" />
        <stop offset="45%" stopColor="#77c7db" stopOpacity="0.68" />
        <stop offset="100%" stopColor="#1b546b" stopOpacity="0.82" />
      </linearGradient>
      {/* Radar scan cone */}
      <linearGradient id="nfRadarBeam" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#5ed6e8" stopOpacity="0.46" />
        <stop offset="55%" stopColor="#3fa3b8" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#3fa3b8" stopOpacity="0" />
      </linearGradient>
      {/* Archive wall background */}
      <linearGradient id="nfWallGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#091524" />
        <stop offset="55%" stopColor="#0d1f33" />
        <stop offset="100%" stopColor="#060d18" />
      </linearGradient>
      {/* Drawer glow */}
      <linearGradient id="nfDrawerGlow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd21f" stopOpacity="0.82" />
        <stop offset="45%" stopColor="#ffb833" stopOpacity="0.26" />
        <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
      </linearGradient>
      {/* Luminous orb trails */}
      <linearGradient id="nfTrailGold" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#fff2c2" stopOpacity="0" />
        <stop offset="65%" stopColor="#ffd21f" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0.92" />
      </linearGradient>
      <linearGradient id="nfTrailRed" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#e11d2e" stopOpacity="0" />
        <stop offset="68%" stopColor="#ff4d5a" stopOpacity="0.52" />
        <stop offset="100%" stopColor="#ffd6d9" stopOpacity="0.92" />
      </linearGradient>
      {/* Soft radial orb halos (white / yellow-gold / red) */}
      <radialGradient id="nfOrbWhite" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
        <stop offset="22%" stopColor="#dff4ff" stopOpacity="0.62" />
        <stop offset="52%" stopColor="#77c3db" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#3fa3b8" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfOrbGold" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fffbe6" stopOpacity="0.98" />
        <stop offset="24%" stopColor="#ffd21f" stopOpacity="0.66" />
        <stop offset="55%" stopColor="#e89a25" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#b86b14" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfOrbRed" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffe8ea" stopOpacity="0.96" />
        <stop offset="22%" stopColor="#ff3b4a" stopOpacity="0.7" />
        <stop offset="56%" stopColor="#e11d2e" stopOpacity="0.24" />
        <stop offset="100%" stopColor="#8a0d19" stopOpacity="0" />
      </radialGradient>
      {/* Dusty plasma close-up core */}
      <radialGradient id="nfPlasmaCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
        <stop offset="28%" stopColor="#ffe580" stopOpacity="0.82" />
        <stop offset="58%" stopColor="#48b9cc" stopOpacity="0.34" />
        <stop offset="82%" stopColor="#1e617a" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#0c283d" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfMoonHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#e3f3ff" stopOpacity="0.42" />
        <stop offset="40%" stopColor="#7cb4cc" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#4c849e" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfLampPool" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffd27d" stopOpacity="0.38" />
        <stop offset="50%" stopColor="#ffaa3b" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#ffaa3b" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfVig" cx="50%" cy="46%" r="76%">
        <stop offset="56%" stopColor="#000000" stopOpacity="0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.64" />
      </radialGradient>
      <filter id="nfFgBlur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3.2" />
      </filter>
      <filter id="nfFogSoft" x="-20%" y="-45%" width="140%" height="190%">
        <feGaussianBlur stdDeviation="10" />
      </filter>
    </defs>
  </svg>
);

// Softly pulsing Hessdalen Orb (white | gold | red) — slow smooth sin pulse only, NEVER flickers
const ValleyOrb = ({x, y, r = 18, color = 'gold', frame = 0, phase = 0, opacity = 1}) => {
  const pulse = 1 + Math.sin(frame * 0.048 + phase) * 0.08;
  const haloR = r * 4.4 * pulse;
  const grad =
    color === 'red' ? 'url(#nfOrbRed)' : color === 'white' ? 'url(#nfOrbWhite)' : 'url(#nfOrbGold)';
  const coreFill =
    color === 'red' ? '#fff0f2' : color === 'white' ? '#ffffff' : '#fffbe0';
  const rimStroke =
    color === 'red' ? '#ff4d5a' : color === 'white' ? '#bde8ff' : GOLD;

  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      <circle r={haloR} fill={grad} opacity={0.92} />
      <circle r={r * 1.9 * pulse} fill={grad} opacity={0.78} />
      <circle r={r * 1.15} fill={rimStroke} opacity={0.42} />
      <circle r={r * 0.72} fill={coreFill} />
    </g>
  );
};

// Reusable Norwegian Spruce / Pine silhouette
const NordicPine = ({x, y, h = 190, w = 68, fill = '#040e18', stroke = '#163245'}) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={-3.5} y={-h * 0.24} width={7} height={h * 0.26} fill={fill} />
    <polygon
      points={`0,${-h} ${-w * 0.26},${-h * 0.68} ${-w * 0.14},${-h * 0.68} ${-w * 0.42},${-h * 0.38} ${-w * 0.24},${-h * 0.38} ${-w * 0.56},${-h * 0.12} ${w * 0.56},${-h * 0.12} ${w * 0.24},${-h * 0.38} ${w * 0.42},${-h * 0.38} ${w * 0.14},${-h * 0.68} ${w * 0.26},${-h * 0.68}`}
      fill={fill}
      stroke={stroke}
      strokeWidth={1.3}
    />
  </g>
);

// Small Norwegian timber farmhouse / barn with warm amber window glow
const NorwegianFarmhouse = ({x, y, s = 1, flip = false}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
    {/* Warm ambient glow around lit farmhouse */}
    <ellipse cx={0} cy={-24} rx={78} ry={34} fill="url(#nfLampPool)" opacity={0.55} />
    {/* Main timber house */}
    <rect x={-48} y={-44} width={66} height={44} fill="#0c1d2c" stroke="#2d5169" strokeWidth={1.8} />
    <polygon points="-56,-44 -15,-74 26,-44" fill="#132b3e" stroke="#47728c" strokeWidth={2} />
    {/* Chimney */}
    <rect x={4} y={-72} width={9} height={22} fill="#0a1824" stroke="#2c4c63" strokeWidth={1.4} />
    {/* Warm lit farmhouse windows */}
    <rect x={-36} y={-32} width={14} height={14} rx={1} fill="#ffd98a" opacity={0.88} />
    <rect x={-12} y={-32} width={14} height={14} rx={1} fill="#ffd98a" opacity={0.82} />
    <rect x={-22} y={-14} width={10} height={14} fill="#704724" opacity={0.8} />
    {/* Adjacent dark-red Nordic barn */}
    <rect x={24} y={-34} width={44} height={34} fill="#26141d" stroke="#592836" strokeWidth={1.6} />
    <polygon points="18,-34 46,-56 74,-34" fill="#172b3b" stroke="#3c627a" strokeWidth={1.6} />
    <rect x={38} y={-24} width={12} height={10} fill="#ffcf70" opacity={0.58} />
  </g>
);

// Clean anatomically correct distant observer silhouette (strictly 2 arms + 2 legs)
const ObserverSilhouette = ({
  x = 0,
  y = 0,
  s = 0.55,
  armL = 14,
  armR = -18,
  lookUp = false,
  opacity = 1,
}) => {
  const fill = '#050e18';
  const stroke = 'rgba(156,204,224,0.46)';
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <ellipse cx={0} cy={4} rx={26} ry={6} fill="#02060c" opacity={0.58} />
      {/* Two distinct legs */}
      <g transform="translate(-9,-78)">
        <rect x={-6.5} y={0} width={13} height={74} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
        <ellipse cx={2} cy={76} rx={10} ry={4.5} fill="#030810" stroke={stroke} strokeWidth={1.5} />
      </g>
      <g transform="translate(9,-78)">
        <rect x={-6.5} y={0} width={13} height={74} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
        <ellipse cx={2} cy={76} rx={10} ry={4.5} fill="#030810" stroke={stroke} strokeWidth={1.5} />
      </g>
      {/* Left arm */}
      <g transform={`translate(-20,-138) rotate(${armL})`}>
        <rect x={-5.5} y={0} width={11} height={56} rx={5.5} fill={fill} stroke={stroke} strokeWidth={1.8} />
        <circle cx={0} cy={58} r={5.2} fill={fill} stroke={stroke} strokeWidth={1.5} />
      </g>
      {/* Right arm */}
      <g transform={`translate(20,-138) rotate(${armR})`}>
        <rect x={-5.5} y={0} width={11} height={56} rx={5.5} fill={fill} stroke={stroke} strokeWidth={1.8} />
        <circle cx={0} cy={58} r={5.2} fill={fill} stroke={stroke} strokeWidth={1.5} />
      </g>
      {/* Winter jacket torso */}
      <path d="M-22,-146 Q0,-154 22,-146 L25,-74 L-25,-74 Z" fill={fill} stroke={stroke} strokeWidth={2.2} />
      {/* Neck & head (slightly tilted up if looking at valley lights) */}
      <rect x={-5} y={-160} width={10} height={14} fill={fill} />
      <g transform={lookUp ? 'translate(0,-176) rotate(-14)' : 'translate(0,-176)'}>
        <circle cx={0} cy={0} r={18} fill={fill} stroke={stroke} strokeWidth={2.2} />
      </g>
    </g>
  );
};

// FAR LAYER (0.15x): Overscanned Norwegian valley night sky, static stars (zero flicker),
// subtle Nordic sky veil, slow clouds, and distant snow-ridged mountains framing the U-valley
const FarSkyLayer = ({
  cam,
  frame,
  moonX = 560,
  moonY = 205,
  moonR = 42,
  mode = 'valley', // 'valley' | 'surge' | 'night'
  showMoon = true,
  showMountains = true,
  valleyBaseY = 740,
}) => {
  const cloud1 = ((frame * 0.24) % 1360) - 260;
  const cloud2 = ((frame * 0.16 + 640) % 1360) - 260;
  const auroraDrift = Math.sin(frame * 0.022) * 34;
  const skyGrad =
    mode === 'surge' ? 'url(#nfValleySurgeSky)' : mode === 'night' ? 'url(#nfDeepNightSky)' : 'url(#nfSky)';
  const cloudFill = mode === 'night' ? '#0b1829' : '#10283d';
  const cloudRim = mode === 'night' ? '#1f3954' : '#2d5873';
  const starOp = mode === 'night' ? 0.88 : 0.78;

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      <rect x={-260} y={-220} width={1240} height={1720} fill={skyGrad} />

      {/* Static starfield across the Norwegian night sky (never flickers) */}
      <g opacity={starOp}>
        {Array.from({length: 96}).map((_, i) => {
          const sx = -200 + rnd(i, 11) * 1120;
          const sy = -140 + rnd(i, 12) * 660;
          const r = 0.7 + rnd(i, 13) * 1.4;
          const baseOp = 0.24 + rnd(i, 15) * 0.58;
          return <circle key={i} cx={sx} cy={sy} r={r} fill="#d6f0ff" opacity={baseOp} />;
        })}
      </g>

      {/* Subtle slow-drifting Nordic sky ribbon */}
      <path
        d={`M${-240 + auroraDrift},260 Q140,180 390,235 Q670,290 980,195 L980,310 Q660,390 380,335 Q120,285 ${-240 + auroraDrift},360 Z`}
        fill="url(#nfAuroraVeil)"
        opacity={mode === 'night' ? 0.5 : 0.85}
      />

      {/* Pale Nordic moon */}
      {showMoon && (
        <g transform={`translate(${moonX},${moonY})`}>
          <circle r={moonR * 3.0} fill="url(#nfMoonHalo)" opacity={0.85} />
          <circle r={moonR} fill="#e2eff7" opacity={0.82} />
          <circle cx={-moonR * 0.24} cy={-moonR * 0.16} r={moonR * 0.22} fill="#adc7d6" opacity={0.3} />
          <circle cx={moonR * 0.24} cy={moonR * 0.2} r={moonR * 0.16} fill="#adc7d6" opacity={0.25} />
        </g>
      )}

      {/* Slow drifting valley night clouds */}
      <g opacity={0.52}>
        {[
          {x: cloud1, y: 235, s: 1.04},
          {x: cloud1 - 1360, y: 235, s: 1.04},
          {x: cloud2, y: 375, s: 0.96},
          {x: cloud2 - 1360, y: 375, s: 0.96},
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

      {/* Far Norwegian mountain range forming the deep Hessdalen U-valley */}
      {showMountains && (
        <g>
          {/* Distant center pass peaks */}
          <path
            d={`M-260,${valleyBaseY} L-140,${valleyBaseY - 310} L20,${valleyBaseY - 210} L165,${valleyBaseY - 120} L285,${valleyBaseY - 165} L370,${valleyBaseY - 105} L475,${valleyBaseY - 175} L590,${valleyBaseY - 120} L740,${valleyBaseY - 295} L960,${valleyBaseY - 350} L1060,${valleyBaseY} L1060,1480 L-260,1480 Z`}
            fill="url(#nfMountainFar)"
            stroke="#2a536e"
            strokeWidth={2}
          />
          {/* Subtle snow-dusted ridge highlights */}
          <path
            d={`M-140,${valleyBaseY - 310} L-76,${valleyBaseY - 252} L-108,${valleyBaseY - 235} L-168,${valleyBaseY - 262} Z`}
            fill="#6da4bf"
            opacity={0.28}
          />
          <path
            d={`M740,${valleyBaseY - 295} L805,${valleyBaseY - 245} L764,${valleyBaseY - 228} L710,${valleyBaseY - 255} Z`}
            fill="#6da4bf"
            opacity={0.32}
          />
          <path
            d={`M475,${valleyBaseY - 175} L522,${valleyBaseY - 140} L490,${valleyBaseY - 134} L454,${valleyBaseY - 150} Z`}
            fill="#6da4bf"
            opacity={0.22}
          />
          {/* Valley atmospheric mist */}
          <rect x={-260} y={valleyBaseY - 110} width={1240} height={220} fill="url(#nfHorizonHaze)" />
        </g>
      )}
    </ParallaxLayer>
  );
};

// MID LAYER (0.45x): Hessdalen pine-covered valley slopes, timber farmhouses & winding Hesja River
const MidValleyLayer = ({
  cam,
  frame,
  baseY = 760,
  showFarmhouses = true,
  showRiver = true,
  reflectColor = 'gold',
}) => {
  const shimmer = Math.sin(frame * 0.045) * 6;
  const refFill = reflectColor === 'red' ? '#ff707c' : reflectColor === 'white' ? '#d4f2ff' : '#ffe08a';

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.MID}>
      {/* Left & Right steep boreal valley slopes */}
      <path
        d={`M-320,${baseY - 175} Q-80,${baseY - 110} 150,${baseY - 18} L325,${baseY + 42} L-320,${baseY + 42} Z`}
        fill="url(#nfMountainMid)"
        stroke="#1b3c52"
        strokeWidth={2}
      />
      <path
        d={`M1060,${baseY - 190} Q790,${baseY - 120} 565,${baseY - 22} L385,${baseY + 42} L1060,${baseY + 42} Z`}
        fill="url(#nfMountainMid)"
        stroke="#1b3c52"
        strokeWidth={2}
      />

      {/* Midground pine forest silhouettes hugging both valley flanks */}
      {[
        {x: -175, y: baseY - 115, h: 135, w: 48},
        {x: -95, y: baseY - 82, h: 120, w: 44},
        {x: -18, y: baseY - 52, h: 112, w: 40},
        {x: 68, y: baseY - 22, h: 102, w: 38},
        {x: 145, y: baseY + 2, h: 94, w: 34},
        {x: 560, y: baseY + 4, h: 92, w: 34},
        {x: 642, y: baseY - 20, h: 106, w: 38},
        {x: 725, y: baseY - 50, h: 118, w: 44},
        {x: 818, y: baseY - 86, h: 130, w: 48},
        {x: 910, y: baseY - 120, h: 142, w: 52},
      ].map((p, idx) => (
        <NordicPine key={idx} x={p.x} y={p.y} h={p.h} w={p.w} fill="#05111d" stroke="#163144" />
      ))}

      {/* Valley meadow floor */}
      <rect x={-320} y={baseY + 22} width={1380} height={640} fill="url(#nfValleyFloor)" />

      {/* Winding Hesja River flowing down the valley center */}
      {showRiver && (
        <g>
          <path
            d={`M352,${baseY + 22} Q396,${baseY + 70} 335,${baseY + 135} Q275,${baseY + 205} 375,${baseY + 285} Q475,${baseY + 370} 320,${baseY + 490} L495,${baseY + 490} Q590,${baseY + 360} 472,${baseY + 272} Q368,${baseY + 195} 404,${baseY + 128} Q438,${baseY + 68} 388,${baseY + 22} Z`}
            fill="url(#nfRiverGrad)"
            stroke="#366a85"
            strokeWidth={2}
          />
          {/* Soft reflected orb light ripples across the Hesja River */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <ellipse
              key={i}
              cx={368 + Math.sin(i * 1.15) * 28 + shimmer * (i % 2 ? 0.6 : -0.6)}
              cy={baseY + 58 + i * 44}
              rx={16 + i * 7}
              ry={2.8}
              fill={refFill}
              opacity={0.42 - i * 0.05}
            />
          ))}
        </g>
      )}

      {/* Small Norwegian farmhouses & barns nestled along the valley banks */}
      {showFarmhouses && (
        <g>
          <NorwegianFarmhouse x={182} y={baseY + 76} s={0.95} />
          <NorwegianFarmhouse x={574} y={baseY + 62} s={0.76} flip />
        </g>
      )}
    </ParallaxLayer>
  );
};

// FOREGROUND LAYER (1.72x blurred framing pines/rocks + 1.95x valley mist drifting in front)
const ForegroundLayer = ({
  cam,
  frame,
  mode = 'pines',
  fogOpacity = 0.24,
  fogY = 795,
}) => {
  const fogX1 = -340 + ((frame * 1.25) % 1560);
  const fogX2 = -340 + ((frame * 0.85 + 760) % 1560);
  const fogX3 = 1180 - ((frame * 1.02 + 420) % 1560);

  return (
    <>
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        <g filter="url(#nfFgBlur)" opacity={0.92}>
          {mode === 'pines' && (
            <g>
              {/* Overhanging blurred Nordic spruce boughs in upper corners */}
              <path d="M-280,-120 L165,-120 Q72,42 -58,118 L-280,160 Z" fill="#02070f" opacity={0.86} />
              <path d="M1000,-120 L555,-120 Q648,40 778,116 L1000,158 Z" fill="#02070f" opacity={0.86} />
              {/* Blurred foreground pines & mossy valley boulders below */}
              <NordicPine x={-64} y={1310} h={420} w={165} fill="#02060d" stroke="none" />
              <NordicPine x={784} y={1320} h={440} w={175} fill="#02060d" stroke="none" />
              <path d="M-320,1500 L-320,1045 Q-110,985 110,1110 L175,1500 Z" fill="#02070f" />
              <path d="M1040,1500 L1040,1035 Q830,980 610,1110 L545,1500 Z" fill="#02070f" />
            </g>
          )}
          {mode === 'ridge' && (
            <g>
              {/* Rocky hillside framing edges for instrument station / observation ridge */}
              <NordicPine x={-82} y={1290} h={380} w={155} fill="#02060e" stroke="none" />
              <NordicPine x={802} y={1300} h={390} w={160} fill="#02060e" stroke="none" />
              <path d="M-320,1500 L-320,1075 L155,1135 L205,1500 Z" fill="#02060d" />
              <path d="M1040,1500 L1040,1065 L565,1135 L515,1500 Z" fill="#02060d" />
            </g>
          )}
          {mode === 'archive' && (
            <g>
              <rect x={-310} y={-120} width={255} height={1580} fill="#02060d" opacity={0.86} />
              <rect x={775} y={-120} width={255} height={1580} fill="#02060d" opacity={0.86} />
              <path d="M-320,1500 L-320,1075 L185,1140 L235,1500 Z" fill="#02060d" />
              <path d="M1040,1500 L1040,1070 L540,1140 L485,1500 Z" fill="#02060d" />
            </g>
          )}
        </g>
      </ParallaxLayer>

      {/* Valley mist crossing in front of subject (1.95x depth) */}
      {fogOpacity > 0.01 && (
        <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
          <g filter="url(#nfFogSoft)">
            <ellipse cx={fogX1} cy={fogY} rx={350} ry={48} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX1 - 1560} cy={fogY} rx={350} ry={48} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX2} cy={fogY + 124} rx={400} ry={58} fill="url(#nfFogBand)" opacity={fogOpacity * 0.82} />
            <ellipse cx={fogX2 - 1560} cy={fogY + 124} rx={400} ry={58} fill="url(#nfFogBand)" opacity={fogOpacity * 0.82} />
            <ellipse cx={fogX3} cy={fogY - 96} rx={280} ry={34} fill="url(#nfFogBand)" opacity={fogOpacity * 0.58} />
          </g>
        </ParallaxLayer>
      )}
    </>
  );
};

// Monospace Night File DateStamp
const DateStamp = ({line1, line2, opacity = 1}) => (
  <g opacity={opacity} fontFamily={MONO} fontWeight={700}>
    <text x={44} y={96} fontSize={30} fill={CREAM} letterSpacing={2}>{line1}</text>
    <text x={44} y={136} fontSize={22} fill="#9ec2d4" letterSpacing={2}>{line2}</text>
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
    stroke="#040812"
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
    <rect width={720} height={1280} fill="url(#nfVig)" />
  </g>
);

// ============================================================================
// BEAT 1 (0 - 7.7s | frames 0 - 230): HOOK
// Dark Norwegian valley, single glowing orb slowly rising over farmhouses,
// VALLEY LIGHTS big title.
// Camera: Left-to-right pan (-54 -> +54), gentle upward tilt (+18 -> -16), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene1Hook = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [218, 230], [1, 0], clamp);
  const cam = makeCam(frame, 0, 230, -54, 54, 18, -16, -0.02, 0.09);

  const titleIn = interpolate(frame, [10, 36], [0, 1], clamp);
  const titleScale = interpolate(frame, [10, 40], [1.14, 1], clamp);
  const subIn = interpolate(frame, [38, 66], [0, 1], clamp);

  // Single glowing orb rising steadily above the quiet Norwegian farmhouses
  const orbT = smoothGlide(interpolate(frame, [6, 224], [0, 1], clamp));
  const orbX = 342 + Math.sin(frame * 0.032) * 18;
  const orbY = 742 - orbT * 215;
  const orbGlowBoost = 0.72 + orbT * 0.28;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={575} moonY={210} moonR={40} mode="valley" valleyBaseY={735} />
        <MidValleyLayer cam={cam} frame={frame} baseY={745} showFarmhouses showRiver reflectColor="gold" />

        {/* Main layer (1.0x): Closer valley timber fence, farmhouses glow, single rising orb */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Soft golden spill from rising orb onto the valley mist below */}
          <ellipse cx={orbX} cy={835} rx={170} ry={46} fill="url(#nfOrbGold)" opacity={0.28 * orbGlowBoost} />

          {/* Wooden Norwegian valley pasture fence in lower midground */}
          <g transform="translate(0,955)" stroke="#1b364a" strokeWidth={3}>
            <line x1={-260} y1={0} x2={980} y2={0} />
            <line x1={-260} y1={24} x2={980} y2={24} />
            {Array.from({length: 18}).map((_, i) => (
              <rect key={i} x={-220 + i * 74} y={-14} width={7} height={58} fill="#0c1d2c" stroke="#26475e" strokeWidth={1.5} />
            ))}
          </g>

          {/* Subtle trail beneath the rising orb */}
          <line
            x1={orbX}
            y1={orbY + 18}
            x2={orbX}
            y2={Math.min(760, orbY + 125)}
            stroke={GOLD}
            strokeWidth={3}
            opacity={0.22}
          />

          {/* Single luminous white-gold orb rising over the farmhouses */}
          <ValleyOrb x={orbX} y={orbY} r={22} color="gold" frame={frame} phase={0.4} opacity={orbGlowBoost} />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="pines" fogOpacity={0.28} fogY={805} />

        <DateStamp line1="SINCE THE 1930s" line2="CENTRAL NORWAY • 12 KM VALLEY" />

        {/* Big Title: VALLEY LIGHTS */}
        <g transform={`translate(360,288) scale(${titleScale}) translate(-360,-288)`} opacity={titleIn}>
          <text
            x={360}
            y={284}
            textAnchor="middle"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight={900}
            fontSize={72}
            letterSpacing={3}
            fill={GOLD}
            stroke="#040812"
            strokeWidth={10}
            style={{paintOrder: 'stroke'}}
          >
            VALLEY LIGHTS
          </text>
        </g>
        <text
          x={360}
          y={338}
          textAnchor="middle"
          fontFamily={MONO}
          fontWeight={700}
          fontSize={23}
          letterSpacing={3}
          fill={CREAM}
          opacity={subIn}
        >
          HESSDALEN • UNEXPLAINED PHENOMENON
        </text>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (7.2 - 30.3s | frames 215 - 910): PEAK SURGE 1981-1984
// White, yellow, and red orbs hovering & racing across the valley sky,
// framed hessdalen-sim.jpg photo card mid-beat, DateStamp 1981-1984 / HESSDALEN, NORWAY,
// counter card 15-20 TIMES A WEEK, text THE VALLEY LIT UP.
// Camera: Right-to-left pan (+56 -> -56), gentle downward tilt (-12 -> +14), dolly-in (0 -> +0.08)
// ============================================================================
const Scene2Peak = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 215, 227, 898, 910);
  const cam = makeCam(frame, 215, 910, 56, -56, -12, 14, 0, 0.08);

  // Smooth racing orb sweeping slowly across the valley sky (loops gracefully)
  const raceLoop = ((frame - 215) % 240) / 240;
  const raceX = -140 + smoothGlide(raceLoop) * 1020;
  const raceY = 425 - Math.sin(raceLoop * Math.PI) * 95;
  const raceOp = Math.sin(raceLoop * Math.PI);

  // Second crimson orb gliding lower across valley flanks
  const redLoop = ((frame - 120) % 280) / 280;
  const redX = 860 - smoothGlide(redLoop) * 980;
  const redY = 605 + Math.sin(redLoop * Math.PI * 2) * 28;
  const redOp = Math.sin(redLoop * Math.PI);

  // Framed photo card (hessdalen-sim.jpg) mid-beat (f318 - f536)
  const photoOp = fadeWin(frame, 318, 342, 514, 538);
  const photoZoom = 1.02 + interpolate(frame, [318, 538], [0, 0.08], clamp);
  const photoPanY = interpolate(frame, [318, 538], [-8, 10], clamp);

  // Counter card 15-20 TIMES A WEEK aligned to narration ("15 to 20 times a week" ~ f560-f660)
  const counterOp = fadeWin(frame, 548, 572, 742, 766);
  const counterY = interpolate(frame, [548, 578], [555, 505], clamp) + Math.sin(frame * 0.045) * 3;
  const peakStampIn = interpolate(frame, [602, 626], [0, 1], clamp);
  const peakStampScale = interpolate(frame, [602, 628], [1.38, 1], clamp);

  // Header text THE VALLEY LIT UP
  const headerIn = interpolate(frame, [238, 264], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={195} moonR={38} mode="surge" valleyBaseY={735} />
        <MidValleyLayer cam={cam} frame={frame} baseY={745} showFarmhouses showRiver reflectColor="gold" />

        {/* Main layer (1.0x): Multiple hovering & racing orbs (white, yellow, red) + distant observers */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Racing white-gold orb with smooth luminous motion trail */}
          <g opacity={raceOp}>
            <line
              x1={raceX - 150}
              y1={raceY + 24}
              x2={raceX}
              y2={raceY}
              stroke="url(#nfTrailGold)"
              strokeWidth={5}
              strokeLinecap="round"
            />
            <ValleyOrb x={raceX} y={raceY} r={14} color="white" frame={frame} phase={0.2} />
          </g>

          {/* Gliding red orb with soft crimson trail */}
          <g opacity={redOp}>
            <line
              x1={redX + 125}
              y1={redY - 12}
              x2={redX}
              y2={redY}
              stroke="url(#nfTrailRed)"
              strokeWidth={4.5}
              strokeLinecap="round"
            />
            <ValleyOrb x={redX} y={redY} r={13} color="red" frame={frame} phase={1.7} />
          </g>

          {/* Three hovering white / yellow / red orbs slowly bobbing above the valley */}
          <ValleyOrb
            x={195 + Math.sin(frame * 0.03) * 14}
            y={540 + Math.cos(frame * 0.04) * 12}
            r={16}
            color="white"
            frame={frame}
            phase={0.8}
          />
          <ValleyOrb
            x={370 + Math.cos(frame * 0.028) * 16}
            y={628 + Math.sin(frame * 0.042) * 10}
            r={18}
            color="gold"
            frame={frame}
            phase={2.1}
          />
          <ValleyOrb
            x={548 + Math.sin(frame * 0.034 + 1) * 14}
            y={508 + Math.cos(frame * 0.038) * 12}
            r={14}
            color="red"
            frame={frame}
            phase={3.4}
          />

          {/* Roadside overlook ridge with small distant observer silhouettes watching the lights */}
          <path
            d="M-280,965 Q120,910 385,952 Q670,992 1040,928 L1040,1360 L-280,1360 Z"
            fill="#06121f"
            stroke="#1d3c52"
            strokeWidth={2.5}
          />
          <ObserverSilhouette x={156} y={944} s={0.46} armL={16} armR={-38} lookUp />
          <ObserverSilhouette x={212} y={948} s={0.42} armL={12} armR={-16} lookUp />
          <ObserverSilhouette x={548} y={954} s={0.44} armL={32} armR={-14} lookUp />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="pines" fogOpacity={0.24} fogY={815} />

        <DateStamp line1="1981–1984" line2="HESSDALEN, NORWAY" />

        <BigText y={248} text="THE VALLEY LIT UP" size={46} color={GOLD} opacity={headerIn} />

        {/* Archival Counter Card: 15-20 TIMES A WEEK */}
        <g transform={`translate(360,${counterY}) rotate(-1.2)`} opacity={counterOp}>
          <rect x={-278} y={-136} width={572} height={288} rx={12} fill="#02060d" opacity={0.82} />
          <rect x={-286} y={-144} width={572} height={288} rx={8} fill={CREAM} stroke="#142333" strokeWidth={5} />
          <rect x={-286} y={-144} width={572} height={54} rx={4} fill="#102030" />
          <text x={0} y={-109} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={21} fill={GOLD} letterSpacing={2.5}>
            PEAK SURGE • DEC 1981 – MID 1984
          </text>

          <text x={0} y={-16} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={74} fill={RED} letterSpacing={2}>
            15–20
          </text>
          <text x={0} y={40} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={38} fill="#132230" letterSpacing={3.5}>
            TIMES A WEEK
          </text>
          <line x1={-236} y1={62} x2={236} y2={62} stroke="#b8ae9c" strokeWidth={2} strokeDasharray="8 6" />
          <text x={0} y={102} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={19} fill="#314152" letterSpacing={1.8}>
            WHITE, YELLOW &amp; RED ORBS OVER HESSDALEN
          </text>

          {/* Peak Activity Stamp */}
          <g transform={`translate(160,-64) rotate(10) scale(${peakStampScale})`} opacity={peakStampIn}>
            <rect x={-96} y={-22} width={192} height={44} rx={5} fill={CREAM} fillOpacity={0.88} stroke={RED} strokeWidth={4} />
            <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={21} fill={RED} letterSpacing={2.5}>
              PEAK SURGE
            </text>
          </g>
        </g>

        <Grain frame={frame} />
      </svg>

      {/* Mid-beat Framed Archive Photo Card (hessdalen-sim.jpg, cream border, no simulation label) */}
      <AbsoluteFill
        style={{
          justifyContent: 'flex-start',
          alignItems: 'center',
          paddingTop: 296,
          opacity: photoOp,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            backgroundColor: CREAM,
            padding: '10px 10px 36px 10px',
            borderRadius: 8,
            boxShadow: '0 20px 50px rgba(0,0,0,0.86)',
            transform: 'rotate(-1.3deg)',
          }}
        >
          <div
            style={{
              width: 368,
              height: 414,
              overflow: 'hidden',
              borderRadius: 3,
              backgroundColor: '#06121f',
            }}
          >
            <Img
              src={staticFile('hessdalen-sim.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 48%',
                transform: `translateY(${photoPanY}px) scale(${photoZoom})`,
                filter: 'saturate(0.95) contrast(1.04) brightness(0.95)',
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
              letterSpacing: 2.5,
              color: '#182433',
            }}
          >
            HESSDALEN VALLEY • CENTRAL NORWAY
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 (29.8 - 43.7s | frames 895 - 1310): INSTRUMENTS & FIELD STATIONS
// Measurement station dome, radar/camera tripods, oscilloscope & spectrum graph traces,
// cards PROJECT HESSDALEN 1983 / AMS 1998 / EMBLA, text WATCHED BY INSTRUMENTS.
// Camera: Diagonal push-in Left-to-Right (-42 -> +46), upward tilt (+16 -> -14), dolly-in (-0.03 -> +0.09)
// ============================================================================
const Scene3Instruments = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 895, 907, 1298, 1310);
  const cam = makeCam(frame, 895, 1310, -42, 46, 16, -14, -0.03, 0.09);

  // Program cards entering sequentially with narration
  const card1In = interpolate(frame, [912, 938], [0, 1], clamp);
  const card2In = interpolate(frame, [1062, 1088], [0, 1], clamp);
  const card3In = interpolate(frame, [1192, 1218], [0, 1], clamp);
  const headerIn = interpolate(frame, [908, 934], [0, 1], clamp);

  // Smooth slow radar sweep & oscilloscope phase
  const radarAngle = Math.sin(frame * 0.04) * 24;
  const floatY = Math.sin(frame * 0.045) * 3;
  const orbX = 532 + Math.sin(frame * 0.032) * 16;
  const orbY = 588 + Math.cos(frame * 0.038) * 10;

  // Generate smooth live oscilloscope waveform path (zero flicker)
  const wavePoints = Array.from({length: 44}).map((_, i) => {
    const wx = -252 + i * 11.7;
    const wy =
      Math.sin(i * 0.42 + frame * 0.09) * 16 +
      Math.sin(i * 0.18 - frame * 0.05) * 9;
    return `${i === 0 ? 'M' : 'L'}${wx.toFixed(1)},${wy.toFixed(1)}`;
  }).join(' ');

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={155} moonY={195} moonR={36} mode="night" valleyBaseY={735} />
        <MidValleyLayer cam={cam} frame={frame} baseY={750} showFarmhouses={false} showRiver reflectColor="white" />

        {/* Main layer (1.0x): Hessdalen Automated Measurement Station dome, radar & camera tripods */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          {/* Distant tracked target orb in the night valley sky */}
          <ValleyOrb x={orbX} y={orbY} r={14} color="white" frame={frame} phase={1.1} />

          {/* Subtle optical tracking reticle locked around the orb */}
          <g transform={`translate(${orbX},${orbY})`} stroke={TEAL} strokeWidth={1.8} fill="none" opacity={0.68}>
            <circle r={34} strokeDasharray="8 6" />
            <line x1={-46} y1={0} x2={-28} y2={0} />
            <line x1={28} y1={0} x2={46} y2={0} />
            <line x1={0} y1={-46} x2={0} y2={-28} />
            <line x1={0} y1={28} x2={0} y2={46} />
          </g>

          {/* Elevated monitoring hillside ridge */}
          <path
            d="M-320,865 Q60,810 345,848 Q640,886 1060,835 L1060,1360 L-320,1360 Z"
            fill="#06121f"
            stroke="#22455c"
            strokeWidth={3}
          />

          {/* Measurement Station Container ("Blue Box" / AMS) with Observatory Dome */}
          <g transform="translate(242,848)">
            {/* Station shadow */}
            <ellipse cx={0} cy={14} rx={126} ry={16} fill="#02050a" opacity={0.72} />
            {/* Steel support legs */}
            <rect x={-96} y={-8} width={10} height={24} fill="#0e2233" />
            <rect x={86} y={-8} width={10} height={24} fill="#0e2233" />
            {/* Main station cabin body */}
            <rect x={-106} y={-92} width={212} height={86} rx={5} fill="#0d2336" stroke="#427491" strokeWidth={3} />
            {/* Corrugated steel vertical ribs */}
            {[-78, -52, -26, 0, 26, 52, 78].map((rx, idx) => (
              <line key={idx} x1={rx} y1={-88} x2={rx} y2={-10} stroke="#1a3b54" strokeWidth={2} />
            ))}
            {/* Warm lit station instrument window */}
            <rect x={-74} y={-68} width={58} height={34} rx={3} fill="#ffd98a" opacity={0.75} stroke="#4e7f9c" strokeWidth={2} />
            {/* Station status plate */}
            <rect x={14} y={-66} width={72} height={26} rx={3} fill="#081624" stroke={GOLD} strokeWidth={1.8} />
            <text x={50} y={-48} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={13} fill={GOLD}>
              AMS-98
            </text>

            {/* Rotating/Sweeping Radar Beam from Station Dome */}
            <g transform={`translate(0,-128) rotate(${radarAngle})`}>
              <polygon points="0,0 -74,-290 74,-290" fill="url(#nfRadarBeam)" opacity={0.72} />
            </g>

            {/* White Geodesic Measurement Dome on Cabin Roof */}
            <rect x={-62} y={-106} width={124} height={16} rx={3} fill="#18354a" stroke="#5388a6" strokeWidth={2} />
            <path
              d="M-54,-106 A54,54 0 0 1 54,-106 Z"
              fill="#cfdce3"
              stroke="#4d7991"
              strokeWidth={3}
            />
            {/* Optical dome aperture slit */}
            <path d="M-12,-158 L12,-158 L18,-106 L-18,-106 Z" fill="#102738" stroke="#5c8ea8" strokeWidth={2} />
            <circle cx={0} cy={-132} r={8} fill={TEAL} opacity={0.85} />

            {/* Telemetry radio mast next to dome */}
            <line x1={84} y1={-92} x2={84} y2={-188} stroke="#6395b0" strokeWidth={3} />
            <line x1={64} y1={-166} x2={104} y2={-166} stroke="#6395b0" strokeWidth={2.5} />
            <line x1={70} y1={-146} x2={98} y2={-146} stroke="#6395b0" strokeWidth={2} />
            <circle cx={84} cy={-190} r={4.5} fill={RED} />
          </g>

          {/* Radar Dish Tripod (center-right) */}
          <g transform="translate(462,866)">
            {/* Tripod legs */}
            <line x1={0} y1={-66} x2={-36} y2={16} stroke="#58859e" strokeWidth={4} strokeLinecap="round" />
            <line x1={0} y1={-66} x2={36} y2={16} stroke="#58859e" strokeWidth={4} strokeLinecap="round" />
            <line x1={0} y1={-66} x2={0} y2={12} stroke="#3c6178" strokeWidth={3.5} strokeLinecap="round" />
            {/* Parabolic radar dish angled toward sky orb */}
            <g transform={`translate(0,-74) rotate(${-28 + radarAngle * 0.3})`}>
              <path d="M-38,-8 Q0,28 38,-8 Z" fill="#1b3a4f" stroke="#7fb3cc" strokeWidth={2.5} />
              <line x1={0} y1={8} x2={0} y2={-28} stroke={GOLD} strokeWidth={2.5} />
              <circle cx={0} cy={-30} r={4.5} fill={GOLD} />
            </g>
          </g>

          {/* Optical Camera & Magnetometer Tripod (far right) */}
          <g transform="translate(572,874)">
            <line x1={0} y1={-56} x2={-28} y2={16} stroke="#537d94" strokeWidth={3.5} strokeLinecap="round" />
            <line x1={0} y1={-56} x2={28} y2={16} stroke="#537d94" strokeWidth={3.5} strokeLinecap="round" />
            <line x1={0} y1={-56} x2={0} y2={12} stroke="#36596e" strokeWidth={3} strokeLinecap="round" />
            <g transform="translate(0,-64) rotate(-22)">
              <rect x={-22} y={-14} width={44} height={24} rx={3} fill="#102233" stroke="#70a1ba" strokeWidth={2.2} />
              <rect x={22} y={-9} width={16} height={14} rx={2} fill="#1f4159" stroke="#8fc3db" strokeWidth={2} />
              <circle cx={-12} cy={-6} r={3} fill={RED} />
            </g>
          </g>

          {/* Distant scientist observer beside tripod (strictly 2 arms + 2 legs) */}
          <ObserverSilhouette x={388} y={880} s={0.48} armL={18} armR={-32} lookUp />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="ridge" fogOpacity={0.22} fogY={820} />

        <DateStamp line1="1983 — 1998" line2="HESSDALEN FIELD RESEARCH" />
        <BigText y={246} text="WATCHED BY INSTRUMENTS" size={40} color={GOLD} opacity={headerIn} />

        {/* Three Archival Program Cards: PROJECT HESSDALEN 1983 / AMS 1998 / EMBLA */}
        <g transform={`translate(0,${floatY})`}>
          {[
            {top: 'PROJECT', mid: 'HESSDALEN', bot: '1983', x: 136, rot: -1.5, opCard: card1In},
            {top: 'AUTOMATED', mid: 'AMS', bot: '1998', x: 360, rot: 0, opCard: card2In},
            {top: 'RESEARCH', mid: 'EMBLA', bot: 'PROGRAM', x: 584, rot: 1.5, opCard: card3In},
          ].map((c, idx) => (
            <g key={idx} transform={`translate(${c.x},376) rotate(${c.rot})`} opacity={c.opCard}>
              <rect x={-96} y={-76} width={200} height={160} rx={8} fill="#02060d" opacity={0.72} />
              <rect x={-100} y={-80} width={200} height={160} rx={6} fill={CREAM} stroke="#1a2c3d" strokeWidth={3.5} />
              <rect x={-100} y={-80} width={200} height={34} rx={3} fill="#102233" />
              <text x={0} y={-57} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={GOLD} letterSpacing={2}>
                {c.top}
              </text>
              <text
                x={0}
                y={-2}
                textAnchor="middle"
                fontFamily={MONO}
                fontWeight={900}
                fontSize={idx === 0 ? 24 : 32}
                fill="#122030"
                letterSpacing={1.5}
              >
                {c.mid}
              </text>
              <line x1={-72} y1={16} x2={72} y2={16} stroke="#b8ae9c" strokeWidth={2} />
              <text
                x={0}
                y={58}
                textAnchor="middle"
                fontFamily={MONO}
                fontWeight={900}
                fontSize={idx === 2 ? 26 : 36}
                fill={RED}
                letterSpacing={1.5}
              >
                {c.bot}
              </text>
            </g>
          ))}
        </g>

        {/* Live Telemetry & Spectrum Graph Trace Panel */}
        <g transform="translate(360,552)" opacity={headerIn}>
          <rect x={-292} y={-58} width={584} height={116} rx={8} fill="#071524" fillOpacity={0.86} stroke="#366782" strokeWidth={2.5} />
          {/* Telemetry grid lines */}
          {[-28, 0, 28].map((gy, i) => (
            <line key={i} x1={-272} y1={gy} x2={272} y2={gy} stroke="#153247" strokeWidth={1.2} />
          ))}
          {Array.from({length: 9}).map((_, i) => (
            <line key={i} x1={-240 + i * 60} y1={-46} x2={-240 + i * 60} y2={46} stroke="#153247" strokeWidth={1.2} />
          ))}
          <text x={-274} y={-38} fontFamily={MONO} fontWeight={700} fontSize={13} fill={TEAL} letterSpacing={1.5}>
            OPTICAL + RADAR TRACE
          </text>
          <text x={274} y={-38} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={13} fill={GOLD} letterSpacing={1.5}>
            SPECTRAL LOCK
          </text>
          {/* Smooth live oscilloscope trace */}
          <path d={wavePoints} fill="none" stroke={GOLD} strokeWidth={3} strokeLinecap="round" opacity={0.92} />
          {/* Secondary teal spectral envelope */}
          <path d={wavePoints} fill="none" stroke={TEAL} strokeWidth={1.6} transform="translate(0,12) scale(1,0.55)" opacity={0.68} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (43.2 - 68.7s | frames 1295 - 2060): THEORIES
// Part A (1295 - 1675): Close-up Dusty Plasma Orb + Quartz Crystals + DUSTY PLASMA card.
// Part B (1645 - 2060): Valley Cross-Section Geological Battery Diagram (two slopes + Hesja River)
//   + GEOLOGICAL BATTERY card + EVERY THEORY FALLS SHORT.
// Camera: Wide tracking Right-to-Left (+52 -> -52), downward settle (-14 -> +14), dolly-out (+0.07 -> -0.02)
// ============================================================================
const Scene4Theories = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1295, 1307, 2048, 2060);
  const cam = makeCam(frame, 1295, 2060, 52, -52, -14, 14, 0.07, -0.02);

  // Smooth internal crossfade between Part A (Dusty Plasma + Quartz) & Part B (Geological Battery)
  const partAOp = interpolate(frame, [1645, 1678], [1, 0], clamp);
  const partBOp = interpolate(frame, [1642, 1675], [0, 1], clamp);

  // Part A callouts
  const dropNoteOp = fadeWin(frame, 1306, 1328, 1418, 1440);
  const plasmaCardIn = interpolate(frame, [1436, 1464], [0, 1], clamp);
  const quartzHighlight = interpolate(frame, [1525, 1558], [0.45, 1], clamp);

  // Part B callouts
  const batteryCardOp = fadeWin(frame, 1676, 1704, 1872, 1898);
  const batteryTitleOp = fadeWin(frame, 1664, 1690, 1862, 1886);
  const fallShortIn = interpolate(frame, [1882, 1912], [0, 1], clamp);
  const fallShortScale = interpolate(frame, [1882, 1916], [1.12, 1], clamp);

  const pulse = 1 + Math.sin(frame * 0.045) * 0.06;
  const floatY = Math.sin(frame * 0.042) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={565} moonY={180} moonR={36} mode="night" valleyBaseY={745} />

        {/* ==================== PART A: DUSTY PLASMA ORB CLOSE & QUARTZ CRYSTALS ==================== */}
        {frame < 1684 && (
          <g opacity={partAOp}>
            <MidValleyLayer cam={cam} frame={frame} baseY={760} showFarmhouses={false} showRiver reflectColor="gold" />

            {/* Main layer (1.0x): Close-up glowing Dusty Plasma Orb + Quartz Crystal outcrop */}
            <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
              {/* Close-up Dusty Plasma Orb suspended above valley */}
              <g transform={`translate(360,${595 + floatY})`}>
                <circle r={195 * pulse} fill="url(#nfPlasmaCore)" opacity={0.9} />
                <circle r={126 * pulse} fill="none" stroke={TEAL} strokeWidth={2.2} strokeDasharray="10 10" opacity={0.48} />
                <circle r={88 * (2 - pulse)} fill="none" stroke={GOLD} strokeWidth={2} strokeDasharray="6 8" opacity={0.54} />
                {/* Swirling ionized dust grains (smooth circular orbits, zero flicker) */}
                {Array.from({length: 18}).map((_, i) => {
                  const ang = frame * (0.025 + (i % 3) * 0.008) + i * 0.92;
                  const rad = 52 + (i % 5) * 24;
                  const dx = Math.cos(ang) * rad;
                  const dy = Math.sin(ang) * rad * 0.72;
                  return (
                    <circle
                      key={i}
                      cx={dx}
                      cy={dy}
                      r={2.4 + (i % 3) * 1.1}
                      fill={i % 3 === 0 ? GOLD : i % 3 === 1 ? '#d4f6ff' : '#ff8c96'}
                      opacity={0.78}
                    />
                  );
                })}
                {/* Luminous inner plasma core */}
                <circle r={54 * pulse} fill="url(#nfOrbGold)" />
                <circle r={24} fill="#ffffff" opacity={0.94} />
              </g>

              {/* Bedrock ledge with faceted Quartz Crystal clusters (piezoelectricity) */}
              <path
                d="M-320,885 Q80,840 360,868 Q650,894 1060,842 L1060,1360 L-320,1360 Z"
                fill="#06121d"
                stroke="#214259"
                strokeWidth={3}
              />

              {/* Left Quartz Crystal Cluster */}
              <g transform="translate(175,882)" opacity={quartzHighlight}>
                <ellipse cx={0} cy={10} rx={86} ry={22} fill="url(#nfOrbWhite)" opacity={0.32} />
                <polygon points="-46,12 -64,-68 -36,-94 -12,-56 -8,12" fill="url(#nfQuartzGrad)" stroke="#bfefff" strokeWidth={2} />
                <polygon points="-16,14 -24,-108 6,-136 32,-98 22,14" fill="url(#nfQuartzGrad)" stroke="#e6fbff" strokeWidth={2.2} />
                <polygon points="18,12 28,-74 56,-92 66,-44 48,12" fill="url(#nfQuartzGrad)" stroke="#9be0f5" strokeWidth={2} />
                {/* Subtle piezoelectric charge lines */}
                <path d="M-4,-118 L-10,-66 L8,-38 L-4,2" fill="none" stroke={GOLD} strokeWidth={2.2} opacity={0.75} />
              </g>

              {/* Right Quartz Crystal Cluster */}
              <g transform="translate(545,892)" opacity={quartzHighlight}>
                <ellipse cx={0} cy={10} rx={82} ry={20} fill="url(#nfOrbWhite)" opacity={0.3} />
                <polygon points="-48,12 -58,-62 -28,-88 -8,-48 -12,12" fill="url(#nfQuartzGrad)" stroke="#9be0f5" strokeWidth={2} />
                <polygon points="-14,14 -12,-102 18,-126 42,-88 26,14" fill="url(#nfQuartzGrad)" stroke="#e6fbff" strokeWidth={2.2} />
                <polygon points="24,12 40,-58 64,-74 68,-30 48,12" fill="url(#nfQuartzGrad)" stroke="#bfefff" strokeWidth={2} />
                <path d="M14,-110 L6,-58 L20,-32 L10,4" fill="none" stroke={GOLD} strokeWidth={2.2} opacity={0.75} />
              </g>
            </ParallaxLayer>

            <ForegroundLayer cam={cam} frame={frame} mode="pines" fogOpacity={0.22} fogY={825} />

            <DateStamp line1="PROPOSED THEORIES" line2="PLASMA • QUARTZ • SCANDIUM" />

            {/* Early note: By 2010 sightings dropped to 10-20 a year */}
            <g opacity={dropNoteOp}>
              <BigText y={246} text="BY 2010: 10 TO 20 A YEAR" size={38} color={CREAM} />
            </g>

            {/* Archival Card: DUSTY PLASMA */}
            <g transform={`translate(360,${332 + floatY}) rotate(-1)`} opacity={plasmaCardIn}>
              <rect x={-266} y={-68} width={544} height={144} rx={10} fill="#02060d" opacity={0.76} />
              <rect x={-272} y={-74} width={544} height={144} rx={7} fill={CREAM} stroke="#142333" strokeWidth={4} />
              <rect x={-272} y={-74} width={544} height={38} rx={3} fill="#102030" />
              <text x={0} y={-49} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill={GOLD} letterSpacing={2.5}>
                HYPOTHESIS 01 • ATMOSPHERIC / MINERAL
              </text>
              <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={40} fill="#122030" letterSpacing={3}>
                DUSTY PLASMA
              </text>
              <text x={0} y={48} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={RED} letterSpacing={2}>
                QUARTZ PIEZOELECTRICITY • MINING DUST
              </text>
            </g>
          </g>
        )}

        {/* ==================== PART B: GEOLOGICAL BATTERY CROSS-SECTION DIAGRAM ==================== */}
        {frame >= 1636 && (
          <g opacity={partBOp}>
            {/* Mid layer (0.45x): Deep valley backdrop silhouette */}
            <ParallaxLayer cam={cam} depth={DEPTH.MID}>
              <rect x={-320} y={760} width={1380} height={600} fill="#050f1a" />
            </ParallaxLayer>

            {/* Main layer (1.0x): Valley Cross-Section Geological Battery Diagram (Two Slopes + Hesja River) */}
            <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
              {/* Left Valley Slope Cutaway: ELECTRODE A (-) */}
              <path
                d="M-320,565 L95,620 L300,820 L300,1320 L-320,1320 Z"
                fill="url(#nfStrataLeft)"
                stroke="#4683a1"
                strokeWidth={3.5}
              />
              {/* Geological strata layers inside left slope */}
              <path d="M-260,670 L165,715 L298,855" fill="none" stroke="#285873" strokeWidth={2.5} strokeDasharray="10 6" />
              <path d="M-260,765 L145,808 L298,935" fill="none" stroke="#204860" strokeWidth={2.5} strokeDasharray="10 6" />

              {/* Right Valley Slope Cutaway: ELECTRODE B (+) */}
              <path
                d="M1040,565 L625,620 L420,820 L420,1320 L1040,1320 Z"
                fill="url(#nfStrataRight)"
                stroke="#855a67"
                strokeWidth={3.5}
              />
              {/* Geological strata layers inside right slope */}
              <path d="M980,670 L555,715 L422,855" fill="none" stroke="#593d47" strokeWidth={2.5} strokeDasharray="10 6" />
              <path d="M980,765 L575,808 L422,935" fill="none" stroke="#452f38" strokeWidth={2.5} strokeDasharray="10 6" />

              {/* Central Basin & Hesja River: ACID ELECTROLYTE */}
              <path
                d="M278,808 Q360,826 442,808 L428,965 Q360,984 292,965 Z"
                fill="url(#nfRiverGrad)"
                stroke={TEAL}
                strokeWidth={3.5}
              />
              {/* River surface glow */}
              <ellipse cx={360} cy={818} rx={78} ry={10} fill="#66d9eb" opacity={0.42} />

              {/* Smooth animated ion-flow circuit paths connecting slopes through river to orb */}
              <g fill="none" strokeWidth={3.5} strokeLinecap="round">
                <path
                  d="M158,745 Q250,860 360,865 Q470,860 562,745"
                  stroke={TEAL}
                  strokeDasharray="12 10"
                  strokeDashoffset={-frame * 1.4}
                  opacity={0.85}
                />
                <path
                  d="M196,685 Q265,610 360,595 Q455,610 524,685"
                  stroke={GOLD}
                  strokeDasharray="10 10"
                  strokeDashoffset={frame * 1.3}
                  opacity={0.82}
                />
              </g>

              {/* Polarity badges on Left & Right Slopes */}
              <g transform="translate(132,768)">
                <circle r={28} fill="#0c2436" stroke={TEAL} strokeWidth={3.5} />
                <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={38} fill={TEAL}>−</text>
                <text y={56} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill={CREAM} letterSpacing={1.5}>
                  WEST SLOPE
                </text>
                <text y={78} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill="#9ec2d4">
                  COPPER / ZINC
                </text>
              </g>

              <g transform="translate(588,768)">
                <circle r={28} fill="#26131c" stroke={RED} strokeWidth={3.5} />
                <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={RED}>+</text>
                <text y={56} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill={CREAM} letterSpacing={1.5}>
                  EAST SLOPE
                </text>
                <text y={78} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={14} fill="#d6a5ad">
                  IRON / SULFIDE
                </text>
              </g>

              {/* Center River Label */}
              <g transform="translate(360,916)">
                <rect x={-96} y={-24} width={192} height={48} rx={6} fill="#071929" stroke={GOLD} strokeWidth={2.5} />
                <text y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={16} fill={GOLD} letterSpacing={1.5}>
                  HESJA RIVER
                </text>
                <text y={17} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={13} fill={CREAM} letterSpacing={1.5}>
                  ELECTROLYTE
                </text>
              </g>

              {/* Glowing Orb forming above the charged valley center */}
              <ValleyOrb x={360} y={592 + floatY} r={22} color="gold" frame={frame} phase={0.9} />
            </ParallaxLayer>

            <ForegroundLayer cam={cam} frame={frame} mode="ridge" fogOpacity={0.2} fogY={840} />

            <DateStamp line1="2014 HYPOTHESIS" line2="VALLEY BATTERY MODEL" />

            <g opacity={batteryTitleOp}>
              <BigText y={248} text="A GEOLOGICAL BATTERY?" size={40} color={CREAM} />
            </g>

            {/* Archival Card: GEOLOGICAL BATTERY */}
            <g transform={`translate(360,${372 + floatY}) rotate(1)`} opacity={batteryCardOp}>
              <rect x={-274} y={-68} width={560} height={144} rx={10} fill="#02060d" opacity={0.78} />
              <rect x={-280} y={-74} width={560} height={144} rx={7} fill={CREAM} stroke="#142333" strokeWidth={4} />
              <rect x={-280} y={-74} width={560} height={38} rx={3} fill="#102030" />
              <text x={0} y={-49} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill={GOLD} letterSpacing={2.5}>
                HYPOTHESIS 02 • MONARI (2014)
              </text>
              <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill="#122030" letterSpacing={2.5}>
                GEOLOGICAL BATTERY
              </text>
              <text x={0} y={48} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={RED} letterSpacing={1.8}>
                VALLEY ELECTRODES + HESJA RIVER
              </text>
            </g>

            {/* Final verdict headline for Beat 4 */}
            <g transform={`translate(360,295) scale(${fallShortScale}) translate(-360,-295)`} opacity={fallShortIn}>
              <BigText y={295} text="EVERY THEORY FALLS SHORT" size={38} color={GOLD} />
            </g>
          </g>
        )}

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (68.2 - 77.7s | frames 2045 - 2330): MISIDENTIFIED VS UNEXPLAINED
// Plane / headlights / moon cards stamped EXPLAINED; one glowing orb remains UNSTAMPED.
// Text: SOME WERE EXPLAINED. ONE WAS NOT.
// Camera: Diagonal drift Left-to-Right (-42 -> +42), downward tilt (-12 -> +14), dolly-in (-0.01 -> +0.08)
// ============================================================================
const Scene5Misidentified = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 2045, 2057, 2318, 2330);
  const cam = makeCam(frame, 2045, 2330, -42, 42, -12, 14, -0.01, 0.08);

  const cardsIn = interpolate(frame, [2052, 2076], [0, 1], clamp);
  const stamp1In = interpolate(frame, [2076, 2096], [0, 1], clamp);
  const stamp1Scale = interpolate(frame, [2076, 2100], [1.45, 1], clamp);
  const stamp2In = interpolate(frame, [2112, 2132], [0, 1], clamp);
  const stamp2Scale = interpolate(frame, [2112, 2136], [1.45, 1], clamp);
  const stamp3In = interpolate(frame, [2148, 2168], [0, 1], clamp);
  const stamp3Scale = interpolate(frame, [2148, 2172], [1.45, 1], clamp);

  const line1In = interpolate(frame, [2060, 2084], [0, 1], clamp);
  const line2In = interpolate(frame, [2182, 2208], [0, 1], clamp);
  const line2Scale = interpolate(frame, [2182, 2212], [1.14, 1], clamp);
  const floatY = Math.sin(frame * 0.042) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={165} moonR={36} mode="night" valleyBaseY={770} />
        <MidValleyLayer cam={cam} frame={frame} baseY={785} showFarmhouses showRiver reflectColor="gold" />

        {/* Main layer (1.0x): Four Night-File evidence cards (3 stamped EXPLAINED, 1 orb unstamped) */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <g transform={`translate(0,${floatY})`} opacity={cardsIn}>
            {/* CARD 1 (top-left): AIRCRAFT — stamped EXPLAINED */}
            <g transform="translate(196,472) rotate(-1.5)">
              <rect x={-132} y={-106} width={272} height={220} rx={10} fill="#02060d" opacity={0.78} />
              <rect x={-138} y={-112} width={276} height={220} rx={8} fill={CREAM} stroke="#1a2c3d" strokeWidth={3.5} />
              <rect x={-124} y={-98} width={248} height={134} rx={4} fill="#0a1c2e" />
              {/* Clean distant aircraft silhouette + wing lights */}
              <g transform="translate(0,-32) rotate(-12)">
                <path d="M-54,0 L46,0 L56,-4 L46,-8 L-54,-8 Z" fill="#9cc2d6" />
                <polygon points="-8,-8 12,-42 22,-42 10,-8" fill="#7aa6bd" />
                <polygon points="-8,0 12,34 22,34 10,0" fill="#7aa6bd" />
                <polygon points="-46,-8 -58,-24 -48,-24 -36,-8" fill="#7aa6bd" />
                <circle cx={17} cy={-40} r={4} fill={RED} />
                <circle cx={17} cy={32} r={4} fill="#5ef0a8" />
              </g>
              <text x={0} y={76} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill="#142230" letterSpacing={2}>
                AIRCRAFT
              </text>
              {/* Red EXPLAINED stamp */}
              <g transform={`translate(0,-24) rotate(-12) scale(${stamp1Scale})`} opacity={stamp1In}>
                <rect x={-104} y={-26} width={208} height={52} rx={6} fill={CREAM} fillOpacity={0.86} stroke={RED} strokeWidth={5} />
                <text y={9} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={RED} letterSpacing={3}>
                  EXPLAINED
                </text>
              </g>
            </g>

            {/* CARD 2 (top-right): CAR HEADLIGHTS — stamped EXPLAINED */}
            <g transform="translate(524,472) rotate(1.5)">
              <rect x={-132} y={-106} width={272} height={220} rx={10} fill="#02060d" opacity={0.78} />
              <rect x={-138} y={-112} width={276} height={220} rx={8} fill={CREAM} stroke="#1a2c3d" strokeWidth={3.5} />
              <rect x={-124} y={-98} width={248} height={134} rx={4} fill="#0a1c2e" />
              {/* Distant twin car headlights on dark valley road */}
              <path d="M-124,18 Q0,-6 124,18 L124,36 L-124,36 Z" fill="#06101c" />
              <polygon points="-32,-12 -98,32 10,32" fill="#ffe79e" opacity={0.22} />
              <polygon points="32,-12 -10,32 98,32" fill="#ffe79e" opacity={0.22} />
              <circle cx={-32} cy={-12} r={14} fill="url(#nfOrbGold)" />
              <circle cx={-32} cy={-12} r={5} fill="#ffffff" />
              <circle cx={32} cy={-12} r={14} fill="url(#nfOrbGold)" />
              <circle cx={32} cy={-12} r={5} fill="#ffffff" />
              <text x={0} y={76} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill="#142230" letterSpacing={1.5}>
                CAR HEADLIGHTS
              </text>
              {/* Red EXPLAINED stamp */}
              <g transform={`translate(0,-24) rotate(10) scale(${stamp2Scale})`} opacity={stamp2In}>
                <rect x={-104} y={-26} width={208} height={52} rx={6} fill={CREAM} fillOpacity={0.86} stroke={RED} strokeWidth={5} />
                <text y={9} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={RED} letterSpacing={3}>
                  EXPLAINED
                </text>
              </g>
            </g>

            {/* CARD 3 (bottom-left): MOON / CELESTIAL — stamped EXPLAINED */}
            <g transform="translate(196,728) rotate(1.2)">
              <rect x={-132} y={-106} width={272} height={220} rx={10} fill="#02060d" opacity={0.78} />
              <rect x={-138} y={-112} width={276} height={220} rx={8} fill={CREAM} stroke="#1a2c3d" strokeWidth={3.5} />
              <rect x={-124} y={-98} width={248} height={134} rx={4} fill="#0a1c2e" />
              {/* Crescent moon & bright planet */}
              <circle cx={-12} cy={-36} r={34} fill="url(#nfMoonHalo)" />
              <circle cx={-12} cy={-36} r={22} fill="#e2eff7" />
              <circle cx={-2} cy={-40} r={19} fill="#0a1c2e" />
              <circle cx={46} cy={-56} r={4} fill="#fff3c4" />
              <circle cx={-66} cy={-64} r={2.4} fill="#cceeff" />
              <text x={0} y={76} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={20} fill="#142230" letterSpacing={1.5}>
                MOON / STARS
              </text>
              {/* Red EXPLAINED stamp */}
              <g transform={`translate(0,-24) rotate(-8) scale(${stamp3Scale})`} opacity={stamp3In}>
                <rect x={-104} y={-26} width={208} height={52} rx={6} fill={CREAM} fillOpacity={0.86} stroke={RED} strokeWidth={5} />
                <text y={9} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill={RED} letterSpacing={3}>
                  EXPLAINED
                </text>
              </g>
            </g>

            {/* CARD 4 (bottom-right): VALLEY ORB — REMAINS COMPLETELY UNSTAMPED */}
            <g transform="translate(524,728) rotate(-1.2)">
              <rect x={-132} y={-106} width={272} height={220} rx={10} fill="#02060d" opacity={0.82} />
              <rect x={-138} y={-112} width={276} height={220} rx={8} fill="#0f2030" stroke={GOLD} strokeWidth={4.5} />
              <rect x={-124} y={-98} width={248} height={134} rx={4} fill="#061524" />
              {/* Miniature valley peaks inside card */}
              <path d="M-124,36 L-64,-12 L-10,18 L48,-18 L124,36 Z" fill="#0d2638" />
              {/* Bright pulsing Hessdalen Orb — NO STAMP */}
              <ValleyOrb x={4} y={-36} r={17} color="gold" frame={frame} phase={0.6} />
              <text x={0} y={76} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={22} fill={GOLD} letterSpacing={2}>
                VALLEY ORB
              </text>
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="pines" fogOpacity={0.18} fogY={840} />

        <DateStamp line1="CASE REVIEW" line2="MISIDENTIFICATIONS FILTERED" />

        <BigText y={242} text="SOME WERE EXPLAINED." size={38} color={CREAM} opacity={line1In} />
        <g transform={`translate(360,298) scale(${line2Scale}) translate(-360,-298)`} opacity={line2In}>
          <BigText y={298} text="ONE WAS NOT." size={46} color={GOLD} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (77.2 - 82.0s | frames 2315 - 2460): ARCHIVE NOTES CARD SEGMENT
// Archive folder ARCHIVE NOTES CASE SUMMARY, stamps NO CONSENSUS / STILL WATCHED,
// question WHAT LIGHTS THE VALLEY?
// Camera: Right-to-left drift (+40 -> -40), upward rise (+12 -> -12), dolly-out (+0.08 -> -0.01)
// ============================================================================
const Scene6ArchiveNotes = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 2315, 2327, 2448, 2460);
  const cam = makeCam(frame, 2315, 2460, 40, -40, 12, -12, 0.08, -0.01);

  const folderIn = interpolate(frame, [2318, 2340], [0, 1], clamp);
  const stamp1In = interpolate(frame, [2342, 2364], [0, 1], clamp);
  const stamp1Scale = interpolate(frame, [2342, 2368], [1.44, 1], clamp);
  const stamp2In = interpolate(frame, [2374, 2396], [0, 1], clamp);
  const stamp2Scale = interpolate(frame, [2374, 2400], [1.24, 1], clamp);
  const questionIn = interpolate(frame, [2326, 2350], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={155} moonR={40} mode="night" showMountains={false} />

        {/* Mid layer (0.45x): Archive room filing cabinets & warm banker-lamp cone */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={-120} width={1380} height={1520} fill="url(#nfWallGrad)" opacity={0.86} />
          {/* Tall window blinds revealing deep blue Norwegian night sky */}
          <g transform="translate(525,165)">
            <rect x={-110} y={-80} width={220} height={290} fill="#0b2438" stroke="#2c4e66" strokeWidth={4} />
            {Array.from({length: 11}).map((_, i) => (
              <line key={i} x1={-106} y1={-60 + i * 24} x2={106} y2={-60 + i * 24} stroke="#1a384f" strokeWidth={5} />
            ))}
          </g>
          {/* Steel archive filing cabinets */}
          {[-190, -20, 150, 560, 730].map((cx, idx) => (
            <g key={idx} transform={`translate(${cx},310)`}>
              <rect x={0} y={0} width={145} height={740} fill="#0b1826" stroke="#1e384f" strokeWidth={3} />
              {[0, 1, 2, 3].map((d) => (
                <g key={d} transform={`translate(14,${24 + d * 172})`}>
                  <rect width={117} height={152} rx={3} fill="#0f2133" stroke="#26435c" strokeWidth={2} />
                  <rect x={36} y={24} width={45} height={20} rx={2} fill="#1f384f" />
                  <rect x={42} y={76} width={33} height={9} rx={4} fill="#5e7f96" />
                </g>
              ))}
            </g>
          ))}
          <circle cx={360} cy={560} r={340} fill="url(#nfLampPool)" />
        </ParallaxLayer>

        {/* Main layer (1.0x): Archive case-file folder + official stamps */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-320,875 L1040,875 L1040,1360 L-320,1360 Z" fill="#08121f" stroke="#264057" strokeWidth={3} />

          {/* Manila Case-File Folder */}
          <g transform={`translate(360,${655 + floatY}) rotate(-1.1)`} opacity={folderIn}>
            <rect x={-292} y={-236} width={604} height={512} rx={12} fill="#02050b" opacity={0.76} />
            {/* Back folder tab */}
            <path
              d="M-300,-244 L-300,-284 Q-300,-296 -288,-296 L-28,-296 Q-12,-296 -2,-282 L20,-244 L300,-244 L300,264 L-300,264 Z"
              fill="#c9b896"
              stroke="#78694e"
              strokeWidth={3}
            />
            <text x={-272} y={-262} fontFamily={MONO} fontWeight={900} fontSize={21} fill="#182433" letterSpacing={2}>
              FILE # HESSDALEN • NO
            </text>

            {/* Cream dossier sheet */}
            <rect x={-274} y={-220} width={548} height={460} rx={4} fill={CREAM} stroke="#b3a58c" strokeWidth={2} />
            <rect x={-274} y={-220} width={548} height={58} fill="#102030" />
            <text x={0} y={-182} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={25} fill={GOLD} letterSpacing={3}>
              ARCHIVE NOTES • CASE SUMMARY
            </text>

            {/* Factual case metadata */}
            <g fontFamily={MONO} fontWeight={700} fontSize={20} fill="#1c2a38">
              <text x={-246} y={-124}>PHENOMENON: HESSDALEN LIGHTS</text>
              <text x={-246} y={-84}>LOCATION:   CENTRAL NORWAY (12 KM)</text>
              <text x={-246} y={-44}>PEAK SURGE: 1981–1984 (15–20/WK)</text>
              <text x={-246} y={-4}>STUDIES:    1983 • AMS 1998 • EMBLA</text>
              <text x={-246} y={36}>THEORIES:   PLASMA • VALLEY BATTERY</text>
            </g>
            <line x1={-246} y1={58} x2={246} y2={58} stroke="#bfb29a" strokeWidth={2} strokeDasharray="8 6" />

            {/* Stamp 1: NO CONSENSUS */}
            <g transform={`translate(0,110) rotate(-5) scale(${stamp1Scale})`} opacity={stamp1In}>
              <rect x={-218} y={-36} width={436} height={72} rx={8} fill={CREAM} fillOpacity={0.78} stroke={RED} strokeWidth={6} />
              <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill={RED} letterSpacing={4}>
                NO CONSENSUS
              </text>
            </g>

            {/* Stamp 2: STILL WATCHED */}
            <g transform={`translate(0,206) rotate(1.4) scale(${stamp2Scale})`} opacity={stamp2In}>
              <rect x={-254} y={-42} width={508} height={84} rx={8} fill="#0f1e2e" stroke={GOLD} strokeWidth={4} />
              <text y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={30} fill={GOLD} letterSpacing={3}>
                STILL WATCHED
              </text>
              <text y={26} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill={CREAM} letterSpacing={2}>
                AUTOMATED STATION ACTIVE
              </text>
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="archive" fogOpacity={0.18} fogY={830} />

        <DateStamp line1="ARCHIVE NOTES" line2="CASE FILE — HESSDALEN" />

        {/* Key Open Question */}
        <g opacity={questionIn}>
          <BigText y={248} text="WHAT LIGHTS THE VALLEY?" size={38} color={GOLD} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 7 (81.5 - 85.0s | frames 2445 - 2550): END CARD
// Thirteenth drawer opening with rising gold light, Norwegian valley silhouette behind,
// SUBSCRIBE TO OPEN THE NEXT DRAWER CTA.
// Camera: Gentle left-to-right drift (-28 -> +28), upward rise (+18 -> -18), dolly-out (+0.07 -> -0.02)
// ============================================================================
const Scene7EndCard = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2445, 2457], [0, 1], clamp);
  const cam = makeCam(frame, 2445, 2550, -28, 28, 18, -18, 0.07, -0.02);

  const qIn = interpolate(frame, [2452, 2472], [0, 1], clamp);
  const drawerSlide = interpolate(frame, [2460, 2528], [0, 1], clamp);
  const ctaIn = interpolate(frame, [2466, 2488], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={565} moonY={170} moonR={40} mode="valley" valleyBaseY={775} />
        <MidValleyLayer cam={cam} frame={frame} baseY={785} showFarmhouses showRiver reflectColor="gold" />

        {/* Main layer (1.0x): Signature Thirteenth Drawer cabinet motif + subtle distant orb */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <ValleyOrb x={165} y={420} r={11} color="white" frame={frame} phase={1.4} opacity={0.78} />

          <g transform="translate(360,645)">
            {/* Cabinet outer housing */}
            <rect x={-236} y={-146} width={472} height={292} rx={10} fill="#0b1726" stroke="#3c607a" strokeWidth={4} />
            <rect x={-216} y={-126} width={432} height={252} rx={4} fill="#040a12" />

            {/* Warm golden mystery light rising out of the opening drawer */}
            <polygon
              points={`-200,${-28 + drawerSlide * 22} 200,${-28 + drawerSlide * 22} 274,-236 -274,-236`}
              fill="url(#nfDrawerGlow)"
              opacity={0.28 + 0.72 * drawerSlide}
            />

            {/* Manila case file peeking out inside the drawer */}
            <g transform={`translate(0,${-42 - drawerSlide * 26})`}>
              <path d="M-164,34 L-164,-28 L-30,-28 L-12,-10 L164,-10 L164,34 Z" fill={CREAM} opacity={0.92} />
              <text x={-142} y={-4} fontFamily={MONO} fontWeight={900} fontSize={17} fill="#142230">
                EP. 28 — VALLEY LIGHTS
              </text>
            </g>

            {/* Sliding Drawer #13 front panel */}
            <g transform={`translate(0,${drawerSlide * 46})`}>
              <polygon points="-208,-46 -188,-92 188,-92 208,-46" fill="#142638" stroke="#476e8a" strokeWidth={2.5} />
              <rect x={-212} y={-46} width={424} height={154} rx={6} fill="#102030" stroke={GOLD} strokeWidth={3.5} />
              <rect x={-196} y={-32} width={392} height={126} rx={4} fill="#0b1826" stroke="#33536e" strokeWidth={2} />

              {/* Brass label holder */}
              <rect x={-94} y={-16} width={188} height={42} rx={4} fill="#192e42" stroke={GOLD} strokeWidth={2.5} />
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

        <ForegroundLayer cam={cam} frame={frame} mode="pines" fogOpacity={0.22} fogY={815} />

        <DateStamp line1="THE THIRTEENTH DRAWER" line2="EPISODE 28 — VALLEY LIGHTS" />

        {/* Closing Question */}
        <g opacity={qIn}>
          <BigText y={262} text="WHAT LIGHTS" size={42} color={CREAM} />
          <BigText y={326} text="THE HESSDALEN VALLEY?" size={44} color={GOLD} />
        </g>

        {/* CTA Banner */}
        <g transform="translate(360,910)" opacity={ctaIn}>
          <rect x={-286} y={-52} width={572} height={106} rx={12} fill="#0a1826" fillOpacity={0.92} stroke={RED} strokeWidth={4} />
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

// Word-by-word captions at bottom (current/spoken words highlighted gold, matching reference)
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
          const tight = next.startsWith(',') || next.startsWith('-') || next.startsWith("'");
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

export const ZelvaHessdalen = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#030812'}}>
      <SharedDefs />
      <Audio src={staticFile('narration-hessdalen.mp3')} />
      {frame < 232 && <Scene1Hook />}
      {frame >= 215 && frame < 912 && <Scene2Peak />}
      {frame >= 895 && frame < 1312 && <Scene3Instruments />}
      {frame >= 1295 && frame < 2062 && <Scene4Theories />}
      {frame >= 2045 && frame < 2332 && <Scene5Misidentified />}
      {frame >= 2315 && frame < 2462 && <Scene6ArchiveNotes />}
      {frame >= 2445 && <Scene7EndCard />}
      <Captions />
    </AbsoluteFill>
  );
};
