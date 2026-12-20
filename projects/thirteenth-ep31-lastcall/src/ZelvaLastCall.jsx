import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_lastcall';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep31 THE LAST CALL — Brandon Lawson / Highway 277 (75.2s, 2256 frames @30fps)
// Night File 2.5D parallax edition: deep Texas night blue, cream/gold/hazard amber accents,
// deep layered parallax in every beat (0.15x / 0.45x / 1.0x / 1.72x / 1.95x),
// clean two-arm/two-leg distant silhouettes, zero flicker (slow sin motion only),
// overlapping crossfades (never a black frame).
// Beats (frames):
//   1 Hook (0.0 - 7.0s):              0 - 210
//   2 Out of gas (6.5 - 20.7s):     195 - 620
//   3 The 911 call (20.2 - 38.3s):  605 - 1150
//   4 I can see you (37.8 - 52.0s):1135 - 1560
//   5 Found (51.5 - 65.3s):        1545 - 1960
//   6 Archive Notes (64.8 - 70.0s):1945 - 2100
//   7 End Card (69.5 - 75.2s):     2085 - 2256

const RED = '#e11d2e';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
const AMBER = '#ff9e1b';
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
      {/* Deep blue West Texas night sky */}
      <linearGradient id="nfSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#020712" />
        <stop offset="38%" stopColor="#07172b" />
        <stop offset="72%" stopColor="#0e2642" />
        <stop offset="100%" stopColor="#193857" />
      </linearGradient>
      {/* Slightly warmer horizon haze for highway moonlit beats */}
      <linearGradient id="nfHighwaySky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#030916" />
        <stop offset="44%" stopColor="#091b33" />
        <stop offset="78%" stopColor="#132c4a" />
        <stop offset="100%" stopColor="#263c52" />
      </linearGradient>
      {/* Deep midnight sky for 911 call / search grid / archive */}
      <linearGradient id="nfDeepNightSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#02050d" />
        <stop offset="50%" stopColor="#061224" />
        <stop offset="100%" stopColor="#0f233b" />
      </linearGradient>
      {/* Subtle West Texas high-altitude night veil */}
      <linearGradient id="nfNightVeil" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#255780" stopOpacity="0" />
        <stop offset="32%" stopColor="#3c7aa8" stopOpacity="0.14" />
        <stop offset="68%" stopColor="#5d94b8" stopOpacity="0.1" />
        <stop offset="100%" stopColor="#255780" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="nfHorizonHaze" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#467294" stopOpacity="0" />
        <stop offset="48%" stopColor="#6a8ea6" stopOpacity="0.22" />
        <stop offset="72%" stopColor="#b5834c" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#081524" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="nfFogBand" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#7fa4c2" stopOpacity="0" />
        <stop offset="28%" stopColor="#a7c8de" stopOpacity="0.72" />
        <stop offset="72%" stopColor="#8ab1cc" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#7fa4c2" stopOpacity="0" />
      </linearGradient>
      {/* Far West Texas mesas & low hills */}
      <linearGradient id="nfHillsFar" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#152b42" />
        <stop offset="55%" stopColor="#0b1a2b" />
        <stop offset="100%" stopColor="#050e1a" />
      </linearGradient>
      {/* Mid scrubland ground */}
      <linearGradient id="nfScrubFloor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0d1e2e" />
        <stop offset="48%" stopColor="#081421" />
        <stop offset="100%" stopColor="#040a12" />
      </linearGradient>
      {/* Dark asphalt Highway 277 */}
      <linearGradient id="nfAsphalt" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#142233" />
        <stop offset="45%" stopColor="#0e1926" />
        <stop offset="100%" stopColor="#08101a" />
      </linearGradient>
      {/* Gravel shoulder along Highway 277 */}
      <linearGradient id="nfGravel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1a2736" />
        <stop offset="52%" stopColor="#131c26" />
        <stop offset="100%" stopColor="#0a1017" />
      </linearGradient>
      {/* Silver pickup truck metallic moonlit paint */}
      <linearGradient id="nfSilverTruck" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#b8cde0" />
        <stop offset="42%" stopColor="#7b93ab" />
        <stop offset="78%" stopColor="#465a70" />
        <stop offset="100%" stopColor="#263445" />
      </linearGradient>
      <linearGradient id="nfTruckBed" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#5e748a" />
        <stop offset="100%" stopColor="#273647" />
      </linearGradient>
      {/* Searcher flashlight beam cone */}
      <linearGradient id="nfFlashlightBeam" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#fff3cf" stopOpacity="0.62" />
        <stop offset="45%" stopColor="#ffd885" stopOpacity="0.24" />
        <stop offset="100%" stopColor="#ffd885" stopOpacity="0" />
      </linearGradient>
      {/* Archive wall background */}
      <linearGradient id="nfWallGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#081322" />
        <stop offset="55%" stopColor="#0d1e33" />
        <stop offset="100%" stopColor="#050c17" />
      </linearGradient>
      {/* Drawer glow */}
      <linearGradient id="nfDrawerGlow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd21f" stopOpacity="0.82" />
        <stop offset="45%" stopColor="#ff9e1b" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
      </linearGradient>
      {/* Hazard amber radial halos (slow smooth sin pulse only) */}
      <radialGradient id="nfHazardAmber" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff4d4" stopOpacity="0.96" />
        <stop offset="22%" stopColor="#ffaa2b" stopOpacity="0.72" />
        <stop offset="55%" stopColor="#ff7b00" stopOpacity="0.26" />
        <stop offset="100%" stopColor="#c45200" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfHazardGround" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffb340" stopOpacity="0.56" />
        <stop offset="48%" stopColor="#e87e1a" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#b05209" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfMoonHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#e5f3ff" stopOpacity="0.45" />
        <stop offset="42%" stopColor="#7ca9cc" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#467599" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfLampPool" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffd27d" stopOpacity="0.38" />
        <stop offset="50%" stopColor="#ffaa3b" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#ffaa3b" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nfSearchPin" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffd21f" stopOpacity="0.88" />
        <stop offset="45%" stopColor="#ff9e1b" stopOpacity="0.32" />
        <stop offset="100%" stopColor="#ff9e1b" stopOpacity="0" />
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

// West Texas Mesquite / Scrub Tree silhouette
const MesquiteTree = ({x, y, s = 1, fill = '#06111d', stroke = '#173147', flip = false}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
    {/* Multi-stemmed gnarled trunk & branches */}
    <path
      d="M-6,4 Q-8,-28 -18,-56 M0,4 Q4,-34 16,-62 M-2,-24 Q-26,-44 -48,-52 M4,-32 Q28,-46 50,-54"
      fill="none"
      stroke={fill}
      strokeWidth={7}
      strokeLinecap="round"
    />
    {/* Layered thorny mesquite canopy pads */}
    <path
      d="M-76,-48 Q-68,-74 -38,-72 Q-26,-92 2,-86 Q28,-98 52,-76 Q78,-76 80,-50 Q62,-38 30,-44 Q4,-36 -28,-44 Q-58,-36 -76,-48 Z"
      fill={fill}
      stroke={stroke}
      strokeWidth={1.4}
    />
    <ellipse cx={-34} cy={-58} rx={28} ry={13} fill={fill} />
    <ellipse cx={30} cy={-62} rx={32} ry={14} fill={fill} />
  </g>
);

// Low Texas Scrub Brush cluster
const ScrubBush = ({x, y, s = 1, fill = '#050f1a'}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path
      d="M-46,4 Q-42,-16 -24,-14 Q-16,-28 2,-22 Q18,-30 30,-14 Q46,-16 48,4 Z"
      fill={fill}
    />
  </g>
);

// Wooden rural Texas utility / power pole receding along Highway 277
const PowerPole = ({x, y, h = 150, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-3} y={-h} width={6} height={h} fill="#081421" stroke="#1e3850" strokeWidth={1.1} />
    <rect x={-26} y={-h + 14} width={52} height={5} rx={1.5} fill="#0a1826" stroke="#24425c" strokeWidth={1} />
    {/* Crossarm diagonal braces */}
    <line x1={-15} y1={-h + 19} x2={-2} y2={-h + 33} stroke="#1d354a" strokeWidth={1.5} />
    <line x1={15} y1={-h + 19} x2={2} y2={-h + 33} stroke="#1d354a" strokeWidth={1.5} />
    {/* Insulators */}
    <circle cx={-21} cy={-h + 12} r={2.2} fill="#3a5e78" />
    <circle cx={0} cy={-h + 12} r={2.2} fill="#3a5e78" />
    <circle cx={21} cy={-h + 12} r={2.2} fill="#3a5e78" />
  </g>
);

// Clean anatomically correct distant searcher silhouette (strictly 2 arms + 2 legs)
// Optionally holds a sweeping flashlight in right hand (smooth slow sin sweep, zero flicker)
const SearcherSilhouette = ({
  x = 0,
  y = 0,
  s = 0.46,
  flip = false,
  frame = 0,
  phase = 0,
  withFlashlight = true,
  opacity = 1,
}) => {
  const fill = '#050d17';
  const stroke = 'rgba(156,198,224,0.44)';
  const sweepDeg = Math.sin(frame * 0.032 + phase) * 16;
  const armR = withFlashlight ? -72 + sweepDeg * 0.55 : -16;

  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} opacity={opacity}>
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
      <g transform="translate(-20,-138) rotate(14)">
        <rect x={-5.5} y={0} width={11} height={56} rx={5.5} fill={fill} stroke={stroke} strokeWidth={1.8} />
        <circle cx={0} cy={58} r={5.2} fill={fill} stroke={stroke} strokeWidth={1.5} />
      </g>
      {/* Right arm + sweeping flashlight beam */}
      <g transform={`translate(20,-138) rotate(${armR})`}>
        <rect x={-5.5} y={0} width={11} height={56} rx={5.5} fill={fill} stroke={stroke} strokeWidth={1.8} />
        <circle cx={0} cy={58} r={5.2} fill={fill} stroke={stroke} strokeWidth={1.5} />
        {withFlashlight && (
          <g transform={`translate(0,58) rotate(${86 + sweepDeg * 0.45})`}>
            {/* Translucent warm flashlight cone */}
            <polygon points="8,-4 310,-62 310,62 8,4" fill="url(#nfFlashlightBeam)" opacity={0.84} />
            {/* Flashlight body */}
            <rect x={-6} y={-4.5} width={18} height={9} rx={2} fill="#1d3347" stroke="#8ab4cf" strokeWidth={1.4} />
            <circle cx={12} cy={0} r={4.5} fill="#fff4d1" />
          </g>
        )}
      </g>
      {/* Torso */}
      <path d="M-22,-146 Q0,-154 22,-146 L25,-74 L-25,-74 Z" fill={fill} stroke={stroke} strokeWidth={2.2} />
      {/* Neck & head */}
      <rect x={-5} y={-160} width={10} height={14} fill={fill} />
      <circle cx={0} cy={-176} r={18} fill={fill} stroke={stroke} strokeWidth={2.2} />
    </g>
  );
};

// Silver Pickup Truck parked on the gravel shoulder of Highway 277 with slow-pulsing hazard amber lights
const SilverPickupTruck = ({x = 468, y = 890, s = 1, frame = 0, showHazards = true, opacity = 1}) => {
  // Slow smooth sin glow ONLY — zero abrupt flashing or flicker
  const amberPulse = 0.56 + 0.44 * Math.sin(frame * 0.085);
  const softHalo = 0.72 + 0.28 * Math.sin(frame * 0.085);

  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {/* Warm hazard amber ground spill onto Highway 277 gravel shoulder */}
      {showHazards && (
        <g opacity={amberPulse}>
          <ellipse cx={-122} cy={30} rx={138} ry={40} fill="url(#nfHazardGround)" />
          <ellipse cx={86} cy={46} rx={124} ry={34} fill="url(#nfHazardGround)" />
          <ellipse cx={-48} cy={44} rx={165} ry={38} fill="url(#nfHazardGround)" opacity={0.55} />
        </g>
      )}

      {/* Ground shadow beneath pickup chassis */}
      <ellipse cx={-4} cy={38} rx={132} ry={22} fill="#02050a" opacity={0.86} />

      {/* Rear & Front Tires */}
      <g>
        {/* Front-left tire */}
        <ellipse cx={-88} cy={14} rx={16} ry={24} fill="#080e16" stroke="#223244" strokeWidth={2} />
        <ellipse cx={-88} cy={14} rx={8} ry={13} fill="#44586e" />
        {/* Rear-left tire */}
        <ellipse cx={-14} cy={30} rx={20} ry={29} fill="#080e16" stroke="#273a4f" strokeWidth={2.2} />
        <ellipse cx={-14} cy={30} rx={10} ry={16} fill="#5e748c" />
        {/* Far rear-right tire hint */}
        <ellipse cx={96} cy={28} rx={17} ry={24} fill="#060b12" />
      </g>

      {/* Pickup Cab + Side Body (3/4 rear perspective facing down Highway 277) */}
      <path
        d="M-104,-14 L-100,-42 L-82,-76 L-12,-78 L16,-40 L16,24 L-104,10 Z"
        fill="url(#nfSilverTruck)"
        stroke="#273b50"
        strokeWidth={2.2}
      />
      {/* Side windows (moonlit dark glass) */}
      <polygon points="-88,-44 -74,-68 -46,-69 -46,-44" fill="#091524" stroke="#5c7994" strokeWidth={1.6} />
      <polygon points="-40,-44 -40,-69 -14,-69 4,-44" fill="#0b1a2b" stroke="#64839e" strokeWidth={1.6} />
      {/* Rear cab window */}
      <polygon points="-8,-68 58,-68 68,-44 10,-44" fill="#07121f" stroke="#5e7c96" strokeWidth={1.6} />
      {/* Cab roof highlight */}
      <polygon points="-76,-76 -12,-78 54,-78 6,-72 -70,-71" fill="#cce0f2" opacity={0.45} />
      {/* Side mirror */}
      <rect x={-106} y={-44} width={13} height={9} rx={2.5} fill="#364a5e" stroke="#85a2bd" strokeWidth={1.2} />

      {/* Pickup Bed (side + tailgate) */}
      <path
        d="M-26,-38 L124,-34 L124,24 L-26,28 Z"
        fill="url(#nfTruckBed)"
        stroke="#2a3e54"
        strokeWidth={2.2}
      />
      {/* Dark recessed truck bed interior */}
      <polygon points="-14,-38 96,-35 84,-48 -6,-48" fill="#08111c" />
      {/* Tailgate panel + chrome bumper */}
      <rect x={16} y={-32} width={104} height={52} rx={3} fill="url(#nfSilverTruck)" stroke="#31475e" strokeWidth={2} />
      <line x1={26} y1={-16} x2={110} y2={-16} stroke="#364d63" strokeWidth={1.6} opacity={0.7} />
      <rect x={54} y={-22} width={24} height={6} rx={2} fill="#182534" />
      {/* Rear license plate recess */}
      <rect x={54} y={2} width={26} height={14} rx={2} fill="#132233" stroke="#5c7791" strokeWidth={1.2} />
      {/* Rear chrome step bumper */}
      <rect x={10} y={18} width={118} height={13} rx={3} fill="#4b6278" stroke="#9db6cc" strokeWidth={1.6} />
      {/* Side trim & wheel arch */}
      <path d="M-96,-18 L12,-14" stroke="#c3d9eb" strokeWidth={1.8} opacity={0.48} />

      {/* Hazard Amber Tail Lights + Front Marker Glow (slow smooth sin breathing) */}
      {showHazards && (
        <g>
          {/* Left taillight */}
          <circle cx={22} cy={-10} r={42 * softHalo} fill="url(#nfHazardAmber)" opacity={0.85 * amberPulse} />
          <rect x={16} y={-24} width={13} height={28} rx={3} fill={AMBER} opacity={0.62 + 0.38 * amberPulse} />
          <rect x={18} y={-20} width={9} height={18} rx={2} fill="#fff3cf" opacity={0.55 + 0.45 * amberPulse} />

          {/* Right taillight */}
          <circle cx={116} cy={-10} r={38 * softHalo} fill="url(#nfHazardAmber)" opacity={0.82 * amberPulse} />
          <rect x={110} y={-24} width={12} height={28} rx={3} fill={AMBER} opacity={0.62 + 0.38 * amberPulse} />
          <rect x={112} y={-20} width={8} height={18} rx={2} fill="#fff3cf" opacity={0.55 + 0.45 * amberPulse} />

          {/* Front-left hazard marker glow */}
          <circle cx={-104} cy={-14} r={34 * softHalo} fill="url(#nfHazardAmber)" opacity={0.72 * amberPulse} />
          <circle cx={-102} cy={-14} r={5} fill="#ffe5a3" opacity={0.6 + 0.4 * amberPulse} />
        </g>
      )}
    </g>
  );
};

// Perspective Highway 277 Road & Gravel Shoulder (Main layer 1.0x)
const Highway277Road = ({horizonY = 735, vanishX = 250}) => (
  <g>
    {/* Dark scrub ground plane below horizon */}
    <rect x={-320} y={horizonY} width={1380} height={680} fill="url(#nfScrubFloor)" />

    {/* Gravel shoulder right of asphalt */}
    <polygon
      points={`${vanishX + 18},${horizonY} ${vanishX + 54},${horizonY} 1020,1360 110,1360`}
      fill="url(#nfGravel)"
    />

    {/* Highway 277 asphalt surface */}
    <polygon
      points={`${vanishX - 16},${horizonY} ${vanishX + 20},${horizonY} 245,1360 -290,1360`}
      fill="url(#nfAsphalt)"
      stroke="#233a52"
      strokeWidth={2}
    />

    {/* Crisp white right shoulder fog line */}
    <line
      x1={vanishX + 16}
      y1={horizonY}
      x2={212}
      y2={1360}
      stroke="#9bb5cc"
      strokeWidth={3.5}
      opacity={0.74}
    />
    {/* Crisp white left shoulder fog line */}
    <line
      x1={vanishX - 14}
      y1={horizonY}
      x2={-240}
      y2={1360}
      stroke="#7a95ad"
      strokeWidth={3}
      opacity={0.52}
    />
    {/* Dashed yellow/amber Highway 277 centerline */}
    <line
      x1={vanishX + 1}
      y1={horizonY + 4}
      x2={-18}
      y2={1360}
      stroke={AMBER}
      strokeWidth={4}
      strokeDasharray="24 22"
      opacity={0.76}
    />

    {/* Subtle roadside barbed-wire fence posts along right scrub boundary */}
    {[
      {x: 342, y: horizonY + 58, h: 20},
      {x: 416, y: horizonY + 104, h: 26},
      {x: 505, y: horizonY + 160, h: 34},
      {x: 618, y: horizonY + 235, h: 44},
      {x: 755, y: horizonY + 328, h: 56},
    ].map((fp, i) => (
      <g key={i}>
        <rect x={fp.x - 2} y={fp.y - fp.h} width={4} height={fp.h} fill="#08131f" stroke="#223b52" strokeWidth={1} />
      </g>
    ))}
    <line x1={342} y1={horizonY + 44} x2={755} y2={horizonY + 288} stroke="#28435c" strokeWidth={1.3} opacity={0.55} />
    <line x1={342} y1={horizonY + 51} x2={755} y2={horizonY + 306} stroke="#28435c" strokeWidth={1.2} opacity={0.45} />
  </g>
);

// FAR LAYER (0.15x): Overscanned West Texas night sky, static stars (zero flicker),
// pale moon, slow drifting night clouds, and distant low Texas rolling hills / mesas
const FarSkyLayer = ({
  cam,
  frame,
  moonX = 565,
  moonY = 195,
  moonR = 40,
  mode = 'highway', // 'highway' | 'sky' | 'night'
  showMoon = true,
  showHills = true,
  horizonY = 720,
}) => {
  const cloud1 = ((frame * 0.22) % 1360) - 260;
  const cloud2 = ((frame * 0.14 + 620) % 1360) - 260;
  const veilDrift = Math.sin(frame * 0.02) * 30;
  const skyGrad =
    mode === 'night' ? 'url(#nfDeepNightSky)' : mode === 'sky' ? 'url(#nfSky)' : 'url(#nfHighwaySky)';
  const cloudFill = mode === 'night' ? '#091526' : '#0f233b';
  const cloudRim = mode === 'night' ? '#1e3654' : '#2f5378';
  const starOp = mode === 'night' ? 0.9 : 0.82;

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
      <rect x={-260} y={-220} width={1240} height={1720} fill={skyGrad} />

      {/* Static West Texas starfield (zero flicker) */}
      <g opacity={starOp}>
        {Array.from({length: 104}).map((_, i) => {
          const sx = -200 + rnd(i, 21) * 1120;
          const sy = -140 + rnd(i, 22) * 680;
          const r = 0.7 + rnd(i, 23) * 1.45;
          const baseOp = 0.22 + rnd(i, 25) * 0.62;
          return <circle key={i} cx={sx} cy={sy} r={r} fill="#d8eeff" opacity={baseOp} />;
        })}
      </g>

      {/* Subtle slow-drifting high-sky haze band */}
      <path
        d={`M${-240 + veilDrift},255 Q130,195 385,235 Q675,275 980,205 L980,310 Q665,375 380,330 Q120,290 ${-240 + veilDrift},345 Z`}
        fill="url(#nfNightVeil)"
        opacity={mode === 'night' ? 0.48 : 0.82}
      />

      {/* Full pale Texas moon */}
      {showMoon && (
        <g transform={`translate(${moonX},${moonY})`}>
          <circle r={moonR * 3.1} fill="url(#nfMoonHalo)" opacity={0.88} />
          <circle r={moonR} fill="#e6f1fa" opacity={0.88} />
          <circle cx={-moonR * 0.22} cy={-moonR * 0.16} r={moonR * 0.22} fill="#aec4d6" opacity={0.32} />
          <circle cx={moonR * 0.24} cy={moonR * 0.18} r={moonR * 0.16} fill="#aec4d6" opacity={0.26} />
        </g>
      )}

      {/* Slow drifting night clouds */}
      <g opacity={0.54}>
        {[
          {x: cloud1, y: 240, s: 1.04},
          {x: cloud1 - 1360, y: 240, s: 1.04},
          {x: cloud2, y: 385, s: 0.96},
          {x: cloud2 - 1360, y: 385, s: 0.96},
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

      {/* Low wide West Texas hills & distant mesas */}
      {showHills && (
        <g>
          <path
            d={`M-260,${horizonY} L-160,${horizonY - 58} L10,${horizonY - 64} L130,${horizonY - 26} L270,${horizonY - 30} L410,${horizonY - 52} L575,${horizonY - 68} L730,${horizonY - 46} L920,${horizonY - 62} L1060,${horizonY - 28} L1060,1480 L-260,1480 Z`}
            fill="url(#nfHillsFar)"
            stroke="#244361"
            strokeWidth={1.8}
          />
          {/* Subtle warm distant town glow near horizon (Bronte / Robert Lee) */}
          <ellipse cx={165} cy={horizonY - 12} rx={155} ry={22} fill="url(#nfHazardGround)" opacity={0.34} />
          {/* Atmospheric horizon mist */}
          <rect x={-260} y={horizonY - 95} width={1240} height={190} fill="url(#nfHorizonHaze)" />
        </g>
      )}
    </ParallaxLayer>
  );
};

// MID LAYER (0.45x): West Texas scrubland, mesquite trees, & receding Highway 277 power poles
const MidScrubLayer = ({cam, frame, baseY = 735, showPoles = true}) => {
  const towerPulse = 0.65 + 0.35 * Math.sin(frame * 0.06);

  return (
    <ParallaxLayer cam={cam} depth={DEPTH.MID}>
      {/* Rolling dark scrubland ridge */}
      <path
        d={`M-320,${baseY - 18} Q-60,${baseY - 42} 210,${baseY - 10} Q510,${baseY - 38} 820,${baseY - 16} L1060,${baseY - 26} L1060,1420 L-320,1420 Z`}
        fill="#081624"
        stroke="#18334c"
        strokeWidth={1.8}
      />

      {/* Distant red radio tower beacon on the West Texas horizon (slow sin glow) */}
      <g transform={`translate(278,${baseY - 14})`}>
        <line x1={0} y1={0} x2={0} y2={-38} stroke="#23415c" strokeWidth={1.6} />
        <circle cx={0} cy={-38} r={7} fill={RED} opacity={0.28 * towerPulse} />
        <circle cx={0} cy={-38} r={2.4} fill="#ff6b78" opacity={0.7 + 0.3 * towerPulse} />
      </g>

      {/* Distant wooden power poles receding along the left edge of Highway 277 */}
      {showPoles && (
        <g>
          {/* Continuous drooping power lines connecting poles */}
          <path
            d={`M-74,${baseY - 124} Q28,${baseY - 94} 118,${baseY - 82} Q172,${baseY - 62} 206,${baseY - 52} Q228,${baseY - 40} 244,${baseY - 34}`}
            fill="none"
            stroke="#24425c"
            strokeWidth={1.4}
            opacity={0.72}
          />
          <path
            d={`M-112,${baseY - 124} Q-6,${baseY - 94} 84,${baseY - 82} Q150,${baseY - 62} 192,${baseY - 52} Q220,${baseY - 40} 238,${baseY - 34}`}
            fill="none"
            stroke="#1e384f"
            strokeWidth={1.2}
            opacity={0.62}
          />
          <PowerPole x={242} y={baseY + 2} h={52} s={0.72} />
          <PowerPole x={200} y={baseY + 12} h={78} s={0.84} />
          <PowerPole x={102} y={baseY + 34} h={124} s={0.96} />
          <PowerPole x={-92} y={baseY + 66} h={195} s={1.08} />
        </g>
      )}

      {/* Midground mesquite tree & desert scrub silhouettes across both flanks */}
      <MesquiteTree x={-145} y={baseY + 52} s={1.22} fill="#050e19" stroke="#163047" />
      <MesquiteTree x={28} y={baseY + 30} s={0.82} fill="#06121f" stroke="#17334a" flip />
      <ScrubBush x={148} y={baseY + 20} s={0.86} fill="#06111c" />
      <ScrubBush x={360} y={baseY + 18} s={0.95} fill="#06121e" />
      <MesquiteTree x={498} y={baseY + 28} s={0.92} fill="#06111d" stroke="#17324a" />
      <MesquiteTree x={645} y={baseY + 42} s={1.18} fill="#050e18" stroke="#163047" flip />
      <MesquiteTree x={818} y={baseY + 58} s={1.32} fill="#040c16" stroke="#152d42" />
      <ScrubBush x={582} y={baseY + 34} s={1.08} fill="#050f1a" />
    </ParallaxLayer>
  );
};

// FOREGROUND LAYER (1.72x blurred framing brush/mesquite + 1.95x night mist crossing in front)
const ForegroundLayer = ({
  cam,
  frame,
  mode = 'brush', // 'brush' | 'archive'
  fogOpacity = 0.24,
  fogY = 805,
}) => {
  const fogX1 = -340 + ((frame * 1.2) % 1560);
  const fogX2 = -340 + ((frame * 0.82 + 740) % 1560);
  const fogX3 = 1180 - ((frame * 0.98 + 410) % 1560);

  return (
    <>
      <ParallaxLayer cam={cam} depth={DEPTH.FG}>
        <g filter="url(#nfFgBlur)" opacity={0.92}>
          {mode === 'brush' && (
            <g>
              {/* Overhanging dark mesquite boughs in upper corners */}
              <path d="M-280,-120 L155,-120 Q64,34 -62,108 L-280,150 Z" fill="#02060e" opacity={0.84} />
              <path d="M1000,-120 L565,-120 Q658,36 786,110 L1000,152 Z" fill="#02060e" opacity={0.84} />
              {/* Blurred foreground desert scrub & roadside brush along lower edges */}
              <MesquiteTree x={-68} y={1280} s={2.35} fill="#02060c" stroke="none" />
              <MesquiteTree x={792} y={1290} s={2.45} fill="#02060c" stroke="none" flip />
              <path d="M-320,1500 L-320,1060 Q-105,1000 105,1120 L165,1500 Z" fill="#02060e" />
              <path d="M1040,1500 L1040,1048 Q830,992 615,1120 L555,1500 Z" fill="#02060e" />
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

      {/* Night mist / fog drifting in front of subject (1.95x depth) */}
      {fogOpacity > 0.01 && (
        <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
          <g filter="url(#nfFogSoft)">
            <ellipse cx={fogX1} cy={fogY} rx={350} ry={48} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX1 - 1560} cy={fogY} rx={350} ry={48} fill="url(#nfFogBand)" opacity={fogOpacity} />
            <ellipse cx={fogX2} cy={fogY + 124} rx={400} ry={58} fill="url(#nfFogBand)" opacity={fogOpacity * 0.8} />
            <ellipse cx={fogX2 - 1560} cy={fogY + 124} rx={400} ry={58} fill="url(#nfFogBand)" opacity={fogOpacity * 0.8} />
            <ellipse cx={fogX3} cy={fogY - 94} rx={280} ry={34} fill="url(#nfFogBand)" opacity={fogOpacity * 0.56} />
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
    <line x1={44} y1={154} x2={348} y2={154} stroke={AMBER} strokeWidth={4} />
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
// BEAT 1 (0 - 7.0s | frames 0 - 210): HOOK
// Moonlit Texas highway, lone silver pickup with hazard lights,
// THE LAST CALL big title, card HIGHWAY 277 / TEXAS.
// Camera: Left-to-right pan (-52 -> +52), upward tilt (+16 -> -16), dolly-in (-0.02 -> +0.09)
// ============================================================================
const Scene1Hook = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [198, 210], [1, 0], clamp);
  const cam = makeCam(frame, 0, 210, -52, 52, 16, -16, -0.02, 0.09);

  const titleIn = interpolate(frame, [8, 34], [0, 1], clamp);
  const titleScale = interpolate(frame, [8, 38], [1.14, 1], clamp);
  const subIn = interpolate(frame, [30, 56], [0, 1], clamp);
  const cardIn = interpolate(frame, [58, 86], [0, 1], clamp);
  const cardFloat = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={575} moonY={198} moonR={40} mode="highway" horizonY={720} />
        <MidScrubLayer cam={cam} frame={frame} baseY={735} showPoles />

        {/* Main layer (1.0x): Highway 277 & lone silver pickup with hazard amber lights */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Highway277Road horizonY={735} vanishX={248} />
          <SilverPickupTruck x={456} y={886} s={1.06} frame={frame} showHazards />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="brush" fogOpacity={0.26} fogY={805} />

        <DateStamp line1="AUG 9, 2013" line2="COKE COUNTY • TEXAS" />

        {/* Big Title: THE LAST CALL */}
        <g transform={`translate(360,284) scale(${titleScale}) translate(-360,-284)`} opacity={titleIn}>
          <text
            x={360}
            y={284}
            textAnchor="middle"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight={900}
            fontSize={68}
            letterSpacing={3}
            fill={GOLD}
            stroke="#040812"
            strokeWidth={10}
            style={{paintOrder: 'stroke'}}
          >
            THE LAST CALL
          </text>
        </g>
        <text
          x={360}
          y={334}
          textAnchor="middle"
          fontFamily={MONO}
          fontWeight={700}
          fontSize={22}
          letterSpacing={2.8}
          fill={CREAM}
          opacity={subIn}
        >
          BRANDON LAWSON • UNSOLVED
        </text>

        {/* Location Route Card: HIGHWAY 277 / TEXAS */}
        <g transform={`translate(360,${486 + cardFloat}) rotate(-1.2)`} opacity={cardIn}>
          <rect x={-224} y={-82} width={458} height={172} rx={10} fill="#02060d" opacity={0.8} />
          <rect x={-230} y={-88} width={460} height={172} rx={8} fill={CREAM} stroke="#142333" strokeWidth={4.5} />
          <rect x={-230} y={-88} width={460} height={40} rx={4} fill="#102030" />
          <text x={0} y={-62} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={18} fill={AMBER} letterSpacing={2.5}>
            LAST KNOWN LOCATION
          </text>
          <text x={0} y={6} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={44} fill="#122030" letterSpacing={2.5}>
            HIGHWAY 277
          </text>
          <line x1={-176} y1={24} x2={176} y2={24} stroke="#b8ae9c" strokeWidth={2} strokeDasharray="8 6" />
          <text x={0} y={62} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={28} fill={RED} letterSpacing={5}>
            TEXAS
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 2 (6.5 - 20.7s | frames 195 - 620): OUT OF GAS
// Insert lastcall-sim.jpg as framed photo card mid-beat,
// DateStamp AUG 9 2013 / 12:30 AM, phone card CALLING KYLE, text OUT OF GAS.
// Camera: Right-to-left pan (+54 -> -54), gentle downward tilt (-12 -> +14), dolly-in (0 -> +0.08)
// ============================================================================
const Scene2OutOfGas = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 195, 208, 608, 620);
  const cam = makeCam(frame, 195, 620, 54, -54, -12, 14, 0, 0.08);

  // Mid-beat framed photo card (lastcall-sim.jpg) — first half of beat
  const photoOp = fadeWin(frame, 222, 248, 382, 408);
  const photoZoom = 1.02 + interpolate(frame, [222, 408], [0, 0.08], clamp);
  const photoPanY = interpolate(frame, [222, 408], [-8, 10], clamp);

  // Phone card CALLING KYLE — second half aligned to "Around 12:30... called his brother Kyle" (f360+)
  const phoneOp = fadeWin(frame, 396, 424, 606, 619);
  const phoneY = interpolate(frame, [396, 428], [568, 520], clamp) + Math.sin(frame * 0.045) * 3;
  const ringPulse = 0.52 + 0.48 * Math.sin(frame * 0.08);

  // Header text OUT OF GAS entering as he reports running out of gas
  const outGasIn = interpolate(frame, [452, 480], [0, 1], clamp);
  const outGasScale = interpolate(frame, [452, 484], [1.14, 1], clamp);
  const earlyTitleOp = fadeWin(frame, 206, 230, 412, 436);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={190} moonR={38} mode="highway" horizonY={720} />
        <MidScrubLayer cam={cam} frame={frame} baseY={735} showPoles />

        {/* Main layer (1.0x): Highway 277 & silver pickup with hazard lights */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Highway277Road horizonY={735} vanishX={255} />
          <SilverPickupTruck x={464} y={888} s={1.04} frame={frame} showHazards />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="brush" fogOpacity={0.24} fogY={815} />

        <DateStamp line1="AUG 9 2013" line2="12:30 AM" />

        <BigText y={248} text="SAN ANGELO TO BRONTE" size={38} color={CREAM} opacity={earlyTitleOp} />

        <g transform={`translate(360,256) scale(${outGasScale}) translate(-360,-256)`} opacity={outGasIn}>
          <BigText y={256} text="OUT OF GAS" size={56} color={GOLD} />
        </g>

        {/* Phone Card: CALLING KYLE */}
        <g transform={`translate(360,${phoneY}) rotate(1.1)`} opacity={phoneOp}>
          <rect x={-262} y={-144} width={536} height={302} rx={14} fill="#02060d" opacity={0.82} />
          <rect x={-268} y={-150} width={536} height={302} rx={10} fill={CREAM} stroke="#142333" strokeWidth={5} />
          {/* Dark phone call header */}
          <rect x={-268} y={-150} width={536} height={58} rx={6} fill="#0c1b2b" />
          <text x={-236} y={-114} fontFamily={MONO} fontWeight={900} fontSize={19} fill={AMBER} letterSpacing={2}>
            OUTGOING CALL
          </text>
          <text x={236} y={-114} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={19} fill="#9ec2d4" letterSpacing={1.5}>
            12:30 AM
          </text>

          {/* Clean phone handset icon + smooth pulsing signal arcs */}
          <g transform="translate(-172,14)">
            <circle r={42} fill="#0f2336" stroke={AMBER} strokeWidth={3} />
            <circle r={54} fill="none" stroke={AMBER} strokeWidth={2} opacity={0.48 * ringPulse} />
            <circle r={66} fill="none" stroke={GOLD} strokeWidth={1.6} opacity={0.26 * ringPulse} />
            <path
              d="M-12,-18 L-4,-18 L0,-7 L-6,-2 Q-1,8 9,13 L14,7 L24,11 L24,19 Q24,24 18,24 Q-16,20 -18,-12 Q-18,-18 -12,-18 Z"
              fill={GOLD}
              transform="translate(-3,-3)"
            />
          </g>

          {/* Call text */}
          <text x={42} y={-8} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={40} fill="#122030" letterSpacing={2}>
            CALLING KYLE
          </text>
          <text x={42} y={34} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={21} fill={RED} letterSpacing={2}>
            HWY 277 • NEAR BRONTE
          </text>

          <line x1={-228} y1={72} x2={228} y2={72} stroke="#b8ae9c" strokeWidth={2} strokeDasharray="8 6" />
          <text x={0} y={114} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={21} fill="#26384a" letterSpacing={2}>
            STRANDED ON SHOULDER • OUT OF GAS
          </text>
        </g>

        <Grain frame={frame} />
      </svg>

      {/* Mid-beat Framed Archive Photo Card (lastcall-sim.jpg, cream border) */}
      <AbsoluteFill
        style={{
          justifyContent: 'flex-start',
          alignItems: 'center',
          paddingTop: 292,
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
              src={staticFile('lastcall-sim.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 62%',
                transform: `translateY(${photoPanY}px) scale(${photoZoom})`,
                filter: 'saturate(0.96) contrast(1.04) brightness(0.96)',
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
            HWY 277 • NEAR BRONTE, TEXAS
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 3 (20.2 - 38.3s | frames 605 - 1150): THE 911 CALL
// Phone waveform card, stamps 12:50 AM / 911, cards IN A FIELD / PLEASE HURRY,
// text HARD TO UNDERSTAND.
// Camera: Diagonal push-in Left-to-Right (-44 -> +48), upward tilt (+18 -> -14), dolly-in (-0.03 -> +0.09)
// ============================================================================
const Scene3Call911 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 605, 618, 1138, 1150);
  const cam = makeCam(frame, 605, 1150, -44, 48, 18, -14, -0.03, 0.09);

  const waveCardIn = interpolate(frame, [616, 646], [0, 1], clamp);
  const stamp1In = interpolate(frame, [628, 654], [0, 1], clamp);
  const stamp1Scale = interpolate(frame, [628, 658], [1.38, 1], clamp);
  const stamp2In = interpolate(frame, [656, 682], [0, 1], clamp);
  const stamp2Scale = interpolate(frame, [656, 686], [1.42, 1], clamp);

  const headerIn = interpolate(frame, [748, 780], [0, 1], clamp);
  const earlyHeaderOp = fadeWin(frame, 616, 640, 738, 762);

  // Transcript quote cards entering with narration ("in a field", "chasing him / needed police")
  const fieldCardIn = interpolate(frame, [908, 940], [0, 1], clamp);
  const hurryCardIn = interpolate(frame, [972, 1004], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.044) * 3;

  // Smooth live phone audio waveform (slow sin composition, zero flicker)
  const waveMain = Array.from({length: 48}).map((_, i) => {
    const wx = -256 + i * 10.9;
    const env = Math.sin((i / 47) * Math.PI);
    const wy =
      env *
      (Math.sin(i * 0.52 + frame * 0.11) * 26 +
        Math.sin(i * 0.24 - frame * 0.06) * 14);
    return `${i === 0 ? 'M' : 'L'}${wx.toFixed(1)},${wy.toFixed(1)}`;
  }).join(' ');

  const waveSub = Array.from({length: 48}).map((_, i) => {
    const wx = -256 + i * 10.9;
    const env = Math.sin((i / 47) * Math.PI);
    const wy =
      env *
      (Math.cos(i * 0.38 + frame * 0.08) * 18 +
        Math.sin(i * 0.19 + frame * 0.05) * 9);
    return `${i === 0 ? 'M' : 'L'}${wx.toFixed(1)},${wy.toFixed(1)}`;
  }).join(' ');

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={155} moonY={188} moonR={36} mode="night" horizonY={735} />
        <MidScrubLayer cam={cam} frame={frame} baseY={750} showPoles />

        {/* Main layer (1.0x): Dark Highway 277 & abandoned silver pickup beside dark mesquite field */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Highway277Road horizonY={750} vanishX={230} />
          <SilverPickupTruck x={485} y={904} s={0.96} frame={frame} showHazards />
          {/* Dark roadside field brush silhouettes */}
          <ScrubBush x={320} y={842} s={1.15} fill="#050e19" />
          <ScrubBush x={625} y={858} s={1.25} fill="#050e19" />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="brush" fogOpacity={0.22} fogY={825} />

        <DateStamp line1="AUG 9 2013" line2="12:50 AM • ROBERT LEE" />

        <BigText y={244} text="EMERGENCY CALL ROUTED" size={38} color={CREAM} opacity={earlyHeaderOp} />
        <BigText y={244} text="HARD TO UNDERSTAND" size={44} color={GOLD} opacity={headerIn} />

        {/* Phone Waveform Card + 12:50 AM & 911 Stamps */}
        <g transform={`translate(360,${410 + floatY})`} opacity={waveCardIn}>
          <rect x={-292} y={-114} width={592} height={236} rx={12} fill="#02060d" opacity={0.8} />
          <rect x={-298} y={-120} width={596} height={236} rx={10} fill="#071524" stroke="#366782" strokeWidth={3.5} />

          {/* Card top bar */}
          <rect x={-298} y={-120} width={596} height={42} rx={6} fill="#0f2336" />
          <circle cx={-270} cy={-99} r={6} fill={RED} />
          <text x={-254} y={-93} fontFamily={MONO} fontWeight={900} fontSize={16} fill={CREAM} letterSpacing={2}>
            AUDIO RECORDING • DISPATCH
          </text>
          <text x={274} y={-93} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={16} fill={AMBER} letterSpacing={1.5}>
            COKE COUNTY
          </text>

          {/* Waveform grid lines */}
          {[-42, 4, 50].map((gy, i) => (
            <line key={i} x1={-272} y1={gy} x2={272} y2={gy} stroke="#16324a" strokeWidth={1.2} />
          ))}
          {Array.from({length: 9}).map((_, i) => (
            <line key={i} x1={-240 + i * 60} y1={-66} x2={-240 + i * 60} y2={68} stroke="#16324a" strokeWidth={1.2} />
          ))}

          {/* Live smooth audio waveform */}
          <g transform="translate(0,4)">
            <path d={waveSub} fill="none" stroke={TEAL} strokeWidth={2.2} opacity={0.72} />
            <path d={waveMain} fill="none" stroke={GOLD} strokeWidth={3.6} strokeLinecap="round" opacity={0.94} />
          </g>

          {/* Bottom waveform metadata */}
          <text x={-272} y={96} fontFamily={MONO} fontWeight={700} fontSize={15} fill="#8cb4cc" letterSpacing={1.5}>
            SIGNAL: BROKEN / STATIC
          </text>
          <text x={272} y={96} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={15} fill={GOLD} letterSpacing={1.5}>
            ROUTED: NURSING HOME
          </text>

          {/* Stamp 1: 12:50 AM */}
          <g transform={`translate(-162,-44) rotate(-6) scale(${stamp1Scale})`} opacity={stamp1In}>
            <rect x={-96} y={-24} width={192} height={48} rx={6} fill={CREAM} fillOpacity={0.92} stroke={AMBER} strokeWidth={4.5} />
            <text y={9} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={26} fill="#142230" letterSpacing={2}>
              12:50 AM
            </text>
          </g>

          {/* Stamp 2: 911 */}
          <g transform={`translate(184,-42) rotate(8) scale(${stamp2Scale})`} opacity={stamp2In}>
            <rect x={-72} y={-26} width={144} height={52} rx={6} fill={CREAM} fillOpacity={0.92} stroke={RED} strokeWidth={5} />
            <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={RED} letterSpacing={4}>
              911
            </text>
          </g>
        </g>

        {/* Transcript Cards: IN A FIELD / PLEASE HURRY */}
        <g transform={`translate(0,${floatY})`}>
          {/* Card 1 (left): IN A FIELD */}
          <g transform="translate(198,622) rotate(-1.6)" opacity={fieldCardIn}>
            <rect x={-130} y={-68} width={268} height={144} rx={10} fill="#02060d" opacity={0.76} />
            <rect x={-134} y={-72} width={268} height={144} rx={8} fill={CREAM} stroke="#1a2c3d" strokeWidth={4} />
            <rect x={-134} y={-72} width={268} height={36} rx={4} fill="#102233" />
            <text x={0} y={-48} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={GOLD} letterSpacing={2}>
              911 TRANSCRIPT
            </text>
            <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={31} fill="#122030" letterSpacing={1.5}>
              IN A FIELD
            </text>
            <text x={0} y={48} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={RED} letterSpacing={1.8}>
              NEEDED POLICE
            </text>
          </g>

          {/* Card 2 (right): PLEASE HURRY */}
          <g transform="translate(522,622) rotate(1.6)" opacity={hurryCardIn}>
            <rect x={-130} y={-68} width={268} height={144} rx={10} fill="#02060d" opacity={0.76} />
            <rect x={-134} y={-72} width={268} height={144} rx={8} fill={CREAM} stroke="#1a2c3d" strokeWidth={4} />
            <rect x={-134} y={-72} width={268} height={36} rx={4} fill="#102233" />
            <text x={0} y={-48} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={AMBER} letterSpacing={2}>
              URGENT PLEA
            </text>
            <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={29} fill="#122030" letterSpacing={1.2}>
              PLEASE HURRY
            </text>
            <text x={0} y={48} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill={RED} letterSpacing={1.8}>
              CONFUSED AUDIO
            </text>
          </g>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 4 (37.8 - 52.0s | frames 1135 - 1560): I CAN SEE YOU
// Truck + two distant flashlight silhouettes searching scrub,
// quote card I CAN SEE YOU, stamp 1:19 AM VOICEMAIL, text NEITHER MAN SAW HIM.
// Camera: Wide tracking Right-to-Left (+48 -> -48), downward settle (-14 -> +14), dolly-out (+0.08 -> -0.02)
// ============================================================================
const Scene4ICanSeeYou = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1135, 1148, 1548, 1560);
  const cam = makeCam(frame, 1135, 1560, 48, -48, -14, 14, 0.08, -0.02);

  const quoteIn = interpolate(frame, [1192, 1222], [0, 1], clamp);
  const neitherIn = interpolate(frame, [1346, 1378], [0, 1], clamp);
  const neitherScale = interpolate(frame, [1346, 1380], [1.14, 1], clamp);
  const earlyTitleOp = fadeWin(frame, 1146, 1172, 1326, 1348);

  const vmStampIn = interpolate(frame, [1422, 1448], [0, 1], clamp);
  const vmStampScale = interpolate(frame, [1422, 1452], [1.4, 1], clamp);
  const floatY = Math.sin(frame * 0.042) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={570} moonY={185} moonR={38} mode="night" horizonY={725} />
        <MidScrubLayer cam={cam} frame={frame} baseY={740} showPoles />

        {/* Main layer (1.0x): Highway 277 + Silver Pickup + Two Distant Flashlight Silhouettes */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Highway277Road horizonY={740} vanishX={220} />

          {/* Silver pickup parked on Highway 277 shoulder */}
          <SilverPickupTruck x={352} y={894} s={0.95} frame={frame} showHazards />

          {/* Two distant searcher silhouettes (Kyle & sheriff deputy) sweeping scrubland with flashlights */}
          <SearcherSilhouette x={516} y={886} s={0.45} frame={frame} phase={0.3} withFlashlight />
          <SearcherSilhouette x={604} y={874} s={0.41} flip frame={frame} phase={2.1} withFlashlight />

          {/* Low scrub tufts near search edge */}
          <ScrubBush x={560} y={910} s={1.0} fill="#040c16" />
          <ScrubBush x={662} y={896} s={1.15} fill="#040c16" />
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="brush" fogOpacity={0.24} fogY={820} />

        <DateStamp line1="AUG 9 2013" line2="1:10 AM — HWY 277" />

        <BigText y={248} text="KYLE & DEPUTY ARRIVE" size={38} color={CREAM} opacity={earlyTitleOp} />
        <g transform={`translate(360,252) scale(${neitherScale}) translate(-360,-252)`} opacity={neitherIn}>
          <BigText y={252} text="NEITHER MAN SAW HIM" size={44} color={GOLD} />
        </g>

        {/* Quote Card: I CAN SEE YOU */}
        <g transform={`translate(360,${448 + floatY}) rotate(-1.1)`} opacity={quoteIn}>
          <rect x={-268} y={-106} width={548} height={224} rx={12} fill="#02060d" opacity={0.82} />
          <rect x={-274} y={-112} width={548} height={224} rx={8} fill={CREAM} stroke="#142333" strokeWidth={5} />
          <rect x={-274} y={-112} width={548} height={46} rx={4} fill="#102030" />
          <text x={0} y={-82} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={19} fill={GOLD} letterSpacing={2.4}>
            FINAL PHONE CALL • TO KYLE
          </text>

          <text x={0} y={2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={44} fill="#122030" letterSpacing={2}>
            "I CAN SEE YOU"
          </text>
          <text x={0} y={44} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={23} fill="#2d4054" letterSpacing={2}>
            "I AM RIGHT HERE."
          </text>
          <line x1={-224} y1={66} x2={224} y2={66} stroke="#b8ae9c" strokeWidth={2} strokeDasharray="8 6" />
          <text x={0} y={96} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} fill="#46586b" letterSpacing={2}>
            PITCH DARK ALONG HIGHWAY 277
          </text>
        </g>

        {/* Official Stamp: 1:19 AM VOICEMAIL */}
        <g transform={`translate(360,618) rotate(4) scale(${vmStampScale})`} opacity={vmStampIn}>
          <rect x={-204} y={-34} width={408} height={68} rx={8} fill={CREAM} fillOpacity={0.94} stroke={RED} strokeWidth={5.5} />
          <text y={10} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={29} fill={RED} letterSpacing={2.5}>
            1:19 AM VOICEMAIL
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 5 (51.5 - 65.3s | frames 1545 - 1960): FOUND
// Search grid over scrubland, timeline cards FEB 2022 / DEC 2024 DNA,
// stamp CAUSE UNKNOWN, text NINE YEARS LATER.
// Camera: Diagonal drift Left-to-Right (-46 -> +46), upward lift (+14 -> -14), dolly-in (-0.02 -> +0.08)
// ============================================================================
const Scene5Found = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1545, 1558, 1948, 1960);
  const cam = makeCam(frame, 1545, 1960, -46, 46, 14, -14, -0.02, 0.08);

  const headerIn = interpolate(frame, [1565, 1595], [0, 1], clamp);
  const card1In = interpolate(frame, [1602, 1632], [0, 1], clamp);
  const card2In = interpolate(frame, [1792, 1824], [0, 1], clamp);
  const stampIn = interpolate(frame, [1884, 1912], [0, 1], clamp);
  const stampScale = interpolate(frame, [1884, 1916], [1.4, 1], clamp);

  const floatY = Math.sin(frame * 0.042) * 3;
  const gridPulse = 0.68 + 0.32 * Math.sin(frame * 0.055);
  const scanX = -160 + ((frame - 1545) * 2.1) % 1040;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={575} moonY={175} moonR={36} mode="night" horizonY={720} />
        <MidScrubLayer cam={cam} frame={frame} baseY={735} showPoles />

        {/* Main layer (1.0x): West Texas scrubland + perspective search grid overlay + landmark pickup */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Highway277Road horizonY={735} vanishX={170} />
          <SilverPickupTruck x={215} y={885} s={0.78} frame={frame} showHazards />

          {/* Perspective Topographic Search Grid across the scrubland */}
          <g opacity={0.82}>
            {/* Horizontal perspective grid rows */}
            {[768, 804, 848, 902, 968, 1046].map((gy, idx) => (
              <line
                key={idx}
                x1={-260}
                y1={gy}
                x2={980}
                y2={gy}
                stroke={TEAL}
                strokeWidth={1.6}
                strokeDasharray="10 8"
                opacity={0.34 + idx * 0.06}
              />
            ))}
            {/* Radiating perspective grid verticals */}
            {[-240, -80, 80, 240, 400, 560, 720, 880].map((gx, idx) => (
              <line
                key={idx}
                x1={290 + (gx - 320) * 0.42}
                y1={735}
                x2={gx}
                y2={1120}
                stroke={TEAL}
                strokeWidth={1.5}
                opacity={0.36}
              />
            ))}
            {/* Gentle moving search sweep band */}
            <rect x={scanX} y={735} width={64} height={385} fill={TEAL} opacity={0.09} />

            {/* Search sector coordinate labels */}
            <g fontFamily={MONO} fontWeight={700} fontSize={14} fill="#88d3e3" opacity={0.76}>
              <text x={352} y={796}>SEC-B1 • SCRUB</text>
              <text x={515} y={838}>SEC-B2 • COKE CO.</text>
              <text x={378} y={948}>LAST KNOWN ZONE</text>
            </g>

            {/* Respectful abstract location marker ring (near last known location) */}
            <g transform="translate(496,888)">
              <circle r={66 * (0.94 + 0.06 * gridPulse)} fill="url(#nfSearchPin)" opacity={0.42} />
              <circle r={46} fill="none" stroke={GOLD} strokeWidth={2.4} strokeDasharray="10 6" opacity={0.86} />
              <circle r={18} fill="none" stroke={AMBER} strokeWidth={2.5} opacity={0.92} />
              <circle r={5.5} fill={GOLD} />
              <line x1={-62} y1={0} x2={-24} y2={0} stroke={GOLD} strokeWidth={1.8} opacity={0.76} />
              <line x1={24} y1={0} x2={62} y2={0} stroke={GOLD} strokeWidth={1.8} opacity={0.76} />
              <line x1={0} y1={-62} x2={0} y2={-24} stroke={GOLD} strokeWidth={1.8} opacity={0.76} />
              <line x1={0} y1={24} x2={0} y2={62} stroke={GOLD} strokeWidth={1.8} opacity={0.76} />
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="brush" fogOpacity={0.2} fogY={835} />

        <DateStamp line1="2022 — 2024" line2="COKE COUNTY • SEARCH GRID" />

        <BigText y={248} text="NINE YEARS LATER" size={48} color={GOLD} opacity={headerIn} />

        {/* Timeline Cards: FEB 2022 & DEC 2024 DNA */}
        <g transform={`translate(0,${floatY})`}>
          {/* Card 1 (left): FEB 2022 */}
          <g transform="translate(196,438) rotate(-1.5)" opacity={card1In}>
            <rect x={-130} y={-106} width={268} height={218} rx={10} fill="#02060d" opacity={0.8} />
            <rect x={-134} y={-110} width={268} height={218} rx={8} fill={CREAM} stroke="#1a2c3d" strokeWidth={4} />
            <rect x={-134} y={-110} width={268} height={42} rx={4} fill="#102030" />
            <text x={0} y={-83} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill={AMBER} letterSpacing={2}>
              DISCOVERY
            </text>
            <text x={0} y={-14} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={36} fill="#122030" letterSpacing={1.5}>
              FEB 2022
            </text>
            <line x1={-96} y1={10} x2={96} y2={10} stroke="#b8ae9c" strokeWidth={2} strokeDasharray="6 5" />
            <text x={0} y={46} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={19} fill={RED} letterSpacing={1.2}>
              REMAINS FOUND
            </text>
            <text x={0} y={76} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={15} fill="#314152" letterSpacing={1.2}>
              NEAR LAST LOCATION
            </text>
          </g>

          {/* Card 2 (right): DEC 2024 DNA */}
          <g transform="translate(524,438) rotate(1.5)" opacity={card2In}>
            <rect x={-130} y={-106} width={268} height={218} rx={10} fill="#02060d" opacity={0.8} />
            <rect x={-134} y={-110} width={268} height={218} rx={8} fill={CREAM} stroke="#1a2c3d" strokeWidth={4} />
            <rect x={-134} y={-110} width={268} height={42} rx={4} fill="#102030" />
            <text x={0} y={-83} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill={GOLD} letterSpacing={2}>
              IDENTIFICATION
            </text>
            <text x={0} y={-20} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill="#122030" letterSpacing={1.5}>
              DEC 2024
            </text>
            <text x={0} y={18} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={RED} letterSpacing={4}>
              DNA
            </text>
            <line x1={-96} y1={36} x2={96} y2={36} stroke="#b8ae9c" strokeWidth={2} strokeDasharray="6 5" />
            <text x={0} y={72} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={17} fill="#26384a" letterSpacing={1.4}>
              BRANDON LAWSON
            </text>
          </g>
        </g>

        {/* Official Stamp: CAUSE UNKNOWN */}
        <g transform={`translate(360,626) rotate(-3.5) scale(${stampScale})`} opacity={stampIn}>
          <rect x={-196} y={-36} width={392} height={72} rx={8} fill={CREAM} fillOpacity={0.94} stroke={RED} strokeWidth={5.5} />
          <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={33} fill={RED} letterSpacing={3}>
            CAUSE UNKNOWN
          </text>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 6 (64.8 - 70.0s | frames 1945 - 2100): ARCHIVE NOTES CASE SUMMARY
// Archive folder ARCHIVE NOTES CASE SUMMARY, stamps DNA CONFIRMED / CAUSE UNKNOWN,
// question WHAT HAPPENED THAT NIGHT?
// Camera: Right-to-left drift (+40 -> -40), downward settle (-10 -> +12), dolly-out (+0.08 -> -0.01)
// ============================================================================
const Scene6ArchiveNotes = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1945, 1958, 2088, 2100);
  const cam = makeCam(frame, 1945, 2100, 40, -40, -10, 12, 0.08, -0.01);

  const folderIn = interpolate(frame, [1948, 1972], [0, 1], clamp);
  const stamp1In = interpolate(frame, [1974, 1998], [0, 1], clamp);
  const stamp1Scale = interpolate(frame, [1974, 2002], [1.4, 1], clamp);
  const stamp2In = interpolate(frame, [2006, 2030], [0, 1], clamp);
  const stamp2Scale = interpolate(frame, [2006, 2034], [1.26, 1], clamp);
  const questionIn = interpolate(frame, [1960, 1988], [0, 1], clamp);
  const floatY = Math.sin(frame * 0.045) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={585} moonY={155} moonR={40} mode="night" showHills={false} />

        {/* Mid layer (0.45x): Archive room filing cabinets & warm banker-lamp cone */}
        <ParallaxLayer cam={cam} depth={DEPTH.MID}>
          <rect x={-320} y={-120} width={1380} height={1520} fill="url(#nfWallGrad)" opacity={0.86} />
          {/* Tall window blinds revealing deep blue Texas night sky */}
          <g transform="translate(525,165)">
            <rect x={-110} y={-80} width={220} height={290} fill="#0a2036" stroke="#2c4e66" strokeWidth={4} />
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
            <text x={-272} y={-262} fontFamily={MONO} fontWeight={900} fontSize={20} fill="#182433" letterSpacing={2}>
              FILE # 31 • HWY 277 • TX
            </text>

            {/* Cream dossier sheet */}
            <rect x={-274} y={-220} width={548} height={460} rx={4} fill={CREAM} stroke="#b3a58c" strokeWidth={2} />
            <rect x={-274} y={-220} width={548} height={58} fill="#102030" />
            <text x={0} y={-182} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={24} fill={GOLD} letterSpacing={2.8}>
              ARCHIVE NOTES • CASE SUMMARY
            </text>

            {/* Factual respectful case metadata */}
            <g fontFamily={MONO} fontWeight={700} fontSize={19} fill="#1c2a38">
              <text x={-246} y={-124}>SUBJECT:    BRANDON LAWSON (26)</text>
              <text x={-246} y={-84}>DATE:       AUG 9, 2013 • 12:30 AM</text>
              <text x={-246} y={-44}>LOCATION:   HWY 277 • COKE CO., TX</text>
              <text x={-246} y={-4}>LAST CALL:  12:50 AM (911) / 1:19 AM</text>
              <text x={-246} y={36}>DISCOVERY:  FEB 2022 • ID DEC 2024</text>
            </g>
            <line x1={-246} y1={58} x2={246} y2={58} stroke="#bfb29a" strokeWidth={2} strokeDasharray="8 6" />

            {/* Stamp 1: DNA CONFIRMED */}
            <g transform={`translate(0,110) rotate(-4) scale(${stamp1Scale})`} opacity={stamp1In}>
              <rect x={-218} y={-34} width={436} height={68} rx={8} fill={CREAM} fillOpacity={0.86} stroke={AMBER} strokeWidth={6} />
              <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill="#142230" letterSpacing={3.5}>
                DNA CONFIRMED
              </text>
            </g>

            {/* Stamp 2: CAUSE UNKNOWN */}
            <g transform={`translate(0,204) rotate(1.5) scale(${stamp2Scale})`} opacity={stamp2In}>
              <rect x={-248} y={-40} width={496} height={80} rx={8} fill="#0f1e2e" stroke={RED} strokeWidth={4.5} />
              <text y={-2} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={32} fill={GOLD} letterSpacing={3}>
                CAUSE UNKNOWN
              </text>
              <text y={25} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={17} fill={CREAM} letterSpacing={2}>
                OPEN CASE • COKE COUNTY, TEXAS
              </text>
            </g>
          </g>
        </ParallaxLayer>

        <ForegroundLayer cam={cam} frame={frame} mode="archive" fogOpacity={0.18} fogY={830} />

        <DateStamp line1="ARCHIVE NOTES" line2="CASE FILE — EPISODE 31" />

        {/* Key Open Question */}
        <g opacity={questionIn}>
          <BigText y={248} text="WHAT HAPPENED THAT NIGHT?" size={38} color={GOLD} />
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 7 (69.5 - 75.2s | frames 2085 - 2256): END CARD
// Thirteenth drawer opening with rising gold light, moonlit Texas highway behind,
// SUBSCRIBE TO OPEN THE NEXT DRAWER CTA.
// Camera: Gentle left-to-right drift (-30 -> +30), upward rise (+16 -> -16), dolly-out (+0.07 -> -0.02)
// ============================================================================
const Scene7EndCard = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2085, 2098], [0, 1], clamp);
  const cam = makeCam(frame, 2085, 2256, -30, 30, 16, -16, 0.07, -0.02);

  const qIn = interpolate(frame, [2096, 2124], [0, 1], clamp);
  const drawerSlide = interpolate(frame, [2104, 2224], [0, 1], clamp);
  const ctaIn = interpolate(frame, [2114, 2148], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <FarSkyLayer cam={cam} frame={frame} moonX={565} moonY={170} moonR={40} mode="highway" horizonY={760} />
        <MidScrubLayer cam={cam} frame={frame} baseY={775} showPoles />

        {/* Main layer (1.0x): Subtle Texas highway behind + Thirteenth Drawer motif */}
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <Highway277Road horizonY={775} vanishX={230} />
          <SilverPickupTruck x={555} y={918} s={0.68} frame={frame} showHazards opacity={0.78} />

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
                EP. 31 — THE LAST CALL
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

        <ForegroundLayer cam={cam} frame={frame} mode="brush" fogOpacity={0.22} fogY={825} />

        <DateStamp line1="THE THIRTEENTH DRAWER" line2="EPISODE 31 — THE LAST CALL" />

        {/* Closing Question */}
        <g opacity={qIn}>
          <BigText y={262} text="WHAT HAPPENED" size={42} color={CREAM} />
          <BigText y={326} text="THAT NIGHT?" size={44} color={GOLD} />
        </g>

        {/* CTA Banner */}
        <g transform="translate(360,910)" opacity={ctaIn}>
          <rect x={-286} y={-52} width={572} height={106} rx={12} fill="#0a1826" fillOpacity={0.92} stroke={AMBER} strokeWidth={4} />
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
          const tight = next.startsWith(',') || next.startsWith('-') || next.startsWith("'") || next.startsWith('.');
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

export const ZelvaLastCall = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#030812'}}>
      <SharedDefs />
      <Audio src={staticFile('narration-lastcall.mp3')} />
      {frame < 212 && <Scene1Hook />}
      {frame >= 195 && frame < 622 && <Scene2OutOfGas />}
      {frame >= 605 && frame < 1152 && <Scene3Call911 />}
      {frame >= 1135 && frame < 1562 && <Scene4ICanSeeYou />}
      {frame >= 1545 && frame < 1962 && <Scene5Found />}
      {frame >= 1945 && frame < 2102 && <Scene6ArchiveNotes />}
      {frame >= 2085 && <Scene7EndCard />}
      <Captions />
    </AbsoluteFill>
  );
};
